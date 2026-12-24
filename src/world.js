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
import { applyGear, setGearPaper } from './rpg/gear3d.js';
import { buildMonster2, MONSTER2_KEYS, MONSTER2_INFO } from './monsters2.js';
import { buildBoss, BOSS_KEYS, BOSS_INFO } from './bosses.js';
import { buildMonster, MONSTER_KEYS, MONSTER_INFO } from './monsters.js';
import { buildMonster3 } from './monsters3.js';
import { riseUp } from './rise.js';
import { applyMenace } from './menace.js';
import { MONSTER_SOURCE, NAMES } from './bestiary.js';
// Name and blurb of a stage monster that the caller gave no info for (nazgul, the Eye at the doom space): never show the raw key.
const fallbackInfo = (mon) => { const i = MONSTER2_INFO[mon] || MONSTER_INFO[mon] || {}, n = NAMES[mon] || {}; return { vi: i.vi || n.vi || mon, en: i.en || n.en || mon, blurb_vi: i.blurb_vi || '', blurb_en: i.blurb_en || '' }; };
import { currentBoard } from './board.js';
import { Fog, groundBox } from './fog.js';
import * as BD from './board.js';   // LOOPS (return roads of the loop spaces)
import { PaperVfx } from './vfx.js';
import { PerfMonitor } from './perf.js';

const STEP = 3.6;                               // distance between two spaces on a straight run (board.js)
const GROUND_W = 196;                           // printed ground sheet width (x from -98 to 98)
const PAWN_H = 5.0;                             // height of a player's pawn on the board (units): ~66-72 px on a 1280x800 camera
// The figure turns 0.5 rad so its face shows from the camera; a big forward lean would tip the head toward the camera and flatten it.
const PAWN_TURN = 0.5, PAWN_LEAN = 0.12;
const STAGE_HERO_H = 3.0;                       // the pawn on the dive stage
export const tilePos = (id) => { const p = pos2d(id); return new THREE.Vector3(p.x, 0, p.z); };
const STAGE = new THREE.Vector3(420, 0, 0);
/** Signature of the board the world is built for: region keys + layout seed. */
const boardSig = () => { const b = currentBoard(); return b.keys.join(',') + '|' + b.seed + '|' + b.TOTAL; };   // TOTAL: the same seed at another difficulty is another board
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

// Phone default (v10): on a phone with no saved choice the world starts "light": no DOF/AO post pass, 1024 shadow maps, smaller card textures,
// and the pixel ratio capped at 2 (a 3x iPhone would otherwise render 9 px per CSS px). Any explicit choice wins and keeps desktop untouched:
// URL ?lowfx (light), ?fullfx (full), or localStorage 'paperring.lowfx' (written by the HUD fx button / settings; true = light, false = full).
function phoneAutoLite(lowfx) {
  if (lowfx) return false;
  try {
    const d = window.__device?.device || document.documentElement.dataset.device;
    if (d !== 'phone') return false;
    const q = new URLSearchParams(location.search);
    if (q.has('lowfx') || q.has('fullfx')) return false;
    if (localStorage.getItem('paperring.lowfx') !== null) return false;
    return true;
  } catch { return false; }
}

export class World {
  constructor(canvas, { lowfx = false } = {}) {
    const autoLite = phoneAutoLite(lowfx); if (autoLite) lowfx = true;
    this.canvas = canvas; this.lowfx = lowfx; this.autoLite = autoLite;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: lowfx, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, autoLite ? 2 : lowfx ? 1 : 1.75));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = lowfx ? 1.0 : 1.15;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#e9dcc2');
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 900);
    this.paper = paperTextures(r, { color: '#f6efe2', seed: 11 });
    setHeroPaper(this.paper);   // paper heroes (heroes.js) cut from this world's paper textures
    setGearPaper(this.paper);
    this.lights = paperLights(this.scene, { shadowExtent: 34, mapSize: lowfx ? 1024 : 2048, distance: 70 });
    this.baseKeyInt = this.lights.key.intensity;
    if (!lowfx) enableSoftShadows(this.lights.key);
    this.post = lowfx ? null : new PaperPost(r, this.scene, this.camera, { hazeStart: 34, hazeEnd: 82, maxBlur: 9, focusBand: 0.42 });
    this.sound = new PaperSound({ volume: 0.8 });
    try { this.vfx = new PaperVfx(this.scene, { lowfx: this.lowfx }); } catch { this.vfx = null; }
    this.hinges = []; this.anims = []; this.tiles = []; this.dressing = []; this.built = new Set();
    this.pawns = []; this.riders = new Map(); this.revealed = -1; this.mode = 'board'; this.ringObj = null;
    this._via = []; this.active = 0; this.defaultDist = 62;
    this.cam = { target: new THREE.Vector3(0, 0, -10), want: new THREE.Vector3(0, 0, -10), dist: this.defaultDist, pitch: 52 * Math.PI / 180, yaw: 0 };
    this.clock = new THREE.Timer(); this.t = 0;
    this._eye = new THREE.Vector3();
    this._ac = new AbortController();   // every listener of this world hangs on it; dispose() aborts them all
    this.camPan = new THREE.Vector3(); this._panRelease = false; this._lastWant = this.cam.want.clone();
    this.followId = null; this.distGoal = null; this._holdUntil = 0; this._followBack = null; this._pendingRelease = false;   // v11: whose pawn the camera follows (null = the active one), eased zoom, hand-hold window
    this.view = { x: 0, y: 0, s: 1, tx0: 0, ty0: 0, zoom: 1, applied: 0, fit: null };   // phone framing (see _initFraming)
    this._resize(); window.addEventListener('resize', () => this._resize(), { signal: this._ac.signal });
    canvas.addEventListener('wheel', (e) => { if (this.mode === 'board') { const [lo, hi] = this._distRange(); this.distGoal = null; this._hold(); this.cam.dist = THREE.MathUtils.clamp(this.cam.dist + e.deltaY * 0.03, lo, hi); e.preventDefault(); } }, { passive: false, signal: this._ac.signal });
    this._initTouchCam(); this._initFraming();
    this.boardSig = boardSig();
    const fq = new URLSearchParams(location.search); this.fogSteps = fq.has('fog') ? Math.max(0, Math.min(99, Math.floor(+fq.get('fog') || 0))) : 3;   // how many spaces ahead a pawn sees (?fog=N)
    this._buildGround(); this.fog = new Fog(this, this.fogSteps); this.fog.rebuild(); this._buildStage();
    this.perf = new PerfMonitor(this);   // F8 / ?fps overlay and automatic quality steps (perf.js)
    this.renderer.setAnimationLoop(() => this._frame());
  }
  _resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    // A narrow (phone portrait) viewport sees much less across the road at the same distance, so pull the board camera back.
    this.fitK = Math.min(2.1, Math.max(1, 1.15 / this.camera.aspect));
    this.defaultDist = Math.round(62 * this.fitK);
    if (this.cam && this.mode === 'board' && !this.camLock) { this.cam.dist = this.defaultDist; this.distGoal = null; }
    // PaperPost.setSize takes CSS pixels and multiplies by the pixel ratio itself (passing w * pr here made its targets pr squared)
    if (this.post) { this.post.setSize(w, h); this.perf?.reapply?.(); }
    if (this.view) { this.view.applied = NaN; this._measureFraming?.(); }   // re-apply the framing offset for the new size
  }
  // ---- camera input and framing: local to each machine (never part of WORLD_METHODS, never broadcast online) --------------------
  _distRange() { return [40, Math.max(170, Math.round(this.defaultDist * 1.35))]; }
  /** The viewer is moving the camera by hand: for a few seconds the automatic follow leaves the pan and the zoom alone (setActive, dive and surface still take over). */
  _hold() { this._holdUntil = performance.now() + 4000; }
  /** Ease the camera distance to `d` (no camLock, so a swipe or a pinch still works). */
  _easeDist(d) { this.distGoal = d; }
  /** Touch: pinch = zoom (same limits as the wheel), one finger drag (> 8 px) = pan the view (eases back when the pawn moves),
   *  double tap = back to the default frame. Mouse is left to the wheel as before. Only active in 'board' mode. */
  _initTouchCam() {
    const cv = this.canvas, sig = { signal: this._ac.signal }, ptrs = new Map(), DRAG = 8;
    let g = null, lastTap = null;
    cv.style.touchAction = 'none';
    const live = () => this.mode === 'board' && !this.camLock;
    const pair = () => { const [a, b] = [...ptrs.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    const resetFrame = () => { this._panRelease = true; this._holdUntil = 0; this.distGoal = null; this.cam.dist = this.defaultDist; this.cam.yaw = 0; this.cam.pitch = 52 * Math.PI / 180; };
    cv.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { cv.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
      if (ptrs.size === 1) g = { t0: performance.now(), sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, pinch: false };
      else if (ptrs.size === 2) { const p = pair(); g = { pinch: true, moved: true, d0: p.d, dist0: this.cam.dist }; this._panRelease = false; }
    }, sig);
    cv.addEventListener('pointermove', (e) => {
      const p0 = ptrs.get(e.pointerId); if (!p0 || !g) return;
      p0.x = e.clientX; p0.y = e.clientY;
      if (!live()) return;
      if (g.pinch) {
        if (ptrs.size < 2) return;
        const [lo, hi] = this._distRange();
        this.distGoal = null; this._hold(); this.cam.dist = THREE.MathUtils.clamp(g.dist0 * g.d0 / pair().d, lo, hi);
        return;
      }
      if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < DRAG) return;
      g.moved = true; this._panRelease = false; this._hold();
      const dx = e.clientX - g.lx, dy = e.clientY - g.ly; g.lx = e.clientX; g.ly = e.clientY;
      const c = this.cam, h = cv.clientHeight || 1, s = 2 * c.dist * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / h;
      const sinP = Math.max(0.35, Math.sin(c.pitch));
      // content follows the finger: finger right -> view moves left; finger down -> view moves forward (away from the camera)
      this.camPan.x += -Math.cos(c.yaw) * dx * s - Math.sin(c.yaw) * dy * s / sinP;
      this.camPan.z += Math.sin(c.yaw) * dx * s - Math.cos(c.yaw) * dy * s / sinP;
      if (this.camPan.length() > 90) this.camPan.setLength(90);
    }, sig);
    const up = (e) => {
      const had = ptrs.delete(e.pointerId); if (!had) return;
      try { cv.releasePointerCapture(e.pointerId); } catch { /* already released */ }
      if (e.type === 'pointerup' && g && !g.pinch && !g.moved && live()) {   // a tap: two within 350 ms and 30 px = reset
        const now = performance.now();
        if (lastTap && now - lastTap.t < 350 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) { resetFrame(); lastTap = null; }
        else lastTap = { t: now, x: e.clientX, y: e.clientY };
      }
      if (ptrs.size === 0) g = null;
      else if (ptrs.size === 1) { const [p] = [...ptrs.values()]; g = { t0: performance.now(), sx: p.x, sy: p.y, lx: p.x, ly: p.y, moved: true, pinch: false }; }   // finger left over after a pinch: pan only, no tap
    };
    cv.addEventListener('pointerup', up, sig); cv.addEventListener('pointercancel', up, sig);
  }
  /** Phones: the panel (bottom sheet in portrait, side panel in landscape) and the HUD card cover part of the canvas. The stage
   *  (monster and hero) and the fork view are fitted into what stays free, with camera.setViewOffset only (a 2D scale and shift,
   *  the camera pose is untouched). The other board views are only shifted toward the free part. Desktop and tablet: nothing. */
  _initFraming() {
    const sig = { signal: this._ac.signal }, measure = () => this._measureFraming();
    const panel = document.getElementById('panel');
    if (panel) {
      this._mo = new MutationObserver(measure); this._mo.observe(panel, { attributes: true, attributeFilter: ['class', 'style'] });
      if (window.ResizeObserver) { this._ro = new ResizeObserver(measure); this._ro.observe(panel); }
    }
    window.addEventListener('paperring:device', measure, sig); window.addEventListener('resize', measure, sig);
    window.addEventListener('orientationchange', measure, sig);
    window.visualViewport?.addEventListener('resize', measure, sig);
    this._measureFraming();
  }
  _measureFraming() {
    const v = this.view; if (!v) return;
    const d = window.__device || {}, panel = document.getElementById('panel');
    const H = this.canvas.clientHeight || window.innerHeight || 1, W = this.canvas.clientWidth || window.innerWidth || 1;
    v.ty0 = 0; v.tx0 = 0;
    const prev = v.fit; v.fit = null;
    if (d.device !== 'phone') return;
    const open = !!panel && panel.classList.contains('open'), land = d.orient === 'landscape', stage = this.mode === 'stage';
    const chip = document.querySelector('#hud .top .chip'), hb = Math.max(0, chip ? chip.getBoundingClientRect().bottom : 0);
    if (stage || (open && this.focus)) {
      const r = { x0: 8, x1: W - 8, y0: hb + 6, y1: H - 8 };   // free rectangle: under the HUD card, beside / above the real panel
      if (open) { if (land) r.x1 = panel.offsetLeft - 2; else r.y1 = panel.offsetTop - 6; }   // offset*: the layout box, so the slide-in transform does not count
      r.x1 = Math.max(r.x1, r.x0 + W * 0.3); r.y1 = Math.max(r.y1, r.y0 + 80);
      const fit = this._fitView(stage ? this._stagePose() : this._forkPose(), stage ? this._stagePoints() : this._forkPoints(), r, W, H);
      // a page a few pixels taller or shorter must not move the picture
      v.fit = prev && fit && Math.abs(prev.s - fit.s) < 0.04 && Math.hypot(prev.x - fit.x, prev.y - fit.y) < 14 ? prev : fit;
      return;
    }
    if (!open) return;
    // any other board view under a panel: shift the frame so the pawn sits in the middle of what stays visible
    if (land) v.tx0 = Math.max(0, Math.min(W * 0.4, W / 2 - Math.max(W * 0.3, Math.min(W, panel.offsetLeft)) / 2));
    else v.ty0 = Math.max(0, Math.min(H * 0.32, H / 2 - (hb + Math.max(hb + H * 0.16, Math.min(H, panel.offsetTop))) / 2));
  }
  /** Where the camera will rest on the stage (same numbers as dive()). */
  _stagePose() { return { target: STAGE.clone().add(new THREE.Vector3((this._diveShiftX ?? this._stageShiftX()) + 0.2, 2.6, 0)), dist: 33, pitch: 0.4, yaw: 0 }; }   // the shift of this dive: the phone may be rotated afterwards
  _forkPose() { return { target: this.cam.want.clone(), dist: this.distGoal ?? this.cam.dist, pitch: this.cam.pitch, yaw: this.cam.yaw }; }
  /** The standing boxes of the monster (or hall) and the hero, noted by dive() before they unfold. */
  _stagePoints() {
    const pts = [];
    for (const b of this._stageBoxes || []) for (const dx of [-b.w / 2, b.w / 2]) for (const y of [0, b.h]) pts.push(new THREE.Vector3(STAGE.x + b.x + dx, STAGE.y + y, STAGE.z + b.z));
    return pts;
  }
  _forkPoints() {
    const pts = [];
    for (const id of this.focus?.ids || []) { const p = tilePos(id); for (const dx of [-1.4, 1.4]) for (const dz of [-1.4, 1.4]) pts.push(new THREE.Vector3(p.x + dx, p.y, p.z + dz)); }
    return pts;
  }
  /** View offset {s, x, y} (screen = s * point - (x, y)) that puts the projection of `pts` in the middle of rectangle `r`, as large as it fits. */
  _fitView(pose, pts, r, W, H) {
    if (!pts.length) return null;
    const cam = this.camera.clone(); cam.clearViewOffset();
    cam.position.set(Math.sin(pose.yaw) * Math.cos(pose.pitch), Math.sin(pose.pitch), Math.cos(pose.yaw) * Math.cos(pose.pitch)).multiplyScalar(pose.dist).add(pose.target);
    cam.lookAt(pose.target); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { const n = p.clone().project(cam), x = (n.x + 1) / 2 * W, y = (1 - n.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (!(x1 > x0 && y1 > y0)) return null;
    const s = THREE.MathUtils.clamp(0.96 * Math.min((r.x1 - r.x0) / (x1 - x0), (r.y1 - r.y0) / (y1 - y0)), this.mode === 'stage' ? 0.45 : 0.75, 1.7);
    return { s, x: s * (x0 + x1) / 2 - (r.x0 + r.x1) / 2, y: s * (y0 + y1) / 2 - (r.y0 + r.y1) / 2 };
  }
  card(pts, paint, opts = {}) { return makeCard(pts, { paint, paper: this.paper, pxPerUnit: this.lowfx ? 36 : 52, ...opts }); }
  cross(pts, paint, opts = {}) { return crossCard(pts, { paint, paper: this.paper, pxPerUnit: this.lowfx ? 36 : 52, ...opts }); }

  // ---- ground: one printed sheet, one biome band per region, roads drawn as smooth ribbons along every edge --------
  _buildGround() {
    const { W, Z0, Z1 } = groundBox(), H = Z0 - Z1, ppu = this.lowfx ? 4 : 6;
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

  // ---- fog: see fog.js (mist mask over the ground, hidden spaces, paper clouds) ------------------------------------------

  /** Build the world for the current board (board.js setBoard) when it differs from the one on screen: new ground,
   *  tiles and dressing are made lazily by reveal(). Returns true when it rebuilt. Pawns, riders and the ring are cleared. */
  resetBoard() {
    const sig = boardSig(); if (sig === this.boardSig) {   // same map again: only the fog starts over (and, when pawns already stand on it, the spaces they see are drawn again at once)
      this.fog.reset(); this.pawns.forEach((p) => { p.group.visible = true; });
      if (this.pawns.length) { try { this.fog.update(true); } catch (e) { console.error('fog.update after reset', e); } }
      return false;
    }
    this.boardSig = sig;
    for (const t of this.tiles) if (t) { this.scene.remove(t); this._disposeTree(t); }
    for (const it of this.dressing) { this.scene.remove(it.group); this._disposeTree(it.group); }
    for (const h of this.riders.values()) this.scene.remove(h.group);
    for (const pw of this.pawns) this.scene.remove(pw.group);
    if (this.groundMesh) { this.scene.remove(this.groundMesh); this.groundMesh.geometry.dispose(); this.groundMesh = null; }
    if (this.ringObj?.parent) this.ringObj.parent.remove(this.ringObj);
    this.tiles = []; this.dressing = []; this.hinges = []; this.built = new Set(); this._tileMats = {};
    this.riders = new Map(); this.pawns = []; this.revealed = -1; this.focus = null; this._via = []; this._camReset?.();
    this._buildGround(); this.fog.reset(); this.vfxClear();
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
    // Tile prints owned by this region (its own fork signposts and its path tiles) are freed with the tiles; the ones every region shares stay.
    const mine = new Set(reg.nodes.filter((id) => forkAt(id)).map((id) => 'f' + id));
    for (const k of Object.keys(this._tileMats || {})) { const p = k.split('|'); if ((p[3] && mine.has(p[3])) || (p[0] === 'path' && p[2] === String(ri))) { const m = this._tileMats[k]; delete this._tileMats[k]; this._ownMats = this._ownMats || []; this._ownMats.push(...(Array.isArray(m) ? m : [m])); } }
    const keep = new Set(); for (const m of Object.values(this._tileMats || {})) for (const x of (Array.isArray(m) ? m : [m])) if (x) keep.add(x);
    for (const id of reg.nodes) {
      const t = this.tiles[id]; if (!t) continue;
      this.scene.remove(t); this._disposeTree(t, keep); this.tiles[id] = null;
    }
    this._ownMats = null;
    const gone = new Set();
    this.dressing = this.dressing.filter((it) => {
      if (it.region !== ri) return true;
      this.scene.remove(it.group); this._disposeTree(it.group); gone.add(it.h); return false;
    });
    if (gone.size) this.hinges = this.hinges.filter((h) => !gone.has(h));
    this.built.delete(ri); this.fog?.forgetRegion(ri);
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
      P.draw((g) => { g.strokeStyle = shade(base, -0.35); g.lineWidth = 0.05; g.beginPath(); if (g.roundRect) g.roundRect(-1.17, 0.18, 2.34, 2.34, 0.22); else g.rect(-1.17, 0.18, 2.34, 2.34); g.stroke(); });   // roundRect: Safari 16+, Chrome 99+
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
  /** Sync the fog with the pawns (API kept from the region-based version: n = region index, clamped; instant = no animation).
   *  Only spaces within fogSteps of a pawn, plus the ones seen before, are drawn (fog.js). */
  reveal(n, instant = false) {
    const r = Math.max(0, Math.min(REGIONS.length - 1, Math.floor(n)));
    this.revealed = Math.max(this.revealed, r);
    if (!this.pawns.length) { if (this.fog.biomeR < 0) { this.fog.biomeR = r; this._applyBiome(r); } return; }
    try { this.fog.update(instant); } catch (e) { console.error('fog.update in reveal', e); }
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
    const o = { id: k, group: g, card: fig, hero: fig, tile: player.pos ?? START, hop: null, fallen: false };
    g.position.copy(this._slot(o.tile, k, n));
    return o;
  }
  setPlayers(players) {
    for (const p of this.pawns) { applyGear(p.hero, {}); this.scene.remove(p.group); }
    this.pawns = players.map((pl, i) => this.makePawn({ ...pl, id: pl.id ?? i, n: players.length }));
    this._via = players.map(() => ({}));
    try { this.fog.seedPaths(players); this.fog.update(true); } catch (e) { console.error('fog.update in setPlayers', e); }   // a resumed game: the road already walked is known (one broken space must not stop start())
    if (!this.marker) {
      const geo = new THREE.RingGeometry(0.95, 1.25, 40); geo.rotateX(-Math.PI / 2);
      this.marker = new THREE.Mesh(geo, paperMaterial({ color: '#fff3c4', emissive: '#ffd26a', emissiveIntensity: 0.6 })); this.marker.position.y = 0.26; this.scene.add(this.marker);
    }
  }
  setGear(pid, equip) {
    const pawn = this.pawns[pid];
    if (pawn) applyGear(pawn.hero || pawn.card, equip || {});
  }
  /** The pawn of a fallen player becomes a paper gravestone lying flat, on the same space. */
  markFallen(pid) {
    const pw = this.pawns[pid]; if (!pw || pw.fallen) return;
    pw.fallen = true; pw.hop = null;
    pw.hero?.userData.setFallen?.(true);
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
  /** The pawn the camera looks at: the one that is walking right now (a swapped or pulled companion), else the player whose turn it is. */
  _camPawn() { return this.followId ?? this.active; }
  /** A pawn starts to walk on the board: the camera goes with it (and a fork view eases back to the normal distance). */
  _camStart(k) {
    if (this.mode !== 'board') return;
    clearTimeout(this._followBack); this._followBack = null;
    if (this.focus) { this.focus = null; this._easeDist(this.defaultDist); this.view.fit = null; }
    this.followId = k === this.active ? null : k;
  }
  /** The walk is over: a pawn that was not the active one is left alone for a moment, then the camera returns to the player whose turn it is. */
  _camEnd(k) {
    if (this.followId !== k) return;
    clearTimeout(this._followBack);
    this._followBack = setTimeout(() => { this._followBack = null; if (this.followId === k) { this.followId = null; this._panRelease = true; if (this.pawns[this.active]) this.cam.want.copy(this._followTarget(this.active)); } }, 750 / SPEED);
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
    // frame the fork and the branches as far as they are SEEN: hidden spaces never widen the view (fog.js)
    const seen = new Set([f.id]), q = [f.id];
    for (let h = 0; h < q.length; h++) {
      for (const nx of NODES[q[h]].next) {
        if (seen.has(nx) || !this.fog.seen.has(nx)) continue;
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
    this.followId = null; this._holdUntil = 0; this._panRelease = true;
    this._easeDist(THREE.MathUtils.clamp((40 + span * 1.25) * (this.fitK || 1), 54, 260));
    this.focus = { id: f.id, ids }; this._measureFraming();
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
    this.active = k; this.fog.syncPawns();
    this.followId = null; this._holdUntil = 0; this._followBack = null;   // a new turn always takes the camera back from the viewer's hand
    if (this.mode === 'board') {
      this._easeDist(this.defaultDist); this.focus = null; this._panRelease = true; this.view.fit = null;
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
    this._camStart(k);
    return new Promise((res) => {
      const pts = path.map((i) => this._slot(i, k, count)); let seg = 0, t = 0; let from = pw.group.position.clone();
      pw.hop = (dt) => {
        t += dt * SPEED / 0.32; const a = pts[seg];
        const e = Math.min(1, t); pw.group.position.lerpVectors(from, a, e); pw.group.position.y = a.y + Math.sin(e * Math.PI) * 1.1 + this.fog.lift(seg ? path[seg - 1] : pw.tile, path[seg], e);
        pw.card.rotation.y = Math.sin(e * Math.PI) * 0.25;
        pw.card.userData.hop?.(e);
        if (t >= 1) { this.sound.step({ surface: 'path', foot: seg % 2, distance: 1 }); from = a.clone(); t = 0; seg++; pw.tile = path[seg - 1]; this.fog.update(); if (k === this._camPawn()) this.cam.want.copy(this._followTarget(k)); if (seg >= pts.length) { pw.hop = null; pw.card.rotation.y = 0; pw.card.userData.hop?.(null); this._camEnd(k); res(); } }
      };
    });
  }

  /** A loop space (it looked like any road): the pawn stepped on it, so paper clouds whirl up round it with a curled arrow, it
   *  lifts and spins, flies back along the return road (board.js LOOPS, else a straight arc) and lands on `toId` (the fork it
   *  came from) leaving an ink stamp. Resolves when it has landed; pw.tile = toId. Rules/main move the state (R.applyMove). */
  async loopBack(k, fromId, toId) {
    const pw = this.pawns[k]; if (!pw) return;
    const a = tilePos(fromId), b = tilePos(toId), lp = (BD.LOOPS || []).find((l) => l.from === fromId);
    const route = lp && lp.points && lp.points.length > 1 ? lp.points.map(([x, z]) => new THREE.Vector3(x, 0, z)) : [a.clone(), b.clone()];
    route[0] = a.clone(); route[route.length - 1] = b.clone();
    const len = [0]; for (let i = 1; i < route.length; i++) len.push(len[i - 1] + route[i].distanceTo(route[i - 1]));
    const at = (u) => { const d = u * len[len.length - 1]; let i = 1; while (i < len.length - 1 && len[i] < d) i++; const t = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); return route[i - 1].clone().lerp(route[i], Math.max(0, Math.min(1, t))); };
    pw.group.visible = true; pw.hop = null; this._camStart(k);
    if (!this._swirl) {
      const cl = [];
      for (let i = 0; i < 6; i++) { const [cp, paint] = PC.cloud(rng(60 + i), { w: 3.4, h: 1.7 }); cl.push(this.card(cp, paint, { back: 'mirror', seed: 60 + i, effects: 0, pxPerUnit: 28 })); }
      const pts = [], R0 = 1.7, R1 = 1.25;   // a curled arrow: a ring open at one side with an arrowhead
      for (let i = 0; i <= 14; i++) { const t = 0.4 + i * 0.36; pts.push([Math.cos(t) * R0, Math.sin(t) * R0]); }
      const te = 0.4 + 14 * 0.36; pts.push([Math.cos(te + 0.05) * 2.3, Math.sin(te + 0.05) * 2.3], [Math.cos(te + 0.55) * 1.48, Math.sin(te + 0.55) * 1.48], [Math.cos(te - 0.1) * 0.75, Math.sin(te - 0.1) * 0.75]);
      for (let i = 14; i >= 0; i--) { const t = 0.4 + i * 0.36; pts.push([Math.cos(t) * R1, Math.sin(t) * R1]); }
      const arrow = this.card(pts, (P) => { P.gradient('#f3e4c0', '#dcc592', 0.3); P.draw((g) => { g.strokeStyle = '#3a291c'; g.lineWidth = 0.06; g.setLineDash([0.25, 0.2]); g.beginPath(); g.arc(0, 1.5, 1.45, 0.4, 5.3); g.stroke(); }); }, { back: 'kraft', seed: 77, effects: 0, folds: [] });
      this._swirl = { cl, arrow };
    }
    const sw = new THREE.Group(); sw.position.copy(a); this.scene.add(sw);
    const clouds = this._swirl.cl.map((m) => { const c = m.clone(); sw.add(c); return c; });
    const arrow = this._swirl.arrow.clone(); arrow.rotation.x = -Math.PI / 2; sw.add(arrow);
    const base = this._slot(fromId, k, this.pawns.length), home = this._slot(toId, k, this.pawns.length);
    this.sound.flap({ size: 1, up: true }); this.music?.shadowUp?.();
    // 1) the whirl: clouds spiral up round the pawn, the arrow turns above it, the pawn lifts and spins
    await this._anim(0.95, (e) => {
      const a0 = e * 11, r = 0.8 + 2.2 * Math.sin(e * Math.PI) + e * 0.6, sc = Math.sin(Math.min(1, e * 1.15) * Math.PI * 0.9) + 0.15;
      clouds.forEach((c, i) => { const an = a0 + i * 1.047; c.position.set(Math.cos(an) * r, 0.8 + e * 3.2 + (i % 2) * 0.5, Math.sin(an) * r); c.rotation.y = -an + Math.PI / 2; c.scale.setScalar(Math.max(0.05, sc)); });
      arrow.position.y = 2.8 + e * 3; arrow.rotation.z = -e * 9; arrow.scale.setScalar(0.5 + e * 0.7);
      pw.group.position.set(base.x, base.y + ease(e) * 3.2, base.z); pw.group.rotation.y = e * Math.PI * 4;
    });
    this.scene.remove(sw);
    // 2) back along the return road, high above the mist
    const dur = Math.max(1.0, Math.min(2.6, len[len.length - 1] / 28));
    this.sound.flap({ size: 0.9, up: true });
    await this._anim(dur, (e) => {
      const p = at(ease(e)); p.y = base.y + 3.2 + Math.sin(e * Math.PI) * 4.5 - e * 3.0;
      pw.group.position.copy(p); pw.group.rotation.y = e * Math.PI * 2;
      if (k === this._camPawn() && this.mode === 'board') this.cam.want.set(p.x, 0, p.z - 3);
    });
    // 3) set down on the old space; an ink stamp blots the paper
    pw.group.position.set(home.x, home.y, home.z); pw.group.rotation.y = 0; pw.tile = toId;
    const ink = new THREE.Mesh(new THREE.RingGeometry(0.2, 1.9, 36), new THREE.MeshBasicMaterial({ color: '#3a291c', transparent: true, opacity: 0.55, depthWrite: false }));
    ink.rotation.x = -Math.PI / 2; ink.position.set(home.x, 0.3, home.z); this.scene.add(ink);
    this.sound.step({ surface: 'path', foot: 0, distance: 1 }); this._bounce(pw.group, 0.5);
    this._anim(1.1, (e) => { ink.scale.setScalar(0.5 + e); ink.material.opacity = 0.55 * (1 - e); if (e >= 1) { this.scene.remove(ink); ink.geometry.dispose(); ink.material.dispose(); } });
    this.fog.update(); if (k === this._camPawn()) this.cam.want.copy(this._followTarget(k));
    await wait(450);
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
  _stageMonster(key, src, tile, kind = '') {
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
    const m = applyMenace(this, a, { key, boss: src === 'bosses', kind });   // menace.js: bigger, glowing eyes, shadow, attack/cower
    const k = m ? m.base.s * m.mult : 0;
    this._stageBoxes.push({ x: at.x, z: at.z, w: m ? m.W * k : 5, h: m ? m.Hh * k : 5 });
    return a;
  }
  /** Size of a standing stage figure (before it is wrapped in its unfolding hinge), for the phone framing. */
  _noteStageBox(obj, x, z) {
    obj.updateMatrixWorld(true);
    const s = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
    this._stageBoxes.push({ x, z, w: s.x || 2, h: s.y || 3 });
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
    this._cancelCamTween(); this._camReset();
    const ri = regionAt(tile), key = REGIONS[ri].key, biome = biomeFor(ri);
    // 1) swoop down onto the space
    const p = tilePos(tile);
    await this._tweenCam({ target: p.clone(), dist: 14, pitch: 70 * Math.PI / 180 }, 0.7);
    this.sound.flap({ size: 1, up: false });
    this._flash(true);
    await wait(260);
    // 2) build the stage. The last stage is freed first: its monster, hero and dressing are fresh canvas textures and
    //    geometries every dive, and clear() alone left them in GPU memory for the rest of the game (bản 11).
    for (const c of [...this.stageItems.children]) this._disposeTree(c);
    this.stageItems.clear(); this.stageHinges = []; this._stageBoxes = [];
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
      this.creature = this._stageMonster(mon, src, tile, kind);
    } else {   // a haven or a boon: a friendly hall and lanterns
      const fac = bkey === 'goldriver' ? PC.goldTree : (bkey === 'sky' || bkey === 'hills') ? PC.hall : PC.tower;
      const [pts, paint] = fac(rng(9));
      const m = this.card(pts, paint, { back: 'kraft', seed: 4242 }); m.scale.setScalar(1.3);
      this._noteStageBox(m, -2.6, -2);
      const h = hinge(m, { at: new THREE.Vector3(-2.6, 0, -2), open: 0, size: 1 }); h.update(0); h.set(1, 0.4); this.stageItems.add(h.group); this.stageHinges.push(h);
    }
    // the hero of this player: the race's model, standing on the stage (leans like the board pawn)
    const hero = this.heroFigure(race, color || '#3d6fb4', STAGE_HERO_H); poseFigure(hero);
    this._noteStageBox(hero, 2.4, 3.0);
    const hh = popper(hero, { at: new THREE.Vector3(2.4, 0, 3.0), yaw: -0.15 }); hh.set(1, 0.3);
    this.stageItems.add(hh.group); this.stageHinges.push(hh); this.hero = hh;
    this._monsterTag(mon ? { key: mon, ...(info || fallbackInfo(mon)) } : null);
    // 3) cut to the stage
    this._diveShiftX = this._stageShiftX(); this.mode = 'stage'; document.body.classList.add('diving'); this.view.fit = null; this._measureFraming(); this.view.snap = true;
    fitShadow(this.lights, STAGE);
    this.cam.target.copy(STAGE).add(new THREE.Vector3(this._stageShiftX(), 2.5, 0)); this.cam.want.copy(this.cam.target);
    this.cam.dist = 34; this.cam.pitch = 0.42; this.cam.yaw = 0;
    this._snapCam();
    // start from slightly above and settle down (the "dive" continues inside the page)
    this._tweenCam({ target: STAGE.clone().add(new THREE.Vector3(this._stageShiftX() + 0.2, 2.6, 0)), dist: 33, pitch: 0.4 }, 1.1, { from: { dist: 48, pitch: 1.0 } });
    this._flash(false);
    await wait(700);
  }
  /** The quiz result: good answers fold the danger down, bad ones make it lunge. */
  react(good) {
    this.music?.[good ? 'good' : 'bad']();
    if (!this.creature) { if (this.hero) this._bounce(this.hero.group, 0.6); return; }
    const men = this.creature.menace;   // menace.js: right answer = cower, wrong answer = lunge at the hero
    if (men) {
      if (good) { men.cower(); this.sound.flap({ size: 1, up: false }); this._bounce(this.hero.group, 0.8); }
      else { men.attack(this.hero?.group); this.sound.flap({ size: 1, up: true }); }
      return;
    }
    if (good) { this.creature.set(0, 0.1); this.sound.flap({ size: 1, up: false }); this._bounce(this.hero.group, 0.8); }
    else { const g = this.creature.group, z0 = g.position.z; this._anim(0.6, (e) => { g.position.z = z0 + Math.sin(e * Math.PI) * 2.2; g.position.x = -1.2 + Math.sin(e * Math.PI) * 1.4; }); this.sound.flap({ size: 1, up: true }); }
  }
  /** Cut-scenes and stage changes take the camera from the viewer's hand and from any follow. */
  _camReset() { clearTimeout(this._followBack); this._followBack = null; this.followId = null; this.distGoal = null; this._holdUntil = 0; this._pendingRelease = false; this.focus = null; }
  /** soft: only leave the stage when this machine is still on it (a guest that came back in the middle of an event). */
  async surface(opts) {
    if (opts?.soft && this.mode === 'board') return;
    this._cancelCamTween(); this._camReset();
    this._flash(true); await wait(260);
    for (const h of this.stageHinges || []) h.set(0, 0);
    const tag = document.getElementById('monTag'); if (tag) tag.hidden = true;
    this.mode = 'board'; document.body.classList.remove('diving'); this.camPan.set(0, 0, 0); this.view.fit = null; this._measureFraming(); this.view.snap = true; this.cam.dist = this.defaultDist; this.cam.pitch = 52 * Math.PI / 180;
    this.cam.want.copy(this._followTarget(this.active));
    this.cam.target.copy(this.cam.want).add(new THREE.Vector3(0, 0, 4)); this._snapCam();
    this._flash(false); await wait(350);
  }
  celebrate() {
    this.fog.revealAll();   // the mist lifts over the whole board
    for (const it of this.dressing) this._bounce(it.group, 0.4 + Math.random() * 0.6);
    const at = this.pawns[this.active]?.group?.position || (NODES[LAST] ? tilePos(LAST) : { x: 0, y: 0, z: 0 });
    this.vfx?.celebrate(at);
  }
  // ---- PaperVfx helpers (accept a board nodeId number or a {x,y,z}/THREE.Vector3 position) ----------------------
  _vfxPos(posOrNode) {
    if (typeof posOrNode === 'number') {
      if (this.tiles?.[posOrNode]?.position) return this.tiles[posOrNode].position;
      try { if (NODES[posOrNode]) return tilePos(posOrNode); } catch {}
      return { x: 0, y: 0, z: 0 };
    }
    if (posOrNode && typeof posOrNode === 'object') return posOrNode;
    return { x: 0, y: 0, z: 0 };
  }
  vfxBurst(posOrNode, opts) { this.vfx?.burst(this._vfxPos(posOrNode), opts); }
  vfxSigil(posOrNode, opts) { this.vfx?.showSigil(this._vfxPos(posOrNode), opts); }
  vfxBoss(posOrNode, opts) { this.vfx?.showBossVortex(this._vfxPos(posOrNode), opts); }
  vfxCelebrate(posOrNode, opts) { this.vfx?.celebrate(this._vfxPos(posOrNode), opts); }
  vfxClear() { this.vfx?.hideSigil(); this.vfx?.hideBossVortex(); }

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
    const c = this.cam, stage = this.mode === 'stage';
    const off = new THREE.Vector3(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)).multiplyScalar(c.dist * (stage ? this.view.zoom : 1));
    const eye = this._eye.copy(c.target); if (this.mode === 'board') eye.add(this.camPan);   // touch pan only moves the board view
    this.camera.position.copy(eye).add(off); this.camera.lookAt(eye);
    const sh = this.camShake; if (sh && this.t < sh.until) { const k = (sh.until - this.t) / sh.dur; this.camera.position.x += (Math.random() - 0.5) * 2 * sh.amp * k; this.camera.position.y += (Math.random() - 0.5) * 2 * sh.amp * k; }   // menace.js rung
  }
  /** Wide screens keep the stage to the left of the side panel (target 5 units right of the stage centre); a portrait screen has the
   *  sheet underneath instead, so the monster and the hero are centred sideways. */
  _stageShiftX() { const d = window.__device; return d && d.device === 'phone' && d.orient === 'portrait' ? 0 : 5; }
  /** Per frame: ease the phone-portrait framing (view offset + stage back-off) and let the touch pan drift back once the followed pawn moves. */
  _stepFraming(dt) {
    const v = this.view, k = Math.min(1, dt * 7), cine = this.mode === 'cine';
    const ty = cine ? 0 : v.ty0;
    // stage back-off for narrow screens (a tablet or a narrow window): the monster at one side and the hero at the other would be cut. Phones fit them exactly instead.
    const asp = this.camera.aspect, wide = asp < 1 ? Math.min(1.9, 0.85 / asp) : 1;
    const fit = cine ? null : v.fit;
    const tz = this.mode === 'stage' && !fit ? wide : 1;
    const tx = fit ? fit.x : cine || this.mode === 'stage' ? 0 : (v.tx0 || 0), tyy = fit ? fit.y : ty, ts = fit ? fit.s : 1;
    const snap = v.snap; v.snap = false;   // behind the page flash (dive, surface) there is nothing to animate
    v.y += (tyy - v.y) * k; if (snap || Math.abs(v.y - tyy) < 0.3) v.y = tyy;
    v.x += (tx - v.x) * k; if (snap || Math.abs(v.x - tx) < 0.3) v.x = tx;
    v.s += (ts - v.s) * k; if (snap || Math.abs(v.s - ts) < 0.002) v.s = ts;
    v.zoom += (tz - v.zoom) * k; if (snap || Math.abs(v.zoom - tz) < 0.003) v.zoom = tz;
    if (v.y !== v.applied || v.x !== v.appliedX || v.s !== v.appliedS) {
      v.applied = v.y; v.appliedX = v.x; v.appliedS = v.s;
      const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
      if (v.y === 0 && v.x === 0 && v.s === 1) this.camera.clearViewOffset(); else this.camera.setViewOffset(w * v.s, h * v.s, v.x, v.y, w, h);
    }
    // the pawn moved (the follow target jumped): release the manual pan smoothly
    const held = performance.now() < this._holdUntil;   // the viewer touched the camera a moment ago: leave the pan alone
    if (this.cam.want.distanceToSquared(this._lastWant) > 0.16) { this._lastWant.copy(this.cam.want); if (this.mode === 'board') { if (held) this._pendingRelease = true; else this._panRelease = true; } }
    else if (this._pendingRelease && !held) { this._pendingRelease = false; this._panRelease = true; }
    if (this._panRelease) { this.camPan.lerp(this._zero ||= new THREE.Vector3(), Math.min(1, dt * 2.5)); if (this.camPan.lengthSq() < 0.0025) { this.camPan.set(0, 0, 0); this._panRelease = false; } }
  }
  /** Remove every listener and observer this world installed (the game itself never disposes the world; tests and tools may). */
  dispose() {
    this._ac?.abort(); this._mo?.disconnect(); this._ro?.disconnect();
    this.renderer.setAnimationLoop(null);
  }
  _frame() {
    this.perf?.beginFrame();
    this.clock.update(); const dt = Math.min(0.1, this.clock.getDelta()); this.t += dt;
    for (const h of this.hinges) h.update(dt);
    for (const h of this.stageHinges || []) h.update(dt);
    for (const t of this.tiles) if (t && t.visible && t.userData.anim < 1) {
      t.userData.anim += dt * 2.2; const e = Math.max(0, Math.min(1, t.userData.anim)), m = t.children[0];
      m.rotation.x = -Math.PI / 2 - (1 - ease(e)) * Math.PI; t.position.y = 0.08 + Math.sin(e * Math.PI) * 1.4;
      if (e > 0 && !t.userData.snd) { t.userData.snd = 1; this.sound.flap({ size: 0.4, up: true, distance: 3 }); }
    }
    for (const pw of this.pawns) {
      if (pw.hop) pw.hop(dt);
      pw.card.userData.tick?.(dt, this.t);
      pw.hero?.userData.gearTick?.(dt, this.t);
    }
    this.anims = this.anims.filter((a) => { a.t += dt; const e = Math.min(1, a.t / a.dur); a.fn(e); if (e >= 1) { a.res(); return false; } return true; });
    this.fog.step(dt * SPEED, this.t);
    this.vfx?.update(dt, this.t);
    if (this.mode === 'board' && !this.camLock) this.cam.target.lerp(this.cam.want, Math.min(1, dt * 2.5));
    if (this.distGoal != null) {
      if (this.mode !== 'board' || this.camLock) this.distGoal = null;
      else { const c = this.cam, d = this.distGoal - c.dist; if (Math.abs(d) < 0.4) { c.dist = this.distGoal; this.distGoal = null; } else c.dist += d * Math.min(1, dt * 4); }
    }
    if (this.marker && this.pawns[this.active]) { const p = this.pawns[this.active].group.position; this.marker.position.set(p.x, 0.26, p.z); this.marker.scale.setScalar(1 + Math.sin(this.t * 4) * 0.06); this.marker.visible = this.mode === 'board'; }
    if (this.ringObj && this.ringObj.parent && this.ringObj.parent !== this.scene) this.ringObj.rotation.y = this.t * 1.6;
    this._stepFraming(dt);
    this._placeCam();
    if (this.mode === 'board') fitShadow(this.lights, this._eye);
    if (this.post) { this.post.focus.copy(this._eye); this.post.render(this.t); } else this.renderer.render(this.scene, this.camera);
    this.perf?.endFrame();
  }
}
// Debug speed: URL ?speed=N scales waits, tweens, bounces and hops (the ?auto bot defaults to 5 so a whole game fits a test run).
let SPEED = 1;
export function setSpeed(s) { SPEED = Math.min(20, Math.max(0.1, +s || 1)); }
export const wait = (ms) => new Promise((r) => setTimeout(r, ms / SPEED));
