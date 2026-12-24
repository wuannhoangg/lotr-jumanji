import { strict as assert } from 'node:assert';
import {
  ITEMS, ITEM_BY_KEY, CONSUMABLES, RARITY_KEYS, BAG_MAX, MAX_LEVEL,
} from '../src/rpg/data.js';
import { SHAPES } from '../src/rpg/icons.js';
import {
  TIER_ORDER, tierRank, newRpg, ensureRpg, expToNext, gainExp, spendPoint,
  derived, setInfo, itemPower, canEquip, equip, unequip, addItem, dropItem, sellItem,
  buyItem, shopStock, shopPrice, useItem, effectText, statDiff, enhance, rewardFor, rollLoot,
  grantReward, autoEquip, guardRoll, moveRoll, compare, hpOf, healHp, setHp,
  regenTurn, fullHeal,
} from '../src/rpg/core.js';

let passed = 0;
let failed = 0;
const failures = [];

function check(name, run) {
  try {
    run();
    passed++;
  } catch (error) {
    failed++;
    failures.push(`${name}: ${error?.stack || error}`);
  }
}

function player(race = 'hobbit') {
  return { id: 0, name: 'Test', race, rpg: newRpg(race) };
}

function game(p, seed = 41, round = 1) {
  return { seed, round, shadow: 4, players: [p] };
}

function expectCode(code, fn) {
  assert.throws(fn, (error) => error instanceof Error && error.message === code);
}

check('data keys and icons', () => {
  assert.equal(new Set(ITEMS.map((item) => item.key)).size, ITEMS.length);
  assert.equal(new Set(CONSUMABLES.map((item) => item.key)).size, CONSUMABLES.length);
  for (const item of ITEMS) {
    assert.ok(SHAPES.includes(item.icon.shape), `${item.key}: ${item.icon.shape}`);
    if (item.shop) assert.ok(item.tier <= 1, `${item.key} shop tier`);
    if (item.slot === 'relic') assert.equal(item.shop, false, `${item.key} relic shop flag`);
    assert.equal(ITEM_BY_KEY.get(item.key), item);
  }
});

check('answer tier order', () => {
  assert.deepEqual(TIER_ORDER, ['miss', 'plankton', 'tooclever', 'schooler', 'rare', 'deep', 'krillion']);
  assert.equal(tierRank('miss'), 0);
  assert.equal(tierRank('krillion'), 6);
  expectCode('invalid_tier', () => tierRank('unknown'));
});

check('race initialization and old save migration', () => {
  const p = ensureRpg({ race: 'hobbit' });
  assert.equal(p.rpg.stats.luk, 7);
  assert.equal(p.rpg.stats.dex, 6);
  assert.equal(p.rpg.level, 1);
  assert.equal(p.rpg.bag.length, 0);
  assert.equal(ensureRpg(p), p);
  assert.equal(hpOf(p), derived(p).maxHp);
});

check('experience, levels, and points', () => {
  const p = player();
  assert.equal(expToNext(1), 30);
  setHp(p, 1);
  assert.deepEqual(gainExp(p, 30), { gained: 30, levels: 1 });
  assert.equal(p.rpg.level, 2);
  assert.equal(p.rpg.points, 3);
  assert.equal(p.rpg.exp, 0);
  assert.equal(p.rpg.hp, derived(p).maxHp);
  assert.equal(spendPoint(p, 'str'), 6);
  assert.equal(p.rpg.points, 2);
  expectCode('invalid_stat', () => spendPoint(p, 'luck'));
});

check('item power and derived formula', () => {
  const p = player();
  p.rpg.level = 30;
  for (const stat of Object.keys(p.rpg.stats)) p.rpg.stats[stat] = 60;
  const sword = ITEM_BY_KEY.get('sword_0');
  const power = itemPower({ key: sword.key, enh: 2 }, p);
  assert.deepEqual(power, { power: 31, affinity: 120, penalty: 1, req: true });
  p.rpg.equip.weapon = { uid: 'w1', key: sword.key, enh: 2 };
  const d = derived(p);
  assert.equal(d.atk, 46);
  assert.equal(d.def, 20);
  assert.equal(d.power, 122);
  assert.equal(d.maxHp, Math.round(7 * 2.2 + 60 * 4 + 30 * 5 + d.def * 0.4));
  assert.equal(d.crit, 0.35);
  assert.equal(d.dodge, 0.24);
  assert.equal(d.perItem.weapon.power, 31);
  assert.equal(d.expMult, 1.6);
  assert.equal(d.goldMult, 1 + Math.min(1, d.atk / 250) + 60 / 200);
});

check('material set thresholds, tie break, and derived bonuses', () => {
  const p = player();
  const items = ['sword_1', 'shield_round_1', 'hat_cloth_1'];
  for (const [index, key] of items.entries()) {
    const item = ITEM_BY_KEY.get(key);
    p.rpg.equip[item.slot] = { uid: `set-${index}`, key };
  }
  const before = items.reduce((sum, key) => {
    const item = ITEM_BY_KEY.get(key);
    return sum + (item.base?.atk ? itemPower({ key }, p).power : 0);
  }, 0);
  const d = derived(p);
  assert.deepEqual(setInfo(p), {
    tier: 1, name: { vi: 'Bộ Lá non', en: 'Verdant Set' }, count: 3,
    marks: [{ n: 3, pct: 4, active: true }, { n: 5, pct: 10, active: false }, { n: 7, pct: 18, active: false }],
  });
  assert.equal(d.atk, Math.floor(p.rpg.level / 2) + Math.round(before * 1.04));

  const tied = player();
  for (const [index, key] of ['sword_1', 'shield_round_1', 'hat_cloth_1', 'robe_2', 'gloves_2', 'boots_soft_2'].entries()) {
    const item = ITEM_BY_KEY.get(key);
    tied.rpg.equip[item.slot] = { uid: `tie-${index}`, key };
  }
  assert.equal(setInfo(tied).tier, 2);
  assert.equal(setInfo(tied).count, 3);

  const seven = player();
  const sevenItems = ['sword_2', 'shield_round_2', 'hat_cloth_2', 'robe_2', 'gloves_2', 'boots_soft_2', 'cloak_short_2'];
  for (const [index, key] of sevenItems.entries()) {
    const item = ITEM_BY_KEY.get(key);
    seven.rpg.equip[item.slot] = { uid: `seven-${index}`, key };
  }
  const sevenSet = setInfo(seven);
  const sevenDerived = derived(seven);
  const gearFx = sevenItems.reduce((sum, key) => {
    const fx = ITEM_BY_KEY.get(key).fx || {};
    return { guard: sum.guard + (fx.guard || 0), luck: sum.luck + (fx.luck || 0) };
  }, { guard: 0, luck: 0 });
  assert.equal(sevenSet.marks.at(-1).active, true);
  assert.equal(sevenDerived.lootLuck, sevenDerived.stats.luk + gearFx.luck + 5);
  assert.equal(sevenDerived.guard, Math.min(0.5, sevenDerived.def / (sevenDerived.def + 120) + (gearFx.guard + 3) / 100));
});

check('tier zero has no seventh-piece milestone and missing RPG is safe', () => {
  const p = player();
  const slots = ['sword_0', 'shield_round_0', 'hat_cloth_0', 'robe_0', 'gloves_0', 'boots_soft_0', 'cloak_short_0'];
  for (const [index, key] of slots.entries()) {
    const item = ITEM_BY_KEY.get(key);
    p.rpg.equip[item.slot] = { uid: `wood-${index}`, key };
  }
  const set = setInfo(p);
  assert.equal(set.count, 7);
  assert.deepEqual(set.marks.map(({ n }) => n), [3, 5]);
  assert.equal(derived(p).lootLuck, derived(p).stats.luk);
  const unequipped = { race: 'hobbit' };
  assert.equal(setInfo(unequipped), null);
  assert.equal(derived(unequipped).set, null);
});

check('equipment requirements and swap', () => {
  const p = player();
  p.rpg.stats.str = 0;
  const sword = addItem(p, 'sword_0');
  assert.equal(canEquip(p, sword), false);
  expectCode('requirements_not_met', () => equip(p, sword.uid));
  p.rpg.stats.str = 5;
  assert.equal(canEquip(p, sword), true);
  assert.equal(equip(p, sword.uid), null);
  const replacement = addItem(p, 'greatsword_0');
  const old = equip(p, replacement.uid);
  assert.equal(old.key, 'sword_0');
  assert.equal(p.rpg.equip.weapon.key, 'greatsword_0');
  assert.equal(unequip(p, 'weapon').key, 'greatsword_0');
  assert.equal(p.rpg.equip.weapon, null);
  assert.equal(p.rpg.bag.length, 2);
  expectCode('invalid_slot', () => unequip(p, 'use'));
});

check('bag capacity, shopping, selling, and drops', () => {
  const p = player();
  p.rpg.gold = 1000;
  const bought = buyItem(p, 'oil_lamp');
  assert.equal(bought.count, 1);
  assert.equal(buyItem(p, 'oil_lamp').count, 2);
  assert.equal(shopPrice(ITEM_BY_KEY.get('sword_0'), false), Math.round(ITEM_BY_KEY.get('sword_0').price * 1.25));
  assert.equal(sellItem(p, bought.uid, true), Math.round(CONSUMABLES[0].price * 0.4 * 2));
  expectCode('not_haven', () => sellItem(p, 'missing', false));
  for (const item of ITEMS.filter((item) => item.slot !== 'use').slice(0, BAG_MAX)) {
    if (p.rpg.bag.length >= BAG_MAX) break;
    addItem(p, item.key);
  }
  assert.equal(p.rpg.bag.length, BAG_MAX);
  const gold = p.rpg.gold;
  assert.equal(addItem(p, 'sword_0'), null);
  expectCode('bag_full', () => buyItem(p, 'sword_0'));
  assert.equal(p.rpg.gold, gold);
  const removed = dropItem(p, p.rpg.bag[0].uid);
  assert.ok(removed.key);
  assert.equal(p.rpg.bag.length, BAG_MAX - 1);
});

check('consumable effects', () => {
  const p = player();
  const st = game(p);
  st.shadow = 3;
  const oil = addItem(p, 'oil_lamp', 2);
  assert.deepEqual(useItem(st, 0, oil.uid), { effect: 'oil', shadow: 2 });
  assert.equal(p.rpg.bag[0].count, 1);
  const cake = addItem(p, 'paper_cake');
  assert.equal(useItem(st, 0, cake.uid).exp, 8);
  const charm = addItem(p, 'clover_charm');
  useItem(st, 0, charm.uid);
  assert.equal(p.rpg.flags.clover, 1);
  const water = addItem(p, 'spring_water');
  useItem(st, 0, water.uid);
  assert.equal(p.rpg.flags.shield, 1);
  assert.equal(guardRoll(st, 0, 'shield-test'), true);
  assert.equal(p.rpg.flags.shield, 0);
  setHp(p, 1);
  const glue = addItem(p, 'paper_glue');
  assert.equal(useItem(st, 0, glue.uid).healed, Math.round(derived(p).maxHp * 0.5));
  const dew = addItem(p, 'morning_dew');
  p.rpg.flags.shield = 1;
  assert.equal(useItem(st, 0, dew.uid).healed, Math.round(derived(p).maxHp * 0.25));
  assert.equal(p.rpg.flags.shield, 1, 'morning dew keeps the shield');
  assert.equal(CONSUMABLES.find((item) => item.key === 'paper_glue').price, 35);
  assert.equal(CONSUMABLES.find((item) => item.key === 'morning_dew').price, 20);
});

check('item descriptions match what using the item really does', () => {
  const p = player();
  const st = game(p);
  st.shadow = 3;
  setHp(p, 1);
  const num = (text) => Number(/\d+/.exec(text)[0]);
  const glue = addItem(p, 'paper_glue', 2);
  const told = effectText(glue, p, st);
  assert.equal(told.useless, null);
  assert.equal(num(told.short.vi), useItem(st, 0, glue.uid).healed);
  const dew = addItem(p, 'morning_dew');
  assert.equal(num(effectText(dew, p, st).short.en), useItem(st, 0, dew.uid).healed);
  const cake = addItem(p, 'paper_cake');
  assert.equal(num(effectText(cake, p, st).short.vi), useItem(st, 0, cake.uid).exp);
  const oil = addItem(p, 'oil_lamp', 2);
  assert.match(effectText(oil, p, st).text.vi, /đang 3/);
  st.shadow = 0;
  assert.ok(effectText(oil, p, st).useless);
  setHp(p, derived(p).maxHp);
  assert.ok(effectText(glue, p, st).useless, 'healing at full paper is useless');
  const water = addItem(p, 'spring_water', 2);
  assert.equal(effectText(water, p, st).useless, null);
  useItem(st, 0, water.uid);
  assert.ok(effectText(water, p, st).useless, 'the shield is already up');
  const charm = addItem(p, 'clover_charm', 2);
  useItem(st, 0, charm.uid);
  assert.ok(effectText(charm, p, st).useless);
});

check('stat difference equals wearing the piece', () => {
  const p = player();
  p.rpg.level = MAX_LEVEL;
  for (const stat of Object.keys(p.rpg.stats)) p.rpg.stats[stat] = 30;
  const sword = addItem(p, 'sword_1');
  const rows = statDiff(p, sword);
  const before = derived(p);
  assert.equal(p.rpg.equip.weapon, null, 'asking changes nothing');
  equip(p, sword.uid);
  assert.equal(rows.find((row) => row.key === 'atk').delta, derived(p).atk - before.atk);
});

check('item stat bonuses count for scaling, not for requirements', () => {
  const p = player();
  p.rpg.level = MAX_LEVEL;
  for (const stat of Object.keys(p.rpg.stats)) p.rpg.stats[stat] = 30;
  const ring = ITEMS.find((item) => item.slot === 'ring' && item.bonus.str > 0);
  assert.ok(ring, 'a ring with a Strength bonus exists');
  const sword = addItem(p, 'greatsword_5');   // scales with str only
  equip(p, sword.uid);
  const bare = itemPower(p.rpg.equip.weapon, p).power;
  const bareAtk = derived(p).atk;
  const loose = addItem(p, ring.key);
  assert.equal(itemPower(p.rpg.equip.weapon, p).power, bare, 'a ring in the bag gives nothing');
  const told = statDiff(p, loose).find((row) => row.key === 'atk');
  equip(p, loose.uid);
  assert.ok(itemPower(p.rpg.equip.weapon, p).power > bare, 'the ring raises the sword');
  assert.equal(told.delta, derived(p).atk - bareAtk, 'the difference shown is the difference got');
  unequip(p, 'ring');
  assert.equal(itemPower(p.rpg.equip.weapon, p).power, bare);

  // requirements stay on base stats
  const item = ITEM_BY_KEY.get('greatsword_5');
  p.rpg.stats.str = item.req.str - 1;
  equip(p, loose.uid);
  assert.equal(canEquip(p, { key: item.key }), false);
  assert.equal(itemPower(p.rpg.equip.weapon, p).req, false);

  // a candidate is rated with its own bonus in place of the worn piece's
  p.rpg.stats.str = 30;
  const other = ITEMS.find((entry) => entry.slot === 'weapon' && entry.bonus.str > 0 && entry.scale.str);
  const candidate = addItem(p, other.key);
  const rated = itemPower(candidate, p).power;
  equip(p, candidate.uid);
  assert.equal(itemPower(p.rpg.equip.weapon, p).power, rated);
});

check('hit points clamp, heal, and recover each turn', () => {
  const p = player();
  const maxHp = derived(p).maxHp;
  assert.equal(setHp(p, maxHp + 20), maxHp);
  assert.equal(setHp(p, 0), 0);
  assert.equal(healHp(p, { pct: 0.5 }), Math.round(maxHp * 0.5));
  assert.equal(regenTurn(p), Math.round(maxHp * 0.1));
  assert.equal(fullHeal(p), maxHp);
  assert.equal(healHp(p, { n: 9 }), 0);
});

check('enhancement costs and deterministic outcomes', () => {
  const p = player();
  p.rpg.gold = 1000;
  const inst = addItem(p, 'sword_0');
  const cost = Math.round(ITEM_BY_KEY.get(inst.key).price * 0.35);
  assert.deepEqual(enhance(p, inst.uid, () => 0), { ok: true, cost, enh: 1 });
  assert.equal(p.rpg.gold, 1000 - cost);
  inst.enh = 8;
  const before = p.rpg.gold;
  const result = enhance(p, inst.uid, () => 0.999);
  assert.equal(result.ok, false);
  assert.equal(result.enh, 8);
  assert.ok(p.rpg.gold < before);
  inst.enh = 10;
  expectCode('max_enhancement', () => enhance(p, inst.uid, () => 0));
});

check('rewards, seeded loot, and repeatability', () => {
  const p1 = player();
  const p2 = player();
  const st1 = game(p1, 909, 7);
  const st2 = game(p2, 909, 7);
  const ctx = { kind: 'trial', tier: 'rare', region: 2, regions: 8, diff: 2, salt: 'fixed' };
  assert.deepEqual(rewardFor(ctx), { exp: 33, gold: 26 });
  const a = grantReward(st1, 0, ctx);
  const b = grantReward(st2, 0, ctx);
  assert.deepEqual(a, b);
  assert.equal(p1.rpg.gold, a.gold);
  assert.equal(p1.rpg.bag.length, a.loot ? 1 : 0);
  const stockA = shopStock(88, 3);
  assert.deepEqual(stockA, shopStock(88, 3));
  assert.equal(stockA.length, 8);
});

check('contextual rewards and loss outcome', () => {
  const p = player();
  const st = game(p, 101, 2);
  const standard = grantReward(st, 0, { kind: 'trial', tier: 'rare', region: 2, regions: 8, diff: 1, salt: 'ratio', ratio: 1 });
  const low = grantReward(game(player(), 101, 2), 0, {
    kind: 'trial', tier: 'rare', region: 2, regions: 8, diff: 1, salt: 'ratio', ratio: 1, lost: true,
  });
  assert.equal(low.exp, Math.round(standard.exp * 0.25));
  assert.equal(low.loot, null);
  const perfect = grantReward(game(player(), 101, 2), 0, {
    kind: 'trial', tier: 'rare', region: 2, regions: 8, diff: 1, salt: 'perfect', ratio: 2, flawless: true,
  });
  assert.equal(perfect.perfect, true);
  assert.ok(perfect.exp > standard.exp);
});

check('500 seeded trial loot rolls stay within rarity bounds', () => {
  const counts = Array(RARITY_KEYS.length).fill(0);
  let total = 0;
  for (let round = 1; round <= 500; round++) {
    const st = game(player(), 2026, round);
    const key = rollLoot({ st, pid: 0, kind: 'trial', tier: 'rare', region: 4, regions: 10 });
    if (!key) continue;
    total++;
    counts[ITEM_BY_KEY.get(key).tier]++;
  }
  assert.ok(total > 30 && total < 160, `drops ${total}`);
  assert.ok(counts[0] > counts[1], `common ${counts[0]} should exceed fine ${counts[1]}`);
  assert.ok(counts[1] > 0 && counts[2] > 0, `fine ${counts[1]}, rare ${counts[2]}`);
  const epicPlus = counts.slice(3).reduce((sum, count) => sum + count, 0);
  assert.ok(epicPlus / total < 0.06, `epic+ share ${epicPlus}/${total}`);
});

check('automatic equipment and comparison', () => {
  const p = player();
  p.rpg.level = MAX_LEVEL;
  for (const stat of Object.keys(p.rpg.stats)) p.rpg.stats[stat] = 60;
  const weak = addItem(p, 'sword_0');
  const strong = addItem(p, 'sword_1');
  assert.equal(compare(p, weak, strong).delta > 0, true);
  assert.equal(autoEquip(p), 1);
  assert.equal(p.rpg.equip.weapon.key, 'sword_1');
  assert.equal(p.rpg.bag.some((inst) => inst.uid === weak.uid), true);
});

check('seeded defensive and movement rolls, JSON save shape', () => {
  const st = game(player(), 120, 4);
  assert.equal(guardRoll(st, 0, 'same'), guardRoll(game(player(), 120, 4), 0, 'same'));
  assert.equal(moveRoll(st, 0, 'same'), moveRoll(game(player(), 120, 4), 0, 'same'));
  const copy = JSON.parse(JSON.stringify(st.players[0].rpg));
  assert.deepEqual(copy, st.players[0].rpg);
});

console.log(`RPG tests: ${passed} passed, ${failed} failed`);
if (failures.length) console.error(failures.join('\n\n'));
if (failed) process.exitCode = 1;
