// Calibration of the team Krillion phase on the real banks, with made-up players (node, no browser):
//   node tools/sim_team.mjs [phases per row, default 20000] [--know=casual|expert]
// A made-up player remembers each listed answer independently (chance per rank, KNOW) and types one remembered answer at random
// (people do not know the ranks). Before: one player answers alone. After: every player answers, the same answer counts once, the best
// rank is the party's, the hint pieces help the pair that holds the two halves of one answer (chance PIECE of naming it), the party bonus
// takes 1 Shadow off. The numbers are a model of people, not a measurement of people: read them as "how much does the party phase move things".
import * as Q from '../src/quiz.js';
import { makeShards, scoreTeam, teamBonus, hardDraws } from '../src/teamask.js';
import { OUTCOME } from '../src/rules.js';
import viText from '../src/data/bank_vi.js';
import genzText from '../src/data/bank_vi_genz.js';
import geminiText from '../src/data/bank_vi_gemini.js';
import youtubeText from '../src/data/bank_vi_youtube.js';
import krillionRows from '../src/data/bank_en_krillion.js';

const N = +(process.argv.find((a) => /^\d+$/.test(a)) || 20000);
const level = (process.argv.find((a) => a.startsWith('--know=')) || '--know=casual').slice(7);
const KNOW = {
  casual: { plankton: 0.12, tooclever: 0.02, schooler: 0.06, rare: 0.03, deep: 0.012, krillion: 0.003 },   // tuned so ONE player alone misses about a quarter of the time
  expert: { plankton: 0.2, tooclever: 0.04, schooler: 0.12, rare: 0.06, deep: 0.025, krillion: 0.006 },
}[level];
// chance that a player (or a pair who talk) names the answer their pieces describe
const PIECE = { pairTalk: { 1: 0.4, 2: 0.25, 3: 0.15 }, half: { mask: 0.12, initials: 0.06, shape: 0.04, first: 0.03 }, solo: { 1: 0.2, 2: 0.12, 3: 0 } };
const TALK = 0.8, AVOID_DUP = 0.6;
const NOSHARDS = process.argv.includes('--noshards'), NOBONUS = process.argv.includes('--nobonus'), ONLY = process.argv.find((a) => a.startsWith('--lang='))?.slice(7);

let seed = 12345; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };

const vi = Q.parseBank(viText, { source: 'vi' }), genz = Q.parseBank(genzText, { source: 'genz' });
const [youtube] = Q.applyExtensions([...vi, ...genz], Q.parseBank(youtubeText, { source: 'youtube' }));
const [gemini] = Q.applyExtensions([...vi, ...genz, ...youtube], Q.parseBank(geminiText, { source: 'gemini' }));
const en = Q.fromKrillionRows(krillionRows);
const DECKS = { vi: [[genz, 3], [gemini, 3], [youtube, 1], [vi, 2]], en: [[en, 3]] };
const draw = (deck) => { let x = rnd() * deck.reduce((s, d) => s + d[1], 0); for (const [items, w] of deck) { if ((x -= w) <= 0) return items[Math.floor(rnd() * items.length)]; } const it = deck[0][0]; return it[Math.floor(rnd() * it.length)]; };

const goodShare = (p) => p.answers.filter((a) => Q.TIERS.indexOf(a.tier) >= 3).length / (p.answers.length || 1);   // main.js drawQ('hard')
const HARDK = +(process.argv.find((a) => a.startsWith('--hard='))?.slice(7) || 0);   // 0 = the game's rule: hardDraws(n)
const drawHard = (deck, k) => { let best = null, bs = 0; for (let i = 0; i < k; i++) { const p = draw(deck), g = goodShare(p); if (!best || g < bs) { best = p; bs = g; } } return best; };
const recall = (p) => p.answers.filter((a) => rnd() < KNOW[a.tier]);
const pick = (list, taken) => {
  let pool = list; if (taken && rnd() < AVOID_DUP) { const f = list.filter((a) => !taken.has(Q.keyOf(a.names[0]))); if (f.length) pool = f; }
  return pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
};
const asEntry = (pid, a) => ({ pid, name: 'P' + pid, text: a ? a.names[0] : '', tier: a ? a.tier : 'miss', matched: a ? a.names[0] : null });

function single(p) { const a = pick(recall(p)); return a ? a.tier : 'miss'; }

function party(p, n, diff) {
  const ids = Array.from({ length: n }, (_, i) => i);
  const { shards } = makeShards(p, ids, { difficulty: diff, rng: rnd, muted: NOSHARDS });
  const typed = new Set(), entries = [], sheet = new Map(p.answers.map((a) => [Q.keyOf(a.names[0]), a]));
  const pooled = new Map();
  for (const id of ids) for (const s of shards[id]) if (s.with != null && id < s.with) pooled.set(id, s);
  for (const id of ids) {
    let a = null; const mine = shards[id][0];
    if (mine) {   // only the first receiver of a pair types the pooled answer; a lone receiver types its own
      const name = null; void name;
      if (mine.with == null) { if (rnd() < PIECE.solo[diff]) a = true; }
      else if (id < mine.with) { const talks = rnd() < TALK; if (rnd() < (talks ? PIECE.pairTalk[diff] : PIECE.half[mine.facet])) a = true; }
    }
    if (a) { a = answerOfShard(p, mine, sheet); }
    if (!a) a = pick(recall(p), typed);
    if (a) typed.add(Q.keyOf(a.names[0]));
    entries.push(asEntry(id, a));
  }
  return scoreTeam(entries, n);
}
// The made-up player "names" the answer the piece describes: look it up on the sheet by tier and letters (as a person would).
function answerOfShard(p, s, sheet) {
  const c = p.answers.filter((a) => a.tier === s.tier && (() => { const w = a.names[0].trim().split(/\s+/); return w.length === s.n && (!s.ini || s.ini.every((ch, i) => Array.from(w[i]).filter((x) => /\p{L}|\p{N}/u.test(x))[0]?.toLocaleUpperCase() === ch)) && (!s.lens || s.lens.every((l, i) => Array.from(w[i]).filter((x) => /\p{L}|\p{N}/u.test(x)).length === l)); })());
  void sheet; return c.length ? c[Math.floor(rnd() * c.length)] : null;
}

const T = ['miss', 'plankton', 'tooclever', 'schooler', 'rare', 'deep', 'krillion'];
const pct = (x) => (100 * x).toFixed(1).padStart(5);
function report(label, lang) {
  const deck = DECKS[lang];
  console.log(`\n=== ${label} · ${lang} · know=${level} · ${N} phases ===`);
  console.log('mode'.padEnd(18), T.map((t) => t.slice(0, 7).padStart(7)).join(' '), ' ≥rare  move  shadow');
  const line = (name, tiers, bonusN = 0) => {
    const c = Object.fromEntries(T.map((t) => [t, 0])); let move = 0, sh = 0;
    for (const t of tiers) { c[t]++; move += OUTCOME[t].move(1); sh += OUTCOME[t].shadow; }
    sh -= bonusN; const m = tiers.length;
    console.log(name.padEnd(18), T.map((t) => pct(c[t] / m).padStart(7)).join(' '), pct((c.rare + c.deep + c.krillion) / m).padStart(6), (move / m).toFixed(2).padStart(5), (sh / m).toFixed(2).padStart(7));
  };
  line('1 alone (before)', Array.from({ length: N }, () => single(draw(deck))));
  for (const n of [2, 3, 4]) for (const diff of (NOSHARDS ? [2] : [1, 2, 3])) {
    const tiers = [], inc = []; let bon = 0, dist = 0;
    for (let i = 0; i < N; i++) { const kk = HARDK || hardDraws(n), r = party(kk > 1 ? drawHard(deck, kk) : draw(deck), n, diff); tiers.push(r.tier); if (r.bonus) bon++; dist += r.distinct; inc.push(r); }
    line(`party ${n} · diff ${diff}`, tiers, NOBONUS ? 0 : bon);
    process.stdout.write(`${' '.repeat(18)} bonus ${pct(bon / N)}% · distinct answers ${(dist / N).toFixed(2)}\n`);
  }
}
if (!ONLY || ONLY === 'vi') report('before and after', 'vi');
if (!ONLY || ONLY === 'en') report('before and after', 'en');
