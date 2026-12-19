// Offline checks of the online lobby layer: seat table (netsession.js), message validation, the reconnecting guest link
// (net.js ResilientRoom, with a fake clock and fake rooms), one real BroadcastChannel round trip, and lobby.js pure helpers.
// Run: node tools/test_lobby.mjs
import { LobbySession, validateClientMsg, newToken, HOLD_MS, STALE_MS, isSessionMsg, RESTORE_HOLD_MS, RESTORE_MAX_AGE_MS, RESTORE_GRACE_MS, SNAPSHOT_KEY, SNAPSHOT_INDEX_KEY, SNAPSHOT_MAX_ROOMS, listSnapshots, validateSnapshot, saveSnapshot, loadSnapshot, clearSnapshot, peekSnapshot, pickRestorable, seatOwner, restorePromptAllowed } from '../src/netsession.js';
import { ResilientRoom, openRoom, openGuestRoom, claimRoom, netConfig, HOST_ID, HEARTBEAT_MS, DEAD_MS, RETRY_MAX, RETRY_WINDOW_MS, CLAIM_DELAYS_MS } from '../src/net.js';
import { sanitizeCode, inviteLink, normSession, clockText } from '../src/lobby.js';

let n = 0, failed = 0;
function ok(cond, name) { n++; if (!cond) { failed++; console.error('FAIL: ' + name); } }
function eq(a, b, name) { const s = JSON.stringify(a) === JSON.stringify(b); n++; if (!s) { failed++; console.error(`FAIL: ${name}\n   got  ${JSON.stringify(a)}\n   want ${JSON.stringify(b)}`); } }

// ---------------------------------------------------------------- netsession ----------------------------------------
{
  let t = 1000;
  const mk = (o = {}) => new LobbySession({ code: 'ABCDE', now: () => t, hostNames: ['Host'], ...o });
  const s = mk();

  ok(/^[0-9a-f]{32}$/.test(newToken()), 'token is 128 bits hex');
  ok(newToken() !== newToken(), 'tokens differ');

  const a = s.join('p-a', 'Ann');
  eq([a.seat, a.resumed, typeof a.token], [1, false, 'string'], 'first guest takes seat 1');
  const b = s.join('p-b', 'Bao');
  eq(b.seat, 2, 'second guest takes seat 2');
  eq(s.join('p-a', 'Ann again').seat, 1, 'same peer saying hello twice keeps its seat');
  eq(s.join('p-c', 'Bao').error, undefined, 'third guest fits');
  ok(s.bySeat(3).name !== 'Bao' && s.bySeat(3).name.startsWith('Bao'), 'duplicate names get a number');
  eq(s.join('p-d', 'Dung').error, 'full', 'fourth guest refused (host holds one seat)');

  const s2 = mk(); s2.join('p-a', 'Ann');
  eq(s2.setHostNames(['H1', 'H2']), true, 'two host players fit with one guest');
  eq(s2.capacity(), 2, 'capacity follows host players');
  eq(s2.join('p-b', 'Bao').seat, 2, 'second guest fits with two host players');
  eq(s2.join('p-c', 'Cuong').error, 'full', 'third guest refused with two host players');
  eq(s2.setHostNames(['H1', 'H2', 'H3']), false, 'host players that would crowd out guests are refused');

  // start rules
  const g = mk();
  eq(g.whyNot(), 'noguests', 'no guests: cannot start');
  const ga = g.join('p1', 'Ann');
  eq(g.whyNot(), 'notready', 'guest not ready: cannot start');
  eq(g.setReady(ga.seat, true), true, 'ready accepted');
  eq(g.canStart(), true, 'ready guest: can start');
  const gb = g.join('p2', 'Bao');
  eq(g.canStart(), false, 'late guest not ready blocks start');
  g.setReady(gb.seat, true);
  g.markDisconnected('p2', t);
  eq([g.canStart(), g.whyNot()], [false, 'offline'], 'a held seat blocks start');
  eq(g.setReady(gb.seat, true), false, 'a disconnected seat cannot press ready');

  // hold and expiry (lobby)
  eq(g.tick(t + HOLD_MS - 1).length, 0, 'not expired one ms before the hold ends');
  eq(g.toPublic(t + 10000).seats[2].hold, 30, 'public view counts the hold down (seconds)');
  const exp = g.tick(t + HOLD_MS);
  eq([exp.length, exp[0]?.seat, exp[0]?.released], [1, 2, true], 'expires exactly at HOLD_MS and frees the seat in the lobby');
  eq(g.bySeat(2), null, 'expired lobby seat is empty');
  eq(g.resume(gb.token, 'p2b').error, 'badtoken', 'token of a freed lobby seat is dead');

  // resume
  const r = mk(); const ra = r.join('x1', 'Ann'); r.setReady(ra.seat, true);
  r.markDisconnected('x1', t);
  const back = r.resume(ra.token, 'x1b', t + 5000);
  eq([back.seat, back.resumed, back.oldPeerId], [1, true, 'x1'], 'right token wins the same seat back');
  eq([r.seatOf('x1b')?.seat, r.seatOf('x1')], [1, null], 'new peer id maps to the seat, the old one no longer does');
  eq(r.toPublic(t + 5000).seats[1].state, 'ready', 'ready flag survives the drop');
  eq(r.resume('0'.repeat(32), 'zz').error, 'badtoken', 'wrong token refused');
  eq(r.resume(undefined, 'zz').error, 'badtoken', 'missing token refused');

  // two peers, one token: the later one wins, the earlier one is cut off
  const w = mk(); const wa = w.join('old', 'Ann');
  const h2 = w.handle('new', { t: 'resume', token: wa.token }, t);
  eq([h2.ok, h2.rebind?.from, h2.rebind?.to, h2.close], [true, 'old', 'new', ['old']], 'second holder of the token takes the seat and the old channel is closed');
  eq(w.handle('old', { t: 'ready', v: true }, t).reason, 'noseat', 'the cut-off peer can do nothing');
  ok(h2.send.some((x) => x.to === 'old' && x.msg.t === 'kicked'), 'the cut-off peer is told');

  // mid-game: seat expires into AI, token still wins it back (lateResume)
  const m = mk(); const ma = m.join('m1', 'Ann'); m.setReady(ma.seat, true); m.lock();
  eq(m.join('m2', 'Late').error, 'started', 'no new guests once started');
  m.markDisconnected('m1', t);
  const e2 = m.tick(t + HOLD_MS);
  eq([e2[0]?.released, m.toPublic().seats[1].state], [false, 'expired'], 'mid-game expiry keeps the seat for the AI');
  const late = m.resume(ma.token, 'm1b', t + HOLD_MS + 60000);
  eq([late.seat, late.late], [1, true], 'late resume returns the seat');
  const strict = new LobbySession({ now: () => t, lateResume: false }); const sa = strict.join('q1', 'Ann'); strict.lock(); strict.markDisconnected('q1', t); strict.tick(t + HOLD_MS);
  eq(strict.resume(sa.token, 'q2').error, 'badtoken', 'without lateResume the token dies at expiry');

  // silent drop (no ping) and revival
  const st = mk(); st.join('s1', 'Ann');
  eq(st.sweepStale(t + STALE_MS).length, 0, 'not stale at the limit');
  eq(st.sweepStale(t + STALE_MS + 1).length, 1, 'stale after the limit');
  eq(st.seatOf('s1').connected, false, 'stale seat is held');
  st.touch('s1', t + STALE_MS + 500, 42);
  eq([st.seatOf('s1').connected, st.toPublic().seats[1].rtt], [true, 42], 'a frame from a held seat revives it and records the ping');

  // bye / kick
  const bk = mk(); bk.join('b1', 'Ann'); bk.join('b2', 'Bao');
  eq(bk.handle('b1', { t: 'bye' }, t).ok, true, 'bye accepted');
  eq(bk.bySeat(1), null, 'bye frees the lobby seat');
  const kk = bk.kick(2);
  eq([kk.peerId, kk.name], ['b2', 'Bao'], 'kick returns the peer to close');
  eq(bk.guestCount(), 0, 'kick frees the seat');

  // public view never carries secrets
  const pv = mk(); const pa = pv.join('peer-secret-1', 'Ann');
  const json = JSON.stringify(pv.toPublic());
  ok(!json.includes(pa.token) && !json.includes('peer-secret-1') && !/token|peerId/i.test(json), 'toPublic has no token and no peer id');
  eq(pv.toPublic().seats.length, 4, 'public view always lists four rows');
  eq(pv.toPublic().seats.map((x) => x.kind), ['host', 'guest', 'empty', 'empty'], 'rows: host, guest, empties');

  // handle(): hello gives the token only to its owner
  const hh = mk(); const hr = hh.handle('h1', { t: 'hello', name: 'Ann', extra: 'x' }, t);
  eq([hr.ok, hr.event, hr.send.length, hr.send[0].to, hr.send[0].msg.t, typeof hr.send[0].msg.token], [true, 'joined', 1, 'h1', 'welcome', 'string'], 'hello -> private welcome with the token');
  eq(hh.handle('h1', { t: 'ready', v: true }, t).changed, true, 'ready changes the view');
  eq(hh.handle('stranger', { t: 'ready', v: true }, t).reason, 'noseat', 'ready from an unseated peer refused');
  eq(hh.handle('h1', { t: 'resume', token: 'nope' }, t).send[0].msg.t, 'resumeNo', 'bad resume answers resumeNo');
  const full = mk(); for (let i = 0; i < 3; i++) full.join('f' + i, 'G' + i);
  eq(full.handle('late', { t: 'hello', name: 'X' }, t).send[0].msg.t, 'full', 'hello to a full room answers full');
  hh.lock(); eq(hh.handle('h1', { t: 'ready', v: false }, t).ok, false, 'ready is refused once the game started');

  // brute force
  const bf = mk();
  for (let i = 0; i < 5; i++) bf.handle('evil', { t: 'resume', token: 'a'.repeat(32) }, t + i * 300);
  eq(bf.handle('evil', { t: 'resume', token: 'a'.repeat(32) }, t + 5000).reason, 'banned', 'five bad resumes ban the peer');

  // rate limit
  const rl = mk(); rl.join('r1', 'Ann');
  let accepted = 0; for (let i = 0; i < 30; i++) if (rl.handle('r1', { t: 'ping', n: i }, t).ok) accepted++;
  ok(accepted >= 10 && accepted <= 12, `burst limit (accepted ${accepted})`);
  eq(rl.handle('r1', { t: 'ping', n: 99 }, t + 3000).ok, true, 'the limiter refills');

  // validateClientMsg
  const V = (m) => validateClientMsg(m);
  eq(V({ t: 'ready', v: true }).ok, true, 'ready ok');
  eq(V({ t: 'ready', v: 'yes' }).reason, 'type', 'ready needs a boolean');
  eq(V({ t: 'ready' }).ok, false, 'ready needs v');
  eq(V({ t: 'ping', n: 3, rtt: 20, junk: 1 }).msg, { t: 'ping', n: 3, rtt: 20 }, 'unknown keys dropped');
  eq(V({ t: 'ping', n: 1.5 }).ok, false, 'ping n must be an integer');
  eq(V({ t: 'ping', n: -1 }).ok, false, 'ping n must not be negative');
  eq(V({ t: 'ping', n: 1, rtt: 'x' }).ok, false, 'ping rtt must be a number');
  eq(V({ t: 'ping', n: 1, rtt: 999999 }).msg.rtt, 60000, 'ping rtt is capped');
  eq(V({ t: 'resume', token: 'x'.repeat(65) }).reason, 'long', 'token over 64 refused');
  eq(V({ t: 'resume', token: 5 }).reason, 'type', 'token must be a string');
  eq(V({ t: 'resume', token: 'bad token!' }).ok, false, 'token shape');
  eq(V({ t: 'resume' }).ok, false, 'resume needs a token');
  eq(V({ t: 'resume', token: 'ab12', name: 'z'.repeat(65) }).reason, 'long', 'long name refused');
  eq(V({ t: 'hello', name: 'A\u0007B\u202eC' }).msg.name, 'A B C', 'name cleaned');
  eq(V({ t: 'hello', name: 'x'.repeat(40) }).msg.name.length, 16, 'name clipped to 16');
  eq(V({ t: 'hello', name: 42 }).ok, false, 'name must be a string');
  eq(V({ t: 'uiRes', id: 1 }).reason, 'kind', 'foreign kinds are not owned here');
  eq(V(null).ok, false, 'null refused'); eq(V([]).ok, false, 'array refused'); eq(V('ready').ok, false, 'string refused');
  eq(V(JSON.parse('{"t":"ready","v":true,"__proto__":{"x":1}}')).msg, { t: 'ready', v: true }, '__proto__ key ignored');
  ok(isSessionMsg({ t: 'ready' }) && !isSessionMsg({ t: 'chat' }), 'isSessionMsg');
}

// ---------------------------------------------------------------- fake clock + fake rooms ----------------------------
function clock() {
  let now = 0, id = 0; const q = new Map();
  const c = {
    now: () => now,
    setTimeout: (f, ms) => { const i = ++id; q.set(i, { at: now + ms, f, iv: 0 }); return i; },
    setInterval: (f, ms) => { const i = ++id; q.set(i, { at: now + ms, f, iv: ms }); return i; },
    clearTimeout: (i) => q.delete(i), clearInterval: (i) => q.delete(i),
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        let nx = null; for (const [i, t] of q) if (t.at <= end && (nx === null || t.at < q.get(nx).at)) nx = i;
        if (nx === null) break;
        const t = q.get(nx); now = t.at; if (t.iv) t.at += t.iv; else q.delete(nx);
        t.f(); for (let k = 0; k < 6; k++) await Promise.resolve();
      }
      now = end; for (let k = 0; k < 6; k++) await Promise.resolve();
    },
  };
  return c;
}
class FakeRoom {
  constructor(script) { this.sent = []; this.msgs = new Set(); this.leaves = new Set(); this.left = false; this.script = script; this.selfId = 'fake' + Math.random().toString(36).slice(2, 6); }
  send(id, o) { if (this.left) return; this.sent.push(o); this.script?.(this, o); }
  broadcast() {} onMessage(h) { this.msgs.add(h); return () => this.msgs.delete(h); } onLeave(h) { this.leaves.add(h); return () => this.leaves.delete(h); } onJoin() { return () => {}; }
  deliver(m) { for (const h of [...this.msgs]) h(HOST_ID, m); } dropRemote() { for (const h of [...this.leaves]) h(HOST_ID); }
  leave() { this.left = true; }
}
// a host that welcomes, answers pings and resumes
const hostScript = (st) => (room, o) => {
  if (o.t === 'hello') queueMicrotask(() => room.deliver({ t: 'welcome', seat: 1, token: 'tok' + st.tokens++, resumed: false, hold: 40 }));
  if (o.t === 'resume') queueMicrotask(() => room.deliver(st.refuse ? { t: 'resumeNo', why: st.refuse } : { t: 'welcome', seat: 1, token: o.token, resumed: true, hold: 40 }));
  if (o.t === 'ping' && !st.mute) queueMicrotask(() => room.deliver({ t: 'pong', n: o.n }));
};
function memStore() { let v = null; return { load: () => v && { ...v }, save: (o) => { v = { ...o }; }, clear: () => { v = null; }, get v() { return v; } }; }

{
  const ck = clock(), host = { tokens: 1 }, rooms = []; let failNext = 0;
  const store = memStore();
  const rr = new ResilientRoom(async () => { if (failNext > 0) { failNext--; throw new Error('notfound'); } const r = new FakeRoom(hostScript(host)); rooms.push(r); return r; }, { store, name: 'Ann', timers: ck });
  const seen = []; rr.onStatus((s) => seen.push(s.state + ':' + s.attempt));
  const got = []; rr.onMessage((id, m) => got.push(m.t));
  await rr.start();
  eq(rr.state, 'connected', 'start: connected');
  rr.hello('Ann'); await ck.advance(0);
  eq([rr.hasToken, rr.seat, store.v?.token], [true, 1, 'tok1'], 'welcome stores token and seat');
  eq(rooms[0].sent[0], { t: 'hello', name: 'Ann' }, 'first contact sends hello');
  ok(got.includes('welcome'), 'welcome reaches the app');

  await ck.advance(HEARTBEAT_MS + 100);
  ok(rooms[0].sent.some((o) => o.t === 'ping'), 'heartbeat ping sent');
  ok(rr.status().rtt !== null, 'pong gives a ping value');
  ok(!got.includes('pong'), 'pong never reaches the app');

  // silent host: dead after DEAD_MS
  host.mute = true; failNext = 2;
  for (let i = 0; i < 3000 && rr.state === 'connected'; i++) await ck.advance(10);
  eq(rr.state, 'reconnecting', 'silence longer than DEAD_MS starts reconnecting');
  eq(rr.status().attempt, 1, 'first attempt is scheduled');
  ok(rooms[0].left, 'the dead room is closed');
  host.mute = false;
  await ck.advance(1000); eq([rr.state, rr.status().trying], ['reconnecting', false], 'attempt 1 failed, waiting again');
  eq(rr.status().attempt, 2, 'attempt 2 scheduled (backoff 2 s)');
  await ck.advance(1900); eq(rr.status().attempt, 2, 'still waiting before 2 s');
  await ck.advance(200); eq(rr.status().attempt, 3, 'attempt 3 scheduled after the second failure (backoff 4 s)');
  await ck.advance(4100);
  const re = rooms[rooms.length - 1];
  eq(re.sent[0].t, 'resume', 'reconnect sends resume, not hello');
  eq(re.sent[0].token, 'tok1', 'resume carries the stored token');
  eq([rr.state, rr.seat], ['connected', 1], 'welcome after resume: connected on the same seat');
  ok(seen.includes('reconnecting:1') && seen.includes('connected:0'), 'status events fired');

  // simulateDrop on the fake: leave event from the room
  rooms[rooms.length - 1].dropRemote();
  eq(rr.state, 'reconnecting', 'a closed channel starts reconnecting at once');
  await ck.advance(1100); eq(rr.state, 'connected', 'and recovers after the first backoff');

  // host refuses the seat: stop retrying
  host.refuse = 'expired'; rooms[rooms.length - 1].dropRemote();
  let leftFired = 0; rr.onLeave(() => leftFired++);
  await ck.advance(1100);
  eq([rr.state, rr.reason, rr.hasToken], ['lost', 'expired', false], 'resumeNo ends the retries and drops the token');
  eq(leftFired, 1, 'onLeave fires once when the link is lost');
  const before = rooms.length; await ck.advance(30000); eq(rooms.length, before, 'no more attempts after resumeNo');
  eq(store.v, null, 'seat memory cleared');
  host.refuse = null;
  eq(rr.retryNow(), true, 'Retry works from lost');
  await ck.advance(50);
  eq(rooms[rooms.length - 1].sent[0].t, 'hello', 'without a token the retry joins fresh with hello');
  eq(rr.state, 'connected', 'fresh join connected');

  // give up after the window
  failNext = 99; rooms[rooms.length - 1].dropRemote();
  await ck.advance(RETRY_WINDOW_MS - 20000); eq(rr.state, 'reconnecting', 'still trying before the 3 minute window ends');
  await ck.advance(30000);
  eq(rr.state, 'lost', 'gives up after the 3 minute window');
  ok(rr.status().attempt <= RETRY_MAX, 'attempts are bounded');
  failNext = 0; rr.retryNow(); await ck.advance(100);
  eq(rr.state, 'connected', 'manual retry after giving up reconnects');

  // leave and kicked
  rr.leave(); eq([rr.state, rooms[rooms.length - 1].sent.at(-1).t], ['closed', 'bye'], 'leave tells the host and closes');
  eq(rr.send(HOST_ID, { t: 'x' }), false, 'no sending after leave');

  const ck2 = clock(), host2 = { tokens: 1 }, rooms2 = [];
  const k = new ResilientRoom(async () => { const r = new FakeRoom(hostScript(host2)); rooms2.push(r); return r; }, { store: memStore(), timers: ck2 });
  await k.start(); k.hello('Bao'); await ck2.advance(0);
  rooms2[0].deliver({ t: 'kicked', why: 'host' }); await ck2.advance(0);
  eq([k.state, k.reason], ['closed', 'kicked'], 'kicked closes for good');
  await ck2.advance(20000); eq(rooms2.length, 1, 'no reconnect after kicked');

  // a stored token (page reload) resumes on hello()
  const ck3 = clock(), host3 = { tokens: 1 }, rooms3 = [], st3 = memStore(); st3.save({ token: 'savedtoken', peerId: 'paperring1g-aa', name: 'Ann' });
  const z = new ResilientRoom(async ({ peerId }) => { const r = new FakeRoom(hostScript(host3)); r.askedId = peerId; rooms3.push(r); return r; }, { store: st3, timers: ck3 });
  await z.start(); z.hello('Ann'); await ck3.advance(0);
  eq([rooms3[0].askedId, rooms3[0].sent[0].t, z.state], ['paperring1g-aa', 'resume', 'connected'], 'reload: asks for the old peer id and resumes with the stored token');

  // no answer to resume within 8 s counts as a dead link
  const ck4 = clock(), rooms4 = [];
  const q4 = new ResilientRoom(async () => { const r = new FakeRoom(() => {}); rooms4.push(r); return r; }, { store: Object.assign(memStore(), { v0: 1 }), timers: ck4 });
  q4.token = 'tt'; await q4.start(); q4.hello('Ann'); await ck4.advance(8100);
  eq(q4.state, 'reconnecting', 'a resume without any reply starts a new round');
}

// ---------------------------------------------------------------- real BroadcastChannel round trip ------------------
{
  const code = 'TEST' + (2 + Math.floor(Math.random() * 8));
  const hostRoom = await openRoom('host', code, 'local');
  const sess = new LobbySession({ code, hostNames: ['Host'] });
  const log = [];
  const apply = (from, res) => { for (const x of res.send) hostRoom.send(x.to, x.msg); if (res.rebind) log.push('rebind'); };
  hostRoom.onMessage((from, m) => { if (m.t === 'hello' || m.t === 'resume' || m.t === 'ready' || m.t === 'bye') apply(from, sess.handle(from, m)); });
  hostRoom.onPing((from, m) => sess.handle(from, m));
  hostRoom.onLeave((id) => { sess.markDisconnected(id); log.push('left'); });
  const wait = async (f, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 25)); } return false; };

  const store = memStore();
  const guest = await openGuestRoom(code, 'local', { store });
  guest.hello('Ann');
  ok(await wait(() => guest.hasToken), 'local: guest got its token');
  eq(sess.toPublic().seats[1].name, 'Ann', 'local: host seated the guest');
  guest.send(HOST_ID, { t: 'ready', v: true });
  ok(await wait(() => sess.toPublic().canStart), 'local: ready makes the room startable');

  guest.simulateDrop();
  ok(await wait(() => log.includes('left')), 'local: host saw the drop');
  eq(sess.toPublic().seats[1].state, 'disconnected', 'local: seat is held');
  ok(await wait(() => guest.state === 'connected', 5000), 'local: guest reconnects by itself');
  eq([sess.toPublic().seats[1].state, sess.toPublic().seats[1].name, sess.toPublic().canStart], ['ready', 'Ann', true], 'local: same seat, still ready, startable again');
  ok(log.includes('rebind'), 'local: host was told the seat moved to the new connection');

  const spoof = await openRoom('guest', code, 'local');
  spoof.send(HOST_ID, { t: 'resume', token: 'f'.repeat(32) });
  let no = null; spoof.onMessage((id, m) => { no = m; });
  ok(await wait(() => no?.t === 'resumeNo'), 'local: a stranger with a wrong token is refused');
  spoof.leave();

  guest.leave(); ok(await wait(() => sess.toPublic().seats[1].kind === 'empty'), 'local: bye frees the seat');
  hostRoom.leave();
}

// ---------------------------------------------------------------- host reload: snapshot, claim, reopen ----------------
{
  let t = 5000;
  const base = () => new LobbySession({ code: 'K7M2P', now: () => t, hostNames: ['Quân'] });
  const s = base(); const a = s.join('pa', 'Ann'), b = s.join('pb', 'Bao'); s.setReady(a.seat, true);
  const snap = s.serialize(t);
  const json = JSON.stringify(snap);
  ok(!/peerId|"pa"|"pb"/.test(json), 'snapshot has no peer id');
  eq(Object.keys(snap).sort(), ['code', 'hold', 'hostNames', 'hostRaces', 'savedAt', 'seats', 'started', 'v'], 'snapshot has only the planned fields');
  eq(snap.seats.map((x) => [x.seat, x.name, x.ready, x.connected]), [[1, 'Ann', true, false], [2, 'Bao', false, false]], 'snapshot seats');
  ok(snap.seats[0].token === a.token, 'snapshot keeps the token so the guest can resume');

  const r = LobbySession.restore(JSON.parse(json), t + 4000, { now: () => t + 4000 });
  ok(r !== null, 'restore accepts a fresh snapshot');
  eq(r.toPublic(t + 4000).seats.map((x) => [x.kind, x.state]), [['host', 'ready'], ['guest', 'disconnected'], ['guest', 'disconnected'], ['empty', 'empty']], 'restored guests are held');
  eq(r.toPublic(t + 4000).seats[1].hold, RESTORE_HOLD_MS / 1000 - 4, 'held until savedAt + 180 s (the restore screen counts the same clock)');
  eq(r.tick(t + RESTORE_HOLD_MS - 1).length, 0, 'seat still held one ms before savedAt + RESTORE_HOLD_MS');
  const late = LobbySession.restore(JSON.parse(json), t + 150000, { now: () => t + 150000 });
  eq(late.toPublic(t + 150000).seats[1].hold, 30, 'restored 150 s after the save: 30 s left, like the screen (no fresh 180 s)');
  const lateAll = LobbySession.restore(JSON.parse(json), t + 179000, { now: () => t + 179000 });
  eq(lateAll.toPublic(t + 179000).seats[1].hold, RESTORE_GRACE_MS / 1000, 'restored at the very end: a short grace so a guest mid-resume still lands');
  eq(lateAll.resume(a.token, 'x1', t + 179500).resumed, true, 'grace: a guest resuming inside it gets the seat');
  eq(r.seatOf('pa'), null, 'restored seats have no peer id');
  const rr2 = LobbySession.restore(JSON.parse(json), t + 4000, { now: () => t + 4000 });
  const back = rr2.resume(a.token, 'new-a', t + 60000);
  eq([back.seat, back.resumed, rr2.seatOf('new-a')?.name, back.oldPeerId], [1, true, 'Ann', null], 'old token takes the same seat on the reopened room');
  eq(rr2.resume('f'.repeat(32), 'new-x').error, 'badtoken', 'unknown token still refused after restore');
  const ex = r.tick(t + RESTORE_HOLD_MS);
  eq([ex.length, ex[0]?.released], [2, true], 'both seats expire exactly at savedAt + RESTORE_HOLD_MS (lobby: released)');
  const hostAfter = LobbySession.restore(JSON.parse(json), t, { now: () => t }); 
  eq(hostAfter.handle('znew', { t: 'resume', token: a.token }, t + 1).send[0].msg.t, 'welcome', 'handle(): resume right after restore is welcomed');
  eq(hostAfter.handle('zz2', { t: 'hello', name: 'Late' }, t + 1).ok, true, 'a new guest can still take the empty seat');

  // mid-game snapshot keeps started + expired seats
  const g = base(); const ga = g.join('ga', 'Ann'); g.join('gb', 'Bao'); g.lock(); g.markDisconnected('gb', t); g.tick(t + HOLD_MS);
  const gs = g.serialize(t + HOLD_MS);
  const gr = LobbySession.restore(gs, t + HOLD_MS + 1000, { now: () => t + HOLD_MS + 1000 });
  eq([gr.started, gr.toPublic().seats.map((x) => x.state).join()], [true, 'ready,disconnected,expired,empty'], 'started flag and expired seats survive');
  eq(gr.join('late', 'New').error, 'started', 'restored running game accepts no new guests');
  eq(gr.resume(ga.token, 'again').resumed, true, 'running game: guest resumes after restore');

  // refusals
  const old = LobbySession.restore(snap, t + RESTORE_MAX_AGE_MS + 1);
  eq(old, null, 'snapshot older than RESTORE_MAX_AGE_MS refused');
  ok(LobbySession.restore(snap, t + RESTORE_MAX_AGE_MS) !== null, 'exactly at the age limit is still accepted');
  eq(LobbySession.restore(snap, t - 120000), null, 'snapshot from the future refused');
  const bads = {
    'null': null, 'string': 'x', 'array': [], 'no version': { ...snap, v: undefined }, 'bad version': { ...snap, v: 3 },
    'bad code': { ...snap, code: 'abc' }, 'code with banned letter': { ...snap, code: 'ABCD0' }, 'long code': { ...snap, code: 'ABCDEF' },
    'savedAt string': { ...snap, savedAt: '5000' }, 'hold tiny': { ...snap, hold: 5 }, 'started not boolean': { ...snap, started: 1 },
    'no host names': { ...snap, hostNames: [] }, 'host name type': { ...snap, hostNames: [5] }, 'host name long': { ...snap, hostNames: ['x'.repeat(65)] },
    'seats not array': { ...snap, seats: {} }, 'too many seats': { ...snap, seats: [1, 2, 3, 4].map((i) => ({ ...snap.seats[0], seat: i })) },
    'seat 0': { ...snap, seats: [{ ...snap.seats[0], seat: 0 }] }, 'seat 4': { ...snap, seats: [{ ...snap.seats[0], seat: 4 }] }, 'seat float': { ...snap, seats: [{ ...snap.seats[0], seat: 1.5 }] },
    'duplicate seat': { ...snap, seats: [snap.seats[0], { ...snap.seats[1], seat: 1 }] },
    'seat name long': { ...snap, seats: [{ ...snap.seats[0], name: 'y'.repeat(65) }] }, 'seat name empty': { ...snap, seats: [{ ...snap.seats[0], name: '   ' }] },
    'token type': { ...snap, seats: [{ ...snap.seats[0], token: 5 }] }, 'token long': { ...snap, seats: [{ ...snap.seats[0], token: 'a'.repeat(65) }] }, 'token chars': { ...snap, seats: [{ ...snap.seats[0], token: 'bad token!' }] },
    'live seat no token': { ...snap, seats: [{ ...snap.seats[0], token: null }] }, 'ready type': { ...snap, seats: [{ ...snap.seats[0], ready: 'yes' }] }, 'expired missing': { ...snap, seats: [{ ...snap.seats[0], expired: undefined }] },
    'seat not object': { ...snap, seats: ['x'] }, 'too many people': { ...snap, hostNames: ['a', 'b', 'c'], seats: snap.seats },
  };
  for (const [k, v] of Object.entries(bads)) eq(LobbySession.restore(v, t + 1000), null, 'restore refuses: ' + k);
  eq(validateSnapshot({ ...snap, extra: { evil: 1 }, seats: snap.seats.map((x) => ({ ...x, junk: 1 })) }, t + 1000).seats[0].junk, undefined, 'unknown keys are dropped by validateSnapshot');

  // storage helpers
  const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, m }; };
  const st = mem();
  eq(loadSnapshot(st), null, 'nothing stored yet');
  eq(saveSnapshot(st, snap), true, 'save');
  ok(st.m.has(SNAPSHOT_KEY + '.K7M2P') && SNAPSHOT_KEY === 'paperring.hostRoom' && !st.m.has(SNAPSHOT_KEY), 'stored under paperring.hostRoom.<code>, not the old single key');
  eq(JSON.parse(st.m.get(SNAPSHOT_INDEX_KEY)), ['K7M2P'], 'index lists the code');
  eq(loadSnapshot(st), snap, 'load returns what was saved');
  eq(loadSnapshot(st, 'K7M2P'), snap, 'load by code');
  eq(loadSnapshot(st, 'ZZ9XX'), null, 'load of another code: null');
  ok(LobbySession.restore(loadSnapshot(st), t + 1000) !== null, 'saved snapshot restores');
  eq(clearSnapshot(st), true, 'clear'); eq([loadSnapshot(st), st.m.size], [null, 0], 'cleared, nothing left behind');
  st.setItem(SNAPSHOT_KEY, '{not json'); eq(loadSnapshot(st), null, 'old slot: corrupt JSON gives null');
  eq(st.m.has(SNAPSHOT_KEY), false, 'old slot: corrupt value removed');
  st.setItem(SNAPSHOT_KEY, '[1,2]'); eq(loadSnapshot(st), null, 'old slot: non-object gives null');
  st.setItem(SNAPSHOT_KEY, 'x'.repeat(9000)); eq(loadSnapshot(st), null, 'old slot: oversized value gives null');
  st.setItem(SNAPSHOT_KEY + '.K7M2P', '{not json'); st.setItem(SNAPSHOT_INDEX_KEY, '["K7M2P"]'); eq([loadSnapshot(st), st.m.has(SNAPSHOT_KEY + '.K7M2P')], [null, false], 'corrupt room entry gives null and is dropped');
  clearSnapshot(st);
  // old single slot: read once, then moved under its code
  const old1 = mem(); old1.setItem(SNAPSHOT_KEY, JSON.stringify(snap));
  eq(loadSnapshot(old1), snap, 'migration: the old slot is still readable');
  eq([old1.m.has(SNAPSHOT_KEY), old1.m.has(SNAPSHOT_KEY + '.K7M2P'), JSON.parse(old1.m.get(SNAPSHOT_INDEX_KEY))], [false, true, ['K7M2P']], 'migration: moved to the per-room key');
  // two host tabs: two rooms side by side, none overwrites the other
  const two = mem(), snapB = { ...snap, code: 'W4N8H', savedAt: t + 5000, hostNames: ['Bo'] };
  saveSnapshot(two, snap); saveSnapshot(two, snapB);
  eq(listSnapshots(two).map((x) => x.code), ['W4N8H', 'K7M2P'], 'two rooms are both kept, newest first');
  eq(loadSnapshot(two, 'K7M2P').hostNames, ['Quân'], 'room A is intact');
  eq(loadSnapshot(two, null, t + 6000).code, 'W4N8H', 'no code: the newest valid one');
  eq(loadSnapshot(two, null, t + 5000 + RESTORE_MAX_AGE_MS + 1)?.code, 'W4N8H', 'all expired: newest raw one (the caller discards it)');
  saveSnapshot(two, { ...snap, savedAt: t + 9000 }); eq(listSnapshots(two).map((x) => x.code), ['K7M2P', 'W4N8H'], 'saving again moves a room to the front, no duplicate');
  eq(clearSnapshot(two, 'W4N8H'), true, 'clear one room'); eq([listSnapshots(two).map((x) => x.code), loadSnapshot(two, 'W4N8H')], [['K7M2P'], null], 'only that room is gone');
  eq(clearSnapshot(two, 'bad!'), false, 'clear with a bad code is refused');
  const many = mem(); const codes = ['AAAAA', 'BBBBB', 'CCCCC', 'DDDDD', 'EEEEE', 'FFFFF', 'GGGGG', 'HHHHH'];
  for (const [i2, c] of codes.entries()) saveSnapshot(many, { ...snap, code: c, savedAt: t + i2 });
  eq(listSnapshots(many).length, SNAPSHOT_MAX_ROOMS, 'at most SNAPSHOT_MAX_ROOMS rooms kept');
  ok(![...many.m.keys()].some((k) => k.endsWith('.AAAAA')), 'the oldest room entry is removed, not left behind');
  eq(saveSnapshot(mem(), { ...snap, code: 'bad' }), false, 'save refuses a snapshot without a valid code');
  const boom = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('quota'); }, removeItem() { throw new Error('denied'); } };
  eq([saveSnapshot(boom, snap), loadSnapshot(boom), clearSnapshot(boom), listSnapshots(boom)], [false, null, false, []], 'a storage that throws never throws out');
  eq([saveSnapshot(null, snap), loadSnapshot(undefined), listSnapshots(null), clearSnapshot(null)], [false, null, [], false], 'missing storage (blocked by the browser) is harmless');
  // which room the reloaded tab offers (the pure part of main.js offerRestore)
  {
    const A = snap, B = { ...snap, code: 'W4N8H', savedAt: t + 5000 }, X = { ...snap, code: 'Q2Q2Q', savedAt: t - RESTORE_MAX_AGE_MS - 99 };
    const live = (set) => async (c) => set.has(c);
    let pr = await pickRestorable([B, A], live(new Set()), t + 6000); eq([pr.snap.code, pr.peek.code, pr.stale], ['W4N8H', 'W4N8H', []], 'offer: the newest room');
    pr = await pickRestorable([B, A], live(new Set(['W4N8H'])), t + 6000); eq([pr.snap.code, pr.stale], ['K7M2P', []], 'offer: a room another tab is hosting is skipped, the other one is offered');
    pr = await pickRestorable([B, A], live(new Set(['W4N8H', 'K7M2P'])), t + 6000); eq([pr.snap, pr.peek], [null, null], 'offer: every room live elsewhere: nothing');
    pr = await pickRestorable([X, B], live(new Set()), t + 6000); eq([pr.snap.code, pr.stale], ['W4N8H', ['Q2Q2Q']], 'offer: an expired room is reported for discarding, the next one is offered');
    pr = await pickRestorable([], live(new Set())); eq([pr.snap, pr.stale], [null, []], 'offer: nothing stored');
  }
  eq(peekSnapshot(snap, t + 30000), { code: 'K7M2P', left: 150, guests: 2, started: false }, 'peek: code, seconds left, guests');
  eq(peekSnapshot(snap, t + RESTORE_HOLD_MS + 5000).left, 0, 'peek: hold over -> 0 seconds');
  eq(peekSnapshot({ ...snap, v: 9 }, t), null, 'peek: bad snapshot -> null');
  eq([clockText(125), clockText(5), clockText(0), clockText(-3)], ['2:05', '0:05', '0:00', '0:00'], 'chip countdown text');

  // claiming the old room id
  const waits = [], stats = [];
  let tries = 0;
  const room = await claimRoom(async () => { tries++; if (tries < 4) throw new Error('taken'); return { ok: 1 }; }, { sleep: async (ms) => { waits.push(ms); }, onStatus: (x) => stats.push(x.state + (x.attempt ?? '')) });
  eq([room.ok, tries, waits], [1, 4, [1000, 2000, 3000]], 'claim retries "taken" with 1, 2, 3 s waits');
  eq(stats, ['claiming1', 'claiming2', 'claiming3', 'claimed3'], 'claim reports claiming then claimed');
  let err = null, w2 = 0; try { await claimRoom(async () => { throw new Error('taken'); }, { sleep: async (ms) => { w2 += ms; } }); } catch (e) { err = e; }
  eq([err?.message, err?.claimFailed, w2], ['taken', true, CLAIM_DELAYS_MS.reduce((a, b) => a + b, 0)], 'claim gives up after about 20 s with a clear error');
  ok(w2 >= 18000 && w2 <= 22000, 'claim window is about 20 s');
  let other = null; try { await claimRoom(async () => { throw new Error('timeout'); }, { sleep: async () => {} }); } catch (e) { other = e; }
  eq([other?.message, other?.claimFailed], ['timeout', undefined], 'other errors are not retried');
  ok(RETRY_WINDOW_MS === 180000, 'guest window is 180 s');
}

// guest status reason for a reload: host away, then reconnect within 180 s
{
  const ck = clock(), host = { tokens: 1 }, rooms = []; let down = true;
  const rr = new ResilientRoom(async () => { if (down) throw new Error('notfound'); const r = new FakeRoom(hostScript(host)); rooms.push(r); return r; }, { store: memStore(), name: 'Ann', timers: ck });
  down = false; await rr.start(); rr.hello('Ann'); await ck.advance(0);
  down = true; rooms[0].dropRemote();
  eq([rr.state, rr.status().reason, rr.status().left], ['reconnecting', 'closed', 180], 'host gone: reconnecting for 180 s');
  await ck.advance(150000);
  eq([rr.state, rr.status().left], ['reconnecting', 30], 'still trying 150 s later');
  ok(rr.status().attempt < RETRY_MAX, 'attempts remain');
  down = false; await ck.advance(9000);
  eq([rr.state, rr.seat], ['connected', 1], 'host back at 150 s: guest resumes the same seat');
  eq(rooms[rooms.length - 1].sent[0].t, 'resume', 'with resume');
}

// BroadcastChannel: host reloads (closes), guest keeps looking, host reopens the same code from a snapshot
{
  const code = 'QRS' + (2 + Math.floor(Math.random() * 8)) + 'K';
  const wait = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 25)); } return false; };
  const wire = (room, sess) => {
    room.onMessage((from, m) => { if (isSessionMsg(m)) { const res = sess.handle(from, m); for (const x of res.send) room.send(x.to, x.msg); } });
    room.onPing((from, m) => sess.handle(from, m));
    room.onLeave((id) => sess.markDisconnected(id));
  };
  const room1 = await openRoom('host', code, 'local');
  const sess1 = new LobbySession({ code, hostNames: ['Host'] }); wire(room1, sess1);
  const guest = await openGuestRoom(code, 'local', { store: memStore() });
  const states = []; guest.onStatus((s) => states.push(s.state));
  guest.hello('Ann');
  ok(await wait(() => guest.hasToken), 'reload: guest seated');
  guest.send(HOST_ID, { t: 'ready', v: true });
  ok(await wait(() => sess1.canStart()), 'reload: guest ready');
  const snap = sess1.serialize();
  const seatBefore = guest.seat, tokenBefore = guest.token;
  room1.leave();   // the host page is gone
  ok(await wait(() => guest.state === 'reconnecting'), 'reload: guest sees the host leave and keeps trying');
  eq(guest.status().left > 170, true, 'reload: about 180 s left on the guest clock');
  await new Promise((r) => setTimeout(r, 1500));   // at least one guest attempt finds nobody
  const room2 = await openRoom('host', code, 'local', { claim: true });
  const sess2 = LobbySession.restore(snap, Date.now()); wire(room2, sess2);
  ok(sess2 !== null && sess2.toPublic().seats[1].state === 'disconnected', 'reload: restored session holds the seat');
  ok(await wait(() => guest.state === 'connected', 10000), 'reload: guest reconnects to the reopened room');
  eq(states.includes('lost'), false, 'reload: guest never reached lost');
  eq([guest.seat, guest.token === tokenBefore, seatBefore], [1, true, 1], 'reload: same seat and token');
  eq([sess2.toPublic().seats[1].name, sess2.toPublic().seats[1].state, sess2.toPublic().canStart], ['Ann', 'ready', true], 'reload: seat back, still ready, room startable');
  guest.leave(); room2.leave();
}

// ---------------------------------------------------------------- lobby.js pure helpers ------------------------------
{
  eq(sanitizeCode('abc-de'), 'ABCDE', 'code: upper case, dash dropped');
  eq(sanitizeCode(' a b c d e f g'), 'ABCDE', 'code: spaces and extra characters dropped');
  eq(sanitizeCode('ab0Il1'), 'AB', 'code: look-alike characters not in the alphabet are dropped');
  eq(sanitizeCode('https://x.test/?lang=vi&join=ZZ9XX&seed=3'), 'ZZ9XX', 'code: a pasted invite link gives its code');
  eq(sanitizeCode(null), '', 'code: null');
  eq(inviteLink('http://h/game/?lang=en&seed=5&auto=1&join=OLD11#x', 'ABCDE'), 'http://h/game/?lang=en&seed=5&join=ABCDE', 'invite link keeps other parameters, drops auto and the old join');
  eq(inviteLink('http://h/?net=local', 'ABCDE'), 'http://h/?net=local&join=ABCDE', 'invite link keeps net=local');
  const ns = normSession({ seats: [{ kind: 'guest', name: '<img onerror=x>'.repeat(5), state: 'weird', rtt: 'x', hold: 5000, seat: 'a' }], canStart: 1, why: 'zzz' });
  eq([ns.seats.length, ns.seats[0].name.length, ns.seats[0].state, ns.seats[0].rtt, ns.seats[0].hold, ns.seats[0].seat, ns.why], [4, 16, 'joined', null, 999, null, null], 'network session is clamped to known fields and ranges');
}


// ---------------------------------------------------------------- L2: host reload, seat owners and the restore prompt ---------
{
  let t = 5000; const mk = () => new LobbySession({ code: 'ABCDE', now: () => t, hostNames: ['Host'] });
  const s = mk(); const a = s.join('p-a', 'Ann'); s.join('p-b', 'Bao'); s.started = true;
  const snap = s.serialize(); const r = LobbySession.restore(snap, t);
  eq(r.guests().map((g) => seatOwner(g)), ['seat:1', 'seat:2'], 'seatOwner: restored table, nobody back yet -> seat:N');
  const res = r.handle('p-new', { t: 'resume', token: a.token }, t);
  ok(res.ok && res.event === 'resumed', 'restored table: the guest resumes with its token');
  eq(res.rebind, { seat: 1, from: null, to: 'p-new' }, 'resume on a restored table still asks the host to rebind the seat (no old peer id)');
  ok(!res.close, 'restored table: nothing to close (no old connection)');
  eq(r.guests().map((g) => seatOwner(g)), ['p-new', 'seat:2'], 'seatOwner: the connected guest is its peer id, the absent one stays seat:N');
  const live = mk(); const la = live.join('p-old', 'Ann'); const r2 = live.handle('p-nu', { t: 'resume', token: la.token }, t);
  eq(r2.rebind, { seat: 1, from: 'p-old', to: 'p-nu' }, 'resume while the old peer id is known: rebind from it, close it');
  eq(r2.close, ['p-old'], 'old connection is closed');
  eq([seatOwner(null), seatOwner({ seat: 2, expired: true, connected: false, peerId: null }), seatOwner({ seat: 2, expired: false, connected: false, peerId: 'x' })], ['local', 'local', 'seat:2'], 'seatOwner: no guest or expired = host device; disconnected = seat:N');
  eq([restorePromptAllowed('?net=local'), restorePromptAllowed('?net=local&join=ABCDE'), restorePromptAllowed('?join=zz'), restorePromptAllowed('?auto&players=1'), restorePromptAllowed('', true), restorePromptAllowed('')], [true, false, false, false, false, true], 'restore prompt: not for an invite link, a bot run or a tab that already has a room');
}

// netConfig: ?signal and ?turn are kept per tab (sessionStorage), never in localStorage, and an old localStorage value is ignored
{
  const mkStore = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), has: (k) => m.has(k) }; };
  const ls = mkStore({ 'paperring.signal': 'evil.example.com', 'paperring.turn': 'turn:evil:3478|a|b' }), ss = mkStore();
  const keep = [Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')];
  Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true }); Object.defineProperty(globalThis, 'sessionStorage', { value: ss, configurable: true });
  eq([netConfig('').signal, netConfig('').turn.length, ls.has('paperring.signal')], ['', 0, false], 'netConfig: an old localStorage value is ignored and removed');
  eq(netConfig('?signal=my.example.com:9000/app').peer?.host, 'my.example.com', 'netConfig: ?signal is used');
  eq([ls.has('paperring.signal'), ss.getItem('paperring.signal')], [false, 'my.example.com:9000/app'], 'netConfig: ?signal goes to sessionStorage only');
  eq(netConfig('').peer?.host, 'my.example.com', 'netConfig: kept for this tab after a reload');
  eq(netConfig('?signal=off').peer, null, 'netConfig: ?signal=off forgets it');
  eq(netConfig('').peer, null, 'netConfig: forgotten stays forgotten');
  eq(netConfig('?turn=turn:r.example.com:3478|u|p').turn.length, 1, 'netConfig: ?turn is used');
  eq([ls.has('paperring.turn'), netConfig('').turn.length, netConfig('?turn=').turn.length, netConfig('').turn.length], [false, 1, 0, 0], 'netConfig: ?turn per tab; empty forgets');
  for (const [i, d] of [['localStorage', keep[0]], ['sessionStorage', keep[1]]]) { if (d) Object.defineProperty(globalThis, i, d); else delete globalThis[i]; }
}

// guest join (BroadcastChannel): onStage, cancel by AbortSignal (room left, no answer), and the 'notfound' time limit
{
  const code = 'STG' + (2 + Math.floor(Math.random() * 8)) + 'M', stages = [];
  const ac = new AbortController();
  const p = openRoom('guest', code, 'local', { signal: ac.signal, onStage: (x) => stages.push(x) });
  ac.abort();
  let e = null; try { await p; } catch (x) { e = x; }
  eq([e?.message, stages], ['cancelled', ['find']], 'join: abort rejects with cancelled');
  const ac2 = new AbortController(); ac2.abort(); e = null;
  try { await openRoom('guest', code, 'local', { signal: ac2.signal }); } catch (x) { e = x; }
  eq(e?.message, 'cancelled', 'join: an already aborted signal rejects at once');
  e = null; try { await openGuestRoom(code, 'local', { signal: ac2.signal, store: null }); } catch (x) { e = x; }
  eq(e?.message, 'cancelled', 'openGuestRoom passes the signal down');
  e = null; try { await openRoom('guest', code, 'local', { timeoutMs: 300 }); } catch (x) { e = x; }
  eq(e?.message, 'notfound', 'join: nobody there -> notfound');
}

console.log(failed ? `${failed} FAILED of ${n}` : `all checks passed (${n})`);
process.exit(failed ? 1 : 0);
