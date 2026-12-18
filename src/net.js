// Online play across machines. Ported (trimmed, plain JS) from the author's own repo wuannhoangg/lotr-monopoly,
// src/net/{code,ice,transports/peerjs,transports/loopback}.ts (MIT). Same design: a star around the host,
// the host is the only authority, guests only talk to the host.
//
// Two transports:
//   'peer'  : PeerJS 1.5.5 over WebRTC data channels. The public PeerJS broker (0.peerjs.com) only does signalling.
//             Host peer id = PEER_ID_PREFIX + room code. Text frames, "raw" serialization, reliable channels.
//   'local' : BroadcastChannel inside one browser (two tabs). Used by the automated tests and for trying a room alone.
// Room API (both transports):
//   room.selfId, room.send(peerId, obj), room.broadcast(obj, exceptId?), room.onJoin(fn), room.onLeave(fn),
//   room.onMessage(fn(peerId, obj)), room.leave()

export const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 5;
export const PEER_ID_PREFIX = 'paperring1-';
export const HOST_ID = 'host';
const JOIN_TIMEOUT_MS = 20000;
const MAX_FRAME = 240000; // WebRTC data channel messages above ~256 KB fail in some browsers
const MAX_CONNS = 8;      // host: most connections at once (the game seats at most 4 players)
const RATE_BURST = 40, RATE_PER_S = 20; // host: per-connection frame budget (burst, then per second)
const PEER_ID_RE = /^[\w-]{1,64}$/;

/** A PeerJS id that may be used as a key: letters, digits, _ and -, 1..64 characters. */
export function peerIdOk(id) { return typeof id === 'string' && PEER_ID_RE.test(id); }

/** Token bucket per key: burst tokens at once, then perSec tokens per second. take(key) -> true when allowed. */
export function rateLimiter(burst, perSec) {
  const buckets = new Map();
  return {
    take(key, now = Date.now()) {
      let b = buckets.get(key);
      if (!b) { b = { n: burst, t: now }; buckets.set(key, b); }
      b.n = Math.min(burst, b.n + ((now - b.t) / 1000) * perSec); b.t = now;
      if (b.n < 1) return false;
      b.n -= 1; return true;
    },
    forget(key) { buckets.delete(key); },
  };
}

export function generateRoomCode(rng = Math.random) { let s = ''; for (let i = 0; i < ROOM_CODE_LENGTH; i++) s += ROOM_ALPHABET[Math.floor(rng() * ROOM_ALPHABET.length)]; return s; }
export function normalizeRoomCode(s) { return String(s || '').toUpperCase().replace(/[\s-]/g, ''); }
export function isValidRoomCode(c) { return c.length === ROOM_CODE_LENGTH && [...c].every((ch) => ROOM_ALPHABET.includes(ch)); }
export function formatRoomCode(c) { return c.length > 3 ? `${c.slice(0, 3)}-${c.slice(3)}` : c; }
export function parseJoinSearch(search) { const raw = new URLSearchParams(search).get('join'); if (raw == null) return null; const c = normalizeRoomCode(raw); return isValidRoomCode(c) ? c : null; }
export function inviteUrl(code) { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('join', code); const t = new URLSearchParams(location.search).get('net'); if (t) u.searchParams.set('net', t); return u.toString(); }

/** STUN first, then the public TURN relay that PeerJS 1.5.5 itself ships (free, no SLA). Same list as lotr-monopoly ice.ts. */
export function iceServers() {
  return [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
  ];
}

class Emitter { constructor() { this.hs = new Set(); } on(h) { this.hs.add(h); return () => this.hs.delete(h); } emit(...a) { for (const h of [...this.hs]) { try { h(...a); } catch (e) { console.error(e); } } } }
const encode = (obj) => { const s = JSON.stringify(obj); if (s.length > MAX_FRAME) console.warn('net frame too large', s.length); return s; };
// Only objects with a string kind `t` are app messages; arrays, numbers and anything else are dropped here.
const decode = (s) => { if (typeof s !== 'string' || s.length > MAX_FRAME * 2) return null; try { const o = JSON.parse(s); return o && typeof o === 'object' && !Array.isArray(o) && typeof o.t === 'string' ? o : null; } catch { return null; } };

// ------------------------------------------------------------------ PeerJS ------------------------------------------
let peerLib = null;
function loadPeerJs() {
  if (peerLib) return peerLib;
  peerLib = new Promise((res, rej) => {
    if (window.peerjs?.Peer) return res(window.peerjs);
    const s = document.createElement('script'); s.src = new URL('../vendor/peerjs/peerjs.min.js', import.meta.url).href;
    s.onload = () => (window.peerjs?.Peer ? res(window.peerjs) : rej(new Error('PeerJS did not load')));
    s.onerror = () => { peerLib = null; rej(new Error('PeerJS did not load')); };
    document.head.append(s);
  });
  return peerLib;
}

class PeerRoom {
  constructor(peer, role, code) {
    this.peer = peer; this.role = role; this.code = code; this.conns = new Map(); this.live = new Set(); this.left = false;
    this.join = new Emitter(); this.leaveE = new Emitter(); this.msg = new Emitter();
    this.limit = rateLimiter(RATE_BURST, RATE_PER_S);
    peer.on('connection', (conn) => {
      if (role !== 'host' || this.left) return conn.close();
      // A guest picks its own PeerJS id: 'host' (the id of the host seat) or a malformed id is refused.
      if (!peerIdOk(conn.peer) || conn.peer === HOST_ID) return conn.close();
      if (!this.conns.has(conn.peer) && this.conns.size >= MAX_CONNS) return conn.close();
      this.attach(conn);
    });
    // the broker socket can drop while data channels stay up: reconnect with the same id (as in lotr-monopoly)
    peer.on('disconnected', () => { if (!this.left && !peer.destroyed) setTimeout(() => { try { if (!this.left && peer.disconnected && !peer.destroyed) peer.reconnect(); } catch {} }, 1500); });
  }
  get selfId() { return this.role === 'host' ? HOST_ID : this.peer.id; }
  idOf(conn) { return this.role === 'guest' ? HOST_ID : conn.peer; }
  attach(conn) {
    const id = this.idOf(conn), prev = this.conns.get(id);
    if (prev && prev !== conn) {
      // Same id again while the old channel is still up: the old one counts as left, the new one as joined.
      this.conns.delete(id);
      try { prev.close(); } catch { /* already closed */ }
      if (this.live.delete(id) && !this.left) this.leaveE.emit(id);
    }
    this.conns.set(id, conn);
    const onOpen = () => { if (this.left || this.live.has(id) || this.conns.get(id) !== conn) return; this.live.add(id); this.join.emit(id); };
    conn.on('open', onOpen); if (conn.open) onOpen();
    conn.on('data', (d) => {
      if (this.role === 'host' && !this.limit.take(id)) return;   // flood: drop, do not parse
      const o = decode(d); if (o) this.msg.emit(id, o);
    });
    conn.on('close', () => {
      if (this.conns.get(id) !== conn) return;
      this.conns.delete(id); this.limit.forget(id);
      if (this.live.delete(id) && !this.left) this.leaveE.emit(id);
    });
    conn.on('error', (e) => console.warn('peer connection error', e?.message || e));
  }
  send(id, obj) { const c = this.conns.get(id); if (c?.open) c.send(encode(obj)); }
  broadcast(obj, except) { const s = encode(obj); for (const [id, c] of this.conns) if (id !== except && c.open) c.send(s); }
  onJoin(h) { return this.join.on(h); } onLeave(h) { return this.leaveE.on(h); } onMessage(h) { return this.msg.on(h); }
  /** Closes every connection and the peer now (no delayed flush; nothing is sent after this). */
  leave() {
    if (this.left) return; this.left = true;
    const conns = [...this.conns.values()];
    this.conns.clear(); this.live.clear(); this.limit = rateLimiter(RATE_BURST, RATE_PER_S);
    for (const c of conns) { try { c.close(); } catch { /* ignore */ } }
    try { this.peer.destroy(); } catch { /* ignore */ }
  }
}

async function joinPeer(role, code) {
  const { Peer } = await loadPeerJs();
  return new Promise((resolve, reject) => {
    const opts = { config: { iceServers: iceServers() }, debug: 1 };
    const peer = role === 'host' ? new Peer(PEER_ID_PREFIX + code, opts) : new Peer(opts);
    let settled = false;
    const fail = (e) => { if (settled) return; settled = true; clearTimeout(timer); try { peer.destroy(); } catch {} reject(e); };
    const timer = setTimeout(() => fail(new Error('timeout')), JOIN_TIMEOUT_MS);
    peer.on('error', (err) => {
      if (settled) return;
      if (err.type === 'unavailable-id') fail(new Error('taken'));
      else if (err.type === 'peer-unavailable') fail(new Error('notfound'));
      else fail(new Error(err.message || String(err.type)));
    });
    peer.on('open', () => {
      if (settled) return;
      const room = new PeerRoom(peer, role, code);
      if (role === 'host') { settled = true; clearTimeout(timer); return resolve(room); }
      const conn = peer.connect(PEER_ID_PREFIX + code, { reliable: true, serialization: 'raw' });
      room.attach(conn);
      conn.on('open', () => { if (settled) return; settled = true; clearTimeout(timer); resolve(room); });
    });
  });
}

// ------------------------------------------------------------------ BroadcastChannel (same browser) -----------------
class LocalRoom {
  constructor(role, code) {
    this.role = role; this.code = code; this.left = false; this.peers = new Set();
    this.selfId = role === 'host' ? HOST_ID : 'g' + Math.random().toString(36).slice(2, 9);
    this.join = new Emitter(); this.leaveE = new Emitter(); this.msg = new Emitter();
    this.ch = new BroadcastChannel('paperring-room-' + code);
    this.ch.onmessage = (ev) => this.onRaw(ev.data);
    this.unload = () => this.post({ k: 'bye' }); addEventListener('pagehide', this.unload);
  }
  post(o) { if (!this.left || o.k === 'bye') this.ch.postMessage({ ...o, from: this.selfId }); }
  onRaw(d) {
    if (!d || d.from === this.selfId || this.left) return;
    if (d.to && d.to !== this.selfId && d.to !== '*') return;
    if (d.k === 'hello' && this.role === 'host') { if (!this.peers.has(d.from)) { this.peers.add(d.from); this.post({ k: 'welcome', to: d.from }); this.join.emit(d.from); } return; }
    if (d.k === 'ping' && this.role === 'host') return this.post({ k: 'pong', to: d.from });
    if (d.k === 'welcome' && this.role === 'guest') { this._welcome?.(); return; }
    if (d.k === 'bye') { if (this.role === 'host' ? this.peers.delete(d.from) : d.from === HOST_ID) this.leaveE.emit(d.from); return; }
    if (d.k === 'm') { const o = decode(d.s); if (o) this.msg.emit(this.role === 'guest' ? HOST_ID : d.from, o); }
  }
  send(id, obj) { this.post({ k: 'm', to: id, s: encode(obj) }); }
  broadcast(obj, except) { const s = encode(obj); if (this.role === 'guest') return this.post({ k: 'm', to: HOST_ID, s }); for (const id of this.peers) if (id !== except) this.post({ k: 'm', to: id, s }); }
  onJoin(h) { return this.join.on(h); } onLeave(h) { return this.leaveE.on(h); } onMessage(h) { return this.msg.on(h); }
  leave() { if (this.left) return; this.post({ k: 'bye' }); this.left = true; removeEventListener('pagehide', this.unload); setTimeout(() => this.ch.close(), 50); }
}
function joinLocal(role, code) {
  const room = new LocalRoom(role, code);
  if (role === 'host') return Promise.resolve(room);
  return new Promise((res, rej) => {
    const t = setTimeout(() => { room.leave(); rej(new Error('notfound')); }, 4000);
    room._welcome = () => { clearTimeout(t); room._welcome = null; room.join.emit(HOST_ID); res(room); };
    room.post({ k: 'hello', to: HOST_ID });
  });
}

/** Opens a room. role 'host' | 'guest'. kind 'peer' | 'local'. Rejects with Error('taken' | 'notfound' | 'timeout' | …). */
export function openRoom(role, code, kind = 'peer') { return kind === 'local' ? joinLocal(role, code) : joinPeer(role, code); }

// ------------------------------------------------------------------ chat (netchat) ----------------------------------
// Message kinds added here (both transports):
//   guest -> host : {t:'chat', text}                      (host checks, then relays)
//   host -> all   : {t:'chat', from:name, text}           (chat line)
//   host -> all   : {t:'chat', sys:1, text}               (system line, from host only)
//   guest -> host : {t:'voice', on:bool}                  (voice membership, see voice.js)
//   host -> all   : {t:'vroster', list:[{id,name}]}       (voice roster, PeerJS ids)
export const CHAT_MAX = 200;      // characters per line
export const CHAT_GAP_MS = 400;   // minimum gap between two lines of one player (client and host both check)
export const NAME_MAX = 16;

/** Strips control and invisible characters and collapses spaces. Returns '' for blank, null for non-strings. */
export function cleanText(raw) {
  if (typeof raw !== 'string') return null;
  // controls, zero-width marks, bidi overrides and isolates (cosmetic spoofing of names and lines)
  return raw.replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u202a-\u202e\u2028\u2029\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
}
/** Display name: cleaned, at most NAME_MAX characters, never empty. */
export function cleanName(raw, fallback = 'Guest') {
  const s = cleanText(raw);
  return s ? [...s].slice(0, NAME_MAX).join('') : fallback;
}

/**
 * Chat channel of one room (works in the lobby too). Host: a guest's line is dropped unless nameOf(peerId) gives a name
 * (the guest is in the room), unless it is 1..CHAT_MAX characters and at least CHAT_GAP_MS after the guest's last
 * accepted line; then it is relayed to everyone, host included, with the sender's name attached.
 * Guest: sends to the host and shows only what the host relays (its own lines come back the same way).
 * opts: { isHost, name (own display name), nameOf(peerId) -> string|null, onLine({from, text, kind}) }, kind 'chat' | 'system'.
 * Returns { say(text) -> 'ok' | 'empty' | 'long' | 'gap' | 'offline', system(text) (host only), close() }.
 */
export function openChat(room, { isHost = false, name = 'Host', nameOf = () => null, onLine = () => {} } = {}) {
  const lastIn = new Map(); // host: peer id -> time of its last accepted line
  let lastOut = 0;          // time of this machine's last line
  let closed = false;
  const emit = (line) => { try { onLine(line); } catch (e) { console.error(e); } };
  const hear = (from, m) => {
    if (closed || !m || m.t !== 'chat') return;
    if (isHost) {
      const seat = nameOf(from);
      if (!seat) return;
      const who = cleanName(seat, 'Guest');
      const text = cleanText(m.text);
      if (!text || text.length > CHAT_MAX) return;
      const now = Date.now();
      if (now - (lastIn.get(from) ?? 0) < CHAT_GAP_MS) return;
      lastIn.set(from, now);
      room.broadcast({ t: 'chat', from: who, text });
      return emit({ from: who, text, kind: 'chat' });
    }
    if (from !== HOST_ID) return;
    const text = cleanText(m.text);
    if (!text) return;
    if (m.sys) return emit({ from: null, text: text.slice(0, CHAT_MAX), kind: 'system' });
    emit({ from: cleanName(m.from, '?'), text: text.slice(0, CHAT_MAX), kind: 'chat' });
  };
  const off = room.onMessage(hear);
  const say = (raw) => {
    const text = cleanText(raw);
    if (text === null || text === '') return 'empty';
    if (text.length > CHAT_MAX) return 'long';
    const now = Date.now();
    if (now - lastOut < CHAT_GAP_MS) return 'gap';
    lastOut = now;
    if (isHost) { const me = cleanName(name, 'Host'); room.broadcast({ t: 'chat', from: me, text }); emit({ from: me, text, kind: 'chat' }); return 'ok'; }
    room.send(HOST_ID, { t: 'chat', text });
    return 'ok';
  };
  const system = (raw) => {
    if (!isHost) return;
    const text = cleanText(raw);
    if (!text) return;
    room.broadcast({ t: 'chat', sys: 1, text: text.slice(0, CHAT_MAX) });
    emit({ from: null, text: text.slice(0, CHAT_MAX), kind: 'system' });
  };
  // a guest who leaves gets no stale rate-limit entry (host side)
  const offLeave = typeof room.onLeave === 'function' ? room.onLeave((id) => lastIn.delete(id)) : null;
  const close = () => { closed = true; off(); if (typeof offLeave === 'function') offLeave(); lastIn.clear(); };
  return { say, system, close };
}

// ------------------------------------------------------------------ voice helpers (netchat) -------------------------
/** PeerJS id of this machine, used for media calls. null when the room has no PeerJS (?net=local). */
export function mediaId(room) { return room?.peer?.id ?? null; }
