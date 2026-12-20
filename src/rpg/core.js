import {
  STATS, RACE_BASE, GRADE, RARITY, RARITY_KEYS, SLOTS, BAG_MAX, MAX_LEVEL,
  ITEMS, ITEM_BY_KEY, CONSUMABLES, CONSUMABLE_BY_KEY, TIER_NAME,
} from './data.js';
import { OUTCOME } from '../rules.js';
import { TIERS } from '../quiz.js';
import { rngFrom } from '../bestiary.js';
import { expectedPower } from './combat.js';

export const TIER_ORDER = TIERS.filter((tier) => Object.hasOwn(OUTCOME, tier));
const MAX_TIER_RANK = TIER_ORDER.length - 1;
const KIND_BASE = { trial: 1, peril: 1.3, trap: 0.6, deadly: 1.4, gate: 2, doom: 4, haven: 0, quest: 1.6 };
const LOOT_CHANCE = { trial: 0.10, peril: 0.14, trap: 0.04, deadly: 0.18, gate: 0.35, doom: 1, quest: 0.30 };
const OPEN_RARITY_KINDS = new Set(['gate', 'doom', 'deadly', 'quest', 'peril']);
const BASE_STATS = Object.fromEntries(STATS.map((stat) => [stat, 5]));

export function tierRank(tier) {
  const rank = TIER_ORDER.indexOf(tier);
  if (rank < 0) throw new Error('invalid_tier');
  return rank;
}

function hashSalt(...parts) {
  const text = parts.join('|');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function randomFor(seed, ...salt) {
  return rngFrom(Number(seed) || 0, hashSalt(...salt));
}

function fail(code) {
  throw new Error(code);
}

function raceStats(race) {
  const base = RACE_BASE[race] || {};
  return Object.fromEntries(STATS.map((stat) => [stat, 5 + (Number(base[stat]) || 0)]));
}

function blankEquip() {
  return Object.fromEntries(SLOTS.map((slot) => [slot, null]));
}

export function newRpg(race) {
  return {
    v: 1,
    level: 1,
    exp: 0,
    points: 0,
    stats: raceStats(race),
    gold: 0,
    equip: blankEquip(),
    bag: [],
    flags: {},
    kills: 0,
    nextUid: 1,
  };
}

export function hpOf(p) {
  const rpg = ensureRpg(p).rpg;
  const maxHp = derived(p).maxHp;
  if (!Number.isFinite(Number(rpg.hp))) rpg.hp = maxHp;
  rpg.hp = Math.max(0, Math.min(maxHp, Math.round(Number(rpg.hp))));
  return rpg.hp;
}

export function setHp(p, n) {
  const rpg = ensureRpg(p).rpg;
  const maxHp = derived(p).maxHp;
  rpg.hp = Math.max(0, Math.min(maxHp, Math.round(Number(n) || 0)));
  return rpg.hp;
}

export function healHp(p, amount) {
  const before = hpOf(p);
  const maxHp = derived(p).maxHp;
  const requested = amount && Number.isFinite(Number(amount.pct))
    ? Math.round(maxHp * Math.max(0, Number(amount.pct)))
    : Math.round(Math.max(0, Number(amount?.n) || 0));
  const after = setHp(p, before + requested);
  return after - before;
}

export function regenTurn(p) {
  return healHp(p, { pct: 0.1 });
}

export function fullHeal(p) {
  return setHp(p, derived(p).maxHp);
}

export function ensureRpg(p) {
  if (!p || typeof p !== 'object') fail('invalid_player');
  if (!p.rpg || typeof p.rpg !== 'object') p.rpg = newRpg(p.race);
  const rpg = p.rpg;
  const initial = raceStats(p.race);
  rpg.v = 1;
  rpg.level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(rpg.level) || 1)));
  rpg.exp = Math.max(0, Math.floor(Number(rpg.exp) || 0));
  rpg.points = Math.max(0, Math.floor(Number(rpg.points) || 0));
  rpg.gold = Math.max(0, Math.floor(Number(rpg.gold) || 0));
  rpg.kills = Math.max(0, Math.floor(Number(rpg.kills) || 0));
  rpg.stats = rpg.stats && typeof rpg.stats === 'object' ? rpg.stats : initial;
  for (const stat of STATS) {
    rpg.stats[stat] = Math.max(0, Math.min(99, Math.floor(Number(rpg.stats[stat] ?? initial[stat]) || 0)));
  }
  rpg.equip = rpg.equip && typeof rpg.equip === 'object' ? rpg.equip : blankEquip();
  for (const slot of SLOTS) rpg.equip[slot] ??= null;
  rpg.bag = Array.isArray(rpg.bag) ? rpg.bag : [];
  rpg.flags = rpg.flags && typeof rpg.flags === 'object' ? rpg.flags : {};
  rpg.nextUid = Math.max(1, Math.floor(Number(rpg.nextUid) || 1));
  return p;
}

export function expToNext(level) {
  const L = Math.max(1, Math.floor(Number(level) || 1));
  return Math.round(30 * L ** 1.5);
}

export function gainExp(p, n) {
  const rpg = ensureRpg(p).rpg;
  const gained = Math.max(0, Math.floor(Number(n) || 0));
  rpg.exp += gained;
  let levels = 0;
  while (rpg.level < MAX_LEVEL && rpg.exp >= expToNext(rpg.level)) {
    rpg.exp -= expToNext(rpg.level);
    rpg.level++;
    rpg.points += 3;
    levels++;
  }
  if (rpg.level >= MAX_LEVEL) rpg.exp = Math.min(rpg.exp, expToNext(MAX_LEVEL) - 1);
  if (levels) fullHeal(p);
  return { gained, levels };
}

export function spendPoint(p, stat) {
  const rpg = ensureRpg(p).rpg;
  if (!STATS.includes(stat)) fail('invalid_stat');
  if (rpg.points < 1) fail('no_points');
  if (rpg.stats[stat] >= 99) fail('stat_max');
  rpg.points--;
  rpg.stats[stat]++;
  return rpg.stats[stat];
}

function lookupItem(value) {
  if (!value) return null;
  if (typeof value === 'string') return ITEM_BY_KEY.get(value) || CONSUMABLE_BY_KEY.get(value) || null;
  return ITEM_BY_KEY.get(value.key) || CONSUMABLE_BY_KEY.get(value.key) || null;
}

function itemFx(item) {
  return item?.fx || {};
}

export function setInfo(p) {
  const rpg = ensureRpg(p).rpg;
  const counts = Array(TIER_NAME.length).fill(0);
  for (const slot of SLOTS) {
    const item = lookupItem(rpg.equip[slot]);
    if (item && Number.isInteger(item.tier) && item.tier >= 0 && item.tier < counts.length) {
      counts[item.tier]++;
    }
  }
  const count = Math.max(...counts);
  if (count < 2) return null;
  let tier = counts.lastIndexOf(count);
  const marks = (tier === 0
    ? [{ n: 3, pct: 4 }, { n: 5, pct: 10 }]
    : [{ n: 3, pct: 4 }, { n: 5, pct: 10 }, { n: 7, pct: 18 }]
  ).map((mark) => ({ ...mark, active: count >= mark.n }));
  return {
    tier,
    name: { vi: `Bộ ${TIER_NAME[tier].vi}`, en: `${TIER_NAME[tier].en} Set` },
    count,
    marks,
  };
}

export function itemPower(inst, p) {
  const item = lookupItem(inst);
  if (!item || !item.base) return { power: 0, affinity: 0, penalty: 1, req: true };
  const rpg = ensureRpg(p).rpg;
  const rarityMult = RARITY[item.rarity]?.mult ?? RARITY[RARITY_KEYS[item.tier]]?.mult ?? 1;
  const enh = Math.max(0, Math.min(10, Math.floor(Number(inst.enh) || 0)));
  const baseVal = (Number(item.base.atk ?? item.base.def) || 0) * rarityMult * (1 + 0.08 * enh);
  let scaleBonus = 0;
  for (const [stat, grade] of Object.entries(item.scale || {})) {
    scaleBonus += baseVal * (GRADE[grade] || 0) * Math.min(rpg.stats[stat] || 0, 60) / 60;
  }
  const req = itemRequirements(p, item);
  const penalty = req ? 1 : 0.6;
  return {
    power: Math.round((baseVal + scaleBonus) * penalty),
    affinity: Math.round((scaleBonus / (baseVal || 1)) * 100),
    penalty,
    req,
  };
}

function itemRequirements(p, item) {
  const rpg = ensureRpg(p).rpg;
  if (rpg.level < (Number(item.lvl) || 1)) return false;
  return Object.entries(item.req || {}).every(([stat, value]) => rpg.stats[stat] >= value);
}

export function canEquip(p, inst) {
  const item = lookupItem(inst);
  if (!item || !item.slot || !SLOTS.includes(item.slot) || item.slot === 'relic' && !item.base && !item.bonus && !item.fx) return false;
  return itemRequirements(p, item);
}

function newUid(rpg) {
  return String(rpg.nextUid++);
}

function countBagSlots(bag) {
  return bag.length;
}

function addItemToBag(rpg, key, count = 1) {
  const item = lookupItem(key);
  if (!item) fail('unknown_item');
  const qty = Math.floor(Number(count));
  if (!Number.isFinite(qty) || qty < 1) fail('invalid_count');
  if (item.slot === 'use') {
    const stack = rpg.bag.find((entry) => entry.key === item.key && entry.count);
    if (stack) {
      stack.count += qty;
      return stack;
    }
    if (countBagSlots(rpg.bag) >= BAG_MAX) return null;
    const stackInst = { uid: newUid(rpg), key: item.key, count: qty };
    rpg.bag.push(stackInst);
    return stackInst;
  }
  if (countBagSlots(rpg.bag) + qty > BAG_MAX) return null;
  let first = null;
  for (let i = 0; i < qty; i++) {
    const inst = { uid: newUid(rpg), key: item.key, enh: 0 };
    first ||= inst;
    rpg.bag.push(inst);
  }
  return first;
}

export function addItem(p, key, count = 1) {
  return addItemToBag(ensureRpg(p).rpg, key, count);
}

function findInventory(p, uid) {
  const rpg = ensureRpg(p).rpg;
  const index = rpg.bag.findIndex((inst) => inst.uid === uid);
  if (index >= 0) return { rpg, inst: rpg.bag[index], index, slot: null };
  const slot = SLOTS.find((s) => rpg.equip[s]?.uid === uid);
  if (slot) return { rpg, inst: rpg.equip[slot], index: -1, slot };
  return null;
}

function removeFromBag(found) {
  return found.rpg.bag.splice(found.index, 1)[0];
}

export function equip(p, uid) {
  const rpg = ensureRpg(p).rpg;
  const found = findInventory(p, uid);
  if (!found || found.index < 0) fail('item_not_in_bag');
  const item = lookupItem(found.inst);
  if (!canEquip(p, found.inst)) fail('requirements_not_met');
  const slot = item.slot;
  if (slot === 'use') fail('not_equipment');
  const incoming = removeFromBag(found);
  const outgoing = rpg.equip[slot];
  rpg.equip[slot] = incoming;
  if (outgoing) rpg.bag.push(outgoing);
  return outgoing;
}

export function unequip(p, slot) {
  const rpg = ensureRpg(p).rpg;
  if (!SLOTS.includes(slot)) fail('invalid_slot');
  const inst = rpg.equip[slot];
  if (!inst) return null;
  if (rpg.bag.length >= BAG_MAX) return null;
  rpg.equip[slot] = null;
  rpg.bag.push(inst);
  return inst;
}

export function dropItem(p, uid) {
  const found = findInventory(p, uid);
  if (!found) fail('item_not_found');
  if (found.index >= 0) return removeFromBag(found);
  const inst = found.rpg.equip[found.slot];
  found.rpg.equip[found.slot] = null;
  return inst;
}

export function shopPrice(itemOrKey, atHaven = true) {
  const item = lookupItem(itemOrKey) || (typeof itemOrKey === 'object' ? itemOrKey : null);
  if (!item) fail('unknown_item');
  const price = Math.max(0, Math.floor(Number(item.price) || 0));
  return atHaven ? price : Math.round(price * 1.25);
}

export function sellItem(p, uid, atHaven) {
  if (!atHaven) fail('not_haven');
  const found = findInventory(p, uid);
  if (!found) fail('item_not_found');
  const item = lookupItem(found.inst);
  const count = found.inst.count || 1;
  const gold = Math.round(shopPrice(item, true) * 0.4 * count);
  if (found.index >= 0) removeFromBag(found);
  else found.rpg.equip[found.slot] = null;
  found.rpg.gold += gold;
  return gold;
}

export function buyItem(p, key, price) {
  const rpg = ensureRpg(p).rpg;
  const item = lookupItem(key);
  if (!item) fail('unknown_item');
  if (item.slot !== 'use' && (!item.shop || item.tier > 1 || item.slot === 'relic')) fail('not_for_sale');
  const cost = price === undefined ? shopPrice(item, true) : Math.max(0, Math.floor(Number(price)));
  if (!Number.isFinite(cost)) fail('invalid_price');
  if (rpg.gold < cost) fail('not_enough_gold');
  const inst = addItemToBag(rpg, item.key, 1);
  if (!inst) fail('bag_full');
  rpg.gold -= cost;
  return inst;
}

export function shopStock(seed, region) {
  const pool = ITEMS.filter((item) => item.shop && item.tier <= 1);
  const rng = randomFor(seed, 'shop', region);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 8).map((item) => item.key);
}

export function derived(p) {
  const rpg = ensureRpg(p).rpg;
  const stats = { ...rpg.stats };
  const fx = {};
  const set = setInfo(p);
  let itemAtk = 0;
  let itemDef = 0;
  const perItem = {};
  for (const slot of SLOTS) {
    const inst = rpg.equip[slot];
    if (!inst) continue;
    const item = lookupItem(inst);
    if (!item) continue;
    const result = itemPower(inst, p);
    perItem[slot] = result;
    if (item.base?.atk) itemAtk += result.power;
    if (item.base?.def) itemDef += result.power;
    for (const stat of STATS) stats[stat] += Number(item.bonus?.[stat]) || 0;
    for (const [key, value] of Object.entries(itemFx(item))) fx[key] = (fx[key] || 0) + (Number(value) || 0);
  }
  const pct = Math.max(0, ...(set?.marks || []).filter((mark) => mark.active).map((mark) => mark.pct));
  const setMult = 1 + pct / 100;
  const atk = Math.floor(rpg.level / 2) + Math.round(itemAtk * setMult);
  const def = Math.floor((rpg.stats.vit || 0) / 3) + Math.round(itemDef * setMult);
  if (set?.marks.some((mark) => mark.active && mark.n === 5)) fx.guard = (fx.guard || 0) + 3;
  if (set?.marks.some((mark) => mark.active && mark.n === 7)) fx.luck = (fx.luck || 0) + 5;
  const power = atk + Math.round(def * 0.8) + rpg.level * 2;
  const luk = stats.luk;
  const guard = Math.min(0.5, def / (def + 120) + (fx.guard || 0) / 100);
  const moveChance = Math.min(0.35, stats.dex * 0.005 + (fx.move || 0) / 100);
  const maxHp = Math.max(1, Math.round(expectedPower(0) * 2.2 + stats.vit * 4 + rpg.level * 5 + def * 0.4));
  return {
    atk, def, power,
    maxHp,
    crit: 0.05 + stats.luk * 0.005,
    dodge: stats.dex * 0.004,
    expMult: 1 + (stats.wis + (fx.exp || 0)) / 100,
    goldMult: 1 + Math.min(1, atk / 250) + (fx.gold || 0) / 100 + luk / 200,
    guard, moveChance,
    lootLuck: luk + (fx.luck || 0),
    stats,
    perItem,
    set,
  };
}

export function enhance(p, uid, rng) {
  const found = findInventory(p, uid);
  if (!found || found.inst.count) fail('item_not_found');
  const item = lookupItem(found.inst);
  const enh = Math.max(0, Math.floor(Number(found.inst.enh) || 0));
  if (enh >= 10) fail('max_enhancement');
  const cost = Math.round((Number(item.price) || 0) * 0.35 * (enh + 1));
  if (found.rpg.gold < cost) return { ok: false, cost, enh };
  found.rpg.gold -= cost;
  const target = enh + 1;
  const baseChance = target <= 3 ? 1 : target <= 6 ? 0.75 : target <= 8 ? 0.55 : 0.35;
  const chance = Math.min(1, baseChance + (derived(p).stats.luk / 400));
  const roll = typeof rng === 'function' ? rng() : randomFor(0, 'enhance', uid, enh)();
  const ok = roll < chance;
  if (ok) found.inst.enh = target;
  return { ok, cost, enh: found.inst.enh || 0 };
}

export function rewardFor({ kind, tier, region, regions, diff = 1, perfect = false }) {
  const rank = tierRank(tier);
  const base = KIND_BASE[kind];
  if (base === undefined) fail('invalid_kind');
  const regionCount = Math.max(1, Number(regions) || 1);
  const prog = 1 + (Number(region) || 0) / regionCount;
  const q = (tier === 'miss' ? 0.25 : 0.6 + 0.4 * rank / MAX_TIER_RANK) + (perfect ? 0.25 : 0);
  const difficulty = Math.max(1, Number(diff) || 1);
  return {
    exp: Math.round(24 * base * prog * q * (1 + (difficulty - 1) * 0.25)),
    gold: Math.round(18 * base * prog * q * (1 + (difficulty - 1) * 0.35)),
  };
}

function weightedPick(rng, entries) {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  if (total <= 0) return null;
  let roll = rng() * total;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll < 0) return entry.value;
  }
  return entries.at(-1)?.value ?? null;
}

export function rollLoot({ st, pid, kind, tier, region, regions, salt = '', lootBonus = 0, elite = false }) {
  const rank = tierRank(tier);
  const p = st?.players?.[pid];
  if (!p) fail('invalid_player');
  const stats = derived(p);
  const rng = randomFor(st.seed ?? st.boardSeed ?? 0, st.round ?? 0, pid, 'loot', salt, kind, region, tier);
  const forced = Boolean(p.rpg.flags.clover);
  if (forced) p.rpg.flags.clover = 0;
  let chance = (LOOT_CHANCE[kind] ?? 0) + stats.lootLuck / 400 + rank / 40;
  if (tier === 'miss') chance *= 0.3;
  chance *= 1 + Math.max(0, Number(lootBonus) || 0);
  if (forced) chance = 1;
  if (rng() >= Math.max(0, Math.min(1, chance))) return null;

  const regionCount = Math.max(1, Number(regions) || 1);
  const progress = Math.max(0, Math.min(1, (Number(region) || 0) / regionCount));
  const available = RARITY_KEYS.filter((key, index) =>
    (OPEN_RARITY_KINDS.has(kind) || index <= 2) &&
    (kind !== 'doom' || index >= 3) &&
    ITEMS.some((item) => item.tier === index),
  );
  const minTier = forced ? 2 : kind === 'doom' ? 3 : 0;
  const candidates = available.filter((key) => RARITY_KEYS.indexOf(key) >= minTier);
  const weights = [50, 30, 14, 5, 1.2, 0.3];
  const luckScale = Math.max(0.1, 1 + stats.lootLuck / 100);
  const rarity = weightedPick(rng, candidates.map((key) => {
    const index = RARITY_KEYS.indexOf(key);
    return { value: key, weight: weights[index] * (1 + progress * index * 0.12) * luckScale ** index };
  }));
  if (!rarity) return null;
  const rarityTier = Math.min(RARITY_KEYS.length - 1, RARITY_KEYS.indexOf(rarity) + (elite ? 1 : 0));
  let items = ITEMS.filter((item) => item.tier === rarityTier);
  const maxTier = Math.min(5, 2 + (elite ? 1 : 0));
  if (kind === 'trial' || kind === 'trap') items = items.filter((item) => item.tier <= maxTier);
  if (!OPEN_RARITY_KINDS.has(kind)) items = items.filter((item) => item.tier <= maxTier);
  if (kind === 'doom') items = items.filter((item) => item.tier >= 3);
  if (!items.length) return null;

  const bestStat = STATS.reduce((best, stat) => stats.stats[stat] > stats.stats[best] ? stat : best, STATS[0]);
  const compatible = items.filter((item) => item.scale?.[bestStat]);
  if (compatible.length && rng() < 0.4) items = compatible;
  return items[Math.floor(rng() * items.length)].key;
}

export function grantReward(st, pid, ctx = {}) {
  const p = st?.players?.[pid];
  if (!p) fail('invalid_player');
  ensureRpg(p);
  const rewardContext = { ...ctx, perfect: Boolean(ctx.perfect || ctx.flawless) };
  const base = rewardFor(rewardContext);
  const stats = derived(p);
  const ratioMult = ctx.ratio === undefined
    ? 1
    : Math.max(0.6, Math.min(2, 0.6 + Math.max(0, Number(ctx.ratio) || 0) * 0.7));
  const eliteMult = ctx.elite ? 2 : 1;
  const exp = Math.round(base.exp * stats.expMult * ratioMult * (ctx.lost ? 0.25 : 1)) * eliteMult;
  const gold = Math.round(base.gold * stats.goldMult * ratioMult) * eliteMult;
  const gained = gainExp(p, exp);
  p.rpg.gold += gold;
  const key = ctx.lost ? null : rollLoot({
    st, pid, ...ctx,
    lootBonus: ctx.ratio > 1.2 ? 0.5 : 0,
    elite: Boolean(ctx.elite),
  });
  const loot = key ? addItem(p, key) : null;
  const name = loot ? lookupItem(loot).name : null;
  const vi = `Nhận ${gained.gained} EXP và ${gold} vàng${name?.vi ? `; nhặt được ${name.vi}` : ''}.`;
  const en = `You gain ${gained.gained} EXP and ${gold} gold${name?.en ? `; you find ${name.en}` : ''}.`;
  return {
    exp: gained.gained, gold, levels: gained.levels, loot, text: { vi, en },
    ...(ctx.flawless ? { perfect: true } : {}),
  };
}

export function autoEquip(p) {
  const rpg = ensureRpg(p).rpg;
  let changed = 0;
  for (const slot of SLOTS) {
    const candidates = [...rpg.bag, rpg.equip[slot]].filter((inst) => {
      const item = lookupItem(inst);
      return inst && item?.slot === slot && item.slot !== 'use' && canEquip(p, inst);
    });
    if (!candidates.length) continue;
    candidates.sort((a, b) => itemPower(b, p).power - itemPower(a, p).power);
    const best = candidates[0];
    if (rpg.equip[slot]?.uid === best.uid) continue;
    const bagIndex = rpg.bag.findIndex((inst) => inst.uid === best.uid);
    if (bagIndex < 0) continue;
    rpg.bag.splice(bagIndex, 1);
    const old = rpg.equip[slot];
    rpg.equip[slot] = best;
    if (old) rpg.bag.push(old);
    changed++;
  }
  return changed;
}

export function guardRoll(st, pid, salt = '') {
  const p = st?.players?.[pid];
  if (!p) fail('invalid_player');
  ensureRpg(p);
  if (p.rpg.flags.shield) {
    p.rpg.flags.shield = 0;
    return true;
  }
  const chance = derived(p).guard;
  return randomFor(st.seed ?? st.boardSeed ?? 0, st.round ?? 0, pid, 'guard', salt)() < chance;
}

export function moveRoll(st, pid, salt = '') {
  const p = st?.players?.[pid];
  if (!p) fail('invalid_player');
  const chance = derived(p).moveChance;
  return randomFor(st.seed ?? st.boardSeed ?? 0, st.round ?? 0, pid, 'move', salt)() < chance;
}

export function useItem(st, pid, uid) {
  const p = st?.players?.[pid];
  if (!p) fail('invalid_player');
  const found = findInventory(p, uid);
  if (!found || found.index < 0) fail('item_not_in_bag');
  const item = lookupItem(found.inst);
  if (item?.slot !== 'use') fail('not_consumable');
  const effect = item.effect;
  const result = {};
  if (effect === 'oil') {
    st.shadow = Math.max(0, (Number(st.shadow) || 0) - 1);
    result.shadow = st.shadow;
  } else if (effect === 'cake') {
    result.exp = gainExp(p, Math.round(expToNext(p.rpg.level) * 0.25)).gained;
  } else if (effect === 'clover') {
    p.rpg.flags.clover = 1;
  } else if (effect === 'spring') {
    p.rpg.flags.shield = 1;
  } else if (effect === 'glue') {
    result.healed = healHp(p, { pct: 0.5 });
  } else if (effect === 'dew') {
    result.healed = healHp(p, { pct: 0.25 });
    p.rpg.flags.shield = 0;
  } else {
    fail('unknown_effect');
  }
  if (found.inst.count > 1) found.inst.count--;
  else removeFromBag(found);
  return { effect, ...result };
}

export function compare(p, instA, instB) {
  const a = itemPower(instA, p);
  const b = itemPower(instB, p);
  return { a, b, delta: b.power - a.power };
}
