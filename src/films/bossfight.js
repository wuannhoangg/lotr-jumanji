// 10 trận đánh boss (16 giây, bản rút gọn ~8 giây), chuyển từ tệp video: chỉ phần ĐẠO DIỄN (hiệp sĩ, pháp sư, cung thủ, mũi tên,
// khiên phép, hạt phá hủy, kết liễu, camera). Boss là boss giấy CỦA GAME (src/bosses.js buildBoss), không phải bản sao trong tệp video.
// Giao diện boss mà đạo diễn cần: { group, update(t, {attack, guard, stun, recoil, basePos}) } do makeGameBoss ở cuối tệp này đóng gói.
import * as THREE from 'three';
import { buildBoss } from '../bosses.js';
import { scene, camera, reg, pointLight, srgb, Q, EXTRA, ST, resetScene } from './kit.js';

let W = null;   // World của phim đang dựng (để dựng boss của game)
const DL = (...a) => reg(new THREE.DirectionalLight(...a));
const HL = (...a) => reg(new THREE.HemisphereLight(...a));

const paperTexCache = new Map();
function makePaperTexture(hexColor, grain = 18) {
  const key = `${hexColor}|${grain}`;
  if (paperTexCache.has(key)) return paperTexCache.get(key);
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = hexColor; g.fillRect(0, 0, 128, 128);
  let seed = 0;
  for (let i = 0; i < hexColor.length; i++) seed = (seed * 31 + hexColor.charCodeAt(i)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 800; i++) {
    const x = rnd() * 128, y = rnd() * 128;
    g.fillStyle = rnd() > 0.5 ? `rgba(255,248,232,${(rnd() * grain) / 255})` : `rgba(24,14,6,${(rnd() * grain) / 255})`;
    g.fillRect(x, y, 1 + rnd() * 2.4, 1 + rnd() * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  paperTexCache.set(key, tex); return tex;
}

const matCache = new Map();
function makePaperMat(hex, opts = {}) {
  const { roughness = 0.96, metalness = 0.02, emissive = null, emissiveIntensity = 0, side = THREE.FrontSide, transparent = false, opacity = 1 } = opts;
  const key = `${hex}|${roughness}|${metalness}|${emissive}|${emissiveIntensity}|${side}|${transparent}|${opacity}`;
  if (matCache.has(key)) return matCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    map: makePaperTexture(hex, 20), roughness, metalness, side, transparent, opacity, flatShading: true
  });
  if (emissive) { mat.emissive = new THREE.Color(emissive); mat.emissiveIntensity = emissiveIntensity; }
  matCache.set(key, mat); return mat;
}

function makeGlowMat(hex, opacity = 0.95) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(hex), transparent: opacity < 1, opacity, side: THREE.DoubleSide });
}

function addOutline(mesh, color = 0x1b120b, opacity = 0.28) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 28);
  mesh.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color, transparent: true, opacity })));
  return mesh;
}

function paperMesh(geo, hex, opts = {}) {
  const m = new THREE.Mesh(geo, makePaperMat(hex, opts));
  m.castShadow = opts.castShadow !== false;
  m.receiveShadow = opts.receiveShadow !== false;
  if (opts.outline !== false && !Q.lite) addOutline(m, opts.outlineColor || 0x1a110a, opts.outlineOpacity || 0.26);
  return m;
}

function clamp01(x) { return Math.max(0, Math.min(1, x)); }
function smoothstep(a, b, x) { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
function lerp(a, b, t) { return a + (b - a) * t; }
function faceTarget(obj, tx, tz) { obj.rotation.y = Math.atan2(tx - obj.position.x, tz - obj.position.z); }

const _vA = new THREE.Vector3(), _vB = new THREE.Vector3(), _vDir = new THREE.Vector3(), _vUp = new THREE.Vector3(0, 1, 0);
function alignBeam(mesh, ax, ay, az, bx, by, bz, radiusScale = 1) {
  _vA.set(ax, ay, az); _vB.set(bx, by, bz); _vDir.subVectors(_vB, _vA);
  const len = _vDir.length();
  if (len < 0.01) { mesh.visible = false; return; }
  mesh.visible = true;
  mesh.position.copy(_vA).addScaledVector(_vDir, 0.5);
  mesh.quaternion.setFromUnitVectors(_vUp, _vDir.normalize());
  mesh.scale.set(radiusScale, len, radiusScale);
}

// =============================================================================

// =============================================================================
function makePaperWizard() {
  const g = new THREE.Group();
  const robe = paperMesh(new THREE.ConeGeometry(0.62, 2.0, 7), '#d8d3c8'); robe.position.y = 1.0; g.add(robe);
  const sash = paperMesh(new THREE.CylinderGeometry(0.36, 0.44, 0.28, 7), '#5e768c'); sash.position.y = 1.25; g.add(sash);
  const cloak = paperMesh(new THREE.ConeGeometry(0.72, 1.85, 7, 1, true, Math.PI * 0.4, Math.PI * 1.2), '#7e8694', { side: THREE.DoubleSide });
  cloak.position.set(0, 1.05, -0.08); g.add(cloak);
  const head = paperMesh(new THREE.DodecahedronGeometry(0.34, 0), '#f2d3b3'); head.position.y = 2.15; g.add(head);
  const beard = paperMesh(new THREE.ConeGeometry(0.26, 0.72, 5), '#f4f2ec'); beard.rotation.x = Math.PI; beard.position.set(0, 1.78, 0.26); g.add(beard);
  const hairBack = paperMesh(new THREE.BoxGeometry(0.58, 0.85, 0.28), '#e6e4de'); hairBack.position.set(0, 1.82, -0.22); g.add(hairBack);
  const brim = paperMesh(new THREE.CylinderGeometry(0.66, 0.68, 0.08, 9), '#5e6b7c'); brim.position.y = 2.42; g.add(brim);
  const cone = paperMesh(new THREE.ConeGeometry(0.36, 0.95, 7), '#4d5868'); cone.position.set(0, 2.88, -0.05); cone.rotation.x = -0.14; g.add(cone);

  const armR = new THREE.Group(); armR.position.set(0.45, 1.8, 0.05);
  const sleeveR = paperMesh(new THREE.CylinderGeometry(0.14, 0.19, 0.85, 6), '#d8d3c8');
  sleeveR.position.set(0, -0.35, 0.15); sleeveR.rotation.x = -0.5; armR.add(sleeveR);
  const staff = paperMesh(new THREE.CylinderGeometry(0.055, 0.065, 3.1, 6), '#6b482c');
  staff.position.set(0.08, 0.2, 0.45); armR.add(staff);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), makeGlowMat('#fff4a8'));
  crystal.position.set(0.08, 1.82, 0.45); armR.add(crystal);
  const staffLight = pointLight('#ffd870', 1.8, 13); staffLight.position.copy(crystal.position); armR.add(staffLight);
  g.add(armR);

  const armL = new THREE.Group(); armL.position.set(-0.45, 1.8, 0.05);
  const sleeveL = paperMesh(new THREE.CylinderGeometry(0.14, 0.19, 0.82, 6), '#d8d3c8');
  sleeveL.position.set(0, -0.32, 0.12); sleeveL.rotation.x = -0.35; armL.add(sleeveL);
  g.add(armL);
  g.userData = { armR, armL, crystal, staffLight };
  return g;
}

function makePaperKnight() {
  const g = new THREE.Group();
  const legL = paperMesh(new THREE.BoxGeometry(0.24, 0.88, 0.26), '#6c7685'); legL.position.set(-0.2, 0.44, 0); g.add(legL);
  const legR = paperMesh(new THREE.BoxGeometry(0.24, 0.88, 0.26), '#6c7685'); legR.position.set(0.2, 0.44, 0); g.add(legR);
  const torso = paperMesh(new THREE.BoxGeometry(0.78, 0.98, 0.5), '#8a95a6'); torso.position.y = 1.32; g.add(torso);
  const tabard = paperMesh(new THREE.BoxGeometry(0.48, 1.06, 0.54), '#a8322a'); tabard.position.y = 1.15; g.add(tabard);
  const cape = paperMesh(new THREE.BoxGeometry(0.88, 1.38, 0.08), '#962822'); cape.position.set(0, 1.25, -0.34); cape.rotation.x = 0.18; g.add(cape);
  const helm = paperMesh(new THREE.BoxGeometry(0.54, 0.58, 0.54), '#98a3b3'); helm.position.y = 2.08; g.add(helm);
  const visor = paperMesh(new THREE.BoxGeometry(0.46, 0.12, 0.08), '#232830'); visor.position.set(0, 2.1, 0.27); g.add(visor);
  const plume = paperMesh(new THREE.ConeGeometry(0.15, 0.58, 5), '#e5b85c'); plume.position.set(0, 2.48, -0.1); plume.rotation.x = -0.35; g.add(plume);

  const armR = new THREE.Group(); armR.position.set(0.5, 1.68, 0);
  const uArmR = paperMesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), '#7e8999'); uArmR.position.set(0, -0.28, 0.16); uArmR.rotation.x = -0.6; armR.add(uArmR);
  const hilt = paperMesh(new THREE.BoxGeometry(0.48, 0.11, 0.14), '#d9a944'); hilt.position.set(0, -0.48, 0.48); armR.add(hilt);
  const blade = paperMesh(new THREE.BoxGeometry(0.14, 2.05, 0.06), '#e4edf7', { emissive: '#6ca8ff', emissiveIntensity: 0.28 });
  blade.position.set(0, 0.56, 0.58); blade.rotation.x = 0.22; armR.add(blade);
  g.add(armR);

  // Large unmistakable Papercraft Tower Shield on left arm for active frontline blocking!
  const armL = new THREE.Group(); armL.position.set(-0.52, 1.56, 0.12);
  const shieldBody = paperMesh(new THREE.BoxGeometry(1.18, 1.68, 0.16), '#345378');
  shieldBody.position.set(-0.04, -0.26, 0.52); armL.add(shieldBody);
  const shieldTrim = paperMesh(new THREE.BoxGeometry(1.26, 1.76, 0.1), '#d9ad4c');
  shieldTrim.position.set(-0.04, -0.26, 0.46); armL.add(shieldTrim);
  const crossV = paperMesh(new THREE.BoxGeometry(0.18, 1.24, 0.19), '#f2cf78'); crossV.position.set(-0.04, -0.26, 0.54); armL.add(crossV);
  const crossH = paperMesh(new THREE.BoxGeometry(0.76, 0.18, 0.19), '#f2cf78'); crossH.position.set(-0.04, -0.06, 0.54); armL.add(crossH);
  const shieldGlow = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.08, 6), makeGlowMat('#ffe382', 0.85));
  shieldGlow.position.set(-0.04, -0.22, 0.68); shieldGlow.visible = false; armL.add(shieldGlow);
  g.add(armL);

  g.userData = { armR, armL, legL, legR, cape, blade, shieldGlow };
  return g;
}

function makePaperArcher() {
  const g = new THREE.Group();
  const legL = paperMesh(new THREE.BoxGeometry(0.2, 0.86, 0.22), '#4e3c2c'); legL.position.set(-0.17, 0.43, 0); g.add(legL);
  const legR = paperMesh(new THREE.BoxGeometry(0.2, 0.86, 0.22), '#4e3c2c'); legR.position.set(0.17, 0.43, 0); g.add(legR);
  const tunic = paperMesh(new THREE.ConeGeometry(0.46, 1.25, 7), '#3d6e47'); tunic.position.y = 1.22; g.add(tunic);
  const quiver = paperMesh(new THREE.CylinderGeometry(0.14, 0.12, 0.85, 6), '#6b4728');
  quiver.position.set(-0.22, 1.55, -0.32); quiver.rotation.z = 0.28; g.add(quiver);
  const hood = paperMesh(new THREE.ConeGeometry(0.38, 0.62, 6), '#2d5435'); hood.position.set(0, 2.08, -0.05); g.add(hood);
  const head = paperMesh(new THREE.DodecahedronGeometry(0.28, 0), '#f2d3b3'); head.position.set(0, 1.98, 0.08); g.add(head);

  const armL = new THREE.Group(); armL.position.set(-0.28, 1.64, 0.18);
  const bow = paperMesh(new THREE.TorusGeometry(0.72, 0.06, 5, 12, Math.PI * 1.08), '#c99742');
  bow.rotation.z = -Math.PI * 0.54; bow.position.set(0, -0.05, 0.62); armL.add(bow);
  const bowString = paperMesh(new THREE.CylinderGeometry(0.014, 0.014, 1.38, 4), '#f4ead2', { outline: false });
  bowString.position.set(0, -0.05, 0.34); armL.add(bowString);
  g.add(armL);

  const armR = new THREE.Group(); armR.position.set(0.32, 1.62, 0.05);
  const handR = paperMesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), '#3d6e47');
  handR.position.set(0, -0.18, 0.2); handR.rotation.x = -0.8; armR.add(handR);
  g.add(armR);
  g.userData = { armL, armR, legL, legR, bow, bowString };
  return g;
}

function makeParty(root) {
  const wizard = makePaperWizard();
  const knight = makePaperKnight();
  const archer = makePaperArcher();
  root.add(wizard, knight, archer);
  return { wizard, knight, archer };
}

// Authentic 3D Papercraft Arrow (shaft + sharp arrowhead + 3 cardstock fletching feathers + elemental aura!)
// Oriented along +Z so arrow.lookAt(nextPos) always points the arrowhead forward along its velocity vector!
function makePaperArrow(type = 'light', scale = 1.0) {
  const grp = new THREE.Group();
  const inner = new THREE.Group();
  const palette = {
    ice:   { shaft: '#d6f2ff', tip: '#7ef2ff', fletch: '#a8e6ff', aura: '#74e8ff' },
    fire:  { shaft: '#5e3c24', tip: '#ff7b1c', fletch: '#ff4818', aura: '#ff8a24' },
    light: { shaft: '#f5e4b8', tip: '#fff08a', fletch: '#fff8d4', aura: '#ffe678' },
    flank: { shaft: '#4d6b52', tip: '#9effb8', fletch: '#d8ffd8', aura: '#7cffb2' },
    giant: { shaft: '#f8e6b4', tip: '#fff59c', fletch: '#ff8e3c', aura: '#ffe478' },
  }[type] || { shaft: '#8a623c', tip: '#dce6f2', fletch: '#e6dcc8', aura: '#ffe478' };

  const shaftLen = 2.15;
  const shaft = paperMesh(new THREE.CylinderGeometry(0.055, 0.055, shaftLen, 6), palette.shaft, { outline: false });
  shaft.rotation.x = Math.PI / 2;
  inner.add(shaft);

  // Sharp triangular papercraft arrowhead at +Z
  const tip = paperMesh(new THREE.ConeGeometry(0.17, 0.56, 4), palette.tip, { emissive: palette.aura, emissiveIntensity: 0.72, outline: false });
  tip.rotation.x = Math.PI / 2;
  tip.position.z = shaftLen * 0.5 + 0.24;
  inner.add(tip);

  // 3 cardstock fletching feathers at -Z tail
  for (let f = 0; f < 3; f++) {
    const fin = paperMesh(new THREE.BoxGeometry(0.025, 0.24, 0.54), palette.fletch, { outline: false });
    const a = (f / 3) * Math.PI * 2;
    fin.position.set(Math.sin(a) * 0.11, Math.cos(a) * 0.11, -shaftLen * 0.44);
    fin.rotation.z = -a;
    inner.add(fin);
  }

  // Elemental tip glow & wind streak rings
  const tipGlow = new THREE.Mesh(new THREE.OctahedronGeometry(type === 'giant' ? 0.34 : 0.19, 0), makeGlowMat(palette.aura, 0.88));
  tipGlow.position.z = shaftLen * 0.5 + 0.18;
  inner.add(tipGlow);

  const trail = new THREE.Mesh(new THREE.ConeGeometry(type === 'giant' ? 0.28 : 0.11, type === 'giant' ? 3.2 : 1.5, 6, 1, true), makeGlowMat(palette.aura, 0.48));
  trail.rotation.x = -Math.PI / 2;
  trail.position.z = -shaftLen * 0.65;
  inner.add(trail);

  if (type === 'giant') {
    for (let r = 0; r < 3; r++) {
      const wr = new THREE.Mesh(new THREE.RingGeometry(0.38 + r * 0.16, 0.46 + r * 0.16, 12), makeGlowMat(palette.aura, 0.78));
      wr.position.z = 0.65 - r * 0.85;
      inner.add(wr);
    }
  }

  inner.scale.setScalar(scale);
  grp.add(inner);
  grp.visible = false;
  return grp;
}

// Wizard Team Protective Magic Barrier System:
// Mode 1 ('giant_dome'): Massive team-wide hexagonal dome covering Wizard, Knight & Archer together!
// Mode 2 ('ally_bubbles'): Wizard casts individual orbiting Magic Bubble Shields onto Knight, Archer & self (with visible magic cast beams)!
function makeMagicBarrier(root, color = '#76e8ff') {
  // --- MODE 1: GIANT TEAM-WIDE DOME (radius ~5.6 wide, covers all 3 heroes!) ---
  const domeGrp = new THREE.Group();
  const giantDome = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  giantDome.scale.set(1.08, 0.78, 0.75);
  domeGrp.add(giantDome);
  const giantWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(5.65, 1),
    new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending })
  );
  giantWire.scale.set(1.08, 0.78, 0.75);
  domeGrp.add(giantWire);
  const groundRune = new THREE.Mesh(new THREE.RingGeometry(4.9, 5.55, 18), makeGlowMat(color, 0.85));
  groundRune.rotation.x = -Math.PI / 2;
  groundRune.position.y = 0.16;
  domeGrp.add(groundRune);
  const frontSigil = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.35, 6), makeGlowMat('#ffffff', 0.9));
  frontSigil.position.set(0, 2.1, -4.15);
  domeGrp.add(frontSigil);
  domeGrp.visible = false;
  root.add(domeGrp);

  // --- MODE 2: INDIVIDUAL ALLY MAGIC BUBBLES (cast by Wizard onto Knight, Archer & self!) ---
  const allyBubbles = [0, 1, 2].map(() => {
    const bg = new THREE.Group();
    const sph = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.72, 1),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.76, 1),
      new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending })
    );
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.58, 6), makeGlowMat(color, 0.88));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.25;
    bg.add(sph, wire, ring);
    bg.visible = false;
    root.add(bg);
    return { grp: bg, sph, ring };
  });
  // Visible glowing cast tethers from Wizard's staff to Knight & Archer when granting them shields!
  const tethers = [0, 1].map(() => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1, 6), makeGlowMat(color, 0.85));
    b.visible = false;
    root.add(b);
    return b;
  });

  return {
    update(active, mode, wizard, knight, archer, t, hitPulse = 0) {
      domeGrp.visible = active && mode === 'giant_dome';
      const bubblesOn = active && mode === 'ally_bubbles';
      allyBubbles.forEach(b => b.grp.visible = bubblesOn);
      tethers.forEach(tb => tb.visible = false);
      if (!active) return;

      if (mode === 'giant_dome') {
        // Center the giant dome across the whole party!
        const cx = (wizard.position.x + knight.position.x + archer.position.x) / 3;
        const cz = (wizard.position.z + knight.position.z + archer.position.z) / 3;
        domeGrp.position.set(cx, 0.05, cz);
        const pulse = 1.0 + hitPulse * 0.07 + Math.sin(t * 12) * 0.02;
        giantDome.scale.set(1.08 * pulse, 0.78 * pulse, 0.75 * pulse);
        giantDome.material.opacity = 0.2 + hitPulse * 0.26;
        groundRune.rotation.z = t * 1.8;
        frontSigil.rotation.z = -t * 3.4;
      } else {
        const heroes = [wizard, knight, archer];
        heroes.forEach((h, idx) => {
          const b = allyBubbles[idx];
          b.grp.position.set(h.position.x, h.position.y + 1.45, h.position.z);
          b.grp.scale.setScalar(1.0 + hitPulse * 0.12 + Math.sin(t * 14 + idx) * 0.03);
          b.sph.material.opacity = 0.22 + hitPulse * 0.28;
          b.ring.rotation.z = t * (idx % 2 ? 3.2 : -3.2);
        });
        // Glowing cast beams from Wizard staff to Knight & Archer so it's unmistakable Wizard granted them shields!
        alignBeam(tethers[0], wizard.position.x, wizard.position.y + 2.2, wizard.position.z, knight.position.x, knight.position.y + 1.5, knight.position.z, 0.85);
        alignBeam(tethers[1], wizard.position.x, wizard.position.y + 2.2, wizard.position.z, archer.position.x, archer.position.y + 1.5, archer.position.z, 0.85);
      }
    }
  };
}

// Knight 3D Crescent Sword Slash Arc (visible sweeping blade wave for multi-angle attacks!)
function makeSwordSlashArc(root, color = '#ffbe55', scale = 1.0) {
  const grp = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.RingGeometry(1.45, 2.35, 18, 1, -0.95, 1.9), makeGlowMat(color, 0.9));
  const core = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.08, 16, 1, -0.85, 1.7), makeGlowMat('#ffffff', 0.95));
  grp.add(outer, core);
  grp.scale.setScalar(scale);
  grp.visible = false;
  root.add(grp);
  return grp;
}

// Ultimate Charge-Up Aura (rotating magic ring + converging energy orbs pulled into the hero!)
function makeChargeAura(root, color = '#ffe478') {
  const grp = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.55, 24), makeGlowMat(color, 0.92));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.18; grp.add(ring);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), makeGlowMat('#ffffff', 0.92));
  core.position.y = 2.4; grp.add(core);
  const orbs = [];
  for (let i = 0; i < 12; i++) {
    const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), makeGlowMat(color, 0.95));
    grp.add(o); orbs.push(o);
  }
  grp.visible = false;
  root.add(grp);
  return (t, startT, endT, hero) => {
    const on = t >= startT && t < endT;
    grp.visible = on;
    if (!on) return;
    const u = clamp01((t - startT) / (endT - startT));
    grp.position.set(hero.position.x, hero.position.y, hero.position.z);
    ring.rotation.z = t * 6.5;
    ring.scale.setScalar(0.6 + u * 1.15);
    core.scale.setScalar(0.4 + u * 1.4 + 0.15 * Math.sin(t * 28));
    orbs.forEach((o, i) => {
      const a = (i / 12) * Math.PI * 2 + t * 5;
      const dist = lerp(3.4, 0.25, (u + (i % 3) * 0.15) % 1);
      o.position.set(Math.cos(a) * dist, 1.4 + Math.sin(a * 2) * 0.8 + u * 1.0, Math.sin(a) * dist);
    });
  };
}

function makeSparkBurst(root, color = '#ffe078', count = 28) {
  const arr = [];
  for (let i = 0; i < count; i++) {
    const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.18 + (i % 3) * 0.06), makeGlowMat(i % 2 ? color : '#ffffff'));
    const a = (i / count) * Math.PI * 2 + (i % 4) * 0.3;
    s.userData = { vx: Math.cos(a) * (4.5 + (i % 5) * 1.6), vy: 2.5 + (i % 6) * 1.3, vz: Math.sin(a) * (4.5 + (i % 4) * 1.5) };
    s.visible = false; root.add(s); arr.push(s);
  }
  return (t, startT, ox, oy, oz) => {
    const on = t >= startT && t < startT + 1.4;
    arr.forEach((s) => {
      s.visible = on;
      if (on) {
        const dt = t - startT;
        s.position.set(ox + s.userData.vx * dt, Math.max(0.15, oy + s.userData.vy * dt - 5.2 * dt * dt), oz + s.userData.vz * dt);
        s.rotation.set(dt * 9, dt * 7, 0);
      }
    });
  };
}

function makeArenaBase(root, skyHex, fogHex, groundHex, accentHex, sunHex = '#ffe2b0', sunInt = 1.2) {
  scene.background = srgb(skyHex);
  scene.fog = new THREE.FogExp2(0xffffff, 0.014); scene.fog.color.copy(srgb(fogHex));
  root.add(HL('#fff8eb', fogHex, 0.72));
  const sun = DL(sunHex, sunInt);
  sun.position.set(14, 28, 20);
  sun.castShadow = Q.shadows;
  sun.shadow.mapSize.set(Q.shadowMap, Q.shadowMap);
  sun.shadow.camera.left = -26; sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 26; sun.shadow.camera.bottom = -26;
  root.add(sun);
  const rim = DL(accentHex, 0.55);
  rim.position.set(-16, 12, -16); root.add(rim);
  const ground = paperMesh(new THREE.CylinderGeometry(44, 46, 1.4, 24), groundHex, { castShadow: false, outline: false });
  ground.position.y = -0.7; root.add(ground);
  const arenaRing = paperMesh(new THREE.CylinderGeometry(15.2, 16.0, 0.25, 18), accentHex, { castShadow: false });
  arenaRing.position.set(0, 0.08, 2.5); root.add(arenaRing);
}

function setCam(px, py, pz, lx, ly, lz, t, shake = 0) {
  const sx = shake ? Math.sin(t * 53) * shake : 0;
  const sy = shake ? Math.cos(t * 61) * shake : 0;
  camera.position.set(px + sx, py + sy, pz);
  camera.lookAt(lx, ly, lz);
}

// Helper: Quadratic 3D Bezier point for curved flanking arrows & flanking Knight dashes!
function bezier3(p0, p1, p2, u, out) {
  const iu = 1 - u;
  out.set(
    iu * iu * p0.x + 2 * iu * u * p1.x + u * u * p2.x,
    iu * iu * p0.y + 2 * iu * u * p1.y + u * u * p2.y,
    iu * iu * p0.z + 2 * iu * u * p1.z + u * u * p2.z
  );
  return out;
}

// =============================================================================

function makeBackAndForthBattle(root, cfg) {
  const {
    bossKey, scale = 0.86, deathType, deathColor,
    bossAttackColor, heroFinisherHero = 'wizard', finisherColor = '#ffe478',
    barrageType = 'bolts',
    wizardSchool = 'light',     // 'light' | 'fire' | 'ice' | 'shadow'
    archerArrowType = 'light',  // 'ice' | 'fire' | 'light' | 'flank'
    knightStyle = 'flank_left', // 'flank_left' | 'flank_right' | 'aerial_slam' | 'shield_bash_riposte' | 'rear_ambush'
    targetY = 4.6,
  } = cfg;

  const bossRig = makeGameBoss(W, bossKey, scale, deathType, deathColor);
  const basePos = new THREE.Vector3(0, 0, -4.8);
  root.add(bossRig.group);
  const { wizard, knight, archer } = makeParty(root);

  const schoolColors = {
    light:  { main: '#ffe985', sub: '#ffffff' },
    fire:   { main: '#ff6c1c', sub: '#ffd257' },
    ice:    { main: '#7ae8ff', sub: '#d8f7ff' },
    shadow: { main: '#9b5cff', sub: '#1d102b' },
  };
  const wizCol = schoolColors[wizardSchool] || schoolColors.light;
  wizard.userData.crystal.material.color.set(wizCol.main);
  wizard.userData.staffLight.color.set(wizCol.main);

  // Protective Magic Barrier Dome (Wizard defends backline on Attack 3 & Boss Counter!)
  const magicBarrier = makeMagicBarrier(root, wizardSchool === 'shadow' ? '#b37aff' : '#74e8ff');

  // Knight Shield Block Shockwave Ring (flashes at Knight's Tower Shield on real block!)
  const shieldWave = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.8, 12), makeGlowMat('#ffe478', 0.9));
  shieldWave.visible = false;
  root.add(shieldWave);

  // Knight Sword Slash Arcs (Act 2 combo + Act 3 Ultimate giant crescent)
  const knightSlash = makeSwordSlashArc(root, finisherColor, 1.0);
  const knightUltSlash = makeSwordSlashArc(root, finisherColor, 2.65);

  // Boss 4-wave barrage hazards (fires at t = 0.65, 1.9, 3.1, 4.3)
  const attackTimes = [0.65, 1.9, 3.1, 4.3];
  const hazards = [];
  const hCount = barrageType === 'shadows' ? Math.round(90 * Q.density) : 12;
  for (let i = 0; i < hCount; i++) {
    let mesh;
    if (barrageType === 'roots') mesh = paperMesh(new THREE.ConeGeometry(0.45, 4.2, 6), '#4a3624');
    else if (barrageType === 'waves') { mesh = paperMesh(new THREE.CylinderGeometry(1.1, 1.4, 8.8, 8, 1, false, 0, Math.PI), '#4ba0ad'); mesh.rotation.z = Math.PI / 2; }
    else if (barrageType === 'shadows') mesh = new THREE.Mesh(new THREE.TetrahedronGeometry(0.16 + (i % 3) * 0.06), new THREE.MeshBasicMaterial({ color: '#080a09' }));
    else if (barrageType === 'lasers' || barrageType === 'eyebeam') mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 1, 8), makeGlowMat(bossAttackColor, 0.92));
    else if (barrageType === 'ice') mesh = paperMesh(new THREE.ConeGeometry(0.55, 3.8, 5), '#ccebff');
    else if (barrageType === 'lightning') mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.55, 24, 6), makeGlowMat('#ffe578', 0.92));
    else if (barrageType === 'chains') mesh = paperMesh(new THREE.CylinderGeometry(0.2, 0.24, 1, 6), '#2e333d');
    else mesh = paperMesh(new THREE.DodecahedronGeometry(0.55, 0), bossAttackColor, { emissive: bossAttackColor, emissiveIntensity: 0.75 });
    mesh.visible = false;
    root.add(mesh);
    hazards.push(mesh);
  }

  // Boss Counterattack Shockwave (Act 2: 7.5..8.9s)
  const counterWave = new THREE.Mesh(new THREE.RingGeometry(1.0, 2.2, 24), makeGlowMat(bossAttackColor, 0.92));
  counterWave.rotation.x = -Math.PI / 2; counterWave.visible = false; root.add(counterWave);

  // REAL 3D PAPERCRAFT ARROWS FOR ARCHER:
  // 1 mid-air evade arrow (Act 1) + 4 Act 2 volley arrows (2 direct elemental + 2 curving rear-flank arrows!)
  const midAirArrow = makePaperArrow(archerArrowType, 1.15); root.add(midAirArrow);
  const volleyArrows = [
    makePaperArrow(archerArrowType, 1.15),
    makePaperArrow(archerArrowType, 1.15),
    makePaperArrow('flank', 1.2), // Curves wide around left flank -> hits boss from BEHIND!
    makePaperArrow('flank', 1.2), // Curves wide around right flank -> hits boss from BEHIND!
  ];
  volleyArrows.forEach(a => root.add(a));

  // Giant Ultimate Papercraft Arrow + Spectral Energy Bow (when Archer is Finisher!)
  const giantArrow = makePaperArrow('giant', 2.45);
  root.add(giantArrow);
  const spectralBow = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.14, 6, 18, Math.PI * 1.1), makeGlowMat(finisherColor, 0.92));
  spectralBow.rotation.z = -Math.PI * 0.55;
  spectralBow.visible = false;
  root.add(spectralBow);

  // WIZARD ELEMENTAL SPELL OBJECTS (Act 2 Cast + Act 3 Ultimate):
  // Fire: Fireball + Flame Vortex rings | Ice: 6 Crystalline Frost Spikes | Light: Radiant Pillar + Halo | Shadow: Void Eclipse Orb + Tendrils
  const wizAct2Orb = new THREE.Mesh(
    wizardSchool === 'ice' ? new THREE.OctahedronGeometry(0.7, 0) : new THREE.DodecahedronGeometry(0.68, 0),
    makeGlowMat(wizCol.main, 0.95)
  );
  wizAct2Orb.visible = false; root.add(wizAct2Orb);

  const wizUltGroup = new THREE.Group();
  const wizUltCore = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 1, 12, 1, true), makeGlowMat(wizCol.main, 0.92));
  const wizUltPillar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.9, 34, 14, 1, true), makeGlowMat(wizCol.main, 0.45));
  const wizUltRings = [0, 1, 2].map((i) => {
    const r = new THREE.Mesh(new THREE.RingGeometry(1.8 + i * 0.8, 2.2 + i * 0.8, 16), makeGlowMat(i % 2 ? wizCol.sub : wizCol.main, 0.88));
    r.rotation.x = -Math.PI / 2;
    wizUltGroup.add(r);
    return r;
  });
  // Ice spikes / Shadow tendrils / Fire embers around the Boss for distinct elemental visuals!
  const elemShards = [];
  for (let i = 0; i < 8; i++) {
    const geom = wizardSchool === 'ice'
      ? new THREE.ConeGeometry(0.55, 4.6, 5)
      : (wizardSchool === 'shadow' ? new THREE.TorusGeometry(1.6, 0.16, 6, 12) : new THREE.ConeGeometry(0.42, 3.2, 6));
    const mat = wizardSchool === 'shadow'
      ? new THREE.MeshStandardMaterial({ color: '#1c0e2b', emissive: '#8f4dff', emissiveIntensity: 0.7, roughness: 0.95 })
      : makeGlowMat(i % 2 ? wizCol.main : wizCol.sub, 0.88);
    const sh = new THREE.Mesh(geom, mat);
    wizUltGroup.add(sh);
    elemShards.push(sh);
  }
  wizUltGroup.add(wizUltCore, wizUltPillar);
  wizUltGroup.visible = false;
  root.add(wizUltGroup);

  const updateCharge = makeChargeAura(root, finisherColor);
  const shieldBlockBurst = makeSparkBurst(root, '#ffe478', 24);
  const barrierDeflectBurst = makeSparkBurst(root, '#78eeff', 24);
  const parryBurst = makeSparkBurst(root, '#ff6852', 24);
  const ultBurst = makeSparkBurst(root, finisherColor, 46);

  const tmpP = new THREE.Vector3();
  const tmpNext = new THREE.Vector3();

  return (t) => {
    const inAct1 = t < 5.4;
    let bossAttackPow = 0;
    attackTimes.forEach((at) => {
      if (t >= at && t < at + 0.95) bossAttackPow = Math.max(bossAttackPow, Math.sin(((t - at) / 0.95) * Math.PI));
    });

    // Act 1 phase windows (cleanly synchronized with the 4 boss attacks!)
    const blk1 = smoothstep(0.55, 0.85, t) * (1 - smoothstep(1.55, 1.85, t)); // Attack 1: Knight frontline shield block!
    const evd2 = smoothstep(1.85, 2.25, t) * (1 - smoothstep(2.75, 3.1, t));  // Attack 2: Archer backflip + Knight left dodge!
    const bar3 = smoothstep(3.0, 3.25, t) * (1 - smoothstep(4.05, 4.3, t));   // Attack 3: Wizard Magic Barrier Dome intercepts!
    const evd4 = smoothstep(4.25, 4.6, t) * (1 - smoothstep(5.05, 5.4, t));   // Attack 4: Full-party athletic dodge!

    // Act 2 (5.4..9.2s): Multi-angle counter (5.4..7.3s) -> Boss Guard (6.3..7.5s) -> Boss Counter (7.5..8.9s)
    const counterU = clamp01((t - 5.4) / 1.9);
    const inCounter = t >= 5.4 && t < 7.4;
    const bossGuardPow = smoothstep(6.2, 6.55, t) * (1 - smoothstep(7.25, 7.6, t));
    const bossCounterPow = smoothstep(7.45, 7.8, t) * (1 - smoothstep(8.45, 9.0, t));
    const skidBack = smoothstep(7.6, 8.2, t) * (1 - smoothstep(8.9, 9.4, t));

    // Act 3 (9.2..12.6s): Finisher Hero charges up & unleashes role-authentic Ultimate!
    const ultChargeOn = t >= 9.2 && t < 10.75;
    const ultFireOn = t >= 10.75 && t < 12.6;
    const finHero = heroFinisherHero === 'knight' ? knight : (heroFinisherHero === 'archer' ? archer : wizard);

    // =========================================================================
    // A. KNIGHT CHOREOGRAPHY: Frontline Tanking + Clean Dodging + 5 Attack Angles
    // =========================================================================
    let kx = -1.6, ky = 0, kz = 6.8;
    let kRotX = 0, kRotZ = 0;
    let kShieldRaise = 0;
    let kSwordSwing = -0.35;
    let kFaceX = 0, kFaceZ = -4.8;
    knightSlash.visible = false;
    knightUltSlash.visible = false;

    if (t < 5.4) {
      // Attack 1: Knight sprints dead-center IN FRONT of Wizard & Archer (x=0, z=4.5) and braces Tower Shield!
      if (blk1 > 0.01) {
        kx = lerp(-1.6, 0.0, blk1);
        kz = lerp(6.8, 4.55, blk1) + (t > 1.05 && t < 1.45 ? Math.sin(((t - 1.05) / 0.4) * Math.PI) * 0.45 : 0);
        kShieldRaise = blk1;
        kRotX = blk1 * 0.18;
      }
      // Attack 2: Knight sidesteps/rolls cleanly to left flank (x = -5.2) out of the sweep!
      if (evd2 > 0.01) {
        kx = lerp(kx, -5.2, evd2);
        kz = lerp(kz, 6.4, evd2);
        ky = Math.sin(evd2 * Math.PI) * 1.4;
        kRotZ = Math.sin(evd2 * Math.PI) * 0.65;
        kSwordSwing = -0.35 - evd2 * 1.4;
      }
      // Attack 3: Knight holds left guard near Wizard's Magic Barrier
      if (bar3 > 0.01) {
        kx = lerp(-2.4, -1.8, bar3);
        kz = lerp(6.6, 5.8, bar3);
        kShieldRaise = bar3 * 0.85;
      }
      // Attack 4: Knight vaults cleanly to right flank (x = +3.8) over low attack!
      if (evd4 > 0.01) {
        kx = lerp(-1.8, 3.8, evd4);
        kz = lerp(6.2, 5.6, evd4);
        ky = Math.sin(evd4 * Math.PI) * 2.4;
        kRotX = Math.sin(evd4 * Math.PI) * 0.4;
      }
    } else if (inCounter) {
      // ACT 2: Knight executes their distinct MULTI-ANGLE attack!
      const u = counterU;
      const strikeWin = smoothstep(0.35, 0.52, u) * (1 - smoothstep(0.65, 0.82, u));
      if (knightStyle === 'flank_left') {
        // Curved dash around left flank -> diagonal upward slash!
        bezier3(new THREE.Vector3(-2.4, 0, 6.2), new THREE.Vector3(-6.4, 0.6, 0.2), new THREE.Vector3(-2.1, 1.4, -2.0), Math.sin(u * Math.PI), tmpP);
        kx = tmpP.x; ky = tmpP.y; kz = tmpP.z;
        kSwordSwing = -0.4 - strikeWin * 2.6;
        if (strikeWin > 0.15) {
          knightSlash.visible = true;
          knightSlash.position.set(kx + 1.2, ky + 1.9, kz - 0.8);
          knightSlash.rotation.set(0.35, 0.5, -0.7 + strikeWin * 1.6);
        }
      } else if (knightStyle === 'flank_right') {
        // Curved roll around right flank -> 360 spinning horizontal cleave!
        bezier3(new THREE.Vector3(2.8, 0, 6.2), new THREE.Vector3(6.6, 0.5, 0.4), new THREE.Vector3(2.2, 1.2, -2.0), Math.sin(u * Math.PI), tmpP);
        kx = tmpP.x; ky = tmpP.y; kz = tmpP.z;
        kSwordSwing = -1.6;
        if (strikeWin > 0.15) {
          knightSlash.visible = true;
          knightSlash.position.set(kx - 1.1, ky + 1.6, kz - 0.8);
          knightSlash.rotation.set(Math.PI / 2, 0, strikeWin * 3.8);
        }
      } else if (knightStyle === 'aerial_slam') {
        // High vertical leap directly over boss guard -> plunging overhead slam!
        const s = Math.sin(u * Math.PI);
        kx = lerp(-1.5, 0.0, s);
        kz = lerp(6.2, -1.6, s);
        ky = Math.pow(s, 0.75) * 5.8;
        kSwordSwing = -0.5 - strikeWin * 2.9;
        if (strikeWin > 0.15) {
          knightSlash.visible = true;
          knightSlash.position.set(0, ky - 0.4, kz - 0.6);
          knightSlash.rotation.set(0, Math.PI / 2, -0.8 + strikeWin * 2.1);
        }
      } else if (knightStyle === 'shield_bash_riposte') {
        // Tower Shield bash charge -> pivot riposte cross-slash!
        const s = Math.sin(u * Math.PI);
        kx = lerp(-1.2, -0.8, s);
        kz = lerp(5.8, -1.5, s);
        kShieldRaise = u < 0.48 ? 1.0 : 0.25;
        kSwordSwing = u >= 0.48 ? -2.4 * strikeWin : -0.3;
        if (u >= 0.46 && strikeWin > 0.15) {
          knightSlash.visible = true;
          knightSlash.position.set(kx + 0.8, 2.0, kz - 0.7);
          knightSlash.rotation.set(0.25, 0.2, 0.6 - strikeWin * 1.8);
        }
      } else {
        // rear_ambush: Wide sprint behind the boss -> rear flank backstab cleave!
        bezier3(new THREE.Vector3(-2.2, 0, 6.0), new THREE.Vector3(-7.6, 0.4, -4.6), new THREE.Vector3(-1.4, 1.0, -7.2), Math.sin(u * Math.PI), tmpP);
        kx = tmpP.x; ky = tmpP.y; kz = tmpP.z;
        kSwordSwing = -0.4 - strikeWin * 2.6;
        if (strikeWin > 0.15) {
          knightSlash.visible = true;
          knightSlash.position.set(kx + 0.8, 2.1, kz + 1.2);
          knightSlash.rotation.set(Math.PI / 2.2, 0.4, strikeWin * 2.4);
        }
      }
    } else if (t < 9.2) {
      // Boss Counter Shockwave: Knight plants Tower Shield squarely in front & skids back guarding the team!
      kx = lerp(-1.5, 0.0, skidBack);
      kz = lerp(3.4, 6.9, skidBack);
      kShieldRaise = 1.0;
      kRotX = -skidBack * 0.22;
    } else {
      // Act 3 & 4
      kx = -2.4; kz = 6.2; kShieldRaise = 0.4;
      if (heroFinisherHero === 'knight') {
        const prep = smoothstep(9.2, 10.3, t);
        const strikeU = clamp01((t - 10.75) / 1.45);
        const leapArc = Math.sin(strikeU * Math.PI);
        if (t < 10.75) {
          kx = lerp(-2.4, knightStyle === 'flank_right' ? 3.2 : -2.8, prep);
          kz = lerp(6.2, 5.2, prep);
          kSwordSwing = -0.4 - prep * 1.8;
        } else if (t < 12.6) {
          // Dramatic aerial flanking ultimate cleave right through the boss!
          const startP = new THREE.Vector3(knightStyle === 'flank_right' ? 3.2 : -2.8, 0, 5.2);
          const midP = new THREE.Vector3(knightStyle === 'flank_right' ? 5.2 : -5.2, 5.6, -0.5);
          const endP = new THREE.Vector3(0, 1.8, -2.4);
          bezier3(startP, midP, endP, Math.min(1, strikeU * 1.25), tmpP);
          kx = tmpP.x; ky = Math.max(0, tmpP.y * (1 - smoothstep(0.75, 1.0, strikeU))); kz = tmpP.z;
          kSwordSwing = -2.8 * leapArc;
          if (strikeU > 0.28 && strikeU < 0.92) {
            const su = (strikeU - 0.28) / 0.64;
            knightUltSlash.visible = true;
            knightUltSlash.position.set(0, targetY * 0.78, -3.2);
            knightUltSlash.rotation.set(0.35, 0.2, -1.2 + su * 2.5);
            knightUltSlash.scale.setScalar(2.4 + su * 1.2);
          }
        } else {
          kx = -2.0; kz = 4.2; ky = 0; kSwordSwing = -0.6;
        }
      }
    }

    knight.position.set(kx, ky, kz);
    knight.rotation.x = kRotX;
    knight.rotation.z = kRotZ;
    knight.userData.armR.rotation.x = kSwordSwing;
    knight.userData.armL.rotation.y = kShieldRaise * 1.05;
    knight.userData.armL.position.x = lerp(-0.52, -0.14, kShieldRaise);
    knight.userData.shieldGlow.visible = kShieldRaise > 0.55;
    knight.userData.shieldGlow.rotation.z = t * 4.5;
    faceTarget(knight, kFaceX, kFaceZ);

    // Shield Impact Ring when Knight blocks Attack 1 or Boss Counter!
    const shieldImpact1 = t >= 1.0 && t < 1.55;
    const shieldImpact2 = t >= 7.65 && t < 8.35;
    shieldWave.visible = shieldImpact1 || shieldImpact2;
    if (shieldWave.visible) {
      const su = shieldImpact1 ? (t - 1.0) / 0.55 : (t - 7.65) / 0.7;
      shieldWave.position.set(knight.position.x, 1.55, knight.position.z - 0.95);
      shieldWave.scale.setScalar(0.6 + su * 2.1);
      shieldWave.material.opacity = (1 - su) * 0.9;
    }
    shieldBlockBurst(t, 1.05, 0, 1.55, 3.9);

    // =========================================================================
    // B. WIZARD CHOREOGRAPHY: Protective Magic Barrier + 4 Elemental Spell Schools
    // =========================================================================
    let wx = 0.0, wy = 0, wz = 9.8;
    let wCast = -0.3;
    if (t < 5.4) {
      // Attack 1: Safely behind Knight's shield!
      // Attack 2: Glides left out of sweep
      wx = -evd2 * 2.8 + bar3 * 0.6 - evd4 * 3.8;
      wy = Math.sin(evd4 * Math.PI) * 1.2;
      wz = 9.8 - bar3 * 1.4;
      wCast = -0.3 - bar3 * 1.25;
    } else if (t < 7.5) {
      // Act 2: Steps forward & casts elemental spell!
      wx = -1.2; wz = 8.4; wCast = -1.35;
    } else if (t < 9.2) {
      // Boss Counter: Erects Magic Barrier & slides back safely!
      wx = 0.4; wz = 8.4 + skidBack * 2.0; wCast = -1.2;
    } else {
      wx = heroFinisherHero === 'wizard' ? lerp(0.4, 0.0, smoothstep(9.2, 10.0, t)) : -2.6;
      wz = heroFinisherHero === 'wizard' ? lerp(9.4, 7.8, smoothstep(9.2, 10.0, t)) : 9.4;
      wCast = heroFinisherHero === 'wizard' && (ultChargeOn || ultFireOn) ? -1.55 : -0.45;
    }
    wizard.position.set(wx, wy, wz);
    wizard.userData.armR.rotation.x = wCast;
    wizard.userData.armL.rotation.x = (bar3 > 0.1 || skidBack > 0.1) ? -1.1 : -0.3;
    faceTarget(wizard, 0, -4.8);

    // Team Protective Magic Barrier:
    // - Attack 3 (3.0..4.3s): Giant Team-Wide Dome enclosing ALL 3 heroes (odd bosses) OR Individual Ally Shields cast onto Knight & Archer (even bosses)!
    // - Boss Counter (7.55..8.75s): Switches to the complementary mode so every battle shows BOTH giant team dome & ally bubbles!
    const useDomeFirst = (bossKey === 'rootking' || bossKey === 'shadowmother' || bossKey === 'spiderqueen' || bossKey === 'idolcolossus' || bossKey === 'gatelord');
    const inAct1Bar = bar3 > 0.08;
    const inAct2Bar = t >= 7.55 && t < 8.75;
    const barrierOn = inAct1Bar || inAct2Bar;
    const barrierMode = inAct1Bar ? (useDomeFirst ? 'giant_dome' : 'ally_bubbles') : (useDomeFirst ? 'ally_bubbles' : 'giant_dome');
    const barrierHit = (t >= 3.35 && t < 3.95) || (t >= 7.75 && t < 8.35) ? 1.0 : 0.0;
    magicBarrier.update(barrierOn, barrierMode, wizard, knight, archer, t, barrierHit);
    barrierDeflectBurst(t, 3.45, 0, 2.2, 4.3);

    // Wizard Act 2 Offensive Elemental Spell (5.7..6.9s)
    const wSpellU = (t - 5.7) / 1.15;
    wizAct2Orb.visible = wSpellU >= 0 && wSpellU <= 1;
    if (wizAct2Orb.visible) {
      if (wSpellU < 0.72) {
        const v = wSpellU / 0.72;
        wizAct2Orb.position.set(lerp(wx, 0, v), lerp(2.6, targetY, v) + Math.sin(v * Math.PI) * 1.8, lerp(wz - 0.8, -2.5, v));
        wizAct2Orb.scale.setScalar(0.85 + v * 0.65);
      } else {
        // Deflected upward by Boss Guard!
        const v = (wSpellU - 0.72) / 0.28;
        wizAct2Orb.position.set(lerp(0, -5.5, v), lerp(targetY, 8.8, v), lerp(-2.5, 1.5, v));
        wizAct2Orb.scale.setScalar(1.2 * (1 - v * 0.7));
      }
      wizAct2Orb.rotation.set(t * 9, t * 7, 0);
    }

    // =========================================================================
    // C. ARCHER CHOREOGRAPHY: Acrobatic Dodging + Real 3D Elemental & Curving Arrows
    // =========================================================================
    let ax = 3.2, ay = 0, az = 8.6;
    let aFlipX = 0, aDraw = 0;
    if (t < 5.4) {
      // Attack 1: Stays behind Knight's right flank drawing bow
      // Attack 2: Full acrobatic backflip/side-leap cleanly out to x = 6.8 & looses mid-air arrow!
      // Attack 3: Steps inside Wizard's Magic Barrier Dome!
      // Attack 4: Agile dive-roll to right vantage!
      ax = 3.2 + evd2 * 3.6 - bar3 * 2.0 + evd4 * 3.2;
      ay = Math.sin(evd2 * Math.PI) * 2.8 + Math.sin(evd4 * Math.PI) * 1.9;
      az = 8.6 + evd2 * 0.6 - bar3 * 0.4;
      aFlipX = evd2 > 0.05 ? -evd2 * Math.PI * 2 : 0; // Visible full backflip!
      aDraw = (t > 2.25 && t < 2.9) ? 1.0 : 0.35;
    } else if (t < 7.5) {
      // Act 2: Repositions wide right & looses rapid 4-arrow volley (including rear-curving arrows!)
      ax = 4.6; az = 7.4; ay = 0; aDraw = 1.0;
    } else if (t < 9.2) {
      // Boss Counter: Acrobatic backflip cleanly out of shockwave!
      ax = 4.6 + skidBack * 1.6;
      az = 7.4 + skidBack * 3.0;
      ay = Math.sin(skidBack * Math.PI) * 2.4;
      aFlipX = -skidBack * Math.PI * 2;
    } else {
      ax = heroFinisherHero === 'archer' ? lerp(4.6, 0.2, smoothstep(9.2, 10.1, t)) : 3.8;
      az = heroFinisherHero === 'archer' ? lerp(8.8, 7.4, smoothstep(9.2, 10.1, t)) : 8.4;
      if (heroFinisherHero === 'archer' && t >= 10.35 && t < 12.2) {
        const aLeap = smoothstep(10.35, 11.0, t) * (1 - smoothstep(11.35, 12.2, t));
        ay = Math.sin(aLeap * Math.PI) * 3.8;
        aDraw = t < 10.85 ? 1.0 : 0.1;
      } else {
        aDraw = ultChargeOn && heroFinisherHero === 'archer' ? 1.0 : 0.3;
      }
    }
    archer.position.set(ax, ay, az);
    archer.rotation.x = aFlipX;
    archer.userData.armR.position.z = 0.05 - aDraw * 0.34;
    archer.userData.bowString.position.z = 0.34 - aDraw * 0.22;
    faceTarget(archer, 0, -4.8);

    // Mid-air Evade Arrow (Act 1: t = 2.45..3.15s — real 3D arrow fired right out of backflip!)
    const midU = (t - 2.45) / 0.68;
    midAirArrow.visible = midU >= 0 && midU <= 1;
    if (midAirArrow.visible) {
      const p0 = new THREE.Vector3(6.2, 3.2, 8.6);
      const p1 = new THREE.Vector3(3.4, 4.6, 2.2);
      const p2 = new THREE.Vector3(0.4, targetY, -3.2);
      bezier3(p0, p1, p2, midU, tmpP);
      bezier3(p0, p1, p2, Math.min(1, midU + 0.04), tmpNext);
      midAirArrow.position.copy(tmpP);
      midAirArrow.lookAt(tmpNext);
    }

    // Act 2 Archer Volley: 2 direct elemental arrows (deflected by Boss Guard) + 2 CURVING REAR-FLANK ARROWS (arc behind Boss!)
    volleyArrows.forEach((arr, i) => {
      const st = 5.5 + i * 0.28;
      const dur = i >= 2 ? 1.15 : 0.72;
      const u = (t - st) / dur;
      arr.visible = u >= 0 && u <= 1;
      if (!arr.visible) return;
      if (i < 2) {
        // Direct elemental arrows -> deflect off Boss Guard at u=0.68!
        if (u < 0.68) {
          const v = u / 0.68;
          const p0 = new THREE.Vector3(4.4, 1.9, 7.2);
          const p1 = new THREE.Vector3(2.2, 3.4 + i * 0.6, 2.0);
          const p2 = new THREE.Vector3((i - 0.5) * 1.4, targetY, -2.4);
          bezier3(p0, p1, p2, v, tmpP);
          bezier3(p0, p1, p2, Math.min(1, v + 0.05), tmpNext);
        } else {
          const v = (u - 0.68) / 0.32;
          const p0 = new THREE.Vector3((i - 0.5) * 1.4, targetY, -2.4);
          const p1 = new THREE.Vector3(i % 2 ? 4.5 : -4.5, targetY + 2.8, 0.2);
          const p2 = new THREE.Vector3(i % 2 ? 8.0 : -8.0, targetY + 1.2, 3.0);
          bezier3(p0, p1, p2, v, tmpP);
          bezier3(p0, p1, p2, Math.min(1, v + 0.05), tmpNext);
        }
      } else {
        // CURVING REAR-FLANK ARROWS: swing wide around Boss's flank & curve inward to strike from BEHIND!
        const side = i === 2 ? -1 : 1;
        const p0 = new THREE.Vector3(4.4, 2.0, 7.2);
        const p1 = new THREE.Vector3(side * 10.5, targetY + 1.6, -7.8);
        const p2 = new THREE.Vector3(0, targetY, -5.2);
        bezier3(p0, p1, p2, u, tmpP);
        bezier3(p0, p1, p2, Math.min(1, u + 0.04), tmpNext);
      }
      arr.position.copy(tmpP);
      arr.lookAt(tmpNext);
    });
    parryBurst(t, 6.25, 0, targetY, -2.5);

    // =========================================================================
    // D. BOSS 4-HIT BARRAGE WITH REALISTIC SHIELD & MAGIC BARRIER INTERCEPTION!
    //    - Wave 0 (0.65..1.6s): STOPS/RICOCHETS at Knight's Tower Shield (z = 4.35)!
    //    - Wave 1 (1.9..2.85s): Sweeps right/center while Archer backflips over it!
    //    - Wave 2 (3.1..4.05s): STOPS/SHATTERS at Wizard's Magic Barrier (z = 6.3)!
    //    - Wave 3 (4.3..5.25s): Final sweep cleanly dodged by all 3 heroes!
    // =========================================================================
    if (barrageType === 'shadows') {
      hazards.forEach((p, i) => {
        p.visible = t < 12.8;
        if (!p.visible) return;
        const u = ((t * (0.95 + (i % 5) * 0.14) + i * 0.17) % 1.0);
        if (inAct1 || bossCounterPow > 0.1) {
          // Stop shadow particles at Knight's shield (z=4.2) or Wizard's barrier (z=6.1) so they visibly deflect!
          const maxZ = blk1 > 0.3 ? 4.2 : (bar3 > 0.3 ? 6.1 : 8.8);
          const pz = lerp(-4.0, maxZ, u);
          const deflectX = (pz > maxZ - 0.5) ? (i % 2 ? 1 : -1) * 2.4 : 0;
          p.position.set(Math.sin(i * 12.9) * 4.2 + deflectX, 1.4 + (i % 8) * 0.55, pz);
        } else {
          const a = t * 1.6 + i * 0.23;
          p.position.set(Math.cos(a) * 4.8, 1.4 + (i % 8) * 0.6, -4.8 + Math.sin(a) * 3.2);
        }
      });
    } else if (barrageType === 'lasers' || barrageType === 'eyebeam' || barrageType === 'chains') {
      hazards.forEach((h, i) => {
        if (i >= 4) { h.visible = false; return; }
        const at = attackTimes[i];
        const on = t >= at && t < at + 0.95;
        if (on) {
          const u = (t - at) / 0.95;
          if (i === 0) {
            // Wave 0 fires straight at Knight's raised Tower Shield & stops at z = 4.35!
            alignBeam(h, 0, targetY, -4.2, knight.position.x, 1.6, 4.35, 1.05 + 0.2 * Math.sin(t * 30));
          } else if (i === 2) {
            // Wave 2 fires at the party & stops cleanly on the Giant Team Barrier / Ally Shields!
            alignBeam(h, 0.0, targetY, -4.2, 0.0, 2.2, 4.4, 1.05 + 0.2 * Math.sin(t * 30));
          } else {
            const sweepX = i === 1 ? lerp(-2.5, 4.2, u) : lerp(5.2, -5.2, u);
            alignBeam(h, (i - 1.5) * 1.5, targetY, -4.2, sweepX, 1.1, 7.6, 1.0 + 0.2 * Math.sin(t * 28));
          }
        } else h.visible = false;
      });
    } else if (barrageType === 'roots' || barrageType === 'ice' || barrageType === 'lightning') {
      hazards.forEach((h, i) => {
        const waveIdx = Math.floor(i / 3);
        const at = attackTimes[waveIdx % 4] + (i % 3) * 0.1;
        const on = t >= at && t < at + 0.95;
        h.visible = on;
        if (on) {
          const u = smoothstep(at, at + 0.24, t) * (1 - smoothstep(at + 0.72, at + 0.95, t));
          const laneX = waveIdx === 0 ? (i % 3 - 1) * 2.2 : (waveIdx === 1 ? 1.5 + (i % 3) * 1.8 : -3.4 + (i % 3) * 3.4);
          const laneZ = waveIdx === 0 ? 3.5 : (waveIdx === 2 ? 5.8 : 4.2 + waveIdx * 1.2);
          h.position.set(laneX, barrageType === 'lightning' ? 12 : lerp(-2.4, 1.9, u), laneZ);
        }
      });
    } else if (barrageType === 'waves') {
      hazards.forEach((h, i) => {
        if (i >= 4) { h.visible = false; return; }
        const at = attackTimes[i];
        const on = t >= at && t < at + 1.05;
        h.visible = on;
        if (on) {
          const u = (t - at) / 1.05;
          const stopZ = i === 0 ? 3.8 : (i === 2 ? 5.8 : 9.4);
          h.position.set(i === 1 ? 2.4 : 0, 1.2, lerp(-2.0, stopZ, u));
          h.scale.setScalar(u > 0.85 && (i === 0 || i === 2) ? 1 - (u - 0.85) * 4 : 1);
        }
      });
    } else {
      // Boulders / venom / fiery orbs: Wave 0 stops & shatters on Knight's Shield; Wave 2 stops on Wizard's Barrier!
      hazards.forEach((h, i) => {
        const waveIdx = Math.floor(i / 3);
        const at = attackTimes[waveIdx % 4] + (i % 3) * 0.12;
        const u = (t - at) / 0.82;
        h.visible = u >= 0 && u <= 1;
        if (h.visible) {
          const stopZ = waveIdx === 0 ? 4.2 : (waveIdx === 2 ? 6.1 : 8.5);
          const endX = waveIdx === 0 ? (i % 3 - 1) * 1.2 : (waveIdx === 2 ? wx + (i % 3 - 1) * 1.1 : (i % 3 - 1) * 3.8);
          h.position.set(lerp(0, endX, u), lerp(targetY, 1.4, u) + Math.sin(u * Math.PI) * 2.5, lerp(-3.6, stopZ, u));
          h.rotation.set(t * 7, t * 5, 0);
        }
      });
    }

    // Boss Counter-Slam Shockwave (7.5..8.9s)
    const cwOn = t > 7.5 && t < 8.9;
    counterWave.visible = cwOn;
    if (cwOn) {
      const cu = (t - 7.5) / 1.4;
      counterWave.position.set(0, 0.35, -3.5);
      counterWave.scale.setScalar(0.8 + cu * 6.4);
      counterWave.material.opacity = (1 - cu) * 0.92;
    }

    // =========================================================================
    // E. ACT 3 ROLE-AUTHENTIC ULTIMATE FINISHER (9.2..12.6s)
    //    - Archer: Summons Spectral Bow + fires COLOSSAL 3D PAPERCRAFT ARROW!
    //    - Wizard: Unleashes Elemental Ultimate (Light Pillar / Fire Vortex / Ice Prison / Shadow Eclipse)!
    //    - Knight: Giant Glowing Crescent Sword Slash (already animated in Section A)!
    // =========================================================================
    updateCharge(t, 9.2, 10.75, finHero);

    spectralBow.visible = false;
    giantArrow.visible = false;
    wizUltGroup.visible = false;

    if (heroFinisherHero === 'archer') {
      if (ultChargeOn) {
        const cu = clamp01((t - 9.2) / 1.55);
        spectralBow.visible = true;
        spectralBow.position.set(archer.position.x, archer.position.y + 1.85, archer.position.z - 0.95);
        spectralBow.scale.setScalar(0.5 + cu * 0.7);
        giantArrow.visible = true;
        giantArrow.position.set(archer.position.x, archer.position.y + 1.85, archer.position.z - 0.55 + cu * 0.6);
        giantArrow.lookAt(0, targetY, -4.8);
      } else if (ultFireOn) {
        const fu = clamp01((t - 10.75) / 0.85);
        spectralBow.visible = fu < 0.35;
        spectralBow.position.set(archer.position.x, archer.position.y + 1.85, archer.position.z - 0.95);
        giantArrow.visible = t < 12.1;
        const p0 = new THREE.Vector3(archer.position.x, archer.position.y + 1.9, archer.position.z - 0.6);
        const p2 = new THREE.Vector3(0, targetY, -4.6);
        tmpP.lerpVectors(p0, p2, Math.min(1, fu * 1.15));
        giantArrow.position.copy(tmpP);
        giantArrow.lookAt(p2);
      }
    } else if (heroFinisherHero === 'wizard' && ultFireOn) {
      wizUltGroup.visible = true;
      const pulse = 0.95 + 0.22 * Math.sin(t * 30);
      alignBeam(wizUltCore, wizard.position.x, wizard.position.y + 2.3, wizard.position.z - 0.6, 0, targetY, -4.6, pulse);
      wizUltPillar.visible = t > 11.1;
      wizUltPillar.position.set(0, 15, -4.8);
      wizUltPillar.scale.setScalar(0.9 + 0.18 * Math.sin(t * 24));
      wizUltRings.forEach((r, idx) => {
        r.visible = t > 11.0;
        r.position.set(0, 0.6 + idx * 2.4 + Math.sin(t * 8 + idx) * 0.35, -4.8);
        r.rotation.z = t * (idx % 2 ? 4.5 : -3.8);
        r.scale.setScalar(0.85 + 0.25 * Math.sin(t * 14 + idx));
      });
      elemShards.forEach((sh, i) => {
        sh.visible = t > 11.05;
        const a = (i / 8) * Math.PI * 2 + t * (wizardSchool === 'shadow' ? 3.5 : 1.8);
        const rad = wizardSchool === 'shadow' ? 2.4 : 3.2;
        sh.position.set(Math.cos(a) * rad, wizardSchool === 'ice' ? 2.0 : targetY + Math.sin(a * 2) * 1.6, -4.8 + Math.sin(a) * rad);
        sh.rotation.set(wizardSchool === 'ice' ? 0.2 : t * 4, a, wizardSchool === 'ice' ? -0.25 : t * 3);
      });
    }

    ultBurst(t, 11.2, 0, targetY, -3.8);

    // Update Boss (including Act 4 Defeat!)
    const bossStun = smoothstep(8.7, 9.2, t) * (1 - smoothstep(10.8, 11.3, t));
    const bossRecoil = smoothstep(11.1, 11.4, t) * (1 - smoothstep(12.2, 12.6, t));
    bossRig.update(t, {
      attack: Math.max(bossAttackPow, bossCounterPow),
      guard: bossGuardPow,
      stun: bossStun,
      recoil: bossRecoil,
      basePos
    });

    // Dynamic 4-Act Cinematic Camera!
    const shake = (bossAttackPow > 0.7 && t < 5.4) ? 0.15 : (cwOn ? 0.22 : ((t > 11.1 && t < 13.4) ? 0.3 : 0));
    if (t < 5.4) {
      const u = t / 5.4;
      setCam(lerp(-9.2, 8.6, u), lerp(7.4, 5.6, u), 20.2, 0, 3.4, 2.5, t, shake);
    } else if (t < 9.2) {
      const u = (t - 5.4) / 3.8;
      setCam(lerp(8.6, -8.0, u), lerp(5.6, 6.6, u), 18.8, 0, 4.2, 0.2, t, shake);
    } else if (t < 12.2) {
      const u = (t - 9.2) / 3.0;
      setCam(lerp(-8.0, 6.8, u), lerp(4.4, 5.4, u), lerp(15.2, 17.5, u), lerp(finHero.position.x, 0, u), lerp(2.6, targetY, u), lerp(finHero.position.z, -3.5, u), t, shake);
    } else {
      const u = (t - 12.2) / 3.8;
      setCam(lerp(6.8, -5.5, u), lerp(5.4, 7.2, u), lerp(17.5, 19.5, u), 0, 4.4, -4.6, t, shake);
    }
  };
}

// =============================================================================

function buildBoss01(root) {
  makeArenaBase(root, '#1f2b1b', '#1a2317', '#394c2e', '#4f633c', '#f2cf88', 1.15);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2; if (Math.sin(a) > 0.12) continue;
    const d = 17 + (i % 3) * 3.5;
    const tr = paperMesh(new THREE.CylinderGeometry(0.9, 1.5, 12, 7), '#4b3b2b'); tr.position.set(Math.cos(a) * d, 6, Math.sin(a) * d); root.add(tr);
    const can = paperMesh(new THREE.DodecahedronGeometry(4.2, 0), i % 2 ? '#2e4a28' : '#3d5c32'); can.position.set(Math.cos(a) * d, 12.2, Math.sin(a) * d); root.add(can);
  }
  return makeBackAndForthBattle(root, {
    bossKey: 'rootking', deathType: 'burn_ash', deathColor: '#ff7a1c',
    bossAttackColor: '#5c422c', heroFinisherHero: 'knight', finisherColor: '#ff9426',
    barrageType: 'roots', wizardSchool: 'fire', archerArrowType: 'fire', knightStyle: 'flank_left', targetY: 4.4
  });
}

function buildBoss02(root) {
  makeArenaBase(root, '#1b3540', '#1c3842', '#265863', '#c8b48a', '#ffdcb2', 1.2);
  const waves = [];
  for (let i = 0; i < 6; i++) {
    const w = paperMesh(new THREE.BoxGeometry(52, 0.9, 1.8), i % 2 ? '#316f7a' : '#3f8490', { outline: false });
    w.position.set(0, 0.2, -10 - i * 3.8); root.add(w); waves.push(w);
  }
  const up = makeBackAndForthBattle(root, {
    bossKey: 'brineemperor', scale: 0.88, deathType: 'fall_fade', deathColor: '#7ce8ff',
    bossAttackColor: '#4ba0ad', heroFinisherHero: 'wizard', finisherColor: '#72f2ff',
    barrageType: 'waves', wizardSchool: 'ice', archerArrowType: 'ice', knightStyle: 'shield_bash_riposte', targetY: 4.2
  });
  return (t) => { waves.forEach((w, i) => { w.position.y = 0.2 + Math.sin(t * 2.4 + i) * 0.35; }); up(t); };
}

function buildBoss03(root) {
  makeArenaBase(root, '#121814', '#16201a', '#263428', '#3e4f3c', '#b7d4b2', 1.0);
  return makeBackAndForthBattle(root, {
    bossKey: 'shadowmother', deathType: 'dissolve_light', deathColor: '#ffe885',
    bossAttackColor: '#121614', heroFinisherHero: 'wizard', finisherColor: '#ffe885',
    barrageType: 'shadows', wizardSchool: 'light', archerArrowType: 'light', knightStyle: 'flank_right', targetY: 5.0
  });
}

function buildBoss04(root) {
  makeArenaBase(root, '#2a2230', '#322836', '#d4c3b0', '#9abbd0', '#fff0d6', 1.25);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2; if (Math.sin(a) > 0.12) continue;
    const cr = paperMesh(new THREE.ConeGeometry(1.2, 7 + (i % 4) * 2.2, 5), i % 2 ? '#b8d8eb' : '#d7ebf7', { roughness: 0.45 });
    cr.position.set(Math.cos(a) * 18, 3.2, Math.sin(a) * 17); cr.rotation.z = (i % 2 ? 0.16 : -0.16); root.add(cr);
  }
  return makeBackAndForthBattle(root, {
    bossKey: 'mirrorqueen', deathType: 'shatter_pieces', deathColor: '#80f4ff',
    bossAttackColor: '#80f4ff', heroFinisherHero: 'archer', finisherColor: '#ffe880',
    barrageType: 'lasers', wizardSchool: 'light', archerArrowType: 'light', knightStyle: 'flank_left', targetY: 5.0
  });
}

function buildBoss05(root) {
  makeArenaBase(root, '#171121', '#1b1426', '#2b2435', '#3e334d', '#d2b8ff', 1.1);
  for (let i = 0; i < 10; i++) {
    const web = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 28, 4), makeGlowMat('#b8c4d8', 0.45));
    web.position.set(-12 + i * 2.6, 9, -8.5); web.rotation.z = -0.5 + (i % 3) * 0.45; root.add(web);
  }
  return makeBackAndForthBattle(root, {
    bossKey: 'spiderqueen', scale: 0.88, deathType: 'burn_ash', deathColor: '#ff7828',
    bossAttackColor: '#b85cff', heroFinisherHero: 'knight', finisherColor: '#ff8a2e',
    barrageType: 'venom', wizardSchool: 'fire', archerArrowType: 'fire', knightStyle: 'rear_ambush', targetY: 4.5
  });
}

function buildBoss06(root) {
  makeArenaBase(root, '#1d2d3d', '#283d52', '#d7e6f0', '#96b9d4', '#e8f4ff', 1.25);
  return makeBackAndForthBattle(root, {
    bossKey: 'frosttitan', deathType: 'shatter_pieces', deathColor: '#78f2ff',
    bossAttackColor: '#98e4ff', heroFinisherHero: 'archer', finisherColor: '#ff941a',
    barrageType: 'ice', wizardSchool: 'fire', archerArrowType: 'fire', knightStyle: 'aerial_slam', targetY: 5.0
  });
}

function buildBoss07(root) {
  makeArenaBase(root, '#1b2b1e', '#203324', '#385435', '#6e6a5c', '#ffe4a3', 1.2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2; if (Math.sin(a) > 0.12) continue;
    const col = paperMesh(new THREE.CylinderGeometry(1.0, 1.2, 10, 8), '#7a7566'); col.position.set(Math.cos(a) * 16, 5, Math.sin(a) * 15); root.add(col);
  }
  return makeBackAndForthBattle(root, {
    bossKey: 'idolcolossus', deathType: 'shatter_pieces', deathColor: '#ffe478',
    bossAttackColor: '#ffe578', heroFinisherHero: 'knight', finisherColor: '#78f2ff',
    barrageType: 'lightning', wizardSchool: 'shadow', archerArrowType: 'ice', knightStyle: 'aerial_slam', targetY: 5.2
  });
}

function buildBoss08(root) {
  makeArenaBase(root, '#1f0d0a', '#29110c', '#2b201e', '#402622', '#ff8c42', 1.25);
  const lavaWaves = [];
  [-8.0, 8.0].forEach((lx) => {
    const river = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 34), makeGlowMat('#ff5c14', 0.92));
    river.rotation.x = -Math.PI / 2; river.position.set(lx, 0.14, 0); root.add(river);
    for (let k = 0; k < 5; k++) {
      const crest = new THREE.Mesh(new THREE.CircleGeometry(1.4, 12, 0, Math.PI), makeGlowMat('#ffd652', 0.85));
      crest.rotation.x = -Math.PI / 2; crest.position.set(lx, 0.18, -14 + k * 7);
      crest.userData = { baseZ: -14 + k * 7 }; root.add(crest); lavaWaves.push(crest);
    }
  });
  const up = makeBackAndForthBattle(root, {
    bossKey: 'magmaking', deathType: 'collapse_crumble', deathColor: '#ff781c',
    bossAttackColor: '#ff6a14', heroFinisherHero: 'wizard', finisherColor: '#80f4ff',
    barrageType: 'boulders', wizardSchool: 'ice', archerArrowType: 'ice', knightStyle: 'shield_bash_riposte', targetY: 4.8
  });
  return (t) => { lavaWaves.forEach((c) => { c.position.z = ((c.userData.baseZ + t * 5.5 + 16) % 34) - 17; }); up(t); };
}

function buildBoss09(root) {
  makeArenaBase(root, '#1b1822', '#201c28', '#3c3844', '#524c5c', '#ffd699', 1.2);
  [-8.5, 8.5].forEach((x) => {
    const pil = paperMesh(new THREE.CylinderGeometry(0.9, 1.05, 8.5, 7), '#4d4a56'); pil.position.set(x, 4.25, -2.5); root.add(pil);
    const ban = paperMesh(new THREE.BoxGeometry(1.5, 4.4, 0.12), '#9c2620'); ban.position.set(x, 5.2, -1.4); root.add(ban);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 6), makeGlowMat('#ff8c2b')); fire.position.set(x * 0.72, 2.2, 2.6); root.add(fire);
    const br = paperMesh(new THREE.CylinderGeometry(0.8, 0.5, 1.8, 7), '#2e2b35'); br.position.set(x * 0.72, 0.9, 2.6); root.add(br);
  });
  return makeBackAndForthBattle(root, {
    bossKey: 'gatelord', scale: 0.88, deathType: 'collapse_crumble', deathColor: '#e0b245',
    bossAttackColor: '#ff6242', heroFinisherHero: 'knight', finisherColor: '#ffe078',
    barrageType: 'chains', wizardSchool: 'shadow', archerArrowType: 'light', knightStyle: 'flank_right', targetY: 5.0
  });
}

function buildBoss10(root) {
  makeArenaBase(root, '#151024', '#1d1430', '#484359', '#6e6880', '#d8b4ff', 1.15);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2; if (Math.sin(a) > 0.12) continue;
    const col = paperMesh(new THREE.BoxGeometry(1.6, 5.5 + (i % 3) * 2.5, 1.6), '#5a556b');
    col.position.set(Math.cos(a) * 15, 3.0, Math.sin(a) * 14); col.rotation.z = (i % 2 ? 0.12 : -0.12); root.add(col);
  }
  return makeBackAndForthBattle(root, {
    bossKey: 'eyeofnight', scale: 0.88, deathType: 'dissolve_light', deathColor: '#ff4d6a',
    bossAttackColor: '#ff2b3a', heroFinisherHero: 'wizard', finisherColor: '#ffe885',
    barrageType: 'eyebeam', wizardSchool: 'light', archerArrowType: 'light', knightStyle: 'rear_ambush', targetY: 5.8
  });
}


// ---- boss của game -> giao diện đạo diễn ----------------------------------------------------------------------
// Tên mảnh theo thứ tự thẻ trong bosses.js (spec.parts()); dùng để nghiêng tay/càng/đuôi lúc tấn công. Nếu số thẻ lệch thì bỏ qua.
const PART_NAMES = {
  rootking: ['crown', 'trunk', 'armL', 'armR'],
  brineemperor: ['ship', 'tail', 'body', 'legs', 'clawL', 'clawR'],
  shadowmother: ['lotus', 'shadows', 'shawl', 'body', 'armL', 'armR'],
  mirrorqueen: ['mirrors', 'plinth', 'gown', 'crown', 'armL', 'armR'],
  spiderqueen: ['legs', 'abdomen', 'torso', 'armL', 'armR'],
  frosttitan: ['spires', 'shards', 'chest', 'body', 'legs', 'head', 'armL', 'armR'],
  idolcolossus: ['plinth', 'robe', 'head', 'armR', 'armL'],
  magmaking: ['legs', 'body', 'head', 'armL', 'armR'],
  gatelord: ['gate', 'body', 'helm', 'armL', 'armR'],
  eyeofnight: ['ruin', 'tendrils', 'eye', 'lid'],
};

function makeGameBoss(world, bossKey, scaleScalar, deathType, deathColor) {
  const h = buildBoss(world, bossKey, 0);
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.setScalar(scaleScalar);
  inner.add(h.group); root.add(inner);
  // dựng đứng ngay: mở hinge và chạy lò xo tới khi yên
  h.set(1, 0);
  for (let i = 0; i < 90; i++) h.update(1 / 30);
  const body = h.pivot.children[0];                       // nhóm chứa các thẻ (mỗi phần tử là thẻ hoặc trục xoay)
  const holders = body ? body.children.slice() : [];
  const names = PART_NAMES[bossKey] || [];
  const P = {};
  if (names.length === holders.length) names.forEach((n, i) => { P[n] = holders[i]; });
  // vật liệu của các thẻ (để mờ dần, nháy sáng): nhớ màu gốc
  const fadeMats = [], seen = new Set();
  h.group.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of [].concat(o.material)) if (!seen.has(m)) { seen.add(m); m.transparent = true; fadeMats.push({ m, col: m.color ? m.color.clone() : null }); }
  });
  const partEntries = holders.map((holder, idx) => ({
    holder, origPos: holder.position.clone(), origRot: holder.rotation.clone(),
    dirX: (idx % 2 === 0 ? -1 : 1) * (1.2 + (idx % 3) * 0.9), dirY: 0.8 + (idx % 4) * 0.6, dirZ: (idx % 3 - 1) * 1.1,
  }));
  const setMats = (fn) => fadeMats.forEach((e) => fn(e.m, e.col));

  // vết nứt sáng trước khi vỡ, mảnh vỡ theo kiểu kết liễu, vòng đỡ đòn, lửa cháy
  const crackGroup = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6 + (i % 3) * 1.5, 0.14), makeGlowMat(deathColor, 0.95));
    cr.position.set((i % 4 - 1.5) * 1.6, 4.4 + (i % 2) * 1.5, 1.4); cr.rotation.z = -0.9 + i * 0.34; crackGroup.add(cr);
  }
  crackGroup.visible = false; root.add(crackGroup);
  const defeatPool = new THREE.Group(), particles = [];
  const pCount = Math.round((deathType === 'dissolve_light' || deathType === 'burn_ash' ? 120 : 80) * Q.density);
  for (let i = 0; i < pCount; i++) {
    let geo, col;
    if (deathType === 'shatter_pieces') { geo = new THREE.OctahedronGeometry(0.28 + (i % 4) * 0.14, 0); col = i % 3 === 0 ? deathColor : (i % 3 === 1 ? '#d8e4ee' : '#6c7a88'); }
    else if (deathType === 'dissolve_light') { geo = new THREE.OctahedronGeometry(0.14 + (i % 3) * 0.06, 0); col = i % 2 === 0 ? deathColor : '#ffffff'; }
    else if (deathType === 'burn_ash') { geo = new THREE.TetrahedronGeometry(0.16 + (i % 4) * 0.06); col = i % 3 === 0 ? '#ff6a14' : (i % 3 === 1 ? '#ffbe33' : '#1c1816'); }
    else if (deathType === 'collapse_crumble') { geo = new THREE.DodecahedronGeometry(0.32 + (i % 4) * 0.15, 0); col = i % 3 === 0 ? '#3a3430' : (i % 3 === 1 ? '#5c554e' : deathColor); }
    else { geo = new THREE.DodecahedronGeometry(0.26 + (i % 3) * 0.12, 0); col = i % 2 === 0 ? '#d8f4ff' : '#68b8c8'; }
    const m = new THREE.Mesh(geo, makeGlowMat(col, 0.92));
    const a = (i / pCount) * Math.PI * 2 + (i % 7) * 0.35, rad = 0.6 + (i % 6) * 0.72;
    m.userData = { sx: Math.cos(a) * rad, sy: 1.0 + (i % 12) * 0.62, sz: Math.sin(a) * rad * 0.6, vx: Math.cos(a) * (2.6 + (i % 5) * 1.4), vy: 1.6 + (i % 7) * 1.15, vz: Math.sin(a) * (2.2 + (i % 4) * 1.3), rotS: 3 + (i % 5) * 2 };
    m.visible = false; defeatPool.add(m); particles.push(m);
  }
  root.add(defeatPool);
  const bossGuard = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.5, 24), makeGlowMat('#ff5c4a', 0.85));
  bossGuard.position.set(0, 4.6, 2.2); bossGuard.visible = false; root.add(bossGuard);
  const burnFlames = [];
  if (deathType === 'burn_ash') for (let i = 0; i < 9; i++) {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.8 + (i % 3) * 0.35, 3.2 + (i % 2) * 1.4, 6), makeGlowMat(i % 2 ? '#ff6a14' : '#ffcf48', 0.88));
    fl.position.set((i % 3 - 1) * 2.2, 1.8 + Math.floor(i / 3) * 2.1, 1.0); fl.visible = false; root.add(fl); burnFlames.push(fl);
  }

  let lastT = 0;
  return {
    group: root, P,
    update(t, opts = {}) {
      const { attack = 0, guard = 0, stun = 0, recoil = 0, basePos } = opts;
      inner.visible = true; inner.rotation.set(0, 0, 0); inner.position.set(0, 0, 0);
      partEntries.forEach((pe) => { pe.holder.position.copy(pe.origPos); pe.holder.rotation.copy(pe.origRot); });
      setMats((m, col) => { m.opacity = 1; if (col) m.color.copy(col); if (m.emissive) { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; } });
      crackGroup.visible = false; burnFlames.forEach((f) => { f.visible = false; });
      bossGuard.visible = guard > 0.05;
      if (bossGuard.visible) { bossGuard.scale.setScalar(0.85 + guard * 0.45 + 0.1 * Math.sin(t * 24)); bossGuard.rotation.z = t * 4; bossGuard.material.opacity = guard * 0.85; }

      // hoạt hình sống của boss game (thở, lay động) chạy tới 13 giây; tấn công làm nhanh hơn và nghiêng tay/càng/đuôi
      const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
      if (t < 13.0) {
        h.update(dt * (1.2 + attack * 2.0));
        if (attack > 0.01) {
          if (P.armL) P.armL.rotation.z -= attack * 0.38;
          if (P.armR) P.armR.rotation.z += attack * 0.38;
          if (P.clawL) P.clawL.rotation.z -= attack * 0.4;
          if (P.clawR) P.clawR.rotation.z += attack * 0.4;
          if (P.tail) P.tail.rotation.z += Math.sin(t * 9) * attack * 0.32;
        }
      }
      if (t >= 12.2) {
        const crackU = smoothstep(12.2, 13.0, t), breakU = clamp01((t - 13.0) / 2.6);
        if (t < 13.15) {
          crackGroup.visible = true; crackGroup.scale.setScalar(0.6 + crackU * 0.65);
          root.position.set(basePos.x + Math.sin(t * 68) * 0.45, basePos.y, basePos.z - 0.6);
          setMats((m) => { if (m.emissive) { m.emissive.set(deathColor); m.emissiveIntensity = crackU * 0.85; } });
        } else root.position.copy(basePos);
        if (t >= 13.0) {
          const dtp = t - 13.0;
          if (deathType === 'shatter_pieces') {
            inner.visible = breakU < 0.22;
            if (inner.visible) partEntries.forEach((pe) => { pe.holder.position.addScaledVector(new THREE.Vector3(pe.dirX, pe.dirY, pe.dirZ), breakU * 5); pe.holder.rotation.z += pe.dirX * breakU * 2.5; });
            particles.forEach((p) => { p.visible = breakU < 0.96; p.position.set(p.userData.sx + p.userData.vx * dtp * 1.4, Math.max(0.15, p.userData.sy + p.userData.vy * dtp * 1.1 - 5.2 * dtp * dtp), p.userData.sz + p.userData.vz * dtp * 1.3); p.rotation.set(dtp * p.userData.rotS, dtp * p.userData.rotS * 0.8, 0); p.scale.setScalar(Math.max(0.01, 1 - breakU * 0.85)); });
          } else if (deathType === 'dissolve_light') {
            inner.visible = breakU < 0.45;
            setMats((m) => { m.opacity = Math.max(0, 1 - breakU * 2.3); if (m.emissive) { m.emissive.set('#ffffff'); m.emissiveIntensity = 1.2; } });
            particles.forEach((p) => { p.visible = breakU < 0.98; const swirl = dtp * 2.2; p.position.set(p.userData.sx * (1 + dtp * 0.65) + Math.sin(swirl + p.userData.rotS) * 0.8, p.userData.sy + dtp * (2.8 + p.userData.vy * 0.45), p.userData.sz * (1 + dtp * 0.65)); p.rotation.set(dtp * 4, dtp * 6, 0); p.scale.setScalar(Math.max(0.01, (1 - breakU * 0.7) * (0.7 + 0.4 * Math.sin(t * 16 + p.userData.rotS)))); });
          } else if (deathType === 'burn_ash') {
            inner.visible = breakU < 0.65;
            setMats((m) => { m.color.set('#1f1814'); m.opacity = Math.max(0, 1 - breakU * 1.6); });
            inner.position.y = -breakU * 1.8;
            burnFlames.forEach((fl, i) => { fl.visible = breakU < 0.78; fl.scale.setScalar((1 - breakU * 1.1) * (0.85 + 0.25 * Math.sin(t * 22 + i))); });
            particles.forEach((p) => { p.visible = breakU < 0.98; p.position.set(p.userData.sx + dtp * (2.6 + Math.sin(dtp * 3 + p.userData.rotS) * 1.2), p.userData.sy + dtp * (1.8 + p.userData.vy * 0.3), p.userData.sz + dtp * 0.9); p.rotation.set(dtp * 6, dtp * 4, dtp * 5); p.scale.setScalar(Math.max(0.01, 1 - breakU * 0.8)); });
          } else if (deathType === 'collapse_crumble') {
            inner.visible = breakU < 0.78; inner.position.y = -breakU * 5.2; inner.rotation.x = breakU * 0.65;
            partEntries.forEach((pe) => { pe.holder.position.y -= breakU * (2.5 + Math.abs(pe.dirX)); pe.holder.rotation.z += pe.dirX * breakU * 0.35; });
            setMats((m) => { m.opacity = Math.max(0, 1 - Math.max(0, breakU - 0.35) * 2.3); });
            particles.forEach((p) => { p.visible = breakU < 0.96; p.position.set(p.userData.sx + p.userData.vx * dtp * 0.85, Math.max(0.18, p.userData.sy * (1 - breakU * 0.7) + p.userData.vy * dtp * 0.45 - 3.6 * dtp * dtp), p.userData.sz + p.userData.vz * dtp * 0.85); p.scale.setScalar(Math.max(0.01, 1 - breakU * 0.85)); });
          } else {   // fall_fade: ngã ngửa, chìm vào sóng
            inner.visible = breakU < 0.85;
            const fallU = smoothstep(0.0, 0.55, breakU);
            inner.rotation.x = -fallU * 1.48; inner.position.y = -fallU * 1.6 - Math.max(0, breakU - 0.45) * 3.0;
            setMats((m) => { m.opacity = Math.max(0, 1 - Math.max(0, breakU - 0.4) * 2.2); });
            particles.forEach((p) => { p.visible = breakU > 0.25 && breakU < 0.98; const d2 = Math.max(0, t - 13.6); p.position.set(p.userData.sx * 1.5 + p.userData.vx * d2 * 0.9, Math.max(0.15, 0.5 + p.userData.vy * d2 * 0.9 - 3.8 * d2 * d2), p.userData.sz + p.userData.vz * d2 * 0.9); p.scale.setScalar(Math.max(0.01, 1 - d2 * 0.45)); });
          }
        } else particles.forEach((p) => { p.visible = false; });
      } else {
        particles.forEach((p) => { p.visible = false; });
        root.position.set(
          basePos.x + (recoil > 0.01 ? Math.sin(t * 50) * recoil * 0.55 : 0) + (stun > 0.01 ? Math.sin(t * 14) * stun * 0.22 : 0),
          basePos.y - stun * 0.4,
          basePos.z + attack * 1.45 - recoil * 1.35);
        root.rotation.x = attack * 0.1 - recoil * 0.16; root.rotation.z = stun * Math.sin(t * 7) * 0.08;
      }
    },
  };
}

/** Thông tin 10 trận: khóa boss của game (bestiary.NAMES) và tên hiển thị giữ theo game. */
export const BOSSFIGHTS = [
  { n: 1, boss: 'rootking', build: buildBoss01 },
  { n: 2, boss: 'brineemperor', build: buildBoss02 },
  { n: 3, boss: 'shadowmother', build: buildBoss03 },
  { n: 4, boss: 'mirrorqueen', build: buildBoss04 },
  { n: 5, boss: 'spiderqueen', build: buildBoss05 },
  { n: 6, boss: 'frosttitan', build: buildBoss06 },
  { n: 7, boss: 'idolcolossus', build: buildBoss07 },
  { n: 8, boss: 'magmaking', build: buildBoss08 },
  { n: 9, boss: 'gatelord', build: buildBoss09 },
  { n: 10, boss: 'eyeofnight', build: buildBoss10 },
];

/** Dựng trận số n (1..10) vào scene của kit và gán ST.update. world: World của game (để dựng boss giấy). */
export function buildBossFilm(world, n) {
  const def = BOSSFIGHTS[n - 1];
  W = world;
  resetScene();
  camera.fov = 44; camera.userData.baseFov = 44; camera.near = 0.1; camera.far = 260; camera.updateProjectionMatrix();
  const root = new THREE.Group(); scene.add(root);
  EXTRA.push({ dispose() { matCache.clear(); paperTexCache.clear(); W = null; } });
  ST.update = def.build(root);
}
