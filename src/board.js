// The trail as a branching forest. A board is built per game from a list of region keys (biome keys, see biomes.js),
// a seed and a difficulty: buildBoard(regionKeys, seed, {difficulty}) -> { NODES, REGIONS, FORKS, EDGES, BRIDGES, LOOPS, LAST, TOTAL, ... }.
// setBoard(b) makes b the current board: the exported bindings below (NODES, REGIONS, ...) are live, so every
// importer and every function here reads the current board. A node's id is its index in NODES; START = 0 (first
// space of the first region) and LAST = the single doom space (last tail space of the last region).
//
// Each region is a small DAG, a fan network like a river delta (see planFan below and docs/INTEGRATION-board3.md):
//   * strands leave the first space, split into 2-3, merge with a neighbour strand mid-way, and all meet again at the join space,
//     then a 2-space tail; the outer strands run far out sideways and back (a long road), the inner ones are short;
//   * DEADLY roads are short cuts that end on a `gate` space; the gate leads on to the next row space;
//   * LOOP fins are long roads that leave an outer strand, run outside everything and end on a `loop` space: stepping on it sends
//     the pawn back to `loopTo` (a fork it already passed). The loop edge is not part of the forward graph;
//   * BRIDGES: two neighbour strands may swap places, so their roads cross without sharing a space.
// Forward edges always go forward in z (z decreases). Everything is deterministic in (keys, seed, difficulty).
import { CHAPTER_BY_KEY, BRANCH_NAMES } from './story.js';

export const START = 0;
export const BOARD_KEYS = ['hills', 'oldwood', 'windpeak', 'mine', 'goldriver', 'fen', 'glass', 'ice', 'coast', 'jungle', 'sky', 'volcano'];
const STEP_Z = 3.6;          // distance between two spaces on the straight trunk
const X_LIMIT = 90;          // |x| of every space stays inside the 196-wide ground sheet
const MIN_NEAR = 4.0;        // two spaces that are not joined by a road stay at least this far apart
const MIN_SEP = 5.5;         // two spaces 4+ road-steps apart stay at least this far apart (branches are clearly separate)
const MIN_ROAD = 2.2;        // two roads that do not touch stay at least this far apart (unless they cross: a bridge)
const BRIDGE_CLEAR = 1.4;    // a bridge crossing is at least this far from every space on both roads
const GAP = 13;              // x gap between nested arcs

// ---- difficulty tables (docs/INTEGRATION-board3.md section 1) --------------------------------------------------------
// rows: z levels of a region. rowGap: z between rows. kmax: most strands alive at once. halfW: half width of the fan at its widest.
// laneGap/laneMax: closest/widest x distance between neighbour strands. drift: sideways wander of the fan. p3: chance a split makes 3.
// mix: chance of a staggered row (one strand splits while two others merge). swapP/swapsWanted: bridges (neighbour swaps).
// pDeadly/deadly2: deadly short cuts per region (first region has none). minDeadly: whole-board floor. loop*: loop fins (finA: how far
// out they run). bridge*: planned crossings. trap/peril: extra share of trap / peril spaces. mainPeril: chance the shortest road is a
// harmful one (so the quickest way is not the safe one). step: road length per space.
export const DIFFICULTY_TABLE = {
  1: { name: 'easy', rows: [6, 7], rowGap: [9, 10.5], kmax: [3, 4], halfW: 44, laneGap: 13, laneMax: 21, drift: 6, p3: 0.10, mix: 0.2, jit: 0.3, swapP: 0, swapsWanted: 0, step: [5.6, 7],
    pDeadly: 0.45, deadly2: 0, minDeadly: 2, loopTotalP: 0.5, loopP: 0, loop2: 0, bridgeP: 0, bridge2: 0, trap: 0.0, peril: 0.0, mainPeril: 0.4, finA: [14, 30], kindW: { safe: 0.5, boon: 0.25, peril: 0.25 } },
  2: { name: 'normal', rows: [7, 8], rowGap: [9, 10.5], kmax: [4, 6], halfW: 58, laneGap: 13, laneMax: 21, drift: 8, p3: 0.22, mix: 0.4, jit: 0.4, swapP: 0.5, swapsWanted: 1, step: [5.6, 7],
    pDeadly: 0.75, deadly2: 0, minDeadly: 3, loopTotalP: 0, loopP: 0.4, loop2: 0, bridgeP: 0.45, bridge2: 0, trap: 0.05, peril: 0.05, mainPeril: 0.65, finA: [14, 34], kindW: { safe: 0.35, boon: 0.15, peril: 0.5 } },
  3: { name: 'hard', rows: [8, 9], rowGap: [9, 10.5], kmax: [6, 8], halfW: 64, laneGap: 13, laneMax: 21, drift: 9, p3: 0.35, mix: 0.55, jit: 0.5, swapP: 0.6, swapsWanted: 2, step: [5.6, 7],
    pDeadly: 1, deadly2: 0.4, minDeadly: 5, loopTotalP: 0, loopP: 1, loop2: 0.35, bridgeP: 0.9, bridge2: 0.4, trap: 0.14, peril: 0.10, mainPeril: 0.8, finA: [16, 38], kindW: { safe: 0.25, boon: 0.10, peril: 0.65 } },
};
export const clampDifficulty = (d) => { d = Math.round(Number(d)); return d >= 1 && d <= 3 ? d : 2; };

const DEFAULT_TYPES = {
  path: ['path', 'path', 'trial'],
  safe: ['path', 'trial', 'path', 'trial'],
  boon: ['haven', 'boon', 'path'],
  peril: ['trap', 'nazgul', 'trial', 'peril'],
};
function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Mix a seed with a salt into a new 32-bit seed (so each region / layout gets its own stream). */
export function mixSeed(seed, salt) {
  let h = (seed ^ Math.imul((salt | 0) + 0x632be5ab, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca77) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae3d) >>> 0;
  return (h ^ (h >>> 16)) >>> 0 || 1;
}
const ri_ = (R, lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
const rf_ = (R, lo, hi) => lo + R() * (hi - lo);
const pickOf = (R, arr) => arr[Math.floor(R() * arr.length)];
function shuffled(R, arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- curves ---------------------------------------------------------------------------------------------------------
// An arc is x = baseX(z) + side*alpha*sin(pi*w*endFrac)^q, w = 0..1 from its fork (z1) to its target (z2); z is linear in w, so
// every arc is a function of z and every forward edge goes forward in z.
const CURVE_N = 160;
function makeCurve(baseX, z1, z2, signedAlpha, q, endFrac = 1) {
  const X = (z) => { const w = (z1 - z) / (z1 - z2); return baseX(z) + signedAlpha * Math.pow(Math.max(0, Math.sin(Math.PI * w * endFrac)), q); };
  const pts = [], cum = [0];
  for (let k = 0; k <= CURVE_N; k++) {
    const z = z1 + (z2 - z1) * k / CURVE_N; pts.push([X(z), z]);
    if (k) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  }
  return { X, pts, cum, L: cum[CURVE_N], z1, z2 };
}
function posAt(c, s) {
  if (s <= 0) return c.pts[0].slice();
  if (s >= c.L) return c.pts[CURVE_N].slice();
  let lo = 0, hi = CURVE_N;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (c.cum[mid] <= s) lo = mid; else hi = mid; }
  const t = (s - c.cum[lo]) / (c.cum[hi] - c.cum[lo] || 1);
  return [c.pts[lo][0] + (c.pts[hi][0] - c.pts[lo][0]) * t, c.pts[lo][1] + (c.pts[hi][1] - c.pts[lo][1]) * t];
}
const nFromLen = (L, step) => Math.max(1, Math.round(L / step) - 1);

// ---- geometry helpers ------------------------------------------------------------------------------------------------
function segInter(p, p2, q, q2) {   // proper intersection of two segments -> [x, z] or null
  const d1x = p2[0] - p[0], d1z = p2[1] - p[1], d2x = q2[0] - q[0], d2z = q2[1] - q[1];
  const den = d1x * d2z - d1z * d2x; if (Math.abs(den) < 1e-12) return null;
  const t = ((q[0] - p[0]) * d2z - (q[1] - p[1]) * d2x) / den, u = ((q[0] - p[0]) * d1z - (q[1] - p[1]) * d1x) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [p[0] + d1x * t, p[1] + d1z * t];
}
function ptSegDist(pt, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dz) / l2)) : 0;
  return Math.hypot(pt[0] - (a[0] + dx * t), pt[1] - (a[1] + dz * t));
}
function polyDist(A, B) {   // min distance between two polylines that do not cross
  let best = Infinity;
  for (const p of A) for (let i = 0; i + 1 < B.length; i++) best = Math.min(best, ptSegDist(p, B[i], B[i + 1]));
  for (const p of B) for (let i = 0; i + 1 < A.length; i++) best = Math.min(best, ptSegDist(p, A[i], A[i + 1]));
  return best;
}
function polyCross(A, B) {   // first crossing point of two polylines or null
  for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j + 1 < B.length; j++) { const x = segInter(A[i], A[i + 1], B[j], B[j + 1]); if (x) return x; }
  return null;
}

/** Quality gate for a region layout. Returns { ok, crossings:[{ei,ej,x,z}], reason }. */
function validateRegion(g, P, plan, degrade) {
  const { nodes, edges } = g;
  const N = nodes.length;
  for (const n of nodes) if (Math.abs(n.x) > X_LIMIT) return { ok: false, reason: 'x range' };
  for (const e of edges) for (let i = 1; i < e.pts.length; i++) if (!(e.pts[i][1] < e.pts[i - 1][1] - 1e-6)) return { ok: false, reason: 'edge z order' };
  const bb = edges.map((e) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of e.pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } return [x0, x1, z0, z1]; });
  const crossings = [];
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const A = edges[i], B = edges[j];
    if (A.u === B.u || A.u === B.v || A.v === B.u || A.v === B.v) continue;
    const a = bb[i], b = bb[j];
    if (a[0] > b[1] + MIN_ROAD || b[0] > a[1] + MIN_ROAD || a[2] > b[3] + MIN_ROAD || b[2] > a[3] + MIN_ROAD) continue;
    const x = polyCross(A.pts, B.pts);
    if (x) {
      for (const id of [A.u, A.v, B.u, B.v]) if (Math.hypot(nodes[id].x - x[0], nodes[id].z - x[1]) < BRIDGE_CLEAR) return { ok: false, reason: 'bridge near a space' };
      crossings.push({ ei: i, ej: j, x: x[0], z: x[1] });
    }
  }
  const cap = degrade ? 0 : plan.bridge + (P.name === 'hard' ? 1 : 0);
  if (crossings.length > cap) return { ok: false, reason: `crossings ${crossings.length}` };
  // roads that do not cross keep their distance, except right at a crossing (they pass over/under each other)
  const near = (p) => crossings.some((c) => Math.hypot(p[0] - c.x, p[1] - c.z) < 14);
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const A = edges[i], B = edges[j];
    if (A.u === B.u || A.u === B.v || A.v === B.u || A.v === B.v) continue;
    const a = bb[i], b = bb[j];
    if (a[0] > b[1] + MIN_ROAD || b[0] > a[1] + MIN_ROAD || a[2] > b[3] + MIN_ROAD || b[2] > a[3] + MIN_ROAD) continue;
    if (crossings.some((c) => (c.ei === i && c.ej === j))) continue;
    const dmin = polyDist(A.pts, B.pts);
    if (dmin < MIN_ROAD && !(crossings.length && near(A.pts[3]) && near(B.pts[3]) && dmin > 1.1)) return { ok: false, reason: `roads close ${i}-${j}` };
  }
  // spaces near a crossing may sit closer to the other road
  const zone = nodes.map((n) => crossings.some((c) => Math.hypot(n.x - c.x, n.z - c.z) < 14));
  const adj = nodes.map((n) => [...n.next, ...n.prev]);
  for (let s = 0; s < N; s++) {
    const d = new Array(N).fill(-1); d[s] = 0; const q = [s];
    for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (d[v] < 0) { d[v] = d[q[h]] + 1; q.push(v); }
    for (let t = s + 1; t < N; t++) {
      const dx = nodes[s].x - nodes[t].x, dz = nodes[s].z - nodes[t].z;
      if (dx > MIN_SEP || dx < -MIN_SEP || dz > MIN_SEP || dz < -MIN_SEP) continue;
      const dist = Math.hypot(dx, dz);
      const both = zone[s] && zone[t];
      if ((d[t] >= 3 && dist < (both ? 2.6 : MIN_NEAR)) || (d[t] === 2 && dist < 3.2)) return { ok: false, reason: `near ${dist.toFixed(1)} ${s} ${t} h${d[t]}` };
      if (d[t] >= 4 && dist < MIN_SEP && !(zone[s] && zone[t])) return { ok: false, reason: `sep ${dist.toFixed(1)} ${s} ${t} h${d[t]}` };
    }
  }
  return { ok: true, crossings };
}

// ---- region layout: a fan network (river delta) ----------------------------------------------------------------------------
// The region is cut into ROWS (z levels). Every strand alive at a row is one space of that row ("row space"); between two rows a
// strand continues, splits into 2-3 strands, or two neighbours merge into one. Strands keep their left-to-right order, so roads
// never cross unless a deliberate SWAP of two neighbours makes a bridge. A strand's x is its lane (rank among the strands of its
// row, lanes get wider apart towards the middle of the region), so the outer strands travel far out and back: a long branch.
// Row spaces are joined by roads with 0..n spaces in between (equal arc length). Deadly roads are short cuts ending on a `gate`;
// loop fins are long roads that leave an outer strand, run outside everything and stop on a `loop` space.

/** Barycentre layout of the row spaces (planar order kept): isotonic regression per row against the mean of the neighbours. */
function relaxRows(P, T, rows, rowIds, edges, prof, Hmax, kmax) {
  const nb = rows.map(() => []);
  for (const e of edges) { nb[e.u].push(e.v); nb[e.v].push(e.u); }
  const gapOf = (t, k) => (k < 2 ? 0 : Math.max(P.laneGap, Math.min(P.laneGap + (P.laneMax - P.laneGap) * Math.pow(prof(t), 1.2), 2 * Hmax / (k - 1))));
  for (let pass = 0; pass < 10; pass++) {
    const order = pass % 2 ? [...Array(T - 1).keys()].map((i) => T - 1 - i) : [...Array(T - 1).keys()].map((i) => i + 1);
    for (const t of order) {
      const ids = rowIds[t], k = ids.length, g = gapOf(t, k);
      const y = ids.map((id, i) => { let sx = 0; for (const v of nb[id]) sx += rows[v].x; return sx / nb[id].length - i * g; });
      // pool adjacent violators: y must be non-decreasing
      const blocks = [];
      for (let i = 0; i < k; i++) { blocks.push({ s: y[i], n: 1 }); while (blocks.length > 1 && blocks[blocks.length - 2].s / blocks[blocks.length - 2].n > blocks[blocks.length - 1].s / blocks[blocks.length - 1].n) { const b = blocks.pop(), a = blocks.pop(); blocks.push({ s: a.s + b.s, n: a.n + b.n }); } }
      let i = 0; for (const b of blocks) for (let q = 0; q < b.n; q++, i++) rows[ids[i]].x = b.s / b.n + i * g;
    }
  }
  for (let t = 1; t < T; t++) for (const id of rowIds[t]) rows[id].x += rowIds[t].length > 1 ? 0 : 0;
}

/** Pure data of the strands: rows (row spaces with x, z) and strand edges. No randomness after this point. */
function planFan(R, P, first, degrade) {
  const T = Math.max(4, ri_(R, P.rows[0], P.rows[1]) - (first ? 2 : 0));
  const zs = [0]; for (let t = 0; t < T; t++) zs.push(zs[t] - rf_(R, P.rowGap[0], P.rowGap[1]));
  const kmax = first ? 3 : Math.max(2, ri_(R, P.kmax[0], P.kmax[1]) - (degrade >= 1 ? 1 : 0) - (degrade >= 2 ? 1 : 0));
  const Hmax = P.halfW * (first ? 0.7 : 1), GMIN = P.laneGap;
  const prof = (t) => Math.pow(Math.sin(Math.PI * t / T), 0.75);
  const H = (t) => Hmax * prof(t);
  const c1 = rf_(R, -P.drift, P.drift), c2 = rf_(R, -P.drift * 0.6, P.drift * 0.6);
  const ctr = (t) => c1 * Math.sin(Math.PI * t / T) + c2 * Math.sin(2 * Math.PI * t / T);
  const rows = [{ x: 0, z: 0, row: 0 }], edges = [], rowIds = [[0]];
  let row = [0], swaps = 0;
  const want = first || degrade ? 0 : P.swapsWanted;
  for (let t = 0; t < T; t++) {
    const k = row.length, last = t + 1 === T;
    let kn = 1;
    if (!last) {
      kn = Math.round(kmax * prof(t + 1)); if (R() < P.jit) kn += ri_(R, -1, 1);
      const cap = Math.min(Math.floor(2 * H(t + 1) / GMIN) + 1, 2 ** (T - t - 1), 3 * k, kmax + 1);
      kn = Math.max(1, Math.ceil(k / 2), Math.min(kn, cap));
    }
    const role = new Array(k).fill('c'), diff = kn - k;
    const mergeSome = (n, reset = true) => {
      let got = 0;
      for (const i of shuffled(R, [...Array(Math.max(0, k - 1)).keys()])) { if (got >= n) break; if (role[i] === 'c' && role[i + 1] === 'c') { role[i] = 'm'; role[i + 1] = 'M'; got++; } }
      if (got < n && reset) { role.fill('c'); got = 0; for (let i = 0; i + 1 < k && got < n; i += 2) { role[i] = 'm'; role[i + 1] = 'M'; got++; } }
      return got;
    };
    if (diff > 0) {
      let rem = diff;
      for (const i of shuffled(R, [...Array(k).keys()])) { if (rem <= 0) break; if (rem >= 2 && R() < P.p3) { role[i] = 's3'; rem -= 2; } else { role[i] = 's2'; rem -= 1; } }
    } else if (diff < 0) mergeSome(-diff);
    if (!last && t + 1 <= T - 2 && k >= 4 && R() < P.mix) {   // staggered: one strand splits while two other neighbours merge
      const saved = role.slice();
      if (mergeSome(1, false) === 1) { const free = role.map((r, i) => (r === 'c' ? i : -1)).filter((i) => i >= 0); if (free.length) role[pickOf(R, free)] = 's2'; else { role.splice(0, k, ...saved); } }
      else role.splice(0, k, ...saved);
    }
    if (!last && swaps < want && t >= 1 && R() < P.swapP) {   // two neighbours swap places: their roads cross (a bridge)
      for (const i of shuffled(R, [...Array(Math.max(0, k - 1)).keys()])) if (role[i] === 'c' && role[i + 1] === 'c') { role[i] = 'x'; role[i + 1] = 'X'; swaps++; break; }
    }
    const nxt = [];
    for (let i = 0; i < k; i++) {
      const r = role[i];
      if (r === 'c') nxt.push({ preds: [row[i]] });
      else if (r === 's2') nxt.push({ preds: [row[i]] }, { preds: [row[i]] });
      else if (r === 's3') nxt.push({ preds: [row[i]] }, { preds: [row[i]] }, { preds: [row[i]] });
      else if (r === 'm') nxt.push({ preds: [row[i], row[i + 1]] });
      else if (r === 'x') nxt.push({ preds: [row[i + 1]], cross: true }, { preds: [row[i]], cross: true });
    }
    const kk = nxt.length, gj = kk > 1 ? Math.min(P.laneMax, 2 * H(t + 1) / (kk - 1)) : 0, cx = last ? 0 : ctr(t + 1);
    const ids = [];
    nxt.forEach((nd, j) => {
      const x = cx + (j - (kk - 1) / 2) * gj + (last || kk === 1 ? 0 : rf_(R, -2, 2));
      const id = rows.length; rows.push({ x, z: zs[t + 1] + (last ? 0 : rf_(R, -0.8, 0.8)), row: t + 1 }); ids.push(id);
      for (const p of nd.preds) edges.push({ u: p, v: id, cross: !!nd.cross, step: rf_(R, P.step[0], P.step[1]), c: nd.cross ? 0 : rf_(R, -0.07, 0.07) });
    });
    rowIds.push(ids); row = ids;
  }
  // relax the lanes: every space moves towards the mean of its neighbours, keeping at least a lane gap to the next one in its row
  if (row.length === 1) relaxRows(P, T, rows, rowIds, edges, prof, Hmax, kmax);
  if (row.length !== 1) return null;
  return { T, zs, rows, edges, rowIds, join: row[0], swaps };
}

/** Make the full local graph (entry at z = 0) from planFan data + extras: deadly: Map(edge index -> spaces), fins: loop fins. */
function assembleFan(B, deadly, fins) {
  const nodes = [], edges = [], arcs = [];
  const addN = (x, z, extra) => { nodes.push({ x, z, next: [], prev: [], layer: 0, ...extra }); return nodes.length - 1; };
  const addE = (u, v, pts) => { nodes[u].next.push(v); nodes[v].prev.push(u); const p = pts.map((q) => q.slice()); p[0] = [nodes[u].x, nodes[u].z]; p[p.length - 1] = [nodes[v].x, nodes[v].z]; edges.push({ u, v, pts: p }); };
  for (const r of B.rows) addN(r.x, r.z, { row: r.row });
  const chainRoad = (ids, cv, ss) => { for (let k = 0; k + 1 < ids.length; k++) addE(ids[k], ids[k + 1], Array.from({ length: 7 }, (_, i) => posAt(cv, ss[k] + (ss[k + 1] - ss[k]) * i / 6))); };
  // roads leave and enter a plain continuing space smoothly (shared tangent); at forks and merges they run straight (a V)
  const inE = new Map(), outE = new Map();
  for (const e of B.edges) { (outE.get(e.u) || outE.set(e.u, []).get(e.u)).push(e); (inE.get(e.v) || inE.set(e.v, []).get(e.v)).push(e); }
  const finAt = new Set((fins || []).map((f) => f.u));
  const slope = (id, own) => {
    const ins = inE.get(id) || [], outs = outE.get(id) || [];
    if (ins.length !== 1 || outs.length !== 1 || finAt.has(id) || ins[0].cross || outs[0].cross) return own;
    const a = nodes[ins[0].u], b = nodes[outs[0].v];
    return Math.max(-1.8, Math.min(1.8, (b.x - a.x) / (b.z - a.z)));
  };
  B.edges.forEach((e, ei) => {
    const A = nodes[e.u], C = nodes[e.v], dz = A.z - C.z, own = (C.x - A.x) / (C.z - A.z);
    const m1 = slope(e.u, own), m2 = slope(e.v, own), D = C.z - A.z;
    const X = (z) => {
      const w = (A.z - z) / dz, w2 = w * w, w3 = w2 * w;
      return (2 * w3 - 3 * w2 + 1) * A.x + (w3 - 2 * w2 + w) * m1 * D + (-2 * w3 + 3 * w2) * C.x + (w3 - w2) * m2 * D;
    };
    const cv = makeCurve(X, A.z, C.z, 0, 1);
    const dead = deadly && deadly.has(ei);
    let n = dead ? deadly.get(ei) : Math.max(0, Math.round(cv.L / e.step) - 1);
    if (e.cross) { n = Math.max(2, n + (e.nShift || 0)); if (n % 2) n++; }
    const spec = { kind: dead ? 'deadly' : 'rejoin', side: (A.x + C.x) >= 0 ? 1 : -1, a: A.row, b: C.row, n, alpha: Math.max(Math.abs(A.x), Math.abs(C.x)), layer: 1, bridge: e.cross ? 1 : 0 };
    arcs.push(spec);
    const ids = [e.u], ss = [0];
    for (let k = 1; k <= n; k++) { const s = cv.L * k / (n + 1), [x, z] = posAt(cv, s); const id = addN(x, z, { layer: 1, arc: spec }); ids.push(id); ss.push(s); if (dead && k === n) nodes[id].cut = true; }
    ids.push(e.v); ss.push(cv.L);
    chainRoad(ids, cv, ss);
  });
  for (const f of fins || []) {
    const A = nodes[f.u], cv = makeCurve(() => A.x, A.z, f.zLeaf, f.side * f.A, f.q, 0.5);
    const n = Math.max(10, nFromLen(cv.L, f.step));
    const spec = { kind: 'loop', side: f.side, a: A.row, b: null, n, alpha: Math.abs(A.x) + f.A, layer: 2, bridge: 0 };
    arcs.push(spec);
    const ids = [f.u], ss = [0];
    for (let k = 1; k <= n; k++) { const s = cv.L * k / n, [x, z] = posAt(cv, s); ids.push(addN(x, z, { layer: 2, arc: spec })); ss.push(s); }
    chainRoad(ids, cv, ss);
  }
  const J = nodes[B.join];
  const tail0 = addN(J.x, J.z - STEP_Z, { layer: 0 }), tail1 = addN(J.x, J.z - 2 * STEP_Z, { layer: 0 });
  const down = (z0, z1) => Array.from({ length: 7 }, (_, i) => [J.x, z0 + (z1 - z0) * i / 6]);
  addE(B.join, tail0, down(J.z, J.z - STEP_Z)); addE(tail0, tail1, down(J.z - STEP_Z, J.z - 2 * STEP_Z));
  // shortest road from the first to the join space (the "trunk" of the region): its spaces are marked `main`
  const prev = new Map([[0, -1]]), q = [0];
  for (let h = 0; h < q.length; h++) for (const v of nodes[q[h]].next) if (!prev.has(v)) { prev.set(v, q[h]); q.push(v); }
  const trunk = []; for (let v = B.join; v !== -1; v = prev.get(v)) { trunk.unshift(v); nodes[v].main = true; }
  return { nodes, edges, trunk, tail: [tail0, tail1], arcs };
}

/** Grow one region. Plan the strands, then add deadly short cuts, loop fins (outer strands) one at a time, keeping each only when
 *  the whole layout still passes the quality gate. Returns { g, check, rejoin } (local frame) or null. */
function genRegion(R, P, plan, first, degrade) {
  const B = planFan(R, P, first, degrade);
  if (!B) return null;
  let g = assembleFan(B, null, null), check = validateRegion(g, P, plan, degrade);
  for (let v = 0; v < 12 && !check.ok && B.swaps && /bridge|crossings|roads|near/.test(check.reason); v++) {   // slide the spaces along the crossing roads
    for (const e of B.edges) if (e.cross) { e.nShift = pickOf(R, [-2, 0, 2, 4]); e.step = rf_(R, P.step[0] - 0.6, P.step[1] + 1.2); }
    g = assembleFan(B, null, null); check = validateRegion(g, P, plan, degrade);
  }
  if (!check.ok) return null;
  if (plan.bridge && !degrade && !check.crossings.length && B.swaps) return null;
  const deadly = new Map(), fins = [];
  const tryG = (d2, f2) => { const g2 = assembleFan(B, d2, f2), v = validateRegion(g2, P, plan, degrade); if (!v.ok) return false; g = g2; check = v; return true; };
  // deadly short cuts: a road that leaves a fork, with few spaces (the last is the gate) and wide spacing
  const forkKids = (() => { const cnt = new Map(); B.edges.forEach((e) => cnt.set(e.u, (cnt.get(e.u) || 0) + 1)); return B.edges.map((e, i) => i).filter((i) => cnt.get(B.edges[i].u) > 1 && !B.edges[i].cross && B.rows[B.edges[i].v].row < B.T); })();
  for (let k = 0; k < plan.deadly; k++) {
    const cands = shuffled(R, forkKids.filter((i) => !deadly.has(i)));
    let done = false;
    for (const ei of cands.slice(0, 40)) {
      const e = B.edges[ei], A = B.rows[e.u], C = B.rows[e.v], L = Math.hypot(A.x - C.x, A.z - C.z) * 1.04;
      const n = Math.max(2, Math.min(4, Math.round(L / 6.2) - 1));
      if (L < 3.9 * (n + 1) || L > 9.2 * (n + 1)) continue;
      const d2 = new Map(deadly); d2.set(ei, n);
      if (tryG(d2, fins)) { deadly.set(ei, n); done = true; break; }
    }
    if (!done) break;
  }
  // loop fins: leave an outer strand, run outside everything, end on a loop space
  for (let k = 0; k < plan.loop; k++) {
    let done = false;
    for (let t = 0; t < 70 && !done; t++) {
      const tr = ri_(R, 1, Math.max(1, B.T - 4)), ids = B.rowIds[tr], side = R() < 0.5 ? -1 : 1, u = side < 0 ? ids[0] : ids[ids.length - 1];
      if (fins.some((f) => f.u === u)) continue;
      const F = B.rows[u], A = Math.min(P.finA[1], X_LIMIT - 1.5 - F.x * side);
      if (A < P.finA[0]) continue;
      const zLeaf = B.zs[Math.min(B.T, tr + ri_(R, 3, Math.max(3, B.T - tr)))] + rf_(R, 3, 6);
      if (F.z - zLeaf < 24) continue;
      const fin = { u, side, A: rf_(R, P.finA[0], A), q: rf_(R, 0.55, 0.9), zLeaf, step: rf_(R, 4.4, 5.6) };
      if (tryG(deadly, [...fins, fin])) { fins.push(fin); done = true; }
    }
    if (!done) break;
  }
  const kids = new Map(); B.edges.forEach((e) => kids.set(e.u, (kids.get(e.u) || 0) + 1));
  g.B = B;
  return { g, check, rejoin: [...kids.values()].filter((c) => c > 1).length, deadly: deadly.size, fins: fins.length };
}


// ---- builder -----------------------------------------------------------------------------------------------------
/** Per-region plan (deadly arcs, loop arcs, bridge pairs) from the seed and difficulty. */
function planBoard(keys, sd, P) {
  const Rp = rng(mixSeed(sd, 7001)), n = keys.length;
  const plans = keys.map(() => ({ deadly: 0, loop: 0, bridge: 0 }));
  keys.forEach((_, ri) => {
    const pl = plans[ri];
    if (ri > 0) {
      if (Rp() < P.pDeadly) pl.deadly++;
      if (P.deadly2 && Rp() < P.deadly2) pl.deadly++;
      if (P.loopP && Rp() < P.loopP) { pl.loop++; if (P.loop2 && Rp() < P.loop2) pl.loop++; }
      if (P.bridgeP && Rp() < P.bridgeP) { pl.bridge++; if (P.bridge2 && Rp() < P.bridge2) pl.bridge++; }
    } else if (P.bridgeP >= 0.9 && Rp() < 0.5) pl.bridge++;
  });
  if (P.loopTotalP && n > 1 && Rp() < P.loopTotalP) plans[1 + Math.floor(Rp() * (n - 1))].loop = 1;
  if (n > 1) plans[n - 1].deadly = Math.max(plans[n - 1].deadly, 1);
  let total = plans.reduce((a, p) => a + p.deadly, 0);
  for (let ri = n - 1; ri >= 1 && total < Math.min(P.minDeadly, n - 1); ri--) if (!plans[ri].deadly) { plans[ri].deadly = 1; total++; }
  return plans;
}

/** Build the graph and layout for regionKeys (ordered), from seed and difficulty. Pure: returns a new board object. */
export function buildBoard(regionKeys, seed = 1, opts = {}) {
  const keys = [...regionKeys];
  const difficulty = clampDifficulty(opts.difficulty ?? 2);
  const P = DIFFICULTY_TABLE[difficulty];
  if (keys.length < 1 || keys.length > 12) throw new Error('board: 1..12 regions');
  if (new Set(keys).size !== keys.length) throw new Error('board: region keys must be unique');
  for (const k of keys) if (!CHAPTER_BY_KEY[k]) throw new Error(`board: no region "${k}" in story.js`);
  const sd = (seed >>> 0) || 1;
  const NODES = [], REGIONS = [], FORKS = [], EDGES = [], BRIDGES = [], LOOPS = [];
  const plans = planBoard(keys, sd, P);
  let segCounter = 0, prevTailId = -1, prevTailZ = null;

  keys.forEach((key, ri) => {
    const C = CHAPTER_BY_KEY[key], first = ri === 0, last = ri === keys.length - 1;
    const tailStr = last ? 'peril doom' : (C.tail.includes('doom') ? 'path nazgul' : C.tail);
    const tailTypes = tailStr.trim().split(/\s+/);
    if (tailTypes.length !== 2) throw new Error(`board: region ${key} tail needs 2 spaces`);
    const z0 = first ? 0 : prevTailZ - STEP_Z;
    // ---- layout (retry with other random streams until the region passes the quality gate) ----
    let g = null, check = null;
    for (let attempt = 0; attempt < 40 && !g; attempt++) {
      const degrade = attempt < 28 ? 0 : attempt < 34 ? 1 : 2;
      const R = rng(mixSeed(sd, 4100 + ri * 977 + attempt * 7919));
      let plan = plans[ri];
      if (degrade) plan = { deadly: plan.deadly, loop: degrade >= 2 ? 0 : plan.loop, bridge: 0 };
      const res = genRegion(R, P, plan, first, degrade);
      if (!res) continue;
      if (res.rejoin < (first ? 1 : 2) && degrade < 2) continue;
      if (plan.deadly && !res.deadly && degrade < 2) continue;
      if (plan.loop && !res.fins && attempt < 20) continue;
      if (plan.bridge && !res.check.crossings.length && attempt < 12) continue;
      g = res.g; check = res.check; g.R = R; g.plan = plan; g.z0 = z0; g.degrade = degrade; g.attempt = attempt;
      for (const n of g.nodes) n.z += z0;
      for (const e of g.edges) for (const p of e.pts) p[1] += z0;
      for (const c of check.crossings) c.z += z0;
    }
    if (!g) throw new Error(`board: could not lay out region ${key} (seed ${sd}, difficulty ${difficulty})`);
    commitRegion(ri, key, C, g, check, first, last, tailTypes);
  });

  function commitRegion(ri, key, C, g, check, first, last, tailTypes) {
    const R = g.R, base = NODES.length;
    const loc = (i) => base + i;
    const region = { key, biome: C.biome || key, name: { vi: C.vi.name, en: C.en.name }, text: { vi: C.vi.text, en: C.en.text },
      index: ri, startId: loc(g.trunk[0]), joinId: loc(g.trunk[g.trunk.length - 1]), tail: g.tail.map(loc), nodes: [], segs: [], leaves: [], forks: [],
      trunk: g.trunk.map(loc), vi: C.vi, en: C.en, difficulty };
    REGIONS.push(region);
    // ---- segments = chains of nodes joined by internal edges (one in, one out) ----
    const L = g.nodes, nL = L.length;
    const special = new Set([...g.tail, g.trunk[g.trunk.length - 1]]);   // join and tail keep fixed types
    const segOf = new Array(nL).fill(-1), segList = [];
    const internal = (u, v) => L[u].next.length === 1 && L[v].prev.length === 1 && !L[u].cut;   // a gate always ends its segment
    for (let u = 0; u < nL; u++) {
      if (special.has(u)) continue;
      if (L[u].prev.length === 1 && internal(L[u].prev[0], u) && !special.has(L[u].prev[0])) continue;   // not a chain head
      const ids = [u]; let cur = u;
      while (L[cur].next.length === 1 && internal(cur, L[cur].next[0]) && !special.has(L[cur].next[0])) { cur = L[cur].next[0]; ids.push(cur); }
      ids.forEach((v) => { segOf[v] = segList.length; });
      segList.push({ ids });
    }
    // ---- kinds and names ----
    const treeSegs = { safe: [], boon: [], peril: [], deadly: [] };
    (function walk(d, root) { if (!root && treeSegs[d.kind]) treeSegs[d.kind].push({ vi: d.vi, en: d.en }); (d.then || []).forEach((c) => walk(c, false)); })(C.tree, true);
    const usedNames = new Set();
    const nameFor = (kind) => {
      const pools = [shuffled(R, treeSegs[kind] || []), shuffled(R, BRANCH_NAMES[kind] || BRANCH_NAMES.safe)];
      for (const pool of pools) for (const nm of pool) if (!usedNames.has(nm.vi.name)) { usedNames.add(nm.vi.name); return nm; }
      const base = pickOf(R, BRANCH_NAMES[kind] || BRANCH_NAMES.safe), ROMAN = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'];
      let out = null;
      for (const r of ROMAN) { const cand = { vi: { name: `${base.vi.name} ${r}`, hint: base.vi.hint }, en: { name: `${base.en.name} ${r}`, hint: base.en.hint } }; if (!usedNames.has(cand.vi.name)) { out = cand; break; } }
      if (!out) out = { vi: { name: `${base.vi.name} ${usedNames.size}`, hint: base.vi.hint }, en: { name: `${base.en.name} ${usedNames.size}`, hint: base.en.hint } };
      usedNames.add(out.vi.name); return out;
    };
    const W = P.kindW;
    const weighted = () => { let x = R(); for (const k of ['safe', 'boon', 'peril']) { x -= W[k]; if (x < 0) return k; } return 'peril'; };
    const rootSeg = segOf[g.trunk[0]], mainIds = new Set(g.trunk);
    segList.forEach((s, si) => {
      const nodes = s.ids, spec = nodes.map((v) => L[v].arc).find(Boolean) || null;
      s.layer = L[nodes[0]].layer; s.arc = spec;
      if (si === rootSeg) { s.kind = 'path'; s.name = { vi: { name: C.tree.vi?.name || C.vi.name, hint: C.tree.vi?.hint || '' }, en: { name: C.tree.en?.name || C.en.name, hint: C.tree.en?.hint || '' } }; return; }
      const onMain = nodes.some((v) => mainIds.has(v)), len = nodes.length;
      if (spec?.kind === 'deadly') s.kind = 'deadly';
      else if (spec?.kind === 'loop') s.kind = R() < 0.7 ? 'safe' : 'boon';                  // looks like a good road on purpose
      else if (onMain) s.kind = R() < P.mainPeril ? 'peril' : 'safe';                        // the quickest road is rarely the gentle one
      else if (len >= 6) s.kind = R() < 0.4 ? 'boon' : (R() < 0.65 ? 'safe' : 'peril');      // long outer roads look rewarding
      else s.kind = weighted();
      s.name = nameFor(s.kind);
    });
    // keep one harmful and one safe road in every region
    const rejoin = segList.filter((s, si) => si !== rootSeg && s.kind !== 'deadly' && s.arc?.kind !== 'loop');
    if (rejoin.length >= 2 && !segList.some((s) => s.kind === 'peril' || s.kind === 'deadly')) { const s = rejoin[rejoin.length - 1]; s.kind = 'peril'; s.name = nameFor('peril'); }
    if (rejoin.length >= 2 && !segList.some((s) => s.kind === 'safe' || s.kind === 'boon')) { const s = rejoin[0]; s.kind = 'safe'; s.name = nameFor('safe'); }
    // ---- types ----
    const pTrap = P.trap, pPeril = P.peril;
    const typesOf = (s) => {
      const n = s.ids.length, kind = s.kind, off = Math.floor(R() * 4), out = [];
      if (kind === 'deadly') { const cyc = ['trial', 'deadly', 'trap', 'nazgul']; for (let i = 0; i < n - 1; i++) out.push(cyc[i % 4]); out.push('gate'); return out; }
      const cyc = DEFAULT_TYPES[kind] || DEFAULT_TYPES.path;
      for (let i = 0; i < n; i++) out.push(cyc[(i + off) % cyc.length]);
      if (s.arc?.kind === 'loop') { out[n - 1] = 'loop'; if (n > 1 && out[n - 2] === 'loop') out[n - 2] = 'path'; if (n > 1 && kind === 'boon' && out[n - 2] === 'boon') out[n - 2] = 'path'; }
      return out;
    };
    // ---- commit nodes ----
    for (let u = 0; u < nL; u++) {
      const n = L[u];
      NODES.push({ id: loc(u), type: 'path', region: ri, regionKey: key, kind: 'path', lane: null, seg: null, idxInSeg: null,
        chain: [], branchOf: null, branchKey: null, leafEnd: false, forkId: null, loopTo: null, merge: n.prev.length > 1, layer: n.layer,
        next: n.next.map(loc), prev: n.prev.map(loc), x: n.x, z: n.z, dist: 0 });
      region.nodes.push(loc(u));
    }
    segList.forEach((s) => {
      s.id = segCounter++;
      const types = typesOf(s);
      s.ids.forEach((v, i) => {
        const N = NODES[loc(v)];
        let t = types[i];
        if (t === 'path' && R() < pTrap) t = 'trap';
        else if (t === 'trial' && R() < pPeril) t = 'peril';
        N.type = t; N.kind = s.kind; N.lane = s.kind === 'path' ? null : s.kind; N.seg = s.id; N.idxInSeg = i;
        if (s.arc?.kind === 'loop') N.loopLane = true;
      });
    });
    // first node types, join, tail
    NODES[region.startId].type = first ? 'start' : 'path';
    NODES[region.joinId].type = 'path'; NODES[region.joinId].kind = 'path';
    region.tail.forEach((id, i) => { NODES[id].type = tailTypes[i]; NODES[id].kind = 'path'; });
    // ---- region segments (public) ----
    for (const s of segList) {
      const first0 = NODES[loc(s.ids[0])];
      const prevNode = first0.prev.length === 1 ? NODES[first0.prev[0]] : null;
      const parentFork = prevNode && prevNode.next.length > 1 ? prevNode : null;
      region.segs.push({ id: s.id, parent: parentFork ? parentFork.seg : null, region: ri, kind: s.kind, name: s.name, len: s.ids.length, nodes: s.ids.map(loc),
        startId: loc(s.ids[0]), forkNode: loc(s.ids[s.ids.length - 1]), forkId: parentFork ? parentFork.id : null, layer: s.layer,
        loop: s.arc?.kind === 'loop', deadly: s.kind === 'deadly', children: [], def: { vi: s.name.vi, en: s.name.en } });
      if (parentFork) first0.branchOf = parentFork.id;
    }
    const segById = new Map(region.segs.map((s) => [s.id, s]));
    for (const s of region.segs) if (s.parent != null && segById.get(s.parent)) segById.get(s.parent).children.push(s.id);
    // branch bookkeeping: every node of a segment started after a fork knows its fork and key
    for (const s of region.segs) if (s.forkId != null) for (const id of s.nodes) { NODES[id].branchOf = s.forkId; NODES[id].branchKey = String(s.id); }
    for (const id of region.nodes) { const N = NODES[id]; if (N.next.length > 1) N.forkId = N.id; }
    // leaves: nodes with an edge into the join; loop spaces
    region.leaves = NODES[region.joinId].prev.slice();
    for (const id of region.leaves) NODES[id].leafEnd = true;
    // link to the previous region
    if (prevTailId >= 0) {
      NODES[prevTailId].next.push(region.startId); NODES[region.startId].prev.push(prevTailId);
      const A0 = NODES[prevTailId], B0 = NODES[region.startId];   // the link between two regions is a straight road too
      EDGES.push({ from: prevTailId, to: region.startId, kind: 'road', merge: false, points: Array.from({ length: 7 }, (_, k) => [A0.x + (B0.x - A0.x) * k / 6, A0.z + (B0.z - A0.z) * k / 6]) });
    }
    prevTailId = region.tail[1]; prevTailZ = NODES[region.tail[1]].z;
    region.zTop = g.z0; region.zJoin = NODES[region.joinId].z; region.zEnd = prevTailZ;
    region._deg = g.degrade; region._att = g.attempt; region._arcs = g.arcs.map((a) => ({ kind: a.kind, side: a.side, a: a.a, b: a.b, n: a.n, alpha: +a.alpha.toFixed(1), layer: a.layer, bridge: a.bridge || 0 }));
    // ---- edges and bridges ----
    const edgeStart = EDGES.length;
    for (const e of g.edges) {
      const merge = NODES[loc(e.v)].prev.length > 1 || NODES[loc(e.v)].merge;
      EDGES.push({ from: loc(e.u), to: loc(e.v), kind: merge ? 'join' : 'road', merge, points: e.pts });
    }
    for (const c of check.crossings) {
      const A = g.edges[c.ei], B = g.edges[c.ej];
      const dir = (E, x, z) => { let best = 0, bd = Infinity; for (let i = 0; i + 1 < E.pts.length; i++) { const d = ptSegDist([x, z], E.pts[i], E.pts[i + 1]); if (d < bd) { bd = d; best = i; } } const dx = E.pts[best + 1][0] - E.pts[best][0], dz = E.pts[best + 1][1] - E.pts[best][1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
      const [ax, az] = dir(A, c.x, c.z), [bx, bz] = dir(B, c.x, c.z);
      let a = [loc(A.u), loc(A.v)], b = [loc(B.u), loc(B.v)];
      if (Math.min(...b) < Math.min(...a)) { [a, b] = [b, a]; }
      BRIDGES.push({ a, b, x: +c.x.toFixed(3), z: +c.z.toFixed(3), region: ri, over: 'a', ax: +ax.toFixed(4), az: +az.toFixed(4), bx: +bx.toFixed(4), bz: +bz.toFixed(4) });
    }
    void edgeStart;
  }

  // ---- chain (forced fork choices) in forward order, per region ----
  const keyOf = (u, v) => String(NODES[v].seg);
  for (const region of REGIONS) {
    const order = [...region.nodes].sort((a, b) => NODES[b].z - NODES[a].z);
    const chains = new Map();
    for (const id of order) {
      const N = NODES[id];
      const inc = N.prev.filter((u) => NODES[u].region === region.index).map((u) => {
        const base = chains.get(u) || [];
        return NODES[u].next.length > 1 ? [...base, [u, keyOf(u, id)]] : base;
      });
      let ch = inc.length ? inc[0] : [];
      for (let k = 1; k < inc.length; k++) ch = ch.filter(([f, kk]) => inc[k].some(([f2, k2]) => f2 === f && k2 === kk));
      chains.set(id, ch); N.chain = ch;
    }
  }
  // ---- forks ----
  const doomIds = NODES.filter((n) => n.type === 'doom').map((n) => n.id);
  if (doomIds.length !== 1) throw new Error('board: exactly one doom node');
  const LAST = doomIds[0];
  if (NODES[START].type !== 'start') throw new Error('board: START must be the start node');
  // ---- distToEnd: BFS on prev from LAST; loop arcs get dist[loopTo] + steps (they are dead ends of the forward graph) ----
  const BIG = Infinity;
  for (const n of NODES) n.dist = BIG;
  NODES[LAST].dist = 0;
  { const q = [LAST]; for (let h = 0; h < q.length; h++) { const v = q[h]; for (const u of NODES[v].prev) if (NODES[u].dist === BIG) { NODES[u].dist = NODES[v].dist + 1; q.push(u); } } }
  // ---- loops: loopTo = a fork every path to the loop arc has passed (nearest earlier one; further back on hard) ----
  for (const region of REGIONS) {
    const loopSegs = region.segs.filter((s) => s.loop);
    for (const s of loopSegs) {
      const leaf = s.nodes[s.nodes.length - 1], F = s.forkId;
      const doms = region.nodes.filter((d) => d !== F && NODES[d].next.length > 1 && NODES[d].dist > NODES[F].dist && NODES[d].dist < BIG && dominates(region, d, F));
      doms.sort((a, b) => NODES[a].dist - NODES[b].dist);
      const to = doms.length ? doms[Math.min(doms.length - 1, difficulty === 3 ? 1 : 0)] : F;
      NODES[leaf].loopTo = to;
      // dead-end dists continue the count: leaf = dist[loopTo] + 1, earlier nodes of the arc one more each
      let d = NODES[to].dist + 1; for (let i = s.nodes.length - 1; i >= 0; i--) { NODES[s.nodes[i]].dist = d++; }
      const A = NODES[leaf], B = NODES[to], sg = A.x >= 0 ? 1 : -1, dz = B.z - A.z;
      const c1 = [A.x + sg * 12, A.z + dz * 0.25], c2 = [B.x + sg * 14, B.z - dz * 0.2], pts = [];
      for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; pts.push([u * u * u * A.x + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * B.x, u * u * u * A.z + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * B.z]); }
      LOOPS.push({ from: leaf, to, region: region.index, points: pts });
    }
  }
  function dominates(region, d, target) {   // every path from the region start to `target` passes `d`
    const seen = new Set([d]), q = [region.startId];
    if (region.startId === d) return true;
    seen.add(region.startId);
    for (let h = 0; h < q.length; h++) for (const v of NODES[q[h]].next) { if (seen.has(v)) continue; if (v === target) return false; seen.add(v); q.push(v); }
    return true;
  }
  for (const n of NODES) if (!Number.isFinite(n.dist)) throw new Error(`board: node ${n.id} cannot reach LAST`);

  // ---- FORKS (options of every node with more than one next) ----
  for (const region of REGIONS) {
    for (const id of region.nodes) {
      const N = NODES[id];
      if (N.next.length <= 1) continue;
      const reach = N.next.map((nx) => { const dist = new Map([[nx, 1]]), q = [nx]; for (let h = 0; h < q.length; h++) for (const v of NODES[q[h]].next) if (!dist.has(v)) { dist.set(v, dist.get(q[h]) + 1); q.push(v); } return dist; });
      const live = reach.map((d) => d.has(LAST)); let common = null;
      reach.forEach((d, i) => { if (!live[i]) return; common = common ? new Set([...common].filter((v) => d.has(v))) : new Set(d.keys()); });
      let best = null;
      if (common) for (const v of common) { const mx = Math.max(...reach.map((d, i) => (live[i] ? d.get(v) : 0))); if (!best || mx < best.mx || (mx === best.mx && NODES[v].z > NODES[best.v].z)) best = { v, mx }; }
      const segOfNode = (v) => region.segs.find((s) => s.id === NODES[v].seg);
      const options = N.next.map((nextId, i) => {
        const cs = segOfNode(nextId);
        const len = live[i] && best ? reach[i].get(best.v) : [...reach[i].keys()].filter((v) => NODES[v].region === region.index).length;
        const xs = cs.nodes.map((v) => NODES[v].x);
        return { key: String(cs.id), nextId, kind: cs.kind, segId: cs.id, len: Math.max(2, len), vi: { name: cs.name.vi.name, hint: cs.name.vi.hint || '' }, en: { name: cs.name.en.name, hint: cs.name.en.hint || '' },
          trackX: xs.reduce((a, b) => a + b, 0) / xs.length };
      });
      const entry = { id: N.id, region: region.index, gate: N.id, join: region.joinId, options, lanes: options };
      FORKS.push(entry); region.forks.push(entry);
    }
  }
  return { seed: sd, keys, difficulty, NODES, REGIONS, FORKS, EDGES, BRIDGES, LOOPS, LAST, TOTAL: NODES.length,
    FORK_BY_NODE: new Map(FORKS.map((f) => [f.id, f])) };
}

// ---- current board (live bindings) -------------------------------------------------------------------------------
export let NODES, REGIONS, FORKS, EDGES, BRIDGES, LOOPS, LAST, TOTAL, FORK_BY_NODE, BOARD_SEED, BOARD_KEYS_NOW, DIFFICULTY;
/** Make b the current board. */
export function setBoard(b) {
  NODES = b.NODES; REGIONS = b.REGIONS; FORKS = b.FORKS; EDGES = b.EDGES; BRIDGES = b.BRIDGES; LOOPS = b.LOOPS; LAST = b.LAST; TOTAL = b.TOTAL;
  FORK_BY_NODE = b.FORK_BY_NODE; BOARD_SEED = b.seed; BOARD_KEYS_NOW = b.keys; DIFFICULTY = b.difficulty;
  return b;
}
export const currentBoard = () => ({ NODES, REGIONS, FORKS, EDGES, BRIDGES, LOOPS, LAST, TOTAL, FORK_BY_NODE, seed: BOARD_SEED, keys: BOARD_KEYS_NOW, difficulty: DIFFICULTY });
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
/** Spaces left to LAST along the shortest path (BFS distance in steps); LAST = 0. Loop arcs count on from `loopTo`. */
export const distToEnd = (id) => NODES[ok(id)].dist;
export const isJoint = (id) => id === REGIONS[NODES[ok(id)].region].joinId;
export const segOf = (id) => NODES[id].seg;
/** Number of leaves of a region (spaces with a road into the join). */
export const regionLeaves = (ri) => REGIONS[ri].leaves.length;
/** True for a `loop` space (the end of a road that folds back). */
export const isLoopNode = (id) => NODES[id]?.type === 'loop';
/** The fork a `loop` space sends the pawn back to, or null. */
export const loopTarget = (id) => NODES[id]?.loopTo ?? null;
export const bridgesOf = (ri) => BRIDGES.filter((b) => b.region === ri);
export const loopsOf = (ri) => LOOPS.filter((l) => l.region === ri);
/** Spaces within `steps` forward steps of `id` over every branch (id included). Used by the 3-step fog. */
export function nodesWithin(id, steps = 3) {
  const seen = new Map([[id, 0]]), q = [id];
  for (let h = 0; h < q.length; h++) { const d = seen.get(q[h]); if (d >= steps) continue; for (const v of NODES[q[h]].next) if (!seen.has(v)) { seen.set(v, d + 1); q.push(v); } }
  return [...seen.keys()];
}
/** Spaces within `depth` forward steps of a fork (for framing the camera on a choice). */
export const forkWindow = (forkId, depth = 6) => nodesWithin(forkId, depth);

/** Road curve of edge a->b as [[x,z], ...] (from `EDGES`; straight run when the edge is not in the list). */
export function edgePoints(a, b) {
  const e = EDGES.find((x) => x.from === a && x.to === b);
  return e ? e.points.map((p) => p.slice()) : [[NODES[a].x, NODES[a].z], [NODES[b].x, NODES[b].z]];
}

// ---- build cache: rebuild only when the region list, seed or difficulty changes (saves and online rebuild from st) ----
let builtKey = `${BOARD_KEYS.join(',')}|1|2`;
/** Make the board for (keys, seed, difficulty) current. Returns the current board. */
export function useBoard(keys, seed, difficulty = 2) {
  const d = clampDifficulty(difficulty), k = `${keys.join(',')}|${seed >>> 0}|${d}`;
  if (k !== builtKey) { setBoard(buildBoard(keys, seed, { difficulty: d })); builtKey = k; }
  return currentBoard();
}
