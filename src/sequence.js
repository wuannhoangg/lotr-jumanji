// Shared sequences ("đoạn chung"): the pure part, no DOM, no network, runs under node (tools/test_sequence.mjs).
// A shared sequence is something every machine watches by itself: a film, or a story page (game opening, a new region, a boss,
// the end of the game). The host announces it ({t:'seq', id, kind, ...}); every machine plays it on its own and presses its own
// Next / Skip; each one answers {t:'seqDone', id}; the host goes on when every seat that is still connected is done, or when the
// cap time has passed. A seat that drops is not waited for. A seat that comes back in the middle is not added again (it joins the
// state as it is now, nothing is replayed).

export const SEQ_TEXT_MAX_MS = 60000;      // a story page: the longest the host waits
export const SEQ_FILM_EXTRA_MS = 8000;     // a film: its length plus this (build time, a slow link)
export const SEQ_GUEST_HARD_MS = 150000;   // a guest never holds a sequence longer than this, even if the host's end message is lost
export const SEQ_TITLE_MAX = 200;
export const SEQ_TEXT_MAX = 4000;
export const HOST = 'host';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const onlyKeys = (v, keys) => Object.keys(v).every((k) => keys.includes(k));

/** The cap of a sequence: a film is its own length plus SEQ_FILM_EXTRA_MS, a text page SEQ_TEXT_MAX_MS. */
export const seqCapMs = (kind, filmMs = 0) => (kind === 'film' ? Math.max(0, filmMs) + SEQ_FILM_EXTRA_MS : SEQ_TEXT_MAX_MS);

/** Host side: who is still to answer. One sequence at a time (the host awaits each one). */
export class SeqTracker {
  constructor() { this.seq = 0; this.cur = null; }
  /** Starts a sequence. members: the host ('host') and the peer ids of the connected guests. Returns its id. */
  begin({ kind, members, capMs, now = Date.now() }) {
    this.cur = { id: ++this.seq, kind, pending: new Set(members), capAt: now + Math.max(1000, capMs | 0), done: new Set(), capped: false };
    return this.cur.id;
  }
  get id() { return this.cur ? this.cur.id : 0; }
  get count() { return this.cur ? this.cur.pending.size : 0; }
  has(member) { return !!this.cur && this.cur.pending.has(member); }
  /** `member` says it is done with sequence `id`. Only a member that is still pending counts, once; any other id or sender is dropped.
   *  A film whose host is done later than planned (the host's own device was slow) gives the guests the extra time again from that moment:
   *  a machine slower than the host by less than SEQ_FILM_EXTRA_MS is never cut. */
  done(member, id, now = Date.now()) {
    const c = this.cur;
    if (!c || id !== c.id || !c.pending.has(member)) return { ok: false, changed: false, finished: false };
    c.pending.delete(member); c.done.add(member);
    if (member === HOST && c.kind === 'film') c.capAt = Math.max(c.capAt, now + SEQ_FILM_EXTRA_MS);
    return { ok: true, changed: true, finished: c.pending.size === 0 };
  }
  /** A seat is gone (channel closed, seat released): it is no longer waited for. */
  drop(member) {
    const c = this.cur;
    if (!c || !c.pending.has(member)) return { changed: false, finished: false };
    c.pending.delete(member);
    return { changed: true, finished: c.pending.size === 0 };
  }
  /** Every pending member that is not in `alive` is dropped (a seat table change). Returns {changed, finished}. */
  sync(alive) {
    const c = this.cur; if (!c) return { changed: false, finished: false };
    let changed = false;
    for (const m of [...c.pending]) if (m !== HOST && !alive.includes(m)) { c.pending.delete(m); changed = true; }
    return { changed, finished: c.pending.size === 0 };
  }
  /** True once the cap has passed (the sequence is then over for everyone). */
  expired(now = Date.now()) {
    const c = this.cur; if (!c) return false;
    if (now >= c.capAt) { c.capped = true; return true; }
    return false;
  }
  end() { const c = this.cur; this.cur = null; return c; }
}

/** The host's frame of a guest: {t:'seqDone', id}; nothing else. Returns the id or 0. */
export function validateSeqDone(m) {
  if (!isObj(m) || m.t !== 'seqDone' || !onlyKeys(m, ['t', 'id'])) return 0;
  return Number.isSafeInteger(m.id) && m.id >= 1 ? m.id : 0;
}

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, max);

/**
 * The guest's check of {t:'seq'}. `filmOk(id)` tells whether the id is one of the films this build knows (strict). Returns
 * { id, kind, cap, film?, short?, end?, title?, text? } or null. Nothing else of the message is used.
 */
export function validateSeq(m, filmOk) {
  if (!isObj(m) || m.t !== 'seq') return null;
  if (!Number.isSafeInteger(m.id) || m.id < 1) return null;
  const cap = Number.isFinite(+m.cap) ? Math.max(1000, Math.min(300000, +m.cap)) : SEQ_TEXT_MAX_MS;
  if (m.kind === 'film') {
    if (typeof filmOk !== 'function' || !filmOk(m.film)) return null;
    return { id: m.id, kind: 'film', cap, film: m.film, short: m.short === true, end: m.end === true };
  }
  if (m.kind === 'story') {
    if (typeof m.title !== 'string' || typeof m.text !== 'string') return null;
    return { id: m.id, kind: 'story', cap, title: clean(m.title, SEQ_TITLE_MAX), text: clean(m.text, SEQ_TEXT_MAX), end: m.end === true };
  }
  return null;
}

/** {t:'seqWait', id, n}: how many members are still to answer. */
export function validateSeqWait(m) {
  if (!isObj(m) || m.t !== 'seqWait') return null;
  if (!Number.isSafeInteger(m.id) || m.id < 1 || !Number.isSafeInteger(m.n) || m.n < 0 || m.n > 64) return null;
  return { id: m.id, n: m.n };
}

/** {t:'seqEnd', id}: id 0 means "whatever you show of a sequence, close it" (sent to a guest that came back). */
export function validateSeqEnd(m) {
  if (!isObj(m) || m.t !== 'seqEnd') return null;
  if (!Number.isSafeInteger(m.id) || m.id < 0) return null;
  return { id: m.id };
}
