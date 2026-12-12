'use strict';

// Brotli and gzip for the website (Next.js itself only does gzip: `compress: false` in next.config.mjs
// switches that off, and serve.js puts this in front of Next's request handler).
//
// - Files under /_next/static/ were compressed once at build time (scripts/precompress.js, Brotli
//   quality 11 and gzip 9): sent as they are.
// - Everything else that is text (pages, page data, sitemap, llms.txt, API answers, SVG) is compressed
//   while it is sent: Brotli quality 4 (as fast as gzip, about a third smaller for our pages), gzip
//   for browsers without Brotli. Next flushes after each streamed chunk (res.flush), so pages still
//   arrive piece by piece.
//
// Pages also tell the browser early which files they need (stylesheet, the preloaded fonts), so it
// fetches them while the page is still being made: a 103 Early Hints answer as soon as a page request
// arrives, and the stylesheet in the page's Link header as well (for proxies that drop 103).
//
// The stylesheet goes into each page once: the start of the HTML is held until </head>, and every
// stylesheet link of ours there becomes the CSS itself (<style>) followed by the same link with
// media="print", so the browser loads it in the background without waiting, and React finds the link
// it expects when the page starts. (Next's own inlineCss puts the CSS into the page twice.)
//
// The streaming part follows the `compression` middleware Next.js bundles (same drain handling and
// 1 KB threshold); only zlib from Node itself, so the standalone build needs no extra package.

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const THRESHOLD = 1024;
const COMPRESSIBLE = /^(text\/|application\/(?:json|javascript|x-javascript|xml|rss\+xml|atom\+xml|manifest\+json|ld\+json)\b|image\/svg\+xml\b|application\/[\w.+-]+\+(?:json|xml)\b)/i;
const NO_TRANSFORM = /(?:^|,)\s*no-transform\s*(?:,|$)/i;
const STATIC_TYPES = { '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.map': 'application/json; charset=utf-8' };

/** The encoding to send: Brotli if the browser accepts it, else gzip, else none (q=0 counts as refused). */
function negotiate(header) {
  const accepted = new Map();
  for (const part of String(header || '').toLowerCase().split(',')) {
    const [name, ...params] = part.trim().split(';');
    if (!name) continue;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    accepted.set(name.trim(), q ? Number(q.slice(2)) : 1);
  }
  const ok = (name) => (accepted.has(name) ? accepted.get(name) > 0 : accepted.has('*') && accepted.get('*') > 0);
  if (ok('br')) return 'br';
  if (ok('gzip')) return 'gzip';
  return null;
}

function addVary(res) {
  const vary = res.getHeader('Vary');
  if (!vary) return res.setHeader('Vary', 'Accept-Encoding');
  const list = String(vary).split(',').map((v) => v.trim().toLowerCase());
  if (!list.includes('accept-encoding') && !list.includes('*')) res.setHeader('Vary', `${vary}, Accept-Encoding`);
}

function createEncoder(encoding) {
  return encoding === 'br'
    ? zlib.createBrotliCompress({ params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4, [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT } })
    : zlib.createGzip({ level: 6 });
}

const toBuffer = (chunk, enc) => (Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, enc));
const chunkLength = (chunk, enc) => (!chunk ? 0 : Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk, enc));

/** Wraps res so that its body is compressed when the response turns out to be compressible text. */
function compressResponse(req, res, preload, inliner) {
  let stream = null;
  let head = null; // the start of an HTML page, held until </head> so the stylesheet can be inlined
  let ended = false;
  let endLength;
  let decided = false;
  let drainListeners = [];
  const write = res.write;
  const end = res.end;
  const on = res.on;
  const writeHead = res.writeHead;

  const decide = () => {
    if (decided) return;
    decided = true;
    const pass = () => {
      for (const [event, listener] of drainListeners) on.call(res, event, listener);
      drainListeners = null;
    };
    const type = res.getHeader('Content-Type');
    const html = /^text\/html\b/i.test(String(type || ''));
    if (html && inliner && req.method !== 'HEAD') {
      head = { chunks: [], done: false };
      res.removeHeader('Content-Length');
    } else if (html && preload) addLink(res, preload.styles);
    if (!type || !COMPRESSIBLE.test(String(type))) return pass();
    if (NO_TRANSFORM.test(String(res.getHeader('Cache-Control') || ''))) return pass();
    addVary(res);
    const length = res.getHeader('Content-Length');
    if ((length !== undefined && Number(length) < THRESHOLD) || (endLength !== undefined && endLength < THRESHOLD)) return pass();
    if ((res.getHeader('Content-Encoding') || 'identity') !== 'identity') return pass();
    if (req.method === 'HEAD' || res.statusCode === 204 || res.statusCode === 304) return pass();
    const encoding = negotiate(req.headers['accept-encoding']);
    if (!encoding) return pass();
    stream = createEncoder(encoding);
    for (const [event, listener] of drainListeners) stream.on(event, listener);
    drainListeners = null;
    res.setHeader('Content-Encoding', encoding);
    res.removeHeader('Content-Length');
    stream.on('data', (chunk) => {
      if (write.call(res, chunk) === false) stream.pause();
    });
    stream.on('end', () => end.call(res));
    on.call(res, 'drain', () => stream.resume());
  };

  res.writeHead = function (statusCode, ...args) {
    // writeHead(status, [message], [headers]): apply the headers first, so the decision sees them.
    const headers = args.find((a) => a && typeof a === 'object');
    if (headers) {
      for (const [name, value] of Array.isArray(headers) ? pairs(headers) : Object.entries(headers)) res.setHeader(name, value);
    }
    res.statusCode = statusCode;
    decide();
    const message = typeof args[0] === 'string' ? args[0] : undefined;
    return message ? writeHead.call(this, statusCode, message) : writeHead.call(this, statusCode);
  };
  res.flush = function () {
    if (stream) stream.flush();
  };
  const send = (buffer, callback) => (stream ? stream.write(buffer, callback) : write.call(res, buffer, callback));
  /** Takes a chunk of an HTML page; returns what can be sent now (null while still before </head>). */
  const takeHead = (chunk, encoding, last) => {
    if (chunk) head.chunks.push(toBuffer(chunk, encoding));
    const text = Buffer.concat(head.chunks).toString('utf8');
    const at = text.indexOf('</head>');
    if (at < 0 && !last) return null;
    head.done = true;
    head.chunks = null;
    return Buffer.from(at < 0 ? text : inliner(text.slice(0, at)) + text.slice(at), 'utf8');
  };
  res.write = function (chunk, encoding, callback) {
    if (ended) return false;
    if (!this._header) this._implicitHeader();
    if (typeof encoding === 'function') [callback, encoding] = [encoding, undefined];
    if (head && !head.done) {
      const ready = takeHead(chunk, encoding, false);
      if (!ready) {
        if (callback) process.nextTick(callback);
        return true;
      }
      return send(ready, callback);
    }
    if (!stream) return write.call(this, chunk, encoding, callback);
    return stream.write(toBuffer(chunk, encoding), callback);
  };
  res.end = function (chunk, encoding, callback) {
    if (ended) return this;
    if (typeof chunk === 'function') [callback, chunk] = [chunk, undefined];
    if (typeof encoding === 'function') [callback, encoding] = [encoding, undefined];
    if (!this._header) {
      if (!this.getHeader('Content-Length')) endLength = chunkLength(chunk, encoding);
      this._implicitHeader();
    }
    if (head && !head.done) {
      chunk = takeHead(chunk, encoding, true);
      encoding = undefined;
    }
    if (!stream) return end.call(this, chunk, encoding, callback);
    ended = true;
    if (callback) this.once('finish', callback);
    if (chunk) stream.end(toBuffer(chunk, encoding));
    else stream.end();
    return this;
  };
  res.on = function (event, listener) {
    if (!drainListeners || event !== 'drain') return on.call(this, event, listener);
    if (stream) {
      stream.on(event, listener);
      return this;
    }
    drainListeners.push([event, listener]);
    return this;
  };
  // A client that goes away mid-response: release the encoder.
  on.call(res, 'close', () => {
    if (stream && !res.writableFinished) stream.destroy();
  });
}

/** Adds Link values to the response's Link header, keeping what Next.js put there (the font preloads). */
function addLink(res, links) {
  if (!links.length) return;
  const current = res.getHeader('Link');
  const existing = current ? (Array.isArray(current) ? current.join(', ') : String(current)) : '';
  const missing = links.filter((l) => !existing.includes(l.split(';')[0]));
  if (missing.length) res.setHeader('Link', [existing, ...missing].filter(Boolean).join(', '));
}

/**
 * What a page should load early, from the build: every stylesheet in .next/static/chunks and the fonts
 * next/font marks for preloading (".p." in the name) in .next/static/media, plus `extra` (public files).
 */
function preloadsFrom(staticDir, extra = []) {
  const list = (sub, test) => {
    try {
      return fs.readdirSync(path.join(staticDir, sub)).filter(test).sort();
    } catch {
      return [];
    }
  };
  const styles = list('chunks', (f) => f.endsWith('.css')).map((f) => `</_next/static/chunks/${f}>; rel=preload; as=style`);
  const fonts = [
    ...list('media', (f) => f.endsWith('.woff2') && f.includes('.p.')).map((f) => `/_next/static/media/${f}`),
    ...extra,
  ].map((href) => `<${href}>; rel=preload; as=font; type="font/woff2"; crossorigin`);
  return { styles, fonts, hints: [...styles, ...fonts] };
}

/**
 * Relative url(…) in a stylesheet (fonts: url(../media/x.woff2)) resolved against the folder it was
 * served from, so they still work when the CSS sits inside a page at another address.
 */
function absoluteUrls(css, base) {
  return css.replace(/url\((['"]?)([^'")]+)\1\)/g, (all, quote, url) => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(url.trim())) return all;
    return `url(${quote}${path.posix.normalize(base + url.trim())}${quote})`;
  });
}

/**
 * Returns a function that inlines our stylesheets into the <head> HTML it gets: each
 * <link rel="stylesheet" href="/_next/static/chunks/….css" …> becomes <style>CSS</style> followed by
 * the same link with media="print". CSS is read once per file; a file that's missing, or whose text
 * contains "</style", keeps its plain link.
 */
function cssInliner(staticDir) {
  const cache = new Map();
  const cssFor = (name) => {
    if (!cache.has(name)) {
      let css = null;
      try {
        css = absoluteUrls(fs.readFileSync(path.join(staticDir, 'chunks', name), 'utf8'), '/_next/static/chunks/');
        if (/<\/style/i.test(css)) css = null;
      } catch {
        css = null;
      }
      cache.set(name, css);
    }
    return cache.get(name);
  };
  return (headHtml) =>
    headHtml.replace(/<link rel="stylesheet" href="\/_next\/static\/chunks\/([\w.-]+\.css)"([^>]*?)\/?>/g, (tag, name, rest) => {
      const css = cssFor(name);
      if (css === null || /\smedia=/.test(rest)) return tag;
      return `<style data-inlined="${name}">${css}</style><link rel="stylesheet" href="/_next/static/chunks/${name}"${rest} media="print"/>`;
    });
}

/** A request for a page (not a file, script, image or API): the ones that get Early Hints. */
function isPageRequest(req) {
  if (req.method !== 'GET') return false;
  const url = (req.url || '').split('?')[0];
  if (url.startsWith('/_next/') || url.startsWith('/api/') || /\.[a-z0-9]+$/i.test(url)) return false;
  return /text\/html/.test(String(req.headers.accept || ''));
}

function pairs(flat) {
  const out = [];
  for (let i = 0; i < flat.length; i += 2) out.push([flat[i], flat[i + 1]]);
  return out;
}

/**
 * Serves a file from .next/static/ as the .br or .gz copy made at build time, when the browser accepts it.
 * Returns true when it answered.
 */
function servePrecompressed(req, res, staticDir) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const url = (req.url || '').split('?')[0];
  if (!url.startsWith('/_next/static/')) return false;
  let rel;
  try {
    rel = decodeURIComponent(url.slice('/_next/static/'.length));
  } catch {
    return false;
  }
  const file = path.resolve(staticDir, rel);
  if (!file.startsWith(staticDir + path.sep)) return false;
  const type = STATIC_TYPES[path.extname(file)];
  if (!type) return false;
  const encoding = negotiate(req.headers['accept-encoding']);
  if (!encoding) return false;
  const compressed = `${file}${encoding === 'br' ? '.br' : '.gz'}`;
  let stat;
  try {
    stat = fs.statSync(compressed);
  } catch {
    return false;
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Encoding', encoding);
  res.setHeader('Content-Length', stat.size);
  res.setHeader('Vary', 'Accept-Encoding');
  // Same as Next.js for these files: the name changes with the content.
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  fs.createReadStream(compressed)
    .on('error', () => res.destroy())
    .pipe(res);
  return true;
}

/** The request listener Next.js gets, wrapped: ready-made static files first, then compression. */
function withCompression(listener, staticDir, { earlyHints = true, extraFonts = [], inlineCss = true } = {}) {
  const dir = path.resolve(staticDir);
  const preload = preloadsFrom(dir, extraFonts);
  const inliner = inlineCss ? cssInliner(dir) : null;
  return function compressedListener(req, res) {
    if (servePrecompressed(req, res, dir)) return;
    if (earlyHints && (inliner ? preload.fonts : preload.hints).length && isPageRequest(req) && typeof res.writeEarlyHints === 'function') {
      try {
        res.writeEarlyHints({ link: inliner ? preload.fonts : preload.hints });
      } catch {
        // A client or proxy that can't take 103: the Link header on the page still carries the stylesheet.
      }
    }
    compressResponse(req, res, preload, inliner);
    return listener.call(this, req, res);
  };
}

module.exports = { negotiate, compressResponse, servePrecompressed, withCompression, preloadsFrom, isPageRequest, cssInliner, absoluteUrls, COMPRESSIBLE };
