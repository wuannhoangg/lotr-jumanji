// Turn view ("watching a film"): the pure part, no DOM, no network, runs under node (tools/test_turnview.mjs).
// Online, only the seat that owns a page gets live buttons; every other screen is a viewer. The owner's machine mirrors what
// the player does ({t:'sel', pg, v}) to the host, the host checks it here and passes it on to the viewers. A mirrored message
// is only ever shown (highlight, "is typing" dots); it never reaches the rules (the real answer is the uiRes message).

export const SEL_DELAY_MS = 450;          // a pressed choice stays lit this long before the next page replaces it (online, with viewers)
export const STORY_FALLBACK_MS = 20000;   // a story whose owner is not connected gets the host's button after this long
export const ASK_LEN_MAX = 120;           // same cap as the answer itself (main.js VALID.ask)
export const SCORE_MAX = 1e6;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const onlyKeys = (v, keys) => Object.keys(v).every((k) => keys.includes(k));
const isIdx = (n, len) => Number.isSafeInteger(n) && n >= 0 && n < len;
/** Text shown to viewers: no control characters, at most ASK_LEN_MAX characters. */
export function cleanSelText(t) {
  return String(t ?? '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, ASK_LEN_MAX);
}

/**
 * Checks a mirrored selection `v` for a page of `kind` with the page's `args` (what the host sent). Returns the clean value, or
 * null (drop it). Unknown keys, wrong types and out-of-range values are all dropped.
 *   choice: {i}                 i = option index (the live page already ends there)
 *   pick:   {i}                 0..offer.length-1 = a suggestion ("did you mean", chosen by the player who typed it), offer.length = "none of these"
 *   ask:    {n}                 length typed so far (the text itself is never mirrored while typing)
 *   ask, trusted (host's own):  {done:true, text}   the answer as sent, shown after the player pressed Submit
 *   minigame: {p, s}            short progress label and score, display only
 */
export function validateSel(kind, v, args = {}, { trusted = false } = {}) {
  if (!isObj(v)) return null;
  switch (kind) {
    case 'choice': {
      if (!onlyKeys(v, ['i', 'done']) || !isIdx(v.i, Array.isArray(args.options) ? args.options.length : 0)) return null;
      if ('done' in v && typeof v.done !== 'boolean') return null;
      return { i: v.i };
    }
    case 'pick': {
      if (!onlyKeys(v, ['i']) || !isIdx(v.i, (Array.isArray(args.offer) ? args.offer.length : 0) + 1)) return null;
      return { i: v.i };
    }
    case 'ask': {
      if (trusted && v.done === true) {
        if (!onlyKeys(v, ['done', 'text']) || typeof v.text !== 'string') return null;
        return { done: true, text: cleanSelText(v.text) };
      }
      if (!onlyKeys(v, ['n']) || !Number.isSafeInteger(v.n) || v.n < 0 || v.n > ASK_LEN_MAX) return null;
      return { n: v.n };
    }
    case 'minigame': {
      if (!onlyKeys(v, ['p', 's']) || (!('p' in v) && !('s' in v))) return null;
      const out = {};
      if ('p' in v) { if (typeof v.p !== 'string') return null; out.p = cleanSelText(v.p).slice(0, 40); }
      if ('s' in v) { if (typeof v.s !== 'number' || !Number.isFinite(v.s) || v.s < 0 || v.s > SCORE_MAX) return null; out.s = Math.round(v.s); }
      return out;
    }
    default: return null;
  }
}

/**
 * Host side of the mirror: one frame from a guest. `entries` = the pages the host waits on ({pg, owner, kind, args}).
 * Returns {pg, v, entry} when the frame may be passed on to the viewers, else null. Drops: not a sel frame, spam
 * (limiter.take(from) false), a pg that is not a safe integer, a page that is not waiting, a page owned by another seat, a bad value.
 */
export function selFromGuest(from, m, entries, limiter) {
  if (!isObj(m) || m.t !== 'sel') return null;
  if (limiter && !limiter.take(from)) return null;
  if (!Number.isSafeInteger(m.pg) || m.pg < 0) return null;
  let e = null;
  for (const x of entries) if (x && x.pg === m.pg) { e = x; break; }
  if (!e || e.owner !== from) return null;
  const v = validateSel(e.kind, m.v, e.args || {});
  return v ? { pg: m.pg, v, entry: e } : null;
}

/** Is anybody watching? `owner` = 'local' (this device plays the page) or a guest's peer id; guestIds = connected guests. When a guest plays, the host is a viewer itself. */
export function hasAudience(owner, guestIds) {
  if (owner !== 'local') return true;
  return Array.isArray(guestIds) ? guestIds.length > 0 : false;
}

/** Does this machine get the "Next" button of a story? A machine that is not hosting (hot-seat, guest told "live"), the end page, or the host that plays the seat. */
export function storyLive({ hosting, end, owner }) {
  return !hosting || !!end || owner === 'local';
}

/** The host takes the button of a story when its owner is not connected for STORY_FALLBACK_MS. */
export function storyFallbackDue({ elapsedMs, ownerConnected }) {
  return !ownerConnected && elapsedMs >= STORY_FALLBACK_MS;
}

/** Dots shown for "n characters typed" (viewers never see the text): 0 for nothing, at most 24. */
export function lenDots(n) {
  const k = Number.isFinite(+n) ? Math.floor(+n) : 0;
  return Math.max(0, Math.min(24, k));
}
