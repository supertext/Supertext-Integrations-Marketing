'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { watchContentChanges, EVENTS } = require('../src/revalidate');

const fakeStrapi = () => {
  const handlers = {};
  const logs = [];
  return {
    handlers,
    logs,
    eventHub: { on: (e, fn) => (handlers[e] = fn) },
    log: { info: (m) => logs.push(m), warn: (m) => logs.push(m) },
  };
};

test('off without CLIENT_URL or REVALIDATE_SECRET', () => {
  const strapi = fakeStrapi();
  assert.strictEqual(watchContentChanges(strapi, { env: { CLIENT_URL: 'https://x' } }), null);
  assert.deepStrictEqual(strapi.handlers, {});
});

test('many changes in a row: one call with the secret', async () => {
  const strapi = fakeStrapi();
  const calls = [];
  watchContentChanges(strapi, { env: { CLIENT_URL: 'https://site.example/', REVALIDATE_SECRET: 's3' }, delayMs: 10, doFetch: async (url, init) => (calls.push([url, init]), { ok: true }) });
  assert.deepStrictEqual(Object.keys(strapi.handlers).sort(), [...EVENTS].sort());
  strapi.handlers['entry.update']();
  strapi.handlers['entry.publish']();
  await new Promise((r) => setTimeout(r, 40));
  assert.strictEqual(calls.length, 1);
  assert.strictEqual(calls[0][0], 'https://site.example/api/revalidate');
  assert.strictEqual(calls[0][1].headers.Authorization, 'Bearer s3');
});

test('a failing website only logs, without the secret', async () => {
  const strapi = fakeStrapi();
  const w = watchContentChanges(strapi, { env: { CLIENT_URL: 'https://site.example', REVALIDATE_SECRET: 's3' }, doFetch: async () => ({ ok: false, status: 401 }) });
  await w.flush();
  assert.match(strapi.logs.at(-1), /HTTP 401/);
  assert.ok(!strapi.logs.join().includes('s3'));
});
