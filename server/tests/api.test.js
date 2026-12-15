import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../app.js';

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await once(server, 'close');
});

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.json();
  return { response, body };
}

test('GET /api/health reports a healthy service', async () => {
  const { response, body } = await request('/api/health');
  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'mediadown');
  assert.ok(response.headers.get('x-request-id'));
  assert.equal(typeof body.uptimeSeconds, 'number');
});

test('GET /api/platforms lists seven adapters and configured limits', async () => {
  const { response, body } = await request('/api/platforms');
  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.platforms.length, 7);
  assert.deepEqual(
    body.platforms.map((platform) => platform.id),
    ['youtube', 'facebook', 'instagram', 'tiktok', 'x', 'pinterest', 'reddit'],
  );
  assert.ok(body.limits.maxDownloadMb > 0);
  assert.ok(body.limits.maxArchiveMb >= body.limits.maxDownloadMb);
  assert.ok(body.limits.maxCarouselItems > 0);
});

test('POST /api/download/analyze requires a URL', async () => {
  const { response, body } = await request('/api/download/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(response.status, 400);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'INVALID_REQUEST');
  assert.ok(body.requestId);
});

test('POST /api/download/analyze rejects malformed URLs without touching a platform', async () => {
  const { response, body } = await request('/api/download/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'not-a-real-url' }),
  });
  assert.equal(response.status, 400);
  assert.equal(body.error.code, 'INVALID_URL');
});

test('POST /api/download/analyze rejects unsupported hosts', async () => {
  const { response, body } = await request('/api/download/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'https://vimeo.com/123456789' }),
  });
  assert.equal(response.status, 422);
  assert.equal(body.error.code, 'UNSUPPORTED_PLATFORM');
});

test('POST /api/download/start validates its payload', async () => {
  const { response, body } = await request('/api/download/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemIndex: 0 }),
  });
  assert.equal(response.status, 400);
  assert.equal(body.error.code, 'INVALID_REQUEST');
});

test('GET /api/download/jobs/:id reports unknown jobs clearly', async () => {
  const { response, body } = await request('/api/download/jobs/00000000-0000-4000-8000-000000000000');
  assert.equal(response.status, 404);
  assert.equal(body.error.code, 'JOB_NOT_FOUND');
});

test('unknown API routes return a structured 404', async () => {
  const { response, body } = await request('/api/does-not-exist');
  assert.equal(response.status, 404);
  assert.equal(body.error.code, 'NOT_FOUND');
});

test('cross-origin requests from unlisted origins are rejected', async () => {
  const { response, body } = await request('/api/health', {
    headers: { Origin: 'https://malicious.example' },
  });
  assert.equal(response.status, 403);
  assert.equal(body.error.code, 'CORS_NOT_ALLOWED');
});
