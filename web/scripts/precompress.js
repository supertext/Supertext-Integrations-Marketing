'use strict';

// After `next build`: a Brotli (quality 11) and a gzip (level 9) copy of every script, stylesheet and
// other text file in .next/static, for server/compress.js to send as they are. Usage: node scripts/precompress.js [dir]

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const dir = path.resolve(process.argv[2] || '.next/static');
const TYPES = new Set(['.js', '.css', '.json', '.svg', '.txt', '.map']);
let files = 0;
let before = 0;
let after = 0;

function walk(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (TYPES.has(path.extname(entry.name))) {
      const data = fs.readFileSync(file);
      if (data.length < 1024) continue;
      const br = zlib.brotliCompressSync(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: data.length } });
      fs.writeFileSync(`${file}.br`, br);
      fs.writeFileSync(`${file}.gz`, zlib.gzipSync(data, { level: 9 }));
      files++;
      before += data.length;
      after += br.length;
    }
  }
}

walk(dir);
console.log(`precompress: ${files} files, ${Math.round(before / 1024)} KB → ${Math.round(after / 1024)} KB with Brotli`);
