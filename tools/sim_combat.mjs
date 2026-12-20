import * as R from '../src/rules.js';
import * as B from '../src/board.js';
import { pickRegions, rngFrom } from '../src/bestiary.js';
import {
  addItem, autoEquip, buyItem, derived, equip, fullHeal, grantReward, newRpg, regenTurn, shopPrice,
} from '../src/rpg/core.js';
import {
  CONFIG, duelFinish, duelRound, duelStart, expectedPower, monsterFor, teamPower,
} from '../src/rpg/combat.js';

const SIMS_PER_CELL = 3000;
const PROGRESSION_RUNS = 100;
const TIERS = ['miss', 'plankton', 'tooclever', 'schooler', 'rare', 'deep', 'krillion'];
const ACCEPTED_WEIGHTS = [0, 0.39, 0.08, 0.25, 0.17, 0.08, 0.03];
const RATIO_TARGETS = [
  { ratio: 1.5, bounds: [[0.92, 1], [0.88, 1], [0.80, 1], [0.70, 1]] },
  { ratio: 1, bounds: [[0.70, 0.82], [0.60, 0.72], [0.50, 0.62], [0.40, 0.55]] },
  { ratio: 0.6, bounds: [[0.30, 0.45], [0.22, 0.36], [0.15, 0.30], [0.08, 0.20]] },
];
const ROLES = ['trial', 'deadly', 'gate', 'doom'];

function chooseTier(rng, skill = 0.6) {
  if (rng() >= skill) return 'miss';
  let roll = rng();
  for (let i = 1; i < ACCEPTED_WEIGHTS.length; i++) {
    roll -= ACCEPTED_WEIGHTS[i];
    if (roll < 0) return TIERS[i];
  }
  return 'schooler';
}

function routeToEnd() {
  const queue = [0];
  const from = new Map([[0, null]]);
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (node === B.LAST) break;
    for (const next of B.NODES[node].next) {
      if (from.has(next)) continue;
      from.set(next, node);
      queue.push(next);
    }
  }
  if (!from.has(B.LAST)) throw new Error('board_route_missing');
  const route = [];
  for (let node = B.LAST; node != null; node = from.get(node)) route.push(node);
  return route.reverse();
}

function allocateBestPoint(p) {
  while (p.rpg.points > 0) {
    const before = derived(p).power;
    let best = 'str';
    let bestGain = -Infinity;
    for (const stat of Object.keys(p.rpg.stats)) {
      if (p.rpg.stats[stat] >= 99) continue;
      p.rpg.stats[stat]++;
      const gain = derived(p).power - before;
      p.rpg.stats[stat]--;
      if (gain > bestGain) {
        best = stat;
        bestGain = gain;
      }
    }
    p.rpg.stats[best]++;
    p.rpg.points--;
  }
}

function shopAtHaven(p, seed, region) {
  const candidates = new Set(BUYABLE_KEYS);
  for (const key of candidates) {
    const price = shopPrice(key, true);
    if (p.rpg.gold < price) continue;
    const before = derived(p).power;
    const copy = JSON.parse(JSON.stringify(p));
    if (copy.rpg.bag.length >= 24) continue;
    buyItem(copy, key, price);
    autoEquip(copy);
    const gain = derived(copy).power - before;
    if (gain <= 0) continue;
    const current = shopAtHaven.best;
    if (!current || gain > current.gain || gain === current.gain && price < current.price) {
      shopAtHaven.best = { key, price, gain };
    }
  }
  const best = shopAtHaven.best;
  shopAtHaven.best = null;
  if (!best) return false;
  buyItem(p, best.key, best.price);
  autoEquip(p);
  return true;
}

const BUYABLE_KEYS = [
  'sword_0', 'greatsword_0', 'dagger_0', 'axe_0', 'greataxe_0', 'hammer_0',
  'spear_0', 'bow_0', 'crossbow_0', 'staff_0', 'wand_0', 'tome_0', 'bell_0',
  'whip_0', 'fan_0', 'claw_0',
  'shield_round_0', 'shield_tower_0', 'shield_small_0', 'lantern_0',
  'hat_cloth_0', 'cap_leather_0', 'helm_iron_0', 'robe_0', 'armor_leather_0',
  'armor_plate_0', 'gloves_0', 'gauntlets_0', 'boots_soft_0', 'boots_iron_0',
  'cloak_short_0', 'cloak_long_0', 'ring_plain_0', 'ring_gem_0', 'ring_band_0',
  'amulet_round_0', 'amulet_drop_0', 'amulet_charm_0',
];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function runProgression(seed) {
  const regions = pickRegions(seed, { min: 6, max: 6 });
  const st = R.createGame({ players: [{ name: 'Bot', race: 'hobbit' }], seed, regions, difficulty: 2 });
  const p = st.players[0];
  p.rpg = newRpg(p.race);
  const regionPowers = Array.from({ length: regions.length }, () => []);
  const route = routeToEnd();
  let encounter = 0;
  const rng = rngFrom(seed, 31009);
  for (const nodeId of route) {
    const node = B.NODES[nodeId];
    const region = node.region;
    const role = ['trial', 'deadly', 'gate', 'doom'].includes(node.type) ? node.type : null;
    if (role) {
      const mon = monsterFor(st, 0, { role, region, regions: regions.length, salt: `${seed}:${nodeId}` });
      const duel = duelStart(st, 0, mon);
      let tier = 'miss';
      while (!duel.done) {
        tier = chooseTier(rng);
        const stance = duel.hp / duel.hpMax < 0.4 ? 'guard'
          : duel.mon.gan / duel.mon.ganMax < 0.35 ? 'strike' : 'steady';
        duelRound(st, duel, { tier, stance });
      }
      const finish = duelFinish(st, duel);
      const rewardTier = duel.result === 'win' ? duel.bestTier : 'miss';
      grantReward(st, 0, {
        kind: role, tier: rewardTier, region, regions: regions.length, diff: st.difficulty,
        ratio: finish.ratio, overkill: finish.overkill, flawless: finish.flawless,
        lost: duel.result === 'lose', salt: `progress:${seed}:${encounter++}`,
      });
      autoEquip(p);
      allocateBestPoint(p);
      regionPowers[region].push(derived(p).power);
      regenTurn(p);
    } else {
      regionPowers[region].push(derived(p).power);
      regenTurn(p);
    }
    if (node.type === 'haven') {
      while (shopAtHaven(p, seed, region)) {}
      allocateBestPoint(p);
    }
  }
  const values = regionPowers.map((powers, index) => ({
    t: index / Math.max(1, regions.length - 1),
    power: median(powers.length ? powers : [derived(p).power]),
  }));
  return values;
}

function deriveExpectedCurve() {
  const samples = Array.from({ length: PROGRESSION_RUNS }, (_, i) => runProgression(40000 + i));
  const points = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
    const at = samples.map((row) => row.reduce((best, point) =>
      Math.abs(point.t - t) < Math.abs(best.t - t) ? point : best,
    row[0]).power);
    return { t, power: Math.round(median(at) * 10) / 10 };
  });
  return points;
}

function profileFor(seed) {
  const st = R.createGame({ players: [{ name: 'Bot', race: 'dwarf' }], seed, regions: ['hills', 'volcano'], difficulty: 2 });
  const p = st.players[0];
  p.rpg = newRpg(p.race);
  p.rpg.level = 6;
  Object.assign(p.rpg.stats, { str: 12, vit: 10, dex: 8, luk: 7 });
  for (const key of ['greatsword_0', 'armor_plate_0', 'helm_iron_0', 'gauntlets_0', 'boots_iron_0']) {
    const inst = addItem(p, key);
    if (inst) equip(p, inst.uid);
  }
  autoEquip(p);
  fullHeal(p);
  return st;
}

function sampleFight(st, ratio, role, seed) {
  const p = st.players[0];
  fullHeal(p);
  const P = teamPower(st, 0, role);
  const MP = P / ratio * CONFIG.roleMult[role];
  const mon = {
    key: `${role}-sample`, role, effect: null, power: MP,
    gan: Math.round(MP * CONFIG.ganMult), ganMax: Math.round(MP * CONFIG.ganMult),
    maxRounds: CONFIG.maxRounds[role],
  };
  const duel = duelStart(st, 0, mon);
  const rng = rngFrom(seed, 41001);
  while (!duel.done) {
    const tier = chooseTier(rng);
    const stance = duel.hp / duel.hpMax < 0.4 ? 'guard'
      : duel.mon.gan / duel.mon.ganMax < 0.35 ? 'strike' : 'steady';
    duelRound(st, duel, { tier, stance });
  }
  const finish = duelFinish(st, duel);
  return { won: duel.result === 'win', rounds: duel.round, hpFraction: duel.hpLost / duel.hpMax, finish };
}

function runAcceptance() {
  const st = profileFor(72);
  const report = [];
  for (const target of RATIO_TARGETS) {
    const row = { ratio: target.ratio, roles: [] };
    for (let index = 0; index < ROLES.length; index++) {
      let wins = 0;
      let rounds = 0;
      let hp = 0;
      let oneRound = 0;
      for (let i = 0; i < SIMS_PER_CELL; i++) {
        const result = sampleFight(st, target.ratio, ROLES[index], 900000 + i + index * 100000);
        wins += Number(result.won);
        rounds += result.rounds;
        hp += result.hpFraction;
        oneRound += Number(result.won && result.rounds === 1);
      }
      const rate = wins / SIMS_PER_CELL;
      const bound = target.bounds[index];
      row.roles.push({
        role: ROLES[index],
        win: rate,
        pass: rate >= bound[0] && rate <= bound[1],
        meanRounds: rounds / SIMS_PER_CELL,
        hpFraction: hp / SIMS_PER_CELL,
        oneRound: oneRound / SIMS_PER_CELL,
      });
    }
    report.push(row);
  }
  return report;
}

function printReport(curve, report) {
  console.log('Đường Lực chiến đo từ mô phỏng bàn cờ (trung vị):');
  console.log('t     | Lực chiến');
  for (const point of curve) console.log(`${point.t.toFixed(1)}   | ${point.power.toFixed(1)}`);
  console.log(`\nNghiệm thu, ${SIMS_PER_CELL} trận mỗi ô, kỹ năng trả lời 0.6:`);
  console.log('P/MP nền | trial | deadly | gate | doom | Kết quả');
  console.log('Ghi chú: sức quái thực tế còn nhân roleMult của từng vai trò.');
  for (const row of report) {
    const values = row.roles.map((entry) => `${(entry.win * 100).toFixed(1)}%`).join(' | ');
    console.log(`${row.ratio.toFixed(1)}  | ${values} | ${row.roles.every((entry) => entry.pass) ? 'PASS' : 'FAIL'}`);
    for (const entry of row.roles) {
      const target = RATIO_TARGETS.find((item) => item.ratio === row.ratio).bounds[ROLES.indexOf(entry.role)];
      const delta = entry.win < target[0]
        ? `thiếu ${((target[0] - entry.win) * 100).toFixed(1)} điểm %`
        : entry.win > target[1]
          ? `vượt ${((entry.win - target[1]) * 100).toFixed(1)} điểm %`
          : 'nằm trong ngưỡng';
      console.log(`  ${entry.role}: ${entry.pass ? 'PASS' : `FAIL, ${delta}`} (mục tiêu ${(target[0] * 100).toFixed(0)}-${(target[1] * 100).toFixed(0)}%); trung bình ${entry.meanRounds.toFixed(2)} hiệp; mất Giấy ${(entry.hpFraction * 100).toFixed(1)}%; kết thúc 1 hiệp ${(entry.oneRound * 100).toFixed(1)}%.`);
    }
  }
}

const curve = deriveExpectedCurve();
const report = runAcceptance();
printReport(curve, report);
const trialAtOne = report.find((row) => row.ratio === 1).roles[0];
const fastTrial = report.find((row) => row.ratio === 1.5).roles[0];
const extrasPass = trialAtOne.hpFraction >= 0.25 && trialAtOne.hpFraction <= 0.35 &&
  trialAtOne.meanRounds >= 1.8 && trialAtOne.meanRounds <= 2.4 && fastTrial.oneRound >= 0.55;
const allPass = report.every((row) => row.roles.every((entry) => entry.pass)) && extrasPass;
console.log(`Điều kiện phụ trial: ${extrasPass ? 'PASS' : 'FAIL'} (P/MP=1: ${(trialAtOne.hpFraction * 100).toFixed(1)}% Giấy, ${trialAtOne.meanRounds.toFixed(2)} hiệp; P/MP=1.5: ${(fastTrial.oneRound * 100).toFixed(1)}% kết thúc một hiệp).`);
console.log(`CONFIG chính: Gan=${CONFIG.ganMult}, đòn người=${CONFIG.playerDamage}, đòn quái=${CONFIG.monsterHit}, role=${JSON.stringify(CONFIG.roleMult)}, hiệp=${JSON.stringify(CONFIG.maxRounds)}.`);
if (!allPass) {
  console.log('Các ô trượt được in kèm độ lệch; thử nghiệm này dùng cùng nhân vật/vũ khí đại diện và áp hệ số vai trò, nên chưa đạt toàn bộ ngưỡng với bộ CONFIG hiện tại.');
}
if (!allPass) process.exitCode = 1;
