'use strict';

// Tells the website to drop its cached Strapi content when something changes, so its 10-minute cache
// never shows outdated content after a save: POST <CLIENT_URL>/api/revalidate with REVALIDATE_SECRET
// (the same secret as on the web service). Changes in quick succession (a deploy's content updates,
// a translation into many languages) are sent as one call. Off without both variables.
const EVENTS = ['entry.create', 'entry.update', 'entry.delete', 'entry.publish', 'entry.unpublish', 'media.create', 'media.update', 'media.delete'];

function watchContentChanges(strapi, { env = process.env, doFetch = fetch, delayMs = 2000 } = {}) {
  const site = (env.CLIENT_URL || '').replace(/\/$/, '');
  const secret = env.REVALIDATE_SECRET || '';
  if (!site || !secret) {
    strapi.log.info('[revalidate] CLIENT_URL or REVALIDATE_SECRET missing: the website refreshes its cache on its own (10 minutes)');
    return null;
  }
  let timer = null;
  const send = async () => {
    timer = null;
    try {
      const res = await doFetch(`${site}/api/revalidate`, { method: 'POST', headers: { Authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) strapi.log.warn(`[revalidate] website answered HTTP ${res.status}`);
    } catch (error) {
      strapi.log.warn(`[revalidate] website not reachable: ${error.message}`);
    }
  };
  const schedule = () => {
    if (!timer) timer = setTimeout(send, delayMs);
  };
  for (const event of EVENTS) strapi.eventHub.on(event, schedule);
  return { schedule, flush: send };
}

module.exports = { watchContentChanges, EVENTS };
