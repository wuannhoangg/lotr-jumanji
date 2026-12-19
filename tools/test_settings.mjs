// Offline checks of the host-only game settings: who may edit (gamesettings.js), the host's copy in the lobby (netsession.js
// setGame/toPublic), what a guest sees (lobby.js normSession/gameLine), and that a guest cannot send a change.
// Run: node tools/test_settings.mjs
import { canEditGameSettings, normGame, sameGame } from '../src/gamesettings.js';
import { LobbySession, validateClientMsg, isSessionMsg } from '../src/netsession.js';
import { normSession, gameLine, LSTR } from '../src/lobby.js';

let n = 0, failed = 0;
const ok = (c, name) => { n++; if (!c) { failed++; console.error('FAIL: ' + name); } };
const eq = (a, b, name) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { failed++; console.error(`FAIL: ${name}\n   got  ${JSON.stringify(a)}\n   want ${JSON.stringify(b)}`); } };

// ---- who may edit
ok(canEditGameSettings({ role: 'solo', started: false }), 'one device edits before the game');
ok(canEditGameSettings({ role: 'host', started: false }), 'host edits in the lobby');
ok(!canEditGameSettings({ role: 'guest', started: false }), 'a guest never edits');
ok(!canEditGameSettings({ role: 'guest', started: true }), 'a guest never edits (started)');
ok(!canEditGameSettings({ role: 'host', started: true }), 'host cannot edit once the game started');
ok(!canEditGameSettings({ role: 'solo', started: true }), 'one device cannot edit once the game started');
ok(!canEditGameSettings({}) && !canEditGameSettings(), 'unknown role cannot edit');
ok(!canEditGameSettings({ role: 'admin', started: false }), 'made-up role cannot edit');

// ---- normGame
eq(normGame({ diff: 3, time: 45, shadow: 2, qsec: 30 }), { diff: 3, time: 45, shadow: 2, qsec: 30 }, 'a good pack stays as is');
eq(normGame({ diff: 9, time: 'auto', shadow: -4, qsec: 999 }), { diff: 3, time: 'auto', shadow: 0, qsec: 120 }, 'numbers are clamped');
eq(normGame({ diff: 'x', time: 'weird', shadow: NaN, qsec: null }), { diff: 2, time: 0, shadow: 0, qsec: 0 }, 'junk falls back to a safe default');
eq(normGame({}), { diff: 2, time: 'auto', shadow: 0, qsec: 0 }, 'empty object = defaults');
eq(normGame({ diff: 1, evil: '<img onerror=x>', __proto__: { diff: 3 } }).diff, 1, 'unknown fields are dropped');
ok(!('evil' in normGame({ evil: 1 })), 'no extra field survives');
ok(normGame(null) === null && normGame('x') === null && normGame([1]) === null && normGame(7) === null, 'non-objects give null');
ok(sameGame({ diff: 1, time: 'auto', shadow: 0, qsec: 0 }, normGame({ diff: 1 })), 'sameGame compares fields');

// ---- the host's copy in the lobby
{
  const s = new LobbySession({ code: 'ABCDE', now: () => 1000, hostNames: ['Host'] });
  eq(s.toPublic().game, null, 'no settings until the host sets them');
  const r0 = s.rev;
  ok(s.setGame({ diff: 3, time: 30, shadow: 1, qsec: 20 }) === true, 'host sets the game');
  ok(s.rev === r0 + 1, 'a change bumps rev (the lobby is rebroadcast)');
  ok(s.setGame({ diff: 3, time: 30, shadow: 1, qsec: 20 }) === false && s.rev === r0 + 1, 'the same settings change nothing');
  ok(s.setGame('junk') === false && s.setGame(null) === false, 'junk is refused');
  eq(s.toPublic().game, { diff: 3, time: 30, shadow: 1, qsec: 20 }, 'guests get the host settings');
  s.toPublic().game.diff = 1; eq(s.toPublic().game.diff, 3, 'the public view is a copy');
  const a = s.join('p1', 'Ann'); s.setReady(a.seat, true);
  s.lock();
  ok(s.setGame({ diff: 1 }) === false && s.game.diff === 3, 'no change after the game started');

  // a guest tries to send a settings change: not a session message, validation refuses it, handle() changes nothing
  const forged = [{ t: 'settings', game: { diff: 1 } }, { t: 'game', diff: 1 }, { t: 'setGame', g: { diff: 1 } }, { t: 'hello', name: 'x', game: { diff: 1 } }];
  for (const m of forged) {
    const t = new LobbySession({ code: 'ABCDE', now: () => 1000, hostNames: ['Host'] }); t.setGame({ diff: 3 });
    const res = t.handle('p-x', m);
    eq(t.game.diff, 3, 'forged ' + m.t + ' leaves the host settings alone');
    ok(!isSessionMsg(m) || m.t === 'hello', 'forged ' + m.t + ' is not a settings message');
    if (m.t !== 'hello') ok(!res.ok && !res.changed, 'forged ' + m.t + ' is refused');
  }
  ok(!validateClientMsg({ t: 'settings', game: { diff: 1 } }).ok, 'validateClientMsg has no settings message');
  const h = new LobbySession({ code: 'ABCDE', now: () => 1000, hostNames: ['Host'] }); h.setGame({ diff: 3 });
  ok(h.handle('p-y', { t: 'hello', name: 'Bao', game: { diff: 1 } }).ok && h.game.diff === 3, 'extra field on hello is ignored');
}

// ---- what a guest shows
{
  const pub = new LobbySession({ code: 'ABCDE', hostNames: ['Host'] }); pub.setGame({ diff: 1, time: 'auto', shadow: 3, qsec: 45 });
  const ns = normSession(JSON.parse(JSON.stringify(pub.toPublic())));
  eq(ns.game, { diff: 1, time: 'auto', shadow: 3, qsec: 45 }, 'normSession keeps the settings');
  eq(normSession({ seats: [] }).game, null, 'no settings: null');
  eq(normSession({ game: { diff: 77, time: 'x', evil: '<b>' }, seats: [] }).game, { diff: 3, time: 0, shadow: 0, qsec: 0 }, 'normSession cleans network settings');
  eq(gameLine(ns.game, LSTR.vi), 'Độ khó: Dễ · Thời gian: Tự động · Bóng Tối ban đầu: 3 · 45 s mỗi câu', 'vi line');
  eq(gameLine(ns.game, LSTR.en), 'Difficulty: Easy · Game time: Automatic · Starting Shadow: 3 · 45 s per question', 'en line');
  eq(gameLine({ diff: 2, time: 0, shadow: 0, qsec: 0 }, LSTR.vi), 'Độ khó: Thường · Thời gian: Không giới hạn · Bóng Tối ban đầu: 0 · Không đếm giờ câu', 'no limit, no question timer');
  eq(gameLine({ diff: 3, time: 60, shadow: 0, qsec: 0 }, LSTR.en).includes('60 min'), true, 'minutes');
  eq(gameLine(null, LSTR.vi), '', 'no settings: empty line');
  ok(Object.keys(LSTR.vi).sort().join() === Object.keys(LSTR.en).sort().join(), 'LSTR vi and en have the same keys');
}

console.log(failed ? `${failed} FAILED of ${n}` : `all ${n} checks passed`);
process.exit(failed ? 1 : 0);
