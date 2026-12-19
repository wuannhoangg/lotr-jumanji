// Offline checks of the turn view (src/turnview.js): what the host accepts as a mirrored selection ({t:'sel'}), spam,
// wrong page / wrong seat, limits, viewer helpers. Fake data only. Run: node tools/test_turnview.mjs
import { validateSel, selFromGuest, hasAudience, storyLive, storyFallbackDue, lenDots, cleanSelText, SEL_DELAY_MS, STORY_FALLBACK_MS, ASK_LEN_MAX, SCORE_MAX } from '../src/turnview.js';
import { rateLimiter } from '../src/net.js';

let n = 0, failed = 0;
const ok = (c, name) => { n++; if (!c) { failed++; console.error('FAIL: ' + name); } };
const eq = (a, b, name) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { failed++; console.error(`FAIL: ${name}\n   got  ${JSON.stringify(a)}\n   want ${JSON.stringify(b)}`); } };

const choiceArgs = { title: 'x', options: ['a', 'b', 'c'] };
const pickArgs = { prompt: {}, s: 'x', offer: ['n1', 'n2'] };

// ---- choice ----
eq(validateSel('choice', { i: 0 }, choiceArgs), { i: 0 }, 'choice first');
eq(validateSel('choice', { i: 2, done: true }, choiceArgs), { i: 2 }, 'choice last, done flag stripped');
eq(validateSel('choice', { i: 3 }, choiceArgs), null, 'choice index too high');
eq(validateSel('choice', { i: -1 }, choiceArgs), null, 'choice negative');
eq(validateSel('choice', { i: 1.5 }, choiceArgs), null, 'choice float');
eq(validateSel('choice', { i: '1' }, choiceArgs), null, 'choice string index');
eq(validateSel('choice', { i: NaN }, choiceArgs), null, 'choice NaN');
eq(validateSel('choice', { i: 1, extra: 1 }, choiceArgs), null, 'choice unknown key');
eq(validateSel('choice', { i: 1, done: 'yes' }, choiceArgs), null, 'choice done not boolean');
eq(validateSel('choice', {}, choiceArgs), null, 'choice empty object');
eq(validateSel('choice', { i: 0 }, {}), null, 'choice page without options');
eq(validateSel('choice', { i: 0 }, { options: 'abc' }), null, 'choice options not an array');
eq(validateSel('choice', JSON.parse('{"__proto__":{"i":0},"i":0}'), choiceArgs), null, 'choice __proto__ key');
eq(validateSel('choice', { i: Number.MAX_SAFE_INTEGER + 2 }, choiceArgs), null, 'choice unsafe integer');
for (const bad of [null, undefined, 5, 'x', true, [], [0], () => 1]) eq(validateSel('choice', bad, choiceArgs), null, 'choice non-object ' + String(bad));

// ---- pick ----
eq(validateSel('pick', { i: 0 }, pickArgs), { i: 0 }, 'pick suggestion');
eq(validateSel('pick', { i: 2 }, pickArgs), { i: 2 }, 'pick right (offer.length)');
eq(validateSel('pick', { i: 3 }, pickArgs), { i: 3 }, 'pick miss (offer.length + 1)');
eq(validateSel('pick', { i: 4 }, pickArgs), null, 'pick past the end');
eq(validateSel('pick', { i: 0 }, { offer: [] }), { i: 0 }, 'pick without suggestions: right');
eq(validateSel('pick', { i: 2 }, { offer: [] }), null, 'pick without suggestions: past the end');
eq(validateSel('pick', { i: 0, done: true }, pickArgs), null, 'pick unknown key');

// ---- ask ----
eq(validateSel('ask', { n: 0 }, {}), { n: 0 }, 'ask zero typed');
eq(validateSel('ask', { n: ASK_LEN_MAX }, {}), { n: ASK_LEN_MAX }, 'ask at the cap');
eq(validateSel('ask', { n: ASK_LEN_MAX + 1 }, {}), null, 'ask over the cap');
eq(validateSel('ask', { n: -1 }, {}), null, 'ask negative');
eq(validateSel('ask', { n: 3.2 }, {}), null, 'ask float');
eq(validateSel('ask', { n: Infinity }, {}), null, 'ask infinity');
eq(validateSel('ask', { text: 'the answer' }, {}), null, 'ask: text while typing is refused (a guest never sends it)');
eq(validateSel('ask', { done: true, text: 'the answer' }, {}), null, 'ask done+text from a guest is refused');
eq(validateSel('ask', { done: true, text: 'the answer', n: 3 }, {}, { trusted: true }), null, 'ask trusted with a stray key');
eq(validateSel('ask', { done: true, text: 'Hanoi' }, {}, { trusted: true }), { done: true, text: 'Hanoi' }, 'ask trusted: sent answer');
eq(validateSel('ask', { done: true, text: 'a\u0000b\nc\u202e' }, {}, { trusted: true }), { done: true, text: 'a b c' }, 'ask trusted: control chars removed');
eq(validateSel('ask', { done: true, text: 'x'.repeat(500) }, {}, { trusted: true }).text.length, ASK_LEN_MAX, 'ask trusted: text cut to the cap');
eq(validateSel('ask', { done: true, text: 7 }, {}, { trusted: true }), null, 'ask trusted: text not a string');
eq(validateSel('ask', { done: true, text: '' }, {}, { trusted: true }), { done: true, text: '' }, 'ask trusted: gave up (empty)');
eq(validateSel('ask', { n: 5 }, {}, { trusted: true }), { n: 5 }, 'ask trusted still takes {n}');

// ---- minigame ----
eq(validateSel('minigame', { p: 'level 2', s: 40 }, {}), { p: 'level 2', s: 40 }, 'minigame progress');
eq(validateSel('minigame', { s: 12.6 }, {}), { s: 13 }, 'minigame score rounded');
eq(validateSel('minigame', { p: 'x'.repeat(200), s: 1 }, {}).p.length, 40, 'minigame label cut to 40');
eq(validateSel('minigame', { s: SCORE_MAX + 1 }, {}), null, 'minigame score over the cap');
eq(validateSel('minigame', { s: -1 }, {}), null, 'minigame negative score');
eq(validateSel('minigame', { s: '3' }, {}), null, 'minigame score string');
eq(validateSel('minigame', { p: 3 }, {}), null, 'minigame label not a string');
eq(validateSel('minigame', {}, {}), null, 'minigame empty');
eq(validateSel('minigame', { s: 1, tier: 'krillion' }, {}), null, 'minigame cannot smuggle a tier');

// ---- other kinds never take a selection ----
for (const k of ['say', 'result', 'note', 'bogus', '', undefined, null, 5]) eq(validateSel(k, { i: 0 }, choiceArgs), null, 'kind without selection: ' + String(k));

// ---- selFromGuest: the host side ----
{
  let t = 0;
  const mk = () => { const buckets = rateLimiter(4, 2); return { take: (k) => buckets.take(k, t) }; };
  const entries = [
    { pg: 7, owner: 'peerA', kind: 'choice', args: choiceArgs },
    { pg: 8, owner: 'peerB', kind: 'ask', args: {} },
    { pg: 9, owner: 'peerA', kind: 'pick', args: pickArgs },
  ];
  const L = mk();
  const good = selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 1 } }, entries, L);
  eq([good?.pg, good?.v], [7, { i: 1 }], 'valid frame from the owner');
  eq(good?.entry, entries[0], 'returns the page entry');
  eq(selFromGuest('peerB', { t: 'sel', pg: 7, v: { i: 1 } }, entries, mk()), null, 'frame from a seat that does not own the page');
  eq(selFromGuest('peerA', { t: 'sel', pg: 99, v: { i: 1 } }, entries, mk()), null, 'frame for a page that is not waiting');
  eq(selFromGuest('peerA', { t: 'sel', pg: 8, v: { n: 2 } }, entries, mk()), null, 'frame for another seat\'s page');
  eq(selFromGuest('peerB', { t: 'sel', pg: 8, v: { n: 2 } }, entries, mk())?.v, { n: 2 }, 'typing length from the ask owner');
  eq(selFromGuest('peerB', { t: 'sel', pg: 8, v: { done: true, text: 'spoof' } }, entries, mk()), null, 'ask owner cannot send the answer text');
  eq(selFromGuest('peerA', { t: 'sel', pg: '7', v: { i: 1 } }, entries, mk()), null, 'pg as a string');
  eq(selFromGuest('peerA', { t: 'sel', pg: 7.5, v: { i: 1 } }, entries, mk()), null, 'pg float');
  eq(selFromGuest('peerA', { t: 'sel', pg: -7, v: { i: 1 } }, entries, mk()), null, 'pg negative');
  eq(selFromGuest('peerA', { t: 'sel', pg: null, v: { i: 1 } }, entries, mk()), null, 'pg null');
  eq(selFromGuest('peerA', { t: 'sel', v: { i: 1 } }, entries, mk()), null, 'pg missing');
  eq(selFromGuest('peerA', { t: 'sel', pg: 7 }, entries, mk()), null, 'v missing');
  eq(selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 9 } }, entries, mk()), null, 'value out of range');
  eq(selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 1, evil: 1 } }, entries, mk()), null, 'value with an unknown key');
  eq(selFromGuest('peerA', { t: 'uiRes', pg: 7, v: { i: 1 } }, entries, mk()), null, 'wrong message type');
  eq(selFromGuest('peerA', { pg: 7, v: { i: 1 } }, entries, mk()), null, 'no message type');
  for (const bad of [null, undefined, 3, 'sel', [], true]) eq(selFromGuest('peerA', bad, entries, mk()), null, 'frame is not an object: ' + String(bad));
  eq(selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 1 } }, [], mk()), null, 'no page waiting');
  eq(selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 1 } }, [null, undefined, entries[0]], mk())?.pg, 7, 'holes in the entry list are skipped');
  eq(selFromGuest('peerA', { t: 'sel', pg: 9, v: { i: 3 } }, new Set(entries).values(), mk())?.v, { i: 3 }, 'any iterable of entries');
  // spam: a burst of 4, then 2 a second
  const sp = mk(); let accepted = 0;
  for (let k = 0; k < 50; k++) if (selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 0 } }, entries, sp)) accepted++;
  eq(accepted, 4, 'spam: only the burst gets through');
  t += 1000; accepted = 0;
  for (let k = 0; k < 50; k++) if (selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 0 } }, entries, sp)) accepted++;
  eq(accepted, 2, 'spam: two more after one second');
  // a spammer does not starve another seat
  eq(!!selFromGuest('peerB', { t: 'sel', pg: 8, v: { n: 1 } }, entries, sp), true, 'spam by one seat does not block another');
  // invalid frames also use up the budget (garbage is not free)
  const sp2 = mk(); for (let k = 0; k < 10; k++) selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 99 } }, entries, sp2);
  eq(selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 0 } }, entries, sp2), null, 'garbage frames spend the budget');
  // no limiter given: still validates
  eq(selFromGuest('peerA', { t: 'sel', pg: 7, v: { i: 0 } }, entries)?.pg, 7, 'works without a limiter');
}

// ---- viewers ----
eq(hasAudience('local', []), false, 'host plays alone: nobody watches');
eq(hasAudience('local', ['p1']), true, 'host plays, a guest watches');
eq(hasAudience('peerA', []), true, 'a guest plays: the host watches');
eq(hasAudience('peerA', ['peerA']), true, 'a guest plays alone with the host');
eq(hasAudience('local', undefined), false, 'bad guest list');
eq(storyLive({ hosting: false, end: false, owner: 'local' }), true, 'hot-seat story has the button');
eq(storyLive({ hosting: true, end: false, owner: 'local' }), true, 'host plays the turn: button');
eq(storyLive({ hosting: true, end: false, owner: 'peerA' }), false, 'a guest plays the turn: host has no button');
eq(storyLive({ hosting: true, end: true, owner: 'peerA' }), true, 'the end page: everybody');
eq(storyFallbackDue({ elapsedMs: STORY_FALLBACK_MS - 1, ownerConnected: false }), false, 'fallback not yet due');
eq(storyFallbackDue({ elapsedMs: STORY_FALLBACK_MS, ownerConnected: false }), true, 'fallback due after 20 s with the owner gone');
eq(storyFallbackDue({ elapsedMs: STORY_FALLBACK_MS * 5, ownerConnected: true }), false, 'owner is still connected: wait');
eq([lenDots(0), lenDots(5), lenDots(99), lenDots(-3), lenDots(NaN), lenDots('7'), lenDots(2.9)], [0, 5, 24, 0, 0, 7, 2], 'dots shown for the typed length');
eq(cleanSelText('  a\tb\nc  '), 'a b c', 'cleanSelText folds whitespace');
ok(SEL_DELAY_MS === 450 && STORY_FALLBACK_MS === 20000, 'constants as agreed');

console.log(failed ? `${failed} FAILED of ${n} checks` : `all ${n} turnview checks passed`);
process.exit(failed ? 1 : 0);
