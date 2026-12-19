// Board rules for the decision-tree board (board.js, docs/DESIGN-V8C.md).
// pos = node id. Choices at a fork node are stored per pawn in p.via[forkNodeId] = option key (opaque string).
// distToEnd(id) = shortest steps left to LAST (used for "who leads", overshoot tests and shifts).
import { NODES, START, LAST, FORKS, REGIONS, BOARD_KEYS, forkAt, distToEnd, regionAt, typeAt, nextOf, prevOf, pos2d, laneOf, kindOf, regionOf, useBoard } from './board.js';
export { START, LAST, forkAt, distToEnd, regionAt, chapterAt, typeAt, nextOf, prevOf, pos2d, laneOf, kindOf, regionOf } from './board.js';

export const SHADOW_MAX = 10;          // the Doomsday grid of the original: 10 marks and everyone loses
export const VIEW_AHEAD = 1;           // regions revealed ahead of the leading pawn (1 = the region you are in)

// What each answer tier does. n = the danger card's number (1-3).
export const OUTCOME = {
  miss:      { move: (n) => -n, shadow: 1 },
  plankton:  { move: () => 0, shadow: 1 },       // valid but the most common answers: you pass, the Eye notices
  tooclever: { move: () => -1, shadow: 0 },      // borderline answers: you pass but slip back a step
  schooler:  { move: () => 0, shadow: 0 },
  rare:      { move: () => 1, shadow: 0 },
  deep:      { move: () => 2, shadow: -1 },
  krillion:  { move: () => 3, shadow: -2, relic: true },
};
export const GOOD = (tier) => ['schooler', 'rare', 'deep', 'krillion'].includes(tier);

// Passive effects of the three new races (races.js mirrors these keys). Kept here too so saves/tests that pass only
// `race` still get the effect. hobbit/wizard/elf/dwarf/orc are applied by race key in main.js.
const RACE_EFFECT = { foxkin: 'trapImmune', ravenkin: 'riderImmune', treefolk: 'gateBonus' };
/** regions: ordered biome keys of this game (bestiary.pickRegions); boardSeed: layout seed (default: seed). */
export function createGame({ players, challenge = 0, seed = Date.now(), regions = BOARD_KEYS, boardSeed = null, difficulty = 2 }) {
  const bseed = (boardSeed ?? seed) >>> 0 || 7;
  const diff = [1, 2, 3].includes(Math.round(difficulty)) ? Math.round(difficulty) : 2;
  useBoard(regions, bseed, diff);
  const list = players.map((p, i) => ({ id: i, name: p.name, color: p.color, race: p.race ?? null,
    effect: p.effect ?? RACE_EFFECT[p.race] ?? null,
    pos: START, via: {}, trapped: 0, relics: 0, depth: 0, answers: 0, fallen: false, skip: 0, rot: 0 }));
  // the Hobbit carries the ring at the start; without a Hobbit, player 0 does
  const hob = list.findIndex((p) => p.race === 'hobbit');
  return { players: list, turn: 0, shadow: Math.min(SHADOW_MAX - 1, challenge), riders: [], revealed: 0,
    seed: (seed >>> 0) || 7, boardSeed: bseed, difficulty: diff, regions: [...regions], lastMonster: null, forkSeal: false, escalate: 0,
    log: [], over: null, round: 1, ring: { holder: hob >= 0 ? hob : 0, node: null } };
}
export function rnd(st) { st.seed ^= st.seed << 13; st.seed ^= st.seed >>> 17; st.seed ^= st.seed << 5; return (st.seed >>> 0) / 4294967296; }
export const rollD8 = (st) => 1 + Math.floor(rnd(st) * 8);
/** Who goes first (v12): everyone rolls a d8, the highest goes first; the players tied at the top roll again (up to 8 rounds, then one of
 *  them by the generator). `rng` is a generator of its own (main.js: rngFrom(boardSeed, 7500)), never the dice stream (rnd(st)), so ?seed=
 *  replays the same draw and the dice of the game do not move. Returns {first, rolls}: rolls[i] = the numbers player i rolled, one per
 *  round they were still in. After that the turn goes round by seat number, as before. */
export function drawFirst(rng, n) {
  const rolls = Array.from({ length: Math.max(0, n | 0) }, () => []);
  if (!(n > 1)) return { first: 0, rolls };
  let alive = rolls.map((_, i) => i);
  for (let round = 0; round < 8 && alive.length > 1; round++) {
    for (const i of alive) rolls[i].push(1 + Math.floor(rng() * 8));
    const top = Math.max(...alive.map((i) => rolls[i][rolls[i].length - 1]));
    alive = alive.filter((i) => rolls[i][rolls[i].length - 1] === top);
  }
  const first = alive.length === 1 ? alive[0] : alive[Math.floor(rng() * alive.length)];
  return { first, rolls };
}
/** A node is taken by a living pawn other than `except`. Nobody shares START; the doom space (LAST) is shared:
 *  the others wait there for the ring holder, and a waiting pawn must never block the holder. */
export const occupied = (st, node, except) => node !== START && node !== LAST && st.players.some((p) => p.id !== except && !p.fallen && p.pos === node);
export const riderFor = (st, pid) => st.riders.find((r) => r.target === pid);
/** Steps left to LAST for this pawn along the shortest path (fallen pawns still count their position). */
export const stepsLeft = (st, pid) => distToEnd(st.players[pid].pos);

const picksOf = (laneKey) => (typeof laneKey === 'object' && laneKey) ? laneKey : {};
const defaultKey = (forkId) => forkAt(forkId).options[0].key;
/** A node is allowed when every fork choice on its ancestor chain matches (pawn's via -> picks -> first option). */
function allowedNode(node, via, picks) {
  for (const [forkId, key] of node.chain) {
    const want = via[forkId] ?? picks[forkId] ?? defaultKey(forkId);
    if (want !== key) return false;
  }
  return true;
}
function choiceAt(st, pid, nodeId, picks, pend) {
  const f = forkAt(nodeId), p = st.players[pid];
  let key = p.via[nodeId] ?? picks[nodeId];
  if (key == null && pend != null) {
    const opt = f.options.find((o) => o.key === pend) || f.options.find((o) => o.kind === pend);
    if (opt) key = opt.key;
  }
  if (key == null) return null;
  const opt = f.options.find((o) => o.key === key);
  return opt || null;
}
/** Walk `steps` nodes forward from `from`. Stops with need = {nodeId, forkId, options} at a fork without a choice. */
function walk(st, pid, from, steps, laneKey, auto = false) {
  const p = st.players[pid], picks = picksOf(laneKey);
  let pend = typeof laneKey === 'string' ? laneKey : null;
  const nodes = []; let cur = from;
  for (let s = 0; s < steps; s++) {
    const nx = NODES[cur].next;
    if (!nx.length) break;
    let to = nx[0];
    if (nx.length > 1) {
      const f = forkAt(cur);
      let opt = choiceAt(st, pid, cur, picks, pend);
      if (!opt && auto) opt = f.options[0];
      if (!opt) return { nodes, need: { nodeId: cur, forkId: cur, options: f.options.map((o) => o.key) } };
      if (pend != null && (p.via[cur] == null && picks[cur] == null)) pend = null;
      if (pend != null && (opt.key === pend || opt.kind === pend)) pend = null;
      to = opt.nextId;
    }
    nodes.push(to); cur = to;
    if (NODES[to].type === 'loop') return { nodes, need: null, loop: true };   // the road folds back here: the walk ends on the loop space
  }
  return { nodes, need: null };
}
/** Walk backward from `from`: at a join, take the leaf branch consistent with the pawn's choices. */
function walkBack(st, pid, from, steps, picksArg) {
  const p = st.players[pid], picks = picksOf(picksArg);
  const nodes = []; let cur = from;
  for (let s = 0; s < steps; s++) {
    const pv = NODES[cur].prev;
    if (!pv.length) break;
    let to = pv.length === 1 ? pv[0] : pv.find((v) => allowedNode(NODES[v], p.via, picks));
    if (to == null) to = pv[0];
    nodes.push(to); cur = to;
  }
  return nodes;
}
/** The nodes a pawn passes from `from` to `to` (excluding from, including to). Unreachable target: [to]. */
function routeTo(st, pid, from, to, laneKey) {
  if (from === to) return [];
  const p = st.players[pid], picks = picksOf(laneKey);
  const fwdFirst = distToEnd(to) < distToEnd(from) || NODES[to].type === 'loop';
  for (const fwd of fwdFirst ? [true, false] : [false, true]) {
    const before = new Map([[from, null]]), q = [from]; let found = false;
    for (let h = 0; h < q.length && !found; h++) {
      for (const v of (fwd ? NODES[q[h]].next : NODES[q[h]].prev)) {
        if (before.has(v) || !allowedNode(NODES[v], p.via, picks)) continue;
        before.set(v, q[h]); q.push(v);
        if (v === to) { found = true; break; }
      }
    }
    if (!found) continue;
    const path = [];
    for (let v = to; v !== from; v = before.get(v)) path.unshift(v);
    return path;
  }
  return [to];
}
function lanesIn(path) {
  const out = {};
  for (const id of path) for (const [forkId, key] of NODES[id].chain) out[forkId] = key;
  return out;
}

/** Where a die roll takes a pawn. Exact count to the last space (overshoot: stay). A rider on the way stops the pawn
 *  in front of it unless the roll is even (then it is passed). Landing on a taken space: one more step, if possible.
 *  A fork passed without a choice returns needChoice {nodeId, forkId, options} with path [] (call again with picks). */
export function planRoll(st, pid, roll, laneKey) {
  const p = st.players[pid];
  const res = { from: p.pos, to: p.pos, path: [], note: null, freedRider: false, needChoice: null, pickedRing: false, lanes: {}, loop: false };
  if (roll <= 0) return res;
  if (p.pos === LAST) { res.note = 'exact'; return res; }
  let w = walk(st, pid, p.pos, roll, laneKey);
  if (w.need) { res.needChoice = w.need; return res; }
  if (w.nodes.length < roll && !w.loop) { res.note = 'exact'; return res; }   // ran into LAST before using every step
  let path = w.nodes, n = w.nodes.length, stoppedByRider = false;   // a loop space ends the walk early: the pawn stops on it
  // The Sacrifice Gate ends a Deadly branch and must be met: a roll cannot run past it (the pawn stops on the gate).
  const gi = path.findIndex((id) => NODES[id].type === 'gate');
  if (gi >= 0 && gi < n - 1) { n = gi + 1; path = path.slice(0, n); }
  const noRider = p.effect === 'riderImmune';   // Ravenkin: a rider never blocks this pawn
  const rider = noRider ? null : riderFor(st, pid);
  if (rider) {
    const j = path.indexOf(rider.tile);
    if (j >= 0) {
      if (roll % 2 === 0) res.freedRider = true;
      else { n = j; path = path.slice(0, j); res.note = 'rider'; stoppedByRider = true; }
    }
  }
  let end = n ? path[n - 1] : p.pos;
  if (stoppedByRider) {
    if (occupied(st, end, pid)) { path = []; end = p.pos; res.note = null; }   // never stop on top of another pawn
  } else {
    let guard = 0;
    while (occupied(st, end, pid) && guard++ < 30) {
      const nextN = n + 1;
      const w2 = walk(st, pid, p.pos, nextN, laneKey);
      if (w2.need) { res.needChoice = w2.need; return res; }
      if (w2.nodes.length < nextN) break;
      n = nextN; w = w2; path = w.nodes; end = path[n - 1];
      if (NODES[end].type === 'doom' || NODES[end].type === 'gate') break;
    }
    if (occupied(st, end, pid)) { path = []; end = p.pos; res.note = null; }
  }
  res.path = path; res.to = end; res.lanes = lanesIn(path); res.loop = !!path.length && NODES[end].type === 'loop';
  res.pickedRing = st.ring.holder === null && st.ring.node !== null && path.includes(st.ring.node);
  return res;
}
/** Bonus (k > 0) or penalty (k < 0) steps from a quiz: follows the pawn's lanes (default: first option).
 *  Never onto LAST, never onto another pawn (one more step when possible). */
export function planShift(st, pid, k) {
  const p = st.players[pid], from = p.pos;
  if (!k) return { from, to: from, path: [] };
  let all = [];
  if (k > 0) {
    let cur = from;
    for (let s = 0; s < k; s++) {
      const nx = NODES[cur].next; if (!nx.length) break;
      let to = nx[0];
      if (nx.length > 1) {
        const f = forkAt(cur);
        const key = p.via[cur] ?? f.options[0].key;
        const opt = f.options.find((o) => o.key === key) || f.options[0];
        to = opt.nextId;
      }
      if (to === LAST || NODES[to].type === 'doom' || NODES[to].type === 'loop') break;   // never onto LAST or a loop space
      all.push(to); cur = to;
    }
  } else {
    all = walkBack(st, pid, from, -k);
  }
  let n = all.length, end = n ? all[n - 1] : from;
  if (n > 0 && occupied(st, end, pid)) {
    if (k > 0) {
      // the landing space is taken: follow the pawn's lane a step or two further (never onto LAST)
      let cur = end, extra = 0;
      while (occupied(st, cur, pid) && extra < 2) {
        const nx = NODES[cur].next; if (!nx.length) break;
        let to = nx[0];
        if (nx.length > 1) {
          const f = forkAt(cur), opt = f.options.find((o) => o.key === p.via[cur]) || f.options[0];
          to = opt.nextId;
        }
        if (to === LAST || NODES[to].type === 'doom' || NODES[to].type === 'loop') { cur = null; break; }
        all.push(to); cur = to; extra++;
      }
      if (cur == null || occupied(st, cur, pid)) { n = 0; end = from; }
      else { end = cur; n = all.length; }
    } else {
      while (n > 0 && occupied(st, all[n - 1], pid)) n--;
      end = n ? all[n - 1] : from;
    }
  }
  const path = n ? all.slice(0, n) : [];
  return { from, to: n ? end : from, path };
}
/** Put a pawn on `to`. laneKey: the choices the path took (planRoll's .lanes), so they are stored in p.via.
 *  Picks up the ring when the path passes the ring's node. Reveal follows the leading pawn. Occupancy is not checked here. */
export function applyMove(st, pid, to, laneKey) {
  const p = st.players[pid];
  const path = routeTo(st, pid, p.pos, to, laneKey);
  if (typeof laneKey === 'object' && laneKey) {
    for (const [forkId, key] of Object.entries(laneKey)) {
      if (!forkAt(forkId)) continue;
      if (forkAt(forkId).options.some((o) => o.key === key)) p.via[forkId] = key;
    }
  }
  for (const id of path) for (const [forkId, key] of NODES[id].chain) p.via[forkId] = key;
  p.pos = to;
  let pickedRing = false;
  if (st.ring.holder === null && st.ring.node !== null && path.includes(st.ring.node)) { st.ring.holder = pid; st.ring.node = null; pickedRing = true; }
  // A loop space: the road folds back and the pawn is set down on its loopTo target, a fork it already passed (a free space near it).
  let loop = null;
  if (NODES[to].type === 'loop') {
    const want = NODES[to].loopTo, from = to; let dest = want, guard = 0;
    while (dest != null && occupied(st, dest, pid) && guard++ < 14) { const pv = NODES[dest].prev[0]; dest = pv == null ? null : pv; }
    if (dest == null || occupied(st, dest, pid)) dest = path.length > 1 ? path[path.length - 2] : (NODES[to].prev[0] ?? want);
    p.pos = dest;
    for (const fk of Object.keys(p.via)) if (distToEnd(Number(fk)) <= distToEnd(dest)) delete p.via[fk];   // the forks from the target on are undecided again
    loop = st._loop = { pid, from, to: dest, wanted: want };
    st.loopHits = (st.loopHits || 0) + 1;
  }
  const live = st.players.filter((q) => !q.fallen);
  const lead = Math.max(...(live.length ? live : st.players).map((q) => regionAt(q.pos)));
  st.revealed = Math.max(st.revealed, Math.min(REGIONS.length - 1, lead + VIEW_AHEAD - 1));
  return { path, pickedRing, loop };
}
export function addShadow(st, k) { st.shadow = Math.max(0, Math.min(SHADOW_MAX, st.shadow + k)); if (st.shadow >= SHADOW_MAX) st.over = { lose: true }; return st.shadow; }
/** Next living player. Round counts the wrap to player 0. A pawn with skip > 0 loses that turn (Paper Freeze);
 *  a pawn with rot > 0 takes +1 Shadow when its turn starts (Ink Poison). */
export function nextTurn(st) {
  const n = st.players.length;
  for (let guard = 0; guard < 4 * n; guard++) {
    const nt = (st.turn + 1) % n;
    if (nt === (st.first || 0)) st.round++;   // a new round starts when the turn comes back to whoever went first (v12)
    st.turn = nt;
    const q = st.players[nt];
    if (q.fallen) continue;
    if (q.rot > 0) { q.rot--; addShadow(st, 1); if (st.over) break; }
    if (q.skip > 0) { q.skip--; continue; }
    break;
  }
  return st.turn;
}
/** A rider placed on the space in front of the target pawn (the rhino of the original game). Returns the node id. */
export function placeRider(st, target) {
  st.riders = st.riders.filter((r) => r.target !== target);
  const p = st.players[target], pos = p.pos, nx = NODES[pos].next;
  let tile = pos;
  if (nx.length === 1) tile = nx[0];
  else if (nx.length > 1) {
    const f = forkAt(pos);
    const key = p.via[pos] ?? f.options[0].key;
    const opt = f.options.find((o) => o.key === key) || f.options[0];
    tile = opt.nextId;
  }
  if (tile === LAST) tile = pos;
  st.riders.push({ target, tile }); return tile;
}
export function removeRider(st, target) { st.riders = st.riders.filter((r) => r.target !== target); }
/** Who the Nazgûl hunts: the leading living other player (smallest distToEnd), or yourself when you play alone. */
export function riderTarget(st, pid) {
  // Ravenkin cannot be hunted: the rider skips them and picks the leading other player; alone, the answerer.
  const others = st.players.filter((p) => p.id !== pid && !p.fallen && p.effect !== 'riderImmune');
  if (!others.length) return pid;
  return others.reduce((a, b) => (distToEnd(b.pos) < distToEnd(a.pos) ? b : a)).id;
}

/** The pawn falls (failed a deadly space, or a fall). The ring drops where it stands. All fallen: the fellowship is lost. */
export function fallPlayer(st, pid) {
  const p = st.players[pid]; if (p.fallen) return;
  p.fallen = true;
  if (st.ring.holder === pid) { st.ring.holder = null; st.ring.node = p.pos; }
  if (st.players.every((q) => q.fallen)) st.over = { lose: true, all: true };
}
/** A living player in range: |distance-to-end difference| <= 3 (same meaning as the old 3 orders apart). */
export function ringCandidates(st, pid) {
  const p = st.players[pid]; if (p.fallen) return [];
  const o = distToEnd(p.pos);
  return st.players.filter((q) => q.id !== pid && !q.fallen && Math.abs(distToEnd(q.pos) - o) <= 3).map((q) => q.id);
}
export function passRing(st, fromPid, toPid) {
  if (st.ring.holder !== fromPid || fromPid === toPid) return false;
  if (!ringCandidates(st, fromPid).includes(toPid)) return false;
  st.ring.holder = toPid; return true;
}
/** Sacrifice Gate (the last space of a deadly branch): `pid` stays at the gate and falls.
 *  Every other living player still in the same region and not past the join (on any branch) moves to the join
 *  (one step further along the tail when the join is taken). If pid carried the ring, the nearest living player
 *  takes it (no drop). Shadow -2, and -1 more when any player has the `gateBonus` effect. Returns the moves. */
export function gateSacrifice(st, pid) {
  const p = st.players[pid]; const moves = [];
  if (p.fallen) return { moves };
  const region = REGIONS[regionAt(p.pos)], join = region.joinId;
  const wasHolder = st.ring.holder === pid;
  const o0 = distToEnd(p.pos);
  let heir = null;
  if (wasHolder) {
    const cands = st.players.filter((q) => q.id !== pid && !q.fallen);
    if (cands.length) heir = cands.reduce((a, b) => (Math.abs(distToEnd(b.pos) - o0) < Math.abs(distToEnd(a.pos) - o0) ? b : a)).id;
  }
  fallPlayer(st, pid);
  if (wasHolder) { st.ring.holder = null; st.ring.node = null; }   // the ring is handed over below, never dropped here
  const joinD = distToEnd(join);
  for (const q of st.players) {
    if (q.fallen || q.id === pid) continue;
    if (regionAt(q.pos) !== region.index || distToEnd(q.pos) <= joinD) continue;   // other region or already past the join
    let target = join;
    while (occupied(st, target, q.id) && NODES[target].next.length) target = NODES[target].next[0];
    const from = q.pos; const { path } = applyMove(st, q.id, target);
    moves.push({ pid: q.id, from, to: target, path });
  }
  if (wasHolder) {
    if (heir != null && !st.players[heir].fallen) st.ring.holder = heir;
    else if (st.players.some((q) => !q.fallen)) st.ring.holder = st.players.find((q) => !q.fallen).id;
    else st.ring.node = p.pos;
  }
  const gateBonus = st.players.some((q) => q.effect === 'gateBonus' || q.race === 'treefolk');
  addShadow(st, gateBonus ? -3 : -2);
  return { moves };
}

/** The node k steps back along first predecessors of id (START stops the walk). */
export function backNode(id, k) {
  let cur = id;
  for (let i = 0; i < k; i++) { const pv = NODES[cur].prev; if (!pv.length || cur === START) break; cur = pv[0]; }
  return cur;
}
/** Move a pawn to `to` (state only: the caller animates the returned path). */
export function relocate(st, pid, to) {
  const from = st.players[pid].pos;
  const { path } = applyMove(st, pid, to);
  return { pid, from, to, path };
}
/** Fork seal (Sealed Fork): the next branching fork takes the longest peril lane (else the longest lane).
 *  Returns the option key to take and clears the seal, or null when no seal is set. */
export function sealedChoice(st, nodeId) {
  if (!st.forkSeal) return null;
  const f = forkAt(nodeId); if (!f) return null;
  const perils = f.options.filter((o) => o.kind === 'peril' || o.kind === 'deadly');
  const pool = perils.length ? perils : f.options;
  const best = pool.reduce((a, b) => (b.len > a.len ? b : a));
  st.forkSeal = false;
  return best.key;
}
/** Make the board of a game current (saves, online clients): the game's region list and layout seed decide it. */
export function boardOf(st) { return useBoard(st.regions, st.boardSeed, st.difficulty ?? 2); }
