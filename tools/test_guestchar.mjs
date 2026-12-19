// Guests choose their own name and race in the lobby ({t:'profile'}). Pure node: node tools/test_guestchar.mjs
import { LobbySession, validateClientMsg, isSessionMsg, validateSnapshot, raceOrNull } from '../src/netsession.js';
import { normSession } from '../src/lobby.js';
import { RACE_KEYS } from '../src/races.js';

let n = 0, failed = 0;
const eq = (a, b, name) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { failed++; console.error(`FAIL: ${name}\n   got  ${JSON.stringify(a)}\n   want ${JSON.stringify(b)}`); } };
const ok = (c, name) => eq(!!c, true, name);

// ---------------------------------------------------------------- validateClientMsg ----------------------------------
ok(isSessionMsg({ t: 'profile' }), 'profile is a session kind');
eq(validateClientMsg({ t: 'profile', race: 'elf' }), { ok: true, msg: { t: 'profile', race: 'elf' } }, 'race only');
eq(validateClientMsg({ t: 'profile', name: '  Ann  ' }).msg, { t: 'profile', name: 'Ann' }, 'name only, cleaned');
eq(validateClientMsg({ t: 'profile', name: 'Ann', race: 'dwarf', junk: 1, __proto__: { x: 1 } }).msg, { t: 'profile', name: 'Ann', race: 'dwarf' }, 'unknown keys dropped');
eq(validateClientMsg({ t: 'profile', race: null }).msg, { t: 'profile', race: null }, 'race null = no preference');
eq(validateClientMsg({ t: 'profile' }).reason, 'shape', 'empty profile refused');
eq(validateClientMsg({ t: 'profile', race: 5 }).reason, 'type', 'race must be a string');
eq(validateClientMsg({ t: 'profile', race: {} }).reason, 'type', 'race object refused');
eq(validateClientMsg({ t: 'profile', race: ['elf'] }).reason, 'type', 'race array refused');
for (const bad of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'ELF', 'elf ', '', 'orcs', 'x'.repeat(500)]) eq(validateClientMsg({ t: 'profile', race: bad }).reason, 'range', `race ${JSON.stringify(bad).slice(0, 20)} not on the list`);
eq(validateClientMsg({ t: 'profile', name: 5 }).reason, 'type', 'name must be a string');
eq(validateClientMsg({ t: 'profile', name: 'x'.repeat(65) }).reason, 'long', 'raw name over 64 refused');
eq(validateClientMsg({ t: 'profile', name: 'x'.repeat(40) }).msg.name.length, 16, 'name cut to 16');
eq(validateClientMsg({ t: 'profile', name: '\u202eevil\u0000' }).msg.name.includes('\u202e'), false, 'control characters removed');
eq(validateClientMsg(['profile']).reason, 'shape', 'array message refused');
eq(RACE_KEYS.every((k) => raceOrNull(k) === k) && raceOrNull('__proto__') === null && raceOrNull(null) === null, true, 'raceOrNull whitelist');

// ---------------------------------------------------------------- session --------------------------------------------
let t = 1000;
const mk = (o = {}) => new LobbySession({ code: 'ABCDE', now: () => t, hostNames: ['Host'], ...o });
const pub = (s) => s.toPublic().seats;
{
  const s = mk();
  const a = s.join('pa', 'Ann'), b = s.join('pb', 'Bao');
  let r = s.handle('pa', { t: 'profile', race: 'elf' }, t);
  eq([r.ok, r.changed, r.event], [true, true, 'profile'], 'guest picks elf');
  eq(pub(s).map((x) => x.race), [null, 'elf', null, null], 'public view shows the race');
  eq(s.guests().map((g) => g.race), ['elf', null], 'guests() carries races for launch');
  r = s.handle('pb', { t: 'profile', race: 'elf' }, t);
  eq([r.ok, r.reason, r.send], [false, 'taken', [{ to: 'pb', msg: { t: 'profileNo', why: 'taken' } }]], 'same race refused, guest told');
  eq(s.bySeat(2).race, null, 'refused change applies nothing');
  eq(s.handle('pb', { t: 'profile', race: 'orc', name: 'Bao Bao' }, t).ok, true, 'other race accepted with a new name');
  eq([s.bySeat(2).race, s.bySeat(2).name], ['orc', 'Bao Bao'], 'name and race stored');
  // a name taken by someone else gets a number, as at join
  s.handle('pb', { t: 'profile', name: 'ann' }, t + 5000);
  ok(s.bySeat(2).name !== 'ann' && s.bySeat(2).name.startsWith('ann'), 'duplicate name gets a number');
  // same race again by its owner is fine; releasing it frees it for others
  eq(s.handle('pa', { t: 'profile', race: 'elf' }, t + 5000).ok, true, 'owner re-picking own race is not "taken"');
  eq(s.handle('pa', { t: 'profile', race: null }, t + 10000).ok, true, 'race null releases');
  eq(s.handle('pb', { t: 'profile', race: 'elf' }, t + 10000).ok, true, 'a released race can be taken');
  // not a guest of this room
  r = s.handle('nobody', { t: 'profile', race: 'dwarf' }, t + 20000);
  eq([r.ok, r.reason], [false, 'noseat'], 'stranger refused');
  // bad shapes never reach the seat
  for (const m of [{ t: 'profile', race: '__proto__' }, { t: 'profile', race: 7 }, { t: 'profile' }, { t: 'profile', name: {} }]) eq(s.handle('pa', m, t + 30000).ok, false, 'invalid profile refused ' + JSON.stringify(m));
  eq(s.bySeat(1).race, null, 'seat unchanged by invalid profiles');
}
{
  // rate limit: a flood is dropped
  const s = mk(); s.join('pa', 'Ann');
  let allowed = 0; for (let i = 0; i < 40; i++) if (s.handle('pa', { t: 'profile', name: 'N' + i }, t).reason !== 'rate') allowed++;
  ok(allowed <= 6, `profile flood limited (${allowed} of 40 passed)`);
}
{
  // host players hold races too; the host's choice wins
  const s = mk(); s.join('pa', 'Ann');
  eq(s.setHostRaces(['hobbit']), [], 'host race set');
  eq(pub(s)[0].race, 'hobbit', 'host seat shows its race');
  eq(s.handle('pa', { t: 'profile', race: 'hobbit' }, t).reason, 'taken', 'guest cannot take the host race');
  s.handle('pa', { t: 'profile', race: 'wizard' }, t);
  eq(s.setHostRaces(['wizard']), [1], 'host takes the guest race: the guest loses it');
  eq(s.bySeat(1).race, null, 'guest race cleared');
  eq(s.setHostNames(['H1', 'H2']), true, 'second host player');
  eq(s.setHostRaces(['wizard', 'orc']), [], 'two host races');
  eq(s.handle('pa', { t: 'profile', race: 'orc' }, t + 9000).reason, 'taken', 'second host player race is held too');
  eq(s.setHostRaces(['junk', '__proto__']), [], 'host races from outside are whitelisted');
  eq(pub(s).filter((x) => x.kind === 'host').map((x) => x.race), [null, null], 'junk host races read null');
}
{
  // locked after the game starts
  const s = mk(); s.join('pa', 'Ann'); s.handle('pa', { t: 'profile', race: 'dwarf' }, t); s.lock();
  const r = s.handle('pa', { t: 'profile', race: 'orc', name: 'Zed' }, t + 9000);
  eq([r.ok, r.reason, s.bySeat(1).race, s.bySeat(1).name], [false, 'locked', 'dwarf', 'Ann'], 'no profile change after lock');
}
{
  // a guest who drops and resumes keeps the race; the name sent on resume is the profile name
  const s = mk(); const a = s.join('pa', 'Ann'); s.handle('pa', { t: 'profile', race: 'foxkin', name: 'Anh' }, t);
  s.markDisconnected('pa', t + 100);
  const r = s.handle('pa2', { t: 'resume', token: a.token, name: 'Anh' }, t + 500);
  eq([r.ok, s.bySeat(1).race, s.bySeat(1).name], [true, 'foxkin', 'Anh'], 'resume keeps the race');
  const r2 = s.handle('pa2', { t: 'profile', race: 'ravenkin' }, t + 9000);
  eq([r2.ok, s.bySeat(1).race], [true, 'ravenkin'], 'the new connection may change it');
}
{
  // a seat that leaves in the lobby frees its race
  const s = mk(); s.join('pa', 'Ann'); s.join('pb', 'Bao'); s.handle('pa', { t: 'profile', race: 'elf' }, t);
  s.handle('pa', { t: 'bye' }, t);
  eq(s.handle('pb', { t: 'profile', race: 'elf' }, t).ok, true, 'race free again after the guest left');
}

// ---------------------------------------------------------------- snapshots ------------------------------------------
{
  const s = mk(); const a = s.join('pa', 'Ann'); s.join('pb', 'Bao');
  s.setHostRaces(['hobbit']); s.handle('pa', { t: 'profile', race: 'elf', name: 'Anh' }, t); s.handle('pb', { t: 'profile', race: 'orc' }, t);
  const snap = JSON.parse(JSON.stringify(s.serialize(t)));
  eq([snap.v, snap.hostRaces, snap.seats.map((x) => x.race), snap.seats.map((x) => x.name)], [2, ['hobbit'], ['elf', 'orc'], ['Anh', 'Bao']], 'snapshot v2 carries races and the new name');
  const r = LobbySession.restore(snap, t + 4000, { now: () => t + 4000 });
  ok(r, 'v2 snapshot restores');
  eq([pub(r).map((x) => x.race), r.bySeat(1).name], [['hobbit', 'elf', 'orc', null], 'Anh'], 'restored table keeps host and guest races and names');
  eq(r.handle('pa2', { t: 'resume', token: a.token }, t + 5000).ok, true, 'guest resumes on the restored table');
  eq(r.bySeat(1).race, 'elf', 'and still holds the race');
  eq(r.handle('px', { t: 'hello', name: 'Cu' }, t + 5000).ok, true, 'a new guest joins the restored lobby');
  eq(r.handle('px', { t: 'profile', race: 'elf' }, t + 5000).reason, 'taken', 'the restored races still block duplicates');
  // old snapshot (v1: no races at all)
  const old = JSON.parse(JSON.stringify(snap)); old.v = 1; delete old.hostRaces; for (const e of old.seats) delete e.race;
  const ro = LobbySession.restore(old, t + 4000, { now: () => t + 4000 });
  ok(ro, 'v1 snapshot still restores');
  eq(pub(ro).map((x) => x.race), [null, null, null, null], 'old snapshot: no races, auto-assigned at start as before');
  // damaged / hostile snapshots
  const hostile = JSON.parse(JSON.stringify(snap)); hostile.hostRaces = ['__proto__']; hostile.seats[0].race = 'constructor'; hostile.seats[1].race = 'orc';
  const hv = validateSnapshot(hostile, t + 100);
  eq([hv.hostRaces, hv.seats.map((x) => x.race)], [[null], [null, 'orc']], 'snapshot races are whitelisted again on read');
  const dup = JSON.parse(JSON.stringify(snap)); dup.seats[1].race = 'elf';
  eq(validateSnapshot(dup, t + 100).seats.map((x) => x.race), ['elf', null], 'a race held twice in a snapshot is kept by the first holder');
  const dupHost = JSON.parse(JSON.stringify(snap)); dupHost.seats[0].race = 'hobbit';
  eq(validateSnapshot(dupHost, t + 100).seats.map((x) => x.race), [null, 'orc'], 'a guest race equal to a host race is dropped');
  eq(validateSnapshot({ ...snap, v: 3 }, t + 100), null, 'future version refused');
}

// ---------------------------------------------------------------- lobby view -----------------------------------------
{
  const v = normSession({ seats: [{ kind: 'host', name: 'H', race: 'elf' }, { kind: 'guest', seat: 1, name: 'G', race: '__proto__' }, { kind: 'guest', seat: 2, name: 'G2', race: '<img src=x>' }, { kind: 'empty', race: 'elf' }] });
  eq(v.seats.map((x) => x.race), ['elf', null, null, null], 'normSession keeps only known races');
}

console.log(failed ? `${failed} FAILED of ${n}` : `all checks passed (${n})`);
process.exit(failed ? 1 : 0);
