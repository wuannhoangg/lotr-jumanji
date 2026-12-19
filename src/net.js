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
// Added in v9 (everything above is unchanged):
//   host room : room.onPing(fn(peerId, {n, rtt})) - a guest {t:'ping'} is answered with {t:'pong'} inside the room and
//               never reaches onMessage;
//   guest     : openGuestRoom() returns a ResilientRoom (same API) that notices a dead link (heartbeat), reconnects with
//               backoff and takes its seat back with the secret token (see netsession.js); onStatus(fn) tells the UI.
//   keepAwake()/release(): Wake Lock while the guest or host is in a room.

export const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 5;
export const PEER_ID_PREFIX = 'paperring1-';
export const HOST_ID = 'host';
const JOIN_TIMEOUT_MS = 20000;
const MAX_FRAME = 240000; // WebRTC data channel messages above ~256 KB fail in some browsers
const MAX_CONNS = 8;      // host: most connections at once (the game seats at most 4 players)
const RATE_BURST = 40, RATE_PER_S = 20; // host: per-connection frame budget (burst, then per second)
const PEER_ID_RE = /^[\w-]{1,64}$/;
export const HEARTBEAT_MS = 5000;      // guest: ping every 5 s
export const DEAD_MS = 12000;          // guest: nothing heard for 12 s = link is dead
export const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000];   // then 8 s again
export const RETRY_WINDOW_MS = 180000; // give up after 3 minutes (a host that reloads its page gets that long to reopen the room)
export const RETRY_MAX = 25;
export const CLAIM_DELAYS_MS = [1000, 2000, 3000, 4000, 5000, 5000];   // host reopening its room: wait for the broker to free the old id
const RECONNECT_JOIN_MS = 10000;       // one reconnect attempt waits at most this long for the broker and the host
const RESUME_REPLY_MS = 8000;          // after a reconnect the host must answer {t:'welcome'} or {t:'resumeNo'} within this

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
export function inviteUrl(code) { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('join', code); const q = new URLSearchParams(location.search), t = q.get('net'); if (t) u.searchParams.set('net', t); const sg = netConfig().signal; if (sg) u.searchParams.set('signal', sg); return u.toString(); }

/** STUN first, then the public TURN relay that PeerJS 1.5.5 itself ships (free, no SLA). Same list as lotr-monopoly ice.ts.
 *  Your own TURN relay (netConfig().turn) goes first: without a working relay, two players behind strict NAT (4G/5G, many
 *  company or dorm networks) never connect, even though both reach the signalling server. */
export function iceServers(cfg = netConfig()) {
  return [
    ...cfg.turn,
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
  ];
}

/**
 * Where the room is brokered and relayed. Both come from the URL and are kept only for this tab (sessionStorage: survives a
 * reload, never reaches other tabs or later visits, so a stranger's invite link cannot re-point this browser for good):
 *   ?signal=https://my-peer.example.com:443/myapp   (a PeerJS server: `npx -p peer peerjs --port 9000`)
 *   ?turn=turn:relay.example.com:3478|user|pass[,turns:...|user|pass]
 * ?signal=off / ?turn=off (or empty) forgets the value. Old values in localStorage are ignored (and deleted).
 * No ?signal = the free public PeerJS cloud (0.peerjs.com), which is often slow or down. Host and every guest must use the
 * same signalling server; the invite link carries ?signal for that reason (never ?turn, which holds a password).
 */
export function netConfig(search = typeof location !== 'undefined' ? location.search : '') {
  const q = new URLSearchParams(search);
  const read = (k) => {
    const v = q.get(k), key = 'paperring.' + k;
    try { localStorage.removeItem(key); } catch { /* private mode */ }
    try { if (v != null) { if (v === 'off' || v === '') sessionStorage.removeItem(key); else sessionStorage.setItem(key, v); } } catch { /* private mode */ }
    if (v != null) return v === 'off' ? '' : v;
    try { return sessionStorage.getItem(key) || ''; } catch { return ''; }
  };
  let peer = null; const sig = read('signal').trim();
  if (sig) {
    try {
      const u = new URL(/^[a-z]+:\/\//i.test(sig) ? sig : 'https://' + sig);
      const secure = u.protocol === 'https:' || u.protocol === 'wss:';
      peer = { host: u.hostname, port: +u.port || (secure ? 443 : 80), path: u.pathname || '/', secure, key: u.searchParams.get('key') || 'peerjs' };
    } catch { peer = null; }
  }
  const turn = read('turn').split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const [urls, username, credential] = x.split('|'); return /^turns?:/.test(urls) ? { urls, username, credential } : null; }).filter(Boolean);
  return { peer, turn, signal: peer ? sig : '' };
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
    this.join = new Emitter(); this.leaveE = new Emitter(); this.msg = new Emitter(); this.pingE = new Emitter();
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
      const o = decode(d); if (!o) return;
      if (this.role === 'host' && o.t === 'ping') return this.answerPing(id, o);
      this.msg.emit(id, o);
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
  /** Bytes still waiting in the data channels (the largest of them); spectate.js drops frames while this is high. */
  backlog() { let m = 0; for (const c of this.conns.values()) m = Math.max(m, c.dataChannel?.bufferedAmount || 0); return m; }
  onJoin(h) { return this.join.on(h); } onLeave(h) { return this.leaveE.on(h); } onMessage(h) { return this.msg.on(h); } onPing(h) { return this.pingE.on(h); }
  /** Host: closes the channel of one guest (kick, or an old channel replaced by a resume). */
  drop(id) { const c = this.conns.get(id); if (c) { try { c.close(); } catch { /* already closed */ } } }
  /** Host: a heartbeat from a guest. Answered at once; the app only hears about it through onPing (n and rtt as sent, unchecked). */
  answerPing(id, o) { this.send(id, { t: 'pong', n: Number.isInteger(o.n) ? o.n : 0 }); this.pingE.emit(id, o); }
  /** Closes every connection and the peer now (no delayed flush; nothing is sent after this). */
  leave() {
    if (this.left) return; this.left = true;
    const conns = [...this.conns.values()];
    this.conns.clear(); this.live.clear(); this.limit = rateLimiter(RATE_BURST, RATE_PER_S);
    for (const c of conns) { try { c.close(); } catch { /* ignore */ } }
    try { this.peer.destroy(); } catch { /* ignore */ }
  }
}

/**
 * extra (optional): { peerId (guest: try this id first), timeoutMs, signal (AbortSignal: abort = reject Error('cancelled'), peer destroyed),
 * onStage(name) with name 'broker' (making the Peer) | 'find' (Peer open, asking for the host) | 'link' (ICE running) | 'open' (channel open) }.
 * Rejects: 'taken' | 'notfound' | 'webrtc' | 'cancelled' | 'broker' (no Peer open; .slow = true when it hung until the time limit) |
 * 'nat' (Peer open but no channel: ICE failed, the connection errored, or the time ran out) | 'closed' (channel closed before it opened).
 */
async function joinPeer(role, code, extra = {}) {
  const stage = (n) => { try { extra.onStage?.(n); } catch (e) { console.error(e); } };
  const sig = extra.signal;
  stage('broker');
  if (sig?.aborted) throw new Error('cancelled');
  const { Peer } = await loadPeerJs();
  if (sig?.aborted) throw new Error('cancelled');
  return new Promise((resolve, reject) => {
    const nc = netConfig(), opts = { ...(nc.peer || {}), config: { iceServers: iceServers(nc) }, debug: 1 };
    const wantId = role === 'guest' && peerIdOk(extra.peerId) ? extra.peerId : null;
    const peer = role === 'host' ? new Peer(PEER_ID_PREFIX + code, opts) : wantId ? new Peer(wantId, opts) : new Peer(opts);
    let settled = false, opened = false, linked = false;
    const onAbort = () => fail(new Error('cancelled'));
    const done = () => { settled = true; clearTimeout(timer); sig?.removeEventListener?.('abort', onAbort); };
    const fail = (e) => { if (settled) return; done(); try { peer.destroy(); } catch {} reject(e); };
    const timer = setTimeout(() => {
      // never spin forever: no Peer open = the room server hung (slow: no quiet retry); Peer open but no channel = the two networks cannot reach each other
      if (!opened) { const e = new Error('broker'); e.slow = true; fail(e); } else fail(new Error('nat'));
    }, extra.timeoutMs || JOIN_TIMEOUT_MS);
    sig?.addEventListener?.('abort', onAbort, { once: true });
    peer.on('error', (err) => {
      if (settled) return;
      // the broker still holds our old id (the dead link was not noticed there yet): same room with a fresh id; the token wins the seat back
      if (err.type === 'unavailable-id' && wantId) { done(); try { peer.destroy(); } catch {} return resolve(joinPeer(role, code, { ...extra, peerId: null })); }
      if (err.type === 'unavailable-id') fail(new Error('taken'));
      else if (err.type === 'peer-unavailable') fail(new Error('notfound'));
      // the signalling server itself cannot be reached (public PeerJS cloud down, blocked network, wrong ?signal)
      else if (['network', 'server-error', 'socket-error', 'socket-closed', 'ssl-unavailable'].includes(err.type)) fail(new Error('broker'));
      else if (err.type === 'browser-incompatible') fail(new Error('webrtc'));
      else fail(new Error(err.message || String(err.type)));
    });
    // the broker socket closed before the Peer ever opened: fail now (a late error event would only repeat it)
    peer.on('disconnected', () => { if (!opened) fail(new Error('broker')); });
    peer.on('open', () => {
      if (settled) return;
      opened = true;
      const room = new PeerRoom(peer, role, code);
      if (role === 'host') { done(); return resolve(room); }
      stage('find');
      const conn = peer.connect(PEER_ID_PREFIX + code, { reliable: true, serialization: 'raw' });
      room.attach(conn);
      conn.on('open', () => { if (settled) return; done(); stage('open'); resolve(room); });
      // the host was found through the broker, but no direct or relayed path opened: NAT/firewall without a working TURN relay
      conn.on('iceStateChanged', (s) => {
        if (settled) return;
        if (s === 'failed') fail(new Error('nat'));
        else if (!linked && s !== 'closed' && s !== 'disconnected') { linked = true; stage('link'); }
      });
      // an error or a close before the channel opened: say so now instead of waiting for the time limit
      conn.on('error', () => { if (!settled) fail(new Error('nat')); });
      conn.on('close', () => { if (!settled) fail(new Error('closed')); });
    });
  });
}

// ------------------------------------------------------------------ BroadcastChannel (same browser) -----------------
class LocalRoom {
  constructor(role, code) {
    this.role = role; this.code = code; this.left = false; this.peers = new Set();
    this.selfId = role === 'host' ? HOST_ID : 'g' + Math.random().toString(36).slice(2, 9);
    this.join = new Emitter(); this.leaveE = new Emitter(); this.msg = new Emitter(); this.pingE = new Emitter();
    this.ch = new BroadcastChannel('paperring-room-' + code);
    this.ch.onmessage = (ev) => this.onRaw(ev.data);
    this.unload = () => this.post({ k: 'bye' }); if (typeof addEventListener === 'function') addEventListener('pagehide', this.unload);
  }
  post(o) { if (!this.left || o.k === 'bye') this.ch.postMessage({ ...o, from: this.selfId }); }
  onRaw(d) {
    if (!d || d.from === this.selfId || this.left) return;
    if (d.to && d.to !== this.selfId && d.to !== '*') return;
    if (d.k === 'hello' && this.role === 'host') { if (!this.peers.has(d.from)) { this.peers.add(d.from); this.post({ k: 'welcome', to: d.from }); this.join.emit(d.from); } return; }
    if (d.k === 'ping' && this.role === 'host') return this.post({ k: 'pong', to: d.from });
    if (d.k === 'welcome' && this.role === 'guest') { this._welcome?.(); return; }
    if (d.k === 'bye') { if (this.role === 'host' ? this.peers.delete(d.from) : d.from === HOST_ID) this.leaveE.emit(d.from); return; }
    if (d.k === 'm') {
      const o = decode(d.s); if (!o) return;
      if (this.role === 'host' && o.t === 'ping') { this.send(d.from, { t: 'pong', n: Number.isInteger(o.n) ? o.n : 0 }); this.pingE.emit(d.from, o); return; }
      this.msg.emit(this.role === 'guest' ? HOST_ID : d.from, o);
    }
  }
  send(id, obj) { this.post({ k: 'm', to: id, s: encode(obj) }); }
  broadcast(obj, except) { const s = encode(obj); if (this.role === 'guest') return this.post({ k: 'm', to: HOST_ID, s }); for (const id of this.peers) if (id !== except) this.post({ k: 'm', to: id, s }); }
  backlog() { return 0; }   // a BroadcastChannel has no send buffer to look at
  onJoin(h) { return this.join.on(h); } onLeave(h) { return this.leaveE.on(h); } onMessage(h) { return this.msg.on(h); } onPing(h) { return this.pingE.on(h); }
  leave() { if (this.left) return; this.post({ k: 'bye' }); this.left = true; if (typeof removeEventListener === 'function') removeEventListener('pagehide', this.unload); setTimeout(() => this.ch.close(), 50); }
  /** Host: cuts one guest off (kick, or an old channel replaced by a resume). */
  drop(id) { if (this.peers.delete(id)) this.post({ k: 'bye', to: id }); }
  /** Test hook: this tab drops off the channel (the other side sees a leave), as a lost connection would look. */
  simulateDrop() { this.leave(); }
}
function joinLocal(role, code, extra = {}) {
  const room = new LocalRoom(role, code);
  if (role === 'host') return Promise.resolve(room);
  return new Promise((res, rej) => {
    const sig = extra.signal;
    const onAbort = () => { clearTimeout(t); room.leave(); rej(new Error('cancelled')); };
    const t = setTimeout(() => { sig?.removeEventListener?.('abort', onAbort); room.leave(); rej(new Error('notfound')); }, Math.min(extra.timeoutMs || 4000, 4000));
    if (sig?.aborted) return onAbort();
    sig?.addEventListener?.('abort', onAbort, { once: true });
    room._welcome = () => { clearTimeout(t); sig?.removeEventListener?.('abort', onAbort); room._welcome = null; room.join.emit(HOST_ID); try { extra.onStage?.('open'); } catch {} res(room); };
    try { extra.onStage?.('find'); } catch {}
    room.post({ k: 'hello', to: HOST_ID });
  });
}

/** Opens a room. role 'host' | 'guest'. kind 'peer' | 'local'. Rejects with Error('taken' | 'notfound' | 'broker' | 'nat' | 'closed' | 'cancelled' | …); extra.onStage and extra.signal: see joinPeer. */
export function openRoom(role, code, kind = 'peer', extra = {}) {
  if (kind === 'local') return joinLocal(role, code, extra);
  if (role === 'host' && extra.claim) return claimRoom(() => joinPeer(role, code, extra), extra);
  // the public PeerJS cloud often drops the first socket: one quiet retry after 2 s before telling the player
  // (only a FAST broker error: one that hung until the time limit is already 20 s old and is reported as it is)
  return joinPeer(role, code, extra).catch((e) => (e.message === 'broker' && !e.slow && !extra.noRetry && !extra.signal?.aborted ? new Promise((r) => setTimeout(r, 2000)).then(() => joinPeer(role, code, extra)) : Promise.reject(e)));
}

/**
 * Host reopening its OLD room (extra.claim = true): the PeerJS broker keeps the old peer id for a few seconds after the
 * page went away, so 'taken' is retried (1, 2, 3, 4, 5, 5 s, about 20 s in all). extra.onStatus({state:'claiming', attempt, max, retryIn})
 * before each wait and {state:'claimed'} on success. After the last try it rejects with Error('taken') whose .claimFailed is true.
 * `join` opens the room once; extra.sleep(ms) replaces the wait (tests). ?net=local needs no retry (no broker).
 */
export async function claimRoom(join, extra = {}) {
  const sleep = extra.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  for (let i = 0; ; i++) {
    try { const room = await join(); extra.onStatus?.({ state: 'claimed', attempt: i }); return room; }
    catch (e) {
      if (e?.message !== 'taken') throw e;
      if (i >= CLAIM_DELAYS_MS.length) { e.claimFailed = true; throw e; }
      extra.onStatus?.({ state: 'claiming', attempt: i + 1, max: CLAIM_DELAYS_MS.length, retryIn: CLAIM_DELAYS_MS[i] / 1000 });
      await sleep(CLAIM_DELAYS_MS[i]);
    }
  }
}

// ------------------------------------------------------------------ guest link that survives drops (v9) ---------------
// Guest -> host: {t:'hello', name}  {t:'resume', token, name?}  {t:'ping', n, rtt}  {t:'bye'}   (session kinds, see netsession.js)
// Host -> guest: {t:'welcome', seat, token, resumed, hold}  {t:'resumeNo', why}  {t:'pong', n}  {t:'kicked', why}  {t:'full'}
const TOKEN_OK = /^[A-Za-z0-9_-]{1,64}$/;
const guestPeerId = () => { const b = (globalThis.crypto?.getRandomValues ? globalThis.crypto.getRandomValues(new Uint8Array(8)) : Array.from({ length: 8 }, () => Math.floor(Math.random() * 256))); let s = ''; for (const x of b) s += (x & 255).toString(16).padStart(2, '0'); return 'paperring1g-' + s; };

/** Seat memory of this tab (token + peer id) so a reload or a drop gets the seat back. sessionStorage, every access guarded. */
export function seatStore(code) {
  const key = 'paperring.seat.' + code;
  const ss = () => { try { return globalThis.sessionStorage || null; } catch { return null; } };
  return {
    load() { try { const o = JSON.parse(ss()?.getItem(key) || 'null'); return o && typeof o === 'object' ? { token: TOKEN_OK.test(o.token || '') ? o.token : null, peerId: peerIdOk(o.peerId) ? o.peerId : null, name: typeof o.name === 'string' ? o.name.slice(0, 16) : '' } : null; } catch { return null; } },
    save(o) { try { ss()?.setItem(key, JSON.stringify(o)); } catch { /* private mode */ } },
    clear() { try { ss()?.removeItem(key); } catch { /* ignore */ } },
  };
}

/**
 * A guest room that looks like the plain room API but survives dead links. `connect({attempt, peerId, timeoutMs})` opens a
 * fresh underlying room each time (openRoom('guest', ...)). Messages from the host arrive through onMessage as before;
 * pong and the internal handshake stay inside. onLeave fires only when the link is given up ('lost'), not on every drop.
 * State: 'connecting' | 'connected' | 'reconnecting' | 'lost' | 'closed'. onStatus(fn({state, attempt, max, retryIn, left, rtt, reason, trying, seat})).
 * opts: store (seatStore), name, timers ({setTimeout, clearTimeout, setInterval, clearInterval, now} for tests).
 */
export class ResilientRoom {
  constructor(connect, opts = {}) {
    const g = globalThis;
    this.tm = { setTimeout: (f, ms) => g.setTimeout(f, ms), clearTimeout: (t) => g.clearTimeout(t), setInterval: (f, ms) => g.setInterval(f, ms), clearInterval: (t) => g.clearInterval(t), now: () => Date.now(), ...(opts.timers || {}) };
    this.connect = connect; this.store = opts.store || null; this.name = opts.name || '';
    const saved = this.store?.load?.() || null;
    this.token = saved?.token || null; this.peerId = saved?.peerId || null; this.seat = null;
    if (saved?.token && saved.name) this.name = saved.name;   // a seat this tab holds keeps the name last agreed with the host (the lobby profile may have changed it)
    this.state = 'connecting'; this.attempt = 0; this.max = RETRY_MAX; this.retryAt = 0; this.giveUpAt = 0; this.trying = false; this.reason = null;
    this.rtt = null; this.lastHeard = 0; this.pingN = 0; this.pings = new Map();
    this.inner = null; this.offs = []; this.beatT = null; this.firstT = null; this.retryT = null; this.pendT = null; this.closed = false;
    this.msgE = new Emitter(); this.leaveE = new Emitter(); this.joinE = new Emitter(); this.statusE = new Emitter();
    this.globals = [];
    if (typeof document !== 'undefined' && document.addEventListener) {
      const vis = () => { if (document.visibilityState === 'visible') this._wake(); };
      document.addEventListener('visibilitychange', vis); this.globals.push(() => document.removeEventListener('visibilitychange', vis));
      if (typeof addEventListener === 'function') {
        const on = () => { if (this.state === 'reconnecting') this.retryNow(); }, off = () => this._dropped('offline');
        addEventListener('online', on); addEventListener('offline', off);
        this.globals.push(() => { removeEventListener('online', on); removeEventListener('offline', off); });
      }
    }
  }
  get role() { return 'guest'; }
  get selfId() { return this.inner?.selfId ?? null; }
  get peer() { return this.inner?.peer; }
  get code() { return this.inner?.code; }
  get hasToken() { return !!this.token; }
  get connected() { return this.state === 'connected'; }
  onMessage(h) { return this.msgE.on(h); } onLeave(h) { return this.leaveE.on(h); } onJoin(h) { return this.joinE.on(h); }
  /** fn(status) now and on every change; returns the unsubscribe function. */
  onStatus(h) { const off = this.statusE.on(h); try { h(this.status()); } catch (e) { console.error(e); } return off; }
  status() {
    const now = this.tm.now();
    return { state: this.state, attempt: this.attempt, max: this.max, retryIn: this.retryAt ? Math.max(0, Math.ceil((this.retryAt - now) / 1000)) : 0, left: this.giveUpAt ? Math.max(0, Math.ceil((this.giveUpAt - now) / 1000)) : 0, rtt: this.rtt, reason: this.reason, trying: this.trying, seat: this.seat };
  }
  _setState(state, reason) { this.state = state; if (reason !== undefined) this.reason = reason; this._emit(); }
  _emit() { this.statusE.emit(this.status()); }

  /** First connection. Rejects like openRoom ('notfound', 'timeout', ...); no automatic retry for the very first join. */
  async start() {
    this._setState('connecting', null);
    let room;
    try { room = await this.connect({ attempt: 0, peerId: this.peerId }); }
    catch (e) { this.closed = true; this._unglobal(); this._setState('closed', e?.message || 'error'); throw e; }
    if (this.closed) { try { room.leave(); } catch {} throw new Error('closed'); }
    this._adopt(room); this._setState('connected', null); keepAwake();
    return this;
  }
  /** Sends {t:'resume'} when this tab holds a token (reload, drop), {t:'hello'} otherwise. */
  hello(name) { if (typeof name === 'string' && !(this.token && this.name)) this.name = name; return this._sendHello(); }
  /** The guest's name changed in the lobby (profile): a later resume or reload carries the new one. Sends nothing. */
  setName(name) { if (typeof name === 'string') { this.name = name; this._save(); } }
  _sendHello() {
    if (!this.inner) return false;
    if (this.token) { this.inner.send(HOST_ID, { t: 'resume', token: this.token, name: this.name || undefined }); this._armPending(); }
    else this.inner.send(HOST_ID, { t: 'hello', name: this.name || 'Guest' });
    return true;
  }
  _armPending() { this.tm.clearTimeout(this.pendT); this.pendT = this.tm.setTimeout(() => { this.pendT = null; this._dropped('noreply'); }, RESUME_REPLY_MS); }

  _adopt(room) {
    this.inner = room; this.lastHeard = this.tm.now();
    this.offs = [room.onMessage((_id, m) => { if (this.inner === room) this._onInner(m); }), room.onLeave(() => { if (this.inner === room) this._dropped('closed'); })];
    this.tm.clearInterval(this.beatT); this.beatT = this.tm.setInterval(() => this._beat(), HEARTBEAT_MS);
    this.tm.clearTimeout(this.firstT); this.firstT = this.tm.setTimeout(() => this._beat(), 800);
    if (this.inner.peer?.id && this.store) { this.peerId = this.inner.peer.id; this._save(); }
  }
  _save() { if (this.store && this.token) this.store.save({ token: this.token, peerId: this.peerId, name: this.name }); }
  _teardown() {
    this.tm.clearInterval(this.beatT); this.tm.clearTimeout(this.firstT); this.tm.clearTimeout(this.retryT); this.tm.clearTimeout(this.pendT);
    this.beatT = this.firstT = this.retryT = this.pendT = null; this.retryAt = 0;
    for (const o of this.offs) { try { o(); } catch {} } this.offs = [];
    const r = this.inner; this.inner = null; this.pings.clear();
    if (r) { try { r.leave(); } catch { /* already closed */ } }
  }
  _unglobal() { for (const f of this.globals) { try { f(); } catch {} } this.globals = []; }

  _onInner(m) {
    const now = this.tm.now(); this.lastHeard = now;
    switch (m.t) {
      case 'pong': { const sent = this.pings.get(m.n); if (sent != null) { this.rtt = Math.max(0, now - sent); this.pings.delete(m.n); this._emit(); } return; }
      case 'welcome': {
        this.tm.clearTimeout(this.pendT); this.pendT = null;
        if (typeof m.token === 'string' && TOKEN_OK.test(m.token)) this.token = m.token;
        if (Number.isInteger(m.seat)) this.seat = m.seat;
        this._save();
        if (this.state !== 'connected') { this.attempt = 0; this.giveUpAt = 0; this.trying = false; this._setState('connected', null); }
        break;
      }
      case 'resumeNo': {   // the host will not give the seat back (bad token, expired, replaced): stop retrying
        this.token = null; this.store?.clear?.();
        this.msgE.emit(HOST_ID, m); this._giveUp(String(m.why || 'resumeNo').slice(0, 20)); return;
      }
      case 'kicked': {
        this.closed = true; this.store?.clear?.(); this.msgE.emit(HOST_ID, m);
        this._teardown(); this._unglobal(); release(); this._setState('closed', 'kicked'); return;
      }
    }
    this.msgE.emit(HOST_ID, m);
  }
  _beat() {
    if (!this.inner || this.closed) return;
    const now = this.tm.now();
    if (now - this.lastHeard > DEAD_MS) return this._dropped('timeout');
    const n = ++this.pingN; this.pings.set(n, now);
    if (this.pings.size > 8) this.pings.delete(this.pings.keys().next().value);
    try { this.inner.send(HOST_ID, { t: 'ping', n, rtt: Math.round(this.rtt || 0) }); } catch { /* the close handler will notice */ }
  }
  /** The tab came back to the front (or the network returned): check the link now instead of waiting for the next beat. */
  _wake() {
    if (this.closed) return;
    keepAwake();
    if (this.state === 'connected') { if (this.tm.now() - this.lastHeard > DEAD_MS) this._dropped('stale'); else this._beat(); }
    else if (this.state === 'reconnecting' && !this.trying) this.retryNow();
  }
  _dropped(why) {
    if (this.closed || this.state === 'lost' || this.state === 'closed') return;
    if (this.state === 'reconnecting' && !this.inner) return;   // a retry is already pending
    this._teardown();
    this.attempt = 0; this.giveUpAt = this.tm.now() + RETRY_WINDOW_MS; this.trying = false;
    this._setState('reconnecting', why);
    this._scheduleRetry();
  }
  _scheduleRetry() {
    const now = this.tm.now();
    if (this.attempt >= RETRY_MAX || now >= this.giveUpAt) return this._giveUp(this.reason || 'timeout');
    const delay = RETRY_DELAYS_MS[Math.min(this.attempt, RETRY_DELAYS_MS.length - 1)];
    this.attempt++; this.trying = false; this.retryAt = now + delay;
    this.tm.clearTimeout(this.retryT); this.retryT = this.tm.setTimeout(() => this._attemptNow(), delay);
    this._emit();
  }
  async _attemptNow() {
    this.retryT = null; this.retryAt = 0;
    if (this.state !== 'reconnecting' || this.closed || this.trying) return;
    this.trying = true; this._emit();
    let room;
    try { room = await this.connect({ attempt: this.attempt, peerId: this.peerId, timeoutMs: RECONNECT_JOIN_MS }); }
    catch { this.trying = false; if (this.state === 'reconnecting' && !this.closed) this._scheduleRetry(); return; }
    if (this.state !== 'reconnecting' || this.closed) { try { room.leave(); } catch {} return; }
    this._adopt(room); this.trying = false;
    this._sendHello();   // state turns 'connected' when the host answers {t:'welcome'}
    this._emit();
  }
  _giveUp(reason) {
    if (this.closed || this.state === 'lost') return;
    this._teardown(); this.trying = false; this._setState('lost', reason);
    this.leaveE.emit(HOST_ID);
  }
  /** "Try again": a fresh round of attempts now. Works from 'reconnecting' and 'lost'; false when connected or closed. */
  retryNow() {
    if (this.closed || this.state === 'connected' || this.state === 'connecting') return false;
    if (this.trying) return true;
    this.tm.clearTimeout(this.retryT); this.retryT = null;
    if (this.state === 'lost') { this.giveUpAt = this.tm.now() + RETRY_WINDOW_MS; this.attempt = 0; this.reason = 'retry'; this.state = 'reconnecting'; }
    else this.attempt = Math.max(0, this.attempt - 1);
    this.retryAt = 0; this._attemptNow(); return true;
  }
  /** Test hook: pretend the connection broke (the host sees a leave, the guest starts reconnecting). */
  simulateDrop() { if (this.inner?.simulateDrop) { const r = this.inner; r.simulateDrop(); } this._dropped('simulated'); }

  send(id, obj) { if (!this.inner) return false; this.inner.send(id, obj); return true; }
  broadcast(obj, except) { if (!this.inner) return false; this.inner.broadcast(obj, except); return true; }
  backlog() { try { return this.inner?.backlog?.() || 0; } catch { return 0; } }
  /** Leaves for good: tells the host (bye), forgets the seat token, stops everything. */
  leave() {
    if (this.closed) return; this.closed = true;
    try { this.inner?.send(HOST_ID, { t: 'bye' }); } catch {}
    this.store?.clear?.(); this._teardown(); this._unglobal(); release();
    this.state = 'closed'; this.reason = 'left'; this._emit();
  }
}

/**
 * Joins a room as a guest with automatic reconnection. Resolves to a ResilientRoom (same API as openRoom's room, plus
 * onStatus, hello, retryNow, status) once the first connection is up; rejects like openRoom. opts: { name, store, timers, onStage(name), signal (AbortSignal) }.
 */
export async function openGuestRoom(code, kind = 'peer', opts = {}) {
  const store = opts.store === undefined ? seatStore(code) : opts.store;
  const room = new ResilientRoom(({ peerId, timeoutMs }) => openRoom('guest', code, kind, { peerId: kind === 'peer' ? (peerId || guestPeerId()) : undefined, timeoutMs, onStage: opts.onStage, signal: opts.signal }), { ...opts, store });
  await room.start();
  return room;
}

// ------------------------------------------------------------------ Wake Lock -----------------------------------------
let wake = null, wantWake = false, wakeHook = false;
async function acquireWake() {
  try {
    if (!wantWake || (wake && !wake.released) || typeof navigator === 'undefined' || !navigator.wakeLock?.request) return;
    if (typeof document !== 'undefined' && document.visibilityState && document.visibilityState !== 'visible') return;
    wake = await navigator.wakeLock.request('screen');
    if (!wantWake) { try { wake.release(); } catch {} wake = null; }
  } catch { /* denied (battery saver, no gesture): the game still works */ }
}
/** Keeps the screen on while in a room. Safe to call again; the lock is asked for again when the tab returns to the front. */
export function keepAwake() {
  wantWake = true;
  if (!wakeHook && typeof document !== 'undefined' && document.addEventListener) { wakeHook = true; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') acquireWake(); }); }
  return acquireWake();
}
export function release() { wantWake = false; try { wake?.release(); } catch {} wake = null; }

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
