'use strict';

// Email through SendGrid's v3 Mail Send API (POST /v3/mail/send with a Bearer API key, 202 when
// accepted), the same way as the Web Stack Atlas. Optional: without MAIL_SENDGRID_API_KEY the
// emails are only logged.

const BASES = /^https:\/\/api(\.eu)?\.sendgrid\.com$/;

/** "Supertext <support@supertext.com>" or "support@supertext.com" → SendGrid's {email, name}. */
function address(value) {
  const m = /^\s*(.*?)\s*<([^<>\s]+@[^<>\s]+)>\s*$/.exec(value || '');
  return m ? { email: m[2], ...(m[1] ? { name: m[1].replace(/^"|"$/g, '') } : {}) } : { email: String(value || '').trim() };
}

/** SendGrid's error text without addresses (it can quote the sender), at most 200 characters. */
function refusal(status, body) {
  let message = '';
  try {
    message = (JSON.parse(body).errors || [])
      .map((e) => [typeof e.field === 'string' ? e.field : '', typeof e.message === 'string' ? e.message : ''].filter(Boolean).join(': '))
      .filter(Boolean)
      .join('; ');
  } catch {
    /* not JSON */
  }
  message = message.replace(/[^\s@<>"']+@[^\s@<>"']+/g, '<address>').replace(/\s+/g, ' ').trim().slice(0, 200);
  return `HTTP ${status}${message ? `: ${message}` : ''}`;
}

/** A mailer from the environment, or null when MAIL_SENDGRID_API_KEY isn't set. */
function sendgridMailer(env = process.env, doFetch = fetch) {
  const apiKey = (env.MAIL_SENDGRID_API_KEY || '').trim();
  if (!apiKey) return null;
  const base = (env.MAIL_SENDGRID_API_BASE || 'https://api.sendgrid.com').replace(/\/+$/, '');
  if (!BASES.test(base)) throw new Error('MAIL_SENDGRID_API_BASE is https://api.sendgrid.com or https://api.eu.sendgrid.com.');
  const from = address(env.SUPPORT_FROM_EMAIL || 'Supertext <support@supertext.com>');
  const replyTo = env.SUPPORT_REPLY_TO ? address(env.SUPPORT_REPLY_TO) : null;
  return {
    /** Sends one email; throws with SendGrid's reason (addresses blanked) when it isn't accepted. */
    async send({ to, subject, text, html }) {
      let res;
      try {
        res = await doFetch(`${base}/v3/mail/send`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            personalizations: [{ to: [address(to)] }],
            from,
            ...(replyTo && { reply_to: replyTo }),
            subject,
            content: [{ type: 'text/plain', value: text }, ...(html ? [{ type: 'text/html', value: html }] : [])],
          }),
          signal: AbortSignal.timeout(10_000),
        });
      } catch (error) {
        throw new Error(error && error.name === 'TimeoutError' ? 'SendGrid: no answer within 10 s' : 'SendGrid could not be reached');
      }
      if (res.status === 202 || res.ok) return true;
      throw new Error(`SendGrid refused: ${refusal(res.status, (await res.text().catch(() => '')).slice(0, 4000))}`);
    },
  };
}

module.exports = { sendgridMailer, address, refusal };
