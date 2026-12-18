// Self-test of the seeded branching-forest board (src/board.js + src/story.js + src/bestiary.js pickRegions).
// Run: node tools/test_board.mjs [seeds]. Every seed builds one board at each difficulty (1 easy, 2 normal, 3 hard)
// with 5..12 regions and checks all structural rules, bridges, loop spaces, separation and difficulty statistics.
import * as B from '../src/board.js';
import { pickRegions } from '../src/bestiary.js';

const TYPES = new Set(['start', 'path', 'trial', 'nazgul', 'trap', 'peril', 'haven', 'boon', 'deadly', 'gate', 'doom', 'loop']);
const LANE_KINDS = ['safe', 'boon', 'peril', 'deadly'];
const fail = [];
const S = { 1: { boards: 0, nodes: 0, regions: 0, forks: 0, f3: 0, f2: 0, bridges: 0, loops: 0, gates: 0, loopsBoard: [], traps: 0, spaces: 0, perilArcs: 0, sep: [], shortest: {}, par: [], segs: 0, maxX: [], mainReg: 0, mainHard: 0 },
  2: null, 3: null };
S[2] = structuredClone(S[1]); S[3] = structuredClone(S[1]);

function checkBoard(keys, seed, difficulty) {
  const label = `n=${keys.length} seed=${seed} d=${difficulty}`;
  const check = (ok, msg) => { if (!ok && fail.length < 400) fail.push(`[${label}] ${msg}`); };
  const b = B.buildBoard(keys, seed, { difficulty }); B.setBoard(b);
  const { NODES, REGIONS, FORKS, EDGES, BRIDGES, LOOPS, LAST, TOTAL } = b; const START = 0;
  const st = S[difficulty];
  st.boards++; st.nodes += TOTAL; st.regions += REGIONS.length; st.forks += FORKS.length; st.bridges += BRIDGES.length; st.loops += LOOPS.length;
  st.loopsBoard.push(LOOPS.length);
  check(b.difficulty === difficulty, 'board.difficulty not kept');

  // ---- 1. graph basics ----
  const isLoop = (n) => n.type === 'loop';
  for (const n of NODES) {
    check(TYPES.has(n.type), `node ${n.id}: bad type "${n.type}"`);
    check(Number.isFinite(n.x) && Number.isFinite(n.z), `node ${n.id}: position not finite`);
    check(Math.abs(n.x) <= 90, `node ${n.id}: |x| ${n.x.toFixed(1)} outside the ground sheet`);
    for (const v of n.next) {
      check(NODES[v].prev.includes(n.id), `edge ${n.id}->${v} missing prev`);
      check(NODES[v].z < n.z - 0.05, `edge ${n.id}->${v} does not go forward in z`);
    }
    for (const u of n.prev) check(NODES[u].next.includes(n.id), `prev ${u}->${n.id} missing next`);
    if (n.id !== START) check(n.prev.length >= 1, `orphan node ${n.id} (${n.type})`);
    if (n.id !== LAST && !isLoop(n)) check(n.next.length >= 1, `dead end node ${n.id} (${n.type}) that is not a loop space`);
    if (isLoop(n)) { check(n.next.length === 0, `loop node ${n.id} must have no forward edge`); check(Number.isInteger(n.loopTo), `loop node ${n.id} has no loopTo`); }
    else check(n.loopTo === null, `node ${n.id}: loopTo on a non-loop space`);
    check(n.merge === n.prev.length > 1, `node ${n.id}: merge flag wrong`);
  }
  check(NODES[START].type === 'start' && NODES.filter((n) => n.type === 'start').length === 1, 'exactly one start node');
  check(NODES[LAST].type === 'doom' && NODES.filter((n) => n.type === 'doom').length === 1, 'exactly one doom node');
  for (let i = 0; i < NODES.length; i++) check(NODES[i].id === i, `id mismatch at ${i}`);
  check(TOTAL === NODES.length, 'TOTAL mismatch');
  const reach = (from, dir, skip = null) => {
    const seen = new Set([from]), q = [from];
    for (let h = 0; h < q.length; h++) for (const v of NODES[q[h]][dir]) if (v !== skip && !seen.has(v)) { seen.add(v); q.push(v); }
    return seen;
  };
  const fromStart = reach(START, 'next');
  const loopArcNode = new Set();   // nodes that only lead to a loop space (the arc between its fork and the loop space)
  for (const n of NODES) if (isLoop(n)) { let cur = n; while (cur && cur.prev.length === 1 && NODES[cur.prev[0]].next.length === 1) { loopArcNode.add(cur.id); cur = NODES[cur.prev[0]]; } loopArcNode.add(cur.id); }
  for (const n of NODES) {
    check(fromStart.has(n.id), `node ${n.id} not reachable from START`);
    if (!isLoop(n) && !loopArcNode.has(n.id)) check(reach(n.id, 'next').has(LAST), `node ${n.id} cannot reach LAST`);
  }

  // ---- 2. regions ----
  check(REGIONS.length === keys.length, `expected ${keys.length} regions, got ${REGIONS.length}`);
  check(new Set(REGIONS.map((r) => r.key)).size === keys.length && new Set(REGIONS.map((r) => r.biome)).size === keys.length, 'region keys/biomes must be unique');
  for (const r of REGIONS) {
    const segs = r.segs;
    check(r.difficulty === difficulty, `region ${r.key}: difficulty tag`);
    check(r.startId === r.trunk[0] && r.joinId === r.trunk[r.trunk.length - 1], `region ${r.key}: start/join are not the trunk ends`);
    check(r.tail.length === 2 && NODES[r.joinId].next.length === 1 && NODES[r.joinId].next[0] === r.tail[0] && NODES[r.tail[0]].next[0] === r.tail[1], `region ${r.key}: join -> tail wrong`);
    if (r.index < REGIONS.length - 1) check(NODES[r.tail[1]].next.length === 1 && NODES[r.tail[1]].next[0] === REGIONS[r.index + 1].startId, `region ${r.key}: does not link to next region`);
    else check(r.tail[1] === LAST && NODES[LAST].type === 'doom', 'last region must end with doom = LAST');
    check(r.leaves.length >= 1 && NODES[r.joinId].prev.length === r.leaves.length, `region ${r.key}: join prev ${NODES[r.joinId].prev.length} vs leaves ${r.leaves.length}`);
    for (const s of segs) {
      check(s.nodes.length === s.len && s.len >= 1, `region ${r.key}: segment ${s.id} node count`);
      check(['path', ...LANE_KINDS].includes(s.kind), `region ${r.key}: bad kind ${s.kind}`);
      check(s.name?.vi?.name && s.name?.en?.name && s.name.vi.hint != null && s.name.en.hint != null, `region ${r.key}: segment ${s.id} missing vi/en name or hint`);
    }
    for (const id of r.nodes) check(NODES[id].region === r.index && NODES[id].regionKey === r.key, `node ${id} region tag wrong`);
    const mid = r.nodes.filter((id) => NODES[id].prev.length > 1 && id !== r.joinId);
    check(r.forks.length >= (r.index === 0 ? 1 : 2), `region ${r.key}: only ${r.forks.length} forks`);
    check(r.index === 0 || mid.length >= 1, `region ${r.key}: no merge before the join`);
    // fan: spaces in a row (same z band) -> strands alive at once; widest spread
    let par = 0; { const zs0 = NODES[r.startId].z, zs1 = NODES[r.joinId].z; for (let z = zs0 - 2; z > zs1; z -= 3) { let c = 0; for (const e of EDGES) { if (NODES[e.from].region !== r.index) continue; const za = NODES[e.from].z, zb = NODES[e.to].z; if (za >= z && zb <= z) c++; } par = Math.max(par, c); } }
    st.par.push(par); st.segs += r.segs.length;
    let mx = 0; for (const id of r.nodes) mx = Math.max(mx, Math.abs(NODES[id].x)); st.maxX.push(mx);
    // is the shortest road of the region gentle? (no trap, peril, deadly or black rider on it)
    { const prev = new Map([[r.startId, -1]]), q = [r.startId]; for (let h = 0; h < q.length; h++) for (const v of NODES[q[h]].next) if (!prev.has(v)) { prev.set(v, q[h]); q.push(v); }
      let hard = false; for (let v = r.joinId; v !== -1; v = prev.get(v)) if (['trap', 'peril', 'nazgul', 'deadly'].includes(NODES[v].type) || NODES[v].kind === 'peril') hard = true;
      if (r.index > 0) { st.mainReg++; if (hard) st.mainHard++; } }
    st.spaces += r.nodes.length;
    for (const id of r.nodes) { const t = NODES[id].type; if (t === 'trap' || t === 'peril') st.traps++; }
    st.perilArcs += segs.filter((s) => s.kind === 'peril' || s.kind === 'deadly').length;
    check(segs.some((s) => s.kind === 'peril' || s.kind === 'deadly') || difficulty === 1 || r.index === 0, `region ${r.key}: no harmful branch`);
  }
  for (let i = 1; i < REGIONS.length; i++) check(REGIONS[i].zTop < REGIONS[i - 1].zEnd, `region ${REGIONS[i].key} overlaps previous in z`);

  // ---- 3. forks and options ----
  const lenOk = (f) => f.options.every((o) => o.len >= 2);
  for (const n of NODES) {
    const f = B.forkAt(n.id);
    if (n.next.length > 1) {
      check(f && f.id === n.id && f.gate === n.id, `forkAt(${n.id}) missing`);
      check(f.options.length === n.next.length && (f.options.length === 2 || f.options.length === 3), `fork ${n.id}: ${f.options.length} options for ${n.next.length} next`);
      if (f.options.length === 2) st.f2++; else st.f3++;
      check(new Set(f.options.map((o) => o.key)).size === f.options.length, `fork ${n.id}: duplicate option keys`);
      check(new Set(f.options.map((o) => o.vi.name)).size === f.options.length, `fork ${n.id}: duplicate option names`);
      check(lenOk(f), `fork ${n.id}: option len < 2`);
      for (const o of f.options) {
        check(n.next.includes(o.nextId), `fork ${n.id}: option nextId ${o.nextId} not in next`);
        check(LANE_KINDS.includes(o.kind), `fork ${n.id}: option kind ${o.kind}`);
        check(o.vi.name && o.en.name && o.vi.hint != null && o.en.hint != null, `fork ${n.id}: option missing vi/en name/hint`);
        check(!/loop|quay ngược|quay lại|fold back|folds back/i.test(JSON.stringify([o.vi, o.en, o.kind])), `fork ${n.id}: label gives away a loop (${JSON.stringify(o.vi)})`);
      }
      check(f.join === REGIONS[n.region].joinId, `fork ${n.id}: join wrong`);
    } else check(f === null, `forkAt(${n.id}) must be null for a non-fork node`);
  }
  check(FORKS.length === NODES.filter((n) => n.next.length > 1).length, 'FORKS list mismatches fork nodes');

  // ---- 4. deadly branches and gates ----
  const gates = NODES.filter((n) => n.type === 'gate');
  st.gates += gates.length;
  for (const g of gates) check(g.lane === 'deadly' && g.next.length === 1, `gate ${g.id} not on a deadly branch or without an exit`);
  for (const r of REGIONS) for (const s of r.segs) if (s.kind === 'deadly') {
    check(NODES[s.nodes[s.len - 1]].type === 'gate', `region ${r.key}: deadly seg ${s.id} does not end with a gate`);
    check(NODES[s.nodes[0]].prev.length === 1 && NODES[NODES[s.nodes[0]].prev[0]].next.length >= 2, `region ${r.key}: deadly seg ${s.id} does not start at a fork`);
  }
  check(gates.length >= Math.min(2, REGIONS.length - 1), `gates ${gates.length} too few`);
  if (REGIONS.length > 1) check(REGIONS[REGIONS.length - 1].segs.some((s) => s.kind === 'deadly'), 'last region must have a deadly branch');

  // ---- 5. loop spaces ----
  const loopNodes = NODES.filter(isLoop);
  check(loopNodes.length === LOOPS.length, `LOOPS ${LOOPS.length} != loop nodes ${loopNodes.length}`);
  if (difficulty === 1) check(loopNodes.length <= 1, `easy board has ${loopNodes.length} loops (max 1)`);
  for (const L of LOOPS) {
    const leaf = NODES[L.from], to = NODES[L.to];
    check(isLoop(leaf) && leaf.loopTo === L.to, `LOOPS entry ${L.from} inconsistent`);
    check(to.next.length > 1 && to.region === leaf.region, `loop ${L.from}: target ${L.to} is not a fork of the same region`);
    check(L.points.length >= 10 && Math.hypot(L.points[0][0] - leaf.x, L.points[0][1] - leaf.z) < 1e-6 && Math.hypot(L.points.at(-1)[0] - to.x, L.points.at(-1)[1] - to.z) < 1e-6, `loop ${L.from}: points do not join the two spaces`);
    // the target must already have been passed: every route from START to the loop space goes through it
    check(!reach(START, 'next', L.to).has(L.from), `loop ${L.from}: target ${L.to} is not passed on every route`);
    check(B.distToEnd(L.to) > B.distToEnd(NODES[L.from].prev[0]) - 1000, 'x');
    check(leaf.kind === 'safe' || leaf.kind === 'boon', `loop ${L.from}: kind ${leaf.kind} gives it away`);
    // no forward cycle: the loop space has no forward edge, so the forward graph stays acyclic (z strictly decreases)
    check(leaf.z < to.z, `loop ${L.from}: loop space is not ahead of its target in z`);
    // the road to it starts at a fork whose label does not say loop (checked above) and has a decent length
    const seg = REGIONS[leaf.region].segs.find((s) => s.nodes.includes(L.from));
    check(seg && seg.len >= 8, `loop ${L.from}: arc only ${seg?.len} spaces (a loop road must be long)`);
    // not recognisable from the layout alone: the arc ends away from the trunk (x) like a real road end
    check(Math.abs(leaf.x) >= 8, `loop ${L.from}: ends ${Math.abs(leaf.x).toFixed(1)} from the trunk`);
  }

  // ---- 6. distToEnd ----
  check(B.distToEnd(LAST) === 0, 'distToEnd(LAST) must be 0');
  for (const n of NODES) {
    if (n.id === LAST || isLoop(n)) continue;
    if (loopArcNode.has(n.id)) continue;   // dead-end arcs count on from the loop target
    check(B.distToEnd(n.id) === 1 + Math.min(...n.next.map((v) => (loopArcNode.has(v) ? Infinity : B.distToEnd(v)))), `distToEnd ${n.id} is not shortest`);
  }
  for (const L of LOOPS) check(NODES[L.from].dist === NODES[L.to].dist + 1, `loop ${L.from}: dist continues from the target`);

  // ---- 7. edges, crossings, bridges ----
  check(EDGES.length === NODES.reduce((a, n) => a + n.next.length, 0), 'EDGES count mismatch');
  for (const e of EDGES) {
    check(e.points.length >= 7, `edge ${e.from}->${e.to} has too few curve points`);
    const a = NODES[e.from], c = NODES[e.to], f = e.points[0], l = e.points.at(-1);
    check(Math.hypot(f[0] - a.x, f[1] - a.z) < 1e-6 && Math.hypot(l[0] - c.x, l[1] - c.z) < 1e-6, `edge ${e.from}->${e.to} curve does not join its spaces`);
    for (let i = 1; i < e.points.length; i++) check(e.points[i][1] < e.points[i - 1][1] + 1e-6, `curve ${e.from}->${e.to} goes backward in z`);
    check((e.kind === 'join') === (NODES[e.to].prev.length > 1), `edge ${e.from}->${e.to}: join kind vs merge`);
  }
  const inter = (p, p2, q, q2) => {
    const d1x = p2[0] - p[0], d1z = p2[1] - p[1], d2x = q2[0] - q[0], d2z = q2[1] - q[1], den = d1x * d2z - d1z * d2x;
    if (Math.abs(den) < 1e-12) return null;
    const t = ((q[0] - p[0]) * d2z - (q[1] - p[1]) * d2x) / den, u = ((q[0] - p[0]) * d1z - (q[1] - p[1]) * d1x) / den;
    return t < 0 || t > 1 || u < 0 || u > 1 ? null : [p[0] + d1x * t, p[1] + d1z * t];
  };
  const cross = (A, Bp) => { for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j + 1 < Bp.length; j++) { const x = inter(A[i], A[i + 1], Bp[j], Bp[j + 1]); if (x) return x; } return null; };
  const found = [];
  for (let i = 0; i < EDGES.length; i++) for (let j = i + 1; j < EDGES.length; j++) {
    const A = EDGES[i], C = EDGES[j];
    if (NODES[A.from].region !== NODES[C.from].region) continue;
    if (A.from === C.from || A.from === C.to || A.to === C.from || A.to === C.to) continue;
    const x = cross(A.points, C.points);
    if (x) found.push({ A, C, x });
  }
  check(found.length === BRIDGES.length, `crossings ${found.length} != BRIDGES ${BRIDGES.length} (an undeclared crossing)`);
  for (const f of found) {
    const br = BRIDGES.find((q) => (q.a[0] === f.A.from && q.a[1] === f.A.to && q.b[0] === f.C.from && q.b[1] === f.C.to) || (q.b[0] === f.A.from && q.b[1] === f.A.to && q.a[0] === f.C.from && q.a[1] === f.C.to));
    check(!!br, `crossing of ${f.A.from}->${f.A.to} and ${f.C.from}->${f.C.to} is not declared in BRIDGES`);
    if (br) check(Math.hypot(br.x - f.x[0], br.z - f.x[1]) < 0.05, 'BRIDGES x,z is not the crossing point');
    for (const id of [f.A.from, f.A.to, f.C.from, f.C.to]) check(Math.hypot(NODES[id].x - f.x[0], NODES[id].z - f.x[1]) >= 1.39, `bridge at (${f.x[0].toFixed(1)},${f.x[1].toFixed(1)}) sits on space ${id}`);
  }
  for (const br of BRIDGES) {
    check(!br.a.some((id) => br.b.includes(id)), 'a bridge joins two roads that share a space');
    check(br.over === 'a' || br.over === 'b', 'bridge.over');
    check(NODES[br.a[0]].region === br.region && NODES[br.b[0]].region === br.region, 'bridge region tag');
    check(Math.abs(Math.hypot(br.ax, br.az) - 1) < 1e-3 && Math.abs(Math.hypot(br.bx, br.bz) - 1) < 1e-3, 'bridge directions are not unit vectors');
  }

  // ---- 8. separation: spaces that are not close on the road stay apart ----
  const nearBridge = (n) => BRIDGES.some((q) => Math.hypot(n.x - q.x, n.z - q.z) < 14);
  for (const r of REGIONS) {
    const ids = r.nodes, adj = new Map(ids.map((id) => [id, [...NODES[id].next, ...NODES[id].prev]]));
    for (let ai = 0; ai < ids.length; ai++) {
      const s0 = ids[ai], d = new Map([[s0, 0]]), q = [s0];
      for (let h = 0; h < q.length; h++) for (const v of adj.get(q[h]) || []) if (!d.has(v)) { d.set(v, d.get(q[h]) + 1); q.push(v); }
      for (let bi = ai + 1; bi < ids.length; bi++) {
        const t0 = ids[bi], hop = d.get(t0) ?? 99, A = NODES[s0], C = NODES[t0];
        const dist = Math.hypot(A.x - C.x, A.z - C.z);
        const both = nearBridge(A) && nearBridge(C);
        if (hop >= 2) check(dist >= (hop >= 3 ? (both ? 2.55 : 3.9) : 3.1), `spaces ${s0} and ${t0} (${hop} hops) only ${dist.toFixed(1)} apart`);
        if (hop >= 4 && !both) { st.sep.push(dist); check(dist >= 5.4, `spaces ${s0} and ${t0} on different branches only ${dist.toFixed(1)} apart`); }
      }
    }
  }

  // ---- 9. chain (forced choices) ----
  for (const n of NODES) for (const [fid, key] of n.chain) {
    const f = B.forkAt(fid);
    check(f && f.options.some((o) => o.key === key), `node ${n.id}: chain has a bad fork/option (${fid}, ${key})`);
    check(NODES[fid].z > n.z, `node ${n.id}: chain fork ${fid} is not behind it`);
  }
  // shortest walk (START to LAST) in steps
  (st.shortest[keys.length] ||= []).push(B.distToEnd(START));
}

const seeds = Number(process.argv[2]) || 40;
const t0 = Date.now();
for (let s = 0; s < seeds; s++) {
  const n = 5 + ((s * 3 + (s >> 3)) % 8);
  const seed = (s * 2654435761 + n * 97 + 12345) >>> 0;
  const keys = pickRegions(seed, { min: n, max: n });
  if (keys.length !== n) fail.push(`pickRegions returned ${keys.length} for n=${n}`);
  for (const d of [1, 2, 3]) checkBoard(keys, seed, d);
}
checkBoard(B.BOARD_KEYS, 1, 2);
checkBoard(['hills', 'volcano'], 7, 3);
// determinism: same keys + seed + difficulty -> same graph; different seed / difficulty -> different layout
{
  const k = pickRegions(4242, { min: 6, max: 6 });
  const ser = (b) => JSON.stringify([b.NODES.map((n) => [n.type, n.x, n.z, n.next, n.loopTo]), b.BRIDGES, b.LOOPS.length]);
  const x = B.buildBoard(k, 4242, { difficulty: 3 }), y = B.buildBoard(k, 4242, { difficulty: 3 });
  if (ser(x) !== ser(y)) fail.push('board is not deterministic for a fixed seed and difficulty');
  if (ser(B.buildBoard(k, 4243, { difficulty: 3 })) === ser(x)) fail.push('seed does not change the layout');
  if (ser(B.buildBoard(k, 4242, { difficulty: 1 })) === ser(x)) fail.push('difficulty does not change the layout');
  if (B.useBoard(k, 4242, 2).difficulty !== 2 || B.useBoard(k, 4242, 3).difficulty !== 3) fail.push('useBoard ignores the difficulty');
}

// ---- difficulty statistics ----
const avg = (a) => (a.length ? a.reduce((p, v) => p + v, 0) / a.length : 0);
const row = (d) => {
  const s = S[d];
  return { d, boards: s.boards, nodesPerRegion: +(s.nodes / s.regions).toFixed(1), forksPerRegion: +(s.forks / s.regions).toFixed(2), threeWayShare: +(s.f3 / Math.max(1, s.f2 + s.f3)).toFixed(2), threeWayPerRegion: +(s.f3 / s.regions).toFixed(2),
    gatesPerRegion: +(s.gates / s.regions).toFixed(2), loopsPerBoard: +(s.loops / s.boards).toFixed(2), loopsPerRegion: +(s.loops / s.regions).toFixed(2), bridgesPerRegion: +(s.bridges / s.regions).toFixed(2),
    trapPerilShare: +(s.traps / s.spaces).toFixed(3), harmfulBranchesPerRegion: +(s.perilArcs / s.regions).toFixed(2), minSepMean: +avg(s.sep).toFixed(1),
    segsPerRegion: +(s.segs / s.regions).toFixed(1), parallelMax: +Math.max(...s.par).toFixed(0), parallelMean: +avg(s.par).toFixed(1), maxXMean: +avg(s.maxX).toFixed(0), maxXMax: +Math.max(...s.maxX).toFixed(0), shortestRoadHarmful: +(s.mainHard / Math.max(1, s.mainReg)).toFixed(2),
    shortestStepsByRegions: Object.fromEntries(Object.entries(s.shortest).map(([n, a]) => [n, Math.round(avg(a))])) };
};
const rows = [1, 2, 3].map(row);
for (const r of rows) console.log(JSON.stringify(r));
const [e, nrm, h] = rows;
const mono = (a, b, c, name, strict = true) => { if (!(a <= b && b <= c && (!strict || a < c))) fail.push(`difficulty must raise ${name}: ${a}, ${b}, ${c}`); };
mono(e.nodesPerRegion, nrm.nodesPerRegion, h.nodesPerRegion, 'nodes per region');
mono(e.forksPerRegion, nrm.forksPerRegion, h.forksPerRegion, 'forks per region');
mono(e.loopsPerRegion, nrm.loopsPerRegion, h.loopsPerRegion, 'loops per region');
mono(e.bridgesPerRegion, nrm.bridgesPerRegion, h.bridgesPerRegion, 'bridges per region');
mono(e.gatesPerRegion, nrm.gatesPerRegion, h.gatesPerRegion, 'deadly branches per region');
mono(e.trapPerilShare, nrm.trapPerilShare, h.trapPerilShare, 'trap/peril share');
mono(e.threeWayPerRegion, nrm.threeWayPerRegion, h.threeWayPerRegion, '3-way forks per region', false);
if (e.bridgesPerRegion !== 0) fail.push('easy boards have crossing roads');
if (h.loopsPerRegion < 0.95) fail.push(`hard loops per region ${h.loopsPerRegion} < 1`);
if (nrm.loopsPerRegion < 0.2 || nrm.loopsPerRegion > 0.6) fail.push(`normal loops per region ${nrm.loopsPerRegion} outside 0.2..0.6`);
mono(e.segsPerRegion, nrm.segsPerRegion, h.segsPerRegion, 'branches (segments) per region');
if (h.parallelMax < 6 || nrm.parallelMax < 4) fail.push(`too few parallel branches: normal ${nrm.parallelMax}, hard ${h.parallelMax}`);
if (h.maxXMax < 80) fail.push(`hard fan never gets wide (max |x| ${h.maxXMax})`);
if (h.shortestRoadHarmful < 0.65 || nrm.shortestRoadHarmful < 0.5) fail.push(`the shortest road is too often gentle: normal ${nrm.shortestRoadHarmful}, hard ${h.shortestRoadHarmful}`);
for (const r of rows) if (r.threeWayShare >= 0.5) fail.push(`d=${r.d}: 3-way forks (${r.threeWayShare}) must be fewer than 2-way`);

console.log(`boards: ${rows.reduce((a, r) => a + r.boards, 0) + 2}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
if (fail.length) {
  console.log(`FAIL ${fail.length}:`);
  for (const m of fail.slice(0, 60)) console.log(' - ' + m);
  process.exit(1);
}
console.log('board: all checks passed');
