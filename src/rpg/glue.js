import * as C from './core.js';
import { CONSUMABLES, ITEM_BY_KEY, STATS } from './data.js';
import { rngFrom } from '../bestiary.js';

const OPS = new Set(['equip', 'unequip', 'use', 'drop', 'sell', 'buy', 'enhance', 'stat', 'auto']);
const UID_OPS = new Set(['equip', 'use', 'drop', 'sell', 'enhance']);

function plainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function safeArgs(op, args) {
  if (!plainObject(args)) return null;
  const keys = Object.keys(args);
  if (keys.some((key) => ['__proto__', 'prototype', 'constructor'].includes(key))) return null;
  if (UID_OPS.has(op) || op === 'buy') {
    const key = UID_OPS.has(op) ? 'uid' : 'key';
    return keys.length === 1 && typeof args[key] === 'string' && args[key].length > 0 && args[key].length <= 24
      ? { [key]: args[key] }
      : null;
  }
  if (op === 'unequip') return keys.length === 1 && typeof args.slot === 'string' && args.slot.length > 0 && args.slot.length <= 24 ? { slot: args.slot } : null;
  if (op === 'stat') return keys.length === 1 && STATS.includes(args.stat) ? { stat: args.stat } : null;
  return op === 'auto' && keys.length === 0 ? {} : null;
}

export function rpgApply(st, pid, op, args = {}, { atHaven = false, region = 0 } = {}) {
  if (!OPS.has(op)) return { ok: false, error: 'invalid_op' };
  const a = safeArgs(op, args);
  if (!a) return { ok: false, error: 'invalid_args' };
  const p = st?.players?.[pid];
  if (!p) return { ok: false, error: 'invalid_player' };
  try {
    C.ensureRpg(p);
    let result;
    switch (op) {
      case 'equip': result = C.equip(p, a.uid); break;
      case 'unequip': result = C.unequip(p, a.slot); break;
      case 'use': result = C.useItem(st, pid, a.uid); break;
      case 'drop': result = C.dropItem(p, a.uid); break;
      case 'sell': result = C.sellItem(p, a.uid, atHaven); break;
      case 'buy': {
        const consumable = C.CONSUMABLE_BY_KEY?.get?.(a.key) || CONSUMABLES.find((item) => item.key === a.key);
        const item = ITEM_BY_KEY.get(a.key);
        const stock = C.shopStock(st.boardSeed ?? st.seed ?? 0, region);
        if (!consumable && !stock.includes(a.key)) return { ok: false, error: 'not_for_sale' };
        const price = C.shopPrice(item || consumable, atHaven);
        result = C.buyItem(p, a.key, price);
        break;
      }
      case 'enhance': {
        const seed = st.seed ?? st.boardSeed ?? 0;
        // every try draws a new number: without the counter a failed try repeated in the same round could only fail again (and take the gold each time)
        const tries = Math.max(0, Math.floor(Number(p.rpg.flags.enhTries) || 0));
        const rng = rngFrom(seed, (st.round || 0) * 100000 + pid * 1000 + Number(a.uid) + tries * 7919 * 100003);
        result = C.enhance(p, a.uid, rng);
        p.rpg.flags.enhTries = tries + 1;
        break;
      }
      case 'stat': result = C.spendPoint(p, a.stat); break;
      case 'auto': result = C.autoEquip(p); break;
    }
    return { ok: true, result };
  } catch (error) {
    return { ok: false, error: typeof error?.message === 'string' ? error.message : 'action_failed' };
  }
}

const EVENT_KINDS = { trial: 'trial', peril: 'peril', trap: 'trap', deadly: 'deadly', gate: 'gate', doom: 'doom', haven: 'haven' };

export function rewardCtx(st, pid, type, tier, teamRows = null, region = 0) {
  const p = st?.players?.[pid];
  if (!p || !Object.hasOwn(EVENT_KINDS, type)) return null;
  const top = C.TIER_ORDER.at(-1);
  const perfect = tier === top || (st.difficulty === 1 && Array.isArray(teamRows) && teamRows.length > 0 &&
    teamRows.every((row) => {
      const answerTier = row.tierEff ?? row.tier;
      return typeof answerTier === 'string' && answerTier !== 'miss';
    }));
  return {
    kind: EVENT_KINDS[type],
    tier,
    region: Math.max(0, Math.floor(Number(region) || 0)),
    regions: Math.max(1, Number(st.regions?.length) || 1),
    diff: st.difficulty,
    perfect,
    salt: `${st.round || 0}:${pid}:${p.pos}:${type}`,
  };
}
