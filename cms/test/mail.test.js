'use strict';

// Support emails through SendGrid's Mail Send API (services/mail.js).
const test = require('node:test');
const assert = require('node:assert');
const { sendgridMailer, address, refusal } = require('../src/api/support/services/mail');

test('no key, no mailer', () => {
  assert.strictEqual(sendgridMailer({}), null);
  assert.throws(() => sendgridMailer({ MAIL_SENDGRID_API_KEY: 'k', MAIL_SENDGRID_API_BASE: 'https://evil.example' }));
});

test('posts to /v3/mail/send with the key, sender, reply-to, text and HTML', async () => {
  const calls = [];
  const fake = async (url, init) => (calls.push([url, init]), { status: 202, ok: true });
  const mail = sendgridMailer({ MAIL_SENDGRID_API_KEY: 'SG.key', SUPPORT_FROM_EMAIL: 'Supertext <support@supertext.com>', SUPPORT_REPLY_TO: 'help@supertext.com' }, fake);
  assert.strictEqual(await mail.send({ to: 'a@example.com', subject: 'S', text: 'T', html: '<p>T</p>' }), true);
  const [url, init] = calls[0];
  assert.strictEqual(url, 'https://api.sendgrid.com/v3/mail/send');
  assert.strictEqual(init.headers.Authorization, 'Bearer SG.key');
  const body = JSON.parse(init.body);
  assert.deepStrictEqual(body.personalizations, [{ to: [{ email: 'a@example.com' }] }]);
  assert.deepStrictEqual(body.from, { email: 'support@supertext.com', name: 'Supertext' });
  assert.deepStrictEqual(body.reply_to, { email: 'help@supertext.com' });
  assert.deepStrictEqual(body.content.map((c) => c.type), ['text/plain', 'text/html']);
});

test('a refusal throws without addresses or the key', async () => {
  const fake = async () => ({ status: 403, ok: false, text: async () => JSON.stringify({ errors: [{ field: 'from', message: 'support@supertext.com is not a verified Sender Identity' }] }) });
  const mail = sendgridMailer({ MAIL_SENDGRID_API_KEY: 'SG.secret' }, fake);
  await assert.rejects(mail.send({ to: 'a@example.com', subject: 'S', text: 'T' }), (e) => /HTTP 403: from: <address> is not a verified/.test(e.message) && !e.message.includes('SG.secret'));
  assert.deepStrictEqual(address('x@y.ch'), { email: 'x@y.ch' });
  assert.strictEqual(refusal(500, 'oops'), 'HTTP 500');
});
