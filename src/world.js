// The 3D board: a papercraft trail seen from above, 10 regions each a decision tree (board.js), fog over everything
// ahead of the revealed regions, and a small paper stage that the camera dives into when a pawn lands on an event
// space. Built on three.js + papercraft (both MIT); ground, dressing, fog colour, sky and light come from biomes.js.
// Reveal is region-based: reveal(r) builds whole regions 0..r (all lanes, join, tail, dress).
import * as THREE from 'three';
import { paperTextures, paperMaterial, makeCard, crossCard, hinge, paperLights, enableSoftShadows, fitShadow, PaperPost } from 'papercraft/lib/paperkit-3d.js';
import { rng, shade, shape } from 'papercraft/lib/paperkit-2d.js';
import { PaperSound } from 'papercraft/lib/paper-sound.js';
import * as PC from './pieces.js';
import * as BIO from './biomes.js';
import { NODES, REGIONS, FORKS, START, LAST, EDGES, forkAt, regionAt, pos2d } from './board.js';
import { makeHero, setHeroPaper, HERO_KEYS } from './heroes.js';
import { buildMonster2, MONSTER2_KEYS, MONSTER2_INFO } from './monsters2.js';
import { buildBoss, BOSS_KEYS, BOSS_INFO } from './bosses.js';
import { buildMonster, MONSTER_KEYS, MONSTER_INFO } from './monsters.js';
import { buildMonster3 } from './monsters3.js';
import { riseUp } from './rise.js';
import { MONSTER_SOURCE, NAMES } from './bestiary.js';
// Name and blurb of a stage monster that the caller gave no info for (nazgul, the Eye at the doom space): never show the raw key.
const fallbackInfo = (mon) => { const i = MONSTER2_INFO[mon] || MONSTER_INFO[mon] || {}, n = NAMES[mon] || {}; return { vi: i.vi || n.vi || mon, en: i.en || n.en || mon, blurb_vi: i.blurb_vi || '', blurb_en: i.blurb_en || '' }; };
import { currentBoard } from './board.js';

const STEP = 3.6;                               // distance between two spaces on a straight run (board.js)
const GROUND_W = 196;                           // printed ground sheet width (x from -98 to 98)
const PAWN_H = 5.0;                             // height of a player's pawn on the board (units): ~66-72 px on a 1280x800 camera
// The figure turns 0.5 rad so its face shows from the camera; a big forward lean would tip the head toward the camera and flatten it.
const PAWN_TURN = 0.5, PAWN_LEAN = 0.12;
const STAGE_HERO_H = 3.0;                       // the pawn on the dive stage
export const tilePos = (id) => { const p = pos2d(id); return new THREE.Vector3(p.x, 0, p.z); };
const STAGE = new THREE.Vector3(420, 0, 0);
/** Signature of the board the world is built for: region keys + layout seed. */
const boardSig = () => { const b = currentBoard(); return b.keys.join(',') + '|' + b.seed; };
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
// Fallback colours if a region names a biome that biomes.js does not have.
const FALLBACK_GROUND = { hills: '#a7c96e', oldwood: '#3f5a35', windpeak: '#a39a86', mine: '#4a4650', goldriver: '#c6a44a', sky: '#9fc4d8', fen: '#5d6b4a', glass: '#d9a98c', ice: '#c9d9e2', coast: '#3f7f8a', jungle: '#2f6a3a', volcano: '#3e2d2b' };
/** Biome record of a region, or null when the region's biome is not in biomes.js (then the fallback colours are used). */
const biomeFor = (ri) => { const R = REGIONS[ri]; return (BIO.BIOMES || []).find((b) => b.key === (R && R.biome)) || null; };
const groundOf = (ri) => { const b = biomeFor(ri); return (b && b.ground && b.ground.base) || FALLBACK_GROUND[REGIONS[ri].biome] || '#9fbf6a'; };
const pathColOf = (ri) => { const b = biomeFor(ri); return (b && b.ground && b.ground.path) || '#f1e3bf'; };
// Dressing pieces per region (biomes.js dress list); count per region.
const DRESS_COUNT = 28;
// space colours: a lane tints its spaces (the safe lane keeps the path colour); every type has its own symbol
const TYPE_BASE = { start: '#f2e8cf', path: '#efe3c8', trial: '#f3d6a0', nazgul: '#b9b3c2', trap: '#c9d6a8', peril: '#f0b49a',
  haven: '#cfe2d6', doom: '#e89a6a', boon: '#d4ebc2', deadly: '#e89590', gate: '#b8b2a4' };
const LANE_TINT = { boon: '#d4ebc2', peril: '#f2c0a0', deadly: '#e8a09a' };
const LANE_COL = { safe: '#6f8f4a', boon: '#5f9a2e', peril: '#d9782a', deadly: '#b3262b', path: '#8a7a60' };
// road ribbon tints by branch kind (path/safe use the region's own path colour from biomes.js)
const ROAD_TINT = { boon: '#d6e6b0', peril: '#f2c6a0', deadly: '#e9a6a0' };
const TOMB = (() => {   // gravestone outline, centred like the other cards
  const p = [[-0.7, -0.9], [0.7, -0.9], [0.7, 0.1]];
  for (let a = 0; a <= Math.PI + 1e-6; a += Math.PI / 10) p.push([0.7 * Math.cos(a), 0.1 + 0.7 * Math.sin(a)]);
  return p;
})();

// Stage monsters and bosses: chosen by bestiary.js (pickMonster / pickBoss), built from MONSTER_SOURCE.
const FALLBACK_PC = { eye: 'eyeTower', dragon: 'flameDemon', balrog: 'flameDemon', nazgul: 'rider', orc: 'orcs', eagle: 'ravens', hawk: 'ravens', mumak: 'oliphaunt', fellbeast: 'doomMount' };
/** Scale obj so its top sits at `height` (feet at y=0): paper heroes vary a little in drawn height, so measure. */
function fitTop(obj, height) {
  obj.scale.setScalar(1); obj.updateMatrixWorld(true);
  const top = new THREE.Box3().setFromObject(obj).max.y;
  obj.scale.setScalar(height / Math.max(top, 1e-3));
}
/** Pose a paper hero: the sway group turns toward the camera and leans a little; the base disc (root child 1) stays flat. */
function poseFigure(fig) { const inner = fig.children[0] || fig; inner.rotation.x = PAWN_LEAN; inner.rotation.y = PAWN_TURN; }
// Pop-in figure for the stage: scales up with a little overshoot, sinks when set(0). Same set/update/group API as hinges.
function popper(obj, { at, yaw = 0 }) {
  const g = new THREE.Group(); g.position.copy(at); g.rotation.y = yaw; g.add(obj);
  const a = { group: g, u: 0, target: 0, delay: 0, onStart: null, went: false,
    set(t, delay = 0) { this.target = t; this.delay = delay; this.went = false; },
    reset(t) { this.u = this.target = t; this.delay = 0; this.went = false; this.apply(); },
    apply() { g.visible = this.u > 0.002; g.scale.setScalar(Math.max(0.0001, this.u)); },
    update(dt) {
      obj.userData.tick?.(dt, performance.now() / 1000);
      if (this.delay > 0) { this.delay -= dt; return; }
      if (this.u === this.target) return;
      if (!this.went) { this.went = true; this.onStart?.(); }
      this.u += (this.target - this.u) * Math.min(1, dt * 7);
      if (Math.abs(this.u - this.target) < 0.002) this.u = this.target;
      this.apply();
    } };
  a.reset(0);
  return a;
}

export class World {
  constructor(canvas, { lowfx = false } = {}) {
    this.canvas = canvas; this.lowfx = lowfx;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: lowfx, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowfx ? 1 : 1.75));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = lowfx ? 1.0 : 1.15;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#e9dcc2');
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 900);
    this.paper = paperTextures(r, { color: '#f6efe2', seed: 11 });
    setHeroPaper(this.paper);   // paper heroes (heroes.js) cut from this world's paper textures
    this.lights = paperLights(this.scene, { shadowExtent: 34, mapSize: lowfx ? 1024 : 2048, distance: 70 });
    this.baseKeyInt = this.lights.key.intensity;
    if (!lowfx) enableSoftShadows(this.lights.key);
    this.post = lowfx ? null : new PaperPost(r, this.scene, this.camera, { hazeStart: 34, hazeEnd: 82, maxBlur: 9, focusBand: 0.42 });
    this.sound = new PaperSound({ volume: 0.8 });
    this.hinges = []; this.anims = []; this.tiles = []; this.dressing = []; this.built = new Set();
    this.pawns = []; this.riders = new Map(); this.revealed = -1; this.mode = 'board'; this.ringObj = null;
    this._via = []; this.active = 0; this.defaultDist = 62;
    this.cam = { target: new THREE.Vector3(0, 0, -10), want: new THREE.Vector3(0, 0, -10), dist: this.defaultDist, pitch: 52 * Math.PI / 180, yaw: 0 };
    this.clock = new THREE.Timer(); this.t = 0;
    this._resize(); window.addEventListener('resize', () => this._resize());
    canvas.addEventListener('wheel', (e) => { if (this.mode === 'board') { this.cam.dist = THREE.MathUtils.clamp(this.cam.dist + e.deltaY * 0.03, 40, 170); e.preventDefault(); } }, { passive: false });
    this.boardSig = boardSig();
    this._buildGround(); this._buildFog(); this._buildStage();
    this.renderer.setAnimationLoop(() => this._frame());
  }
  _resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    // A narrow (phone portrait) viewport sees much less across the road at the same distance, so pull the board camera back.
    this.fitK = Math.min(2.1, Math.max(1, 1.15 / this.camera.aspect));
    this.defaultDist = Math.round(62 * this.fitK);
    if (this.cam && this.mode === 'board' && !this.camLock) this.cam.dist = this.defaultDist;
    if (this.post) this.post.setSize(w * this.renderer.getPixelRatio(), h * this.renderer.getPixelRatio());
  }
  card(pts, paint, opts = {}) { return makeCard(pts, { paint, paper: this.paper, pxPerUnit: this.lowfx ? 36 : 52, ...opts }); }
  cross(pts, paint, opts = {}) { return crossCard(pts, { paint, paper: this.paper, pxPerUnit: this.lowfx ? 36 : 52, ...opts }); }

  // ---- ground: one printed sheet, one biome band per region, roads drawn as smooth ribbons along every edge --------
  _buildGround() {
    const W = GROUND_W, Z0 = 14, Z1 = REGIONS[REGIONS.length - 1].zEnd - 10, H = Z0 - Z1, ppu = this.lowfx ? 4 : 6;
    const c = document.createElement('canvas'); c.width = Math.round(W * ppu); c.height = Math.round(H * ppu);
    const g = c.getContext('2d');
    g.setTransform(ppu, 0, 0, ppu, (W / 2) * ppu, Z0 * ppu);   // (x, -z) in world units -> canvas px
    const toY = (z) => -z;
    const R = rng(5);
    const mid = (ri) => REGIONS[ri].zEnd - STEP / 2;   // z between region ri's tail and region ri+1's root
    for (let ri = 0; ri < REGIONS.length; ri++) {
      const za = ri === 0 ? Z0 : mid(ri - 1), zb = ri === REGIONS.length - 1 ? Z1 : mid(ri);
      const biome = biomeFor(ri);
      if (biome && BIO.paintBiomeGround) BIO.paintBiomeGround(g, biome, -W / 2, toY(za), W, za - zb, R);
      else { g.fillStyle = groundOf(ri); g.fillRect(-W / 2, toY(za), W, za - zb + 0.05); }
    }
    g.globalAlpha = 1;
    // roads: dark under-edge, ribbon in the lane's colour, dashed centre for danger branches, pale centre for safe ones
    const strokePts = (pts) => { g.beginPath(); for (let i = 0; i < pts.length; i++) (i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1])); g.stroke(); };
    g.lineJoin = g.lineCap = 'round';
    for (const e of EDGES) {
      const A = NODES[e.from], B = NODES[e.to];
      const lane = B.lane || A.lane || null;
      const ri = (B.region != null ? B.region : A.region);
      const pts = e.points.map(([x, z]) => [x, toY(z)]);
      g.strokeStyle = 'rgba(52,38,22,0.30)'; g.lineWidth = e.kind === 'join' ? 3.6 : 3.7; strokePts(pts);
      g.strokeStyle = lane && ROAD_TINT[lane] ? ROAD_TINT[lane] : pathColOf(ri); g.lineWidth = e.kind === 'join' ? 2.8 : 2.9; strokePts(pts);
      if (lane && LANE_COL[lane] && lane !== 'safe') { g.setLineDash([1.0, 1.3]); g.strokeStyle = LANE_COL[lane]; g.lineWidth = 0.5; g.globalAlpha = 0.9; strokePts(pts); g.setLineDash([]); g.globalAlpha = 1; }
    }
    const map = new THREE.CanvasTexture(c); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const nrm = this.paper.normalMap.clone(); nrm.repeat.set(W / 6, H / 6); nrm.needsUpdate = true;
    const geo = new THREE.PlaneGeometry(W, H); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, (Z0 + Z1) / 2);
    const m = new THREE.Mesh(geo, paperMaterial({ map, normalMap: nrm, normalScale: 0.5 })); m.receiveShadow = true;
    this.scene.add(m); this.groundMesh = m;
  }

  // ---- fog: an opaque mist sheet with a scalloped near edge, and a row of standing cloud cards ------------------
  _buildFog() {
    const grp = this.fog = new THREE.Group(); this.scene.add(grp);
    const pts = []; const W = 240, D = 140;
    for (let x = -W / 2; x <= W / 2; x += 1.2) pts.push([x, Math.sin(x * 0.9) * 0.5 + Math.sin(x * 0.31) * 0.9]);
    pts.push([W / 2, D], [-W / 2, D]);
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2);   // shape y -> world -z (ahead)
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); const R = rng(3);
    g.fillStyle = '#e4e0d8'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${200 + R() * 40 | 0},${200 + R() * 40 | 0},${205 + R() * 40 | 0},0.35)`; g.beginPath(); g.arc(R() * 512, R() * 512, 10 + R() * 40, 0, 7); g.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1 / 24, 1 / 24);
    const nrm = this.paper.normalMap.clone(); nrm.needsUpdate = true;
    this.fogMat = paperMaterial({ map, normalMap: nrm, normalScale: 0.6 });
    const sheet = new THREE.Mesh(geo, this.fogMat); sheet.position.y = 3.2; sheet.receiveShadow = true;
    grp.add(sheet);
    this.clouds = [];
    for (let k = 0; k < 15; k++) {
      const [cp, paint] = PC.cloud(rng(40 + k), { w: 7 + (k % 3) * 2, h: 3 + (k % 2) });
      const m = this.card(cp, paint, { back: 'mirror', seed: 40 + k, effects: 0, pxPerUnit: 28 });
      m.position.set(-77 + k * 11 + (k % 2) * 3, 2.6, 0.4 + (k % 3) * 0.6); m.rotation.x = -0.35;
      m.userData.phase = k * 1.3; grp.add(m); this.clouds.push(m);
    }
    grp.position.z = 0; this.fogZ = 0;
  }

  /** Build the world for the current board (board.js setBoard) when it differs from the one on screen: new ground,
   *  tiles and dressing are made lazily by reveal(). Returns true when it rebuilt. Pawns, riders and the ring are cleared. */
  resetBoard() {
    const sig = boardSig(); if (sig === this.boardSig) return false;
    this.boardSig = sig;
    for (const t of this.tiles) if (t) { this.scene.remove(t); this._disposeTree(t); }
    for (const it of this.dressing) { this.scene.remove(it.group); this._disposeTree(it.group); }
    for (const h of this.riders.values()) this.scene.remove(h.group);
    for (const pw of this.pawns) this.scene.remove(pw.group);
    if (this.groundMesh) { this.scene.remove(this.groundMesh); this.groundMesh.geometry.dispose(); this.groundMesh = null; }
    if (this.ringObj?.parent) this.ringObj.parent.remove(this.ringObj);
    this.tiles = []; this.dressing = []; this.hinges = []; this.built = new Set(); this._tileMats = {};
    this.riders = new Map(); this.pawns = []; this.revealed = -1; this.focus = null; this._via = [];
    this._buildGround();
    return true;
  }
  /** Dispose the geometries, materials and painted canvas textures under `root`; paper textures and `keepMats`
   *  (materials shared by many tiles) are left alone. */
  _disposeTree(root, keepMats = null) {
    if (!this._sharedTex) this._sharedTex = new Set(Object.values(this.paper || {}).filter((v) => v && v.isTexture));
    const shared = this._sharedTex, geos = new Set(), mats = new Set(), texs = new Set();
    root.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) mats.add(m);
    });
    for (const m of mats) {
      if (!m || (keepMats && keepMats.has(m))) continue;
      for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap']) { const t = m[k]; if (t && !shared.has(t)) texs.add(t); }
      m.dispose?.();
    }
    for (const t of texs) t.dispose?.();
    for (const g of geos) g.dispose?.();
  }
  /** Region dispose: free the tiles and dressing of region `ri` (GPU geometry, materials, painted textures) and
   *  take them out of the scene. reveal() rebuilds the region if it is ever needed again. */
  disposeRegion(ri) {
    if (!this.built.has(ri)) return false;
    const reg = REGIONS[ri]; if (!reg) return false;
    for (const id of reg.nodes) {
      const t = this.tiles[id]; if (!t) continue;
      const keep = new Set(); for (const m of Object.values(this._tileMats || {})) for (const x of (Array.isArray(m) ? m : [m])) if (x) keep.add(x);
      this.scene.remove(t); this._disposeTree(t, keep); this.tiles[id] = null;
    }
    const gone = new Set();
    this.dressing = this.dressing.filter((it) => {
      if (it.region !== ri) return true;
      this.scene.remove(it.group); this._disposeTree(it.group); gone.add(it.h); return false;
    });
    if (gone.size) this.hinges = this.hinges.filter((h) => !gone.has(h));
    this.built.delete(ri);
    return true;
  }

  // ---- spaces (one card per node of the graph) -----------------------------------------------------------------
  _tileCard(id) {
    const N = NODES[id], type = N.type, lane = N.lane, fork = forkAt(id), region = N.region;
    this._tileMats = this._tileMats || {};
    const pts = shape.roundedRect(2.7, 2.7, 0.32).map(([x, y]) => [x, y]);
    const key = [type, lane || '', type === 'path' ? region : '', fork ? `f${id}` : ''].join('|');
    const paint = (P) => {
      const base = (lane && LANE_TINT[lane]) || TYPE_BASE[type] || '#efe3c8';
      P.gradient(shade(base, 0.08), shade(base, -0.08), 0.3); P.marks('dot', { color: shade(base, -0.3), alpha: 0.25, size: 0.02, density: 0.5 });
      P.draw((g) => { g.strokeStyle = shade(base, -0.35); g.lineWidth = 0.05; g.beginPath(); g.roundRect(-1.17, 0.18, 2.34, 2.34, 0.22); g.stroke(); });
      const ink = '#3a291c';
      if (fork) {   // the fork space: a signpost with one arrow per option, in the option's colour
        P.draw((g) => {
          g.translate(0, 1.35); g.lineCap = g.lineJoin = 'round';
          const m = fork.options.length;
          fork.options.forEach((L, j) => {
            const a = (j - (m - 1) / 2) * 0.6, ux = Math.sin(a), uy = Math.cos(a), px = -uy, py = ux;
            const tx = ux * 0.85, ty = uy * 0.85;
            const col = LANE_COL[L.kind] || '#8a7a60';
            g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 0.16;
            g.beginPath(); g.moveTo(0, -0.75); g.lineTo(tx * 0.85, ty * 0.85); g.stroke();
            g.beginPath(); g.moveTo(tx + ux * 0.22, ty + uy * 0.22); g.lineTo(tx + px * 0.17, ty + py * 0.17); g.lineTo(tx - px * 0.17, ty - py * 0.17); g.closePath(); g.fill();
          });
        });
        return;
      }
      P.draw((g) => {
        g.translate(0, 1.35); g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 0.1; g.lineCap = g.lineJoin = 'round';
        if (type === 'trial') { g.font = '700 1.3px Georgia'; g.save(); g.scale(1, -1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 0.06); g.restore(); }
        else if (type === 'nazgul') { g.beginPath(); g.moveTo(-0.5, -0.6); g.lineTo(0.5, -0.6); g.lineTo(0.2, 0.4); g.lineTo(0, 0.7); g.lineTo(-0.25, 0.35); g.closePath(); g.fill(); }
        else if (type === 'trap') { g.beginPath(); for (let a = 0; a < 14; a += 0.2) { const rr = 0.05 + a * 0.045; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.stroke(); }
        else if (type === 'peril') { for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.7); g.fillRect(-0.06, -0.7, 0.12, 1.3); g.fillRect(-0.25, -0.45, 0.5, 0.1); g.restore(); } }
        else if (type === 'haven') { g.beginPath(); g.moveTo(0, 0.7); g.quadraticCurveTo(0.65, 0.1, 0, -0.6); g.quadraticCurveTo(-0.65, 0.1, 0, 0.7); g.fill(); g.strokeStyle = '#cfe2d6'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(0, 0.55); g.lineTo(0, -0.5); g.stroke(); }
        else if (type === 'doom') { g.beginPath(); g.moveTo(-0.8, -0.6); g.lineTo(-0.15, 0.5); g.lineTo(0.15, 0.5); g.lineTo(0.8, -0.6); g.closePath(); g.fill(); g.fillStyle = '#ff9a4a'; g.beginPath(); g.arc(0, 0.62, 0.16, 0, 7); g.fill(); }
        else if (type === 'start') { g.beginPath(); g.arc(0, 0, 0.6, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 0.22, 0, 7); g.fill(); }
        else if (type === 'boon') { g.fillStyle = '#b8892a'; g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 0.25 : 0.56, a = Math.PI / 2 + i * Math.PI / 5; if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); }
        else if (type === 'deadly') { g.beginPath(); g.arc(0, 0.1, 0.42, 0, 7); g.fill(); g.fillStyle = '#f6efe2'; g.beginPath(); g.arc(-0.16, 0.14, 0.11, 0, 7); g.arc(0.16, 0.14, 0.11, 0, 7); g.fill(); g.fillStyle = ink; g.fillRect(-0.24, -0.38, 0.48, 0.2); }
        else if (type === 'gate') { g.lineWidth = 0.12; g.beginPath(); g.moveTo(-0.45, -0.6); g.lineTo(-0.45, 0.05); g.arc(0, 0.05, 0.45, Math.PI, 0); g.lineTo(0.45, -0.6); g.stroke(); g.beginPath(); g.moveTo(-0.62, -0.6); g.lineTo(0.62, -0.6); g.stroke(); }
        else { g.globalAlpha = 0.5; for (const [x, y] of [[-0.35, -0.3], [0.3, 0.1], [-0.1, 0.45]]) { g.beginPath(); g.ellipse(x, y, 0.16, 0.24, 0.4, 0, 7); g.fill(); } }
      });
    };
    const opts = { back: 'kraft', seed: 100 + id, thickness: 0.14, effects: 0, folds: [], pxPerUnit: this.lowfx ? 40 : 60 };
    let m;
    if (this._tileMats[key]) m = this.card(pts, null, { ...opts, materials: this._tileMats[key] });
    else { m = this.card(pts, paint, opts); this._tileMats[key] = m.material; }
    const holder = new THREE.Group(); m.rotation.x = -Math.PI / 2; m.position.z = 1.35; holder.add(m);   // card base y=0..2.7 -> centred
    const p = tilePos(id); holder.position.copy(p); holder.position.y = 0.08;
    // turn the space a little toward the tangent of the road (prev -> next)
    const P = N.prev[0] != null ? NODES[N.prev[0]] : N, Q = N.next[0] != null ? NODES[N.next[0]] : N;
    const dx = Q.x - P.x, dz = Math.max(0.1, P.z - Q.z);
    holder.rotation.y = Math.atan2(dx, dz) * -0.6;
    holder.userData = { i: id, shown: false, anim: 0 }; holder.visible = false;
    this.scene.add(holder); this.tiles[id] = holder;
  }
  /** Build a whole region: every tile (all branches, join, tail) and its biome dressing. Called by reveal(). */
  _buildRegion(ri) {
    if (this.built.has(ri)) return; this.built.add(ri);
    const reg = REGIONS[ri], biome = biomeFor(ri), R = rng(900 + ri * 17);
    for (const id of reg.nodes) this._tileCard(id);
    // road samples inside the region, for clearance checks
    const road = [];
    for (const e of EDGES) {
      if (NODES[e.from].region !== ri && NODES[e.to].region !== ri) continue;
      for (const p of e.points) road.push(p);
    }
    const placed = [];
    if (biome && BIO.pickDress && BIO.buildDressPiece) {
      let n = 0, tries = 0;
      while (n < DRESS_COUNT && tries < DRESS_COUNT * 16) {
        tries++;
        const d = BIO.pickDress(biome, R);
        const nodeId = reg.nodes[Math.floor(R() * reg.nodes.length)], N = NODES[nodeId];
        const z = N.z + (R() - 0.5) * 3.5;
        const side = R() < 0.5 ? -1 : 1;
        const off = d.offset[0] + R() * (d.offset[1] - d.offset[0]);
        let x = N.x + side * off;
        if (x < -88 || x > 88) x = N.x - side * off;
        if (x < -90 || x > 90) continue;
        let bad = false;
        for (const id of reg.nodes) { const M = NODES[id]; if (Math.abs(M.z - z) < 6 && Math.hypot(M.x - x, M.z - z) < 4.8) { bad = true; break; } }
        if (bad) continue;
        for (const p of road) { if (Math.abs(p[1] - z) < 6 && Math.hypot(p[0] - x, p[1] - z) < 3.5) { bad = true; break; } }
        if (bad) continue;
        for (const q of placed) { if (Math.abs(q[1] - z) < 6 && Math.hypot(q[0] - x, q[1] - z) < 4.0) { bad = true; break; } }
        if (bad) continue;
        const sc = d.scaleRange[0] + R() * (d.scaleRange[1] - d.scaleRange[0]);
        const h = BIO.buildDressPiece(this, d.piece, R, { at: new THREE.Vector3(x, 0, z), yaw: (R() - 0.5) * 0.7, scale: sc });
        if (!h) continue;
        this.scene.add(h.group);
        this.dressing.push({ h, group: h.group, region: ri, tile: nodeId });
        this.hinges.push(h);
        placed.push([x, z]); n++;
      }
    }
    if (ri === REGIONS.length - 1 && PC.doomMount) {   // the Fire Mountain behind the last space
      const [pts, paint] = PC.doomMount(); const m = this.card(pts, paint, { back: 'kraft', seed: 777 }); m.scale.setScalar(1.7);
      const p = tilePos(LAST); const h = hinge(m, { at: new THREE.Vector3(p.x + 1, 0, p.z - 8), open: 0, size: 1 }); h.update(0); h.group.visible = false;
      this.scene.add(h.group); this.dressing.push({ h, group: h.group, region: ri, tile: LAST, big: true }); this.hinges.push(h);
    }
  }
  /** Give the scene the sky, sky-light and fog colour of a region's biome. */
  _applyBiome(ri) {
    const b = biomeFor(ri); if (!b) return;
    if (b.sky) this.scene.background = new THREE.Color(b.sky);
    if (b.light && this.lights.key) {
      this.lights.key.color.set(b.light.color || '#fff8ea');
      this.lights.key.intensity = this.baseKeyInt * (b.light.intensity ?? 1);
    }
    if (this.fogMat && b.fog) this.fogMat.color.set(b.fog);
  }
  /** Reveal regions 0..r (r = region index, clamped): whole regions are built (all lanes), tiles flip, dress rises, fog rolls back. */
  reveal(n, instant = false) {
    const r = Math.max(0, Math.min(REGIONS.length - 1, Math.floor(n)));
    for (let ri = 0; ri <= r; ri++) this._buildRegion(ri);
    let d = 0;
    for (let ri = 0; ri <= r; ri++) for (const id of REGIONS[ri].nodes) {
      const t = this.tiles[id]; if (!t || t.userData.shown) continue;
      t.userData.shown = true; t.visible = true; t.userData.anim = instant ? 1 : -d * 0.06; d++;
      if (instant) { t.position.y = 0.08; t.children[0].rotation.x = -Math.PI / 2; }
    }
    for (const it of this.dressing) {
      if (it.region <= r && !it.group.visible) {
        it.group.visible = true;
        if (instant) it.h.reset(1); else { it.h.set(1, 0.15 + d * 0.04 + Math.random() * 0.3); it.h.onStart = () => this.sound.flap({ size: 0.6, up: true, distance: 4 }); }
        d++;
      }
    }
    this.revealed = Math.max(this.revealed, r);
    // Keep only the current and the previous region on the GPU (plus any region a pawn still stands in): the camera
    // looks ahead, so older regions are behind it. autoDispose = false keeps every region built (full-board FPS test).
    if (this.autoDispose !== false) {
      const keep = new Set([r, r - 1]);
      for (const pw of this.pawns) { const n = pw && pw.tile != null ? NODES[pw.tile] : null; if (n) keep.add(n.region); }
      for (let ri = 0; ri < r; ri++) if (!keep.has(ri) && this.built.has(ri)) this.disposeRegion(ri);
    }
    this._applyBiome(r);
    // fog sits between the last revealed region and the next one
    const last = REGIONS[r];
    this.fogTarget = r >= REGIONS.length - 1 ? last.zEnd - 18 : last.zEnd - STEP / 2;
    if (instant) this.fog.position.z = this.fogTarget;
  }

  // ---- pawns, riders, ring, fallen -------------------------------------------------------------------------------
  /** A figure for one hero: the paper hero of the race (heroes.js), scaled to `height`. Its tick() runs every frame. */
  heroFigure(race, color, height) {
    const key = HERO_KEYS.includes(race) ? race : 'hobbit';
    const obj = makeHero(key, color, { paper: this.paper });
    fitTop(obj, height);
    return obj;
  }
  /** A pawn for one player: { id, color, pos, race, n (player count) }. The model leans toward the camera. */
  makePawn(player) {
    const k = player.id ?? 0, n = player.n || 1;
    const fig = this.heroFigure(player.race, player.color, PAWN_H);
    poseFigure(fig);
    const g = new THREE.Group(); g.add(fig); this.scene.add(g);
    const o = { id: k, group: g, card: fig, tile: player.pos ?? START, hop: null, fallen: false };
    g.position.copy(this._slot(o.tile, k, n));
    return o;
  }
  setPlayers(players) {
    for (const p of this.pawns) this.scene.remove(p.group);
    this.pawns = players.map((pl, i) => this.makePawn({ ...pl, id: pl.id ?? i, n: players.length }));
    this._via = players.map(() => ({}));
    if (!this.marker) {
      const geo = new THREE.RingGeometry(0.95, 1.25, 40); geo.rotateX(-Math.PI / 2);
      this.marker = new THREE.Mesh(geo, paperMaterial({ color: '#fff3c4', emissive: '#ffd26a', emissiveIntensity: 0.6 })); this.marker.position.y = 0.26; this.scene.add(this.marker);
    }
  }
  /** The pawn of a fallen player becomes a paper gravestone lying flat, on the same space. */
  markFallen(pid) {
    const pw = this.pawns[pid]; if (!pw || pw.fallen) return;
    pw.fallen = true; pw.hop = null;
    pw.card.userData.setFallen?.(true);
    pw.group.remove(pw.card);
    const paint = (P) => {
      P.gradient('#d8d2c4', '#b7b0a0', 0.3);
      P.draw((g) => { g.translate(0, 1.45); g.fillStyle = '#3a291c'; g.fillRect(-0.06, -0.45, 0.12, 0.9); g.fillRect(-0.28, -0.12, 0.56, 0.12); });
    };
    const tomb = this.card(TOMB, paint, { back: 'kraft', seed: 700 + pid, effects: 0 });
    tomb.rotation.x = -Math.PI / 2; tomb.position.y = 0.05; tomb.scale.setScalar(1.25);
    pw.group.add(tomb); pw.card = tomb;
  }
  /** The ring: floating above its carrier (pid), or lying on a space (node) where it dropped. (null, null) hides it. */
  setRing(pid, node) {
    if (!this.ringObj) {
      this.ringObj = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.13, 10, 32), paperMaterial({ color: '#e8c15a', emissive: '#ffd26a', emissiveIntensity: 0.35 }));
    }
    const r = this.ringObj; if (r.parent) r.parent.remove(r);
    if (pid != null && this.pawns[pid]) { r.position.set(0, 3.2, 0); r.rotation.set(0, 0, 0); this.pawns[pid].group.add(r); }
    else if (node != null) { const p = tilePos(node); r.position.set(p.x, 0.4, p.z); r.rotation.set(-Math.PI / 2, 0, 0); this.scene.add(r); }
  }
  /** Walk `steps` spaces ahead from `nodeId` along the pawn's recorded choices (default: first option at a fork). */
  _laneAhead(nodeId, steps, via = {}) {
    const out = [nodeId]; let cur = nodeId;
    for (let s = 0; s < steps; s++) {
      const nx = NODES[cur].next; if (!nx.length) break;
      if (nx.length === 1) cur = nx[0];
      else { const f = forkAt(cur); const opt = (f && (f.options.find((o) => o.key === via[cur]) || f.options[0])); if (!opt) break; cur = opt.nextId; }
      out.push(cur);
    }
    return out;
  }
  /** Camera target that keeps the active pawn in the lower middle of the frame (above the dice panel) and looks 2 spaces ahead.
   *  The side lookahead is clamped, so a lane bending away toward the next fork never pushes the pawn out of view. */
  _followTarget(pid) {
    const pw = this.pawns[pid]; if (!pw) return new THREE.Vector3(0, 0, -10);
    const base = tilePos(pw.tile);
    const ahead = this._laneAhead(pw.tile, 2, this._via?.[pid] || {});
    const far = tilePos(ahead[ahead.length - 1]);
    const dx = THREE.MathUtils.clamp(far.x - base.x, -5, 5);
    const dz = Math.min(0, far.z - base.z);   // 0, -3.6 or -7.2 (forward is -z)
    return new THREE.Vector3(base.x + dx * 0.6, 0, base.z + (dz ? Math.max(dz * 0.9, -6.6) : 0));
  }
  /** Camera to the fork: looks at the fork, every child branch down to the join, and the join itself. */
  focusFork(forkId) {
    let f = forkAt(forkId);
    if (!f && typeof forkId === 'number' && FORKS[forkId]) f = forkAt(FORKS[forkId].id);
    if (!f) return;
    const reg = REGIONS[NODES[f.id].region], join = reg.joinId;
    const seen = new Set([f.id, join]), q = [f.id];
    for (let h = 0; h < q.length; h++) {
      for (const nx of NODES[q[h]].next) {
        if (seen.has(nx)) continue;
        seen.add(nx);
        if (nx === join) continue;
        q.push(nx);
      }
    }
    const ids = [...seen];
    const xs = ids.map((id) => NODES[id].x), zs = ids.map((id) => NODES[id].z);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    this.cam.want.set((minX + maxX) / 2, 0, (minZ + maxZ) / 2 + 1.5);
    const span = Math.max(maxX - minX, (maxZ - minZ) * 0.95);
    this.cam.dist = THREE.MathUtils.clamp((40 + span * 1.25) * (this.fitK || 1), 54, 260);
    this.focus = { id: f.id, ids };
  }
  placeRider(target, tile) {
    this.clearRider(target);
    const [pts, paint] = PC.rider(); const m = this.cross(pts, paint, { seed: 600 + target, angle: 75 }); m.scale.setScalar(0.95);
    const p = tilePos(tile); const h = hinge(m, { at: new THREE.Vector3(p.x, 0.22, p.z), open: 0, size: 0.8 }); h.update(0); h.set(1, 0.1);
    h.onStart = () => this.sound.flap({ size: 0.8, up: true }); this.scene.add(h.group); this.hinges.push(h); this.riders.set(target, h);
  }
  clearRider(target) {
    const h = this.riders.get(target); if (!h) return; h.set(0, 0); this.sound.flap({ size: 0.7, up: false });
    setTimeout(() => { this.scene.remove(h.group); this.hinges = this.hinges.filter((x) => x !== h); }, 900); this.riders.delete(target);
  }
  _slot(tile, k, n) { const p = tilePos(tile); if ((tile === START || tile === LAST) && n > 1) p.x += (k - (n - 1) / 2) * 1.5; p.y = 0.22; return p; }
  /** Make player k active: the camera starts following their pawn along their lane (and zoom back to the normal distance). */
  setActive(k) {
    this.active = k;
    if (this.mode === 'board') {
      this.cam.dist = this.defaultDist;
      if (this.pawns[k]) this.cam.want.copy(this._followTarget(k));
    }
  }
  /** Hop a pawn along a list of node ids. Resolves when it lands. */
  movePawn(k, path, n) {
    const pw = this.pawns[k]; if (!pw || !path.length) return Promise.resolve();
    const count = n ?? this.pawns.length;
    // remember the fork choices taken along this path so the camera keeps to the pawn's lane
    const via = this._via[k] || (this._via[k] = {});
    for (const id of path) for (const [fid, key] of (NODES[id]?.chain || [])) via[fid] = key;
    return new Promise((res) => {
      const pts = path.map((i) => this._slot(i, k, count)); let seg = 0, t = 0; let from = pw.group.position.clone();
      pw.hop = (dt) => {
        t += dt * SPEED / 0.32; const a = pts[seg];
        const e = Math.min(1, t); pw.group.position.lerpVectors(from, a, e); pw.group.position.y = a.y + Math.sin(e * Math.PI) * 1.1;
        pw.card.rotation.y = Math.sin(e * Math.PI) * 0.25;
        pw.card.userData.hop?.(e);
        if (t >= 1) { this.sound.step({ surface: 'path', foot: seg % 2, distance: 1 }); from = a.clone(); t = 0; seg++; pw.tile = path[seg - 1]; if (k === this.active) this.cam.want.copy(this._followTarget(k)); if (seg >= pts.length) { pw.hop = null; pw.card.rotation.y = 0; pw.card.userData.hop?.(null); res(); } }
      };
    });
  }

  // ---- the dive stage -------------------------------------------------------------------------------------------
  _buildStage() {
    const grp = this.stage = new THREE.Group(); grp.position.copy(STAGE); this.scene.add(grp);
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    this.stageCanvas = c; this.stageTex = new THREE.CanvasTexture(c); this.stageTex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.CylinderGeometry(11, 11.3, 0.6, 64);
    const top = paperMaterial({ map: this.stageTex, normalMap: this.paper.normalMap, normalScale: 0.4 }), side = paperMaterial({ color: '#d9c7a4' });
    const disc = new THREE.Mesh(geo, [side, top, side]); disc.position.y = -0.3; disc.receiveShadow = disc.castShadow = true; grp.add(disc);
    // a far paper backdrop arc
    const back = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 40, 64, 1, true), paperMaterial({ color: '#efe4cc', side: THREE.BackSide, normalMap: this.paper.normalMap }));
    back.position.set(0, 12, 0); grp.add(back); this.stageBack = back;
    this.stageItems = new THREE.Group(); grp.add(this.stageItems);
    this._creatureCache = {};
  }
  _paintStage(ri) {
    const g = this.stageCanvas.getContext('2d'), col = groundOf(ri), R = rng(70 + ri);
    g.fillStyle = col; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 500; i++) { g.fillStyle = shade(col, (R() - 0.5) * 0.4); g.globalAlpha = 0.4; g.beginPath(); g.ellipse(R() * 512, R() * 512, 4 + R() * 14, 2 + R() * 6, R() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.strokeStyle = shade(col, -0.35); g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.stroke();
    this.stageTex.needsUpdate = true;
    this.stageBack.material.color.set(shade(col, 0.45));
  }
  _creature(name, k) {
    const make = PC[name] || PC.rider; const out = make(); const [pts, paint, holes] = out;
    const flat = ['eyeTower', 'doomMount', 'ring', 'marsh', 'storm'].includes(name);
    return flat ? this.card(pts, paint, { back: 'mirror', seed: 800 + k, holes }) : this.cross(pts, paint, { seed: 800 + k, angle: 60 });
  }
  /** One stage monster or boss. src = MONSTER_SOURCE[key] ('monsters' | 'monsters2' | 'monsters3' | 'bosses'). It is built by
   *  its builder, lies flat on the ground and stands up (rise.js riseUp). Returns a hinge-like object (group, set, update). */
  _stageMonster(key, src, tile) {
    const at = new THREE.Vector3(-2.6, 0, -1.6);
    const build = { monsters: buildMonster, monsters2: buildMonster2, monsters3: buildMonster3, bosses: buildBoss }[src];
    let a = build ? build(this, key, tile) : null;
    if (!a) {   // no builder for this key: the old papercraft fallback shape
      const name = FALLBACK_PC[key] || 'rider';
      const m = this._creature(name, tile); m.scale.setScalar(name === 'doomMount' ? 0.9 : 1.45);
      a = hinge(m, { at, yaw: 0.3, open: 0, size: 1 }); a.update(0);
    } else { a.group.position.copy(at); a.group.rotation.y = 0.3; if (src === 'bosses') a.group.scale.setScalar(0.5); }   // bosses are ~13 units tall: 0.5 keeps the head out of the event tag (top-left), near the biggest monsters
    riseUp(this, a, { delay: 0.55 });
    a.onStart = () => this.sound.flap({ size: 1, up: true });
    this.stageItems.add(a.group); this.stageHinges.push(a);
    return a;
  }
  /** Name, effect and blurb of the monster on the stage (HTML tag #monTag, hidden when there is none).
   *  info = { key, vi, en, blurb_vi, blurb_en }. */
  _monsterTag(info) {
    const tag = document.getElementById('monTag'); if (!tag) return;
    this.monster = info ? info.key : null;
    tag.hidden = !info;
    if (!info) return;
    const lang = this.lang === 'en' ? 'en' : 'vi';
    tag.textContent = '';
    const b = document.createElement('b'); b.textContent = info[lang];
    const p = document.createElement('span'); p.textContent = info['blurb_' + lang] || '';
    tag.append(b, p);
  }
  /** Fly into a space and open its paper stage. kind: trial|peril|trap|nazgul|haven|boon|deadly|gate|doom; sign = danger card sign.
   *  race = the pawn's race (its stage hero). The stage backdrop and dressing take the space's region biome. */
  async dive(tile, { kind, sign, color, race, monster = null, info = null }) {
    this._cancelCamTween();
    const ri = regionAt(tile), key = REGIONS[ri].key, biome = biomeFor(ri);
    // 1) swoop down onto the space
    const p = tilePos(tile);
    await this._tweenCam({ target: p.clone(), dist: 14, pitch: 70 * Math.PI / 180 }, 0.7);
    this.sound.flap({ size: 1, up: false });
    this._flash(true);
    await wait(260);
    // 2) build the stage
    this.stageItems.clear(); this.stageHinges = [];
    this._paintStage(ri);
    const R = rng(tile * 7 + 1); let n = 0;
    if (biome && BIO.pickDress && BIO.buildDressPiece) {
      for (let k = 0; k < 5; k++) {
        const d = BIO.pickDress(biome, R);
        const ang = -0.95 + n * 0.34 + R() * 0.1, rad = 8.4 + R() * 1.4;
        const sc = 0.85 + R() * 0.25;
        const h = BIO.buildDressPiece(this, d.piece, R, { at: new THREE.Vector3(STAGE.x + Math.sin(ang) * rad, 0, STAGE.z - Math.cos(ang) * rad + 1), yaw: -ang * 0.6, scale: sc });
        if (!h) continue;
        h.set(1, 0.15 + n * 0.09); h.onStart = () => this.sound.flap({ size: 0.7, up: true, pan: Math.sin(ang) });
        this.stageItems.add(h.group); this.stageHinges.push(h); n++;
      }
    }
    // The monster of this space is chosen by the game (bestiary.js): its key and builder source come from MONSTER_SOURCE.
    const bkey = biome ? biome.key : REGIONS[ri].key;
    let mon = null, src = null;
    if (monster) { mon = monster.monster; src = MONSTER_SOURCE[mon] || 'monsters'; }
    else if (kind === 'nazgul') { mon = 'nazgul'; src = 'monsters2'; }
    else if (kind === 'doom') { mon = 'eyeofnight'; src = 'bosses'; }
    this.creature = null; this.monster = null;
    if (mon) {
      this.creature = this._stageMonster(mon, src, tile);
    } else {   // a haven or a boon: a friendly hall and lanterns
      const fac = bkey === 'goldriver' ? PC.goldTree : (bkey === 'sky' || bkey === 'hills') ? PC.hall : PC.tower;
      const [pts, paint] = fac(rng(9));
      const m = this.card(pts, paint, { back: 'kraft', seed: 4242 }); m.scale.setScalar(1.3);
      const h = hinge(m, { at: new THREE.Vector3(-2.6, 0, -2), open: 0, size: 1 }); h.update(0); h.set(1, 0.4); this.stageItems.add(h.group); this.stageHinges.push(h);
    }
    // the hero of this player: the race's model, standing on the stage (leans like the board pawn)
    const hero = this.heroFigure(race, color || '#3d6fb4', STAGE_HERO_H); poseFigure(hero);
    const hh = popper(hero, { at: new THREE.Vector3(2.4, 0, 3.0), yaw: -0.15 }); hh.set(1, 0.3);
    this.stageItems.add(hh.group); this.stageHinges.push(hh); this.hero = hh;
    this._monsterTag(mon ? { key: mon, ...(info || fallbackInfo(mon)) } : null);
    // 3) cut to the stage
    this.mode = 'stage'; document.body.classList.add('diving');
    fitShadow(this.lights, STAGE);
    this.cam.target.copy(STAGE).add(new THREE.Vector3(5, 2.5, 0)); this.cam.want.copy(this.cam.target);
    this.cam.dist = 34; this.cam.pitch = 0.42; this.cam.yaw = 0;
    this._snapCam();
    // start from slightly above and settle down (the "dive" continues inside the page)
    this._tweenCam({ target: STAGE.clone().add(new THREE.Vector3(5.2, 2.6, 0)), dist: 33, pitch: 0.4 }, 1.1, { from: { dist: 48, pitch: 1.0 } });
    this._flash(false);
    await wait(700);
  }
  /** The quiz result: good answers fold the danger down, bad ones make it lunge. */
  react(good) {
    this.music?.[good ? 'good' : 'bad']();
    if (!this.creature) { if (this.hero) this._bounce(this.hero.group, 0.6); return; }
    if (good) { this.creature.set(0, 0.1); this.sound.flap({ size: 1, up: false }); this._bounce(this.hero.group, 0.8); }
    else { const g = this.creature.group, z0 = g.position.z; this._anim(0.6, (e) => { g.position.z = z0 + Math.sin(e * Math.PI) * 2.2; g.position.x = -1.2 + Math.sin(e * Math.PI) * 1.4; }); this.sound.flap({ size: 1, up: true }); }
  }
  async surface() {
    this._cancelCamTween();
    this._flash(true); await wait(260);
    for (const h of this.stageHinges || []) h.set(0, 0);
    const tag = document.getElementById('monTag'); if (tag) tag.hidden = true;
    this.mode = 'board'; document.body.classList.remove('diving'); this.cam.dist = this.defaultDist; this.cam.pitch = 52 * Math.PI / 180;
    this.cam.want.copy(this._followTarget(this.active));
    this.cam.target.copy(this.cam.want).add(new THREE.Vector3(0, 0, 4)); this._snapCam();
    this._flash(false); await wait(350);
  }
  celebrate() {
    this.reveal(REGIONS.length - 1); this.fogTarget = REGIONS[REGIONS.length - 1].zEnd - 18;
    for (const it of this.dressing) this._bounce(it.group, 0.4 + Math.random() * 0.6);
  }

  // ---- animation plumbing ---------------------------------------------------------------------------------------
  _flash(on) { const el = document.getElementById('pageflash'); if (el) el.classList.toggle('on', on); }
  _bounce(obj, amp) { const y0 = obj.position.y; this._anim(0.7, (e) => { obj.position.y = y0 + Math.sin(e * Math.PI) * amp; }); }
  _anim(dur, fn) { return new Promise((res) => this.anims.push({ t: 0, dur: dur / SPEED, fn, res })); }
  _tweenCam({ target, dist, pitch }, dur, { from } = {}) {
    dur /= SPEED;
    this._cancelCamTween();
    const t0 = this.cam.target.clone(), d0 = from?.dist ?? this.cam.dist, p0 = from?.pitch ?? this.cam.pitch;
    this.camLock = true;
    return new Promise((res) => {
      const a = { t: 0, dur, res, fn: (e) => { const k = ease(e); this.cam.target.lerpVectors(t0, target, k); this.cam.dist = d0 + (dist - d0) * k; this.cam.pitch = p0 + (pitch - p0) * k; this.cam.want.copy(this.cam.target); if (e >= 1) { this.camLock = false; if (this.camTween === a) this.camTween = null; } } };
      this.camTween = a; this.anims.push(a);
    });
  }
  /** Stop a running camera tween (dive / surface) and resolve its promise so awaited steps do not hang. */
  _cancelCamTween() {
    const a = this.camTween; if (!a) return;
    this.camTween = null; this.anims = this.anims.filter((x) => x !== a); this.camLock = false; a.res();
  }
  _snapCam() { this._placeCam(); }
  _placeCam() {
    const c = this.cam, off = new THREE.Vector3(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)).multiplyScalar(c.dist);
    this.camera.position.copy(c.target).add(off); this.camera.lookAt(c.target);
  }
  _frame() {
    this.clock.update(); const dt = Math.min(0.1, this.clock.getDelta()); this.t += dt;
    for (const h of this.hinges) h.update(dt);
    for (const h of this.stageHinges || []) h.update(dt);
    for (const t of this.tiles) if (t && t.visible && t.userData.anim < 1) {
      t.userData.anim += dt * 2.2; const e = Math.max(0, Math.min(1, t.userData.anim)), m = t.children[0];
      m.rotation.x = -Math.PI / 2 - (1 - ease(e)) * Math.PI; t.position.y = 0.08 + Math.sin(e * Math.PI) * 1.4;
      if (e > 0 && !t.userData.snd) { t.userData.snd = 1; this.sound.flap({ size: 0.4, up: true, distance: 3 }); }
    }
    for (const pw of this.pawns) { if (pw.hop) pw.hop(dt); pw.card.userData.tick?.(dt, this.t); }
    this.anims = this.anims.filter((a) => { a.t += dt; const e = Math.min(1, a.t / a.dur); a.fn(e); if (e >= 1) { a.res(); return false; } return true; });
    if (this.fogTarget != null) this.fog.position.z += (this.fogTarget - this.fog.position.z) * Math.min(1, dt * 1.6);
    for (const c of this.clouds) c.position.y = 2.6 + Math.sin(this.t * 0.8 + c.userData.phase) * 0.25;
    if (this.mode === 'board' && !this.camLock) this.cam.target.lerp(this.cam.want, Math.min(1, dt * 2.5));
    if (this.marker && this.pawns[this.active]) { const p = this.pawns[this.active].group.position; this.marker.position.set(p.x, 0.26, p.z); this.marker.scale.setScalar(1 + Math.sin(this.t * 4) * 0.06); this.marker.visible = this.mode === 'board'; }
    if (this.ringObj && this.ringObj.parent && this.ringObj.parent !== this.scene) this.ringObj.rotation.y = this.t * 1.6;
    this._placeCam();
    if (this.mode === 'board') fitShadow(this.lights, this.cam.target);
    if (this.post) { this.post.focus.copy(this.cam.target); this.post.render(this.t); } else this.renderer.render(this.scene, this.camera);
  }
}
// Debug speed: URL ?speed=N scales waits, tweens, bounces and hops (the ?auto bot defaults to 5 so a whole game fits a test run).
let SPEED = 1;
export function setSpeed(s) { SPEED = Math.min(20, Math.max(0.1, +s || 1)); }
export const wait = (ms) => new Promise((r) => setTimeout(r, ms / SPEED));
