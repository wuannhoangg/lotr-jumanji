import assert from 'node:assert/strict';
import { validateRpgAct } from '../src/rpg/net.js';
import { rpgApply, rewardCtx } from '../src/rpg/glue.js';
import { newRpg } from '../src/rpg/core.js';
import { rateLimiter } from '../src/net.js';

const context = (seats = [2], now = 1000) => ({ from: 'guest-1', seats, limiter: rateLimiter(5, 5), now });
const valid = { t: 'rpgAct', seat: 2, op: 'equip', a: { uid: '17' } };

assert.deepEqual(validateRpgAct(valid, context()), {
  ok: true, value: { t: 'rpgAct', seat: 2, op: 'equip', a: { uid: '17' } },
});
assert.equal(validateRpgAct({ ...valid, seat: -1 }, context()).ok, false);
assert.equal(validateRpgAct({ ...valid, op: 'admin' }, context()).ok, false);
assert.equal(validateRpgAct({ ...valid, a: { uid: 'x'.repeat(10000) } }, context()).ok, false);
assert.equal(validateRpgAct({ ...valid, a: { uid: { key: '17' } } }, context()).ok, false);
assert.equal(validateRpgAct(JSON.parse('{"t":"rpgAct","seat":2,"op":"auto","a":{"__proto__":{"polluted":true}}}'), context()).ok, false);
assert.equal(validateRpgAct({ ...valid, seat: 3 }, context()).ok, false);
assert.equal(validateRpgAct({ t: 'rpgAct', seat: 2, op: 'stat', a: { stat: 'constructor' } }, context()).ok, false);

const limited = { from: 'guest-2', seats: [2], limiter: rateLimiter(5, 5) };
for (let i = 0; i < 5; i++) assert.equal(validateRpgAct(valid, { ...limited, now: 1000 }).ok, true);
assert.equal(validateRpgAct(valid, { ...limited, now: 1000 }).error, 'rate_limited');
assert.equal(validateRpgAct(valid, { ...limited, now: 2000 }).ok, true);
const invalidSpam = { from: 'guest-3', seats: [2], limiter: rateLimiter(5, 5), now: 1000 };
for (let i = 0; i < 5; i++) assert.equal(validateRpgAct({ ...valid, op: 'bad' }, invalidSpam).ok, false);
assert.equal(validateRpgAct(valid, invalidSpam).error, 'rate_limited');

const st = {
  players: [{ id: 0, race: 'elf', pos: 8, rpg: newRpg('elf') }],
  boardSeed: 11, seed: 11, round: 2, difficulty: 1, regions: ['hills', 'mine', 'volcano'],
};
st.players[0].rpg.gold = 100;
assert.equal(rpgApply(st, 0, 'buy', { key: 'oil_lamp' }, { atHaven: false, region: 1 }).ok, true);
assert.equal(rpgApply(st, 0, 'stat', { stat: 'constructor' }).ok, false);
assert.equal(rpgApply(st, 0, 'buy', { key: 'unknown_item' }).ok, false);
const ctx = rewardCtx(st, 0, 'trial', 'krillion', [{ pid: 0, tier: 'schooler' }], 1);
assert.deepEqual({ kind: ctx.kind, region: ctx.region, regions: ctx.regions, diff: ctx.diff, perfect: ctx.perfect },
  { kind: 'trial', region: 1, regions: 3, diff: 1, perfect: true });
assert.equal(rewardCtx(st, 0, 'peril', 'schooler', [{ pid: 0, tierEff: 'schooler' }], 1).perfect, true);
assert.equal(rewardCtx(st, 0, 'peril', 'schooler', [{ pid: 0, tierEff: 'miss' }], 1).perfect, false);
console.log('RPG net: OK');
