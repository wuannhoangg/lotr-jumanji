// Host-side checks for guest minigame results (src/minigames/index.js) and the guest frame guard.
// Run: node tools/test_minigame_guard.mjs   (no browser needed; prints "all checks passed")
// This is a plausibility check only (time between page sent and answer received), not a replay of the game.
import { MINIGAMES, MIN_SECONDS, MIN_ABS_SECONDS, guardMinigameResult, validateMinigameResult, uiResShapeOk, hostSummary, SCORE_MAX } from '../src/minigames/index.js';
import { rateLimiter } from '../src/net.js';

let failed = 0, n = 0;
const check = (name, ok, extra = '') => { n++; if (!ok) { failed++; console.error('FAIL', name, extra); } };
const G = (tier, ms, over = {}, raw = {}) => guardMinigameResult({ tier, score: 300, summary: 'x', ...raw }, { gameId: 'snake', elapsedMs: ms, lang: 'vi', difficulty: 'normal', ...over });

// 1. krillion one second after the page opened: impossible, becomes a miss
let r = G('krillion', 1000);
check('krillion after 1 s is a miss', r.tier === 'miss' && r.downgraded, JSON.stringify(r));

// 2. krillion after 4 s in a clock game: below the game floor, lowered step by step down to the best feasible tier
r = G('krillion', 4000);
check('krillion after 4 s is lowered to schooler (snake)', r.tier === 'schooler' && r.downgraded, JSON.stringify(r));
r = G('krillion', 8000);
check('krillion after 8 s (snake) is lowered to rare', r.tier === 'rare', JSON.stringify(r));

// 3. a plausible result after enough time is kept as is
r = G('krillion', 20000);
check('krillion after 20 s (snake) is kept', r.tier === 'krillion' && !r.downgraded && r.score === 300, JSON.stringify(r));
r = G('deep', 15000);
check('deep after 15 s is kept', r.tier === 'deep' && !r.downgraded);
r = G('miss', 100);
check('a miss is never raised or flagged', r.tier === 'miss' && !r.downgraded);

// 4. the guest summary is never used: the host builds its own, whatever the guest sent
r = G('rare', 20000, {}, { summary: '<img src=x onerror=alert(1)> FREE KRILLION' });
check('foreign summary is dropped', !/img|FREE|onerror/.test(r.summary) && r.summary === hostSummary('snake', 'rare', 'vi'), r.summary);
r = G('rare', 20000, { lang: 'en' }, { summary: 'zzz' });
check('summary follows the page language', r.summary === hostSummary('snake', 'rare', 'en') && /Nicely/.test(r.summary), r.summary);

// 5. strange keys, strange scores
let v = validateMinigameResult({ tier: 'deep', score: 1e12, summary: 5, extra: 'x', __proto__: { a: 1 } });
check('only tier/score/summary survive, score clamped, bad summary emptied', Object.keys(v).join() === 'tier,score,summary' && v.score === SCORE_MAX && v.summary === '', JSON.stringify(v));
v = validateMinigameResult({ tier: 'deep', score: -50 });
check('negative score becomes 0', v.score === 0);
v = validateMinigameResult({ tier: 'deep', score: NaN });
check('NaN score becomes 0', v.score === 0);
v = validateMinigameResult({ tier: 'godlike', score: 5 });
check('unknown tier is a miss', v.tier === 'miss');
v = validateMinigameResult('krillion');
check('non-object is a miss', v.tier === 'miss');
r = G('krillion', 20000, {}, { score: Infinity });
check('Infinity score is finite', Number.isFinite(r.score) && r.score >= 0 && r.score <= SCORE_MAX, String(r.score));
r = G('krillion', 100, {}, { score: 999999 });
check('a lowered result also gets its score capped', r.score <= 60, String(r.score));

// 6. bad clock values
r = G('krillion', NaN);
check('NaN elapsed counts as 0', r.tier === 'miss');
r = G('krillion', -5000);
check('negative elapsed counts as 0', r.tier === 'miss');
r = G('krillion', 20000, { gameId: 'no-such-game' });
check('unknown game id uses the default floors', r.tier === 'krillion', JSON.stringify(r));
r = G('krillion', 10000, { gameId: 'no-such-game' });
check('unknown game id still lowers a fast krillion', r.tier !== 'krillion', JSON.stringify(r));

// 7. every game has a floor row, and every floor is above the 3 s absolute minimum or a known quick game
for (const g of MINIGAMES) {
  const row = MIN_SECONDS[g.id];
  check(`floors exist for ${g.id}`, !!row && ['rare', 'deep', 'krillion'].every((k) => Number.isFinite(row[k]) && row[k] >= MIN_ABS_SECONDS), JSON.stringify(row));
  // a result at the absolute minimum is never a krillion, and a very patient one is kept
  const quick = guardMinigameResult({ tier: 'krillion', score: 1 }, { gameId: g.id, elapsedMs: 2900 });
  check(`${g.id}: 2.9 s krillion is a miss`, quick.tier === 'miss');
  const slow = guardMinigameResult({ tier: 'krillion', score: 1 }, { gameId: g.id, elapsedMs: 120000 });
  check(`${g.id}: 120 s krillion is kept`, slow.tier === 'krillion' && !slow.downgraded);
}
for (const id of Object.keys(MIN_SECONDS)) check(`MIN_SECONDS has no stray id ${id}`, MINIGAMES.some((g) => g.id === id));

// 8. easy is a bit shorter (x0.8), hard is not
check('easy floor is lower', G('krillion', 12000, { difficulty: 'easy' }).tier === 'krillion' && G('krillion', 12000, { difficulty: 'normal' }).tier !== 'krillion');

// 9. frame shape: exact keys, integer id, small value
check('shape: valid frame', uiResShapeOk({ t: 'uiRes', id: 3, value: { tier: 'rare' } }));
check('shape: extra key refused', !uiResShapeOk({ t: 'uiRes', id: 3, value: 1, admin: true }));
check('shape: float id refused', !uiResShapeOk({ t: 'uiRes', id: 1.5, value: 1 }));
check('shape: string id refused', !uiResShapeOk({ t: 'uiRes', id: '3', value: 1 }));
check('shape: id 0 refused', !uiResShapeOk({ t: 'uiRes', id: 0, value: 1 }));
check('shape: huge value refused', !uiResShapeOk({ t: 'uiRes', id: 1, value: 'x'.repeat(5000) }));
check('shape: wrong kind refused', !uiResShapeOk({ t: 'doRoll', id: 1 }));
check('shape: null refused', !uiResShapeOk(null));

// 10. the "one answer per page, from the owner only" rule, modelled the way main.js hostUiRes does it (waiting map)
function makeHost() {
  const waiting = new Map(), got = [], limit = rateLimiter(10, 5);
  return {
    open(id, owner, kind, args, t) { waiting.set(id, { owner, kind, args, t, res: (v) => got.push([id, v]) }); },
    onMsg(from, m, now) {
      if (!limit.take(from, now) || !uiResShapeOk(m)) return 'dropped';
      const w = waiting.get(m.id); if (!w || w.owner !== from) return 'ignored';
      waiting.delete(m.id);
      const g = guardMinigameResult(m.value, { gameId: w.args.gameId, elapsedMs: now - w.t, lang: 'vi' });
      w.res({ tier: g.tier, score: g.score, summary: g.summary }); return 'ok';
    },
    got, waiting,
  };
}
{
  const H = makeHost(); H.open(7, 'g1', 'minigame', { gameId: 'hangman' }, 0);
  check('answer from another seat is ignored', H.onMsg('g2', { t: 'uiRes', id: 7, value: { tier: 'krillion' } }, 60000) === 'ignored' && H.waiting.has(7));
  check('owner answer accepted', H.onMsg('g1', { t: 'uiRes', id: 7, value: { tier: 'krillion', score: 5 } }, 60000) === 'ok' && H.got.length === 1 && H.got[0][1].tier === 'krillion');
  check('duplicate answer ignored', H.onMsg('g1', { t: 'uiRes', id: 7, value: { tier: 'krillion' } }, 61000) === 'ignored' && H.got.length === 1);
  check('answer to an old page id ignored', H.onMsg('g1', { t: 'uiRes', id: 6, value: { tier: 'krillion' } }, 62000) === 'ignored');
  H.open(8, 'g1', 'minigame', { gameId: 'hangman' }, 70000);
  check('fast answer on the next page is lowered', (H.onMsg('g1', { t: 'uiRes', id: 8, value: { tier: 'krillion' } }, 71000), H.got[1][1].tier === 'miss'), JSON.stringify(H.got[1]));
  // flood: 10 burst, then dropped
  let dropped = 0; for (let i = 0; i < 40; i++) if (H.onMsg('g1', { t: 'uiRes', id: 100 + i, value: 1 }, 80000) === 'dropped') dropped++;
  check('flood is rate limited', dropped >= 25, String(dropped));
}

if (failed) { console.error(`${failed} of ${n} checks failed`); process.exit(1); }
console.log(`all checks passed (${n})`);
