// Offline "is this a variant of a listed answer?" judge. No API, no network: a small tree ensemble
// (tools/train_judge/) scores (typed answer, listed name) pairs from string features only.
// It catches spelling, typing, regional-spelling and partial-name variants that the rules in quiz.js miss.
// It cannot tell whether an answer that is in no list is true: that is a miss (there is no vote any more): the player may pick a close listed answer (main.js offerPick).
import { keyOf, lev, toks, sound, untype } from './quiz.js';

const grams = (s, n) => { const g = new Map(); const t = ` ${s} `; for (let i = 0; i + n <= t.length; i++) { const x = t.slice(i, i + n); g.set(x, (g.get(x) || 0) + 1); } return g; };
function dice(a, b, n) {
  const A = grams(a, n), B = grams(b, n); let inter = 0, sa = 0, sb = 0;
  for (const v of A.values()) sa += v; for (const v of B.values()) sb += v;
  for (const [k, v] of A) if (B.has(k)) inter += Math.min(v, B.get(k));
  return sa + sb ? (2 * inter) / (sa + sb) : 0;
}
function lcs(a, b) { let best = 0; const prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) { let diag = 0; for (let j = 1; j <= b.length; j++) { const t = prev[j]; prev[j] = a[i - 1] === b[j - 1] ? diag + 1 : 0; if (prev[j] > best) best = prev[j]; diag = t; } }
  return best; }
const nl = (a, b) => lev(a, b) / Math.max(1, a.length, b.length);
const accented = (s) => String(s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '');

export const FEATURES = ['levFull', 'levKey', 'levTyped', 'levSound', 'dice2', 'dice3', 'tokJac', 'inInName', 'nameInIn', 'isSuffix', 'isPrefix',
  'initials', 'first', 'lastTok', 'lenIn', 'lenName', 'lenRatio', 'tokIn', 'tokName', 'levAccent', 'contains', 'lcsRatio', 'levAbs'];
/** Feature vector for one (input, name) pair. The same code runs in training (node) and in the browser. */
export function features(input, name) {
  const ti = toks(input), tn = toks(name), fi = ti.join(''), fn = tn.join(''), ki = keyOf(input), kn = keyOf(name);
  const ty = ti.map(untype).join(''), si = sound(ti.map(untype)), sn = sound(tn);
  const setI = new Set(ti), setN = new Set(tn); let inter = 0; for (const w of setI) if (setN.has(w)) inter++;
  const uni = new Set([...ti, ...tn]).size;
  const suf = tn.length > ti.length && tn.slice(-ti.length).join('') === fi ? 1 : 0, pre = tn.length > ti.length && tn.slice(0, ti.length).join('') === fi ? 1 : 0;
  const ini = (x) => x.map((w) => w[0]).join('');
  return [nl(fi, fn), nl(ki, kn), nl(ty, fn), nl(si, sn), dice(fi, fn, 2), dice(fi, fn, 3), uni ? inter / uni : 0,
    setI.size ? inter / setI.size : 0, setN.size ? inter / setN.size : 0, suf, pre,
    ini(ti) === ini(tn) || ini(ti) === ini(tn.slice(-ti.length)) ? 1 : 0, fi[0] === fn[0] ? 1 : 0, ti.at(-1) === tn.at(-1) ? 1 : 0,
    fi.length, fn.length, Math.min(fi.length, fn.length) / Math.max(1, fi.length, fn.length), ti.length, tn.length,
    nl(accented(input), accented(name)), fi.length >= 3 && (fn.includes(fi) || fi.includes(fn)) ? 1 : 0, lcs(fi, fn) / Math.max(1, fi.length, fn.length), lev(ki, kn)];
}

let model = null;
/** Load the model once (about 75 KB). Resolves false if it is missing, so the game still runs on the rules alone. */
export async function load(m) {
  if (m) { model = m; return true; }
  if (model) return true;
  try { model = (await import('./data/judge_model.js')).default; return true; } catch { model = null; return false; }
}
export const ready = () => !!model;
function tree(t, x) { let i = 0; while (t.l[i] !== -1) i = x[t.f[i]] <= t.t[i] ? t.l[i] : t.r[i]; return t.v[i]; }
/** Probability that `input` is a variant of `name`. */
export function score(input, name) {
  if (!model) return 0;
  const x = features(input, name); let s = model.init;
  for (const t of model.trees) s += model.rate * tree(t, x);
  return 1 / (1 + Math.exp(-s));
}
/** Best listed answers for an unlisted input: [{ a, name, p }] sorted, one entry per answer. */
export function rank(prompt, input, n = 3) {
  if (!model || toks(input).join('').length < 3) return [];
  const out = [];
  for (const a of prompt.answers) { let best = null; for (const name of a.names) { const p = score(input, name); if (!best || p > best.p) best = { a, name: a.names[0], p }; } out.push(best); }
  return out.sort((x, y) => y.p - x.p).slice(0, n);
}
/** Decision used by the game: accept when the top answer is clear, offer "did you mean" when it is plausible. */
export function judge(prompt, input) {
  const r = rank(prompt, input, 3); if (!r.length) return { accept: null, offer: [] };
  const [top, second] = r, th = model.accept ?? 0.9, gap = model.margin ?? 0.3, low = model.offer ?? 0.35;
  const accept = top.p >= th && (!second || top.p - second.p >= gap) ? top : null;
  return { accept, offer: accept ? [] : r.filter((x) => x.p >= low).slice(0, 2) };
}
