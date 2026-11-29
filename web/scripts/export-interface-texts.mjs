// Writes the English interface texts (web/src/lib/i18n.js) to cms/src/seed/interface-texts.json,
// the source the CMS translates into the regional languages. Run after changing English texts:
//   node web/scripts/export-interface-texts.mjs   (a test fails while they differ)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STRING_TABLES } from '../src/lib/i18n.js';
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'cms', 'src', 'seed', 'interface-texts.json');
fs.writeFileSync(out, `${JSON.stringify(STRING_TABLES.en, null, 2)}\n`);
console.log(`${Object.keys(STRING_TABLES.en).length} texts → ${path.relative(process.cwd(), out)}`);
