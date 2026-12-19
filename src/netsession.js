// Seat table of one online room, host side. PURE: no DOM, no PeerJS, runs in node (tools/test_lobby.mjs).
// The host owns it; guests never see tokens or peer ids (toPublic() strips both).
//
//   guest slots 1..3 (the host device is seat 0 and may hold 1..4 local players, so guests + host players <= 4)
//   seat state : 'joined' | 'ready' | 'disconnected' (seat held HOLD_MS) | 'expired' (hold over: AI plays it)
//   token      : 128-bit secret, sent privately to the guest who owns the seat ({t:'welcome'}); it is the only thing
//                that wins the seat back after a drop (a peer id alone proves nothing).
//
// Guest -> host message kinds owned here (validateClientMsg): hello, ready, ping, resume, bye, profile. Everything else
// (uiRes, doRoll, chat, voice) stays with main.js.
import { cleanName, rateLimiter, isValidRoomCode } from './net.js';
import { normGame, sameGame } from './gamesettings.js';
import { RACE_KEYS } from './races.js';

export const HOLD_MS = 40000;     // a dropped guest keeps the seat this long
export const STALE_MS = 15000;    // host: no frame and no ping this long = the guest is gone (silent drop)
export const RESTORE_HOLD_MS = 180000;      // after a host reload every guest seat is held this long (the room's 3 minutes)
export const RESTORE_MAX_AGE_MS = 600000;   // a snapshot older than this is refused
export const RESTORE_GRACE_MS = 10000;      // a seat is held at least this long after a restore (a guest may already be mid-resume)
export const SNAPSHOT_KEY = 'paperring.hostRoom';   // v9.1: one key per room (SNAPSHOT_KEY + '.' + code) plus an index; the bare key is the old single slot, read once and moved
export const SNAPSHOT_INDEX_KEY = SNAPSHOT_KEY + '.index';
export const SNAPSHOT_MAX_ROOMS = 6;
export const MAX_PLAYERS = 4;     // host players + guests
export const GUEST_SLOTS = 3;
export const SESSION_TYPES = ['hello', 'ready', 'ping', 'resume', 'bye', 'profile'];
const RACE_SET = new Set(RACE_KEYS);   // whitelist: a Set never answers to '__proto__' or 'constructor'
/** A race key from outside: a known key or null (anything else, objects and prototype names included, is null). */
export const raceOrNull = (r) => (typeof r === 'string' && RACE_SET.has(r) ? r : null);
const TOKEN_RE = /^[A-Za-z0-9_-]{1,64}$/;
const NAME_RAW_MAX = 64;          // longer raw names are refused, shorter ones go through cleanName (16 characters)

export function isSessionMsg(m) { return !!m && typeof m === 'object' && SESSION_TYPES.includes(m.t); }

/** 128 random bits as 32 hex characters. Needs crypto.getRandomValues (every browser and node 20+). */
export function newToken(random = defaultRandom) {
  const b = random(16); let s = '';
  for (const x of b) s += (x & 255).toString(16).padStart(2, '0');
  return s;
}
function defaultRandom(n) {
  const c = globalThis.crypto;
  if (!c?.getRandomValues) throw new Error('secure random unavailable');
  return c.getRandomValues(new Uint8Array(n));
}

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const bad = (reason) => ({ ok: false, reason });
const ok = (msg) => ({ ok: true, msg });

/**
 * Checks one guest message of the session kinds. Keeps only the known keys, checks type and length.
 * Returns {ok:true, msg:clean} or {ok:false, reason:'shape'|'kind'|'type'|'long'|'range'}.
 * Kinds it does not own come back as {ok:false, reason:'kind'} (main.js handles those itself).
 */
export function validateClientMsg(msg) {
  if (!isObj(msg) || typeof msg.t !== 'string') return bad('shape');
  const has = (k) => Object.prototype.hasOwnProperty.call(msg, k);
  switch (msg.t) {
    case 'hello': {
      const out = { t: 'hello' };
      if (has('name')) { if (typeof msg.name !== 'string') return bad('type'); if (msg.name.length > NAME_RAW_MAX) return bad('long'); out.name = cleanName(msg.name, 'Guest'); }
      if (has('token')) { if (typeof msg.token !== 'string') return bad('type'); if (msg.token.length > 64) return bad('long'); if (!TOKEN_RE.test(msg.token)) return bad('type'); out.token = msg.token; }
      return ok(out);
    }
    case 'ready': {
      if (typeof msg.v !== 'boolean') return bad('type');
      return ok({ t: 'ready', v: msg.v });
    }
    case 'ping': {
      if (!Number.isInteger(msg.n) || msg.n < 0 || msg.n > 0x7fffffff) return bad('type');
      const out = { t: 'ping', n: msg.n };
      if (has('rtt')) { if (!Number.isInteger(msg.rtt)) return bad('type'); out.rtt = Math.max(0, Math.min(60000, msg.rtt)); }
      return ok(out);
    }
    case 'resume': {
      if (typeof msg.token !== 'string') return bad('type');
      if (msg.token.length > 64) return bad('long');
      if (!TOKEN_RE.test(msg.token)) return bad('type');
      const out = { t: 'resume', token: msg.token };
      if (has('name')) { if (typeof msg.name !== 'string') return bad('type'); if (msg.name.length > NAME_RAW_MAX) return bad('long'); out.name = cleanName(msg.name, 'Guest'); }
      return ok(out);
    }
    case 'bye': return ok({ t: 'bye' });
    case 'profile': {
      // The guest's own character: name and/or race (race null = "no preference, choose for me"). At least one of them.
      const out = { t: 'profile' };
      if (has('name')) { if (typeof msg.name !== 'string') return bad('type'); if (msg.name.length > NAME_RAW_MAX) return bad('long'); out.name = cleanName(msg.name, 'Guest'); }
      if (has('race')) {
        if (msg.race !== null && typeof msg.race !== 'string') return bad('type');
        if (msg.race !== null && !RACE_SET.has(msg.race)) return bad('range');
        out.race = msg.race;
      }
      if (!has('name') && !has('race')) return bad('shape');
      return ok(out);
    }
    default: return bad('kind');
  }
}

export class LobbySession {
  /**
   * opts: code, now() -> ms, hold (ms), stale (ms), hostNames[] (local players on the host device), minGuests (to start),
   * lateResume (after the hold, mid-game, the token still wins the seat back), random(n) -> bytes (tests).
   */
  constructor(opts = {}) {
    this.code = opts.code || '';
    this.now = opts.now || Date.now;
    this.hold = opts.hold ?? HOLD_MS;
    this.stale = opts.stale ?? STALE_MS;
    this.minGuests = opts.minGuests ?? 1;
    this.lateResume = opts.lateResume ?? true;
    this.random = opts.random || defaultRandom;
    this.hostNames = [];
    this.slots = new Array(GUEST_SLOTS).fill(null);   // seat id = index + 1
    this.started = false;
    this.rev = 0;                                     // +1 on every change a viewer can see
    this.game = null;                                 // host's game settings (gamesettings.js normGame), shown read-only to guests
    this.limit = rateLimiter(10, 5);                  // per peer: burst 10, then 5 a second (the room already caps frames)
    this.profLimit = rateLimiter(4, 0.5);             // per peer: profile changes (name, race) are rare, a person presses them slowly
    this.hostRaces = [];                              // races of the host device's local players (parallel to hostNames; null = none yet)
    this.badResume = new Map();                       // peer id -> failed resumes
    this.setHostNames(opts.hostNames || ['Host']);
  }

  _bump() { this.rev++; }
  _seats() { return this.slots.filter(Boolean); }
  _stateOf(s) { return s.expired ? 'expired' : !s.connected ? 'disconnected' : s.ready ? 'ready' : 'joined'; }
  /** Guest slots still usable: 4 minus the host's own players. */
  capacity() { return Math.max(0, MAX_PLAYERS - this.hostNames.length); }
  /** Number of guests who hold a seat (connected, held, or AI-played after expiry). */
  guestCount() { return this._seats().length; }
  canJoin() { return !this.started && this.guestCount() < this.capacity() && this.slots.some((s) => !s); }

  /** Local players on the host device (1..4). Refused (false) when guests would no longer fit. */
  setHostNames(names) {
    const list = (Array.isArray(names) ? names : []).slice(0, MAX_PLAYERS).map((n, i) => cleanName(n, 'Host' + (i ? ' ' + (i + 1) : '')));
    if (!list.length || list.length + this.guestCount() > MAX_PLAYERS) return false;
    this.hostNames = list; this.hostRaces = list.map((_, i) => this.hostRaces[i] ?? null); this._bump(); return true;
  }

  /** Races of the local players on the host device, parallel to hostNames. A guest who holds one of them loses it (the host's choice wins). Returns the seats that lost their race. */
  setHostRaces(races) {
    this.hostRaces = this.hostNames.map((_, i) => raceOrNull((Array.isArray(races) ? races : [])[i]));
    const lost = [];
    for (const s of this._seats()) if (s.race && this.hostRaces.includes(s.race)) { s.race = null; lost.push(s.seat); }
    this._bump(); return lost;
  }

  /** Races nobody else holds: taken by the host's players or by another guest's seat. */
  racesTaken(exceptSeat = null) {
    const t = new Set(this.hostRaces.filter(Boolean));
    for (const s of this._seats()) if (s !== this.bySeat(exceptSeat) && s.race) t.add(s.race);
    return t;
  }

  /**
   * A guest sets their own name and/or race (lobby only). p = {name?, race?} (race null = no preference). Returns
   * {ok:true, changed} or {ok:false, reason:'locked'|'noseat'|'taken'|'shape'}. Nothing is applied when the race is taken.
   */
  setProfile(seat, p) {
    const s = this.bySeat(seat);
    if (!s || s.expired) return { ok: false, reason: 'noseat' };
    if (this.started) return { ok: false, reason: 'locked' };
    if (!isObj(p)) return { ok: false, reason: 'shape' };
    let race = s.race;
    if (Object.prototype.hasOwnProperty.call(p, 'race')) {
      race = raceOrNull(p.race);
      if (p.race !== null && race === null) return { ok: false, reason: 'shape' };
      if (race && this.racesTaken(seat).has(race)) return { ok: false, reason: 'taken' };
    }
    const name = Object.prototype.hasOwnProperty.call(p, 'name') && typeof p.name === 'string' ? this._uniqueName(p.name, s) : s.name;
    const changed = race !== s.race || name !== s.name;
    s.race = race; s.name = name;
    if (changed) this._bump();
    return { ok: true, changed };
  }

  /** The host's game settings (difficulty, time, starting Shadow, seconds per question). Only before the game starts; guests never call this. true = changed. */
  setGame(raw) {
    const g = normGame(raw);
    if (!g || this.started || sameGame(g, this.game)) return false;
    this.game = g; this._bump(); return true;
  }

  /** Guest seats for the host's own use (start of a game): [{seat, name, peerId, connected, expired}]. Contains peer ids: never send it. */
  guests() { return this._seats().map((s) => ({ seat: s.seat, name: s.name, race: s.race || null, peerId: s.peerId, connected: !!s.connected, expired: !!s.expired })); }
  seatOf(peerId) { return this._seats().find((s) => s.peerId === peerId) || null; }
  bySeat(seat) { return this.slots[seat - 1] || null; }
  byToken(token) { return typeof token === 'string' ? this._seats().find((s) => s.token && s.token === token) || null : null; }
  nameOf(peerId) { return this.seatOf(peerId)?.name ?? null; }
  peerOf(seat) { const s = this.bySeat(seat); return s && s.connected ? s.peerId : null; }

  _uniqueName(raw, except) {
    const base = cleanName(raw, 'Guest'), taken = new Set([...this.hostNames, ...this._seats().filter((s) => s !== except).map((s) => s.name)].map((n) => n.toLowerCase()));
    let name = base, k = 2;
    while (taken.has(name.toLowerCase())) { const sfx = ' ' + k++; name = [...base].slice(0, 16 - sfx.length).join('') + sfx; }
    return name;
  }

  /**
   * A guest says hello. A valid token wins its old seat back (same as resume); an unknown token is ignored and a new
   * seat is given. Returns {seat, token, resumed, name, oldPeerId?} or {error:'full'|'started'|'peer'}.
   */
  join(peerId, name, token, now = this.now()) {
    if (typeof peerId !== 'string' || !peerId) return { error: 'peer' };
    const mine = this.seatOf(peerId);
    if (mine) { if (name) mine.name = this._uniqueName(name, mine); mine.lastSeen = now; this._bump(); return { seat: mine.seat, token: mine.token, resumed: false, name: mine.name }; }
    if (token) { const r = this.resume(token, peerId, now); if (!r.error) return r; }
    if (this.started) return { error: 'started' };
    if (!this.canJoin()) return { error: 'full' };
    const idx = this.slots.findIndex((s) => !s);
    const s = { seat: idx + 1, name: this._uniqueName(name, null), peerId, token: newToken(this.random), race: null, ready: false, connected: true, expired: false, lastSeen: now, rtt: null, heldUntil: 0 };
    this.slots[idx] = s; this._bump();
    return { seat: s.seat, token: s.token, resumed: false, name: s.name };
  }

  /**
   * The token owner comes back on a new connection. Returns {seat, token, resumed:true, name, oldPeerId, late?} or
   * {error:'badtoken'|'expired'}. A seat still marked connected on another peer id (zombie channel) is taken over:
   * the old peer id no longer maps to the seat.
   */
  resume(token, newPeerId, now = this.now()) {
    if (typeof newPeerId !== 'string' || !newPeerId) return { error: 'peer' };
    const s = this.byToken(token);
    if (!s) return { error: 'badtoken' };
    if (s.expired && !(this.started && this.lateResume)) return { error: 'expired' };
    const oldPeerId = s.peerId, late = s.expired;
    s.peerId = newPeerId; s.connected = true; s.expired = false; s.heldUntil = 0; s.lastSeen = now; s.rtt = null;
    this._bump();
    return { seat: s.seat, token: s.token, resumed: true, name: s.name, oldPeerId, late };
  }

  setReady(seat, v) {
    const s = this.bySeat(seat);
    if (!s || this.started || !s.connected || s.expired) return false;
    s.ready = !!v; this._bump(); return true;
  }

  /** The channel closed or went silent. The seat is held until now + hold. Returns the seat record (public copy) or null. */
  markDisconnected(peerId, now = this.now()) {
    const s = this.seatOf(peerId);
    if (!s || !s.connected) return null;
    s.connected = false; s.heldUntil = now + this.hold; s.rtt = null; this._bump();
    return this._copy(s);
  }

  /** Any frame from a seated peer. A seat marked disconnected by silence comes back to life. Returns the seat or null. */
  touch(peerId, now = this.now(), rtt) {
    const s = this.seatOf(peerId);
    if (!s || s.expired) return null;
    s.lastSeen = now;
    if (Number.isInteger(rtt)) s.rtt = rtt;
    if (!s.connected) { s.connected = true; s.heldUntil = 0; this._bump(); }
    return s;
  }

  /** Marks connected seats silent for more than `stale` ms as disconnected. Returns those seats. */
  sweepStale(now = this.now()) {
    const out = [];
    for (const s of this._seats()) if (s.connected && !s.expired && now - s.lastSeen > this.stale) out.push(this.markDisconnected(s.peerId, now));
    return out.filter(Boolean);
  }

  /**
   * Time passes. Stale seats become disconnected; held seats whose time is up expire. Returns the expired seats
   * [{seat, name, released}]: `released` true = freed (lobby), false = kept for the AI (game running).
   * Changes since the last call are also visible through `rev`.
   */
  tick(now = this.now()) {
    this.sweepStale(now);
    const out = [];
    for (const s of this._seats()) {
      if (s.connected || s.expired || now < s.heldUntil) continue;
      const rec = { seat: s.seat, name: s.name, released: !this.started };
      if (this.started) { s.expired = true; s.ready = false; s.peerId = null; if (!this.lateResume) s.token = null; }
      else this.slots[s.seat - 1] = null;
      out.push(rec); this._bump();
    }
    return out;
  }

  /** The guest leaves for good (bye). Lobby: seat freed. Game: seat expires at once, token dead. Returns the record or null. */
  leave(peerId) {
    const s = this.seatOf(peerId);
    if (!s) return null;
    return this._drop(s);
  }
  /** The host removes a guest. Same effect as leave, by seat. Returns {seat, name, peerId} or null. */
  kick(seat) {
    const s = this.bySeat(seat);
    if (!s) return null;
    const rec = { seat: s.seat, name: s.name, peerId: s.peerId };
    this._drop(s);
    return rec;
  }
  _drop(s) {
    const rec = { seat: s.seat, name: s.name, released: !this.started };
    if (this.started) { s.expired = true; s.connected = false; s.ready = false; s.token = null; s.peerId = null; s.heldUntil = 0; }
    else this.slots[s.seat - 1] = null;
    this._bump(); return rec;
  }

  /** The host presses Start: no new guests, readiness no longer matters. */
  lock() { this.started = true; for (const s of this._seats()) s.ready = false; this._bump(); }

  /** null when the game can start, else the first reason: 'noguests' | 'notready' | 'offline'. */
  whyNot() {
    const g = this._seats().filter((s) => !s.expired);
    if (g.length < this.minGuests) return 'noguests';
    if (g.some((s) => !s.connected)) return 'offline';
    if (g.some((s) => !s.ready)) return 'notready';
    return null;
  }
  canStart() { return !this.started && this.whyNot() === null; }

  /** The view every machine gets: names, states, ping, seconds of hold left. No token, no peer id. */
  toPublic(now = this.now()) {
    const seats = [];
    this.hostNames.forEach((name, i) => seats.push({ seat: 0, kind: 'host', name, race: this.hostRaces[i] || null, state: 'ready', ready: true, connected: true, rtt: null, hold: 0, local: i }));
    for (const s of this._seats()) seats.push({ seat: s.seat, kind: 'guest', name: s.name, race: s.race || null, state: this._stateOf(s), ready: !!s.ready, connected: !!s.connected, rtt: s.connected ? s.rtt : null, hold: s.connected || s.expired ? 0 : Math.max(0, Math.ceil((s.heldUntil - now) / 1000)) });
    while (seats.length < MAX_PLAYERS) seats.push({ seat: null, kind: 'empty', name: '', race: null, state: 'empty', ready: false, connected: false, rtt: null, hold: 0 });
    return { v: 1, rev: this.rev, code: this.code, locked: this.started, canStart: this.canStart(), why: this.started ? null : this.whyNot(), game: this.game ? { ...this.game } : null, seats: seats.slice(0, MAX_PLAYERS) };
  }

  /**
   * Plain JSON of the room so a reloaded host page can open the same room again: code, host players, guest seats
   * (name, token, ready, expired) and the clock of the save. No peer ids; nobody counts as connected.
   * Contains the secret tokens: keep it in this tab's own storage only, never send it anywhere.
   */
  serialize(now = this.now()) {
    return {
      v: 2, code: this.code, savedAt: now, hold: this.hold, started: !!this.started, hostNames: [...this.hostNames], hostRaces: [...this.hostRaces],
      seats: this._seats().map((s) => ({ seat: s.seat, kind: 'guest', name: s.name, race: s.race || null, token: s.token || null, ready: !!s.ready, connected: false, expired: !!s.expired })),
    };
  }

  /**
   * Opens a session from serialize() output. Every guest seat is held until savedAt + RESTORE_HOLD_MS (the same clock the
   * "old room kept" screen counts down, peekSnapshot), but at least RESTORE_GRACE_MS from now (state 'disconnected');
   * seats that had already expired mid-game stay expired. Returns the session, or null when the snapshot is malformed
   * or older than RESTORE_MAX_AGE_MS. opts are the LobbySession options (now, random, ...).
   */
  static restore(snapshot, now = Date.now(), opts = {}) {
    const snap = validateSnapshot(snapshot, now);
    if (!snap) return null;
    const s = new LobbySession({ ...opts, code: snap.code, hostNames: snap.hostNames, hold: snap.hold });
    s.started = snap.started; s.hostRaces = snap.hostRaces;
    const heldUntil = Math.max(now + RESTORE_GRACE_MS, Math.min(snap.savedAt, now) + RESTORE_HOLD_MS);
    for (const e of snap.seats) {
      s.slots[e.seat - 1] = { seat: e.seat, name: e.name, race: e.race, peerId: null, token: e.token, ready: e.ready && !snap.started, connected: false, expired: e.expired, lastSeen: now, rtt: null, heldUntil: e.expired ? 0 : heldUntil };
    }
    s._bump();
    return s;
  }

  _copy(s) { return { seat: s.seat, name: s.name, state: this._stateOf(s), heldUntil: s.heldUntil }; }

  /**
   * One guest frame of a session kind, validated and applied. Returns
   *   { ok, reason?, send:[{to, msg}], changed, event, seat?, rebind?:{seat,from,to}, close?:[peerId] }
   * `send` lists frames the host must put on the wire (the welcome with the token goes to that guest alone). `changed`
   * means the public view changed (broadcast {t:'lobby', s: toPublic()}). `rebind`: the seat moved to a new peer id
   * (main.js must move cfg.players[k].owner and net.guests). `close`: old channels to close.
   */
  handle(peerId, raw, now = this.now()) {
    const res = { ok: false, send: [], changed: false, event: null };
    if (typeof peerId !== 'string' || !peerId) { res.reason = 'peer'; return res; }
    if ((this.badResume.get(peerId) || 0) >= 5) { res.reason = 'banned'; return res; }
    if (!this.limit.take(peerId, now)) { res.reason = 'rate'; return res; }
    const v = validateClientMsg(raw);
    if (!v.ok) { res.reason = v.reason; return res; }
    const m = v.msg;
    const seated = this.seatOf(peerId);
    if (m.t === 'hello') {
      const r = this.join(peerId, m.name, m.token, now);
      if (r.error) { res.reason = r.error; res.send.push({ to: peerId, msg: r.error === 'full' ? { t: 'full' } : { t: 'full', why: r.error } }); return res; }
      res.ok = true; res.changed = true; res.event = r.resumed ? 'resumed' : 'joined'; res.seat = r.seat;
      res.send.push({ to: peerId, msg: this._welcome(r) });
      if (r.resumed && r.oldPeerId !== peerId) this._rebind(res, r, peerId);
      return res;
    }
    if (m.t === 'resume') {
      const r = this.resume(m.token, peerId, now);
      if (r.error) {
        this.badResume.set(peerId, (this.badResume.get(peerId) || 0) + 1);
        res.reason = r.error; res.send.push({ to: peerId, msg: { t: 'resumeNo', why: r.error } }); return res;
      }
      this.badResume.delete(peerId);
      if (m.name) { const s = this.bySeat(r.seat); if (s) s.name = this._uniqueName(m.name, s); }
      res.ok = true; res.changed = true; res.event = 'resumed'; res.seat = r.seat;
      res.send.push({ to: peerId, msg: this._welcome(r) });
      if (r.oldPeerId !== peerId) this._rebind(res, r, peerId);
      return res;
    }
    if (!seated || seated.expired) { res.reason = 'noseat'; return res; }
    switch (m.t) {
      case 'ping': {
        const was = seated.connected;
        this.touch(peerId, now, m.rtt);
        res.ok = true; res.event = 'ping'; res.seat = seated.seat; res.changed = !was; return res;
      }
      case 'ready': {
        this.touch(peerId, now);
        res.ok = this.setReady(seated.seat, m.v); res.event = 'ready'; res.seat = seated.seat; res.changed = res.ok;
        if (!res.ok) res.reason = 'locked';
        return res;
      }
      case 'profile': {
        this.touch(peerId, now);
        res.event = 'profile'; res.seat = seated.seat;
        if (!this.profLimit.take(peerId, now)) { res.reason = 'rate'; return res; }
        const r = this.setProfile(seated.seat, m);
        res.ok = r.ok; res.changed = !!r.changed;
        if (!r.ok) { res.reason = r.reason; res.send.push({ to: peerId, msg: { t: 'profileNo', why: r.reason } }); }
        return res;
      }
      case 'bye': {
        const rec = this.leave(peerId);
        res.ok = !!rec; res.changed = !!rec; res.event = 'left'; res.seat = rec?.seat; res.released = rec?.released; return res;
      }
    }
    res.reason = 'kind'; return res;
  }

  /**
   * A seat is now served by `peerId`. `from` is the connection it had (null after a host reload: the restored table has no peer
   * ids, yet the saved game still names the seat as owner 'seat:N', so the host must rebind it all the same).
   */
  _rebind(res, r, peerId) {
    res.rebind = { seat: r.seat, from: r.oldPeerId || null, to: peerId };
    if (r.oldPeerId) { res.close = [r.oldPeerId]; res.send.push({ to: r.oldPeerId, msg: { t: 'kicked', why: 'replaced' } }); }
  }

  _welcome(r) { return { t: 'welcome', seat: r.seat, token: r.token, resumed: !!r.resumed, hold: Math.round(this.hold / 1000), name: r.name }; }
}

// ------------------------------------------------------------------ snapshot checks and storage -------------------------
const isStr = (x, max) => typeof x === 'string' && x.length <= max;
/** Returns a clean copy of a snapshot or null (wrong format, wrong types or lengths, too old, from the future by over a minute). */
export function validateSnapshot(snap, now = Date.now()) {
  try {
    if (!isObj(snap) || (snap.v !== 1 && snap.v !== 2) || !isStr(snap.code, 5) || !isValidRoomCode(snap.code)) return null;
    if (!Number.isFinite(snap.savedAt) || now - snap.savedAt > RESTORE_MAX_AGE_MS || snap.savedAt - now > 60000) return null;
    if (!Number.isFinite(snap.hold) || snap.hold < 1000 || snap.hold > 600000) return null;
    if (typeof snap.started !== 'boolean') return null;
    if (!Array.isArray(snap.hostNames) || snap.hostNames.length < 1 || snap.hostNames.length > MAX_PLAYERS) return null;
    if (!snap.hostNames.every((n) => isStr(n, 64) && cleanName(n, '') !== '')) return null;
    if (!Array.isArray(snap.seats) || snap.seats.length > GUEST_SLOTS || snap.hostNames.length + snap.seats.length > MAX_PLAYERS) return null;
    const used = new Set(), seats = [];
    for (const e of snap.seats) {
      if (!isObj(e) || !Number.isInteger(e.seat) || e.seat < 1 || e.seat > GUEST_SLOTS || used.has(e.seat)) return null;
      if (!isStr(e.name, 64) || cleanName(e.name, '') === '') return null;
      if (e.token !== null && !(isStr(e.token, 64) && TOKEN_RE.test(e.token))) return null;
      if (typeof e.ready !== 'boolean' || typeof e.expired !== 'boolean') return null;
      if (!e.expired && !e.token) return null;   // a live seat without a secret could never be claimed back
      used.add(e.seat); seats.push({ seat: e.seat, name: cleanName(e.name, 'Guest'), race: raceOrNull(e.race), token: e.token, ready: e.ready, expired: e.expired });
    }
    // v1 snapshots (before the guests chose their races) have no races: every seat reads null. A race held twice is kept by the first holder only.
    const hostRaces = snap.hostNames.map((_, i) => raceOrNull(Array.isArray(snap.hostRaces) ? snap.hostRaces[i] : null));
    const held = new Set(hostRaces.filter(Boolean));
    for (const e of seats) { if (e.race && held.has(e.race)) e.race = null; else if (e.race) held.add(e.race); }
    return { v: 2, code: snap.code, savedAt: snap.savedAt, hold: snap.hold, started: snap.started, hostNames: snap.hostNames.map((n) => cleanName(n, 'Host')), hostRaces, seats };
  } catch { return null; }
}
const keyOf = (code) => SNAPSHOT_KEY + '.' + code;
function readIndex(storage) {
  try { const a = JSON.parse(storage.getItem(SNAPSHOT_INDEX_KEY) || '[]'); return Array.isArray(a) ? a.filter((c) => isStr(c, 5) && isValidRoomCode(c)).slice(0, SNAPSHOT_MAX_ROOMS) : []; } catch { return []; }
}
function writeIndex(storage, codes) { try { storage.setItem(SNAPSHOT_INDEX_KEY, JSON.stringify(codes)); } catch {} }
function readOne(storage, key) {
  try { const raw = storage.getItem(key); if (!raw || raw.length > 8000) return null; const o = JSON.parse(raw); return isObj(o) ? o : null; } catch { return null; }
}
/** The old single slot (bare key) is read once: moved under its room code, then removed. */
function migrateLegacy(storage) {
  try {
    if (storage.getItem(SNAPSHOT_KEY) == null) return;
    const o = readOne(storage, SNAPSHOT_KEY);
    storage.removeItem(SNAPSHOT_KEY);
    if (o && isStr(o.code, 5) && isValidRoomCode(o.code) && readOne(storage, keyOf(o.code)) == null) {
      storage.setItem(keyOf(o.code), JSON.stringify(o));
      writeIndex(storage, [o.code, ...readIndex(storage).filter((c) => c !== o.code)].slice(0, SNAPSHOT_MAX_ROOMS));
    }
  } catch {}
}
/**
 * Writes the snapshot under its own room code, so two host tabs of one browser never overwrite each other. The index
 * keeps the newest SNAPSHOT_MAX_ROOMS codes. `storage` is localStorage (any object with setItem/getItem/removeItem; passed
 * in for tests, null when the browser blocks storage). Returns true when written.
 */
export function saveSnapshot(storage, snap) {
  try {
    if (!storage || !isObj(snap) || !isStr(snap.code, 5) || !isValidRoomCode(snap.code)) return false;
    migrateLegacy(storage);
    storage.setItem(keyOf(snap.code), JSON.stringify(snap));
    const codes = [snap.code, ...readIndex(storage).filter((c) => c !== snap.code)];
    for (const old of codes.slice(SNAPSHOT_MAX_ROOMS)) { try { storage.removeItem(keyOf(old)); } catch {} }
    writeIndex(storage, codes.slice(0, SNAPSHOT_MAX_ROOMS));
    return true;
  } catch { return false; }
}
/** Every stored snapshot (unchecked JSON objects), newest savedAt first. Entries that cannot be read are dropped from the index. */
export function listSnapshots(storage) {
  try {
    if (!storage) return [];
    migrateLegacy(storage);
    const codes = readIndex(storage), out = [], keep = [];
    for (const c of codes) { const o = readOne(storage, keyOf(c)); if (o && o.code === c) { out.push(o); keep.push(c); } else { try { storage.removeItem(keyOf(c)); } catch {} } }
    if (keep.length !== codes.length) writeIndex(storage, keep);
    return out.sort((a, b) => (Number.isFinite(b.savedAt) ? b.savedAt : -Infinity) - (Number.isFinite(a.savedAt) ? a.savedAt : -Infinity));
  } catch { return []; }
}
/**
 * Reads one snapshot: the one of `code`, or (no code) the newest that still passes validateSnapshot, else the newest raw one
 * (so the caller can discard it). Returns the unchecked object or null. Pass it to LobbySession.restore() or peekSnapshot().
 */
export function loadSnapshot(storage, code = null, now = Date.now()) {
  const all = listSnapshots(storage);
  if (code != null) return all.find((o) => o.code === code) || null;
  return all.find((o) => validateSnapshot(o, now)) || all[0] || null;
}
/** Removes the snapshot of `code`, or (no code) every snapshot, the index and the old single slot. */
export function clearSnapshot(storage, code = null) {
  try {
    if (code != null) {
      if (!isStr(code, 5) || !isValidRoomCode(code)) return false;
      storage.removeItem(keyOf(code)); writeIndex(storage, readIndex(storage).filter((c) => c !== code)); return true;
    }
    for (const c of readIndex(storage)) { try { storage.removeItem(keyOf(c)); } catch {} }
    storage.removeItem(SNAPSHOT_INDEX_KEY); storage.removeItem(SNAPSHOT_KEY); return true;
  } catch { return false; }
}
/** For the "old room kept" screen: {code, left (seconds the guests keep looking, 0 when over), guests, started} or null when unusable. */
export function peekSnapshot(snap, now = Date.now()) {
  const c = validateSnapshot(snap, now);
  if (!c) return null;
  return { code: c.code, left: Math.max(0, Math.ceil((c.savedAt + RESTORE_HOLD_MS - now) / 1000)), guests: c.seats.length, started: c.started };
}
/**
 * Which kept room to offer after a page load. `snaps` newest first (listSnapshots), `isLive(code)` resolves true when another
 * tab of this browser hosts that room right now. Returns {snap, peek, stale}: the first usable room that is not live
 * elsewhere (or null), and the codes of rooms that can no longer be opened (the caller discards them).
 */
export async function pickRestorable(snaps, isLive, now = Date.now()) {
  const stale = [];
  for (const o of snaps) {
    const peek = peekSnapshot(o, now);
    if (!peek) { if (o && typeof o.code === 'string') stale.push(o.code); continue; }
    if (await isLive(peek.code)) continue;
    return { snap: o, peek, stale };
  }
  return { snap: null, peek: null, stale };
}
/**
 * Who answers the pages and the dice of a seat when a saved game opens again (host reload): `rec` is one entry of
 * LobbySession.guests(). 'local' = the host's device (no such guest, or the hold ran out), the peer id when that guest is
 * connected right now, 'seat:N' while the guest has not come back (pages wait; rebindOwner swaps it for the new peer id).
 */
export function seatOwner(rec) {
  if (!rec || rec.expired) return 'local';
  return rec.peerId && rec.connected ? rec.peerId : 'seat:' + rec.seat;
}
/**
 * The "old room kept" screen is for a tab that opens a fresh page as host: never for an invite link (?join=, even a bad
 * one), a bot run (?auto) or a tab that already holds a room (guest or host).
 */
export function restorePromptAllowed(search, hasNet = false) {
  if (hasNet) return false;
  let p; try { p = new URLSearchParams(search || ''); } catch { return true; }
  return !p.has('join') && !p.has('auto');
}
