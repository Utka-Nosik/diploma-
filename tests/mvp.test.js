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
});
