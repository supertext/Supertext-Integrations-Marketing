'use strict';

// The CMS has its own public address (Railway's cms-production-…up.railway.app): the admin, the
// API and the uploads the website shows. Only the uploads belong in search (image search, og:image);
// everything else answers with X-Robots-Tag: noindex. robots.txt allows crawling on purpose:
// a page search engines may not fetch can't tell them not to index it.
const ROBOTS = 'User-agent: *\nAllow: /\n';

module.exports = () => async (ctx, next) => {
  if (ctx.path === '/robots.txt') {
    ctx.type = 'text/plain';
    ctx.body = ROBOTS;
    return;
  }
  await next();
  if (!ctx.path.startsWith('/uploads/')) ctx.set('X-Robots-Tag', 'noindex, nofollow');
};
