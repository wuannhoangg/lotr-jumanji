// The trail as a decision forest. A board is built per game from a list of region keys (biome keys, see
// biomes.js) and a seed: buildBoard(regionKeys, seed) -> { NODES, REGIONS, FORKS, EDGES, LAST, TOTAL, ... }.
// setBoard(b) makes b the current board: the exported bindings below (NODES, REGIONS, ...) are live, so every
// importer and every function here reads the current board. A node's id is its index in NODES; START = 0 (first
// space of the first region) and LAST = the single doom space (last tail space of the last region).
// Each region's tree comes from story.js CHAPTERS (one per biome), varied by the seed (mutateTree):
//   segment { len >= 2, kind: 'path'|'safe'|'boon'|'peril'|'deadly', types?, vi:{name,hint}, en:{name,hint}, then:[] }
// A segment with `then` splits after its last space (a fork node, anywhere in the region; 2 or 3 children).
// Every leaf ends on the region's one join node, followed by the 2-space tail. The root node chains to START,
// the last tail node of region r links to the root node of region r+1.
// Track layout: sibling branches leave the fork to opposite sides, with different sideways offsets
// (>= 20 units, pairwise >= 18 apart; seeded, asymmetric). z follows the branch, all leaves bend back to the join.
import { CHAPTERS, CHAPTER_BY_KEY } from './story.js';

export const START = 0;
export const BOARD_KEYS = ['hills', 'oldwood', 'windpeak', 'mine', 'goldriver', 'fen', 'glass', 'ice', 'coast', 'jungle', 'sky', 'volcano'];
const STEP_Z = 3.6;          // distance between two spaces on a straight run
const MIN_GAP = 18;          // minimum sideways gap between two sibling branch tracks
const TRACK_LO = -74, TRACK_HI = 74, TRACK_KEEP = 7;   // TRACK_KEEP: half the x-gap kept between sibling subtrees
const FAN_Z = 8.5;           // depth (in z) over which a branch fans from fork to track

const DEFAULT_TYPES = {
  path: () => ['path'],
  safe: () => ['path', 'trial', 'path', 'trial'],
  boon: () => ['haven', 'boon', 'path'],
  peril: () => ['trap', 'nazgul', 'trial', 'peril'],
};
function typesFor(def, isRoot) {
  let types;
  if (def.types) types = def.types.trim().split(/\s+/);
  else if (def.kind === 'deadly') {
    const cyc = ['trial', 'deadly', 'trap', 'nazgul'];
    types = Array.from({ length: Math.max(0, def.len - 1) }, (_, i) => cyc[i % cyc.length]);
    types.push('gate');
  } else types = Array.from({ length: def.len }, (_, i) => {
    const c = (DEFAULT_TYPES[def.kind] || DEFAULT_TYPES.path)();
    return c[i % c.length];
  });
  if (isRoot && types[0] !== 'start' && types[0] !== 'path') types[0] = 'start';
  if (types.length !== def.len) throw new Error(`board: segment "${def.vi?.name || def.kind}" has ${types.length} types for len ${def.len}`);
  return types;
}
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
/** Mix a seed with a salt into a new 32-bit seed (so each region / layout gets its own stream). */
export function mixSeed(seed, salt) {
  let h = (seed ^ Math.imul((salt | 0) + 0x632be5ab, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca77) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae3d) >>> 0;
  return (h ^ (h >>> 16)) >>> 0 || 1;
}

// ---- tree variety: the same region key gets a different branch tree per seed (lengths move by one space) --------
const forkDefs = (t) => { const out = []; (function walk(d) { if (d.then?.length) out.push(d); (d.then || []).forEach(walk); })(t); return out; };
// branch length of a segment = its spaces + the longest chain below it (the same number options[].len reports)
const branchLen = (d) => d.len + (d.then?.length ? Math.max(...d.then.map(branchLen)) : 0);
function siblingsOk(t) {
  for (const d of forkDefs(t)) for (let i = 0; i < d.then.length; i++) for (let j = i + 1; j < d.then.length; j++)
    if (Math.abs(branchLen(d.then[i]) - branchLen(d.then[j])) < 2) return false;
  return true;
}
function resizeTypes(types, len) {
  const old = types.trim().split(/\s+/);
  return Array.from({ length: len }, (_, i) => old[i % old.length]).join(' ');
}
/** Returns a deep copy of a region tree with some segment lengths moved by one space. Keeps every structural rule:
 *  sibling lengths differ by >= 2, the same forks, the same kinds. The root keeps >= 2 spaces. */
/** Path lengths (spaces from the region's first space to the join, inclusive) of every leaf of a tree. */
export function leafPathLens(t) {
  const out = [];
  (function walk(d, acc) {
    const k = acc + d.len;
    if (!d.then || !d.then.length) out.push(k + 1);
    else d.then.forEach((c) => walk(c, k));
  })(t, 0);
  return out;
}
// The same bounds test_board.mjs checks: shortest 8..10, longest 14..18 spaces per region.
const pathsOk = (t) => { const L = leafPathLens(t); return Math.min(...L) >= 8 && Math.max(...L) <= 18 && Math.min(...L) <= 10 && Math.max(...L) >= 14; };
export function mutateTree(base, R) {
  const t = JSON.parse(JSON.stringify(base));
  const all = []; (function walk(d) { all.push(d); (d.then || []).forEach(walk); })(t);
  for (const d of all) {
    if (R() < 0.45) continue;
    const old = { len: d.len, types: d.types };
    const nl = d.len + (R() < 0.5 ? -1 : 1);
    if (nl < 2 || nl > 10) continue;
    d.len = nl;
    if (d.types) d.types = resizeTypes(d.types, nl);
    if (!siblingsOk(t) || !pathsOk(t)) { d.len = old.len; d.types = old.types; }
  }
  return t;
}

// ---- builder -----------------------------------------------------------------------------------------------------
/** Build the graph and layout for regionKeys (ordered), from seed. Pure: returns a new board object. */
export function buildBoard(regionKeys, seed = 1) {
  const keys = [...regionKeys];
  if (keys.length < 1 || keys.length > 12) throw new Error('board: 1..12 regions');
  if (new Set(keys).size !== keys.length) throw new Error('board: region keys must be unique');
  for (const k of keys) if (!CHAPTER_BY_KEY[k]) throw new Error(`board: no region "${k}" in story.js`);
  const sd = (seed >>> 0) || 1;
  const NODES = [], REGIONS = [], FORKS = [];
  let segCounter = 0;
  const segsById = [];

  function addNode(fields) {
    const id = NODES.length;
    const n = { id, type: 'path', region: 0, regionKey: '', kind: 'path', lane: null, seg: null, idxInSeg: null,
      chain: [], branchOf: null, branchKey: null, leafEnd: false, forkId: null,
      next: [], prev: [], x: 0, z: 0, dist: 0, ...fields };
    NODES.push(n);
    return id;
  }
  const link = (a, b) => { if (!NODES[a].next.includes(b)) NODES[a].next.push(b); if (!NODES[b].prev.includes(a)) NODES[b].prev.push(a); };

  // ---- graph ----
  let prevLast = -1;
  keys.forEach((key, ri) => {
    const C = CHAPTER_BY_KEY[key];
    const last = ri === keys.length - 1;
    const tree = ri === 0 && key === 'hills' ? JSON.parse(JSON.stringify(C.tree)) : mutateTree(C.tree, rng(mixSeed(sd, 101 + ri * 37)));
    const tailStr = last ? 'peril doom' : (C.tail.includes('doom') ? 'path nazgul' : C.tail);
    const region = { key, biome: C.biome || key, name: { vi: C.vi.name, en: C.en.name }, text: { vi: C.vi.text, en: C.en.text },
      index: ri, startId: -1, joinId: -1, tail: [], nodes: [], segs: [], leaves: [], forks: [], vi: C.vi, en: C.en };
    REGIONS.push(region);
    const rootSeg = { id: segCounter++, parent: null, region: ri, kind: 'path',
      name: { vi: tree.vi || C.vi, en: tree.en || C.en }, len: 0, children: [], nodes: [], def: tree };
    segsById[rootSeg.id] = rootSeg;
    region.segs.push(rootSeg);

    function buildSegNodes(seg, chain, isRoot) {
      const def = seg.def;
      if (!Number.isInteger(def.len) || def.len < 2) throw new Error(`board: region ${key} segment "${def.vi?.name}" len must be >= 2`);
      seg.len = def.len;
      const types = typesFor(def, isRoot);
      const parentFork = seg.parent == null ? null : segsById[seg.parent].forkNode;
      for (let i = 0; i < def.len; i++) {
        const id = addNode({ type: types[i], region: ri, regionKey: key, kind: seg.kind, lane: seg.kind === 'path' ? null : seg.kind,
          seg: seg.id, idxInSeg: i, chain, branchOf: chain.length ? chain[chain.length - 1][0] : null,
          branchKey: chain.length ? chain[chain.length - 1][1] : null });
        if (!seg.nodes.length) seg.startId = id;
        seg.nodes.push(id); region.nodes.push(id);
        if (i > 0) link(seg.nodes[i - 1], id);
      }
      seg.forkNode = seg.nodes[seg.nodes.length - 1];
      if (parentFork != null) link(parentFork, seg.nodes[0]);
      if (isRoot) region.startId = seg.nodes[0];
      const then = Array.isArray(def.then) ? def.then : [];
      if (then.length) {
        if (then.length < 2 || then.length > 3) throw new Error(`board: region ${key} fork at seg ${seg.id} has ${then.length} children (2 or 3)`);
        if (then.length === 3 && region.segs.some((s) => s.children.length === 3)) throw new Error(`board: region ${key} has more than one 3-way split`);
        const childSegs = then.map((cd) => {
          const cs = { id: segCounter++, parent: seg.id, region: ri, kind: cd.kind,
            name: { vi: cd.vi || { name: cd.kind, hint: '' }, en: cd.en || { name: cd.kind, hint: '' } }, len: cd.len, children: [], nodes: [], def: cd };
          segsById[cs.id] = cs; region.segs.push(cs); return cs;
        });
        seg.children = childSegs.map((cs) => cs.id);
        childSegs.forEach((cs) => {
          cs.chain = [...chain, [seg.forkNode, String(cs.id)]];
          buildSegNodes(cs, cs.chain, false);
        });
      } else {
        NODES[seg.forkNode].leafEnd = true;
        region.leaves.push(seg.forkNode);
      }
      return seg;
    }
    buildSegNodes(rootSeg, [], true);
    if (prevLast >= 0) link(prevLast, region.startId);

    const joinId = addNode({ type: 'path', region: ri, regionKey: key, kind: 'path', lane: null, seg: null, idxInSeg: null, chain: [], forkId: null });
    region.joinId = joinId; region.nodes.push(joinId);
    for (const L of region.leaves) link(L, joinId);
    const tailTypes = tailStr.trim().split(/\s+/);
    if (tailTypes.length !== 2) throw new Error(`board: region ${key} tail needs 2 spaces`);
    const tail = tailTypes.map((t) => addNode({ type: t, region: ri, regionKey: key, kind: 'path', lane: null, seg: null, idxInSeg: null, chain: [], forkId: null }));
    region.tail = tail; region.nodes.push(...tail);
    link(joinId, tail[0]); link(tail[0], tail[1]);
    prevLast = tail[1];
  });

  for (const n of NODES) if (n.next.length > 1) n.forkId = n.id;

  // ---- sizes of branches ----
  function branchNodes(seg) {
    if (seg._bn != null) return seg._bn;
    const kids = seg.children.map((id) => segsById[id]);
    return (seg._bn = seg.len + (kids.length ? Math.max(...kids.map(branchNodes)) : 0));
  }
  function segSpan(seg) {
    if (seg._span != null) return seg._span;
    const kids = seg.children.map((id) => segsById[id]);
    return (seg._span = seg.len + (kids.length ? Math.max(...kids.map(segSpan)) : 1));
  }

  // ---- x layout (seeded asymmetry; every fork owns a horizontal slot [lo, hi]) ----
  function placeX(region) {
    const ri = region.index, R = rng(mixSeed(sd, 4100 + ri * 97));
    const smooth = (t) => 1 - (1 - t) * (1 - t);
    const rootSeg = region.segs[0];
    rootSeg.trackX = 0;
    for (const id of rootSeg.nodes) NODES[id].x = 0;
    function childOffsets(k, fx, lo, hi) {
      const L = Math.max(0, fx - lo - TRACK_KEEP), Rt = Math.max(0, hi - fx - TRACK_KEEP);
      if (k === 2) {
        const s = 20 + R() * 5, l = 28 + R() * 5, longLeft = R() < 0.5;
        const iL = longLeft ? l : s, iR = longLeft ? s : l;
        let best = null;
        for (let a = 1; a <= L + 1e-9; a += 0.5) {
          for (let b = 1; b <= Rt + 1e-9; b += 0.5) {
            if (a + b < MIN_GAP || Math.abs(a - b) < 2) continue;
            const cost = Math.abs(a - iL) + Math.abs(b - iR);
            if (!best || cost < best.cost) best = { cost, offs: [-a, b] };
          }
        }
        if (best) return best.offs;
        const rawL = Math.max(1, fx - lo), rawR = Math.max(1, hi - fx);
        const a = Math.min(rawL, Math.max(MIN_GAP, rawR * 0.8)), b = Math.min(rawR, Math.max(MIN_GAP * 0.5, a * 0.5));
        return [-a, b];
      }
      const ia = 26 + R() * 7, ib = 18 + R() * 4, ic = Math.max(20, ib + 2) + R() * 4;
      let best = null;
      for (let a = 14; a <= Math.min(L, 40) + 1e-9; a += 1) {
        for (let b = 8; b <= Math.min(Rt, 26) + 1e-9; b += 1) {
          for (let c = MIN_GAP; b + c <= Rt + 1e-9 && c <= 34; c += 1) {
            if (a + b < MIN_GAP) continue;
            const cost = Math.abs(a - ia) + Math.abs(b - ib) + Math.abs(c - ic);
            if (!best || cost < best.cost) best = { cost, offs: [-a, b, b + c] };
          }
        }
      }
      if (best) return best.offs;
      const rawL = Math.max(1, fx - lo), rawR = Math.max(1, hi - fx);
      const a = Math.min(rawL, 26), b = Math.min(rawR, 18), c = Math.min(Math.max(1, rawR - b), MIN_GAP);
      return [-a, b, b + c];
    }
    function layout(seg, lo, hi) {
      const kids = seg.children.map((cid) => segsById[cid]);
      if (!kids.length) return;
      const fx = seg.trackX, k = kids.length;
      const tracks = childOffsets(k, fx, lo, hi).map((o) => fx + o);
      const forkZ = NODES[seg.forkNode].z;
      kids.forEach((cs, j) => {
        cs.trackX = tracks[j];
        for (const id of cs.nodes) {
          const v = Math.max(0, Math.min(1, (forkZ - NODES[id].z) / FAN_Z));
          NODES[id].x = fx + (cs.trackX - fx) * smooth(v);
        }
      });
      const cuts = [];
      for (let j = 0; j + 1 < k; j++) cuts.push((tracks[j] + tracks[j + 1]) / 2);
      kids.forEach((cs, j) => layout(cs, j === 0 ? lo : cuts[j - 1], j === k - 1 ? hi : cuts[j]));
    }
    layout(rootSeg, TRACK_LO, TRACK_HI);
    for (const id of [region.joinId, ...region.tail]) NODES[id].x = 0;
  }

  // ---- z layout: each branch spreads its spaces between its fork and the join ----
  let prevTailZ = null;
  for (const region of REGIONS) {
    const rootSeg = region.segs[0];
    const rootZ = region.index === 0 ? 0 : prevTailZ - STEP_Z;
    const maxChild = rootSeg.children.length ? Math.max(...rootSeg.children.map((cid) => segSpan(segsById[cid]))) : 1;
    const rootEdges = (rootSeg.len - 1) + maxChild;
    const joinZ = rootZ - rootEdges * STEP_Z;
    rootSeg.nodes.forEach((id, i) => { NODES[id].z = rootZ - i * STEP_Z; });
    function placeZ(seg, forkZ) {
      if (!seg.children.length) return;
      for (const cid of seg.children) {
        const cs = segsById[cid], S = segSpan(cs), step = (forkZ - joinZ) / S;
        cs.nodes.forEach((id, j) => { NODES[id].z = forkZ - (j + 1) * step; });
        placeZ(cs, NODES[cs.nodes[cs.nodes.length - 1]].z);
      }
    }
    const rootForkZ = NODES[rootSeg.forkNode].z;
    for (const cid of rootSeg.children) {
      const cs = segsById[cid], S = segSpan(cs), step = (rootForkZ - joinZ) / S;
      cs.nodes.forEach((id, j) => { NODES[id].z = rootForkZ - (j + 1) * step; });
      placeZ(cs, NODES[cs.nodes[cs.nodes.length - 1]].z);
    }
    NODES[region.joinId].z = joinZ;
    NODES[region.tail[0]].z = joinZ - STEP_Z;
    NODES[region.tail[1]].z = joinZ - 2 * STEP_Z;
    prevTailZ = NODES[region.tail[1]].z;
    placeX(region);
    region.zTop = rootZ; region.zJoin = joinZ; region.zEnd = prevTailZ;
  }

  // ---- forks + segment bookkeeping ----
  for (const region of REGIONS) {
    for (const n of region.nodes) {
      const N = NODES[n];
      if (N.next.length <= 1) continue;
      const options = N.next.map((nextId) => {
        const cs = segsById[NODES[nextId].seg];
        return { key: String(cs.id), nextId, kind: cs.kind, segId: cs.id, len: branchNodes(cs),
          vi: { name: cs.def.vi?.name || cs.kind, hint: cs.def.vi?.hint || '' },
          en: { name: cs.def.en?.name || cs.kind, hint: cs.def.en?.hint || '' },
          trackX: cs.trackX };
      });
      const entry = { id: N.id, region: region.index, gate: N.id, join: region.joinId, options, lanes: options };
      FORKS.push(entry); region.forks.push(entry);
    }
  }
  for (const seg of segsById) {
    seg.nodes.forEach((id, i) => { NODES[id].idxInSeg = i; });
    if (seg.parent != null) seg.forkId = segsById[seg.parent].forkNode;
  }

  // ---- distToEnd (BFS on prev from LAST) ----
  const doomIds = NODES.filter((n) => n.type === 'doom').map((n) => n.id);
  if (doomIds.length !== 1) throw new Error('board: exactly one doom node');
  const LAST = doomIds[0];
  if (NODES[START].type !== 'start') throw new Error('board: START must be the start node');
  {
    for (const n of NODES) n.dist = Infinity;
    NODES[LAST].dist = 0;
    const q = [LAST];
    for (let h = 0; h < q.length; h++) {
      const v = q[h];
      for (const u of NODES[v].prev) if (NODES[u].dist === Infinity) { NODES[u].dist = NODES[v].dist + 1; q.push(u); }
    }
    for (const n of NODES) if (!Number.isFinite(n.dist)) throw new Error(`board: node ${n.id} cannot reach LAST`);
  }
  const EDGES = [];
  for (const n of NODES) for (const v of n.next) {
    const isJoin = n.leafEnd && v === REGIONS[n.region].joinId;
    EDGES.push({ from: n.id, to: v, kind: isJoin ? 'join' : 'road', points: edgeCurve(NODES, REGIONS, n.id, v, isJoin ? 20 : 6) });
  }
  return { seed: sd, keys, NODES, REGIONS, FORKS, EDGES, LAST, TOTAL: NODES.length,
    FORK_BY_NODE: new Map(FORKS.map((f) => [f.id, f])) };
}

// ---- current board (live bindings) -------------------------------------------------------------------------------
export let NODES, REGIONS, FORKS, EDGES, LAST, TOTAL, FORK_BY_NODE, BOARD_SEED, BOARD_KEYS_NOW;
/** Make b the current board. */
export function setBoard(b) {
  NODES = b.NODES; REGIONS = b.REGIONS; FORKS = b.FORKS; EDGES = b.EDGES; LAST = b.LAST; TOTAL = b.TOTAL;
  FORK_BY_NODE = b.FORK_BY_NODE; BOARD_SEED = b.seed; BOARD_KEYS_NOW = b.keys;
  return b;
}
export const currentBoard = () => ({ NODES, REGIONS, FORKS, EDGES, LAST, TOTAL, FORK_BY_NODE, seed: BOARD_SEED, keys: BOARD_KEYS_NOW });
setBoard(buildBoard(BOARD_KEYS, 1));

// ---- API (reads the current board) ---------------------------------------------------------------------------------
const ok = (id) => Math.max(0, Math.min(TOTAL - 1, id));
export const typeAt = (id) => NODES[ok(id)].type;
export const regionAt = (id) => NODES[ok(id)].region;
export const chapterAt = regionAt;                    // old name, kept as an alias
export const regionOf = (id) => REGIONS[NODES[ok(id)].region];
export const regionKeyAt = (id) => NODES[ok(id)].regionKey;
export const laneOf = (id) => NODES[ok(id)].lane;
export const kindOf = (id) => NODES[ok(id)].kind;
export const nextOf = (id) => [...NODES[id].next];
export const prevOf = (id) => [...NODES[id].prev];
export const forkAt = (id) => FORK_BY_NODE.get(id) || null;
export const pos2d = (id) => ({ x: NODES[id].x, z: NODES[id].z });
/** Spaces left to LAST along the shortest path (BFS distance in steps); LAST = 0. */
export const distToEnd = (id) => NODES[ok(id)].dist;
export const isJoint = (id) => id === REGIONS[NODES[ok(id)].region].joinId;
export const segOf = (id) => NODES[id].seg;
/** Number of leaves / branches of a region index. */
export const regionLeaves = (ri) => REGIONS[ri].leaves.length;

// Smooth edge curves for drawing roads: leaf->join connectors are cubic Beziers that bend sideways then merge
// straight into the join; other edges are short straight runs. Returns [[x,z], ...] from `a` to `b`.
function edgeCurve(nodes, regions, a, b, n = 14) {
  const A = nodes[a], B = nodes[b];
  const pts = [];
  if (A.leafEnd && A.region === B.region && B.seg == null && B.id === regions[A.region].joinId) {
    const dz = A.z - B.z;
    const p0 = [A.x, A.z], p1 = [A.x, A.z - 0.55 * dz], p2 = [A.x * 0.22, B.z], p3 = [B.x, B.z];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
      const z = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
      pts.push([x, z]);
    }
    return pts;
  }
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t]); }
  return pts;
}
export function edgePoints(a, b, n = 14) { return edgeCurve(NODES, REGIONS, a, b, n); }

// ---- build cache: rebuild only when the region list or seed changes (saves and online rebuild from st) ---------------
let builtKey = `${BOARD_KEYS.join(',')}|1`;
/** Make the board for (keys, seed) current. Returns the current board. */
export function useBoard(keys, seed) {
  const k = `${keys.join(',')}|${seed >>> 0}`;
  if (k !== builtKey) { setBoard(buildBoard(keys, seed)); builtKey = k; }
  return currentBoard();
}
