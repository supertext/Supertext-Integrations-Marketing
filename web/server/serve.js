'use strict';

// Starts the Next.js standalone server (server.js, written by `next build`) with Brotli and gzip in
// front of its request handler, and Early Hints for pages (compress.js). The Dockerfile copies this next to server.js and runs
// `node serve.js`. Next creates exactly one HTTP server; its listener is wrapped as it is created.

const http = require('node:http');
const path = require('node:path');
const { withCompression } = require('./compress');

const createServer = http.createServer;
http.createServer = function (...args) {
  http.createServer = createServer;
  const i = args.findIndex((a) => typeof a === 'function');
  if (i >= 0) {
    args[i] = withCompression(args[i], path.join(__dirname, '.next', 'static'), {
      // EARLY_HINTS=0 switches the 103 answers off (the Link header stays).
      earlyHints: process.env.EARLY_HINTS !== '0',
      // INLINE_CSS=0: the stylesheet stays a plain link (announced in the Link header instead).
      inlineCss: process.env.INLINE_CSS !== '0',
      // The headline font comes from public/fonts (layout.js preloads it too).
      extraFonts: ['/fonts/ABCGintoNord-Regular.woff2'],
    });
  }
  return createServer.apply(this, args);
};

require('./server.js');
