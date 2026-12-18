// Lớp đe doạ dùng chung cho mọi quái và boss khi lên sân khấu (world.js _stageMonster gọi applyMenace).
// Không đổi hình quái (faces sở hữu monsters*.js, bosses.js): chỉ bọc hinge.update và đọc h.group, h.pivot.
//
// applyMenace(world, h, info, opts) -> controller (gắn vào h.menace) hoặc null khi world.menace === false.
//   info: { key, boss, kind } (key chọn kiểu lao và màu mắt; kind = loại ô: 'doom'|'gate' dùng kiểu giáng xuống)
//   opts: { boss } (dự phòng khi info không có boss)
// Controller:
//   ctl.attack(heroGroup)  trả lời SAI: quái lao/nhổ/giáng về phía quân, rung màn hình, quân bị hất lùi rồi đứng dậy.
//   ctl.cower()            trả lời ĐÚNG: quái co rúm, lùi, lảo đảo (không biến mất; surface() hạ nó sau).
//   ctl.level              độ đe doạ 0..1: tăng khi sai (+0.35), giảm khi đúng (−0.5). Quyết định tư thế, mắt, hơi thở.
// Hình: cỡ ×1.25–1.4 (quái thường theo kích thước), boss ×1.15; hai mắt sáng (sprite + hạt cầu) định vị theo
// hộp bao khi đứng thẳng (đầu ở 80% chiều cao); bóng đổ dài ngả về phía quân (đốm mờ); tàn lửa và khói đen
// quanh chân; đèn sân khấu đỏ (PointLight thêm một lần, cường độ theo vis); nền sân khấu ngả đỏ rượu.
// Hoạt ảnh nghỉ: thở, đung đưa, run nhẹ khi giận, chớp mắt, gầm lao nửa bước (snarl) mỗi 4–8 s khi level > 0.45.
// Âm thanh: tổng hợp WebAudio (không file ngoài), nối vào world.sound.chain.master để nút ♪ tắt chung.
// Rung camera: world.camShake = {amp, dur, until}; world._placeCam đọc nó (xem world.js).
// world.lowfx: bỏ tàn lửa, khói và đèn đỏ; giữ mắt, bóng, rung, lao.
import * as THREE from 'three';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const easeOut = (x) => 1 - (1 - x) ** 3;
const easeIn = (x) => x * x * x;
const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// lean: tilt the figure so its top moves toward (dx, dz) by `lean` radians (group-local axes after yaw)
const tilt = (dx, dz, lean) => ({ rx: lean * dz, rz: -lean * dx });

let SH = null;   // shared textures and geometry (made once, in the browser only)
function radialTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, col] of stops) gr.addColorStop(o, col);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function shared() {
  if (SH) return SH;
  SH = {
    eye: radialTex([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,200,160,0.95)'], [0.45, 'rgba(255,60,30,0.45)'], [1, 'rgba(255,0,0,0)']]),
    ember: radialTex([[0, 'rgba(255,240,190,1)'], [0.35, 'rgba(255,130,40,0.9)'], [1, 'rgba(255,70,0,0)']]),
    smoke: radialTex([[0, 'rgba(38,26,28,0.8)'], [0.55, 'rgba(38,26,28,0.35)'], [1, 'rgba(38,26,28,0)']]),
    shade: radialTex([[0, 'rgba(18,6,12,0.85)'], [0.6, 'rgba(18,6,12,0.5)'], [1, 'rgba(18,6,12,0)']]),
    chip: new THREE.BoxGeometry(0.16, 0.05, 0.16),
    chipMat: new THREE.MeshLambertMaterial({ color: '#efe4cb' }),
    sootMat: new THREE.MeshLambertMaterial({ color: '#4a3d3c' }),
    ball: new THREE.SphereGeometry(1, 12, 10),
    plane: new THREE.PlaneGeometry(1, 1),
  };
  return SH;
}

// Hộp bao của hình khi đứng thẳng, đo trong hệ của group (chưa nhân cỡ). Trả Box3.
function measure(h) {
  const g = h.group, pv = h.pivot, par = g.parent;
  const keep = { gp: g.position.clone(), gr: g.rotation.clone(), gs: g.scale.clone(), pr: pv.rotation.clone(), pp: pv.position.clone() };
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); pv.rotation.set(0, 0, 0); pv.position.set(0, 0, 0);
  g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(pv);
  if (par) { par.updateMatrixWorld(true); box.applyMatrix4(new THREE.Matrix4().copy(par.matrixWorld).invert()); }
  g.position.copy(keep.gp); g.rotation.copy(keep.gr); g.scale.copy(keep.gs); pv.rotation.copy(keep.pr); pv.position.copy(keep.pp);
  g.updateMatrixWorld(true);
  return box;
}

// Tổng hợp âm: một dao động có vibrato và một tiếng thở (nhiễu lọc dải). Bỏ qua khi âm thanh chưa mở hoặc đã tắt.
function voice(world, o) {
  const snd = world.sound;
  if (!snd || snd.muted || !snd.ctx || snd.ctx.state !== 'running' || !snd.chain) return;
  const ctx = snd.ctx, t0 = ctx.currentTime + 0.01, dur = o.dur, amp = o.amp ?? 0.5;
  const out = ctx.createGain(); out.connect(snd.chain.master);
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.exponentialRampToValueAtTime(amp, t0 + Math.min(0.08, dur * 0.2));
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const osc = ctx.createOscillator(); osc.type = o.type || 'sawtooth';
  osc.frequency.setValueAtTime(o.f0, t0); osc.frequency.exponentialRampToValueAtTime(o.f1, t0 + dur);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp || 420; lp.Q.value = 4;
  osc.connect(lp); lp.connect(out); osc.start(t0); osc.stop(t0 + dur + 0.05);
  if (o.vib) {
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = o.vib; lg.gain.value = o.f0 * 0.08; lfo.connect(lg); lg.connect(osc.frequency);
    lfo.start(t0); lfo.stop(t0 + dur + 0.05);
  }
  if (o.noise) {
    const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = o.noise; bp.Q.value = 1.2;
    const ng = ctx.createGain(); ng.gain.value = o.noiseAmp ?? 0.4;
    src.connect(bp); bp.connect(ng); ng.connect(out); src.start(t0);
  }
}
const growl = (world, boss, amp = 1) => voice(world, boss
  ? { f0: 52, f1: 34, dur: 1.5, amp: 0.9 * amp, type: 'sawtooth', lp: 260, vib: 4.5, noise: 180, noiseAmp: 0.35 }
  : { f0: 110, f1: 72, dur: 0.8, amp: 0.5 * amp, type: 'sawtooth', lp: 520, vib: 9, noise: 420, noiseAmp: 0.25 });
const thump = (world, boss) => voice(world, { f0: boss ? 90 : 140, f1: 36, dur: boss ? 0.45 : 0.28, amp: 0.7, type: 'sine', lp: 300, noise: 900, noiseAmp: 0.4 });

// Động tác tấn công theo kiểu (style). f: tiến về phía quân (đơn vị thế giới); lean: nghiêng về phía quân (rad).
function clipOf(style, D) {
  if (style === 'snap') return { dur: 0.6, hitT: 0.2, fn: (t) => {          // nhanh: giật lùi rồi cắn/nhổ
    const s1 = easeOut(seg(t, 0, 0.1)), fw = easeOut(seg(t, 0.1, 0.2)), bk = easeIO(seg(t, 0.32, 0.6));
    return { f: -0.35 * s1 * (1 - fw) + D * fw * (1 - bk), lean: -0.12 * s1 * (1 - fw) + 0.22 * fw * (1 - bk), sy: 1 + 0.05 * fw * (1 - bk) };
  } };
  if (style === 'slam') return { dur: 1.35, hitT: 0.7, fn: (t) => {        // chậm: rướn lên rồi giáng xuống
    const s1 = easeOut(seg(t, 0, 0.45)), fw = easeIn(seg(t, 0.45, 0.7)), bk = easeIO(seg(t, 0.95, 1.35));
    const sq = t > 0.7 ? Math.exp(-(t - 0.7) * 9) : 0;
    return { f: -0.5 * s1 * (1 - fw) + D * fw * (1 - bk), lean: -0.2 * s1 * (1 - fw) + 0.3 * fw * (1 - bk), sy: 1 + 0.15 * s1 * (1 - fw) - 0.22 * sq, sxz: 1 + 0.14 * sq };
  } };
  return { dur: 0.8, hitT: 0.42, fn: (t) => {                             // lao: thu mình, lao tới, rồi lùi
    const s1 = easeOut(seg(t, 0, 0.18)), fw = easeIn(seg(t, 0.18, 0.42)), bk = easeIO(seg(t, 0.7, 1.0));
    return { f: -0.6 * s1 * (1 - fw) + D * fw * (1 - bk), lean: -0.1 * s1 * (1 - fw) + 0.25 * fw * (1 - bk), sy: 1 + 0.07 * fw * (1 - bk) };
  } };
}
const COWER = { dur: 0.9, hitT: 99, fn: (t) => {                          // trả lời đúng: co rúm, lùi, lảo đảo
  const a = easeOut(seg(t, 0, 0.2)), r = 1 - easeIO(seg(t, 0.45, 0.9));
  return { f: -0.45 * a * r, lean: -0.2 * a * r + Math.sin(t * 26) * 0.03 * r, sy: 1 - 0.05 * a * r };
} };
// Quân bị hất lùi (ngược hướng quái) rồi đứng dậy; trả độ đẩy và độ nghiêng.
const knock = (t) => {
  const k = easeOut(seg(t, 0, 0.2)) * (1 - easeIO(seg(t, 0.55, 1.1)));
  return { push: 0.9 * k, lean: 0.45 * k + Math.sin(t * 20) * 0.04 * (1 - seg(t, 0.4, 1.0)) };
};

export function applyMenace(world, h, info = {}, opts = {}) {
  if (!h || !h.group || !h.pivot || world.menace === false) return null;
  const S = shared(), g = h.group, pv = h.pivot, par = g.parent;
  if (!par) return null;
  const boss = !!(info.boss ?? opts.boss), key = String(info.key || ''), kind = info.kind || opts.kind || '';
  const fx = !world.lowfx;

  // size and eyes, measured in the figure's own frame
  const box = measure(h);
  const W = Math.max(0.5, box.max.x - box.min.x), Hh = Math.max(0.5, box.max.y - box.min.y);
  const base = { x: g.position.x, y: g.position.y, z: g.position.z, s: g.scale.x, ry: g.rotation.y };
  const onStage = Hh * base.s;
  const mult = boss ? 1.15 : onStage < 4 ? 1.4 : onStage < 6.5 ? 1.33 : 1.25;
  const cx = (box.max.x + box.min.x) / 2, cz = box.max.z;
  const eyeY = box.min.y + 0.8 * Hh, sep = Math.max(0.12, W * 0.14), E = Math.max(0.12, Hh * 0.05);
  const eyeCol = boss ? 0xff4a1a : (hash(key) % 3 === 0 ? 0xffd23a : 0xff2e1f);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const pos = new THREE.Vector3(cx + sx * sep, eyeY, cz + 0.12);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.eye, color: eyeCol, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.copy(pos); sp.scale.setScalar(E * 3.2); g.add(sp);
    const core = new THREE.Mesh(S.ball, new THREE.MeshBasicMaterial({ color: eyeCol, toneMapped: false }));
    core.position.copy(pos); core.scale.setScalar(E * 0.42); g.add(core);
    eyes.push({ sp, core, E });
  }

  // blob shadow on the stage, stretched toward the hero
  const shG = new THREE.Group(); shG.position.set(base.x, 0.03, base.z); par.add(shG);
  const shM = new THREE.Mesh(S.plane, new THREE.MeshBasicMaterial({ map: S.shade, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  shM.rotation.x = -Math.PI / 2; shG.add(shM);

  // one red point light for the whole stage (added once, so the shader's light count stays fixed)
  let light = null;
  if (fx) {
    if (!world.__menaceLight) { world.__menaceLight = new THREE.PointLight(0xff3a22, 0, 18, 1.6); (world.stage || world.scene).add(world.__menaceLight); }
    light = world.__menaceLight; light.intensity = 0;
  }
  const back = world.stageBack?.material?.color, backBase = back && fx ? back.clone() : null;
  const RED = new THREE.Color('#5c2630');

  // embers and smoke pools (sprites, parented to the stage)
  const embers = [], smoke = [];
  if (fx) {
    for (let i = 0; i < 12; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.ember, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.visible = false; par.add(sp); embers.push({ sp, life: 0, age: 0 }); }
    for (let i = 0; i < 8; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.smoke, transparent: true, depthWrite: false })); sp.visible = false; par.add(sp); smoke.push({ sp, life: 0, age: 0 }); }
  }
  const chips = [];

  const ctl = {
    h, g, base, boss, mult, Hh, W, E, eyes, shM, shG, light, back, backBase, RED, embers, smoke, chips, par,
    t: 0, level: 1, lv: 1, vis: 0, prevP: 0, lifted: false, dir: { x: 0.73, z: 0.68 },
    clip: null, snarl: null, nextBlink: 2 + Math.random() * 3, blinkT: 0, nextSnarl: 4 + Math.random() * 4,
    heroG: null, heroBase: null, heroClip: null, heroActive: false, spawnE: 0, spawnS: 0, shake: null, style: styleOf(key, boss, kind),
    update(dt, p) { update(ctl, world, dt, p); },
    attack(heroG) { attack(ctl, world, heroG); },
    cower() { ctl.level = Math.max(0, ctl.level - 0.5); ctl.clip = { ...COWER, t: 0 }; },
  };
  ctl.eyeBoost = 0;

  g.scale.setScalar(base.s * mult);
  const upd = h.update;
  h.update = function (dt) {
    const p = upd(dt);
    ctl.update(dt, typeof p === 'number' ? p : (h.p ?? 0));
    return p;
  };
  h.menace = ctl;
  return ctl;
}

function styleOf(key, boss, kind) {
  if (boss || kind === 'doom' || kind === 'gate') return 'slam';
  return ['lunge', 'snap', 'lunge', 'slam'][hash(key) % 4];
}

function burst(ctl, x, z, n, power, soot) {
  for (let i = 0; i < n; i++) {
    let c = ctl.chips.find((q) => !q.live);
    if (!c) {
      if (ctl.chips.length >= 28) continue;
      c = { m: new THREE.Mesh(SH.chip, soot ? SH.sootMat : SH.chipMat), live: false, age: 0, life: 1, vx: 0, vy: 0, vz: 0 };
      ctl.par.add(c.m); ctl.chips.push(c);
    }
    const a = Math.random() * Math.PI * 2, s = (0.5 + Math.random() * 1.1) * power;
    c.live = true; c.age = 0; c.life = 0.6 + Math.random() * 0.6;
    c.vx = Math.cos(a) * s; c.vy = (1.0 + Math.random() * 1.8) * power; c.vz = Math.sin(a) * s * 0.4;
    c.m.visible = true; c.m.position.set(x + Math.cos(a) * 0.35, 0.08, z + Math.sin(a) * 0.25);
    c.m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); c.m.scale.setScalar(0.6 + Math.random() * 0.8);
  }
}

function stepChips(ctl, dt) {
  for (const c of ctl.chips) {
    if (!c.live) continue;
    c.age += dt;
    if (c.age >= c.life) { c.live = false; c.m.visible = false; continue; }
    c.vy -= 7 * dt;
    c.m.position.x += c.vx * dt; c.m.position.y = Math.max(0.02, c.m.position.y + c.vy * dt); c.m.position.z += c.vz * dt;
    c.m.rotation.x += 3 * dt; c.m.rotation.z += 2.2 * dt; c.m.scale.multiplyScalar(Math.max(0, 1 - 1.2 * dt));
  }
}

function attack(ctl, world, heroG) {
  const style = ctl.style, b = ctl.base;
  ctl.level = Math.min(1, ctl.level + 0.35);
  if (heroG) {
    ctl.heroG = heroG;
    if (!ctl.heroBase) ctl.heroBase = { x: heroG.position.x, z: heroG.position.z };
    const hx = heroG.position.x - b.x, hz = heroG.position.z - b.z, dist = Math.hypot(hx, hz) || 1;
    // stop so the figure's own half-width (wide monsters stop sooner) plus a gap stays clear of the hero: no lunge onto its head
    const halfW = ctl.W * ctl.base.s * ctl.mult * 0.5;
    const D = Math.min(4.0, Math.max(0.4, dist - (halfW + 2.0)));
    ctl.clip = { ...clipOf(style, D), t: 0, hit: false };
    ctl.clipD = D;
  } else {
    ctl.clip = { ...clipOf(style, 1.5), t: 0, hit: false };
  }
  growl(world, ctl.boss, style === 'slam' ? 1.2 : 0.9);
  world.camShake = { amp: ctl.boss ? 0.5 : 0.28, dur: 0.4, until: world.t + 0.4 };
}

function onHit(ctl, world) {
  const b = ctl.base, d = ctl.dir;
  burst(ctl, ctl.g.position.x + d.x * 1.5, ctl.g.position.z + d.z * 1.5, ctl.boss ? 14 : 9, ctl.boss ? 1.3 : 1, false);
  burst(ctl, ctl.g.position.x + d.x * 1.5, ctl.g.position.z + d.z * 1.5, 6, 0.8, true);
  thump(world, ctl.boss);
  world.sound?.step?.({ surface: 'path', foot: 0, distance: 2 });
  const hg = ctl.heroG;
  if (hg) {
    burst(ctl, hg.position.x, hg.position.z, 6, 0.8, false);
    ctl.heroClip = { t: 0 };
    ctl.heroActive = true;
  }
  world.camShake = { amp: ctl.boss ? 0.6 : 0.35, dur: ctl.boss ? 0.6 : 0.45, until: world.t + (ctl.boss ? 0.6 : 0.45) };
}

function update(ctl, world, dt, p) {
  const g = ctl.g, b = ctl.base;
  ctl.t += dt;
  // rise triggers: growl as it leaves the ground, a shake and a thump as it lands
  if (!ctl.lifted && p > 0.06) { ctl.lifted = true; growl(world, ctl.boss, ctl.boss ? 1.1 : 0.7); }
  if (p < 0.02) ctl.lifted = false;
  if (ctl.prevP < 0.97 && p >= 0.97) { thump(world, ctl.boss); world.camShake = { amp: ctl.boss ? 0.45 : 0.22, dur: 0.5, until: world.t + 0.5 }; }
  ctl.prevP = p;
  ctl.vis += ((p > 0.5 ? 1 : 0) - ctl.vis) * Math.min(1, dt * 12);
  ctl.lv += (ctl.level - ctl.lv) * Math.min(1, dt * 3);
  const L = ctl.lv;

  // facing: toward the hero on this stage (fallback: toward the stage's usual hero spot)
  const hg = world.hero?.group;
  if (hg && hg.parent === ctl.par) {
    const dx = hg.position.x - b.x, dz = hg.position.z - b.z, n = Math.hypot(dx, dz);
    if (n > 0.01) { ctl.dir.x = dx / n; ctl.dir.z = dz / n; }
  }
  const d = ctl.dir;

  // attack clip (transient) and cower/snarl
  let cf = 0, cl = 0, csy = 1, csxz = 1;
  if (ctl.clip) {
    const c = ctl.clip; c.t += dt; const o = c.fn(c.t);
    cf += o.f || 0; cl += o.lean || 0; csy = o.sy ?? 1; csxz = o.sxz ?? 1;
    if (!c.hit && c.t >= c.hitT) { c.hit = true; onHit(ctl, world); }
    if (c.t >= c.dur) ctl.clip = null;
  }
  if (!ctl.clip && !ctl.snarl && L > 0.45 && ctl.t >= ctl.nextSnarl) {
    ctl.snarl = { t: 0, dur: 0.6 }; ctl.nextSnarl = ctl.t + 4 + Math.random() * 4;
    growl(world, ctl.boss, 0.45);
  }
  let sn = 0, snl = 0;
  if (ctl.snarl) {
    const s = ctl.snarl; s.t += dt;
    const k = easeOut(seg(s.t, 0, 0.2)) * (1 - easeIn(seg(s.t, 0.2, 0.6)));
    sn = k; snl = 0.15 * k; ctl.eyeBoost = k * 0.8;
    if (s.t >= s.dur) { ctl.snarl = null; ctl.eyeBoost = 0; }
  }
  // blink
  if (ctl.t >= ctl.nextBlink) { ctl.blinkT = 0.14; ctl.nextBlink = ctl.t + 2.2 + Math.random() * 3; }
  if (ctl.blinkT > 0) ctl.blinkT -= dt;
  const blink = ctl.blinkT > 0 ? 0.15 : 1;

  // idle: breathing, sway, tremble when angry; persistent back-off and lean from the level
  const br = Math.sin(ctl.t * (2.2 + 1.6 * L));
  const sy = 1 + br * (0.01 + 0.03 * L), sxz = 1 - br * (0.006 + 0.015 * L);
  const sway = Math.sin(ctl.t * 1.3) * 0.02 * (0.5 + L);
  const shiv = L > 0.5 ? Math.sin(ctl.t * 31) * 0.012 * (L - 0.5) * 2 : 0;
  const back = (1 - L) * 0.55;                      // persistent: cowed monsters sit further back
  const f = -back + cf + sn * 1.0;
  const lean = (L - 0.5) * 0.1 + cl + snl;
  const lt = tilt(d.x, d.z, lean);
  g.position.set(b.x + d.x * f, b.y, b.z + d.z * f);
  g.rotation.set(lt.rx + shiv, b.ry, lt.rz + sway);
  const sc = b.s * ctl.mult * lerp(0.9, 1.04, L);
  g.scale.set(sc * sxz * csxz, sc * sy * csy, sc * sxz * csxz);

  // eyes: brighter when angry, flicker, blink
  const glow = clamp01((0.25 + 0.75 * L + ctl.eyeBoost) * (0.85 + 0.15 * Math.sin(ctl.t * 17))) * ctl.vis;
  for (const e of ctl.eyes) {
    e.sp.material.opacity = glow;
    e.sp.scale.set(e.E * 3.2, e.E * 3.2 * blink, 1);
    e.core.visible = ctl.vis > 0.05 && blink > 0.5;
  }

  // shadow toward the hero
  const Ls = Math.min(9, Math.max(3, ctl.Hh * b.s * ctl.mult * 0.9)), Ws = Math.min(6, Math.max(2, ctl.W * b.s * ctl.mult * 0.7));
  ctl.shM.scale.set(Ls, Ws, 1); ctl.shM.position.x = Ls / 2;
  ctl.shM.material.opacity = (0.3 + 0.4 * L) * ctl.vis;
  ctl.shM.visible = ctl.vis > 0.02;
  ctl.shG.position.set(b.x, 0.03, b.z);
  ctl.shG.rotation.y = Math.atan2(-d.z, d.x);

  // red stage light and dim backdrop
  if (ctl.light) {
    ctl.light.position.set(b.x + d.x * 1.5, 1.4, b.z + d.z * 1.5);
    ctl.light.intensity = 55 * (0.35 + 0.65 * L) * ctl.vis;
  }
  if (ctl.back && ctl.backBase) { ctl.back.copy(ctl.backBase).lerp(ctl.RED, 0.45 * L * ctl.vis); }

  // embers and smoke around the feet
  if (ctl.embers.length) {
    ctl.spawnE += dt * (6 + 14 * L) * ctl.vis;
    while (ctl.spawnE >= 1) { ctl.spawnE -= 1; spawnFrom(ctl, ctl.embers, 0.2, 0.7, 1.0, 1.1 + Math.random() * 1.1); }
    ctl.spawnS += dt * (1.2 + 2.2 * L) * ctl.vis;
    while (ctl.spawnS >= 1) { ctl.spawnS -= 1; spawnFrom(ctl, ctl.smoke, 0.5, 0.45, 0.9, 1.8 + Math.random() * 1.2); }
    stepSprites(ctl, ctl.embers, dt, 0.18 * ctl.mult, 0.9 * ctl.vis);
    stepSprites(ctl, ctl.smoke, dt, 0.7, 0.3 * ctl.vis);
  }
  stepChips(ctl, dt);

  // hero knock
  if (ctl.heroClip && ctl.heroG) {
    const c = ctl.heroClip; c.t += dt; const k = knock(c.t);
    const hg = ctl.heroG, hb = ctl.heroBase;
    hg.position.x = hb.x - d.x * k.push; hg.position.z = hb.z - d.z * k.push;
    const ht = tilt(-d.x, -d.z, k.lean); hg.rotation.x = ht.rx; hg.rotation.z = ht.rz;
    if (c.t >= 1.1) { ctl.heroClip = null; hg.position.x = hb.x; hg.position.z = hb.z; hg.rotation.x = 0; hg.rotation.z = 0; }
  }

  // camera shake is read by World._placeCam while world.t < until
}

function spawnFrom(ctl, pool, spread, rise, size, life) {
  const p = pool.find((q) => q.age >= q.life) || null;
  if (!p) return;
  const b = ctl.base, d = ctl.dir;
  p.sp.visible = true; p.age = 0; p.life = life;
  const ox = (Math.random() - 0.5) * ctl.W * 0.8, oz = (Math.random() - 0.5) * ctl.W * 0.5;
  p.x0 = b.x + ox + d.x * 0.5; p.z0 = b.z + oz + d.z * 0.5; p.y0 = 0.1;
  p.vx = (Math.random() - 0.5) * 0.3; p.vz = (Math.random() - 0.5) * 0.3; p.vy = rise * (0.6 + Math.random() * 0.8);
  p.size = size * (0.6 + Math.random() * 0.8) * ctl.mult * (pool === ctl.smoke ? 1 : 0.5);
  p.sp.position.set(p.x0, p.y0, p.z0);
  p.spread = spread;
}

function stepSprites(ctl, pool, dt, sizeK, alphaK) {
  for (const p of pool) {
    if (!p.sp.visible) continue;
    p.age += dt;
    if (p.age >= p.life) { p.sp.visible = false; continue; }
    const k = p.age / p.life;
    p.sp.position.set(p.x0 + p.vx * p.age, p.y0 + p.vy * p.age, p.z0 + p.vz * p.age);
    const s = p.size * (pool === ctl.smoke ? 1 + 1.4 * k : 1) * sizeK * 3;
    p.sp.scale.set(s, s, 1);
    p.sp.material.opacity = clamp01((1 - k) * alphaK);
  }
}
