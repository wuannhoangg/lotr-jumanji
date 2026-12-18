// Self-test of the seeded decision-tree board (src/board.js + src/story.js + src/bestiary.js pickRegions).
// Run: node tools/test_board.mjs [seeds]. Every board is checked for all structural rules.
import * as B from '../src/board.js';
import { pickRegions } from '../src/bestiary.js';

const TYPES = new Set(['start', 'path', 'trial', 'nazgul', 'trap', 'peril', 'haven', 'boon', 'deadly', 'gate', 'doom']);
const LANE_KINDS = ['safe', 'boon', 'peril', 'deadly'];
const fail = [];
const stats = { boards: 0, nodes: [], turns: {} };

function checkBoard(keys, seed) {
  const label = `n=${keys.length} seed=${seed}`;
  const check = (ok, msg) => { if (!ok) fail.push(`[${label}] ${msg}`); };
  const b = B.buildBoard(keys, seed); B.setBoard(b);
  const { NODES, REGIONS, FORKS, LAST, TOTAL } = b; const START = 0;
  stats.boards++; stats.nodes.push(TOTAL);
// 1. graph basics: symmetric edges, valid types, no orphans, reachable both ways, one start / one doom
for (const n of NODES) {
  check(TYPES.has(n.type), `node ${n.id}: bad type "${n.type}"`);
  check(Number.isFinite(n.x) && Number.isFinite(n.z), `node ${n.id}: position not finite`);
  for (const v of n.next) {
    check(NODES[v].prev.includes(n.id), `edge ${n.id}->${v} missing prev`);
    check(NODES[v].z < n.z - 0.05, `edge ${n.id}->${v} does not go forward in z (${n.z} -> ${NODES[v].z})`);
  }
  for (const u of n.prev) check(NODES[u].next.includes(n.id), `prev ${u}->${n.id} missing next`);
  if (n.id !== START) check(n.prev.length >= 1, `orphan node ${n.id} (${n.type})`);
  if (n.id !== LAST) check(n.next.length >= 1, `dead end node ${n.id} (${n.type})`);
}
check(NODES[START].type === 'start', 'START must be a start node');
check(NODES.filter((n) => n.type === 'start').length === 1, 'exactly one start node');
check(NODES[LAST].type === 'doom', 'LAST must be the doom node');
check(NODES.filter((n) => n.type === 'doom').length === 1, 'exactly one doom node');
for (let i = 0; i < NODES.length; i++) check(NODES[i].id === i, `id mismatch at ${i}`);
check(TOTAL === NODES.length, 'TOTAL mismatch');

const reach = (from, dir) => {
  const seen = new Set([from]), q = [from];
  for (let h = 0; h < q.length; h++) for (const v of NODES[q[h]][dir]) if (!seen.has(v)) { seen.add(v); q.push(v); }
  return seen;
};
const fromStart = reach(START, 'next');
for (const n of NODES) {
  check(fromStart.has(n.id), `node ${n.id} not reachable from START`);
  check(reach(n.id, 'next').has(LAST), `node ${n.id} cannot reach LAST`);
}

// 2. regions and their trees
check(REGIONS.length === keys.length, `expected ${keys.length} regions, got ${REGIONS.length}`);
check(new Set(REGIONS.map((r) => r.key)).size === keys.length, 'region keys must be unique');
check(new Set(REGIONS.map((r) => r.biome)).size === keys.length, 'distinct biomes expected');
const segDepth = new Map();
for (const r of REGIONS) {
  const segs = r.segs, byId = new Map(segs.map((s) => [s.id, s]));
  const segById = (id) => byId.get(id);
  // depth of segments (level 1 = root, max 3)
  const depth = (s) => (s.parent == null ? 1 : 1 + depth(segById(s.parent)));
  let maxDepth = 0;
  for (const s of segs) {
    const d = depth(s); maxDepth = Math.max(maxDepth, d); segDepth.set(s.id, d);
    check(s.len >= 2, `region ${r.key}: segment ${s.id} len ${s.len} < 2`);
    check(s.nodes.length === s.len, `region ${r.key}: segment ${s.id} node count ${s.nodes.length} != len ${s.len}`);
    check(['path', ...LANE_KINDS].includes(s.kind), `region ${r.key}: bad kind ${s.kind}`);
    check(s.name && s.name.vi && s.name.vi.name && s.name.en && s.name.en.name, `region ${r.key}: segment ${s.id} missing vi/en name`);
    if (s.parent != null) {
      const def = s.def;
      check(def && def.vi && def.vi.hint != null && def.en && def.en.hint != null, `region ${r.key}: branch seg ${s.id} missing vi/en hint`);
    }
  }
  check(maxDepth <= 3, `region ${r.key}: tree depth ${maxDepth} > 3`);
  const root = segs[0];
  check(root.len >= 2, `region ${r.key}: root len ${root.len} < 2`);
  check(r.startId === root.nodes[0], `region ${r.key}: startId wrong`);
  // leaves 3..6; every leaf joins into the one join node
  check(r.leaves.length >= 3 && r.leaves.length <= 6, `region ${r.key}: ${r.leaves.length} leaves (need 3..6)`);
  check(NODES[r.joinId].prev.length === r.leaves.length, `region ${r.key}: join prev ${NODES[r.joinId].prev.length} != leaves ${r.leaves.length}`);
  for (const L of r.leaves) {
    check(NODES[L].next.length === 1 && NODES[L].next[0] === r.joinId, `region ${r.key}: leaf ${L} does not go straight to join`);
    check(NODES[L].leafEnd === true, `region ${r.key}: leaf ${L} not marked leafEnd`);
  }
  // tail: 2 nodes after the join
  check(r.tail.length === 2, `region ${r.key}: tail ${r.tail.length} != 2`);
  check(NODES[r.joinId].next.length === 1 && NODES[r.joinId].next[0] === r.tail[0], `region ${r.key}: join->tail0 wrong`);
  check(NODES[r.tail[0]].next.length === 1 && NODES[r.tail[0]].next[0] === r.tail[1], `region ${r.key}: tail link wrong`);
  if (r.index < REGIONS.length - 1) {
    check(NODES[r.tail[1]].next.length === 1 && NODES[r.tail[1]].next[0] === REGIONS[r.index + 1].startId, `region ${r.key}: does not link to next region`);
  } else {
    check(r.tail[1] === LAST && NODES[LAST].type === 'doom', 'last region must end with doom = LAST');
  }
  // path lengths of leaves (root start -> join inclusive)
  const paths = [];
  const walk = (s, n) => {
    const k = n + s.len;
    if (!s.children.length) paths.push(k + 1);
    else for (const c of s.children) walk(segById(c), k);
  };
  walk(root, 0);
  check(paths.length === r.leaves.length, `region ${r.key}: path count != leaves`);
  const shortest = Math.min(...paths), longest = Math.max(...paths);
  check(shortest >= 8 && shortest <= 10, `region ${r.key}: shortest path ${shortest} not in 8..10`);
  check(longest >= 14 && longest <= 18, `region ${r.key}: longest path ${longest} not in 14..18`);
  // leaf kinds: at least one peril/deadly and one safe/boon
  const leafSegs = segs.filter((s) => !s.children.length);
  const leafKinds = leafSegs.map((s) => s.kind);
  check(leafKinds.some((k) => k === 'peril' || k === 'deadly'), `region ${r.key}: no peril/deadly leaf`);
  check(leafKinds.some((k) => k === 'safe' || k === 'boon'), `region ${r.key}: no safe/boon leaf`);
  // split-3 at most one per region; only 2 or 3 children
  const forksHere = r.forks;
  const threes = forksHere.filter((f) => f.options.length === 3).length;
  check(threes <= 1, `region ${r.key}: ${threes} 3-way splits (max 1)`);
  for (const f of forksHere) check(f.options.length === 2 || f.options.length === 3, `region ${r.key}: fork ${f.id} has ${f.options.length} options`);
  // asymmetry: sibling branch lengths differ by >= 2 spaces
  for (const s of segs) {
    if (s.children.length < 2) continue;
    const lens = s.children.map((cid) => B.forkAt(s.forkNode).options.find((o) => o.segId === cid).len);
    for (let i = 0; i < lens.length; i++) for (let j = i + 1; j < lens.length; j++) {
      check(Math.abs(lens[i] - lens[j]) >= 2, `region ${r.key}: fork seg ${s.id} sibling lengths ${lens.join(',')} too close`);
    }
  }
  // deadly leaves end with a gate; gates only there
  for (const s of leafSegs) {
    if (s.kind === 'deadly') {
      check(NODES[s.nodes[s.len - 1]].type === 'gate', `region ${r.key}: deadly branch seg ${s.id} does not end with a gate`);
    }
  }
  // every node holds valid meta
  for (const id of r.nodes) {
    check(NODES[id].region === r.index && NODES[id].regionKey === r.key, `node ${id} region tag wrong`);
  }
}

// 3. forks API + layout: forkAt on any fork node, keys unique, options separated >= 18 in x, asymmetric offsets
let binaryForks = 0, ternaryForks = 0;
for (const n of NODES) {
  const f = B.forkAt(n.id);
  if (n.next.length > 1) {
    check(f && f.id === n.id && f.gate === n.id, `forkAt(${n.id}) missing`);
    check(f.options.length === n.next.length, `fork ${n.id}: options ${f.options.length} != next ${n.next.length}`);
    check(new Set(f.options.map((o) => o.key)).size === f.options.length, `fork ${n.id}: duplicate option keys`);
    const fx = NODES[n.id].x;
    for (const o of f.options) {
      check(n.next.includes(o.nextId), `fork ${n.id}: option nextId ${o.nextId} not in next`);
      check(o.vi && o.vi.name && o.en && o.en.name && o.vi.hint != null && o.en.hint != null, `fork ${n.id}: option missing vi/en name/hint`);
      check(LANE_KINDS.includes(o.kind), `fork ${n.id}: option kind ${o.kind}`);
      check(o.len >= 2, `fork ${n.id}: option len ${o.len}`);
    }
    // sideways separation and asymmetry
    for (let i = 0; i < f.options.length; i++) for (let j = i + 1; j < f.options.length; j++) {
      check(Math.abs(f.options[i].trackX - f.options[j].trackX) >= 18, `fork ${n.id}: options ${i},${j} tracks only ${Math.abs(f.options[i].trackX - f.options[j].trackX).toFixed(1)} apart in x`);
    }
    if (f.options.length === 2) {
      binaryForks++;
      const a = f.options[0].trackX - fx, b = f.options[1].trackX - fx;
      check(a * b < 0, `fork ${n.id}: binary branches must leave to opposite sides (${a.toFixed(1)}, ${b.toFixed(1)})`);
      check(Math.abs(Math.abs(a) - Math.abs(b)) >= 2, `fork ${n.id}: binary branch offsets ${a.toFixed(1)}, ${b.toFixed(1)} not asymmetric`);
    } else ternaryForks++;
    check(f.join === REGIONS[NODES[n.id].region].joinId, `fork ${n.id}: join wrong`);
  } else {
    check(f === null, `forkAt(${n.id}) must be null for a non-fork node`);
  }
}
check(FORKS.length === binaryForks + ternaryForks, 'FORKS list mismatches fork nodes');
for (const f of FORKS) check(NODES[f.id].next.length > 1, `FORKS entry ${f.id} is not a fork node`);

// 4. whole-game rules
const kindsAll = new Set();
for (const r of REGIONS) for (const s of r.segs) if (s.parent != null) kindsAll.add(s.kind);
for (const k of LANE_KINDS) check(kindsAll.has(k), `no branch of kind ${k} in the game`);
let deadlyLeaves = 0;
for (const r of REGIONS) for (const s of r.segs) {
  if (!s.children.length && s.kind === 'deadly') {
    deadlyLeaves++;
    check(NODES[s.nodes[s.len - 1]].type === 'gate', `deadly leaf seg ${s.id} must end with gate`);
  }
}
check(deadlyLeaves >= (keys.length >= 8 ? 5 : 2), `deadly branches ${deadlyLeaves} too few`);
const gates = NODES.filter((n) => n.type === 'gate');
check(gates.length === deadlyLeaves, `gate nodes ${gates.length} != deadly leaves ${deadlyLeaves}`);
for (const g of gates) check(g.lane === 'deadly', `gate node ${g.id} not on a deadly branch`);
check(REGIONS[REGIONS.length - 1].segs.some((s) => !s.children.length && s.kind === 'deadly'), 'last region must have a deadly branch');

// 5. distToEnd (BFS), edges/curves, positions
check(B.distToEnd(LAST) === 0, 'distToEnd(LAST) must be 0');
for (const n of NODES) {
  for (const v of n.next) check(B.distToEnd(v) === B.distToEnd(n.id) - 1 || B.distToEnd(v) >= B.distToEnd(n.id) - 1, `distToEnd not shortest at ${n.id}->${v}`);
  if (n.id !== LAST) check(NODES[n.next[0]] && B.distToEnd(n.id) === 1 + Math.min(...n.next.map((v) => B.distToEnd(v))), `distToEnd ${n.id} is not shortest`);
}
check(B.EDGES.length === NODES.reduce((a, n) => a + n.next.length, 0), 'EDGES count mismatch');
let joinCurves = 0;
for (const e of B.EDGES) {
  check(e.points.length >= 2, `edge ${e.from}->${e.to} has no curve points`);
  const a = NODES[e.from], b = NODES[e.to];
  const first = e.points[0], last = e.points[e.points.length - 1];
  check(Math.hypot(first[0] - a.x, first[1] - a.z) < 1e-6, `edge ${e.from}->${e.to} curve does not start at node`);
  check(Math.hypot(last[0] - b.x, last[1] - b.z) < 1e-6, `edge ${e.from}->${e.to} curve does not end at node`);
  if (e.kind === 'join') { joinCurves++; check(e.points.length >= 12, `short join curve ${e.from}->${e.to}`); }
  for (let i = 1; i < e.points.length; i++) check(e.points[i][1] < e.points[i - 1][1] + 1e-6, `curve ${e.from}->${e.to} goes backward in z`);
}
check(joinCurves === REGIONS.reduce((a, r) => a + r.leaves.length, 0), `join curves ${joinCurves} != leaves`);
// regions do not overlap along z
for (let i = 1; i < REGIONS.length; i++) check(REGIONS[i].zTop < REGIONS[i - 1].zEnd, `region ${REGIONS[i].key} overlaps previous in z`);

}

const seeds = Number(process.argv[2]) || 40;
for (let n = 5; n <= 12; n++) {
  for (let s = 0; s < seeds; s++) {
    const seed = (s * 2654435761 + n * 97 + 12345) >>> 0;
    const keys = pickRegions(seed, { min: n, max: n });
    if (keys.length !== n) fail.push(`pickRegions returned ${keys.length} for n=${n}`);
    checkBoard(keys, seed);
  }
}
// the default board (all 12 regions) and every single-region ordering edge case
checkBoard(B.BOARD_KEYS, 1);
checkBoard(['hills', 'volcano'], 7);
// determinism: same keys + seed -> same graph
{
  const k = pickRegions(4242, { min: 9, max: 9 });
  const x = B.buildBoard(k, 4242), y = B.buildBoard(k, 4242);
  if (x.TOTAL !== y.TOTAL || JSON.stringify(x.NODES.map((n) => [n.type, n.x, n.z, n.next])) !== JSON.stringify(y.NODES.map((n) => [n.type, n.x, n.z, n.next])))
    fail.push('board is not deterministic for a fixed seed');
  const z = B.buildBoard(k, 4243);
  if (JSON.stringify(z.NODES.map((n) => n.x)) === JSON.stringify(x.NODES.map((n) => n.x))) fail.push('seed does not change the layout');
}

const avg = stats.nodes.reduce((a, v) => a + v, 0) / stats.nodes.length;
console.log(`boards: ${stats.boards}, nodes mean ${avg.toFixed(0)} min ${Math.min(...stats.nodes)} max ${Math.max(...stats.nodes)}`);
if (fail.length) {
  console.log(`FAIL ${fail.length}:`);
  for (const m of fail.slice(0, 60)) console.log(' - ' + m);
  process.exit(1);
}
console.log('board: all checks passed');
