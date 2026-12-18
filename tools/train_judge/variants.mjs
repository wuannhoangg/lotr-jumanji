// Synthetic answer variants for training and testing the offline judge (src/judge.js).
// Everything is made from the answer lists themselves: no outside data.
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const TONE = { '\u0301': 's', '\u0300': 'f', '\u0309': 'r', '\u0303': 'x', '\u0323': 'j' };
const TONE_VNI = { '\u0301': '1', '\u0300': '2', '\u0309': '3', '\u0303': '4', '\u0323': '5' };
const SHAPE = { 'a\u0302': 'aa', 'a\u0306': 'aw', 'e\u0302': 'ee', 'o\u0302': 'oo', 'o\u031b': 'ow', 'u\u031b': 'uw' };
const SHAPE_VNI = { 'a\u0302': 'a6', 'a\u0306': 'a8', 'e\u0302': 'e6', 'o\u0302': 'o6', 'o\u031b': 'o7', 'u\u031b': 'u7' };
/** Type a Vietnamese string the way it looks with the input method off: Telex or VNI, forgetting some marks (forget). */
export function typeOut(s, r, vni = false, forget = 0.2) {
  return s.toLowerCase().split(/(\s+)/).map((w) => {
    if (/\s/.test(w)) return w;
    let res = '', tone = '';
    for (const ch of w) {
      const d = ch.normalize('NFD'), base = d[0], marks = [...d.slice(1)];
      let out = base;
      for (const m of marks) {
        if (TONE[m]) { if (r() > forget) tone = vni ? TONE_VNI[m] : TONE[m]; continue; }
        const key = base + m, map = vni ? SHAPE_VNI : SHAPE;
        if (map[key] && r() > forget) out = map[key];
      }
      if (base === 'đ') out = r() > forget ? (vni ? 'd9' : 'dd') : 'd';
      res += out;
    }
    return res + tone;
  }).join('');
}
export const strip = (s) => s.replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const AL = 'abcdeghiklmnopqrstuvxy';
/** n random keyboard slips: drop, add, change, swap, drop a space, double a letter. */
export function typo(s, r, n = 1) {
  let a = [...s];
  for (let k = 0; k < n && a.length > 2; k++) {
    const i = Math.floor(r() * a.length), op = r();
    if (op < 0.25) a.splice(i, 1);
    else if (op < 0.45) a.splice(i, 0, AL[Math.floor(r() * AL.length)]);
    else if (op < 0.65) a[i] = AL[Math.floor(r() * AL.length)];
    else if (op < 0.85 && i + 1 < a.length) [a[i], a[i + 1]] = [a[i + 1], a[i]];
    else if (op < 0.92) { const j = a.indexOf(' '); if (j > 0) a.splice(j, 1); else a.splice(i, 0, a[i]); }
    else a.splice(i, 0, a[i]);
  }
  return a.join('');
}
const SWAPS = [[/(?<!\p{L})s/gu, 'x'], [/(?<!\p{L})x/gu, 's'], [/(?<!\p{L})tr/gu, 'ch'], [/(?<!\p{L})ch/gu, 'tr'], [/(?<!\p{L})gi/gu, 'd'], [/(?<!\p{L})d/gu, 'gi'], [/(?<!\p{L})r/gu, 'd'], [/(?<!\p{L})l/gu, 'n'], [/(?<!\p{L})n(?!g|h)/gu, 'l'], [/(?<!\p{L})v/gu, 'd'], [/ng(?!\p{L})/gu, 'n'], [/n(?!\p{L})/gu, 'ng'], [/c(?!\p{L})/gu, 't'], [/t(?!\p{L})/gu, 'c'], [/y(?!\p{L})/gu, 'i'], [/i(?!\p{L})/gu, 'y']];
/** One regional spelling slip ("Xài Gòn"). */
export function soundSlip(s, r) {
  const opts = SWAPS.filter(([re]) => { re.lastIndex = 0; return re.test(s); }); if (!opts.length) return null;
  const [re, to] = opts[Math.floor(r() * opts.length)]; re.lastIndex = 0;
  let done = false; return s.replace(re, (m) => (done || r() < 0.3 ? m : ((done = true), to))) ;
}
