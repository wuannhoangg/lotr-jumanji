import { strict as assert } from 'node:assert';
import { createGame } from '../src/rules.js';
import { newRpg, addItem, equip, derived, hpOf, fullHeal, grantReward } from '../src/rpg/core.js';
import { CONFIG, STANCES, TRAITS, expectedPower, traitOf, monsterFor, teamPower, preview, regionAdvice, duelStart, duelRound, duelFinish } from '../src/rpg/combat.js';
import { ITEM_BY_KEY } from '../src/rpg/data.js';

let passed = 0;
const failures = [];

function check(name, run) {
  try {
    run();
    passed++;
  } catch (error) {
    failures.push(`${name}: ${error?.stack || error}`);
  }
}

function setup(race = 'hobbit') {
  const st = createGame({ players: [{ name: 'Thử', race }], seed: 872, regions: ['hills', 'volcano'], difficulty: 2 });
  const p = st.players[0];
  p.rpg = newRpg(race);
  p.rpg.level = 30;
  for (const stat of Object.keys(p.rpg.stats)) p.rpg.stats[stat] = 60;
  fullHeal(p);
  return st;
}

const weaponTypes = [
  'sword', 'greatsword', 'dagger', 'axe', 'greataxe', 'hammer', 'spear', 'bow',
  'crossbow', 'staff', 'wand', 'tome', 'bell', 'whip', 'fan', 'claw',
];

check('đường sức mạnh và preview cố định', () => {
  assert.equal(expectedPower(0), 7);
  assert.equal(expectedPower(0.5), 26.75);
  assert.equal(expectedPower(1), 78);
  const st = setup();
  st.ring.holder = null;
  const mon = { key: 'test', role: 'trial', power: 6, gan: 4, ganMax: 4, maxRounds: 3 };
  const result = preview(st, 0, mon);
  assert.deepEqual(result, { P: derived(st.players[0]).power, MP: 6, ratio: 6 / derived(st.players[0]).power,
    verdict: 'overwhelm', canRetreat: true, ring: false });
  assert.equal(monsterFor(st, 0, { role: 'trial', region: 0, regions: 2, salt: 'fixed' }).power,
    monsterFor(st, 0, { role: 'trial', region: 0, regions: 2, salt: 'fixed' }).power);
  const duel = duelStart(st, 0, { key: 'formula', role: 'trial', power: 100, gan: 100000, ganMax: 100000, maxRounds: 3 });
  const fixed = duelRound(st, duel, { tier: 'krillion', stance: 'steady' });
  assert.equal(fixed.dealt, Math.round(derived(st.players[0]).power * CONFIG.playerDamage * CONFIG.q.krillion) * 2);
});

check('khuyến nghị lực chiến tăng theo vùng và dùng đúng tỉ lệ preview', () => {
  const st = setup();
  st.regions = ['hills', 'fen', 'volcano'];
  const advice = st.regions.map((_, region) => regionAdvice(st, 0, region));
  assert.ok(advice[0].rec < advice[1].rec && advice[1].rec < advice[2].rec);
  for (const item of advice) {
    assert.equal(item.ratio, item.rec / item.mine);
    assert.equal(item.verdict, preview(st, 0, { power: item.rec, role: 'trial' }).verdict);
  }
  delete st.players[0].rpg;
  assert.equal(regionAdvice(st, 0, 0), null);
  assert.equal(Object.hasOwn(st.players[0], 'rpg'), false);
});

check('Sức Nhẫn tăng lực chiến, hiện trong preview và thêm Bóng tối khi thua', () => {
  const st = setup();
  const basePower = derived(st.players[0]).power;
  st.ring.holder = null;
  assert.equal(teamPower(st, 0, 'trial'), basePower);
  st.ring.holder = 0;
  assert.equal(teamPower(st, 0, 'trial'), basePower * 1.2);
  assert.equal(preview(st, 0, { power: 10, role: 'trial' }).ring, true);

  st.shadow = 2;
  const duel = duelStart(st, 0, {
    key: 'ring-test', role: 'trial', power: 100000, gan: 100000, ganMax: 100000, maxRounds: 1,
  });
  duelRound(st, duel, { tier: 'miss', stance: 'guard' });
  assert.equal(duel.result, 'lose');
  duelFinish(st, duel);
  assert.equal(st.shadow, 3);

  const noRing = setup('wizard');
  noRing.ring.holder = null;
  noRing.shadow = 2;
  const unheld = duelStart(noRing, 0, {
    key: 'no-ring-test', role: 'trial', power: 100000, gan: 100000, ganMax: 100000, maxRounds: 1,
  });
  duelRound(noRing, unheld, { tier: 'miss', stance: 'guard' });
  duelFinish(noRing, unheld);
  assert.equal(noRing.shadow, 2);
});

check('đầu đàn mạnh hơn 35% và thưởng gấp đôi, rơi đồ tăng một bậc', () => {
  const st = setup();
  const ordinary = monsterFor(st, 0, { role: 'trial', region: 0, regions: 2, salt: 'elite-check' });
  const elite = monsterFor(st, 0, { role: 'trial', region: 0, regions: 2, salt: 'elite-check', elite: true });
  assert.equal(elite.elite, true);
  assert.equal(elite.power, Math.round(ordinary.power * 1.35));
  assert.equal(elite.gan, Math.round(elite.power * CONFIG.ganMult));

  const ctx = { kind: 'trial', tier: 'rare', region: 0, regions: 2, diff: 1, salt: 'elite-reward' };
  const regularState = setup();
  const eliteState = setup();
  regularState.players[0].rpg.flags.clover = 1;
  eliteState.players[0].rpg.flags.clover = 1;
  const regular = grantReward(regularState, 0, ctx);
  const rewardedElite = grantReward(eliteState, 0, { ...ctx, elite: true });
  assert.equal(rewardedElite.exp, regular.exp * 2);
  assert.equal(rewardedElite.gold, regular.gold * 2);
  assert.equal(ITEM_BY_KEY.get(regular.loot.key).tier, 2);
  assert.equal(ITEM_BY_KEY.get(rewardedElite.loot.key).tier, 3);
});

check('đặc tính có cho mọi họ vũ khí', () => {
  const st = setup();
  for (const type of weaponTypes) {
    assert.ok(TRAITS[type], `Thiếu đặc tính ${type}`);
    const item = addItem(st.players[0], `${type}_0`);
    equip(st.players[0], item.uid);
    assert.equal(traitOf(st.players[0]).key, TRAITS[type].key, type);
  }
  assert.ok(TRAITS.shield_round && TRAITS.lantern);
});

check('đội cùng vùng tăng sức ở boss, không tăng ở trial', () => {
  const st = createGame({ players: [{ name: 'A', race: 'hobbit' }, { name: 'B', race: 'elf' }], seed: 35, regions: ['hills', 'volcano'] });
  for (const p of st.players) p.rpg = newRpg(p.race);
  st.players[1].pos = st.players[0].pos;
  st.ring.holder = null;
  const alone = derived(st.players[0]).power;
  assert.equal(teamPower(st, 0, 'trial'), alone);
  assert.equal(teamPower(st, 0, 'gate'), Math.min(alone * 1.6, alone * 1.25));
});

check('duel thuần JSON và bắn trước', () => {
  const st = setup();
  const bow = addItem(st.players[0], 'bow_0');
  equip(st.players[0], bow.uid);
  const mon = { key: 'folded-beast', role: 'trial', power: 40, gan: 100, ganMax: 100, maxRounds: 3 };
  const duel = duelStart(st, 0, mon);
  assert.ok(duel.dealtTotal > 0);
  const before = JSON.parse(JSON.stringify(duel));
  assert.deepEqual(JSON.parse(JSON.stringify(duel)), before);
  const result = duelRound(st, duel, { tier: 'rare', stance: 'steady' });
  assert.equal(typeof result.text.vi, 'string');
  assert.equal(typeof result.text.en, 'string');
  assert.doesNotThrow(() => JSON.stringify(duel));
});

check('mọi hạng, thế và họ vũ khí đều kết thúc đúng hạn', () => {
  const tiers = Object.keys(CONFIG.q);
  const st = setup();
  for (const type of weaponTypes) {
    const p = st.players[0];
    p.rpg.equip.weapon = null;
    p.rpg.bag.length = 0;
    const item = addItem(p, `${type}_0`);
    equip(p, item.uid);
    for (const tier of tiers) {
      for (const stance of Object.keys(STANCES)) {
        fullHeal(p);
        const duel = duelStart(st, 0, {
          key: 'folded-test', role: 'trial', effect: null, power: 1, gan: 100000,
          ganMax: 100000, maxRounds: 2,
        });
        assert.equal(JSON.parse(JSON.stringify(duel)).pid, 0);
        let result;
        for (let round = 0; round < duel.mon.maxRounds && !duel.done; round++) {
          result = duelRound(st, duel, { tier, stance });
        }
        assert.equal(duel.done, true, `${type}/${tier}/${stance}`);
        assert.ok(['win', 'lose'].includes(duel.result));
        assert.equal(result.done, true);
        const finished = duelFinish(st, duel);
        assert.equal(finished.result, duel.result);
        assert.ok(finished.hpLost >= 0);
      }
    }
  }
  assert.ok(hpOf(st.players[0]) > 0);
});

console.log(`Kiểm thử trận giấy: ${passed} đạt, ${failures.length} trượt`);
if (failures.length) {
  console.error(failures.join('\n\n'));
  process.exitCode = 1;
}
