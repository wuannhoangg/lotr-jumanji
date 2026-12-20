// Registry and helpers for the 30 Papercraft Minigames (19 action, 11 puzzle/logic/word/duel).
import { UI } from '../i18n.js';
import snake from './snake.js';
import ski from './ski.js';
import archery from './archery.js';
import eagle from './eagle.js';
import siege from './siege.js';
import breakout from './breakout.js';
import rhythm from './rhythm.js';
import whack from './whack.js';
import raft from './raft.js';
import tetris from './tetris.js';
import caro from './caro.js';
import runelock from './runelock.js';
import codebreaker from './codebreaker.js';
import wordscroll from './wordscroll.js';
import wager from './wager.js';
import merge2048 from './merge2048.js';
import mines from './mines.js';
import memory from './memory.js';
import crossword from './crossword.js';
import hangman from './hangman.js';
import runner from './runner.js';
import slice from './slice.js';
import dodge from './dodge.js';
import cannon from './cannon.js';
import fishing from './fishing.js';
import stack from './stack.js';
import jumper from './jumper.js';
import brawl from './brawl.js';
import parry from './parry.js';
import tug from './tug.js';
import quickquiz from './quickquiz.js';
import batswarm from './batswarm.js';
import meteor from './meteor.js';
import skyriver from './skyriver.js';
import speedway from './speedway.js';
import pong from './pong.js';

export const MINIGAMES = [
  // Action & Reflex (9)
  snake,
  ski,
  archery,
  eagle,
  siege,
  breakout,
  rhythm,
  whack,
  raft,
  // v13 Action (10): runner, slice, dodge, cannon, fishing, stack, jumper, brawl, parry, tug
  runner, slice, dodge, cannon, fishing, stack, jumper, brawl, parry, tug,
  // v14 ports of MIT-licensed games (docs/DESIGN-V14.md section 6)
  batswarm, meteor, skyriver, speedway, pong,
  // v14: multiple-choice quiz from the web (Open Trivia DB + Vietnamese facts)
  quickquiz,
  // Puzzle, Logic, Word & Duel (11)
  tetris,
  caro,
  runelock,
  codebreaker,
  wordscroll,
  wager,
  merge2048,
  mines,
  memory,
  crossword,
  hangman,
];

export const MINIGAME_MAP = Object.fromEntries(MINIGAMES.map((g) => [g.id, g]));

export const VALID_TIERS = new Set(['miss', 'schooler', 'rare', 'deep', 'krillion']);

/**
 * Deterministically pick a minigame matching `role` (falling back to all 20),
 * preferring games not in `recentIds`.
 */
export function pickMinigame(rndFn, role, recentIds = []) {
  const byRole = role ? MINIGAMES.filter((g) => Array.isArray(g.roles) && g.roles.includes(role)) : [];
  const base = byRole.length ? byRole : MINIGAMES;
  const recent = new Set(Array.isArray(recentIds) ? recentIds : []);
  const fresh = base.filter((g) => !recent.has(g.id));
  const flat = fresh.length ? fresh : base;
  // v13: action games weigh double, so the plain-play kind comes up about three times in four.
  const pool = flat.flatMap((g) => (g.category === 'action' ? [g, g] : [g]));
  const r = typeof rndFn === 'function' ? Number(rndFn()) : Math.random();
  const clamped = Number.isFinite(r) ? Math.min(0.999999999, Math.max(0, r)) : 0;
  return pool[Math.floor(clamped * pool.length)] || pool[0];
}

/** Hard ceiling for a score a client may report; scores are clamped into [0, SCORE_MAX] and never used for rewards. */
export const SCORE_MAX = 1e6;

/**
 * Validate and sanitize a minigame result object.
 * Used as VALID.minigame in main.js (returns a clean { tier, score, summary } object).
 * Only the keys tier / score / summary are read; any other key is dropped.
 */
export function validateMinigameResult(v) {
  if (v && typeof v === 'object' && VALID_TIERS.has(v.tier)) {
    const sc = Number.isFinite(+v.score) ? +v.score : 0;
    return {
      tier: v.tier,
      score: Math.min(SCORE_MAX, Math.max(0, sc)),
      summary: typeof v.summary === 'string' ? v.summary.slice(0, 200) : '',
    };
  }
  return { tier: 'miss', score: 0, summary: '' };
}

// ---------------------------------------------------------------------------------------------------------------
// Online: what the host believes about a result sent by a GUEST seat.
//
// The minigame runs on the guest's machine, so the host cannot see how it went. guardMinigameResult is a PLAUSIBILITY
// check, not a replay of the game: it only refuses results that are impossible for the time that passed between the
// host sending the page and receiving the answer (a modified client sending {tier:'krillion'} one second after the
// page opened). A client that waits long enough can still claim a high tier. Closing that gap completely needs the
// host to run the game itself (same seed, the guest sends its input log, the host replays it); that is out of scope here.
// The host's own seat is never checked (its code is its own).
// ---------------------------------------------------------------------------------------------------------------
const TIER_ORDER = ['miss', 'schooler', 'rare', 'deep', 'krillion'];

/** Below this many seconds nothing counts, whatever the game (a page cannot be read, started and played in 3 s). */
export const MIN_ABS_SECONDS = 3;

/**
 * Least seconds a human needs for each tier, per game, at normal difficulty (easy x0.8, see DIFF_SCALE).
 * Each tier has its own floor and the floors are NOT meant to rise with the tier: in games scored by tries or moves
 * (codebreaker, wordscroll, wager, hangman, caro, runelock) a better tier means fewer moves, so it can come sooner.
 * Games run by a fixed clock (ski, rhythm, whack, raft, siege, breakout, snake, tetris, merge2048, mines, memory,
 * crossword) get floors near what the clock and the pace of play allow. Values are lower bounds on purpose:
 * a false downgrade of an honest player is worse than letting a patient cheater through.
 */
export const MIN_SECONDS = {
  snake:       { rare: 6,  deep: 10, krillion: 14 },   // 45 s clock, 8 apples on a 22x20 grid at ~130 ms a step
  ski:         { rare: 9,  deep: 14, krillion: 24 },   // 28 s run; the tier follows the distance survived
  archery:     { rare: 7,  deep: 10, krillion: 13 },   // 7 arrows, about 1.5 s each to aim and land
  eagle:       { rare: 8,  deep: 12, krillion: 16 },   // 8-12 gates at ~140 px/s
  siege:       { rare: 10, deep: 18, krillion: 25 },   // 45 s clock
  breakout:    { rare: 10, deep: 18, krillion: 26 },   // 50 s clock, 40 bricks
  rhythm:      { rare: 20, deep: 25, krillion: 27 },   // 30 s song; accuracy only counts once the notes have gone by
  whack:       { rare: 22, deep: 26, krillion: 27 },   // 28 s clock, the game ends on the clock
  raft:        { rare: 10, deep: 20, krillion: 28 },   // 30 s river; a high tier means surviving most of it
  tetris:      { rare: 15, deep: 30, krillion: 45 },   // 60 s clock, tier by lines
  caro:        { rare: 4,  deep: 5,  krillion: 6 },    // win in a few moves against the AI (its reply takes a moment)
  runelock:    { rare: 5,  deep: 5,  krillion: 4 },    // 50 s clock, fewer moves is better
  codebreaker: { rare: 8,  deep: 6,  krillion: 4 },    // 3 to 5 guesses of 4 runes each
  wordscroll:  { rare: 8,  deep: 6,  krillion: 4 },    // 2 to 5 guesses of 5 letters
  wager:       { rare: 6,  deep: 5,  krillion: 4 },    // best of 5, each round has a 750 ms reveal
  merge2048:   { rare: 10, deep: 20, krillion: 30 },   // 55 s clock, 256 / 512 / 1024 tiles need hundreds of moves
  mines:       { rare: 5,  deep: 9,  krillion: 14 },   // 55 s clock, 7x7 board
  memory:      { rare: 8,  deep: 11, krillion: 14 },   // 50 s clock, 8 pairs
  crossword:   { rare: 10, deep: 14, krillion: 18 },   // 75 s clock, about 15 letters to type
  hangman:     { rare: 5,  deep: 4,  krillion: 3.5 },  // a word of 5 to 8 letters
  runner:      { rare: 10, deep: 16, krillion: 24 },   // 35 s run, tier by distance and coins
  slice:       { rare: 10, deep: 16, krillion: 24 },   // 32 s clock
  dodge:       { rare: 12, deep: 20, krillion: 28 },   // 35 s survival with stars to collect
  cannon:      { rare: 8,  deep: 12, krillion: 16 },   // 6 shots, aim and power by drag
  fishing:     { rare: 12, deep: 20, krillion: 28 },   // 40 s clock, a few fish
  stack:       { rare: 8,  deep: 13, krillion: 18 },   // 30 s clock, one drop per swing
  jumper:      { rare: 12, deep: 20, krillion: 28 },   // 35 s climb
  brawl:       { rare: 12, deep: 20, krillion: 28 },   // 32 s of waves
  parry:       { rare: 10, deep: 14, krillion: 18 },   // 8 exchanges of about 3 s
  batswarm:    { rare: 10, deep: 16, krillion: 24 },   // 35 s of waves
  meteor:      { rare: 10, deep: 16, krillion: 24 },   // 35 s of asteroids
  skyriver:    { rare: 10, deep: 16, krillion: 24 },   // 35 s flight
  speedway:    { rare: 10, deep: 16, krillion: 24 },   // 35 s race
  pong:        { rare: 8,  deep: 14, krillion: 22 },   // first to a few points against the AI
  quickquiz:   { rare: 9,  deep: 12, krillion: 15 },   // 7 questions, a couple of seconds to read and tap each
  tug:         { rare: 8,  deep: 14, krillion: 22 },   // 34 s clock, rounds against the monster
};
const DEFAULT_MIN_SECONDS = { rare: 6, deep: 10, krillion: 15 };   // a game id the table does not know
const DIFF_SCALE = { easy: 0.8, normal: 1, hard: 1 };

/** Highest score a downgraded result may keep, by tier index (miss .. krillion). */
const SCORE_CAP = [60, 120, 240, 330, 450];

/** Short result line the host writes itself (a guest's own summary is never shown or kept). Same words as the rank notes of the whole game (i18n tierNote). */
const TIER_LINE = { vi: UI.vi.tierNote, en: UI.en.tierNote };
export function hostSummary(gameId, tier, lang = 'vi') {
  const l = lang === 'en' ? 'en' : 'vi';
  const line = (TIER_LINE[l][tier] || TIER_LINE[l].miss);
  return line;
}

/**
 * Host side, guest seat only. `raw` is whatever the guest sent; `ctx` = { gameId, elapsedMs, lang, difficulty }
 * with elapsedMs measured on the HOST between sending the page and receiving the answer (the guest cannot lie about it,
 * and network delay only makes it longer, so an honest player is never cut short).
 * Returns { tier, score, summary, downgraded } where summary is built here from tier + game id, and score is a finite number
 * in [0, SCORE_MAX] (capped further when the tier had to be lowered).
 */
export function guardMinigameResult(raw, ctx = {}) {
  const v = validateMinigameResult(raw);
  const secs = Number.isFinite(+ctx.elapsedMs) ? Math.max(0, +ctx.elapsedMs) / 1000 : 0;
  const k = DIFF_SCALE[ctx.difficulty] ?? 1;
  const need = MIN_SECONDS[ctx.gameId] || DEFAULT_MIN_SECONDS;
  let tier = v.tier;
  if (tier !== 'miss' && secs < MIN_ABS_SECONDS) tier = 'miss';
  else while (tier === 'rare' || tier === 'deep' || tier === 'krillion') {
    if (secs >= need[tier] * k) break;
    tier = TIER_ORDER[TIER_ORDER.indexOf(tier) - 1];
  }
  const downgraded = tier !== v.tier;
  let score = v.score;
  if (downgraded) score = Math.min(score, SCORE_CAP[TIER_ORDER.indexOf(tier)]);
  return { tier, score, summary: hostSummary(ctx.gameId, tier, ctx.lang), downgraded };
}

/** A {t:'uiRes', id, value} frame from a guest: exact keys, positive integer id, small. */
export function uiResShapeOk(m) {
  if (!m || typeof m !== 'object' || m.t !== 'uiRes') return false;
  for (const k of Object.keys(m)) if (k !== 't' && k !== 'id' && k !== 'value') return false;
  if (!Number.isSafeInteger(m.id) || m.id <= 0) return false;
  try { return JSON.stringify(m.value ?? null).length <= 2000; } catch { return false; }
}
