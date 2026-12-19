// Autopilot (src/autopilot.js) and the draw for who goes first (rules.drawFirst), without a browser. node tools/test_autopilot.mjs
import * as R from '../src/rules.js';
import { rngFrom } from '../src/bestiary.js';
import { Autopilot, AFK_MS, WARN_MS, ASK_CAP_MS, GAME_CAP_MS, waitMode, defaultFor, autoLane, cleanApMsg } from '../src/autopilot.js';

let fails = 0;
const ok = (c, name) => { console.log((c ? 'ok   ' : 'FAIL ') + name); if (!c) fails++; };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), `${name} ${JSON.stringify(a) === JSON.stringify(b) ? '' : JSON.stringify(a) + ' != ' + JSON.stringify(b)}`);

// ---- the constants -----------------------------------------------------------------------------------------------
ok(AFK_MS === 60000 && WARN_MS === 15000 && ASK_CAP_MS === 120000, 'AFK 60 s, warning 15 s, question ceiling 120 s');

// ---- waitMode: which waits the autopilot may touch ---------------------------------------------------------------
const on = { online: true, timer: 0 };
for (const k of ['say', 'result', 'choice', 'pick', 'teamrev', 'roll']) eq(waitMode(k, {}, on), 'afk', `online ${k}: afk`);
for (const k of ['say', 'result', 'choice', 'pick', 'teamrev', 'roll', 'ask', 'minigame', 'team']) eq(waitMode(k, { timer: 0 }, { online: false, timer: 0 }), 'off', `one device ${k}: off`);
eq(waitMode('ask', { timer: 0 }, on), 'cap', 'online question without a clock: ceiling');
eq(waitMode('ask', { timer: 30 }, on), 'off', 'online question with its own clock: left alone');
eq(waitMode('minigame', {}, on), 'cap', 'online trial, no question clock: ceiling');
eq(waitMode('minigame', {}, { online: true, timer: 30 }), 'cap', 'online trial: the ceiling holds whatever cfg.timer is (it is the seconds of a question)');
eq(waitMode('team', {}, on), 'off', 'the party page is never touched (own clock)');
eq(waitMode('whatever', {}, on), 'off', 'an unknown page is left alone');

// ---- defaultFor: the safe answer for each page -----------------------------------------------------------------
eq(defaultFor('say', {}), { ok: true, value: undefined }, 'say: Next');
eq(defaultFor('result', {}), { ok: true, value: undefined }, 'result: Next');
eq(defaultFor('teamrev', {}), { ok: true, value: undefined }, 'teamrev: Next');
eq(defaultFor('roll', null), { ok: true, value: undefined }, 'roll: roll');
eq(defaultFor('pick', { offer: ['a', 'b'] }), { ok: true, value: false }, 'pick (did you mean): none of them');
eq(defaultFor('choice', { options: ['Giữ', 'A', 'B'], fallback: 0 }), { ok: true, value: 0 }, 'ring: keep it (fallback 0)');
eq(defaultFor('choice', { options: ['x', 'y', 'z'], fallback: 1 }, 2), { ok: true, value: 2 }, 'a named auto wins over fallback');
eq(defaultFor('choice', { options: ['Lui', 'Liều'], fallback: 1 }), { ok: true, value: 1 }, 'gate: the question, not the sacrifice (fallback 1)');
eq(defaultFor('choice', { options: ['Dùng', 'Bỏ'], fallback: 1 }, 0), { ok: true, value: 0 }, 'deadly relic: use it (auto 0)');
eq(defaultFor('choice', { options: ['Hô'] }), { ok: true, value: 0 }, 'one button: that one');
eq(defaultFor('choice', { options: ['a', 'b'] }).ok, false, 'two buttons and no safe default: not touched');
eq(defaultFor('choice', { options: ['a', 'b'], fallback: 7 }).ok, false, 'a fallback out of range is not used');
eq(defaultFor('ask', {}).ok, false, 'ask: never answered for the player');
eq(defaultFor('minigame', {}).ok, false, 'minigame: never played for the player');
eq(defaultFor('team', {}).ok, false, 'team: never answered for the player');

// ---- autoLane: random among the lanes that are not deadly -------------------------------------------------------
{
  const kinds = ['deadly', 'safe', 'trap', 'deadly'], hit = new Set();
  for (let i = 0; i < 200; i++) { const k = autoLane(kinds, i / 200); hit.add(k); }
  eq([...hit].sort(), [1, 2], 'fork: only lanes that are not deadly, both used');
  eq(autoLane(['deadly', 'deadly'], 0.9), 0, 'every lane deadly: the first');
  ok(autoLane(['a', 'b'], 0.999999) === 1 && autoLane(['a', 'b'], 0) === 0, 'edges of [0,1)');
}

// ---- the clock: fake time ----------------------------------------------------------------------------------------
{
  let t = 1000; const now = () => t;
  const mk = () => new Autopilot({ now });
  let ap = mk();
  ap.begin({ kind: 'choice', mode: 'afk', owner: 'peerA' });
  t += 44000; eq(ap.tick(), null, '44 s: nothing yet');
  t += 1000; { const e = ap.tick(); ok(e?.type === 'warn' && e.left === 15, '45 s: the countdown starts at 15'); }
  t += 3000; { const e = ap.tick(); ok(e?.type === 'warn' && e.left === 12, '48 s: 12 left'); }
  t += 11999; { const e = ap.tick(); ok(e?.type === 'warn' && e.left === 1, '59.999 s: 1 left'); }
  t += 2; { const e = ap.tick(); ok(e?.type === 'fire' && e.wait.owner === 'peerA', '60 s: fire'); }
  eq(ap.tick(), null, 'it fires once');
  // input starts the clock over, only for the owner of the wait
  ap = mk(); ap.begin({ kind: 'ask', mode: 'afk', owner: 'peerA' });
  t += 50000; ok(ap.tick()?.type === 'warn', '50 s: counting');
  ok(ap.touch('peerB') === false, 'input from another seat does not count');
  ok(ap.tick()?.type === 'warn', 'still counting after another seat touched');
  ok(ap.touch('peerA') === true, 'input from the owner counts');
  eq(ap.tick(), null, 'after the owner typed: no countdown');
  t += 59000; eq(ap.tick()?.type, 'warn', '59 s after the input: counting again');
  t += 1000; eq(ap.tick()?.type, 'fire', '60 s after the last input: fire');
  // a ceiling is not moved by input
  ap = mk(); ap.begin({ kind: 'ask', mode: 'cap', owner: 'local' });
  t += 100000; ap.touch('local'); t += 19000; { const e = ap.tick(); ok(e?.type === 'warn' && e.cap === true && e.left === 1, 'question ceiling: input does not move it'); }
  t += 1000; eq(ap.tick()?.type, 'fire', 'question ceiling: fires at 120 s');
  ap = mk(); ap.begin({ kind: 'minigame', mode: 'cap', owner: 'local' });
  t += 150000; eq(ap.tick(), null, 'trial ceiling: at 150 s a trial is still on, no countdown yet');
  t += 20000; eq(ap.tick()?.type, 'warn', 'trial ceiling: countdown in the last 15 s (170 s)');
  t += 10000; eq(ap.tick()?.type, 'fire', 'trial ceiling: fires at 180 s');
  // the player's device is away: the clock stands still and the seat mechanism owns the case
  ap = mk(); ap.begin({ kind: 'say', mode: 'afk', owner: 'peerA' });
  t += 30000; ap.tick();
  t += 90000; eq(ap.tick(true), null, 'away: no fire');
  t += 10000; eq(ap.tick(true), null, 'away: still no fire');
  eq(ap.tick(false), null, 'back: the clock restarts where it stood (30 s used)');
  t += 29000; eq(ap.tick()?.left, 1, 'back + 29 s: 59 s used in all, 1 s left');
  // off modes and clear
  ap = mk(); ap.begin({ kind: 'team', mode: 'off', owner: 'x' }); eq(ap.cur, null, "mode 'off' watches nothing");
  ap.begin({ kind: 'say', mode: 'afk', owner: 'x' }); ap.clear(); eq(ap.tick(), null, 'clear: nothing');
  // short test clock (?afk=3000)
  ap = new Autopilot({ now, afkMs: 3000, warnMs: 1800 }); ap.begin({ kind: 'say', mode: 'afk', owner: 'a' });
  t += 1100; eq(ap.tick(), null, 'test clock: 1.1 s'); t += 400; eq(ap.tick()?.type, 'warn', 'test clock: warn at 1.5 s'); t += 1500; eq(ap.tick()?.type, 'fire', 'test clock: fire at 3 s');
}

// ---- cleanApMsg --------------------------------------------------------------------------------------------------
eq(cleanApMsg({ t: 'ap', left: 12, cap: true, mine: true }), { left: 12, cap: true, mine: true }, 'ap message ok');
eq(cleanApMsg({ left: null }), { left: null, cap: false, mine: false }, 'ap clear ok');
for (const bad of [null, 'x', { left: -1 }, { left: 1.5 }, { left: '12' }, { left: 99999 }, {}]) eq(cleanApMsg(bad), null, `ap message dropped ${JSON.stringify(bad)}`);

// ---- who goes first ----------------------------------------------------------------------------------------------
{
  const draw = (seed, n) => R.drawFirst(rngFrom(seed, 31000), n);
  eq(draw(5, 1), { first: 0, rolls: [[]] }, 'one player: player 0, nothing rolled');
  let same = true; for (let s = 1; s < 300; s++) { const a = draw(s, 4), b = draw(s, 4); if (JSON.stringify(a) !== JSON.stringify(b)) same = false; }
  ok(same, 'the same seed draws the same first player and numbers (300 seeds)');
  for (const n of [2, 3, 4]) {
    const N = 6000, cnt = Array(n).fill(0); let bad = 0, ties = 0;
    for (let s = 1; s <= N; s++) {
      const d = draw(s * 2654435761 >>> 0, n); cnt[d.first]++;
      const rounds = Math.max(...d.rolls.map((r) => r.length)), lastR = d.rolls.map((r) => (r.length === rounds ? r[rounds - 1] : null)), top = Math.max(...lastR.filter((x) => x != null));
      if (lastR[d.first] !== top) bad++;
      const mx = Math.max(...d.rolls.map((r) => r.length)); if (mx > 1) ties++;
      for (const r of d.rolls) for (const x of r) if (!(x >= 1 && x <= 8)) bad++;
    }
    ok(bad === 0, `${n} players: the winner has the top number of the last round, numbers 1..8`);
    ok(cnt.every((c) => Math.abs(c / N - 1 / n) < 0.03), `${n} players: even spread over ${N} seeds ${cnt.map((c) => (c / N).toFixed(3)).join(' ')}`);
    ok(ties > 0 && ties < N * 0.6, `${n} players: ties happen and are re-rolled (${ties} of ${N})`);
  }
  // not player 0 only: at least one seed in the first 20 starts with a player other than the host seat
  ok([...Array(20).keys()].some((s) => draw(s + 1, 2).first === 1), 'some seeds start with seat 1');
  // the dice stream of the game is not moved by the draw
  const mkP = (n) => Array.from({ length: n }, (_, i) => ({ name: 'P' + i, color: '#fff', race: 'hobbit' }));
  const rolls = (st) => Array.from({ length: 20 }, () => R.rollD8(st));
  const a = R.createGame({ players: mkP(3), seed: 777, boardSeed: 777 }), b = R.createGame({ players: mkP(3), seed: 777, boardSeed: 777 });
  const d = draw(777, 3); b.turn = b.first = d.first;
  eq(rolls(b), rolls(a), 'the dice sequence is the same whoever goes first');
  // turn order and the round counter after a draw
  const c = R.createGame({ players: mkP(3), seed: 9, boardSeed: 9 }); c.turn = c.first = 2;
  const order = [], rounds = [];
  for (let i = 0; i < 7; i++) { order.push(c.turn); rounds.push(c.round); R.nextTurn(c); }
  eq(order, [2, 0, 1, 2, 0, 1, 2], 'the turn goes round by seat number from the one drawn');
  eq(rounds, [1, 1, 1, 2, 2, 2, 3], 'a round is one lap that starts and ends at the first player');
  const c0 = R.createGame({ players: mkP(2), seed: 9, boardSeed: 9 }); const r0 = [];
  for (let i = 0; i < 4; i++) { r0.push(c0.round); R.nextTurn(c0); }
  eq(r0, [1, 1, 2, 2], 'no draw (first undefined): rounds count as before');
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
