const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Ensure deterministic offline test mode with an explicit JWT secret
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'artex_test_secret_key_2026';

const app = require('../server');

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

describe('ArtEX MVP Verification Suite (CLO1 & CLO3)', () => {
  let registeredToken = '';
  let registeredUserId = '';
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

  it('MVP-6: GET /api/health returns 200 OK with application status and DB mode', async () => {
    const res = await api('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.match(res.body.app, /ArtEX/i);
    assert.ok(res.body.database);
  });

  it('MVP-1: Auth registers a hashed user, blocks duplicates, logs in, rejects bad password, and resolves /api/auth/me', async () => {
    const uniqueSuffix = Date.now();
    const payload = {
      username: `qa_artist_${uniqueSuffix}`,
      email: `qa_${uniqueSuffix}@artex.kz`,
      password: 'SecurePassword123!',
      role: 'artist'
    };

    const registerRes = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    assert.equal(registerRes.status, 201);
    assert.ok(registerRes.body.token);
    assert.equal(registerRes.body.user.username, payload.username);
    assert.equal(registerRes.body.user.password, undefined, 'Password hash must never leak in API response');

    registeredToken = registerRes.body.token;
    registeredUserId = registerRes.body.user.id;

    // Duplicate registration should fail with 409
    const dupRes = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    assert.equal(dupRes.status, 409);

    // Invalid password should fail with 401
    const badLoginRes = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: payload.email, password: 'WrongPassword!' })
    });
    assert.equal(badLoginRes.status, 401);

    // Valid login succeeds and issues JWT
    const loginRes = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: payload.email, password: payload.password })
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);

    // Authenticated /me resolves active user
    const meRes = await api('/api/auth/me', {
      headers: { Authorization: `Bearer ${registeredToken}` }
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.id, registeredUserId);
  });

  it('MVP-3: Users directory lists artists and PUT /api/users/:id enforces profile ownership', async () => {
    const listRes = await api('/api/users?role=artist');
    assert.equal(listRes.status, 200);
    assert.ok(Array.isArray(listRes.body));
    assert.ok(listRes.body.length >= 1);

    // Unauthenticated update rejected with 401
    const unauthRes = await api(`/api/users/${registeredUserId}`, {
      method: 'PUT',
      body: JSON.stringify({ bio: 'Unauthorized edit' })
    });
    assert.equal(unauthRes.status, 401);

    // Updating someone else's profile rejected with 403
    const forbiddenRes = await api('/api/users/u_mikudasu', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${registeredToken}` },
      body: JSON.stringify({ bio: 'Attempted cross-account edit' })
    });
    assert.equal(forbiddenRes.status, 403);

    // Owner update succeeds
    const ownerRes = await api(`/api/users/${registeredUserId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${registeredToken}` },
      body: JSON.stringify({ bio: 'Verified QA portfolio bio', location: 'Almaty, Kazakhstan' })
    });
    assert.equal(ownerRes.status, 200);
    assert.equal(ownerRes.body.bio, 'Verified QA portfolio bio');
  });

  it('MVP-2: Artworks can be listed, filtered, created, and liked', async () => {
    const initialRes = await api('/api/artworks');
    assert.equal(initialRes.status, 200);
    assert.ok(Array.isArray(initialRes.body));

    const createRes = await api('/api/artworks', {
      method: 'POST',
      body: JSON.stringify({
        artistId: registeredUserId,
        title: 'QA Test Cyberpunk Skyline',
        description: 'Automated test artwork entry',
        category: 'Concept Art',
        tags: ['qa', 'cyberpunk'],
        imageUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
        price: 45000
      })
    });
    assert.equal(createRes.status, 201);
    assert.ok(createRes.body.id);
    createdArtworkId = createRes.body.id;

    const searchRes = await api('/api/artworks?search=Cyberpunk');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.body.some((art) => art.id === createdArtworkId));

    const likeRes = await api(`/api/artworks/${createdArtworkId}/like`, {
      method: 'POST'
    });
    assert.equal(likeRes.status, 200);
    assert.equal(likeRes.body.likesCount, 1);
  });

  it('MVP-4 & MVP-5: Commission escrow lifecycle transitions cleanly and posts Validator audit messages to linked chat', async () => {
    const createRes = await api('/api/commissions', {
      method: 'POST',
      body: JSON.stringify({
        title: 'QA Character Portrait Commission',
        description: 'Full-color bust portrait for Track B QA test',
        artistId: 'u_mikudasu',
        clientId: 'u_bakdaulet',
        price: 35000,
        deadline: '2026-12-25'
      })
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.status, 'requested');
    createdCommissionId = createRes.body.id;

    // Invalid status transition rejected with 400
    const badStatusRes = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'invalid_state' })
    });
    assert.equal(badStatusRes.status, 400);

    // Walk full escrow lifecycle
    for (const nextStatus of ['accepted', 'payment_held', 'in_progress']) {
      const stepRes = await api(`/api/commissions/${createdCommissionId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      assert.equal(stepRes.status, 200);
      assert.equal(stepRes.body.status, nextStatus);
    }

    // Submit delivery preview
    const deliverRes = await api(`/api/commissions/${createdCommissionId}/deliver`, {
      method: 'POST',
      body: JSON.stringify({
        previewUrl: 'https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&w=800&q=80',
        comment: 'Final preview ready for client approval'
      })
    });
    assert.equal(deliverRes.status, 200);
    assert.equal(deliverRes.body.status, 'delivered');

    // Complete commission (release escrow funds)
    const completeRes = await api(`/api/commissions/${createdCommissionId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'completed' })
    });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.status, 'completed');

    // Verify linked commission chat exists with ArtEX Validator audit messages and accepts user messages
    const chatId = `chat_${createdCommissionId}`;
    const chatRes = await api(`/api/chats/${chatId}`);
    assert.equal(chatRes.status, 200);
    assert.ok(chatRes.body.messages.length >= 4, 'Expected automated ArtEX Validator audit messages in chat');

    const msgRes = await api(`/api/chats/${chatId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        senderId: 'u_bakdaulet',
        senderName: 'Bakdaulet_Client',
        text: 'Thank you, artwork received and approved!'
      })
    });
    assert.equal(msgRes.status, 201);
    assert.equal(msgRes.body.text, 'Thank you, artwork received and approved!');
  });
});
