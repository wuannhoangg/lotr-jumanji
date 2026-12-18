// Krillion-style answer checking: rarer valid answers earn more; common ones pass with a cost.
export const TIERS = ['miss', 'plankton', 'tooclever', 'schooler', 'rare', 'deep', 'krillion'];
export const POINTS = { miss: 0, plankton: 10, tooclever: 15, schooler: 30, rare: 60, deep: 85, krillion: 100 };
const LETTER = { P: 'plankton', T: 'tooclever', S: 'schooler', R: 'rare', D: 'deep', K: 'krillion' };

const GENERIC = new Set('song nui ho deo dao chua cau nha tinh thanh pho tp banh bun che xoi le hoi vuon quoc gia bai vinh dam phong ruou tra rau the a an mount lake river'.split(' '));
export const plain = (s) => s.replace(/đ/g, 'd').replace(/Đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Lower-case, punctuation to spaces, drop up to two leading generic words ("sông", "bún", "the"...). */
function words(s, accents) {
  let w = String(s || '').toLowerCase().normalize('NFC').replace(/[’'`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
  for (let i = 0; i < 2 && w.length > 1 && GENERIC.has(plain(w[0])); i++) w = w.slice(1);
  return (accents ? w : w.map(plain)).join(' ');
}
export const norm = (s) => words(s, false);
export const keyOf = (s) => words(s, false).replace(/ /g, '');
const exact = (s) => words(s, true);
/** Edit distance; two swapped neighbours count as one edit. */
export function lev(a, b) {
  if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let pp = null;
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1); } pp = prev; prev = cur; }
  return prev[n];
}
const full = (s) => String(s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '');
/** Parse the "# question / P: a; b|alias" text format. lang: 'vi' | 'en' picks the side of "EN || VI". */
export function parseBank(text, { source, lang = 'vi', bilingual = false } = {}) {
  const out = []; let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim(); if (!line || line.startsWith('//')) continue;
    if (line.startsWith('#')) {
      let q = line.slice(1).trim(), hint = '';
      if (bilingual) { const [en, vi] = q.split('||').map((x) => x.trim()); q = lang === 'en' ? en : (vi || en); }
      const h = q.split(' ~ '); q = h[0].trim(); hint = (h[1] || '').trim();
      cur = { id: `${source}-${out.length}`, source, q, hint, answers: [], counts: {} }; out.push(cur); continue;
    }
    const m = line.match(/^([PTSRDK]):\s*(.*)$/); if (!m || !cur) continue;
    for (const item of m[2].split(';')) {
      const names = item.split('|').map((x) => x.trim()).filter(Boolean); if (!names.length) continue;
      cur.answers.push({ tier: LETTER[m[1]], names });
    }
  }
  for (const p of out) for (const a of p.answers) p.counts[a.tier] = (p.counts[a.tier] || 0) + 1;
  return out.filter((p) => p.answers.length >= 4 || (p.q.startsWith('+ ') && p.answers.length));
}

/** "# + <question>" blocks add answers to an existing prompt with that question (bank_vi_gemini.js).
 *  Returns [new prompts, number of answers added]. Names already on the sheet are skipped; added answers keep their source. */
export function applyExtensions(base, extra) {
  const byQ = new Map(base.map((p) => [p.q, p])); const fresh = []; let added = 0;
  for (const e of extra) {
    if (!e.q.startsWith('+ ')) { fresh.push(e); continue; }
    const p = byQ.get(e.q.slice(2).trim()); if (!p) continue;
    const have = new Set(p.answers.flatMap((a) => a.names.map(keyOf)));
    for (const a of e.answers) {
      if (a.names.some((n) => have.has(keyOf(n)))) continue;
      for (const n of a.names) have.add(keyOf(n));
      p.answers.push({ ...a, src: e.source }); p.counts[a.tier] = (p.counts[a.tier] || 0) + 1; p.extra = e.source; added++;
    }
  }
  return [fresh, added];
}

/** Krillion dataset rows -> prompts. Only samples are listed; counts are the official sheet's sizes. */
export function fromKrillionRows(rows) {
  return rows.map(([q, accepted, tiers, dive], i) => {
    const p = { id: `kr-${dive}-${i}`, source: 'krillion', dive, q, hint: '', accepted, answers: [], counts: {}, sampled: true };
    for (const [tier, count, picks] of tiers) { p.counts[tier] = count; for (const s of picks) p.answers.push({ tier, names: [s] }); }
    return p;
  });
}

/** krillion-solver rows -> prompts. Lists are the real sheet (capped per tier); counts are full sizes. */
export function fromSolverRows(rows) {
  return rows.map(([q, tiers, dive, kind], i) => {
    const p = { id: `ks-${kind}${dive}-${i}`, source: 'solver', kind, dive, q, hint: '', answers: [], counts: {}, sampled: false };
    for (const [tier, count, list] of tiers) { p.counts[tier] = count; if (count > list.length) p.sampled = true; for (const s of list) p.answers.push({ tier, names: [s] }); }
    return p;
  });
}

/** Accept other JSON formats: this game's, StruggleYang's dives, krillion-solver's classic.json, Gemini v2's. */
export function importAny(json) {
  const KEY = { 'One in a Krillion': 'krillion', 'Deep cut': 'deep', Rare: 'rare', Schooler: 'schooler', 'Too Clever': 'tooclever', Plankton: 'plankton',
    krillion: 'krillion', deepcut: 'deep', deep_cut: 'deep', deep: 'deep', rare: 'rare', schooler: 'schooler', tooclever: 'tooclever', too_clever: 'tooclever', plankton: 'plankton' };
  const out = [];
  const push = (q, tiers, src) => { const p = { id: `imp-${out.length}`, source: src, q, hint: '', answers: [], counts: {} };
    for (const [t, list] of Object.entries(tiers)) { const tier = KEY[t]; if (!tier) continue; for (const a of [].concat(list || [])) { const names = String(a).split('|').map((x) => x.trim()).filter(Boolean); if (names.length) p.answers.push({ tier, names }); } p.counts[tier] = (p.counts[tier] || 0) + [].concat(list || []).length; }
    if (p.answers.length >= 3) out.push(p); };
  if (Array.isArray(json) && json[0]?.prompts) { for (const d of json) for (const pr of d.prompts) push(pr.q, Object.fromEntries(pr.tiers.map((t) => [t.name, t.picks])), 'import'); }
  else if (json?.prompts && !Array.isArray(json.prompts)) { for (const v of Object.values(json.prompts)) push(v.t || v.q, v.tiers || {}, 'import'); }
  else for (const pr of [].concat(json.questions || json)) if (pr && (pr.prompt || pr.q)) push(pr.prompt || pr.q, pr.tiers || {}, 'import');
  return out;
}

/** Find an answer in the sheet, fully offline. Returns { tier, matched, exact, how } or null.
 *  Steps, strictest first (each later step only runs when the earlier ones found nothing):
 *  1) same letters with accents, 2) same letters without accents or a leading generic word ("sông", "bún", "the"...),
 *     several hits: the most common tier wins,
 *  3) Vietnamese typed without an input method (Telex "Haf Nooij", VNI "Ha2 No65i"),
 *  4) regional spelling (s/x, tr/ch, d/gi/r/v, l/n, final n/ng, c/t, i/y): "Xài Gòn" = "Sài Gòn",
 *  5) the last or first words of one name only ("Hưng Đạo" for "Trần Hưng Đạo"),
 *  6) small typos: about one per five letters, swapped letters count once.
 *  Steps 3 to 5 accept a hit only when it points to one answer. */
export function lookup(prompt, input) {
  const e = exact(input), f = full(input), k = keyOf(input); if (!k) return null;
  const all = []; for (const a of prompt.answers) for (const name of a.names) all.push({ a, name });
  for (const { a, name } of all) if (exact(name) === e || full(name) === f) return { tier: a.tier, matched: a.names[0], exact: true, how: 'exact' };
  const rank = (t) => TIERS.indexOf(t);
  const mine = new Set(vars(input));
  const hits = all.filter(({ name }) => vars(name).some((v) => mine.has(v)));
  if (hits.length) { hits.sort((x, y) => rank(x.a.tier) - rank(y.a.tier)); return { tier: hits[0].a.tier, matched: hits[0].a.names[0], exact: true, how: 'plain' }; }
  const only = (list, how) => { const set = [...new Set(list.map((x) => x.a))]; return set.length === 1 ? { tier: set[0].tier, matched: set[0].names[0], exact: false, how } : null; };
  // 3) Telex / VNI
  const tk = toks(input), tv = tk.map(untype).join('');
  if (tv !== tk.join('') && tv.length >= 3) { const r = only(all.filter(({ name }) => keyOf(name) === tv || toks(name).join('') === tv), 'typed'); if (r) return r; }
  // 4) regional spelling
  const pk = sound(tk);
  if (pk.length >= 3) { const r = only(all.filter(({ name }) => sound(toks(name)) === pk || sound(toks(name).map(untype)) === pk), 'sound'); if (r) return r; }
  // 5) the end or the start of one name
  const iw = tk, ik = tk.join('');
  if (iw.length >= 2 || ik.length >= 5) {
    const part = all.filter(({ name }) => { const w = toks(name); if (w.length <= iw.length) return false;
      return w.slice(-iw.length).join('') === ik || (iw.length >= 2 && w.slice(0, iw.length).join('') === ik); });
    const r = only(part, 'part'); if (r) return r;
  }
  // 6) typos
  // Compare without the generic first word only when both have the same one ("sông Hông" ~ "sông Hồng", not "lễ hội Cầu Ngư" ~ "cá ngừ"),
  // and keep the first letter of every word ("hoa đào" is not "hoa gạo").
  let best = null; const pre = (x) => x.join('').slice(0, x.join('').length - keyOf(x.join(' ')).length);
  const ini = (x) => x.map((w) => w[0]).join('');
  for (const { a, name } of all) {
    const nw = toks(name), same = pre(nw) === pre(tk), kk = same ? keyOf(name) : nw.join(''), ki = same ? k : tk.join('');
    const d = lev(kk, ki), tol = Math.floor(Math.max(kk.length, ki.length) / 5);
    if (ki.length < 5 || d > tol || (d && ini(nw.slice(-tk.length)) !== ini(tk) && ini(nw) !== ini(tk))) continue;
    if (!best || d < best.d || (d === best.d && rank(a.tier) < rank(best.tier))) best = { tier: a.tier, matched: a.names[0], d };
  }
  return best ? { tier: best.tier, matched: best.matched, exact: false, how: 'typo' } : null;
}
/** Close but not close enough: up to two names to offer as "did you mean". */
export function suggest(prompt, input, n = 2) {
  const k = keyOf(input); if (k.length < 3) return [];
  const pk = sound(toks(input).map(untype)), out = [];
  for (const a of prompt.answers) {
    let d = Infinity;
    for (const name of a.names) {
      const kk = keyOf(name), tol = Math.floor(Math.max(kk.length, k.length) / 5) + 2;
      const dd = Math.min(lev(kk, k), lev(sound(toks(name)), pk) + 0.5);
      if (dd <= tol) d = Math.min(d, dd);
      const w = toks(name), ik = toks(input).join('');
      if (ik.length >= 3 && w.length > 1 && (w.at(-1) === ik || w.join('').includes(ik))) d = Math.min(d, 1.5);
    }
    if (d < Infinity) out.push({ a, d });
  }
  out.sort((x, y) => x.d - y.d || TIERS.indexOf(x.a.tier) - TIERS.indexOf(y.a.tier));
  return out.slice(0, n).map((x) => ({ tier: x.a.tier, name: x.a.names[0] }));
}
const vars = (x) => { const w = String(x || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean).map(plain), o = [];
  for (let i = 0; i < 3 && i < w.length; i++) { if (i && !GENERIC.has(w[i - 1])) break; o.push(w.slice(i).join('')); } return o; };
/** Words without accents, punctuation dropped, generic leading words kept. */
export const toks = (s) => String(s || '').toLowerCase().normalize('NFC').replace(/[’'`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean).map(plain);
/** One word typed in Telex or VNI without the input method, back to plain letters: "nooij" -> "noi", "no65i" -> "noi". */
export function untype(w) {
  if (/\d/.test(w) && /[a-z]/.test(w)) w = w.replace(/\d/g, '');           // VNI: digits are marks
  if (/[aeiouy]/.test(w.slice(0, -1)) && /[sfrxj]$/.test(w) && w.length > 2) w = w.slice(0, -1); // Telex tone at the end
  return w.replace(/dd/g, 'd').replace(/aa/g, 'a').replace(/ee/g, 'e').replace(/oo/g, 'o').replace(/([aou])w/g, '$1').replace(/(^|[^aeiouy])w/g, '$1u');
}
/** A sound key that ignores the usual regional spellings. */
export function sound(ws) {
  return ws.map((w) => w.replace(/^ngh/, 'ng').replace(/^gh/, 'g').replace(/^tr/, 'ch').replace(/^gi/, 'd').replace(/^[rv]/, 'd').replace(/^s/, 'x')
    .replace(/^l/, 'n').replace(/^k/, 'c').replace(/^qu/, 'cu').replace(/y/g, 'i')
    .replace(/(ng|nh)$/, 'n').replace(/(ch|c)$/, 't')).join('');
}

/** For a valid answer that is not on the (sampled) sheet: the tier where most answers are missing from the list. */
export function unlistedTier(prompt, cap = 'deep') {
  if (!prompt.sampled) return cap === 'deep' ? 'rare' : cap;          // hand-written banks list the common answers
  let best = 'rare', gap = -1;
  for (const t of ['krillion', 'deep', 'rare', 'schooler', 'plankton']) {
    const listed = prompt.answers.filter((a) => a.tier === t).length, g = (prompt.counts[t] || 0) - listed;
    if (g > gap) { gap = g; best = t; }
  }
  if (best === 'krillion') best = 'deep';
  return TIERS.indexOf(best) > TIERS.indexOf(cap) ? cap : best;
}

/** The sheet shown after an answer: per tier, up to n sample names. */
export function sheet(prompt, n = 6) {
  const order = ['krillion', 'deep', 'rare', 'schooler', 'tooclever', 'plankton'];
  return order.map((t) => ({ tier: t, count: prompt.counts[t] || 0, names: prompt.answers.filter((a) => a.tier === t).slice(0, n).map((a) => a.names[0]) })).filter((r) => r.count || r.names.length);
}

/** A deck that never repeats a prompt until it runs out; mixes banks by weight. */
export class Deck {
  constructor(banks, seed = Date.now()) { this.banks = banks.filter((b) => b.items.length); this.used = new Set(); this.s = seed >>> 0 || 1; }
  r() { this.s ^= this.s << 13; this.s ^= this.s >>> 17; this.s ^= this.s << 5; return (this.s >>> 0) / 4294967296; }
  draw() {
    const tot = this.banks.reduce((n, b) => n + b.weight, 0); let x = this.r() * tot, bank = this.banks[0];
    for (const b of this.banks) { if ((x -= b.weight) <= 0) { bank = b; break; } }
    let pool = bank.items.filter((p) => !this.used.has(p.id));
    if (!pool.length) { for (const p of bank.items) this.used.delete(p.id); pool = bank.items; }
    const p = pool[Math.floor(this.r() * pool.length)]; this.used.add(p.id); return p;
  }
}
