// End-to-end check on prompts the model never saw: rules alone vs rules + model.
// node tools/train_judge/eval.mjs [accept] [margin]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as Q from '../../src/quiz.js'; import * as J from '../../src/judge.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..');
const model = { ...(await import(path.join(root, 'src/data/judge_model.js'))).default };
if (process.argv[2]) model.accept = +process.argv[2]; if (process.argv[3]) model.margin = +process.argv[3];
await J.load(model);
const imp = async (f) => (await import(path.join(root, 'src/data', f))).default;
const vi = Q.parseBank(await imp('bank_vi.js'), { source: 'vi' }), genz = Q.parseBank(await imp('bank_vi_genz.js'), { source: 'genz' });
const [yt] = Q.applyExtensions([...vi, ...genz], Q.parseBank(await imp('bank_vi_youtube.js'), { source: 'youtube' }));
const [gem] = Q.applyExtensions([...vi, ...genz, ...yt], Q.parseBank(await imp('bank_vi_gemini.js'), { source: 'gemini' }));
const lotr = [...Q.parseBank(await imp('bank_lotr.js'), { source: 'lotr', lang: 'vi', bilingual: true }), ...Q.parseBank(await imp('bank_lotr.js'), { source: 'lotr', lang: 'en', bilingual: true })];
const en = Q.fromKrillionRows(await imp('bank_en_krillion.js'));
const enQ = new Set(en.map((p) => p.q));
const byQ = new Map([...vi, ...genz, ...yt, ...gem, ...lotr, ...en].map((p) => [p.q, p]));
const qs = JSON.parse(fs.readFileSync(path.join(here, 'out/test_queries.json')));
const st = {}; const bump = (k, f) => { st[k] ??= { n: 0, ruleOk: 0, ruleWrong: 0, modelOk: 0, modelWrong: 0, offered: 0 }; st[k].n++; for (const x of f) st[k][x]++; };
let t0 = performance.now(), calls = 0;
for (const { q, input, want, kind } of qs) {
  const p = byQ.get(q); if (!p) continue;
  const r = Q.lookup(p, input), f = [];
  if (r) f.push(want && r.matched === want ? 'ruleOk' : 'ruleWrong');
  else { calls++; const j = J.judge(p, input); if (j.accept) f.push(want && j.accept.name === want ? 'modelOk' : 'modelWrong'); else if (want && j.offer.some((o) => o.name === want)) f.push('offered'); }
  if (!want && !r) { const j = J.judge(p, input); if (!j.accept && j.offer.length) f.push('offered'); }
  const L = enQ.has(q) ? 'EN ' : 'VI '; bump(L + (kind === 'other' ? 'other' : 'variant'), f); bump(kind === 'other' ? 'other' : 'variant', f); if (kind !== 'other') bump(kind, f);
}
const ms = (performance.now() - t0) / Math.max(1, calls);
const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + '%' : '-');
console.log(`accept=${model.accept} margin=${model.margin}  model time per unmatched answer: ${ms.toFixed(1)} ms`);
for (const [k, s] of Object.entries(st)) console.log(k.padEnd(10), 'n=' + s.n, ' rules ok', pct(s.ruleOk, s.n), 'wrong', pct(s.ruleWrong, s.n),
  '| +model ok', pct(s.ruleOk + s.modelOk, s.n), 'wrong', pct(s.ruleWrong + s.modelWrong, s.n), '| offered', pct(s.offered, s.n));
