import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { negotiate, withCompression } = require('../server/compress.js');

test('negotiate prefers Brotli, falls back to gzip, honours q=0', () => {
  assert.equal(negotiate('gzip, deflate, br, zstd'), 'br');
  assert.equal(negotiate('gzip, deflate'), 'gzip');
  assert.equal(negotiate('br;q=0, gzip'), 'gzip');
  assert.equal(negotiate('identity'), null);
  assert.equal(negotiate(''), null);
  assert.equal(negotiate('*'), 'br');
});

/** A server with the wrapped listener; returns its base URL and a close function. */
async function serve(listener, staticDir = os.tmpdir()) {
  const server = http.createServer(withCompression(listener, staticDir));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
}

/** GET with raw (still compressed) body chunks and their arrival times. */
function get(url, acceptEncoding, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method, headers: acceptEncoding ? { 'Accept-Encoding': acceptEncoding } : {} }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push({ at: Date.now(), data: c }));
      res.on('end', () => resolve({ res, body: Buffer.concat(chunks.map((c) => c.data)), chunks }));
    });
    req.on('error', reject);
    req.end();
  });
}

const decode = (res, body) => (res.headers['content-encoding'] === 'br' ? zlib.brotliDecompressSync(body) : res.headers['content-encoding'] === 'gzip' ? zlib.gunzipSync(body) : body).toString();

const page = '<!doctype html><html><body>' + '<p>Supertext translation for every system.</p>'.repeat(200) + '</body></html>';

test('pages are sent with Brotli or gzip, as the browser accepts', async () => {
  const s = await serve((req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(page);
  });
  try {
    for (const [accept, want] of [['gzip, deflate, br, zstd', 'br'], ['gzip', 'gzip'], [null, undefined]]) {
      const { res, body } = await get(s.base + '/en', accept);
      assert.equal(res.headers['content-encoding'], want, accept);
      assert.equal(decode(res, body), page);
      assert.match(res.headers.vary || '', /Accept-Encoding/);
      if (want) assert.ok(body.length < page.length / 5, `${want} compresses`);
    }
  } finally {
    await s.close();
  }
});

test('streamed pages arrive piece by piece (flush after each chunk)', async () => {
  const s = await serve((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.write('<!doctype html><html><body>' + 'x'.repeat(2000));
    res.flush();
    setTimeout(() => {
      res.write('<p>later</p>' + 'y'.repeat(2000));
      res.flush();
      setTimeout(() => res.end('</body></html>'), 50);
    }, 300);
  });
  try {
    const { res, body, chunks } = await get(s.base + '/stream', 'br');
    assert.equal(res.headers['content-encoding'], 'br');
    assert.ok(chunks.length >= 2, 'more than one chunk');
    assert.ok(chunks.at(-1).at - chunks[0].at >= 250, 'the first chunk came before the later content');
    assert.match(decode(res, body), /<p>later<\/p>/);
  } finally {
    await s.close();
  }
});

test('small answers, images, HEAD, 304 and already encoded answers are left alone', async () => {
  const s = await serve((req, res) => {
    if (req.url === '/small') {
      res.setHeader('Content-Type', 'text/plain');
      return res.end('ok');
    }
    if (req.url === '/image') {
      res.setHeader('Content-Type', 'image/webp');
      return res.end(Buffer.alloc(5000, 1));
    }
    if (req.url === '/encoded') {
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Encoding', 'gzip');
      return res.end(zlib.gzipSync('a'.repeat(5000)));
    }
    if (req.url === '/not-modified') {
      res.statusCode = 304;
      return res.end();
    }
    res.setHeader('Content-Type', 'text/html');
    res.end(page);
  });
  try {
    assert.equal((await get(s.base + '/small', 'br')).res.headers['content-encoding'], undefined);
    const image = await get(s.base + '/image', 'br');
    assert.equal(image.res.headers['content-encoding'], undefined);
    assert.equal(image.body.length, 5000);
    const encoded = await get(s.base + '/encoded', 'br');
    assert.equal(encoded.res.headers['content-encoding'], 'gzip');
    assert.equal(zlib.gunzipSync(encoded.body).toString(), 'a'.repeat(5000));
    assert.equal((await get(s.base + '/not-modified', 'br')).res.statusCode, 304);
    const head = await get(s.base + '/en', 'br', 'HEAD');
    assert.equal(head.res.headers['content-encoding'], undefined);
  } finally {
    await s.close();
  }
});

test('static files: the ready-made .br/.gz copy, never a file outside .next/static', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'static-'));
  fs.mkdirSync(path.join(dir, 'chunks'));
  const js = 'console.log("supertext");'.repeat(100);
  fs.writeFileSync(path.join(dir, 'chunks', 'a.js'), js);
  fs.writeFileSync(path.join(dir, 'chunks', 'a.js.br'), zlib.brotliCompressSync(js));
  fs.writeFileSync(path.join(dir, 'chunks', 'a.js.gz'), zlib.gzipSync(js));
  fs.writeFileSync(path.join(path.dirname(dir), 'secret.js.br'), 'no');
  let fallthrough = 0;
  const s = await serve((req, res) => {
    fallthrough++;
    res.statusCode = 404;
    res.end();
  }, dir);
  try {
    const br = await get(s.base + '/_next/static/chunks/a.js?dpl=1', 'gzip, br');
    assert.equal(br.res.headers['content-encoding'], 'br');
    assert.equal(br.res.headers['cache-control'], 'public, max-age=31536000, immutable');
    assert.match(br.res.headers['content-type'], /javascript/);
    assert.equal(decode(br.res, br.body), js);
    const gz = await get(s.base + '/_next/static/chunks/a.js', 'gzip');
    assert.equal(decode(gz.res, gz.body), js);
    assert.equal(fallthrough, 0);
    // Without compression, a missing copy or a path out of the folder: Next.js answers.
    await get(s.base + '/_next/static/chunks/a.js', null);
    await get(s.base + '/_next/static/chunks/missing.js', 'br');
    await get(s.base + '/_next/static/..%2Fsecret.js', 'br');
    await get(s.base + '/_next/static/%E0%A4%A', 'br');
    assert.equal(fallthrough, 4);
  } finally {
    await s.close();
  }
});

test('pages get Early Hints and the stylesheet in their Link header; files and API calls do not', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'static-'));
  fs.mkdirSync(path.join(dir, 'chunks'));
  fs.mkdirSync(path.join(dir, 'media'));
  fs.writeFileSync(path.join(dir, 'chunks', 'site.css'), 'body{}');
  fs.writeFileSync(path.join(dir, 'media', 'inter-s.p.abc.woff2'), '');
  fs.writeFileSync(path.join(dir, 'media', 'archivo-s.def.woff2'), '');
  const server = http.createServer(withCompression((req, res) => {
    if (req.url === '/api/x') {
      res.setHeader('Content-Type', 'application/json');
      return res.end('{}');
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Link', '</fonts/next.woff2>; rel=preload; as="font"');
    res.end(page);
  }, dir, { extraFonts: ['/fonts/ginto.woff2'] }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (url, accept) => new Promise((resolve, reject) => {
    const hints = [];
    const req = http.get(base + url, { headers: { Accept: accept, 'Accept-Encoding': 'br' } }, (res) => {
      res.resume();
      res.on('end', () => resolve({ res, hints }));
    });
    req.on('information', (info) => hints.push(info));
    req.on('error', reject);
  });
  try {
    const html = await request('/en/pricing', 'text/html,application/xhtml+xml,*/*');
    assert.equal(html.hints.length, 1);
    assert.equal(html.hints[0].statusCode, 103);
    const hinted = String(html.hints[0].headers.link);
    assert.match(hinted, /<\/_next\/static\/chunks\/site\.css>; rel=preload; as=style/);
    assert.match(hinted, /inter-s\.p\.abc\.woff2/);
    assert.match(hinted, /\/fonts\/ginto\.woff2/);
    assert.doesNotMatch(hinted, /archivo/, 'only fonts next/font marks for preloading');
    const link = html.res.headers.link;
    assert.match(link, /\/fonts\/next\.woff2/, "Next's own Link values stay");
    assert.match(link, /site\.css>; rel=preload; as=style/);
    for (const [url, accept] of [['/api/x', 'text/html'], ['/robots.txt', 'text/html'], ['/en/pricing', 'text/x-component']]) {
      const other = await request(url, accept);
      assert.equal(other.hints.length, 0, url);
    }
  } finally {
    await new Promise((r) => server.close(r));
  }
});
