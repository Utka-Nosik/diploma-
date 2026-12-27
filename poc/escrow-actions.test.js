const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { RULES, allowedActions } = require('./escrow-actions');

const DB = path.join(__dirname, '..', 'data', 'db.json');
const statuses = Object.keys(RULES);
const roles = ['artist', 'client'];

test('AT-01: only the artist can accept a request', () => {
  assert.deepEqual(allowedActions('requested', 'artist'), ['accepted']);
  assert.deepEqual(allowedActions('requested', 'client'), []);
});

test('AT-02: only the client can lock funds', () => {
  assert.deepEqual(allowedActions('accepted', 'client'), ['payment_held']);
  assert.deepEqual(allowedActions('accepted', 'artist'), []);
});

test('AT-03: the artist starts and delivers the work', () => {
  assert.deepEqual(allowedActions('payment_held', 'artist'), ['in_progress']);
  assert.deepEqual(allowedActions('in_progress', 'artist'), ['delivered']);
});

test('AT-04: only the client approves or disputes a delivery', () => {
  assert.deepEqual(allowedActions('delivered', 'client'), ['completed', 'disputed']);
  assert.deepEqual(allowedActions('delivered', 'artist'), []);
});

test('AT-05: finished or unknown states offer nothing', () => {
  for (const status of ['completed', 'disputed', 'unknown']) {
    for (const role of roles) assert.deepEqual(allowedActions(status, role), []);
  }
});

test('AT-06: baseline, 45 of the 50 buttons shown today are not allowed', () => {
  const shownToday = ['payment_held', 'in_progress', 'delivered', 'completed', 'disputed'];
  let invalid = 0;
  for (const s of statuses) {
    for (const r of roles) {
      invalid += shownToday.filter((a) => !allowedActions(s, r).includes(a)).length;
    }
  }
  assert.equal(invalid, 45);
});

test('AT-07: the current API accepts the full path defined by the rules', async () => {
  delete process.env.MONGODB_URI;
  process.env.JWT_SECRET = 'poc_test_secret';
  const app = require('../server');
  const backup = fs.readFileSync(DB, 'utf8');
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const call = async (method, url, body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return res.json();
  };
  try {
    let deal = await call('POST', '/api/commissions', {
      title: 'PoC deal', artistId: 'u_mikudasu', clientId: 'u_bakdaulet', price: 1000
    });
    while (deal.status !== 'completed') {
      const role = roles.find((r) => allowedActions(deal.status, r).length);
      const [next] = allowedActions(deal.status, role);
      deal = await call('PATCH', `/api/commissions/${deal.id}/status`, { status: next });
      assert.equal(deal.status, next);
    }
  } finally {
    server.close();
    fs.writeFileSync(DB, backup);
  }
});
