// Node test of src/sequence.js (shared sequences: wait for every connected seat, a dropped seat, the cap, odd ids, spam, message checks).
import { SeqTracker, HOST, seqCapMs, validateSeq, validateSeqDone, validateSeqWait, validateSeqEnd, SEQ_TEXT_MAX_MS, SEQ_FILM_EXTRA_MS, SEQ_TEXT_MAX, SEQ_TITLE_MAX } from '../src/sequence.js';
import { filmLengthMs, filmGate } from '../src/films/index.js';
import { rateLimiter } from '../src/net.js';

let n = 0, failed = 0;
const ok = (c, name) => { n++; if (!c) { failed++; console.log('FAIL ' + name); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), `${name}: got ${JSON.stringify(a)} want ${JSON.stringify(b)}`);

// ---- waits for every connected seat
{
  const t = new SeqTracker();
  const id = t.begin({ kind: 'story', members: [HOST, 'p1', 'p2'], capMs: 60000, now: 1000 });
  eq(id, 1, 'first id'); eq(t.count, 3, 'three to wait for');
  let r = t.done('p1', id); ok(r.ok && r.changed && !r.finished, 'p1 done, not finished'); eq(t.count, 2, 'two left');
  r = t.done(HOST, id); ok(r.ok && !r.finished, 'host done, a guest is still to come');
  r = t.done('p2', id); ok(r.ok && r.finished, 'last one finishes it');
  const id2 = t.begin({ kind: 'film', members: [HOST], capMs: 10000, now: 5000 });
  eq(id2, 2, 'ids count up');
  ok(t.done(HOST, id2).finished, 'host alone: done at once');
}
// ---- duplicates, unknown senders, old and invented ids
{
  const t = new SeqTracker(); const id = t.begin({ kind: 'story', members: [HOST, 'p1'], capMs: 5000, now: 0 });
  ok(t.done('p1', id).ok, 'first answer counts');
  const again = t.done('p1', id); ok(!again.ok && !again.changed && !again.finished, 'a repeat is dropped');
  ok(!t.done('stranger', id).ok, 'a sender that is not a member is dropped');
  ok(!t.done(HOST, id + 5).ok, 'an id that was never announced is dropped');
  ok(!t.done(HOST, 0).ok && !t.done(HOST, -1).ok && !t.done(HOST, 1.5).ok && !t.done(HOST, NaN).ok, 'weird ids are dropped');
  eq(t.count, 1, 'only the host is still to come');
  ok(t.done(HOST, id).finished, 'host closes it');
  ok(!t.done(HOST, id).ok, 'a late answer to a finished sequence is dropped');
  const old = id; t.end(); const id2 = t.begin({ kind: 'story', members: [HOST, 'p1'], capMs: 5000, now: 0 });
  ok(!t.done('p1', old).ok, 'the answer to the previous sequence does not count for the new one'); ok(t.done('p1', id2).ok, 'the new id counts');
}
// ---- a seat that drops is not waited for; one that comes back is not added again
{
  const t = new SeqTracker(); const id = t.begin({ kind: 'film', members: [HOST, 'p1', 'p2'], capMs: 20000, now: 0 });
  let r = t.drop('p1'); ok(r.changed && !r.finished, 'p1 dropped'); eq(t.count, 2, 'two left');
  ok(!t.drop('p1').changed, 'dropping twice changes nothing');
  r = t.sync([HOST, 'p2']); ok(!r.changed, 'sync with the same seats: no change');
  r = t.sync([]); ok(r.changed && !r.finished && t.has(HOST) && !t.has('p2'), 'sync: p2 is gone, the host stays (it is not a seat)');
  ok(!t.done('p1', id).ok, 'p1 came back: its answer to a sequence it was dropped from is ignored');
  ok(t.done(HOST, id).finished, 'host closes it');
  // everybody but the host drops while the host still plays: the host alone decides
  const id2 = t.begin({ kind: 'story', members: [HOST, 'a', 'b'], capMs: 20000, now: 0 });
  t.drop('a'); r = t.drop('b'); ok(!r.finished, 'the host has not answered yet'); ok(t.done(HOST, id2).finished, 'host answers: finished');
  const id3 = t.begin({ kind: 'story', members: ['a'], capMs: 20000, now: 0 });
  r = t.drop('a'); ok(r.finished, 'the last pending member leaves: finished'); void id3;
}
// ---- the cap
{
  const t = new SeqTracker(); t.begin({ kind: 'story', members: [HOST, 'p1'], capMs: 60000, now: 1000 });
  ok(!t.expired(1000 + 59999), 'not expired just before the cap'); ok(t.expired(1000 + 60000), 'expired at the cap'); ok(t.cur.capped, 'marked as capped');
  const e = t.end(); ok(e && e.id === 1, 'end() returns the sequence'); ok(t.cur === null && t.id === 0 && t.count === 0, 'nothing active after end'); ok(!t.expired(1e12), 'nothing to expire');
  const t2 = new SeqTracker(); t2.begin({ kind: 'film', members: [HOST], capMs: 5, now: 0 }); ok(!t2.expired(500), 'a cap below one second is raised to one second');
}
{
  // a film whose host finished late: the guests get SEQ_FILM_EXTRA_MS more from then (and a text page does not move)
  const t = new SeqTracker(); const id = t.begin({ kind: 'film', members: [HOST, 'p1'], capMs: seqCapMs('film', 16000), now: 0 });   // cap at 24 s
  t.done(HOST, id, 30000);
  ok(!t.expired(37999) && t.expired(38000), 'host done at 30 s: the cap moves to 38 s');
  const t2 = new SeqTracker(); const id2 = t2.begin({ kind: 'film', members: [HOST, 'p1'], capMs: 24000, now: 0 });
  t2.done(HOST, id2, 5000); ok(!t2.expired(23999) && t2.expired(24000), 'host done early: the cap stays');
  const t3 = new SeqTracker(); const id3 = t3.begin({ kind: 'story', members: [HOST, 'p1'], capMs: 60000, now: 0 });
  t3.done(HOST, id3, 59000); ok(t3.expired(60000), 'a text page keeps its 60 s');
}
eq(seqCapMs('story'), SEQ_TEXT_MAX_MS, 'story cap 60 s'); eq(SEQ_TEXT_MAX_MS, 60000, '60 s');
eq(seqCapMs('film', 10000), 10000 + SEQ_FILM_EXTRA_MS, 'film cap = length + 8 s'); eq(SEQ_FILM_EXTRA_MS, 8000, '8 s');
// the film lengths the cap is made from (index.js): full 10 s / boss 16 s, short cuts, boss short = double speed
eq(filmLengthMs(1, false), 10000, 'film 1 full is 10 s'); eq(filmLengthMs(5, true), 6000, 'film 5 short is 6 s');
eq(filmLengthMs('boss03', false), 16000, 'boss film is 16 s'); eq(filmLengthMs('boss03', true), 8000, 'boss film short is 8 s'); eq(filmLengthMs('nope'), 0, 'no such film');
// the policy: an end film is always the full cut, even on a phone in light mode; an ordinary boss film is short there
eq(filmGate('boss10', { cineOn: true, lowfx: true, phone: true, end: true }), 'full', 'end boss film: full on a light phone');
eq(filmGate('boss10', { cineOn: true, lowfx: true, phone: true }), 'short', 'a boss film on a light phone: short');
eq(filmGate(5, { cineOn: true, end: true }), 'full', 'victory film: full'); eq(filmGate(6, { cineOn: false, end: true }), false, 'film switched off: none');

// ---- messages
const filmOk = (id) => id === 1 || id === 'boss03';
eq(validateSeqDone({ t: 'seqDone', id: 3 }), 3, 'seqDone ok'); eq(validateSeqDone({ t: 'seqDone', id: 3, x: 1 }), 0, 'extra key');
eq(validateSeqDone({ t: 'seqDone', id: '3' }), 0, 'string id'); eq(validateSeqDone({ t: 'seqDone', id: 0 }), 0, 'zero id'); eq(validateSeqDone(null), 0, 'null'); eq(validateSeqDone({ t: 'x', id: 1 }), 0, 'wrong type');
eq(validateSeqDone({ t: 'seqDone', id: 2 ** 60 }), 0, 'unsafe integer'); eq(validateSeqDone([1]), 0, 'array');
let m = validateSeq({ t: 'seq', id: 4, kind: 'film', film: 1, short: true, end: false, cap: 18000 }, filmOk);
eq(m, { id: 4, kind: 'film', cap: 18000, film: 1, short: true, end: false }, 'film seq');
eq(validateSeq({ t: 'seq', id: 4, kind: 'film', film: 77 }, filmOk), null, 'an unknown film is refused'); eq(validateSeq({ t: 'seq', id: 4, kind: 'film', film: '1' }, filmOk), null, 'film id must be exact');
eq(validateSeq({ t: 'seq', id: 4, kind: 'film', film: 1 }, undefined), null, 'no film check: refused');
m = validateSeq({ t: 'seq', id: 5, kind: 'story', title: 'T'.repeat(500), text: 'x\u0007y\u202e' + 'z'.repeat(9000), end: true, cap: 1e9 }, filmOk);
ok(m && m.title.length === SEQ_TITLE_MAX && m.text.length === SEQ_TEXT_MAX && m.cap === 300000 && m.end === true, 'story seq is clipped and capped');
ok(!/[\u0007\u202e]/.test(m.text), 'control and bidi characters are removed');
eq(validateSeq({ t: 'seq', id: 5, kind: 'story', title: 1, text: 'x' }, filmOk), null, 'title must be a string'); eq(validateSeq({ t: 'seq', id: 5, kind: 'boom' }, filmOk), null, 'unknown kind');
eq(validateSeq({ t: 'seq', id: 0, kind: 'story', title: 'a', text: 'b' }, filmOk), null, 'id 0'); eq(validateSeq({ t: 'seq', id: -2, kind: 'story', title: 'a', text: 'b' }, filmOk), null, 'negative id');
eq(validateSeq(null, filmOk), null, 'null'); eq(validateSeq({ t: 'film', id: 1 }, filmOk), null, 'old film message is not a seq');
eq(validateSeq({ t: 'seq', id: 6, kind: 'story', title: 'a', text: 'b', cap: 'x' }, filmOk).cap, SEQ_TEXT_MAX_MS, 'a bad cap falls back');
eq(validateSeqWait({ t: 'seqWait', id: 2, n: 1 }), { id: 2, n: 1 }, 'wait ok'); eq(validateSeqWait({ t: 'seqWait', id: 2, n: -1 }), null, 'negative n'); eq(validateSeqWait({ t: 'seqWait', id: 2, n: 99 }), null, 'n too big'); eq(validateSeqWait({ t: 'seqWait', id: 0, n: 1 }), null, 'wait id 0');
eq(validateSeqEnd({ t: 'seqEnd', id: 0 }), { id: 0 }, 'end id 0 = close everything'); eq(validateSeqEnd({ t: 'seqEnd', id: 7 }), { id: 7 }, 'end id'); eq(validateSeqEnd({ t: 'seqEnd', id: -1 }), null, 'end negative'); eq(validateSeqEnd({ t: 'seqEnd' }), null, 'end without id');

// ---- spam: the host's per-guest limiter (main.js seqGate = rateLimiter(4, 2)) plus the tracker's once-only rule
{
  const gate = rateLimiter(4, 2), t = new SeqTracker(); const id = t.begin({ kind: 'story', members: [HOST, 'p1', 'p2'], capMs: 60000, now: 0 });
  let passed = 0, counted = 0;
  for (let i = 0; i < 1000; i++) if (gate.take('p1')) { passed++; if (t.done('p1', id).ok) counted++; }
  ok(passed < 20, `limiter lets only a few of 1000 through (${passed})`); eq(counted, 1, 'p1 counts once'); eq(t.count, 2, 'the others are still waited for');
  for (let i = 0; i < 1000; i++) t.done('p1', id + (i % 3));
  eq(t.count, 2, 'a flood of answers cannot finish it for the others');
}
console.log(failed ? `${failed} FAILED of ${n} checks` : `all ${n} sequence checks passed`);
process.exit(failed ? 1 : 0);
