// Build training pairs for the offline judge from the game's own answer lists.
// node tools/train_judge/gen.mjs  ->  tools/train_judge/out/{train,test}.csv and test_prompts.json
// Pairs are (typed answer, listed name, label). Positives are synthetic variants of a listed answer
// (Telex/VNI typing, missing accents, regional spelling, typos, part of a name, aliases).
// Negatives are other names in the same prompt and answers taken from other prompts (valid elsewhere, not here).
// Prompts are split 80/20 by a hash of the question, so the test set uses prompts the model never saw.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as Q from '../../src/quiz.js'; import { features } from '../../src/judge.js';
import { rng, typeOut, strip, typo, soundSlip } from './variants.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });
const imp = async (f) => (await import(path.join(root, 'src/data', f))).default;
const vi = Q.parseBank(await imp('bank_vi.js'), { source: 'vi' }), genz = Q.parseBank(await imp('bank_vi_genz.js'), { source: 'genz' });
const [yt] = Q.applyExtensions([...vi, ...genz], Q.parseBank(await imp('bank_vi_youtube.js'), { source: 'youtube' }));
const [gem] = Q.applyExtensions([...vi, ...genz, ...yt], Q.parseBank(await imp('bank_vi_gemini.js'), { source: 'gemini' }));
const lotr = [...Q.parseBank(await imp('bank_lotr.js'), { source: 'lotr', lang: 'vi', bilingual: true }), ...Q.parseBank(await imp('bank_lotr.js'), { source: 'lotr', lang: 'en', bilingual: true })];
const en = Q.fromKrillionRows(await imp('bank_en_krillion.js')); // CC BY 4.0 English set (not the solver data, whose license is pending)
const VI = [...vi, ...genz, ...yt, ...gem, ...lotr], ALL = [...VI, ...en];
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const isTest = (p) => hash(p.q) % 5 === 0;
const r = rng(20261217);
const pick = (a) => a[Math.floor(r() * a.length)];
const isVi = (p) => p.source !== 'import' && p.source !== 'kr' && !en.includes(p);
/** One variant of a name that the plain rules may or may not catch, with the kind of change. */
function variant(name, viLang) {
  const kinds = viLang ? ['telex', 'vni', 'sound', 'typo1', 'typo2', 'plaintypo', 'telextypo', 'part'] : ['typo1', 'typo2', 'part', 'typo1'];
  const k = pick(kinds);
  switch (k) {
    case 'telex': return [typeOut(name, r, false, 0.15), k];
    case 'vni': return [typeOut(name, r, true, 0.15), k];
    case 'sound': { const s = soundSlip(r() < 0.5 ? name : strip(name).toLowerCase(), r); return s ? [s, k] : [typo(name, r, 1), 'typo1']; }
    case 'typo1': return [typo(r() < 0.5 ? name : strip(name), r, 1), k];
    case 'typo2': return [typo(r() < 0.5 ? name : strip(name), r, 2), k];
    case 'plaintypo': return [typo(strip(name).toLowerCase(), r, 1 + (r() < 0.3)), k];
    case 'telextypo': return [typo(typeOut(name, r, false, 0.3), r, 1), k];
    case 'part': { const w = name.split(/\s+/); if (w.length < 2) return [typo(name, r, 1), 'typo1']; const n = 1 + Math.floor(r() * (w.length - 1)); return [(r() < 0.7 ? w.slice(-n) : w.slice(0, n)).join(' '), k]; }
  }
}
const nearest = (v, p, skip, n) => {
  const sc = []; for (const a of p.answers) { if (a === skip) continue; for (const name of a.names) sc.push({ name, s: Q.lev(Q.keyOf(v), Q.keyOf(name)) / Math.max(1, Q.keyOf(name).length) }); }
  return sc.sort((x, y) => x.s - y.s).slice(0, n).map((x) => x.name);
};
const header = 'label,' + ['kind', 'split'].join(',') + ',' + (await import('../../src/judge.js')).FEATURES.join(',') + '\n';
const rows = { train: [header], test: [header] }; const testQueries = [];
const keysOf = (p) => new Set(p.answers.flatMap((a) => a.names.map(Q.keyOf)));
const unique = (p, a, v) => { const kv = Q.toks(v).join(''); return !p.answers.some((b) => b !== a && b.names.some((n) => { const w = Q.toks(n); return w.join('') === kv || w.slice(-Q.toks(v).length).join('') === kv; })); };
for (const p of ALL) {
  const split = isTest(p) ? 'test' : 'train', viLang = !en.includes(p), keys = keysOf(p);
  const per = en.includes(p) ? 6 : 18, ans = p.answers.length > per ? Array.from({ length: per }, () => pick(p.answers)) : p.answers;
  for (const a of ans) {
    const name = pick(a.names);
    for (let t = 0; t < 2; t++) {
      const [v, kind] = variant(name, viLang);
      if (!v || Q.keyOf(v).length < 2) continue;
      if (kind === 'part' && !unique(p, a, v)) continue;
      const add = (label, n, kd) => rows[split].push(`${label},${kd},${split},${features(v, n).map((x) => +x.toFixed(4)).join(',')}\n`);
      add(1, a.names[0], kind); if (a.names.length > 1) add(1, pick(a.names), kind);
      for (const n of nearest(v, p, a, 2)) if (Q.keyOf(n) !== Q.keyOf(v)) add(0, n, 'near');
      for (let k = 0; k < 2; k++) { const b = pick(p.answers); if (b !== a) { const n = pick(b.names); if (Q.keyOf(n) !== Q.keyOf(v)) add(0, n, 'random'); } }
      if (split === 'test') testQueries.push({ q: p.q, input: v, want: a.names[0], kind });
    }
    // aliases of the same answer
    if (a.names.length > 1 && r() < 0.5) { const [x, y] = [pick(a.names), pick(a.names)]; if (x !== y) rows[split].push(`1,alias,${split},${features(x, y).map((z) => +z.toFixed(4)).join(',')}\n`); }
  }
  // answers that are right somewhere else but not here
  const pool = viLang ? VI : en;
  for (let t = 0; t < (en.includes(p) ? 4 : 12); t++) {
    const o = pick(pool); if (o === p) continue; const oa = pick(o.answers); let v = pick(oa.names);
    if (r() < 0.4) v = variant(v, viLang)[0] || v;
    if (keys.has(Q.keyOf(v)) || Q.lookup(p, v)) continue;
    const far = [pick(p.answers), pick(p.answers)].map((b) => pick(b.names));
    for (const n of [...nearest(v, p, null, 2), ...far]) rows[split].push(`0,other,${split},${features(v, n).map((x) => +x.toFixed(4)).join(',')}\n`);
    if (split === 'test') testQueries.push({ q: p.q, input: v, want: null, kind: 'other' });
  }
}
fs.writeFileSync(path.join(out, 'train.csv'), rows.train.join('')); fs.writeFileSync(path.join(out, 'test.csv'), rows.test.join(''));
fs.writeFileSync(path.join(out, 'test_queries.json'), JSON.stringify(testQueries));
console.log(JSON.stringify({ prompts: ALL.length, train: rows.train.length - 1, test: rows.test.length - 1, testQueries: testQueries.length }));
