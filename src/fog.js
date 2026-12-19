// Fog of war for the 3D board (world3). The player sees only about `steps` (default 3) spaces ahead of every pawn, on
// every branch (forward walk over the board graph). A space seen once is remembered (`seen`). Everything else is hidden:
//   * the ground is covered by a paper-mist sheet (one low-res alpha mask over the printed ground; holes are cut round
//     every seen space and along the road between seen spaces, and they open gradually as the pawn walks),
//   * spaces, dressing (trees, houses...) and pawns out of view are not drawn at all (built lazily on first sight),
//   * a standing paper cloud floats over each hidden space next to a seen one; it lifts and fades when the space opens.
// The state is a pure function of pawn positions + the seen set, so every machine of an online game derives the same fog
// from the same world calls (setPlayers / movePawn). URL ?fog=N changes the distance.
import * as THREE from 'three';
import { paperMaterial, cloneMaterial, hinge } from 'papercraft/lib/paperkit-3d.js';
import { rng, shade as shade2 } from 'papercraft/lib/paperkit-2d.js';
import * as PC from './pieces.js';
import * as BIO from './biomes.js';
import { NODES, REGIONS, EDGES, LAST, forkAt } from './board.js';
import * as BD from './board.js';   // BRIDGES / LOOPS are read through the namespace (live bindings, absent on an older board.js)

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
// Hole radii (world units): level 1 = a space at the edge of sight (small), level 2 = a space well inside the view.
const CORE = [0, 3.3, 6.2], OUT = [0, 6.6, 10.4];
const OPEN_SECS = 0.9;            // time a hole takes to open
const DRESS_NEAR = 8;             // a dress piece shows once a level-2 space is within this distance
const DRESS_COUNT = 30;
const MIST_Y = 1.0;

/** Size of the printed ground sheet for the current board: wide enough for every branch (x) and every region (z). */
export function groundBox() {
  let mx = 0;
  for (const n of NODES) mx = Math.max(mx, Math.abs(n.x));
  for (const e of EDGES) for (const p of e.points) mx = Math.max(mx, Math.abs(p[0]));
  const W = Math.max(196, 2 * Math.ceil(mx + 34));
  return { W, Z0: 14, Z1: REGIONS[REGIONS.length - 1].zEnd - 10 };
}
const biomeFor = (ri) => { const R = REGIONS[ri]; return (BIO.BIOMES || []).find((b) => b.key === (R && R.biome)) || null; };

export class Fog {
  constructor(world, steps = 3) {
    this.w = world; this.steps = steps;
    this.mesh = null; this.mat = null; this.tex = null;
    this.clouds = new Map(); this.tpl = [];
    this._clear();
  }
  _clear() {
    this.seen = new Set(); this.lvl = new Map(); this.byRegion = new Map(); this.vis = new Map();
    this.holes = []; this.pops = []; this.lifts = new Map(); this.plans = []; this.dirty = false; this.biomeR = -1; this.edgeMap = null; this.viewBack = new Set();
    for (const [id] of [...this.clouds]) this._dropCloud(id);
    this.opacity = 1;
  }
  /** New board / new game: forget everything and rebuild the mist sheet for the current board. */
  reset() {
    const w = this.w;
    for (const ri of [...w.built]) w.disposeRegion(ri);
    this._clear(); this.rebuild();
  }
  /** (Re)build the mist sheet over the ground. */
  rebuild() {
    const w = this.w, box = this.box = groundBox();
    if (this.mesh) { w.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.tex?.dispose(); this.mat?.dispose(); }
    const H = box.Z0 - box.Z1;
    let ppu = w.lowfx ? 1.5 : 2; ppu = Math.min(ppu, 4000 / H);
    const cw = Math.ceil(box.W * ppu), ch = Math.ceil(H * ppu); this.ppu = ppu;
    const mk = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
    this.base = mk(); this.disp = mk();
    const g = this.base.getContext('2d'), R = rng(3);
    g.fillStyle = '#ebe7de'; g.fillRect(0, 0, cw, ch);
    const n = Math.round(cw * ch / 520);
    for (let i = 0; i < n; i++) {
      const v = 214 + R() * 34;
      g.fillStyle = `rgba(${v | 0},${(v - 2 + R() * 4) | 0},${(v + 2 + R() * 6) | 0},${0.25 + R() * 0.3})`;
      g.beginPath(); g.arc(R() * cw, R() * ch, (2 + R() * 7) * ppu, 0, 7); g.fill();
    }
    // paper-cloud scallops: faint darker rims so the sheet reads as layered cut paper, not as flat fog
    for (let i = 0; i < n / 14; i++) {
      g.strokeStyle = `rgba(150,150,160,${0.08 + R() * 0.1})`; g.lineWidth = 0.7 * ppu;
      g.beginPath(); g.arc(R() * cw, R() * ch, (3 + R() * 6) * ppu, R() * 3, 3 + R() * 3); g.stroke();
    }
    this.disp.getContext('2d').drawImage(this.base, 0, 0);
    const map = this.tex = new THREE.CanvasTexture(this.disp); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const nrm = w.paper.normalMap.clone(); nrm.repeat.set(box.W / 6, H / 6); nrm.needsUpdate = true;
    const mat = this.mat = paperMaterial({ map, normalMap: nrm, normalScale: 0.5 });
    mat.transparent = true; mat.depthWrite = false;
    const geo = new THREE.PlaneGeometry(box.W, H); geo.rotateX(-Math.PI / 2); geo.translate(0, MIST_Y, (box.Z0 + box.Z1) / 2);
    const m = this.mesh = new THREE.Mesh(geo, mat); m.renderOrder = 2; m.frustumCulled = false;
    w.scene.add(m); w.fogMat = mat;
    for (const hl of this.holes) hl.t = Math.min(hl.t, 0);
    // replay the seen set onto the fresh mask (a rebuilt board starts empty; a resize of the board keeps nothing)
    for (const [id, lv] of this.lvl) this._paint(g, { id, level: lv }, 1);
    this.dirty = true; this.opacity = 1; mat.opacity = 1; m.visible = true;
  }

  // ---- vision ------------------------------------------------------------------------------------------------------
  /** Forward walk from `tile`, up to `steps` spaces, on every branch. out: Map(id -> fewest steps). */
  _bfs(tile, steps, out) {
    const d = new Map([[tile, 0]]), q = [tile];
    for (let h = 0; h < q.length; h++) {
      const v = q[h], dv = d.get(v); if (dv >= steps) continue;
      for (const u of NODES[v].next) if (!d.has(u)) { d.set(u, dv + 1); q.push(u); }
    }
    for (const [id, k] of d) if (!out.has(id) || out.get(id) > k) out.set(id, k);
  }
  /** Recompute what is in view from the pawns and open whatever is new. instant: no animation (game start, resume). */
  update(instant = false) {
    const w = this.w; if (!NODES || !NODES.length) return;
    const vis = new Map();
    for (const pw of w.pawns) if (pw && pw.tile != null && NODES[pw.tile] && !pw.fallen) this._bfs(pw.tile, this.steps, vis);
    for (const pw of w.pawns) if (pw && pw.tile != null && NODES[pw.tile] && pw.fallen && !vis.has(pw.tile)) vis.set(pw.tile, this.steps);
    this.vis = vis;
    const keep = new Set(); let lead = -1;
    for (const pw of w.pawns) if (pw && pw.tile != null && NODES[pw.tile]) { const r = NODES[pw.tile].region; keep.add(r); lead = Math.max(lead, r); }
    if (lead > 0) keep.add(lead - 1);
    for (const id of vis.keys()) keep.add(NODES[id].region);
    const fresh = [...vis].filter(([id]) => !this.seen.has(id)).sort((a, b) => a[1] - b[1]);
    const delay = new Map();
    fresh.forEach(([id], i) => { this._markSeen(id); delay.set(id, i * 0.09); });
    for (const [id, d] of vis) {
      const want = d < this.steps || d === 0 ? 2 : 1;
      if (want > (this.lvl.get(id) || 0)) { this.lvl.set(id, want); this._addHole(id, want, instant ? 0 : (delay.get(id) ?? 0), instant); }
    }
    if (w.autoDispose !== false) for (const ri of [...w.built]) if (!keep.has(ri)) w.disposeRegion(ri);
    for (const ri of keep) {
      if (!REGIONS[ri]) continue;
      if (!w.built.has(ri)) this._plan(ri);
      for (const id of this.byRegion.get(ri) || []) if (!w.tiles[id]) this._showTile(id, delay.get(id) ?? 0, instant || !delay.has(id));
    }
    this._dress(keep, instant);
    this._updateClouds(instant);
    this.syncPawns();
    if (lead >= 0 && lead !== this.biomeR) { this.biomeR = lead; w._applyBiome(lead); }
  }
  _markSeen(id) {
    this.seen.add(id);
    const r = NODES[id].region; let s = this.byRegion.get(r); if (!s) this.byRegion.set(r, s = new Set()); s.add(id);
  }
  _showTile(id, delay, instant) {
    const w = this.w;
    if (!w.tiles[id]) { try { w._tileCard(id); } catch (e) { console.error('tile', id, e); return; } }   // one space that fails to draw must not stop the rest
    const t = w.tiles[id]; if (!t || t.userData.shown) return;
    t.userData.shown = true; t.visible = true; t.userData.anim = instant ? 1 : -delay;
    if (instant) { t.position.y = 0.08; t.children[0].rotation.x = -Math.PI / 2; }
    else { t.position.y = 0.08; t.children[0].rotation.x = -Math.PI / 2 - Math.PI; }
  }
  /** Pawns the active player can see: its own, and those within sight ahead or 3 spaces behind. Others are hidden. */
  syncPawns() {
    const w = this.w, act = w.pawns[w.active];
    if (!act || act.tile == null || !NODES[act.tile]) { for (const pw of w.pawns) pw.group.visible = true; return; }
    const view = new Map(); this._bfs(act.tile, this.steps, view);
    const back = new Set([act.tile]); let fr = [act.tile];
    for (let s = 0; s < 3; s++) { const nx = []; for (const v of fr) for (const u of NODES[v].prev) { back.add(u); nx.push(u); } fr = nx; }
    for (const pw of w.pawns) pw.group.visible = pw === act || view.has(pw.tile) || back.has(pw.tile);
  }

  // ---- the mist mask -----------------------------------------------------------------------------------------------
  _edges() {
    if (this.edgeMap) return this.edgeMap;
    const m = this.edgeMap = new Map();
    for (const e of EDGES) {
      for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) { let l = m.get(a); if (!l) m.set(a, l = []); l.push({ other: b, pts: e.points }); }
    }
    return m;
  }
  _addHole(id, level, delay, instant) {
    const h = { id, level, t: -delay };
    if (instant) { this._paint(this.base.getContext('2d'), h, 1); this.dirty = true; } else this.holes.push(h);
  }
  /** Cut one hole (a round clearing round the space + a strip along the road to each seen neighbour) at progress k. */
  _paint(ctx, h, k) {
    const { W, Z0 } = this.box, ppu = this.ppu, N = NODES[h.id]; if (!N) return;
    const e = k >= 1 ? 1 : ease(Math.max(0, k)), sc = 0.2 + 0.8 * e;
    const px = (x) => (x + W / 2) * ppu, py = (z) => (Z0 - z) * ppu;
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = ctx.lineJoin = 'round';
    const cx = px(N.x), cy = py(N.z), core = CORE[h.level] * sc, out = OUT[h.level] * sc;
    const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, out * ppu);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(Math.min(0.95, core / out), 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(cx - out * ppu, cy - out * ppu, out * 2 * ppu, out * 2 * ppu);
    for (const { other, pts } of this._edges().get(h.id) || []) {
      if (!this.seen.has(other)) continue;
      const lv = Math.min(h.level, this.lvl.get(other) || 1), c2 = CORE[lv] * sc, o2 = OUT[lv] * sc;
      ctx.beginPath(); pts.forEach(([x, z], i) => (i ? ctx.lineTo(px(x), py(z)) : ctx.moveTo(px(x), py(z))));
      for (const [wd, al] of [[o2 * 2, 0.25], [(c2 + o2), 0.5], [c2 * 2, 1]]) { ctx.lineWidth = wd * ppu; ctx.strokeStyle = `rgba(0,0,0,${al})`; ctx.stroke(); }
    }
    ctx.restore();
  }

  // ---- dressing (trees, houses...): planned per region, built when a space near it is in view -----------------------
  _plan(ri) {
    const w = this.w; w.built.add(ri);
    let plan = this.plans[ri];
    if (!plan) plan = this.plans[ri] = this._makePlan(ri);
    for (const e of plan) e.h = null;
  }
  _makePlan(ri) {
    const reg = REGIONS[ri], biome = biomeFor(ri), R = rng(900 + ri * 17), plan = [], placed = [];
    const half = this.box.W / 2 - 8;
    const road = [];
    for (const e of EDGES) { if (NODES[e.from].region !== ri && NODES[e.to].region !== ri) continue; for (const p of e.points) road.push(p); }
    if (biome && BIO.pickDress && BIO.buildDressPiece) {
      let n = 0, tries = 0;
      while (n < DRESS_COUNT && tries < DRESS_COUNT * 20) {
        tries++;
        const d = BIO.pickDress(biome, R);
        const nodeId = reg.nodes[Math.floor(R() * reg.nodes.length)], N = NODES[nodeId];
        const z = N.z + (R() - 0.5) * 3.5, side = R() < 0.5 ? -1 : 1;
        const off = Math.min(8, Math.max(5, d.offset[0] + R() * (d.offset[1] - d.offset[0]) * 0.4));
        let x = N.x + side * off; if (Math.abs(x) > half) x = N.x - side * off; if (Math.abs(x) > half) continue;
        let bad = false;
        for (const id of reg.nodes) { const M = NODES[id]; if (Math.abs(M.z - z) < 6 && Math.hypot(M.x - x, M.z - z) < 4.8) { bad = true; break; } }
        if (bad) continue;
        for (const p of road) { if (Math.abs(p[1] - z) < 6 && Math.hypot(p[0] - x, p[1] - z) < 3.5) { bad = true; break; } }
        if (bad) continue;
        for (const q of placed) { if (Math.abs(q[1] - z) < 6 && Math.hypot(q[0] - x, q[1] - z) < 4.0) { bad = true; break; } }
        if (bad) continue;
        const sc = d.scaleRange[0] + R() * (d.scaleRange[1] - d.scaleRange[0]), yaw = (R() - 0.5) * 0.7, seed = Math.floor(R() * 1e6);
        const near = reg.nodes.filter((id) => Math.hypot(NODES[id].x - x, NODES[id].z - z) < DRESS_NEAR);
        plan.push({ piece: d.piece, x, z, yaw, sc, seed, nodeId, near, region: ri, h: null });
        placed.push([x, z]); n++;
      }
    }
    for (const br of (BD.BRIDGES || []).filter((b) => b.region === ri)) {   // flyovers: shown with the dressing, once a space beside them is in view
      const near = reg.nodes.filter((id) => Math.hypot(NODES[id].x - br.x, NODES[id].z - br.z) < 14);
      { const D = this._bridgeDims(br); if (!this.lifts) this.lifts = new Map(); this.lifts.set(D.ov[0] + '>' + D.ov[1], D); }
      plan.push({ bridge: br, x: br.x, z: br.z, region: ri, nodeId: near[0] ?? reg.startId, near, h: null });
    }
    if (ri === REGIONS.length - 1 && PC.doomMount) plan.push({ doom: true, region: ri, nodeId: LAST, near: [LAST], h: null });
    return plan;
  }
  _buildDress(e, instant) {
    const w = this.w; let h = null;
    if (e.bridge) { this._buildBridge(e, instant); return; }
    if (e.doom) {
      const [pts, paint] = PC.doomMount(); const m = w.card(pts, paint, { back: 'kraft', seed: 777 }); m.scale.setScalar(1.7);
      const p = NODES[LAST]; h = hinge(m, { at: new THREE.Vector3(p.x + 1, 0, p.z - 8), open: 0, size: 1 }); h.update(0);
    } else h = BIO.buildDressPiece(w, e.piece, rng(e.seed), { at: new THREE.Vector3(e.x, 0, e.z), yaw: e.yaw, scale: e.sc });
    if (!h) { e.dead = true; return; }
    h.group.visible = true; w.scene.add(h.group); w.hinges.push(h); e.h = h;
    w.dressing.push({ h, group: h.group, region: e.region, tile: e.nodeId, entry: e, big: !!e.doom });
    if (instant) h.reset(1); else { h.set(1, 0.15 + Math.random() * 0.45); h.onStart = () => w.sound.flap({ size: 0.6, up: true, distance: 4 }); }
  }
  /** Shape of the flyover of a BRIDGES entry: the road that goes over rises in a hump (height hgt, half-length Hs along the road)
   *  centred on the crossing, high enough for a pawn to pass under; the pawn that walks over it is lifted by the same profile. */
  _bridgeDims(br) {
    const ov = br.over === 'b' ? br.b : br.a, A = NODES[ov[0]], B = NODES[ov[1]];
    const L = Math.hypot(B.x - A.x, B.z - A.z) || 1, da = Math.hypot(br.x - A.x, br.z - A.z), db = Math.hypot(br.x - B.x, br.z - B.z);
    return { ov, L, f: Math.min(1, da / L), Hs: Math.max(1.4, Math.min(4.4, Math.min(da, db) - 1.5)), hgt: 3.6 };
  }
  /** Extra height of a pawn hopping from `from` to `to` (e = 0..1 along the hop) when that hop is the road over a bridge. */
  lift(from, to, e) {
    const d = this.lifts && this.lifts.get(from + '>' + to); if (!d) return 0;
    const sPos = (e - d.f) * d.L, q = sPos / d.Hs;
    return Math.abs(q) >= 1 ? 0 : d.hgt * (1 - q * q);
  }
  _buildBridge(e, instant) {
    const w = this.w, br = e.bridge, D = this._bridgeDims(br), over = br.over === 'b' ? [br.bx, br.bz] : [br.ax, br.az];
    const { Hs, hgt } = D, Wd = 3.7;
    const grp = new THREE.Group(); grp.position.set(br.x, 0, br.z); grp.rotation.y = Math.atan2(over[0], over[1]);
    const rect = (wd, ln) => [[-wd / 2, -ln / 2], [wd / 2, -ln / 2], [wd / 2, ln / 2], [-wd / 2, ln / 2]];
    const planks = (base) => (P) => { P.gradient(shade2(base, 0.1), shade2(base, -0.1), 0.2); P.marks('dot', { color: shade2(base, -0.35), alpha: 0.25, size: 0.02, density: 0.4 }); P.draw((g) => { g.strokeStyle = shade2(base, -0.4); g.lineWidth = 0.04; for (let y = 0.3; y < 3; y += 0.5) { g.beginPath(); g.moveTo(0, y); g.lineTo(3.7, y); g.stroke(); } }); };
    const prof = (sp) => hgt * (1 - (sp / Hs) ** 2);
    const N = 8;
    for (let k = 0; k < N; k++) {   // a hump of plank segments, each tilted to the slope of the arch
      const s0 = -Hs + (2 * Hs * k) / N, s1 = -Hs + (2 * Hs * (k + 1)) / N, h0 = prof(s0), h1 = prof(s1), ln = Math.hypot(s1 - s0, h1 - h0) + 0.06;
      const seg = w.card(rect(Wd, ln), planks(k % 2 ? '#e0c690' : '#d4b57c'), { back: 'mirror', seed: 31 + k, effects: 0, thickness: 0.22, folds: [] });
      seg.rotation.x = -Math.PI / 2;
      const piv = new THREE.Group(); piv.add(seg); piv.rotation.x = Math.atan2(h0 - h1, s1 - s0); piv.position.set(0, (h0 + h1) / 2 + 0.1, (s0 + s1) / 2); grp.add(piv);
      const rail = w.card(rect(ln, 0.55), (P) => { P.gradient('#9a7448', '#7d5a34', 0.3); }, { back: 'mirror', seed: 50 + k, effects: 0, thickness: 0.1, folds: [] });
      for (const sx of [-1, 1]) { const rl = rail.clone(); rl.rotation.y = Math.PI / 2; const p2 = new THREE.Group(); p2.add(rl); p2.rotation.x = piv.rotation.x; p2.position.set(sx * (Wd / 2 - 0.05), (h0 + h1) / 2 + 0.45, (s0 + s1) / 2); grp.add(p2); }
    }
    // two stone piers at the crown, either side of the road that passes below (at the crown the gap between them is the full width)
    const pier = w.card(rect(0.5, hgt), (P) => { P.gradient('#cfc7b6', '#b3ab98', 0.2); }, { back: 'mirror', seed: 70, effects: 0, thickness: 0.2, folds: [] });
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const pl = pier.clone(); pl.position.set(sx * (Wd / 2 - 0.3), hgt / 2 - 0.1, sz * Hs * 0.55); pl.position.y = prof(Hs * 0.55) / 2; pl.scale.y = prof(Hs * 0.55) / hgt; grp.add(pl); }
    grp.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    w.scene.add(grp); e.group = grp; e.h = { group: grp, update() {}, set() {}, reset() {} };   // (no hinge: it pops up in step())
    w.dressing.push({ h: e.h, group: grp, region: e.region, tile: e.nodeId, entry: e });
    if (instant) grp.scale.setScalar(1); else { grp.scale.set(1, 0.01, 1); this.pops.push({ g: grp, t: -Math.random() * 0.3 }); }
  }
  _dress(keep, instant) {
    for (const ri of keep) {
      const plan = this.plans[ri]; if (!plan || !this.w.built.has(ri)) continue;
      for (const e of plan) {
        if (e.h || e.dead) continue;
        const show = e.bridge ? e.near.some((id) => this.lvl.get(id) === 2) : e.doom ? e.near.some((id) => this.seen.has(id)) : e.near.some((id) => this.lvl.get(id) === 2);
        if (show) this._buildDress(e, instant);
      }
    }
  }
  /** Called by World.disposeRegion: forget the built hinges of this region's plan. */
  forgetRegion(ri) { for (const e of this.plans[ri] || []) e.h = null; }

  // ---- paper clouds over hidden spaces next to seen ones -----------------------------------------------------------
  _cloudTpl(k) {
    if (this.tpl[k]) return this.tpl[k];
    const w = this.w, [cp, paint] = PC.cloud(rng(40 + k), { w: 8 + (k % 3) * 2.2, h: 3.4 + (k % 2) * 0.8 });
    return (this.tpl[k] = w.card(cp, paint, { back: 'mirror', seed: 40 + k, effects: 0, pxPerUnit: 28 }));
  }
  _makeCloud(id) {
    const tpl = this._cloudTpl(id % 6), mats = (Array.isArray(tpl.material) ? tpl.material : [tpl.material]).map((m) => { const c = cloneMaterial(m); c.transparent = true; return c; });
    const m = new THREE.Mesh(tpl.geometry, mats); m.castShadow = false; m.receiveShadow = false;
    const N = NODES[id], j = ((id * 2654435761) >>> 0) / 4294967296;
    m.position.set(N.x + (j - 0.5) * 2.2, 1.9, N.z + 0.5); m.rotation.x = -0.35; m.scale.setScalar(0.01);
    this.w.scene.add(m);
    const c = { m, mats, y0: 1.9, phase: j * 6.3, state: 'in', t: 0, sc: 0.95 + (((id * 40503) >>> 0) % 100) / 400 };
    this.clouds.set(id, c); return c;
  }
  _dropCloud(id) {
    const c = this.clouds.get(id); if (!c) return;
    this.w.scene.remove(c.m); for (const m of c.mats) m.dispose(); this.clouds.delete(id);
  }
  _updateClouds(instant) {
    const w = this.w, want = new Set();
    const near = w.pawns.filter((p) => p && p.tile != null && NODES[p.tile]).map((p) => NODES[p.tile]);
    // clouds sit over hidden spaces AHEAD of seen ones (forward edges, 2 hops), never right beside a pawn, and only near the pawns
    const close = (id) => { const N = NODES[id]; return near.some((p) => Math.hypot(p.x - N.x, p.z - N.z) < 80) && !near.some((p) => Math.hypot(p.x - N.x, p.z - N.z) < 9); };
    const nb = (id) => NODES[id].next;
    for (const id of this.seen) for (const a of nb(id)) {
      if (this.seen.has(a)) continue;
      want.add(a);
      for (const b of nb(a)) if (!this.seen.has(b)) want.add(b);
    }
    for (const id of want) if (!this.clouds.has(id) && this.clouds.size < 90 && close(id)) { const c = this._makeCloud(id); if (instant) { c.state = 'on'; c.m.scale.setScalar(c.sc); } }
    for (const [id, c] of [...this.clouds]) {
      if (this.seen.has(id)) { if (instant) this._dropCloud(id); else if (c.state !== 'gone') { c.state = 'gone'; c.t = 0; } }
      else if (!want.has(id) || !close(id)) { if (c.state === 'gone' || instant) { if (c.state !== 'gone') this._dropCloud(id); } else { c.state = 'gone'; c.t = 0; } }
    }
  }

  // ---- animation ---------------------------------------------------------------------------------------------------
  step(dt, time) {
    // holes
    let changed = this.dirty; this.dirty = false;
    if (this.holes.length) {
      const bctx = this.base.getContext('2d');
      for (const h of this.holes) h.t += dt;
      const live = [];
      for (const h of this.holes) { if (h.t >= OPEN_SECS) { this._paint(bctx, h, 1); changed = true; } else live.push(h); }
      this.holes = live;
      if (live.some((h) => h.t > 0)) changed = true;
    }
    if (changed) {
      const d = this.disp.getContext('2d'); d.clearRect(0, 0, this.disp.width, this.disp.height); d.drawImage(this.base, 0, 0);
      for (const h of this.holes) if (h.t > 0) this._paint(d, h, h.t / OPEN_SECS);
      this.tex.needsUpdate = true;
    }
    if (this.fadeT != null) {   // victory: the whole sheet lifts
      this.fadeT += dt; this.mat.opacity = Math.max(0, 1 - this.fadeT / 1.6);
      if (this.fadeT >= 1.6) { this.mesh.visible = false; this.fadeT = null; }
    }
    for (const p of this.pops) { p.t += dt * 1.6; if (p.t > 0) p.g.scale.y = Math.max(0.01, ease(Math.min(1, p.t))); }
    this.pops = this.pops.filter((p) => p.t < 1);
    // clouds
    for (const [id, c] of [...this.clouds]) {
      if (c.state === 'in') { c.t += dt * 2; const e = Math.min(1, c.t); c.m.scale.setScalar(c.sc * (0.2 + 0.8 * e)); for (const m of c.mats) m.opacity = e; if (e >= 1) c.state = 'on'; }
      if (c.state === 'on') { c.m.position.y = c.y0 + Math.sin(time * 0.8 + c.phase) * 0.22; }
      else if (c.state === 'gone') {
        c.t += dt / 0.9; const e = Math.min(1, c.t);
        c.m.position.y = c.y0 + 4.5 * ease(e); c.m.scale.setScalar(c.sc * (1 + 0.5 * e)); for (const m of c.mats) m.opacity = 1 - e;
        if (e >= 1) this._dropCloud(id);
      }
    }
  }

  // ---- save / resume / victory -------------------------------------------------------------------------------------
  /** Seen spaces for the save file: id * 2 + (level - 1). */
  exportSeen() { return [...this.seen].map((id) => id * 2 + ((this.lvl.get(id) || 1) - 1)); }
  importSeen(arr) {
    if (!Array.isArray(arr)) return;
    for (const v of arr) {
      const id = v >> 1, lv = (v & 1) + 1; if (!NODES[id]) continue;
      if (!this.seen.has(id)) this._markSeen(id);
      if (lv > (this.lvl.get(id) || 0)) { this.lvl.set(id, lv); this._addHole(id, lv, 0, true); }
    }
  }
  /** The whole board is known (victory): lift the mist. */
  revealAll() {
    this.steps = 999;
    for (const n of NODES) { if (!this.seen.has(n.id)) this._markSeen(n.id); this.lvl.set(n.id, 2); }
    this.fadeT = 0;
    this.update(false);
  }
  /** Resume without a saved seen set: mark the road each player has walked (START -> pos along its recorded fork choices). */
  seedPaths(players) {
    for (const p of players || []) {
      if (!p || p.pos == null || !NODES[p.pos] || p.pos === 0) continue;
      let cur = 0, g = 0; const ids = [0];
      while (cur !== p.pos && g++ < 2000) {
        const nx = NODES[cur].next; if (!nx.length) break;
        let u = nx[0];
        if (nx.length > 1) { const o = forkAt(cur)?.options.find((x) => x.key === p.via?.[cur]); if (!o) break; u = o.nextId; }
        ids.push(u); cur = u;
      }
      if (cur !== p.pos) continue;
      for (const id of ids) {
        if (!this.seen.has(id)) this._markSeen(id);
        if (!this.lvl.get(id)) { this.lvl.set(id, 2); this._addHole(id, 2, 0, true); }
      }
    }
  }
  dispose() { this.w.scene.remove(this.mesh); }
}
