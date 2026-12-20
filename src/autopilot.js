// Autopilot (v12), pure: no DOM, no network, no game state. main.js (the host) feeds it the page or button a player is being waited on for,
// asks it every half second what is due, and does the action itself through the same functions a click would call.
//
// Only when a running game has players on two or more devices (the caller decides: `online`). Two kinds of wait:
//   'afk'  a page that is only a button or an easy choice: after AFK_MS without any input of its player the host plays the safe default.
//   'cap'  a question or a trial with no clock of its own (cfg.timer = 0): a hard ceiling; when it runs out the page gets its Miss.
// Pages with a clock of their own (a question with timer > 0, the party page `team`) and the story/film pages are never touched here.
// A paper trial (minigame) always has the ceiling: its clock only starts at the first move, and its player can leave before it.

export const AFK_MS = 60000;        // one place to change "how long a player may be silent" (main.js reads ?afk=MS only for tests)
export const WARN_MS = 15000;       // the last stretch in which the countdown shows
export const ASK_CAP_MS = 120000;   // a question without a clock (cfg.timer = 0), online
export const GAME_CAP_MS = 180000;  // a paper trial without a clock, online: the longest game runs 75 s, plus time to read the controls

/** Pages that wait on a button or an easy choice. */
const AFK_KINDS = new Set(['say', 'result', 'choice', 'pick', 'teamrev', 'roll', 'duelIntro', 'duelStance', 'duelRound']);

/** 'afk' | 'cap' | 'off' for a wait. `opts`: {online, timer (cfg.timer seconds, 0 = none)}. `team` and anything unknown are 'off'. */
export function waitMode(kind, args, { online = false, timer = 0 } = {}) {
  if (!online) return 'off';
  if (AFK_KINDS.has(kind)) return 'afk';
  if (kind === 'ask') return args?.timer > 0 ? 'off' : 'cap';
  if (kind === 'minigame') return 'cap';   // cfg.timer is the seconds of a question, not of a trial: a trial can sit before its first move for ever (seen: a game waiting for a key), so it always has the ceiling
  return 'off';
}

/**
 * The safe default for an 'afk' page: {ok:true, value} or {ok:false} (the page is left alone).
 *  say / result / teamrev: Next. roll: roll the die. pick ("Did you mean"): none of them (a Miss).
 *  choice: `auto` when the caller named one (a fork: a random safe lane; the relic at the Deadly space: use it), else the page's own
 *  `fallback` (the safe button the caller already named for a device that is gone: keep the ring, quiz instead of trial, no relic,
 *  the Sacrifice Gate's question), else the only button.
 */
export function defaultFor(kind, args, auto) {
  switch (kind) {
    case 'say': case 'result': case 'teamrev': return { ok: true, value: undefined };
    case 'roll': return { ok: true, value: undefined };
    case 'pick': return { ok: true, value: false };
    case 'duelIntro': return { ok: true, value: 0 };
    case 'duelStance': {
      const hp = Number(args?.hp), hpMax = Number(args?.hpMax);
      const nerve = Number(args?.nerve), ganMax = Number(args?.ganMax);
      return { ok: true, value: hpMax > 0 && hp / hpMax < 0.4 ? 2 : ganMax > 0 && nerve / ganMax < 0.3 ? 0 : 1 };
    }
    case 'duelRound': return { ok: true, value: 0 };
    case 'choice': {
      const n = Array.isArray(args?.options) ? args.options.length : 0;
      const pick = [auto, args?.fallback].find((v) => Number.isInteger(v) && v >= 0 && v < n);
      if (pick !== undefined) return { ok: true, value: pick };
      return n === 1 ? { ok: true, value: 0 } : { ok: false };
    }
    default: return { ok: false };
  }
}

/** A fork: a lane at random among the ones that are not deadly (`kinds[i]` is lane i's kind), using `r` in [0,1) from the game's own seeded
 *  generator. Every lane deadly: the first. Returns the index. */
export function autoLane(kinds, r) {
  const safe = []; kinds.forEach((k, i) => { if (k !== 'deadly') safe.push(i); });
  if (!safe.length) return 0;
  return safe[Math.min(safe.length - 1, Math.floor((+r || 0) * safe.length))];
}

/** Seconds from a deadline, rounded up, never below 0. */
const secsLeft = (ms) => Math.max(0, Math.ceil(ms / 1000));

export class Autopilot {
  /** `now`: a clock in ms (a fake one in the tests). afkMs / askCapMs / gameCapMs / warnMs can be shortened for tests. */
  constructor({ now = () => Date.now(), afkMs = AFK_MS, askCapMs = ASK_CAP_MS, gameCapMs = GAME_CAP_MS, warnMs = WARN_MS } = {}) {
    Object.assign(this, { now, afkMs, askCapMs, gameCapMs, warnMs });
    this.cur = null; this.lastTick = 0;
  }
  /** Starts watching one wait. `w`: {kind, mode ('afk'|'cap'), owner, ...whatever the caller wants back}. 'off' just clears. */
  begin(w) {
    if (!w || (w.mode !== 'afk' && w.mode !== 'cap')) { this.cur = null; return null; }
    const t = this.now();
    this.cur = { ...w, t0: t, last: t, fired: false };
    this.lastTick = t;
    return this.cur;
  }
  clear() { this.cur = null; }
  /** The player of `owner` did something (typed, pressed, dragged). Only an 'afk' wait of that owner starts over; a 'cap' is a ceiling. */
  touch(owner) {
    const c = this.cur;
    if (!c || c.mode !== 'afk' || c.owner !== owner) return false;
    c.last = this.now(); return true;
  }
  deadline(c = this.cur) {
    if (!c) return Infinity;
    if (c.mode === 'afk') return c.last + this.afkMs;
    return c.t0 + (c.kind === 'minigame' ? this.gameCapMs : this.askCapMs);
  }
  /** What is due now: null, {type:'warn', left (s), cap} for the last warnMs, or {type:'fire', wait} (once). `paused` (the player's device
   *  is away: the seat mechanism has its own rules for that) freezes the clocks. */
  tick(paused = false) {
    const c = this.cur, t = this.now();
    if (!c) { this.lastTick = t; return null; }
    if (paused) { const d = t - this.lastTick; c.t0 += d; c.last += d; this.lastTick = t; return null; }
    this.lastTick = t;
    if (c.fired) return null;
    const rest = this.deadline(c) - t;
    if (rest <= 0) { c.fired = true; return { type: 'fire', wait: c }; }
    if (rest <= this.warnMs) return { type: 'warn', left: secsLeft(rest), cap: c.mode === 'cap' };
    return null;
  }
}

/** What a guest may send for the countdown line: {left: 0..600 | null, cap, mine}. Anything else is dropped. Returns a clean object or null. */
export function cleanApMsg(m) {
  if (!m || typeof m !== 'object') return null;
  if (m.left === null) return { left: null, cap: false, mine: false };
  if (!Number.isInteger(m.left) || m.left < 0 || m.left > 600) return null;
  return { left: m.left, cap: m.cap === true, mine: m.mine === true };
}
