'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { startApp } = require('./helpers');

const KEY = 'test-api-key-with-at-least-32-characters';

test('X-API-Key grants access when API_KEY is configured', async () => {
  const t = await startApp({ configOverrides: { apiKey: KEY } });
  assert.equal((await t.request('/api/devices', { headers: { 'X-API-Key': KEY } })).status, 200);
  assert.equal((await t.request('/api/devices', { headers: { 'X-API-Key': 'wrong' } })).status, 401);
  assert.equal((await t.request('/api/devices')).status, 401);
  await t.close();
});

test('X-API-Key is ignored when API_KEY is not configured', async () => {
  const t = await startApp();
  assert.equal((await t.request('/api/devices', { headers: { 'X-API-Key': KEY } })).status, 401);
  await t.close();
});
