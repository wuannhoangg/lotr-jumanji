// The trail as a branching forest. A board is built per game from a list of region keys (biome keys, see biomes.js),
// a seed and a difficulty: buildBoard(regionKeys, seed, {difficulty}) -> { NODES, REGIONS, FORKS, EDGES, BRIDGES, LOOPS, LAST, TOTAL, ... }.
// setBoard(b) makes b the current board: the exported bindings below (NODES, REGIONS, ...) are live, so every
// importer and every function here reads the current board. A node's id is its index in NODES; START = 0 (first
// space of the first region) and LAST = the single doom space (last tail space of the last region).
//
// Each region is a small DAG ("forest of branches", see docs/INTEGRATION-board3.md):
//   * a straight TRUNK (x = 0) from the region's first space to its join space, then a 2-space tail;
//   * ARCS leave the trunk to one side and merge back at another trunk space (merge in the middle, not only at the end);
//     opposite-side arcs may share a fork (3-way split) or a merge;
//   * SUB-ARCS leave an arc and merge back into it;
//   * DEADLY arcs are short cuts that end on a `gate` space; the gate leads back to the trunk;
//   * LOOP arcs are long, wide arcs that look like ordinary safe roads but end on a `loop` space: stepping on it sends the
//     pawn back to `loopTo` (a fork it already passed). The loop edge is not part of the forward graph.
//   * BRIDGES: two arcs of the same side may interleave, so their roads cross without sharing a space.
// Forward edges always go forward in z (z decreases). Everything is deterministic in (keys, seed, difficulty).
import { CHAPTER_BY_KEY, BRANCH_NAMES } from './story.js';

export const START = 0;
export const BOARD_KEYS = ['hills', 'oldwood', 'windpeak', 'mine', 'goldriver', 'fen', 'glass', 'ice', 'coast', 'jungle', 'sky', 'volcano'];
const STEP_Z = 3.6;          // distance between two spaces on the straight trunk
const X_LIMIT = 90;          // |x| of every space stays inside the 196-wide ground sheet
const MIN_NEAR = 5.4;        // two spaces that are not joined by a road stay at least this far apart
const MIN_SEP = 8.2;         // two spaces 4+ road-steps apart stay at least this far apart (branches are clearly separate)
const MIN_ROAD = 3.0;        // two roads that do not touch stay at least this far apart (unless they cross: a bridge)
const BRIDGE_CLEAR = 2.4;    // a bridge crossing is at least this far from every space on both roads
const GAP = 11;              // x gap between nested arcs

// ---- difficulty tables (docs/INTEGRATION-board3.md section 1) --------------------------------------------------------
// trunk: spaces on the trunk before the join. arcs: rejoin arcs per region. sub: sub-arcs. p3: chance an arc forks into a 3-way.
// pDeadly/deadly2: deadly arcs per region (first region has none). minDeadly: whole-board floor. loop*: loop arcs. bridge*: crossing pairs.
// trap/peril: extra share of trap / peril spaces. nMax: longest arc in spaces. ratioMin: an arc is at least this x its trunk stretch.
export const DIFFICULTY_TABLE = {
  1: { name: 'easy', trunk: [12, 14], arcs: [2, 3], sub: [0, 1], p3: 0.10, pDeadly: 0.45, deadly2: 0, minDeadly: 2,
    loopTotalP: 0.5, loopP: 0, loop2: 0, bridgeP: 0, bridge2: 0, trap: 0.0, peril: 0.0, nMax: 17, ratioMin: 1.4, finMax: 24, kindW: { safe: 0.5, boon: 0.25, peril: 0.25 } },
  2: { name: 'normal', trunk: [13, 15], arcs: [3, 4], sub: [1, 2], p3: 0.22, pDeadly: 0.75, deadly2: 0, minDeadly: 3,
    loopTotalP: 0, loopP: 0.45, loop2: 0, bridgeP: 0.45, bridge2: 0, trap: 0.05, peril: 0.05, nMax: 24, ratioMin: 1.6, finMax: 30, kindW: { safe: 0.35, boon: 0.15, peril: 0.5 } },
  3: { name: 'hard', trunk: [14, 17], arcs: [4, 6], sub: [2, 3], p3: 0.38, pDeadly: 1, deadly2: 0.4, minDeadly: 5,
    loopTotalP: 0, loopP: 1, loop2: 0.35, bridgeP: 0.9, bridge2: 0.4, trap: 0.14, peril: 0.10, nMax: 30, ratioMin: 1.8, finMax: 36, kindW: { safe: 0.25, boon: 0.10, peril: 0.65 } },
};
export const clampDifficulty = (d) => { d = Math.round(Number(d)); return d >= 1 && d <= 3 ? d : 2; };

const DEFAULT_TYPES = {
  path: ['path', 'path', 'trial'],
  safe: ['path', 'trial', 'path', 'trial'],
  boon: ['haven', 'boon', 'path'],
  peril: ['trap', 'nazgul', 'trial', 'peril'],
};
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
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

// ---- region layout: arcs (specs), then nodes and roads ----------------------------------------------------------------
const sameSideOK = (A, B) => {
  if (A.b < B.a || B.b < A.a) return true;                       // disjoint along the trunk
  if (A.a < B.a && B.b < A.b) return B.alpha <= A.alpha - GAP;   // B lies inside A
  if (B.a < A.a && A.b < B.b) return A.alpha <= B.alpha - GAP;   // A lies inside B
  return false;                                                  // interleaved: only a deliberate bridge pair
};

/** Plan the level-1 arcs of a region on a trunk of m+1 spaces (indices 0..m, m = join). Returns {arcs} (curves inside). */
function planArcs(R, P, m, plan, first, degrade) {
  const arcs = [];
  const forks = new Map(), merges = new Map();
  const nArcs = first ? 2 : ri_(R, P.arcs[0], P.arcs[1]);
  const canPlace = (arc, skip) => {
    const { a, b, side, kind } = arc;
    if (a < 2 || b > m) return false;
    if (b - a < (kind === 'loop' ? 5 : 4)) return false;
    for (const [x, list] of forks) {
      if (x === a) { if (list.length >= 2 || list.some((o) => o.side === side)) return false; }
      else if (Math.abs(x - a) < 2) return false;
      if (kind !== 'loop' && Math.abs(x - b) < 2) return false;
    }
    for (const [x, list] of merges) {
      if (kind !== 'loop') { if (x === b) { if (list.length >= 2 || list.some((o) => o.side === side)) return false; } else if (Math.abs(x - b) < 2) return false; }
      if (Math.abs(x - a) < 2) return false;
    }
    for (const o of arcs) if (o.side === side && !(skip && skip(o)) && !sameSideOK(o, arc)) return false;
    return true;
  };
  const commit = (arc) => {
    arcs.push(arc);
    if (!forks.has(arc.a)) forks.set(arc.a, []); forks.get(arc.a).push(arc);
    if (arc.kind !== 'loop') { if (!merges.has(arc.b)) merges.set(arc.b, []); merges.get(arc.b).push(arc); }
  };
  const addCurve = (arc, nFixed) => {
    const z1 = -arc.a * STEP_Z, z2 = -arc.b * STEP_Z;
    arc.cv = makeCurve(() => 0, z1, z2, arc.side * arc.alpha, arc.q, arc.kind === 'loop' ? 0.9 : 1);
    const span = arc.b - arc.a;
    if (nFixed) arc.n = nFixed;
    else arc.n = nFromLen(arc.cv.L, 3.8 + R() * 0.6);
    if (arc.kind === 'loop') { arc.n = Math.max(arc.n, 12); return arc.n <= P.finMax; }
    if (arc.kind === 'deadly') { const sp = arc.cv.L / (arc.n + 1); return sp >= 3.8 && sp <= 8.6; }
    return arc.n + 1 >= Math.ceil(span * P.ratioMin) && arc.n <= P.nMax && arc.n >= span;
  };
  const mk = (kind, side, a, b, alpha) => ({ kind, side, a, b, alpha, q: rf_(R, 0.68, 0.95), layer: 1 });
  // 1. a deliberate bridge pair: same side, interleaved (a1 < a2 < b1 < b2): their roads cross once
  for (let k = 0; k < (degrade ? 0 : plan.bridge); k++) {
    for (let t = 0; t < 60; t++) {
      if (m < 12) break;
      const side = R() < 0.5 ? -1 : 1, a1 = ri_(R, 2, m - 9), b1 = a1 + ri_(R, 6, 9);
      if (b1 > m - 2) continue;
      const a2 = a1 + ri_(R, 2, Math.max(2, b1 - a1 - 3)), b2 = b1 + ri_(R, 2, 4);
      if (b2 > m || !(a1 < a2 && a2 < b1 - 1 && b1 < b2)) continue;
      const A = mk('rejoin', side, a1, b1, rf_(R, 14, 24)), B = mk('rejoin', side, a2, b2, rf_(R, 22, 36));
      if (!addCurve(A) || !addCurve(B)) continue;
      A.bridge = B.bridge = k + 1;
      if (!canPlace(A)) continue;
      commit(A);
      if (!canPlace(B, (o) => o === A)) { arcs.pop(); forks.get(A.a).pop(); if (!forks.get(A.a).length) forks.delete(A.a); merges.get(A.b).pop(); if (!merges.get(A.b).length) merges.delete(A.b); continue; }
      commit(B); break;
    }
  }
  // 2. ordinary rejoin arcs (some share a fork with an arc on the other side: a 3-way split)
  let guard = 0;
  while (arcs.filter((x) => x.kind === 'rejoin').length < nArcs && guard++ < 200) {
    const side = R() < 0.5 ? -1 : 1;
    let a = ri_(R, 2, Math.max(2, m - 6)), sd = side;
    if (R() < P.p3 && arcs.length) { const o = pickOf(R, arcs.filter((x) => x.kind !== 'loop')); if (o) { a = o.a; sd = -o.side; } }
    const b = Math.min(m, a + ri_(R, 5, 13));
    const arc = mk('rejoin', sd, a, b, rf_(R, 13, 40));
    if (addCurve(arc) && canPlace(arc)) commit(arc);
  }
  // 3. deadly short cuts: n spaces (the last is the gate), stretched roads, a small bulge
  for (let k = 0; k < plan.deadly; k++) {
    for (let t = 0; t < 80; t++) {
      const n = R() < 0.5 ? 3 : 4, a = ri_(R, 2, Math.max(2, m - n - 3)), b = a + n + 3 + (R() < 0.3 ? 1 : 0);
      const arc = mk('deadly', R() < 0.5 ? -1 : 1, a, b, rf_(R, 11, 14));
      if (b <= m && addCurve(arc, n) && canPlace(arc)) { commit(arc); break; }
    }
  }
  // 4. loop arcs: long, wide, outside everything on their side; they end near the end of the region without a merge
  for (let k = 0; k < plan.loop; k++) {
    for (let t = 0; t < 80; t++) {
      const a = ri_(R, 3, Math.max(3, m - 7)), b = m - ri_(R, 0, 2), side = R() < 0.5 ? -1 : 1;
      let need = 0; for (const o of arcs) if (o.side === side && !(o.b < a || b < o.a)) need = Math.max(need, o.alpha + GAP);
      const arc = mk('loop', side, a, b, Math.min(58, Math.max(rf_(R, 26, 40), need + rf_(R, 1, 8))));
      if (b - a >= 5 && addCurve(arc) && canPlace(arc)) { commit(arc); break; }
    }
  }
  return arcs;
}

/** Build the local graph of one region from its arc plan. Returns { nodes, edges, trunk, arcs } (local ids; no ids committed). */
function realizeRegion(R, P, m, z0, arcs, plan, first, degrade) {
  const nodes = [], edges = [];
  const addN = (x, z, extra) => { nodes.push({ x, z, next: [], prev: [], layer: 0, ...extra }); return nodes.length - 1; };
  const addE = (u, v, pts) => { nodes[u].next.push(v); nodes[v].prev.push(u); const p = pts.map((q) => q.slice()); p[0] = [nodes[u].x, nodes[u].z]; p[p.length - 1] = [nodes[v].x, nodes[v].z]; edges.push({ u, v, pts: p }); };
  const line = (u, v) => { const A = nodes[u], B = nodes[v]; return Array.from({ length: 7 }, (_, i) => [A.x + (B.x - A.x) * i / 6, A.z + (B.z - A.z) * i / 6]); };
  const trunk = [];
  for (let i = 0; i <= m; i++) trunk.push(addN(0, z0 - i * STEP_Z, { layer: 0 }));
  for (let i = 0; i < m; i++) addE(trunk[i], trunk[i + 1], line(trunk[i], trunk[i + 1]));
  const placed = [];   // { spec, ids:[...], cv, baseIds }
  function lay(spec, baseIds, baseCv, fromIdx, toIdx) {
    const { cv } = spec, n = spec.n, loop = spec.kind === 'loop';
    const ids = [], ss = [0];
    for (let k = 1; k <= n; k++) {
      const s = cv.L * k / (loop ? n : n + 1); ss.push(s);
      const [x, z] = posAt(cv, s);
      ids.push(addN(x, z, { layer: spec.layer, arc: spec }));
    }
    if (!loop) ss.push(cv.L);
    const chainIds = [baseIds[fromIdx], ...ids]; if (!loop) chainIds.push(baseIds[toIdx]);
    for (let k = 0; k + 1 < chainIds.length; k++) {
      const s0 = ss[k], s1 = ss[k + 1];
      const pts = Array.from({ length: 7 }, (_, i) => posAt(cv, s0 + (s1 - s0) * i / 6));
      addE(chainIds[k], chainIds[k + 1], pts);
    }
    spec.ids = ids; placed.push(spec);
  }
  for (const spec of arcs) lay(spec, trunk, null, spec.a, spec.b);
  // sub-arcs: leave an arc node, merge back into the same arc, bulging outward
  const nSub = first || degrade >= 2 ? 0 : ri_(R, P.sub[0], P.sub[1]);
  const subs = [];
  for (let k = 0; k < nSub; k++) {
    for (let t = 0; t < 50; t++) {
      const parents = arcs.filter((x) => x.kind === 'rejoin' && x.n >= 10);
      if (!parents.length) break;
      const par = pickOf(R, parents);
      const i = ri_(R, 1, par.n - 7), j = i + ri_(R, 5, 8);
      if (j > par.n - 2) continue;
      if (subs.some((s) => s.par === par && !(j + 1 < s.i || s.j + 1 < i))) continue;
      // nothing bigger outside this stretch of the parent
      const zA = nodes[par.ids[i]].z, zB = nodes[par.ids[j]].z;
      if (arcs.some((o) => o !== par && o.side === par.side && o.alpha > par.alpha && !(-o.b * STEP_Z > zA || -o.a * STEP_Z < zB))) continue;
      if (subs.some((s) => s.par !== par && s.par.side === par.side && s.par.alpha > par.alpha && !(nodes[s.par.ids[s.j]].z > zA || nodes[s.par.ids[s.i]].z < zB))) continue;
      const beta = rf_(R, 10, 15), z1 = nodes[par.ids[i]].z, z2 = nodes[par.ids[j]].z;
      const cv = makeCurve(par.cv.X, z1, z2, par.side * beta, rf_(R, 0.7, 0.95));
      const n = nFromLen(cv.L, 3.8 + R() * 0.6);
      if (n < j - i + 1 || n > 17) continue;
      const spec = { kind: 'sub', side: par.side, layer: 2, par, i, j, cv, n, alpha: par.alpha + beta };
      lay(spec, par.ids, null, i, j); subs.push(spec); break;
    }
  }
  const tail0 = addN(0, z0 - (m + 1) * STEP_Z, { layer: 0 }), tail1 = addN(0, z0 - (m + 2) * STEP_Z, { layer: 0 });
  addE(trunk[m], tail0, line(trunk[m], tail0)); addE(tail0, tail1, line(tail0, tail1));
  return { nodes, edges, trunk, tail: [tail0, tail1], arcs: [...arcs, ...subs] };
}

/** Quality gate for a region layout. Returns { ok, crossings:[{ei,ej,x,z}], reason }. */
function validateRegion(g, P, plan, degrade) {
  const { nodes, edges } = g;
  const N = nodes.length;
  for (const n of nodes) if (Math.abs(n.x) > X_LIMIT) return { ok: false, reason: 'x range' };
  for (const e of edges) for (let i = 1; i < e.pts.length; i++) if (!(e.pts[i][1] < e.pts[i - 1][1] - 1e-6)) return { ok: false, reason: 'edge z order' };
  // hop distances (undirected)
  const adj = nodes.map((n) => [...n.next, ...n.prev]);
  for (let s = 0; s < N; s++) {
    const d = new Array(N).fill(-1); d[s] = 0; const q = [s];
    for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (d[v] < 0) { d[v] = d[q[h]] + 1; q.push(v); }
    for (let t = s + 1; t < N; t++) {
      const dist = Math.hypot(nodes[s].x - nodes[t].x, nodes[s].z - nodes[t].z);
      if (d[t] >= 2 && dist < MIN_NEAR) return { ok: false, reason: `near ${s}-${t} ${dist.toFixed(1)}` };
      if (d[t] >= 4 && dist < MIN_SEP) return { ok: false, reason: `sep ${s}-${t} ${dist.toFixed(1)}` };
    }
  }
  // roads: crossings are bridges (clean, capped), non-crossing roads keep their distance
  const crossings = [];
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const A = edges[i], B = edges[j];
    if (A.u === B.u || A.u === B.v || A.v === B.u || A.v === B.v) continue;
    const x = polyCross(A.pts, B.pts);
    if (x) {
      for (const id of [A.u, A.v, B.u, B.v]) if (Math.hypot(nodes[id].x - x[0], nodes[id].z - x[1]) < BRIDGE_CLEAR) return { ok: false, reason: 'bridge near a space' };
      crossings.push({ ei: i, ej: j, x: x[0], z: x[1] });
    } else if (polyDist(A.pts, B.pts) < MIN_ROAD) return { ok: false, reason: `roads close ${i}-${j}` };
  }
  const cap = degrade ? 0 : plan.bridge * 1 + (P.name === 'hard' ? 1 : 0) + (P.name === 'normal' ? 0 : 0);
  if (crossings.length > Math.max(cap, plan.bridge) * 1) return { ok: false, reason: `crossings ${crossings.length}` };
  if (plan.bridge && !degrade && crossings.length < 1) return { ok: false, reason: 'no crossing' };
  return { ok: true, crossings };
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
    for (let attempt = 0; attempt < 140 && !g; attempt++) {
      const degrade = attempt < 50 ? 0 : attempt < 90 ? 1 : 2;
      const R = rng(mixSeed(sd, 4100 + ri * 977 + attempt * 7919));
      const m = first ? ri_(R, Math.max(10, P.trunk[0] - 2), P.trunk[1] - 2) : ri_(R, P.trunk[0], P.trunk[1]);
      let plan = plans[ri];
      if (degrade) plan = { deadly: Math.min(plan.deadly, 1), loop: degrade >= 2 ? 0 : Math.min(plan.loop, 1), bridge: 0 };
      const arcs = planArcs(R, P, m, plan, first, degrade);
      if (arcs.length < (first ? 2 : 2)) continue;
      if (plan.deadly && !arcs.some((a) => a.kind === 'deadly') && degrade < 2) continue;
      if (plan.loop && !arcs.some((a) => a.kind === 'loop') && degrade < 2) continue;
      const cand = realizeRegion(R, P, m, z0, arcs, plan, first, degrade);
      const v = validateRegion(cand, P, plan, degrade);
      if (v.ok) { g = cand; check = v; g.R = R; g.m = m; g.plan = plan; }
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
    const internal = (u, v) => L[u].next.length === 1 && L[v].prev.length === 1;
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
      const nm = pickOf(R, BRANCH_NAMES[kind] || BRANCH_NAMES.safe), k = [...usedNames].filter((u) => u.startsWith(nm.vi.name)).length + 1;
      const out = { vi: { name: `${nm.vi.name} ${'I'.repeat(Math.min(k, 3))}`, hint: nm.vi.hint }, en: { name: `${nm.en.name} ${'I'.repeat(Math.min(k, 3))}`, hint: nm.en.hint } };
      usedNames.add(out.vi.name); return out;
    };
    const W = P.kindW;
    const weighted = () => { let x = R(); for (const k of ['safe', 'boon', 'peril']) { x -= W[k]; if (x < 0) return k; } return 'peril'; };
    const rootSeg = segOf[g.trunk[0]];
    segList.forEach((s, si) => {
      const nodes = s.ids, spec = nodes.map((v) => L[v].arc).find(Boolean) || null;
      s.layer = L[nodes[0]].layer; s.arc = spec;
      if (si === rootSeg) { s.kind = 'path'; s.name = { vi: { name: C.tree.vi?.name || C.vi.name, hint: C.tree.vi?.hint || '' }, en: { name: C.tree.en?.name || C.en.name, hint: C.tree.en?.hint || '' } }; return; }
      if (spec?.kind === 'deadly') s.kind = 'deadly';
      else if (spec?.kind === 'loop') s.kind = R() < 0.7 ? 'safe' : 'boon';                  // looks like a good road on purpose
      else if (spec && spec.kind === 'rejoin' && spec.n >= 12) s.kind = R() < 0.72 ? (R() < 0.7 ? 'safe' : 'boon') : 'peril';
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
    if (prevTailId >= 0) { NODES[prevTailId].next.push(region.startId); NODES[region.startId].prev.push(prevTailId); }
    prevTailId = region.tail[1]; prevTailZ = NODES[region.tail[1]].z;
    region.zTop = z0; region.zJoin = NODES[region.joinId].z; region.zEnd = prevTailZ;
    region._arcs = g.arcs.map((a) => ({ kind: a.kind, side: a.side, a: a.a, b: a.b, n: a.n, alpha: +a.alpha.toFixed(1), layer: a.layer, bridge: a.bridge || 0 }));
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
