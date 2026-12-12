// Checks extension/features.js against the Future Predictor's Python readings on every archived snapshot.
// Usage: node tests/features-parity.mjs <path to a future-predictor checkout with data/snapshots>
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {extract, english} from '../extension/features.js';

const root = process.argv[2];
const observed = JSON.parse(readFileSync(join(root, 'results', 'observed.json'), 'utf8')).facts;
let pages = 0, facts = 0;
const mismatches = {};
for (const pid of readdirSync(join(root, 'data', 'snapshots'))) {
  for (const year of ['2020', '2022', '2024', '2026']) {
    const file = join(root, 'data', 'snapshots', pid, year + '.json.gz');
    if (!existsSync(file)) continue;
    const snapshot = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
    if (snapshot.missing) continue;
    const python = observed[pid]?.[year];
    if (!english(snapshot.html)) { if (python) (mismatches.english ??= []).push(pid + ' ' + year); continue; }
    if (!python) { (mismatches.english ??= []).push(pid + ' ' + year); continue; }
    const js = extract(snapshot.html, snapshot.css);
    pages++;
    for (const id in python) {
      facts++;
      if (js[id] !== python[id]) (mismatches[id] ??= []).push(`${pid} ${year} (python ${python[id]}, js ${js[id]})`);
    }
  }
}
const wrong = Object.values(mismatches).reduce((n, list) => n + list.length, 0);
console.log(`${pages} snapshots, ${facts} facts, ${wrong} disagreements`);
for (const [id, list] of Object.entries(mismatches)) console.log(`  ${id}: ${list.length}  e.g. ${list.slice(0, 3).join('; ')}`);
process.exit(wrong ? 1 : 0);
