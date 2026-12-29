const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ethers } = require('ethers');

// Ensure deterministic offline test mode with an explicit JWT secret
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'artex_test_secret_key_2026';

const app = require('../server');
const web3Router = require('../routes/web3');
const { ARTEX_MARKETPLACE_ABI } = require('../config/web3');

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');
let originalDbBackup = null;
let server;
let baseUrl;

async function api(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const res = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

describe('ArtEX Backend & Security Verification Suite', () => {
  let artistToken = '';
  let artistUserId = '';
  let clientToken = '';
  let clientUserId = '';
  let modToken = '';
  let outsiderToken = '';
  let createdArtworkId = '';
  let createdCommissionId = '';

  before(async () => {
    if (fs.existsSync(DB_PATH)) {
      originalDbBackup = fs.readFileSync(DB_PATH, 'utf8');
    }
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (originalDbBackup !== null) {
      fs.writeFileSync(DB_PATH, originalDbBackup, 'utf8');
    }
  });

  it('1. GET /api/health returns 200 OK and malformed JSON returns 400', async () => {
    const res = await api('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.match(res.body.app, /ArtEX/i);
    assert.ok(res.body.database);

    const badJsonRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken_json": '
    });
    assert.equal(badJsonRes.status, 400);
  });

  it('2. Auth validates inputs, registers hashed users, logs in demo accounts, and supports password change', async () => {
    const suffix = Date.now();

    // Bad email & short password rejected with 400
    const badReg = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'ab', email: 'not-an-email', password: '123' })
    });
    assert.equal(badReg.status, 400);

    // Register artist
    const artistPayload = {
      username: `qa_artist_${suffix}`,
      email: `qa_artist_${suffix}@artex.kz`,
      password: 'SecurePassword123!',
      role: 'artist'
    };
    const regArtist = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(artistPayload)
    });
    assert.equal(regArtist.status, 201);
    assert.ok(regArtist.body.token);
    assert.equal(regArtist.body.user.password, undefined, 'Password hash must never leak');
    artistToken = regArtist.body.token;
    artistUserId = regArtist.body.user.id;

    // Duplicate registration fails with 409
    const dupRes = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(artistPayload)
    });
    assert.equal(dupRes.status, 409);

    // Register client & outsider
    const regClient = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: `qa_client_${suffix}`,
        email: `qa_client_${suffix}@artex.kz`,
        password: 'ClientPassword123!',
        role: 'client'
      })
    });
    assert.equal(regClient.status, 201);
    clientToken = regClient.body.token;
    clientUserId = regClient.body.user.id;

    const regOutsider = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: `qa_other_${suffix}`,
        email: `qa_other_${suffix}@artex.kz`,
        password: 'OtherPassword123!',
        role: 'client'
      })
    });
    assert.equal(regOutsider.status, 201);
    outsiderToken = regOutsider.body.token;

    // Bad password login fails with 401
    const badLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: artistPayload.email, password: 'WrongPassword!' })
    });
    assert.equal(badLogin.status, 401);

    // Seeded demo accounts (Mikudasu & Botagoz_Moderator) can log in with demo1234
    const demoArtistLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: 'Mikudasu', password: 'demo1234' })
    });
    assert.equal(demoArtistLogin.status, 200);
    assert.ok(demoArtistLogin.body.token);

    const demoModLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: 'Botagoz_Moderator', password: 'demo1234' })
    });
    assert.equal(demoModLogin.status, 200);
    modToken = demoModLogin.body.token;

    // /api/auth/me resolves current user
    const meRes = await api('/api/auth/me', { headers: authHeader(artistToken) });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.id, artistUserId);

    // Change password works and old password stops working
    const pwRes = await api('/api/auth/password', {
      method: 'PUT',
      headers: authHeader(artistToken),
      body: JSON.stringify({ currentPassword: 'SecurePassword123!', newPassword: 'NewSecurePassword456!' })
    });
    assert.equal(pwRes.status, 200);

    const newLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: artistPayload.email, password: 'NewSecurePassword456!' })
    });
    assert.equal(newLogin.status, 200);
  });

  it('3. Users directory hides private emails from guests and PUT /api/users/:id enforces ownership and validation', async () => {
    const guestList = await api('/api/users?role=artist');
    assert.equal(guestList.status, 200);
    assert.ok(Array.isArray(guestList.body) && guestList.body.length >= 1);
    assert.equal(guestList.body[0].email, undefined, 'Guest should not see private user emails');

    // Owner sees their own email on profile GET
    const selfProfile = await api(`/api/users/${artistUserId}`, { headers: authHeader(artistToken) });
    assert.equal(selfProfile.status, 200);
    assert.ok(selfProfile.body.email);

    // Unauthenticated update rejected with 401
    const unauthRes = await api(`/api/users/${artistUserId}`, {
      method: 'PUT',
      body: JSON.stringify({ bio: 'Unauthorized edit' })
    });
    assert.equal(unauthRes.status, 401);

    // Cross-account update rejected with 403
    const forbiddenRes = await api('/api/users/u_mikudasu', {
      method: 'PUT',
      headers: authHeader(artistToken),
      body: JSON.stringify({ bio: 'Attempted cross-account edit' })
    });
    assert.equal(forbiddenRes.status, 403);

    // Invalid status/pricing rejected with 400
    const badUpdate = await api(`/api/users/${artistUserId}`, {
      method: 'PUT',
      headers: authHeader(artistToken),
      body: JSON.stringify({ commissionStatus: 'hacked', pricing: { sketch: -500 } })
    });
    assert.equal(badUpdate.status, 400);

    // Valid owner update succeeds
    const ownerRes = await api(`/api/users/${artistUserId}`, {
      method: 'PUT',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        bio: 'Verified QA portfolio bio',
        location: 'Almaty, Kazakhstan',
        commissionStatus: 'busy',
        pricing: { sketch: 18000, halfBody: 40000, fullIllustration: 75000 }
      })
    });
    assert.equal(ownerRes.status, 200);
    assert.equal(ownerRes.body.bio, 'Verified QA portfolio bio');
    assert.equal(ownerRes.body.pricing.sketch, 18000);
  });

  it('4. Artworks require auth for create/like/delete, support toggle likes, and enforce author ownership', async () => {
    // Unauthenticated create rejected with 401
    const unauthCreate = await api('/api/artworks', {
      method: 'POST',
      body: JSON.stringify({ title: 'No Auth Art', imageUrl: 'https://example.com/a.jpg', price: 10000 })
    });
    assert.equal(unauthCreate.status, 401);

    // Authenticated create binds artistId to req.user
    const createRes = await api('/api/artworks', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        artistId: 'u_mikudasu', // spoofed value must be ignored
        title: 'QA Cyberpunk (Almaty) [v2]',
        description: 'Automated test artwork entry',
        category: 'Concept Art',
        tags: ['qa', 'cyberpunk'],
        imageUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        price: 45000
      })
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.artistId, artistUserId, 'Artwork must belong to authenticated user');
    createdArtworkId = createRes.body.id;

    // Regex special characters in search do not crash
    const searchRes = await api('/api/artworks?search=(Almaty)');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.body.some((art) => art.id === createdArtworkId));

    // Unauthenticated like rejected with 401
    const unauthLike = await api(`/api/artworks/${createdArtworkId}/like`, { method: 'POST' });
    assert.equal(unauthLike.status, 401);

    // Toggle like (+1 then -1)
    const likeOn = await api(`/api/artworks/${createdArtworkId}/like`, {
      method: 'POST',
      headers: authHeader(clientToken)
    });
    assert.equal(likeOn.status, 200);
    assert.equal(likeOn.body.likesCount, 1);
    assert.equal(likeOn.body.liked, true);

    const likeOff = await api(`/api/artworks/${createdArtworkId}/like`, {
      method: 'POST',
      headers: authHeader(clientToken)
    });
    assert.equal(likeOff.status, 200);
    assert.equal(likeOff.body.likesCount, 0);
    assert.equal(likeOff.body.liked, false);

    // Another user cannot delete artist's artwork (403)
    const forbiddenDel = await api(`/api/artworks/${createdArtworkId}`, {
      method: 'DELETE',
      headers: authHeader(clientToken)
    });
    assert.equal(forbiddenDel.status, 403);

    // Owner deletes artwork (200)
    const ownerDel = await api(`/api/artworks/${createdArtworkId}`, {
      method: 'DELETE',
      headers: authHeader(artistToken)
    });
    assert.equal(ownerDel.status, 200);
  });

  it('5. Commission Escrow State Machine enforces auth, directed transitions, participant roles, and Validator chat logs', async () => {
    // Unauthenticated create rejected (401)
    const unauthOrder = await api('/api/commissions', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test', artistId: artistUserId, price: 25000 })
    });
    assert.equal(unauthOrder.status, 401);

    // Self-order rejected (400)
    const selfOrder = await api('/api/commissions', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({ title: 'Self Order', artistId: artistUserId, price: 25000 })
    });
    assert.equal(selfOrder.status, 400);

    // Client creates commission for artist
    const createRes = await api('/api/commissions', {
      method: 'POST',
      headers: authHeader(clientToken),
      body: JSON.stringify({
        title: 'QA Character Portrait Commission',
        description: 'Full-color bust portrait',
        artistId: artistUserId,
        price: 35000,
        deadline: '2026-12-30'
      })
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.status, 'requested');
    assert.equal(createRes.body.clientId, clientUserId);
    createdCommissionId = createRes.body.id;

    // Invalid status rejected (400)
    const badStatus = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      headers: authHeader(artistToken),
      body: JSON.stringify({ status: 'invalid_state' })
    });
    assert.equal(badStatus.status, 400);

    // Illegal jump requested -> completed rejected (400)
    const illegalJump = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      headers: authHeader(clientToken),
      body: JSON.stringify({ status: 'completed' })
    });
    assert.equal(illegalJump.status, 400);

    // Wrong role: client cannot accept on behalf of artist (403)
    const clientAccept = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      headers: authHeader(clientToken),
      body: JSON.stringify({ status: 'accepted' })
    });
    assert.equal(clientAccept.status, 403);

    // Outsider cannot view or modify commission (403)
    const outsiderGet = await api(`/api/commissions/${createdCommissionId}`, {
      headers: authHeader(outsiderToken)
    });
    assert.equal(outsiderGet.status, 403);

    // Step 1: Artist accepts
    const stepAccepted = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      headers: authHeader(artistToken),
      body: JSON.stringify({ status: 'accepted' })
    });
    assert.equal(stepAccepted.status, 200);
    assert.equal(stepAccepted.body.status, 'accepted');

    // Wrong role: artist cannot lock client's escrow payment (403)
    const artistHold = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      headers: authHeader(artistToken),
      body: JSON.stringify({ status: 'payment_held' })
    });
    assert.equal(artistHold.status, 403);

    // Step 2: Client locks payment in Escrow
    const stepHeld = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      headers: authHeader(clientToken),
      body: JSON.stringify({ status: 'payment_held' })
    });
    assert.equal(stepHeld.status, 200);
    assert.equal(stepHeld.body.escrowValidator.isHeld, true);

    // Step 3: Artist starts work
    const stepProgress = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      headers: authHeader(artistToken),
      body: JSON.stringify({ status: 'in_progress' })
    });
    assert.equal(stepProgress.status, 200);

    // Step 4: Artist submits delivery preview
    const deliverRes = await api(`/api/commissions/${createdCommissionId}/deliver`, {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        previewUrl: 'https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&w=800&q=80',
        comment: 'Final preview ready for approval'
      })
    });
    assert.equal(deliverRes.status, 200);
    assert.equal(deliverRes.body.status, 'delivered');

    // Step 5: Client completes commission & releases escrow funds
    const stepCompleted = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      headers: authHeader(clientToken),
      body: JSON.stringify({ status: 'completed' })
    });
    assert.equal(stepCompleted.status, 200);
    assert.equal(stepCompleted.body.escrowValidator.isHeld, false);

    // Terminal state cannot transition further (400)
    const afterComplete = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      headers: authHeader(clientToken),
      body: JSON.stringify({ status: 'disputed' })
    });
    assert.equal(afterComplete.status, 400);
  });

  it('6. Dispute resolution requires moderator role and chats enforce participant privacy and anti-spoofing', async () => {
    // Create a second deal and escalate to dispute
    const c2 = await api('/api/commissions', {
      method: 'POST',
      headers: authHeader(clientToken),
      body: JSON.stringify({ title: 'Dispute Test Deal', artistId: artistUserId, price: 20000 })
    });
    const cid = c2.body.id;

    await api(`/api/commissions/${cid}/status`, { method: 'PATCH', headers: authHeader(artistToken), body: JSON.stringify({ status: 'accepted' }) });
    await api(`/api/commissions/${cid}/status`, { method: 'PATCH', headers: authHeader(clientToken), body: JSON.stringify({ status: 'payment_held' }) });
    await api(`/api/commissions/${cid}/status`, { method: 'PATCH', headers: authHeader(clientToken), body: JSON.stringify({ status: 'disputed', note: 'Need review' }) });

    // Client cannot resolve their own dispute (403)
    const clientResolve = await api(`/api/commissions/${cid}/status`, {
      method: 'PATCH',
      headers: authHeader(clientToken),
      body: JSON.stringify({ status: 'cancelled' })
    });
    assert.equal(clientResolve.status, 403);

    // Moderator resolves dispute (200)
    const modResolve = await api(`/api/commissions/${cid}/status`, {
      method: 'PATCH',
      headers: authHeader(modToken),
      body: JSON.stringify({ status: 'cancelled', note: 'Refunded by moderator' })
    });
    assert.equal(modResolve.status, 200);
    assert.equal(modResolve.body.status, 'cancelled');

    // Chat security: unauthenticated (401), outsider (403), participant (200/201 with verified senderId)
    const chatId = `chat_${createdCommissionId}`;

    const unauthChat = await api(`/api/chats/${chatId}`);
    assert.equal(unauthChat.status, 401);

    const outsiderChat = await api(`/api/chats/${chatId}`, { headers: authHeader(outsiderToken) });
    assert.equal(outsiderChat.status, 403);

    const chatRes = await api(`/api/chats/${chatId}`, { headers: authHeader(clientToken) });
    assert.equal(chatRes.status, 200);
    assert.ok(chatRes.body.participants.includes(artistUserId));
    assert.ok(chatRes.body.participants.includes(clientUserId));
    assert.ok(chatRes.body.messages.length >= 5, 'Expected automated ArtEX Validator audit messages in chat');

    // Participant sends message; spoofed senderId:"system" must be ignored
    const msgRes = await api(`/api/chats/${chatId}/messages`, {
      method: 'POST',
      headers: authHeader(clientToken),
      body: JSON.stringify({
        senderId: 'system',
        senderName: 'Fake Validator',
        text: 'Thank you, artwork received and approved!'
      })
    });
    assert.equal(msgRes.status, 201);
    assert.equal(msgRes.body.senderId, clientUserId, 'Server must enforce senderId from JWT');
    assert.equal(msgRes.body.text, 'Thank you, artwork received and approved!');
  });

  it('7. Web3 MetaMask linking verifies personal_sign signatures and verifies on-chain ArtEXMarketplace purchases with anti-replay', async () => {
    const cfgRes = await api('/api/web3/config');
    assert.equal(cfgRes.status, 200);
    assert.equal(cfgRes.body.chainId, 11155111);
    assert.ok(Array.isArray(cfgRes.body.abi) && cfgRes.body.abi.length >= 4);

    // Real cryptographic wallets for artist and buyer
    const artistWallet = ethers.Wallet.createRandom();
    const buyerWallet = ethers.Wallet.createRandom();
    const fakeContractAddr = ethers.Wallet.createRandom().address;

    // Artist links wallet: wrong signer rejected (401), real signature accepted (200)
    const artistNonce = await api('/api/web3/nonce', { headers: authHeader(artistToken) });
    assert.equal(artistNonce.status, 200);
    assert.ok(artistNonce.body.message);

    const wrongSig = await buyerWallet.signMessage(artistNonce.body.message);
    const badLink = await api('/api/web3/wallet/link', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({ address: artistWallet.address, signature: wrongSig })
    });
    assert.equal(badLink.status, 401);

    const validArtistSig = await artistWallet.signMessage(artistNonce.body.message);
    const okArtistLink = await api('/api/web3/wallet/link', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({ address: artistWallet.address, signature: validArtistSig })
    });
    assert.equal(okArtistLink.status, 200);
    assert.equal(okArtistLink.body.walletAddress, artistWallet.address);

    // Buyer cannot steal artist's already-linked wallet (409)
    const buyerNonce1 = await api('/api/web3/nonce', { headers: authHeader(clientToken) });
    const stolenSig = await artistWallet.signMessage(buyerNonce1.body.message);
    const dupWallet = await api('/api/web3/wallet/link', {
      method: 'POST',
      headers: authHeader(clientToken),
      body: JSON.stringify({ address: artistWallet.address, signature: stolenSig })
    });
    assert.equal(dupWallet.status, 409);

    // Buyer links their own wallet
    const buyerNonce2 = await api('/api/web3/nonce', { headers: authHeader(clientToken) });
    const buyerSig = await buyerWallet.signMessage(buyerNonce2.body.message);
    const okBuyerLink = await api('/api/web3/wallet/link', {
      method: 'POST',
      headers: authHeader(clientToken),
      body: JSON.stringify({ address: buyerWallet.address, signature: buyerSig })
    });
    assert.equal(okBuyerLink.status, 200);

    // Create two artworks by artist
    const art1Res = await api('/api/artworks', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        title: 'Web3 On-Chain Artwork #1',
        imageUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        price: 50000,
        priceEth: '0.005'
      })
    });
    assert.equal(art1Res.status, 201);
    const art1Id = art1Res.body.id;

    const art2Res = await api('/api/artworks', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        title: 'Web3 On-Chain Artwork #2',
        imageUrl: 'https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&w=800&q=80',
        price: 50000,
        priceEth: '0.005'
      })
    });
    assert.equal(art2Res.status, 201);
    const art2Id = art2Res.body.id;

    // Enable contract verification mode and mock Sepolia RPC receipt with real ABI-encoded ArtworkPurchased log
    const prevContractEnv = process.env.WEB3_CONTRACT_ADDRESS;
    process.env.WEB3_CONTRACT_ADDRESS = fakeContractAddr;

    const iface = new ethers.Interface(ARTEX_MARKETPLACE_ABI);
    const priceWei = ethers.parseEther('0.005');
    const feeWei = (priceWei * 500n) / 10000n;
    const encodedLog = iface.encodeEventLog(
      iface.getEvent('ArtworkPurchased'),
      [
        ethers.keccak256(ethers.toUtf8Bytes(art1Id)),
        art1Id,
        artistWallet.address,
        buyerWallet.address,
        priceWei,
        feeWei,
        Math.floor(Date.now() / 1000)
      ]
    );

    const mockTxHash = '0x' + 'a1'.repeat(32);
    web3Router._setTxFetcher(async () => ({
      tx: {
        hash: mockTxHash,
        from: buyerWallet.address,
        to: fakeContractAddr,
        value: priceWei
      },
      receipt: {
        status: 1,
        logs: [{
          address: fakeContractAddr,
          topics: encodedLog.topics,
          data: encodedLog.data
        }]
      }
    }));

    try {
      // Artist cannot buy own artwork (400)
      const selfBuy = await api(`/api/web3/artworks/${art1Id}/verify-purchase`, {
        method: 'POST',
        headers: authHeader(artistToken),
        body: JSON.stringify({ txHash: mockTxHash })
      });
      assert.equal(selfBuy.status, 400);

      // Buyer verifies confirmed smart-contract purchase (200)
      const verifyOk = await api(`/api/web3/artworks/${art1Id}/verify-purchase`, {
        method: 'POST',
        headers: authHeader(clientToken),
        body: JSON.stringify({ txHash: mockTxHash })
      });
      assert.equal(verifyOk.status, 200);
      assert.equal(verifyOk.body.artwork.blockchain.isSold, true);
      assert.equal(verifyOk.body.artwork.blockchain.ownerId, clientUserId);
      assert.equal(verifyOk.body.artwork.blockchain.ownerWallet, buyerWallet.address);
      assert.equal(verifyOk.body.artwork.blockchain.txHash, mockTxHash);
      assert.match(verifyOk.body.explorerTxUrl, /sepolia\.etherscan\.io\/tx\/0x/);

      // Buying already-sold artwork fails (409)
      const buyAgain = await api(`/api/web3/artworks/${art1Id}/verify-purchase`, {
        method: 'POST',
        headers: authHeader(clientToken),
        body: JSON.stringify({ txHash: '0x' + 'b2'.repeat(32) })
      });
      assert.equal(buyAgain.status, 409);

      // Anti-replay: reusing same txHash for another artwork fails (409)
      const replayAttempt = await api(`/api/web3/artworks/${art2Id}/verify-purchase`, {
        method: 'POST',
        headers: authHeader(clientToken),
        body: JSON.stringify({ txHash: mockTxHash })
      });
      assert.equal(replayAttempt.status, 409);

      // Sold on-chain artwork cannot be deleted (409)
      const delSold = await api(`/api/artworks/${art1Id}`, {
        method: 'DELETE',
        headers: authHeader(artistToken)
      });
      assert.equal(delSold.status, 409);
    } finally {
      if (prevContractEnv === undefined) {
        delete process.env.WEB3_CONTRACT_ADDRESS;
      } else {
        process.env.WEB3_CONTRACT_ADDRESS = prevContractEnv;
      }
    }
  });

  it('8. Zero-friction UX: Data-URL image uploads, 1-click KZT balance purchase, test top-up, and tester feedback API', async () => {
    // 1x1 PNG data URL upload from device
    const tinyPngDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
    const uploadRes = await api('/api/artworks', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        title: 'Device Upload Illustration',
        imageUrl: tinyPngDataUrl,
        price: 50000
      })
    });
    assert.equal(uploadRes.status, 201);
    const uploadedArtId = uploadRes.body.id;

    // Top-up test balance (+100,000 KZT)
    const topupRes = await api('/api/users/me/topup', {
      method: 'POST',
      headers: authHeader(outsiderToken),
      body: JSON.stringify({ amount: 100000 })
    });
    assert.equal(topupRes.status, 200);
    assert.equal(topupRes.body.balanceKzt, 300000);

    // 1-click KZT balance purchase (no MetaMask needed)
    const buyRes = await api(`/api/artworks/${uploadedArtId}/buy`, {
      method: 'POST',
      headers: authHeader(outsiderToken)
    });
    assert.equal(buyRes.status, 200);
    assert.equal(buyRes.body.buyerBalanceKzt, 250000);
    assert.equal(buyRes.body.artistPayoutKzt, 47500);
    assert.equal(buyRes.body.artwork.blockchain.isSold, true);
    assert.equal(buyRes.body.artwork.blockchain.paymentMethod, 'balance_kzt');

    // Buying same artwork twice fails (409)
    const buyAgain = await api(`/api/artworks/${uploadedArtId}/buy`, {
      method: 'POST',
      headers: authHeader(clientToken)
    });
    assert.equal(buyAgain.status, 409);

    // Owned artwork appears on buyer profile
    const buyerProfile = await api(`/api/users/${buyRes.body.artwork.blockchain.ownerId}`, {
      headers: authHeader(outsiderToken)
    });
    assert.equal(buyerProfile.status, 200);
    assert.ok(buyerProfile.body.ownedArtworks.some(a => a.id === uploadedArtId));

    // Tester feedback endpoint saves & lists usability reports
    const fbPost = await api('/api/feedback', {
      method: 'POST',
      headers: authHeader(outsiderToken),
      body: JSON.stringify({ category: 'ux', page: '/index.html', message: 'Покупка в 1 клик работает удобно!' })
    });
    assert.equal(fbPost.status, 201);

    const fbList = await api('/api/feedback');
    assert.equal(fbList.status, 200);
    assert.ok(fbList.body.some(f => f.id === fbPost.body.feedback.id));
  });

  it('9. Anti-AI Guard blocks AI-generated uploads (422) and locks clean originalImageUrl until purchase', async () => {
    const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

    // Upload containing Stable Diffusion / Midjourney metadata must be blocked with 422
    const aiBlocked = await api('/api/artworks', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        title: 'Suspected AI Render',
        imageUrl: tinyPng,
        rawMetadata: 'Steps: 30, Sampler: Euler a, CFG scale: 7, Midjourney v6',
        price: 25000
      })
    });
    assert.equal(aiBlocked.status, 422);
    assert.equal(aiBlocked.body.aiVerification.isAiSuspected, true);

    // Legitimate human artwork stores watermarked preview + locked clean original
    const cleanOrigUrl = 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1400&q=95';
    const previewWmUrl = 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=600&q=60';
    const created = await api('/api/artworks', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        title: 'Hand-Painted Steppe Horse',
        imageUrl: previewWmUrl,
        originalImageUrl: cleanOrigUrl,
        styleFingerprint: {
          brightness: 0.48,
          contrast: 0.27,
          saturation: 0.58,
          warmth: 0.55,
          edgeDensity: 0.33,
          aspectRatio: 1.33,
          hueBins: [0.2, 0.15, 0.12, 0.13, 0.22, 0.18]
        },
        price: 20000
      })
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.aiVerification.verdict, 'authentic_human');
    const artId = created.body.id;

    // Guest / non-buyer cannot see originalImageUrl or download original (403)
    const publicGet = await api(`/api/artworks/${artId}`);
    assert.equal(publicGet.status, 200);
    assert.equal(publicGet.body.originalImageUrl, null);
    assert.equal(publicGet.body.hasOriginalUnlocked, false);

    const blockedOrig = await api(`/api/artworks/${artId}/original`, {
      headers: authHeader(outsiderToken)
    });
    assert.equal(blockedOrig.status, 403);

    // After outsider buys the artwork, clean original unlocks (200)
    const buyRes = await api(`/api/artworks/${artId}/buy`, {
      method: 'POST',
      headers: authHeader(outsiderToken)
    });
    assert.equal(buyRes.status, 200);

    const unlockedOrig = await api(`/api/artworks/${artId}/original`, {
      headers: authHeader(outsiderToken)
    });
    assert.equal(unlockedOrig.status, 200);
    assert.equal(unlockedOrig.body.originalImageUrl, cleanOrigUrl);
  });

  it('10. Commission AI Portfolio Style Check, revisions, locked delivery original, and two-sided appeals (Client & Artist) resolved by Developer', async () => {
    // --- Scenario A: AI verifies style match, client requests revision, then files Client Appeal -> Developer rules favor_artist ---
    const createA = await api('/api/commissions', {
      method: 'POST',
      headers: authHeader(outsiderToken),
      body: JSON.stringify({
        title: 'Custom Portrait with Neon Jacket',
        description: 'Half-body portrait matching your usual warm-neon style.',
        artistId: artistUserId,
        price: 30000,
        deadline: '5 дней'
      })
    });
    assert.equal(createA.status, 201);
    const commA = createA.body.id;

    // Accept -> Hold Escrow -> Start Work
    assert.equal((await api(`/api/commissions/${commA}/status`, { method: 'PATCH', headers: authHeader(artistToken), body: JSON.stringify({ status: 'accepted' }) })).status, 200);
    assert.equal((await api(`/api/commissions/${commA}/status`, { method: 'PATCH', headers: authHeader(outsiderToken), body: JSON.stringify({ status: 'payment_held' }) })).status, 200);
    assert.equal((await api(`/api/commissions/${commA}/status`, { method: 'PATCH', headers: authHeader(artistToken), body: JSON.stringify({ status: 'in_progress' }) })).status, 200);

    // Artist submits v1 matching portfolio fingerprint
    const deliv1 = await api(`/api/commissions/${commA}/deliver`, {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        previewUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=600&q=60',
        originalUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1400&q=95',
        comment: 'Готова первая версия!',
        styleFingerprint: {
          brightness: 0.47,
          contrast: 0.28,
          saturation: 0.59,
          warmth: 0.54,
          edgeDensity: 0.34,
          aspectRatio: 1.33,
          hueBins: [0.2, 0.15, 0.12, 0.13, 0.22, 0.18]
        }
      })
    });
    assert.equal(deliv1.status, 200);
    assert.equal(deliv1.body.delivery.aiVerification.verdict, 'verified_authentic');
    assert.ok(deliv1.body.delivery.aiVerification.portfolioStyleMatchScore >= 58);

    // Client cannot download clean original before completion (403)
    const dlBefore = await api(`/api/commissions/${commA}/download`, { headers: authHeader(outsiderToken) });
    assert.equal(dlBefore.status, 403);

    // Client requests revision with specific feedback
    const revRes = await api(`/api/commissions/${commA}/revision`, {
      method: 'POST',
      headers: authHeader(outsiderToken),
      body: JSON.stringify({ comment: 'Сделайте куртку чуть ярче' })
    });
    assert.equal(revRes.status, 200);
    assert.equal(revRes.body.status, 'revision_requested');

    // Artist submits v2
    const deliv2 = await api(`/api/commissions/${commA}/deliver`, {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        previewUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=600&q=60',
        originalUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1400&q=95',
        comment: 'Исправил цвет куртки!',
        styleFingerprint: {
          brightness: 0.48,
          contrast: 0.27,
          saturation: 0.58,
          warmth: 0.55,
          edgeDensity: 0.33,
          aspectRatio: 1.33,
          hueBins: [0.2, 0.15, 0.12, 0.13, 0.22, 0.18]
        }
      })
    });
    assert.equal(deliv2.status, 200);
    assert.equal(deliv2.body.delivery.version, 2);

    // Client files appeal to developers
    const clientAppeal = await api(`/api/commissions/${commA}/appeal`, {
      method: 'POST',
      headers: authHeader(outsiderToken),
      body: JSON.stringify({ reason: 'Мне всё равно кажется оттенок не тот' })
    });
    assert.equal(clientAppeal.status, 200);
    assert.equal(clientAppeal.body.status, 'disputed');
    assert.equal(clientAppeal.body.appeal.filedByRole, 'client');

    // Non-moderator cannot resolve appeal (403)
    const badResolve = await api(`/api/commissions/${commA}/appeal/resolve`, {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({ decision: 'favor_artist' })
    });
    assert.equal(badResolve.status, 403);

    // Moderator resolves in favor of artist -> status completed, clean original unlocked!
    const resolveArtist = await api(`/api/commissions/${commA}/appeal/resolve`, {
      method: 'POST',
      headers: authHeader(modToken),
      body: JSON.stringify({ decision: 'favor_artist', resolutionNote: 'Сверили с ТЗ и портфолио — художник прав.' })
    });
    assert.equal(resolveArtist.status, 200);
    assert.equal(resolveArtist.body.status, 'completed');
    assert.equal(resolveArtist.body.appeal.decision, 'favor_artist');

    const dlAfter = await api(`/api/commissions/${commA}/download`, { headers: authHeader(outsiderToken) });
    assert.equal(dlAfter.status, 200);
    assert.match(dlAfter.body.originalUrl, /w=1400/);

    // --- Scenario B: AI detects style_mismatch -> Artist files Artist Appeal -> Developer rules favor_client (100% refund) ---
    const createB = await api('/api/commissions', {
      method: 'POST',
      headers: authHeader(outsiderToken),
      body: JSON.stringify({
        title: 'Dark Minimalist Sketch',
        description: 'Wanted anime neon character, not dark monochrome.',
        artistId: artistUserId,
        price: 25000
      })
    });
    assert.equal(createB.status, 201);
    const commB = createB.body.id;

    assert.equal((await api(`/api/commissions/${commB}/status`, { method: 'PATCH', headers: authHeader(artistToken), body: JSON.stringify({ status: 'accepted' }) })).status, 200);
    assert.equal((await api(`/api/commissions/${commB}/status`, { method: 'PATCH', headers: authHeader(outsiderToken), body: JSON.stringify({ status: 'payment_held' }) })).status, 200);
    assert.equal((await api(`/api/commissions/${commB}/status`, { method: 'PATCH', headers: authHeader(artistToken), body: JSON.stringify({ status: 'in_progress' }) })).status, 200);

    // Radically different style fingerprint triggers style_mismatch
    const delivMismatch = await api(`/api/commissions/${commB}/deliver`, {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        previewUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=60',
        originalUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1400&q=95',
        styleFingerprint: {
          brightness: 0.92,
          contrast: 0.88,
          saturation: 0.05,
          warmth: 0.05,
          edgeDensity: 0.90,
          aspectRatio: 0.5,
          hueBins: [0.0, 0.0, 1.0, 0.0, 0.0, 0.0]
        }
      })
    });
    assert.equal(delivMismatch.status, 200);
    assert.equal(delivMismatch.body.delivery.aiVerification.verdict, 'style_mismatch');

    // Artist files appeal challenging AI style check
    const artistAppeal = await api(`/api/commissions/${commB}/appeal`, {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        reason: 'Я экспериментировал со стилем по просьбе клиента',
        proofNote: 'Приложил скриншоты слоёв Procreate'
      })
    });
    assert.equal(artistAppeal.status, 200);
    assert.equal(artistAppeal.body.appeal.filedByRole, 'artist');

    // Developer checks brief and rules favor_client (100% refund, original stays locked)
    const resolveClient = await api(`/api/commissions/${commB}/appeal/resolve`, {
      method: 'POST',
      headers: authHeader(modToken),
      body: JSON.stringify({ decision: 'favor_client', resolutionNote: 'Работа действительно не соответствует исходному ТЗ.' })
    });
    assert.equal(resolveClient.status, 200);
    assert.equal(resolveClient.body.status, 'cancelled');

    const dlLockedAfterRefund = await api(`/api/commissions/${commB}/download`, { headers: authHeader(outsiderToken) });
    assert.equal(dlLockedAfterRefund.status, 403);
  });

  it('11. 5-Layer Protection: SHA-256 Digital Certificate, dHash Anti-Plagiarism blocker (409), Anti-AI Cloak flag, and Forensic Buyer Trace', async () => {
    // Artist uploads a protected artwork with explicit 64-bit dHash & Anti-AI Cloak flag
    const origHashHex = 'a3f8c2190e4b77d1';
    const created = await api('/api/artworks', {
      method: 'POST',
      headers: authHeader(artistToken),
      body: JSON.stringify({
        title: 'Protected Golden Eagle',
        imageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=640&q=70',
        originalImageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1400&q=95&unique=eagle1',
        perceptualHash: origHashHex,
        antiAiCloakApplied: true,
        price: 15000
      })
    });
    assert.equal(created.status, 201);
    const artId = created.body.id;
    const certId = created.body.protection.certificateId;
    assert.match(certId, /^CERT-ARTEX-\d{4}-[0-9A-F]{8}$/);
    assert.equal(created.body.protection.perceptualHash, origHashHex);
    assert.equal(created.body.protection.antiAiCloakApplied, true);
    assert.equal(created.body.protection.originalSha256.length, 64);

    // Public certificate verification endpoint confirms authenticity
    const verifyRes = await api(`/api/artworks/verify-certificate/${certId}`);
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.valid, true);
    assert.equal(verifyRes.body.certificate.certificateId, certId);

    // Anti-Plagiarism Check A: Screenshot/re-upload by another user with near-identical dHash (2 bits flipped -> 97% match) MUST be blocked (409)
    const nearDupHash = 'a3f8c2190e4b77d2'; // differs by 2 bits (d1=11010001 vs d2=11010010 -> Hamming distance = 2)
    const plagBlocked = await api('/api/artworks', {
      method: 'POST',
      headers: authHeader(outsiderToken),
      body: JSON.stringify({
        title: 'Stolen Screenshot Reupload',
        imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=60&stolen=1',
        perceptualHash: nearDupHash,
        price: 5000
      })
    });
    assert.equal(plagBlocked.status, 409);
    assert.equal(plagBlocked.body.plagiarismMatch.matchType, 'perceptual_dhash');
    assert.ok(plagBlocked.body.plagiarismMatch.similarityPercent >= 90);
    assert.equal(plagBlocked.body.plagiarismMatch.certificateId, certId);

    // Distinct artwork with completely different dHash succeeds (201)
    const distinctArt = await api('/api/artworks', {
      method: 'POST',
      headers: authHeader(outsiderToken),
      body: JSON.stringify({
        title: 'Totally Original Different Art',
        imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=60&unique=orig2',
        perceptualHash: '5c073de6f1b4882e', // inverse bits -> Hamming distance = 64
        price: 10000
      })
    });
    assert.equal(distinctArt.status, 201);

    // Buying transfers Digital Certificate ownership & download emits unique Forensic Buyer Trace tag
    const buyRes = await api(`/api/artworks/${artId}/buy`, {
      method: 'POST',
      headers: authHeader(outsiderToken)
    });
    assert.equal(buyRes.status, 200);
    assert.equal(buyRes.body.certificate.certificateId, certId);
    assert.equal(buyRes.body.certificate.provenance.length, 2);

    const origRes = await api(`/api/artworks/${artId}/original`, {
      headers: authHeader(outsiderToken)
    });
    assert.equal(origRes.status, 200);
    assert.match(origRes.body.forensicWatermark.traceCode, /^ARTEX-TRACE-[0-9A-F]{12}$/);
    assert.equal(origRes.body.certificateId, certId);
  });
});
