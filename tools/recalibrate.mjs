// Recalibrate the estimated Vietnamese rarity from real answers.
// 1. Players press "Tải số liệu câu trả lời" on the setup screen (one JSON per browser). Collect the files.
// 2. node tools/recalibrate.mjs answers1.json [answers2.json …] [--min 30]
// It prints, for each prompt with enough plays, how often each answer was given and the tier that share suggests,
// next to the tier the bank has now, plus answers that are not on the sheet but were accepted more than once.
// Share → tier (same idea as Krillion: the fewer players say it, the deeper it is):
//   ≥ 15 % plankton (P) · 5–15 % schooler (S) · 1.5–5 % rare (R) · 0.5–1.5 % deep (D) · < 0.5 % krillion (K)
// Edit src/data/bank_vi_genz.js / bank_vi.js / bank_vi_gemini.js by hand with the result (nothing is rewritten automatically).
import fs from 'node:fs';
import genz from '../src/data/bank_vi_genz.js';
import vi from '../src/data/bank_vi.js';
import gemini from '../src/data/bank_vi_gemini.js';
import youtube from '../src/data/bank_vi_youtube.js';
import * as Q from '../src/quiz.js';

const args = process.argv.slice(2); let min = 30; const files = [];
for (let i = 0; i < args.length; i++) { if (args[i] === '--min') min = +args[++i]; else files.push(args[i]); }
if (!files.length) { console.error('usage: node tools/recalibrate.mjs answers.json [...] [--min 30]'); process.exit(1); }
const log = files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const base = [...Q.parseBank(genz, { source: 'genz' }), ...Q.parseBank(vi, { source: 'vi' })];
const [ytFresh] = Q.applyExtensions(base, Q.parseBank(youtube, { source: 'youtube' }));
const [fresh] = Q.applyExtensions([...base, ...ytFresh], Q.parseBank(gemini, { source: 'gemini' }));
const bank = new Map([...base, ...fresh, ...ytFresh].map((p) => [p.q, p]));
const LETTER = { plankton: 'P', tooclever: 'T', schooler: 'S', rare: 'R', deep: 'D', krillion: 'K', miss: '-' };
const suggest = (share) => (share >= 0.15 ? 'P' : share >= 0.05 ? 'S' : share >= 0.015 ? 'R' : share >= 0.005 ? 'D' : 'K');
const byQ = new Map();
for (const r of log) { if (r.src !== 'genz' && r.src !== 'vi' && r.src !== 'gemini' && r.src !== 'youtube') continue; if (!byQ.has(r.q)) byQ.set(r.q, []); byQ.get(r.q).push(r); }
let changes = 0;
for (const [q, rows] of byQ) {
  const valid = rows.filter((r) => r.tier !== 'miss'); if (valid.length < min) continue;
  const p = bank.get(q); const count = new Map();
  for (const r of valid) { const k = r.m || r.a; count.set(k, (count.get(k) || 0) + 1); }
  console.log(`\n# ${q}  (${valid.length} valid answers, ${rows.length - valid.length} misses)`);
  for (const [a, n] of [...count].sort((x, y) => y[1] - x[1])) {
    const hit = p ? Q.lookup(p, a) : null, now = hit ? LETTER[hit.tier] : 'not on sheet', want = suggest(n / valid.length);
    if (now !== want) changes++;
    console.log(`  ${a.padEnd(28)} ${String(n).padStart(4)}  ${(100 * n / valid.length).toFixed(1).padStart(5)}%  now ${now}  → ${want}${now === want ? '' : '  *'}`);
  }
}
const extra = new Map(); for (const r of log) if (r.u && r.tier !== 'miss') { const k = r.q + ' :: ' + r.a; extra.set(k, (extra.get(k) || 0) + 1); }
const add = [...extra].filter(([, n]) => n > 1);
if (add.length) { console.log('\nAccepted answers that are not on the sheet (add them):'); for (const [k, n] of add) console.log(`  ${k}  ×${n}`); }
console.log(`\n${byQ.size} prompts in the log, ${changes} tier changes suggested (prompts with fewer than ${min} valid answers are skipped).`);
