// "The whole party dives" (Krillion as a team game): the pure part. No DOM, no network; runs under node (tools/test_teamask.mjs).
//
// Online, every Krillion question is one phase of the whole party:
//   1) each device gets its own hint pieces (makeShards): a pair of players gets two halves of ONE rare answer, so the high
//      ranks need talking; the rest get a small hint of a common one. Never an answer of the top rank, never the answer itself.
//   2) every device sends its answers once (validateTeamRes); the others only see "done" ticks.
//   3) all answers are shown together (scoreTeam): the same answer counts once, the best distinct answer sets the party's rank,
//      and a spread of valid answers earns a small bonus (teamBonus).
// The host does all checking; a guest never reports a rank (it only sends the typed text).
import { TIERS, keyOf } from './quiz.js';

export const ANS_LEN_MAX = 80;          // longest answer taken (the page input stops at the same length)
export const TEAM_DEFAULT_SECS = 90;    // the clock of a phase when the room has no per-question timer
export const TEAM_GRACE_MS = 2500;      // the host waits this much longer than the page clock (network, a slow tab)
export const TEAM_DROP_MS = 8000;       // a device that dropped is waited for this long (a blink of the network); then the phase goes on without it
export const TEAM_BONUS_SHADOW = -1;    // the bonus: Shadow change for the whole party
/** How many draws the question of a party phase is picked from (the hardest of them, by main.js drawQ): a bigger party meets a harder sheet. */
export const hardDraws = (n) => (n >= 2 ? Math.min(8, 2 * n) : 1);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const rankOf = (t) => TIERS.indexOf(t);
const GOOD_RANK = rankOf('schooler');   // the rank from which an answer counts for the party bonus
export const isValid = (tier) => rankOf(tier) > 0;

/** Text of an answer from the network: no control characters, one line, at most ANS_LEN_MAX characters. */
export function cleanAns(raw) {
  return String(raw ?? '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, ANS_LEN_MAX);
}

/**
 * What the host takes back from a device for a team page: {ans: [{pid, raw}], gaveUp}. Only the rows the device really owns
 * (rowPids), each once, the text cleaned; anything else is dropped. Always returns an object (a bad value = nothing typed).
 */
export function validateTeamRes(v, rowPids) {
  const allowed = new Set(Array.isArray(rowPids) ? rowPids : []), seen = new Set(), ans = [];
  if (isObj(v) && Array.isArray(v.ans)) {
    for (const x of v.ans.slice(0, 8)) {
      if (!isObj(x) || !Number.isSafeInteger(x.pid) || !allowed.has(x.pid) || seen.has(x.pid) || typeof x.raw !== 'string') continue;
      seen.add(x.pid); ans.push({ pid: x.pid, raw: cleanAns(x.raw) });
    }
  }
  return { ans, gaveUp: isObj(v) && v.gaveUp === true };
}

/** A tick list ("who has answered") that a screen shows: only small non-negative integers, at most `max` of them. */
export function validateTicks(v, max = 8) {
  if (!Array.isArray(v) || v.length > max) return null;
  const out = [];
  for (const x of v) { if (!Number.isSafeInteger(x) || x < 0 || x > 64) return null; if (!out.includes(x)) out.push(x); }
  return out;
}

/**
 * The devices of a phase. `pids` = the living players, `ownerOf(pid)` = 'local' or a peer id, `turnPid` goes first.
 * Normally one entry per device with ONE answer box (`rows` = [the primary player]) and every player of the device in `pids`
 * (they sit at one screen and talk). With `perPid` (Peril: every player answers for themselves) a device gets a box per player.
 * Returns [{owner, pids, primary, rows}] with the turn player's device first.
 */
export function groupByOwner(pids, ownerOf, turnPid, { perPid = false } = {}) {
  const order = [...pids].sort((a, b) => ((a - turnPid + 64) % 64) - ((b - turnPid + 64) % 64));
  const map = new Map();
  for (const pid of order) {
    const o = ownerOf(pid);
    if (!map.has(o)) map.set(o, { owner: o, pids: [], primary: pid, rows: [] });
    const d = map.get(o); d.pids.push(pid);
    if (perPid || !d.rows.length) d.rows.push(pid);
  }
  return [...map.values()];
}

// ---- hint pieces -----------------------------------------------------------------------------------------------------
const wordsOf = (name) => String(name || '').trim().split(/\s+/).filter(Boolean);
const lettersOf = (w) => Array.from(String(w).replace(/[^\p{L}\p{N}]/gu, ''));
/** What a piece says about one answer (data only; the page words it): initials, word lengths, or both. Never the whole name. */
export function facetOf(name, facet) {
  const ws = wordsOf(name).map(lettersOf).filter((l) => l.length), up = (c) => c.toLocaleUpperCase();
  const f = { facet, n: ws.length };
  if (facet === 'initials' || facet === 'mask') f.ini = ws.map((l) => up(l[0]));
  if (facet === 'shape' || facet === 'mask') f.lens = ws.map((l) => l.length);
  if (facet === 'first') f.ini = [up(ws[0][0])];
  return f;
}
/** "H_ L__": the first letter of every word, then one underscore per remaining letter. */
export const maskText = (f) => (f.ini || []).map((c, i) => c + '_'.repeat(Math.max(0, (f.lens?.[i] || 1) - 1))).join(' ');

const FALLBACK_TIERS = ['rare', 'schooler', 'deep', 'tooclever', 'plankton'];
// per difficulty (1 easy, 2 normal, 3 hard): the rank wanted for a pair (by pair index), the two halves, and what a lone receiver gets
const PLAN = {
  1: { pair: () => ['rare', 'deep', 'schooler'], halves: ['mask', 'shape'], solo: { facet: 'mask', tiers: ['schooler', 'rare'] } },
  2: { pair: (k) => (k % 2 ? ['deep', 'rare', 'schooler'] : ['rare', 'deep', 'schooler']), halves: ['initials', 'shape'], solo: { facet: 'initials', tiers: ['schooler', 'rare'] } },
  3: { pair: () => ['deep', 'rare', 'schooler'], halves: ['first', 'shape'], solo: null },
};

/**
 * Hint pieces for the receivers (ids; the host passes the primary player of every device).
 * prompt = the question; opts: {difficulty 1|2|3, rng () => [0,1), muted (no pieces at all), elf: [ids with an Elf: one extra piece]}.
 * Receivers are paired in order (0+1, 2+3...): the pair holds two halves of ONE answer, so they must talk to use it. A lone
 * receiver at the end gets a small piece of a common answer (not on hard). All answers differ (by Q.keyOf) and none is of the top rank.
 * Returns {shards: {[id]: [{facet, n, ini?, lens?, tier, with?, elf?}]}, used: [answer names]} — `shards` may go to the
 * owner's screen only; `used` stays on the host (it names the answers).
 */
export function makeShards(prompt, receivers, { difficulty = 2, rng = Math.random, muted = false, elf = [] } = {}) {
  const out = { shards: {}, used: [] };
  const ids = [...new Set(receivers)];
  for (const id of ids) out.shards[id] = [];
  if (muted || ids.length < 2 && !ids.some((i) => elf.includes(i))) return out;
  const plan = PLAN[difficulty] || PLAN[2];
  const byTier = {}, taken = new Set();
  for (const a of prompt?.answers || []) {
    if (!isValid(a.tier) || a.tier === 'krillion') continue;
    const name = String(a.names?.[0] || '').trim(), k = keyOf(name);
    if (!k || k.length < 2 || wordsOf(name).length > 6) continue;
    (byTier[a.tier] ??= []).push({ name, key: k });
  }
  const take = (tiers) => {
    for (const t of [...tiers, ...FALLBACK_TIERS]) {
      const pool = (byTier[t] || []).filter((x) => !taken.has(x.key));
      if (pool.length) { const x = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]; taken.add(x.key); out.used.push(x.name); return { ...x, tier: t }; }
    }
    return null;
  };
  let k = 0;
  for (let i = 0; i + 1 < ids.length; i += 2, k++) {
    const x = take(plan.pair(k)); if (!x) continue;
    out.shards[ids[i]].push({ ...facetOf(x.name, plan.halves[0]), tier: x.tier, with: ids[i + 1] });
    out.shards[ids[i + 1]].push({ ...facetOf(x.name, plan.halves[1]), tier: x.tier, with: ids[i] });
  }
  if (ids.length % 2 && plan.solo) {
    const x = take(plan.solo.tiers);
    if (x) out.shards[ids[ids.length - 1]].push({ ...facetOf(x.name, plan.solo.facet), tier: x.tier });
  }
  for (const id of ids) if (elf.includes(id)) {   // the Elf's eye: an extra piece (first letters and lengths) of one more answer of the middle ranks
    const x = take(['schooler', 'rare']); if (x) out.shards[id].push({ ...facetOf(x.name, 'mask'), tier: x.tier, elf: true });
  }
  return out;
}

// ---- reveal and score ------------------------------------------------------------------------------------------------
/**
 * entries (in priority order, the turn player's first): [{pid, name, text, tier, matched}] with tier = the rank the host found
 * ('miss' when nothing matched). The same answer (same matched sheet entry, else the same Q.keyOf of the text) counts once:
 * the later ones are state 'dup' and rank 'miss' for themselves (tierEff) but are not shown as wrong. Returns
 * {rows, tier, best, distinct, ranks, bonus}: rows[i] = {pid, name, text, matched, tier (found), tierEff, state: 'ok'|'dup'|'miss'|'empty'}.
 */
export function scoreTeam(entries, n = entries.length) {
  const seen = new Set(), rows = [];
  for (const e of entries) {
    const text = String(e.text || '').trim(), tier = TIERS.includes(e.tier) ? e.tier : 'miss';
    const row = { pid: e.pid, name: e.name, text, matched: e.matched || null, tier, tierEff: tier, state: 'ok' };
    if (!text) { row.state = 'empty'; row.tier = row.tierEff = 'miss'; }
    else if (!isValid(tier)) row.state = 'miss';
    else {
      const key = keyOf(e.matched || text);
      if (seen.has(key)) { row.state = 'dup'; row.tierEff = 'miss'; } else seen.add(key);
    }
    rows.push(row);
  }
  const ok = rows.filter((r) => r.state === 'ok');
  let best = null; for (const r of ok) if (!best || rankOf(r.tier) > rankOf(best.tier)) best = r;
  const good = ok.filter((r) => rankOf(r.tier) >= GOOD_RANK), ranks = new Set(good.map((r) => r.tier)).size;
  return { rows, tier: best ? best.tier : 'miss', best, distinct: ok.length, good: good.length, ranks, bonus: teamBonus(good.length, ranks, n) };
}
/** The party bonus: enough different GOOD answers (Schooler or better; 3 of them, or all in a party of two) that also cover two or more ranks.
 *  The most common answers (Plankton, Too Clever) and misses do not count: the bonus is for spreading over the sheet, not for filling boxes. */
export function teamBonus(good, ranks, n) {
  return n >= 2 && good >= Math.min(3, n) && ranks >= 2;
}
/** Order for the reveal: the lowest rank first, so the best answer comes last (a duplicate follows the answer it repeats). Stable. */
export function revealOrder(rows) {
  return rows.map((r, i) => [r, i]).sort((a, b) => rankOf(a[0].tier) - rankOf(b[0].tier) || a[1] - b[1]).map((x) => x[0]);
}

/** Is the phase over? `devs` = [{key, owner}], `done` = Set of keys that sent their answers, `up(owner)` = the device is connected. */
export function phaseComplete(devs, done, up) {
  return devs.every((d) => done.has(d.key) || !up(d.owner));
}
