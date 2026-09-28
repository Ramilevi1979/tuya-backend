'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { startApp, memoryStore, fakeTuya, silent } = require('./helpers');
const { createScheduler } = require('../lib/scheduler');
const { createLog } = require('../lib/log');

test('a manual switch command is logged, newest first, and readable via /api/log', async () => {
  const t = await startApp();
  const token = await t.login();
  await t.request('/api/devices/dev1234/command', {
    method: 'POST', token, body: { commands: [{ code: 'switch_1', value: true }], label: 'דוד' },
  });
  await t.request('/api/devices/dev1234/command', {
    method: 'POST', token, body: { commands: [{ code: 'switch_1', value: false }], label: 'דוד' },
  });
  const res = await t.request('/api/log', { token });
  assert.equal(res.status, 200);
  assert.equal(res.json.entries.length, 2);
  assert.equal(res.json.entries[0].detail, 'כיבוי'); // most recent first
  assert.equal(res.json.entries[0].source, 'manual');
  assert.equal(res.json.entries[0].deviceName, 'דוד');
  assert.equal(res.json.entries[1].detail, 'הדלקה');
  await t.close();
});

test('a failed manual command is still logged, with the error', async () => {
  const t = await startApp({ tuya: Object.assign(fakeTuya(), {
    async sendSwitch() { throw new Error('permission deny'); },
  }) });
  const token = await t.login();
  const res = await t.request('/api/devices/dev1234/command', {
    method: 'POST', token, body: { commands: [{ code: 'switch_1', value: true }] },
  });
  assert.equal(res.status, 500);
  const log = await t.request('/api/log', { token });
  assert.equal(log.json.entries[0].status, 'error');
  assert.equal(log.json.entries[0].error, 'permission deny');
  await t.close();
});

test('/api/log requires a session and respects the limit', async () => {
  const t = await startApp();
  assert.equal((await t.request('/api/log')).status, 401);
  const token = await t.login();
  for (let i = 0; i < 5; i += 1) {
    await t.request('/api/devices/dev1234/command', { method: 'POST', token, body: { commands: [{ code: 'switch_1', value: true }] } });
  }
  const limited = await t.request('/api/log?limit=2', { token });
  assert.equal(limited.json.entries.length, 2);
  await t.close();
});

test('scheduled runs and auto-offs are logged with source "schedule"', async () => {
  const automations = [{
    id: 'a1', title: 'דוד בבוקר', enabled: true, deviceId: 'dev1234', deviceName: 'דוד', type: 'switch',
    action: 'turn_on', time: '07:00', days: [0, 1, 2, 3, 4, 5, 6], durationMinutes: 10, lastRunDate: null,
  }];
  const store = await memoryStore({ automations, pendingOffs: [], log: [] }).init();
  const tuya = fakeTuya();
  const log = createLog(store);
  const scheduler = createScheduler({ store, tuya, timeZone: 'Asia/Jerusalem', graceMinutes: 5, logger: silent, log });

  await scheduler.tick(new Date('2026-09-24T04:00:00Z')); // 07:00 Israel
  await scheduler.tick(new Date('2026-09-24T04:11:00Z')); // 10 minutes later: auto-off

  const entries = store.state.log;
  assert.equal(entries.length, 2);
  assert.equal(entries[0].detail, 'כיבוי אוטומטי'); // most recent = the off
  assert.equal(entries[0].source, 'schedule');
  assert.equal(entries[1].detail, 'הדלקה');
  assert.equal(entries[1].automationTitle, 'דוד בבוקר');
});
