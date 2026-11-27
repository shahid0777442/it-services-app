const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createServer, loadConfig } = require('../src/server');

let server;
let base;
before(async () => {
  server = createServer(loadConfig({ ADMIN_TOKEN: 'test-only-token', COMPANY_NAME: 'Test Co' }));
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (body) => fetch(`${base}/api/contact`, { method: 'POST', body });

test('health check', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
});

test('pages and assets load', async () => {
  for (const p of ['/', '/styles.css', '/app.js', '/api/services']) {
    assert.equal((await fetch(base + p)).status, 200, p);
  }
});

test('env vars are used and secret is not exposed', async () => {
  const text = await (await fetch(`${base}/api/info`)).text();
  assert.match(text, /Test Co/);
  assert.doesNotMatch(text, /test-only-token/);
});

test('contact validation', async () => {
  assert.equal((await post('not json')).status, 400);
  assert.equal((await post('{"name":"A","email":"bad","message":"x"}')).status, 400);
  assert.equal((await post('x'.repeat(20000))).status, 413);
  assert.equal((await post('{"name":"A","email":"a@b.com","message":"Hi"}')).status, 201);
});

test('messages require the admin token', async () => {
  assert.equal((await fetch(`${base}/api/messages`)).status, 401);
  const res = await fetch(`${base}/api/messages`, { headers: { Authorization: 'Bearer test-only-token' } });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).length, 1);
});

test('unknown and traversal paths return 404', async () => {
  for (const p of ['/nope', '/../package.json', '/%2e%2e/src/server.js', '/constructor']) {
    assert.equal((await fetch(base + p)).status, 404, p);
  }
});
