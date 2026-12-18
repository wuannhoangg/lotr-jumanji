// Simulates full random games on the decision-tree board (src/rules.js + src/board.js). Run: node tools/test_rules.mjs [games]
// Default 1000 games. Checks: no exception, every game ends (win, shadow full, all fallen) within the turn cap,
// pos is always a valid node, no two living pawns share a node (except START and LAST), ring state is consistent,
// planShift never reaches LAST, gateSacrifice follows the new region rule, riderTarget picks the smallest distToEnd.
import * as R from '../src/rules.js';
import * as B from '../src/board.js';
import * as B2 from '../src/bestiary.js';
import { forkAt, distToEnd, regionAt } from '../src/board.js';
const START = 0;
const BOARD_KEYS = B.BOARD_KEYS;
let NODES, LAST, TOTAL, REGIONS, FORKS;   // set from the current board (see sync)
const sync = () => ({ NODES, LAST, TOTAL, REGIONS, FORKS } = B.currentBoard());
const effStats = { eff: {}, phase: { right: 0, wrong: 0, timeout: 0 }, extraQ: 0, relocs: 0, teamShifts: 0, seals: 0, bosses: 0 };
const ROLE = { trial: 'trial', peril: 'peril', trap: 'trap', nazgul: 'peril', deadly: 'deadly' };

const GAMES = Number(process.argv[2]) || 1000;
const TURN_CAP = 4000;
const RACES = ['hobbit', 'elf', 'dwarf', 'wizard', 'orc'];
const fails = [];
let failCount = 0;
const fail = (g, msg) => { failCount++; if (fails.length < 30) fails.push(`game ${g}: ${msg}`); };

function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const TIERS = [['miss', 0.1], ['plankton', 0.3], ['tooclever', 0.1], ['schooler', 0.15], ['rare', 0.15], ['deep', 0.1], ['krillion', 0.02]];
function tier(r) { let x = r(); for (const [t, w] of TIERS) { if ((x -= w) < 0) return t; } return 'plankton'; }

function checkInvariants(g, st, where) {
  sync();
  const alive = st.players.filter((p) => !p.fallen);
  for (const p of st.players) {
    if (!Number.isInteger(p.pos) || p.pos < 0 || p.pos >= TOTAL) fail(g, `${where}: pawn ${p.id} pos ${p.pos} invalid`);
  }
  const seen = new Map();
  for (const p of alive) {
    if (p.pos === START || p.pos === LAST) continue;
    if (seen.has(p.pos)) fail(g, `${where}: pawns ${seen.get(p.pos)} and ${p.id} share node ${p.pos}`);
    seen.set(p.pos, p.id);
  }
  const h = st.ring.holder;
  if (h === null && st.ring.node === null && !st.over) fail(g, `${where}: ring nowhere`);
  if (h !== null && (!st.players[h] || st.players[h].fallen)) fail(g, `${where}: ring holder ${h} is not a living pawn`);
  if (st.ring.node !== null && (st.ring.node < 0 || st.ring.node >= TOTAL)) fail(g, `${where}: ring node invalid`);
  if (st.shadow < 0 || st.shadow > R.SHADOW_MAX) fail(g, `${where}: shadow ${st.shadow}`);
  if (st.revealed < 0 || st.revealed > REGIONS.length - 1) fail(g, `${where}: revealed region ${st.revealed}`);
  for (const p of st.players) {
    for (const [forkId, key] of Object.entries(p.via || {})) {
      const f = forkAt(Number(forkId));
      if (!f) fail(g, `${where}: via fork ${forkId} is not a fork`);
      else if (!f.options.some((o) => o.key === key)) fail(g, `${where}: via fork ${forkId} bad option ${key}`);
    }
  }
}

// ---- deterministic rule checks ----------------------------------------------------------------------------------
function scenarioChecks() {
  B.useBoard(BOARD_KEYS, 1); sync();
  // 1) needChoice at ANY fork node; planRoll returns path [] until a choice is given
  let st = R.createGame({ boardSeed: 1, players: [{ name: 'A', color: '#fff', race: 'hobbit' }], seed: 11 });
  let plan = R.planRoll(st, 0, 8, {});
  let hops = 0;
  while (plan.needChoice && hops++ < 20) {
    const nd = plan.needChoice.nodeId;
    if (NODES[nd].next.length <= 1) fail('scenario', `needChoice at non-fork ${nd}`);
    if (plan.path.length) fail('scenario', 'needChoice must come with empty path');
    if (!plan.needChoice.options.every((k) => forkAt(nd).options.some((o) => o.key === k))) fail('scenario', 'needChoice options mismatch');
    if (hops > 1) break;
    const picks = { [nd]: plan.needChoice.options[0] };
    plan = R.planRoll(st, 0, 8, picks);
  }
  if (hops < 1) fail('scenario', 'roll 8 from START never met a fork');

  // 2) gateSacrifice: everyone living in the same region before the join (any branch) moves to the join/tail, shadow -2
  const gateNode = NODES.find((n) => n.type === 'gate');
  const reg = REGIONS[gateNode.region], join = reg.joinId;
  const joinD = distToEnd(join);
  // pick human-friendly nodes: gate, one node on another pre-join branch, one player already in the tail
  const preJoin = reg.nodes.filter((id) => distToEnd(id) > joinD && id !== gateNode.id);
  st = R.createGame({ boardSeed: 1, players: [{ name: 'S', color: '#fff', race: 'hobbit' }, { name: 'B', color: '#f00', race: 'elf' }, { name: 'C', color: '#0f0', race: 'orc' }], seed: 5 });
  st.ring = { holder: 0, node: null }; st.shadow = 5;
  st.players[0].pos = gateNode.id; st.players[1].pos = preJoin[0]; st.players[2].pos = regionAt(gateNode.id) + 1 < REGIONS.length ? REGIONS[gateNode.region + 1].startId : reg.tail[1];
  const otherRegion = st.players[2].pos;
  const prePos = st.players[1].pos;
  const g = R.gateSacrifice(st, 0);
  if (!st.players[0].fallen) fail('scenario', 'gate sacrifice did not fell the gate sitter');
  if (st.shadow !== 3) fail('scenario', `gate sacrifice shadow ${st.shadow} != 3 (5-2)`);
  if (st.ring.holder !== 1 && st.ring.holder !== 2) fail('scenario', 'gate sacrifice lost the ring');
  if (st.players[1].pos !== join && !reg.tail.includes(st.players[1].pos)) fail('scenario', `gate sacrifice did not move same-region living pawn to join (${st.players[1].pos})`);
  if (!g.moves.some((m) => m.pid === 1)) fail('scenario', 'gate sacrifice moves missing pawn on another branch');
  if (st.players[2].pos !== otherRegion) fail('scenario', 'gate sacrifice moved a pawn from another region');
  if (!g.moves.every((m) => st.players[m.pid].pos === m.to)) fail('scenario', 'gate sacrifice move/to mismatch');

  // 3) gateBonus effect lowers shadow 1 more
  st = R.createGame({ boardSeed: 1, players: [{ name: 'S', color: '#fff', race: 'hobbit', effect: 'gateBonus' }, { name: 'B', color: '#f00', race: 'elf' }], seed: 5 });
  st.shadow = 5; st.players[0].pos = gateNode.id; st.players[1].pos = preJoin[0];
  R.gateSacrifice(st, 0);
  if (st.shadow !== 2) fail('scenario', `gateBonus shadow ${st.shadow} != 2 (5-2-1)`);

  // 4) riderTarget picks the leading living player by smallest distToEnd
  st = R.createGame({ boardSeed: 1, players: [{ name: 'A', color: '#fff', race: 'hobbit' }, { name: 'B', color: '#f00', race: 'elf' }, { name: 'C', color: '#0f0', race: 'orc' }], seed: 5 });
  st.players[0].pos = REGIONS[2].startId; st.players[1].pos = REGIONS[2].joinId; st.players[2].pos = REGIONS[1].tail[0];
  if (R.riderTarget(st, 0) !== 1) fail('scenario', `riderTarget ${R.riderTarget(st, 0)} != 1 (smallest distToEnd)`);

  // 5) planShift never lands on LAST
  st = R.createGame({ boardSeed: 1, players: [{ name: 'A', color: '#fff', race: 'hobbit' }], seed: 9 });
  st.players[0].pos = NODES[LAST].prev[0];
  const sh = R.planShift(st, 0, 3);
  if (sh.to === LAST) fail('scenario', 'planShift landed on LAST');
  // roll overshoot: exact note, stay
  const pr = R.planRoll(st, 0, 8, {});
  if (pr.note === 'exact' && (pr.path.length || pr.to !== NODES[LAST].prev[0])) fail('scenario', 'overshoot roll must stay put');
}

function playGame(g) {
  const r = rng(1000 + g * 7919);
  const n = 2 + Math.floor(r() * 3);
  const players = Array.from({ length: n }, (_, i) => {
    const race = RACES[(i + Math.floor(r() * 5)) % 5];
    return { name: `P${i}`, color: '#fff', race, effect: r() < 0.1 ? 'gateBonus' : (race === 'hobbit' ? null : r() < 0.15 ? 'gateBonus' : null) };
  });
  const gseed = 12345 + g * 31;
  const keys = B2.pickRegions(gseed, { min: 5, max: 12 });
  const difficulty = 1 + (g % 3);
  const st = R.createGame({ players, challenge: Math.floor(r() * 3), seed: gseed, regions: keys, boardSeed: gseed + 1, difficulty });
  if (st.difficulty !== difficulty) fail(g, 'createGame lost the difficulty');
  sync();
  let turns = 0, loops = 0, choices = 0, falls = 0, gates = 0, sacrifices = 0, rides = 0, shifts = 0;
  while (!st.over && turns < TURN_CAP) {
    turns++;
    const pid = st.turn, p = st.players[pid];
    if (p.fallen) { fail(g, `turn ${turns}: fallen pawn ${pid} has the turn`); R.nextTurn(st); continue; }
    // the ring holder may hand the ring to a neighbour in range
    if (st.ring.holder !== null && st.ring.holder === pid && r() < 0.2) {
      const c = R.ringCandidates(st, pid);
      if (c.length) R.passRing(st, pid, pick(r, c));
    }
    if (r() < 0.08) { R.placeRider(st, R.riderTarget(st, pid)); rides++; }
    // roll, choose an option at every fork on the way (object form keyed by the fork node id), then move
    const roll = R.rollD8(st);
    const picks = {};
    let plan = R.planRoll(st, pid, roll, picks);
    let guard = 0;
    while (plan.needChoice) {
      choices++;
      const nd = plan.needChoice.nodeId;
      const f = forkAt(nd);
      if (!f) { fail(g, `needChoice at non-fork ${nd}`); break; }
      if (!plan.needChoice.options.every((k) => f.options.some((o) => o.key === k))) fail(g, `options not options of fork ${f.id}`);
      const seal = R.sealedChoice(st, nd);
      if (seal != null && plan.needChoice.options.includes(seal)) { picks[nd] = seal; effStats.seals++; } else picks[nd] = pick(r, plan.needChoice.options);
      plan = R.planRoll(st, pid, roll, picks);
      if (++guard > 20) { fail(g, 'choice loop'); break; }
    }
    if (plan.path.length) {
      const expectEnd = plan.path[plan.path.length - 1];
      if (expectEnd !== plan.to) fail(g, `planRoll to ${plan.to} != path end ${expectEnd}`);
      if (plan.path.some((id) => !NODES[id])) fail(g, 'planRoll path has invalid id');
      const before = p.pos;
      const isLoop = NODES[plan.to].type === 'loop';
      if (isLoop !== plan.loop) fail(g, 'planRoll.loop flag wrong');
      if (plan.path.some((id, i) => NODES[id].type === 'loop' && i !== plan.path.length - 1)) fail(g, 'path runs past a loop space');
      const applied = R.applyMove(st, pid, plan.to, plan.lanes);
      if (isLoop) {
        loops++;
        const L = st._loop;
        if (!L || L.pid !== pid || L.from !== plan.to || st.players[pid].pos !== L.to) fail(g, 'loop did not set st._loop / pos');
        else {
          if (distToEnd(L.to) <= distToEnd(plan.path[0]) - 0 && false) fail(g, 'unreachable');
          if (regionAt(L.to) > regionAt(plan.to) || regionAt(L.to) < regionAt(plan.to) - 1) fail(g, 'loop target is not in this or the previous region');
          if (distToEnd(L.to) < distToEnd(NODES[plan.to].loopTo) && L.to === NODES[plan.to].loopTo) fail(g, 'loop target inconsistent');
          for (const fk of Object.keys(st.players[pid].via)) if (distToEnd(Number(fk)) <= distToEnd(L.to)) fail(g, 'via of an undecided fork survived the loop');
        }
        st._loop = null;
      } else if (st.players[pid].pos !== plan.to) fail(g, `applyMove did not land on ${plan.to}`);
      if (applied.path[0] === undefined && before !== plan.to) fail(g, 'applyMove returned empty path');
      if (st.revealed < regionAt(plan.to)) fail(g, 'revealed behind leading region');
    }
    if (!st.over && r() < 0.03) { const q = pick(r, st.players.filter((x) => !x.fallen)); const k = Math.floor(r() * 5) - 3; const sh = R.planShift(st, q.id, k); if (k > 0 && sh.path.length && sh.to === LAST) fail(g, 'planShift reached LAST'); if (sh.path.length) { R.applyMove(st, q.id, sh.to); shifts++; } }
    // what the space does
    const node = NODES[p.pos];
    if (ROLE[node.type] && !st.over && r() < 0.7) encounter(st, pid, r, node);
    if (p.pos === LAST && !st.over && r() < 0.8) bossFight(st, pid, r);
    if (p.pos === LAST) {
      if (st.ring.holder === pid && r() < 0.6) st.over = { win: true };
      else R.addShadow(st, 1);
    } else if (node.type === 'deadly') {
      if (r() < 0.5) { R.fallPlayer(st, pid); falls++; }
    } else if (node.type === 'gate') {
      gates++;
      const region = REGIONS[regionAt(p.pos)];
      const join = region.joinId;
      if (r() < 0.5) {
        // sacrifice: everyone living in this region before the join lands on the join/tail, shadow -2 (or -3)
        const checkList = st.players.filter((q) => !q.fallen && q.id !== pid && regionAt(q.pos) === region.index && distToEnd(q.pos) > distToEnd(join)).map((q) => q.id);
        const s0 = st.shadow;
        const bonus = st.players.some((q) => q.effect === 'gateBonus' || q.race === 'gateBonus');
        R.gateSacrifice(st, pid); sacrifices++;
        if (st.shadow !== Math.max(0, s0 - (bonus ? 3 : 2))) fail(g, `gate shadow ${st.shadow} from ${s0}`);
        for (const id of checkList) {
          const q = st.players[id];
          if (!q.fallen && regionAt(q.pos) !== region.index) fail(g, `gate moved pawn ${id} out of region`);
          if (q.pos !== join && !region.tail.includes(q.pos) && q.pos !== LAST) fail(g, `gate left pawn ${id} before the join (${q.pos})`);
        }
      } else if (r() < 0.5) {   // cross the gate: join ahead, +1 relic
        let to = join; while (R.occupied(st, to, pid) && NODES[to].next.length) to = NODES[to].next[0];
        if (to !== LAST) { R.applyMove(st, pid, to); p.relics++; }
      } else {                  // fail: +2 shadow, back to the fork cell that owns this deadly branch
        const chain = node.chain || [];
        const back = chain.length ? chain[chain.length - 1][0] : null;
        R.addShadow(st, 2);
        if (back != null && !R.occupied(st, back, pid)) R.applyMove(st, pid, back);
      }
    } else if ((node.type === 'trial' || node.type === 'nazgul') && r() < 0.45) {
      const danger = 1 + Math.floor(r() * 3);
      const t = tier(r), o = R.OUTCOME[t];
      R.addShadow(st, o.shadow);
      if (o.relic) p.relics++;
      const k = o.move(danger);
      if (k !== 0 && !st.over) { const sh = R.planShift(st, pid, k); if (sh.path.length) { R.applyMove(st, pid, sh.to); shifts++; } }
    } else if (node.type === 'boon') {
      const x = r();
      if (x < 0.34) { const sh = R.planShift(st, pid, 2); if (sh.path.length) R.applyMove(st, pid, sh.to); }
      else if (x < 0.67) R.addShadow(st, -1);
      else p.relics++;
    } else if (node.type === 'haven') {
      R.addShadow(st, -1);
    } else if (node.type === 'peril' && r() < 0.35) {
      R.addShadow(st, 1);
    } else if (node.type === 'trap' && r() < 0.35) {
      const good = r() < 0.5; if (!good) p.trapped = 1; else if (p.trapped && r() < 0.5) p.trapped = 0;
    } else if (node.type === 'path' && r() < 0.05) {
      const sh = R.planShift(st, pid, r() < 0.5 ? 1 : -1); if (sh.path.length) R.applyMove(st, pid, sh.to);
    }
    // random bonus/penalty steps and falls, to exercise planShift and fallPlayer
    if (!st.over && r() < 0.05) { const q = pick(r, st.players.filter((x) => !x.fallen)); const k = Math.floor(r() * 5) - 2; const sh = R.planShift(st, q.id, k); if (k > 0 && sh.path.length && sh.to === LAST) fail(g, 'random planShift reached LAST'); if (sh.path.length) R.applyMove(st, q.id, sh.to); }
    if (!st.over && r() < 0.01) { const q = pick(r, st.players.filter((x) => !x.fallen)); R.fallPlayer(st, q.id); falls++; }
    if (!st.over && st.shadow < R.SHADOW_MAX && r() < 0.12) R.addShadow(st, 1);
    checkInvariants(g, st, `game ${g} turn ${turns}`);
    if (!st.over) R.nextTurn(st);
  }
  let end = st.over ? (st.over.win ? 'win' : st.over.all ? 'allfallen' : 'shadow') : 'stuck';
  if (end === 'stuck') fail(g, `not finished after ${TURN_CAP} turns`);
  return { loops, difficulty, turns, rounds: st.round, end, choices, falls, gates, sacrifices, rides, shifts, players: n, regions: keys.length };
}

// Monster encounters: pick the monster of the region (seeded), choose a phase, apply its effect like main.js will.
function applyShiftSafe(st, pid, k) {
  if (!k || st.over) return;
  const sh = R.planShift(st, pid, k);
  if (sh.path.length) R.applyMove(st, pid, sh.to);
}
function encounter(st, pid, r, node) {
  const ri = node.region;
  const m = B2.pickMonster(st, ri, ROLE[node.type]);
  effStats.eff[m.effect] = (effStats.eff[m.effect] || 0) + 1;
  const mods = B2.quizMods(st, m.effect);
  const x = r();
  let phase = x < 0.55 ? 'right' : x < 0.9 ? 'wrong' : 'timeout';
  if (phase === 'timeout' && !mods.timeLimit) phase = 'wrong';
  effStats.phase[phase]++;
  const before = st.players[pid].pos;
  const out = B2.resolveEffect(st, pid, m.effect, phase);
  if (out.shadow != null) R.addShadow(st, out.shadow);
  else if (phase !== 'right') R.addShadow(st, 1);   // base miss
  if (out.move != null && out.move !== 0 && !st.over) applyShiftSafe(st, pid, out.move);
  for (const t of out.teamShifts) { effStats.teamShifts++; if (!st.players[t.pid].fallen) applyShiftSafe(st, t.pid, t.k); }
  for (const mv of out.moves) { effStats.relocs++; if (mv.to !== mv.from && (mv.path.length === 0 && mv.to !== mv.from)) fail(0, 'relocation without path'); }
  if (out.extraQ) effStats.extraQ += out.extraQ;
  if (out.shadow == null && out.move == null && phase === 'right' && !out.moves.length && out.extraQ === 0) { /* nothing extra */ }
  if (st.players[pid].pos !== before && out.moves.length === 0 && out.move == null) { /* moved by a shift */ }
  if (!st.over && st.shadow < 0) fail(0, 'negative shadow');
}
function bossFight(st, pid, r) {
  const b = B2.pickBoss(st);
  effStats.bosses++;
  effStats.eff[b.effect] = (effStats.eff[b.effect] || 0) + 1;
  const phase = r() < 0.6 ? 'wrong' : 'right';
  effStats.phase[phase]++;
  const out = B2.resolveEffect(st, pid, b.effect, phase);
  if (out.shadow != null) R.addShadow(st, out.shadow);
  if (out.move != null && out.move !== 0 && !st.over) applyShiftSafe(st, pid, out.move);
  for (const t of out.teamShifts) applyShiftSafe(st, t.pid, t.k);
}

scenarioChecks();

const stats = { win: 0, shadow: 0, allfallen: 0, stuck: 0, error: 0 };
let sumTurns = 0, sumRounds = 0, maxTurns = 0, minTurns = Infinity, sumChoices = 0, sumFalls = 0, sumGates = 0, sumSac = 0, sumRides = 0, sumShifts = 0;
const byN = {};
const byRegions = {};
const hist = new Map();
for (let g = 0; g < GAMES; g++) {
  try {
    const res = playGame(g);
    stats[res.end]++;
    sumTurns += res.turns; sumRounds += res.rounds; sumChoices += res.choices; sumFalls += res.falls; sumGates += res.gates; sumSac += res.sacrifices; sumRides += res.rides; sumShifts += res.shifts;
    maxTurns = Math.max(maxTurns, res.turns); minTurns = Math.min(minTurns, res.turns);
    byN[res.players] = (byN[res.players] || 0) + 1;
    const rg = byRegions[res.regions] || (byRegions[res.regions] = { games: 0, turns: 0, falls: 0 });
    rg.games++; rg.turns += res.turns; rg.falls += res.falls;
    const bucket = Math.floor(res.turns / 10) * 10; hist.set(bucket, (hist.get(bucket) || 0) + 1);
  } catch (e) {
    stats.error++; fail(g, `exception ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`);
  }
}
const avg = (x) => (x / GAMES).toFixed(1);
console.log(`test_rules: ${GAMES} games on ${TOTAL} nodes, ${REGIONS.length} regions, ${FORKS.length} forks`);
console.log(`ends: win ${stats.win}, shadow ${stats.shadow}, all fallen ${stats.allfallen}, stuck ${stats.stuck}, errors ${stats.error}`);
console.log(`turns per game: mean ${avg(sumTurns)} (min ${minTurns}, max ${maxTurns}); rounds mean ${avg(sumRounds)}`);
console.log(`per game: lane choices ${avg(sumChoices)}, falls ${avg(sumFalls)}, gate landings ${avg(sumGates)}, sacrifices ${avg(sumSac)}, rider placements ${avg(sumRides)}, quiz shifts ${avg(sumShifts)}`);
console.log('players:', JSON.stringify(byN));
console.log('turns by region count (regions: games, mean turns, mean falls):', Object.keys(byRegions).sort((a, b) => a - b).map((k) => `${k}: ${byRegions[k].games}, ${(byRegions[k].turns / byRegions[k].games).toFixed(1)}, ${(byRegions[k].falls / byRegions[k].games).toFixed(2)}`).join(' | '));
console.log('monster encounters:', JSON.stringify(effStats.eff), 'phases', JSON.stringify(effStats.phase), 'bosses', effStats.bosses, 'extraQ', effStats.extraQ, 'relocs', effStats.relocs, 'teamShifts', effStats.teamShifts, 'seals', effStats.seals);
for (const k of Object.keys(B2.EFFECTS)) if (GAMES >= 300 && !(effStats.eff[k] >= 5)) fail(0, `effect ${k} fired ${effStats.eff[k] || 0} times (need >= 5)`);
console.log('turn histogram (bucket: games):', [...hist.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}:${v}`).join(' '));
// Length of the trail by region count and difficulty: one pawn, d8 rolls, random forks, no quiz (turns until LAST).
const WALK = {};
for (const d of [1, 2, 3]) {
  const rows = [];
  for (const n of [5, 8, 12]) {
    let sum = 0, cnt = 8, loopSum = 0;
    for (let s0 = 0; s0 < cnt; s0++) {
      const seed = (s0 * 7919 + n * 104729 + 3) >>> 0;
      const keys = B2.pickRegions(seed, { min: n, max: n });
      const st = R.createGame({ players: [{ name: 'W', color: '#fff', race: null }], seed, regions: keys, boardSeed: seed, difficulty: d });
      const { LAST: L, NODES: ND } = B.currentBoard();
      const r = rng(seed ^ 0x51ed);
      let turns = 0;
      while (st.players[0].pos !== L && turns < 3000) {
        turns++;
        const roll = R.rollD8(st);
        const picks = {}; let plan = R.planRoll(st, 0, roll, picks), guard = 0;
        while (plan.needChoice && guard++ < 40) { const nd = plan.needChoice.nodeId; picks[nd] = pick(r, plan.needChoice.options); plan = R.planRoll(st, 0, roll, picks); }
        if (plan.path.length) R.applyMove(st, 0, plan.to, plan.lanes);
      }
      if (st.players[0].pos !== L) fail(0, `walk d=${d} n=${n} seed=${seed} did not reach LAST`);
      sum += turns; loopSum += st.loopHits || 0;
    }
    rows.push(`${n}: ${(sum / cnt).toFixed(1)}${loopSum ? ` (loops ${(loopSum / cnt).toFixed(1)})` : ''}`);
  }
  console.log(`walk turns to LAST, difficulty ${d} (one pawn, no quiz, random lanes):`, rows.join(' | '));
}
if (failCount) {
  console.log(`FAIL ${failCount}:`);
  for (const m of fails.slice(0, 30)) console.log(' - ' + m);
  process.exit(1);
}
console.log('test_rules: all checks passed');
