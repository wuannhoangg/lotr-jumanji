import { POOLS, rngFrom } from '../bestiary.js';
import { regionAt, regionKeyAt } from '../board.js';
import { addShadow } from '../rules.js';
import { derived, hpOf, healHp, setHp, tierRank } from './core.js';
import { ITEM_BY_KEY } from './data.js';

export const CONFIG = {
  expectedCurve: [
    [0, 7], [0.2, 9], [0.4, 18.5], [0.6, 35], [0.8, 51.5], [1, 78],
  ],
  roleMult: { trial: 1.1, deadly: 1.3, gate: 1.55, doom: 1.65 },
  diffMult: [0, 0.85, 1, 1.25],
  jitter: [0.92, 1.08],
  ganMult: 0.8,
  monsterHit: 0.5,
  roleMonsterHit: { gate: 0.55 },
  ratioDamage: {
    trial: { min: 0.8, max: 1.05, multiplier: 0.9 },
    gate: { max: 0.5, multiplier: 0.8 },
    doom: { max: 0.4, multiplier: 0.65 },
  },
  playerDamage: 1,
  q: { miss: 0, plankton: 0.6, tooclever: 0.5, schooler: 0.8, rare: 1, deep: 1.25, krillion: 1.6 },
  atkMul: { strike: 1.3, steady: 1, guard: 0.7 },
  defMul: { strike: 1.4, steady: 1, guard: 0.5 },
  maxRounds: { trial: 3, deadly: 3, gate: 4, doom: 5 },
  critCap: 0.4,
  dodgeCap: 0.25,
  teammatePower: 0.25,
  teammateCap: 1.6,
  openingBow: 0.4,
  openingWhip: 0.3,
  tomeHeal: 0.08,
  parryMultiplier: 0.6,
  reachMultiplier: 0.7,
  bindMultiplier: 0.75,
  bellGuardMultiplier: 0.5,
  daggerCrit: 0.15,
  greatswordMissFactor: 1.6,
  cleaveMultiplier: 1.4,
  wandDamage: 1.1,
  lanternDamage: 1.1,
  crossbowReload: 1.6,
  clawFollowup: 1.15,
  wandDodge: 0.05,
  fanDodge: 0.2,
  staffIntDamage: 0.4,
  executeAt: 0.35,
  greatswordDamage: 1.25,
  missHitFactor: 1.6,
  strongAnswerHitFactor: 0.5,
  ordinaryAnswerHitFactor: 1,
};

export const STANCES = {
  strike: { atk: CONFIG.atkMul.strike, def: CONFIG.defMul.strike, vi: 'Công', en: 'Strike', desc: { vi: 'Đánh mạnh, đón đòn đau hơn.', en: 'Hit hard, but brace for a heavier blow.' } },
  steady: { atk: CONFIG.atkMul.steady, def: CONFIG.defMul.steady, vi: 'Vững', en: 'Steady', desc: { vi: 'Giữ nhịp đều giữa công và thủ.', en: 'Keep an even balance of attack and guard.' } },
  guard: { atk: CONFIG.atkMul.guard, def: CONFIG.defMul.guard, vi: 'Thủ', en: 'Guard', desc: { vi: 'Đón đòn nhẹ nhàng hơn.', en: 'Meet the returning blow more gently.' } },
};

const traitRows = [
  ['sword', 'parry', 'Đỡ đòn', 'Parry', 'Khi Trượt, đòn quái nhẹ đi.', 'A miss softens the monster’s blow.'],
  ['greatsword', 'heavy', 'Nặng tay', 'Heavy Hand', 'Gây thêm sát thương, nhưng không làm nhẹ đòn trả.', 'Deal more damage, but a correct answer will not soften the return blow.'],
  ['dagger', 'critical', 'Chí mạng', 'Critical Edge', 'Tăng khả năng gây chí mạng.', 'Raises the chance of a critical hit.'],
  ['axe', 'execute', 'Chẻ', 'Finisher', 'Khi Gan quái còn dưới 35%, đòn trúng sẽ kết liễu.', 'A hit finishes a monster below 35% Gan.'],
  ['greataxe', 'cleave', 'Bổ mạnh', 'Cleave', 'Đòn Hiếm trở lên gây thêm sát thương.', 'Rare answers and better deal extra damage.'],
  ['hammer', 'stun', 'Choáng', 'Stun', 'Đáp Hiếm trở lên khiến quái lỡ đòn trả.', 'Rare answers and better stun the monster.'],
  ['spear', 'reach', 'Tầm xa', 'Long Reach', 'Đòn quái nhẹ đi.', 'Monster blows deal less damage.'],
  ['bow', 'opening', 'Bắn trước', 'First Arrow', 'Bắn một đòn nhẹ trước hiệp đầu.', 'Fire a light shot before the first round.'],
  ['crossbow', 'reload', 'Nạp đạn', 'Reload', 'Mỗi hiệp chẵn gây thêm sát thương.', 'Deal extra damage on even rounds.'],
  ['staff', 'insight', 'Trí giả', 'Insight', 'Trí cộng thẳng vào sát thương.', 'Intellect adds directly to damage.'],
  ['wand', 'nimble', 'Nhanh nhẹn', 'Nimble', 'Tăng sát thương và né tránh.', 'Raises damage and dodge chance.'],
  ['tome', 'mending', 'Hồi phục', 'Mending', 'Đáp đúng hồi 8% Giấy tối đa.', 'A correct answer restores 8% of max HP.'],
  ['bell', 'resonance', 'Vang', 'Resonance', 'Đáp đúng làm nhẹ đòn quái kế tiếp.', 'A correct answer softens the next monster blow.'],
  ['whip', 'bind', 'Trói', 'Binding', 'Đòn quái nhẹ đi; mở đầu bằng một cú quất.', 'Soften monster blows and lash first.'],
  ['fan', 'glide', 'Lướt', 'Glide', 'Tăng né tránh.', 'Raises dodge chance.'],
  ['claw', 'tear', 'Rách', 'Rend', 'Đòn trúng giúp hiệp sau đau hơn.', 'A hit makes the next round hurt more.'],
  ['shield_round', 'shield', 'Chắn', 'Shield', 'Giảm đòn quái theo sức khiên.', 'Reduce monster damage by the shield’s base defense.'],
  ['shield_tower', 'shield', 'Chắn', 'Shield', 'Giảm đòn quái theo sức khiên.', 'Reduce monster damage by the shield’s base defense.'],
  ['shield_small', 'shield', 'Chắn', 'Shield', 'Giảm đòn quái theo sức khiên.', 'Reduce monster damage by the shield’s base defense.'],
  ['lantern', 'lantern', 'Đèn lồng', 'Lantern', 'Tăng sát thương và thêm một hiệp.', 'Raise damage and gain one round.'],
];

export const TRAITS = Object.fromEntries(traitRows.map(([type, key, vi, en, viDesc, enDesc]) =>
  [type, { key, vi, en, desc: { vi: viDesc, en: enDesc } }],
));

const VALID_TIERS = Object.keys(CONFIG.q);
const VALID_ROLES = Object.keys(CONFIG.roleMult);
const hash = (text) => {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
};
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function expectedPower(t) {
  const points = CONFIG.expectedCurve;
  const progress = clamp(Number(t) || 0, 0, 1);
  if (!Array.isArray(points) || !points.length) throw new Error('invalid_power_curve');
  if (progress <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [rightT, rightPower] = points[i];
    const [leftT, leftPower] = points[i - 1];
    if (progress <= rightT) {
      const span = rightT - leftT;
      return leftPower + (rightPower - leftPower) * (progress - leftT) / span;
    }
  }
  return points.at(-1)[1];
}

function equippedItem(p, slot) {
  const inst = p?.rpg?.equip?.[slot];
  return inst ? ITEM_BY_KEY.get(inst.key) : null;
}

export function traitOf(p) {
  const weapon = equippedItem(p, 'weapon');
  return weapon ? TRAITS[weapon.type] || null : null;
}

export function teamPower(st, pid, role) {
  const p = st?.players?.[pid];
  if (!p) throw new Error('invalid_player');
  const power = derived(p).power * (st.ring?.holder === pid ? 1.2 : 1);
  if (role !== 'gate' && role !== 'doom') return power;
  const ownRegion = regionAt(p.pos);
  const allies = st.players.filter((ally, index) =>
    index !== pid && !ally.fallen && regionAt(ally.pos) === ownRegion,
  ).length;
  return Math.min(power * CONFIG.teammateCap, power * (1 + allies * CONFIG.teammatePower));
}

export function monsterFor(st, pid, opts = {}) {
  const p = st?.players?.[pid];
  if (!p) throw new Error('invalid_player');
  const role = VALID_ROLES.includes(opts.role) ? opts.role : 'trial';
  const regionIndex = typeof opts.region === 'string'
    ? Math.max(0, st.regions?.indexOf(opts.region) ?? regionAt(p.pos))
    : Number.isFinite(Number(opts.region)) ? Number(opts.region) : regionAt(p.pos);
  const regionCount = Math.max(1, Number(opts.regions) || st.regions?.length || 1);
  const regionKey = typeof opts.region === 'string' ? opts.region : st.regions?.[regionIndex] || regionKeyAt(p.pos);
  let encounter = opts.monster;
  if (!encounter) {
    const source = POOLS[regionKey];
    const choices = role === 'gate' || role === 'doom'
      ? source?.bosses || []
      : (source?.normal || []).filter((entry) => entry.role === role);
    const fallback = choices.length ? choices : source?.normal || [];
    if (!fallback.length) throw new Error('unknown_region');
    const rng = rngFrom(st.boardSeed ?? st.seed ?? 0, hash(`monster:${opts.salt ?? ''}:${pid}:${role}:${regionIndex}`));
    encounter = fallback[Math.floor(rng() * fallback.length)];
  }
  const monster = typeof encounter === 'string'
    ? { monster: encounter, role }
    : encounter;
  const rng = rngFrom(st.boardSeed ?? st.seed ?? 0, hash(`power:${opts.salt ?? ''}:${pid}:${role}:${regionIndex}`));
  const jitter = CONFIG.jitter[0] + rng() * (CONFIG.jitter[1] - CONFIG.jitter[0]);
  const progress = clamp(regionIndex / Math.max(1, regionCount - 1), 0, 1);
  const difficulty = clamp(Math.round(Number(st.difficulty) || 2), 1, 3);
  const power = expectedPower(progress) * CONFIG.roleMult[role] * CONFIG.diffMult[difficulty] * jitter *
    (opts.elite === true ? 1.35 : 1);
  const itemTrait = traitOf(p);
  const offhand = equippedItem(p, 'offhand');
  const effect = opts.effect ?? monster.effect ?? null;
  const maxRounds = CONFIG.maxRounds[role] +
    (effect === 'ambush_chain' ? 1 : 0) +
    (offhand?.type === 'lantern' ? 1 : 0);
  return {
    key: monster.monster || monster.key || monster.name || 'paper-beast',
    role,
    effect,
    ...(opts.elite === true ? { elite: true } : {}),
    power: Math.max(1, Math.round(power)),
    gan: Math.max(1, Math.round(power * CONFIG.ganMult)),
    ganMax: Math.max(1, Math.round(power * CONFIG.ganMult)),
    maxRounds: Math.max(1, maxRounds),
  };
}

export function preview(st, pid, mon) {
  if (!mon || !Number.isFinite(Number(mon.power)) || Number(mon.power) <= 0) throw new Error('invalid_monster');
  const P = teamPower(st, pid, mon.role);
  const MP = Number(mon.power);
  const ratio = MP / Math.max(1, P);
  const verdict = verdictFor(ratio);
  return {
    P, MP, ratio, verdict, canRetreat: !['gate', 'doom', 'deadly'].includes(mon.role),
    ring: st.ring?.holder === pid,
  };
}

function verdictFor(ratio) {
  return ratio <= 0.67 ? 'overwhelm'
    : ratio <= 0.9 ? 'edge'
      : ratio <= 1.1 ? 'even'
        : ratio <= 1.5 ? 'weak' : 'dire';
}

export function regionAdvice(st, pid, regionIndex) {
  const p = st?.players?.[pid];
  if (!p) throw new Error('invalid_player');
  if (!p.rpg) return null;
  const count = st.regions?.length || 1;
  if (!Number.isInteger(regionIndex) || regionIndex < 0 || regionIndex >= count) throw new Error('invalid_region');
  const progress = regionIndex / Math.max(1, count - 1);
  const difficulty = clamp(Math.round(Number(st.difficulty) || 2), 1, 3);
  const rec = Math.max(1, Math.round(
    expectedPower(progress) * CONFIG.roleMult.trial * CONFIG.diffMult[difficulty],
  ));
  const mine = teamPower(st, pid, 'trial');
  const ratio = rec / Math.max(1, mine);
  return { rec, mine, ratio, verdict: verdictFor(ratio) };
}

function combatRng(st, duel) {
  const label = `duel:${st.round ?? 0}:${duel.pid}:${duel.round}`;
  return rngFrom(st.seed ?? 0, hash(label));
}

function weapons(p) {
  return { weapon: equippedItem(p, 'weapon'), offhand: equippedItem(p, 'offhand') };
}

function baseDamage(st, duel, tier, stance, rng, opening = false) {
  const p = st.players[duel.pid];
  const stats = derived(p);
  const { weapon, offhand } = weapons(p);
  const weaponTrait = traitOf(p)?.key;
  const q = opening ? 1 : CONFIG.q[tier];
  let multiplier = CONFIG.atkMul[stance];
  if (weaponTrait === 'heavy') multiplier *= CONFIG.greatswordDamage;
  if (weaponTrait === 'cleave' && !opening && tierRank(tier) >= tierRank('rare')) multiplier *= CONFIG.cleaveMultiplier;
  if (weaponTrait === 'nimble') multiplier *= CONFIG.wandDamage;
  if (weaponTrait === 'lantern' || offhand?.type === 'lantern') multiplier *= CONFIG.lanternDamage;
  if (weaponTrait === 'reload' && duel.round > 0 && duel.round % 2 === 0) multiplier *= CONFIG.crossbowReload;
  if (weaponTrait === 'tear' && duel.flags.clawReady) multiplier *= CONFIG.clawFollowup;
  let damage = Math.round(stats.power * CONFIG.playerDamage * q * multiplier);
  if (weaponTrait === 'insight') damage += Math.round(stats.stats.int * CONFIG.staffIntDamage);
  if (!opening && tier !== 'miss' && weaponTrait === 'critical') stats.crit += CONFIG.daggerCrit;
  let crit = false;
  if (!opening && tier !== 'miss') {
    crit = tier === 'krillion' || rng() < Math.min(CONFIG.critCap, stats.crit);
    if (crit) damage *= 2;
  }
  if (!opening && weaponTrait === 'execute' && duel.mon.gan / duel.mon.ganMax < CONFIG.executeAt && damage > 0) {
    damage = duel.mon.gan;
  }
  if (weaponTrait === 'tear' && !opening) duel.flags.clawReady = damage > 0;
  return { damage: Math.max(0, damage), crit, weaponTrait, offhand };
}

function inflictOpening(st, duel) {
  const p = st.players[duel.pid];
  const trait = traitOf(p)?.key;
  if (trait !== 'opening' && trait !== 'bind') return;
  const scale = trait === 'opening' ? CONFIG.openingBow : CONFIG.openingWhip;
  const hit = baseDamage(st, duel, 'schooler', 'steady', () => 1, true);
  hit.damage = Math.round(hit.damage * scale);
  duel.mon.gan = Math.max(0, duel.mon.gan - hit.damage);
  duel.dealtTotal += hit.damage;
  duel.flags.opening = hit.damage;
  if (duel.mon.gan <= 0) {
    duel.done = true;
    duel.result = 'win';
  }
}

export function duelStart(st, pid, mon) {
  if (!st?.players?.[pid] || !mon || !Number.isFinite(Number(mon.power))) throw new Error('invalid_duel');
  const p = st.players[pid];
  const maxHp = derived(p).maxHp;
  const initialHp = hpOf(p);
  const duel = {
    pid,
    mon: { ...mon, gan: Math.max(1, Math.round(Number(mon.gan) || Number(mon.ganMax) || Number(mon.power) * CONFIG.ganMult)),
      ganMax: Math.max(1, Math.round(Number(mon.ganMax) || Number(mon.gan) || Number(mon.power) * CONFIG.ganMult)),
      maxRounds: Math.max(1, Math.floor(Number(mon.maxRounds) || CONFIG.maxRounds[mon.role] || 3)) },
    round: 0,
    nerve: 0,
    hp: initialHp,
    hpMax: maxHp,
    bestTier: 'miss',
    hpLost: 0,
    dealtTotal: 0,
    log: [],
    flags: {},
    done: false,
    result: null,
  };
  inflictOpening(st, duel);
  if (duel.done) duel.log.push({ type: 'opening', damage: duel.flags.opening });
  return duel;
}

function hitFactor(tier, trait) {
  if (tier === 'miss') return trait === 'heavy' ? CONFIG.greatswordMissFactor : CONFIG.missHitFactor;
  if (trait === 'heavy') return CONFIG.ordinaryAnswerHitFactor;
  if (tier === 'rare' || tier === 'deep' || tier === 'krillion') return CONFIG.strongAnswerHitFactor;
  return CONFIG.ordinaryAnswerHitFactor;
}

function localizedText(vi, en) {
  return { vi, en };
}

export function duelRound(st, duel, { tier, stance } = {}) {
  if (!st?.players?.[duel?.pid] || duel.done) throw new Error('duel_not_active');
  if (!VALID_TIERS.includes(tier)) throw new Error('invalid_tier');
  if (!Object.hasOwn(STANCES, stance)) throw new Error('invalid_stance');
  const p = st.players[duel.pid];
  duel.round++;
  const rng = combatRng(st, duel);
  const beforeHp = hpOf(p);
  duel.hp = beforeHp;
  const { damage: dealt, crit, weaponTrait, offhand } = baseDamage(st, duel, tier, stance, rng);
  duel.mon.gan = Math.max(0, duel.mon.gan - dealt);
  duel.dealtTotal += dealt;
  if (tier !== 'miss' && tierRank(tier) > tierRank(duel.bestTier)) duel.bestTier = tier;

  let healed = 0;
  if (weaponTrait === 'mending' && tier !== 'miss') healed += healHp(p, { pct: CONFIG.tomeHeal });
  if (duel.mon.gan > 0) {
    const stunned = weaponTrait === 'stun' && tierRank(tier) >= tierRank('rare');
    let taken = 0;
    let dodged = false;
    if (!stunned) {
      let factor = hitFactor(tier, weaponTrait);
      if (duel.flags.bellGuard) {
        factor *= CONFIG.bellGuardMultiplier;
        duel.flags.bellGuard = false;
      }
      let damage = Number(duel.mon.power) * (CONFIG.roleMonsterHit[duel.mon.role] ?? CONFIG.monsterHit) *
        factor * CONFIG.defMul[stance] *
        (1 - derived(p).def / (derived(p).def + Number(duel.mon.power) * 0.8));
      const ratio = teamPower(st, duel.pid, duel.mon.role) / Number(duel.mon.power);
      const adjustment = CONFIG.ratioDamage[duel.mon.role];
      if (adjustment && ratio <= (adjustment.max ?? Infinity) && ratio >= (adjustment.min ?? 0)) {
        damage *= adjustment.multiplier;
      }
      if (weaponTrait === 'parry' && tier === 'miss') damage *= CONFIG.parryMultiplier;
      if (weaponTrait === 'reach') damage *= CONFIG.reachMultiplier;
      if (weaponTrait === 'bind') damage *= CONFIG.bindMultiplier;
      if (offhand?.type?.startsWith('shield_')) damage -= Number(offhand.base?.def) || 0;
      const dodgeChance = Math.min(CONFIG.dodgeCap,
        derived(p).dodge + (weaponTrait === 'nimble' ? CONFIG.wandDodge : 0) +
        (weaponTrait === 'glide' ? CONFIG.fanDodge : 0));
      dodged = rng() < dodgeChance;
      if (!dodged) taken = Math.max(0, Math.round(damage));
    }
    const actualTaken = Math.min(beforeHp, taken);
    duel.hp = setHp(p, beforeHp - actualTaken);
    duel.hpLost += actualTaken;
    if (weaponTrait === 'resonance' && tier !== 'miss') duel.flags.bellGuard = true;
    duel.nerve += tier === 'miss' ? 1 : 0;
    const roundLost = duel.hp <= 0;
    const roundsLost = duel.round >= duel.mon.maxRounds && duel.mon.gan > 0;
    if (roundLost || roundsLost) {
      duel.done = true;
      duel.result = 'lose';
    }
    duel.log.push({ round: duel.round, tier, stance, dealt, taken: actualTaken, crit, dodged, stunned, healed });
    const text = localizedText(
      `${dealt ? `Bạn gây ${dealt}${crit ? ' (chí mạng)' : ''}` : 'Đòn đánh chưa tìm được chỗ hở'}${actualTaken ? `, quái đánh trả ${actualTaken}` : dodged ? ', bạn né được đòn quái' : stunned ? ', quái khựng lại' : ''}.`,
      `${dealt ? `You deal ${dealt}${crit ? ' (critical)' : ''}` : 'Your strike finds no opening'}${actualTaken ? `, the monster returns ${actualTaken}` : dodged ? ', you slip past the monster’s blow' : stunned ? ', the monster falters' : ''}.`,
    );
    return {
      dealt, taken: actualTaken, crit, dodged, stunned, healed, text, nerve: duel.nerve, hp: duel.hp,
      done: duel.done, result: duel.done ? duel.result : null,
      reason: roundLost ? 'hp' : roundsLost ? 'rounds' : duel.mon.gan <= 0 ? 'gan' : null,
    };
  }

  duel.hp = hpOf(p);
  duel.done = true;
  duel.result = 'win';
  duel.log.push({ round: duel.round, tier, stance, dealt, taken: 0, crit, dodged: false, stunned: false, healed });
  const text = localizedText(
    `Bạn gây ${dealt}${crit ? ' (chí mạng)' : ''}; Gan quái đã cạn.`,
    `You deal ${dealt}${crit ? ' (critical)' : ''}; the monster’s Gan is spent.`,
  );
  return { dealt, taken: 0, crit, dodged: false, stunned: false, healed, text, nerve: duel.nerve,
    hp: duel.hp, done: true, result: 'win', reason: 'gan' };
}

export function duelFinish(st, duel) {
  if (!duel || !duel.done || !st?.players?.[duel.pid]) throw new Error('duel_not_finished');
  const p = st.players[duel.pid];
  const won = duel.result === 'win';
  if (!won && st.ring?.holder === duel.pid) addShadow(st, 1);
  const overkill = won && duel.round <= 1;
  const flawless = won && duel.hpLost === 0;
  if (!won) duel.hp = setHp(p, Math.round(duel.hpMax * 0.3));
  else duel.hp = hpOf(p);
  const P = teamPower(st, duel.pid, duel.mon.role);
  return {
    result: duel.result,
    bestTier: duel.bestTier,
    flawless,
    overkill,
    hpLost: duel.hpLost,
    ratio: Number(duel.mon.power) / Math.max(1, P),
  };
}
