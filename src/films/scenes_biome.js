// Phim giấy 3D, nhóm địa hình (7-12): mỗi hàm buildNN(rng) dựng cảnh vào scene của kit và gán ST.update = (t) => {...} (t = giây nguồn 0..10).
import * as THREE from 'three';
import { srgb, DURATION, ST, addForegroundFrame, addLayeredBackdrop, beat, camera, lerp, makeArticulatedHero, makeCanvasTex, makeHobbitCottage, makeLanternPost, makeOreCluster, makeSculptedRock, makeSlottedTree, paperMat, pointLight, setCam, setupEnvironment, smooth, smoother, scene } from './kit.js';

// --- 07 ---
export function build07(rng) {
    setupEnvironment({
      sky: 0x99d4ee, fog: 0xbce3f4, fogDensity: 0.008,
      hemiSky: 0xfff8e2, hemiGround: 0x4e7e3b, keyCol: 0xffe9bd, keyInt: 1.55,
      groundStyle: 'hills', fov: 30
    });
    addLayeredBackdrop(scene, [
      { width: 82, baseH: 1.5, height: 6.0, z: -22, color: 0x67a34f, freq: 3.5 },
      { width: 105, baseH: 3.0, height: 9.5, z: -34, color: 0x528d52, freq: 2.5 },
    ]);

    // Clean, completely unobstructed branching village roads!
    const roadMat = paperMat(0xcbb38a, { flat: true });
    const addRoad = (x, z, w, l, ry = 0) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, l), roadMat);
      r.position.set(x, 0.025, z); r.rotation.y = ry; r.receiveShadow = true; scene.add(r);
    };
    addRoad(0, -4.5, 2.3, 28, 0);
    addRoad(-7.0, -2.5, 1.7, 14, Math.PI / 2);
    addRoad( 7.0, -7.2, 1.7, 14, Math.PI / 2);
    addRoad( 0.0, -13.2, 1.7, 22, Math.PI / 2);

    // 3 Spinning Papercraft Windmills beside the roads
    const allSails = [];
    const makeWindmill = (x, z, sc = 1.0, ry = 0) => {
      const mill = new THREE.Group(); mill.position.set(x, 0, z); mill.rotation.y = ry; mill.scale.setScalar(sc);
      const tMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.5, 5.2, 8), paperMat(0xf0e3cb, { flat: true })); tMesh.position.y = 2.6; tMesh.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.15, 8), paperMat(0xb24a34, { flat: true })); roof.position.y = 5.7; roof.castShadow = true;
      const sails = new THREE.Group(); sails.position.set(0, 4.65, 1.18);
      for (let i = 0; i < 4; i++) {
        const a = new THREE.Group(); a.rotation.z = i * Math.PI / 2;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.9, 0.07), paperMat(0x5b3b24)); b.position.y = 1.45;
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.1, 0.04), paperMat(0xf8efe0)); c.position.set(0.36, 1.65, 0.03);
        a.add(b, c); sails.add(a);
      }
      mill.add(tMesh, roof, sails); scene.add(mill); allSails.push(sails);
    };
    makeWindmill( 4.2, -3.6, 1.0, -0.25);
    makeWindmill(-9.8, -8.8, 0.88, 0.35);
    makeWindmill(10.5, -10.5, 0.88, -0.35);

    const vHouses = [
      [-4.2,  1.2, 0.45, '#c45a38', 0x3d7d3e, 0.92], [ 4.4,  1.4, -0.5, '#c98836', 0x2f6b7a, 0.92],
      [-4.6, -5.6, 0.25, '#4e7d44', 0x7c3e2e, 0.88], [ 9.2, -3.4, -0.3, '#9b4b3a', 0x3d7d3e, 0.88],
      [-9.2,  0.4, 0.55, '#b85c3a', 0x2f6b7a, 0.86], [ 9.4,  0.6, -0.5,'#5c7c48', 0x8c4a2e, 0.86],
      [-4.4, -9.8, 0.18, '#c97a32', 0x3d7d3e, 0.86], [ 4.6, -10.2, -0.2,'#b84d35', 0x446e52, 0.86],
      [-9.0, -5.5, 0.22, '#8a4c3a', 0x3d7d3e, 0.84], [ 9.8, -4.4, -0.2,'#c45a38', 0x2f6b7a, 0.84],
      [-4.2, -16.4, 0.1, '#5c7c48', 0x7c3e2e, 0.84], [ 4.2, -16.4, -0.1,'#c98836', 0x3d7d3e, 0.84],
      [-9.5, -16.2, 0.2, '#b84d35', 0x2f6b7a, 0.84], [ 9.5, -16.2, -0.2,'#c97a32', 0x3d7d3e, 0.84],
    ];
    vHouses.forEach(([x, z, ry, rc, dc, sc]) => {
      const c = makeHobbitCottage(rc, dc, sc); c.position.set(x, 0, z); c.rotation.y = ry; scene.add(c);
    });

    // === LIVELY HILL VILLAGE ACTIVITIES (18 ANIMATED HOBBITS!) ===
    const hobbits = [];

    // 1. MARKET STALL (Mua bán / Trao đổi) at (-2.4, -0.4) beside main road!
    const stall = new THREE.Group(); stall.position.set(-2.35, 0, -0.6);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 1.9), paperMat(0x7c5334)); counter.position.y = 0.32;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 2.2), paperMat(0xc84232)); awning.position.set(0.1, 1.65, 0); awning.rotation.z = -0.18;
    [-0.85, 0.85].forEach(pz => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.7, 0.10), paperMat(0x5a3b24)); p.position.set(0.45, 0.85, pz); stall.add(p);
    });
    // Fruit/bread baskets on counter
    [[-0.35, 0xe84830], [0.15, 0xf2c248], [0.55, 0x62a840]].forEach(([bz, col]) => {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.42), paperMat(col)); cr.position.set(0.15, 0.76, bz); stall.add(cr);
    });
    stall.add(counter, awning); scene.add(stall);
    const merchant = makeArticulatedHero({ cloak: 0xb85232, tunic: 0xf4e4c4, scale: 0.62 });
    merchant.position.set(-2.9, 0, -0.6); merchant.rotation.y = Math.PI / 2;
    merchant.userData.act = 'trade'; merchant.userData.ph = 0; scene.add(merchant); hobbits.push(merchant);
    [-0.2, -1.0].forEach((sz, idx) => {
      const buyer = makeArticulatedHero({ cloak: idx === 0 ? 0x3b6e8c : 0x5c7c40, scale: 0.58 });
      buyer.position.set(-1.45, 0, sz); buyer.rotation.y = -Math.PI / 2;
      buyer.userData.act = 'trade'; buyer.userData.ph = idx * 1.9 + 0.7; scene.add(buyer); hobbits.push(buyer);
    });

    // 2. BLACKSMITH FORGE (Rèn sắt) at (2.4, -0.8)!
    const forge = new THREE.Group(); forge.position.set(2.55, 0, -0.9);
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.1), paperMat(0x4c4850, { flat: true })); hearth.position.set(0.4, 0.42, -0.4);
    const coal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), paperMat(0xffa430, { emissive: 0xff4c0c, emissiveIntensity: 2.5 })); coal.position.set(0.4, 0.92, -0.4);
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.46, 0.36), paperMat(0x2e323c)); anvil.position.set(-0.35, 0.23, 0.25);
    const forgeSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), paperMat(0xffe878, { emissive: 0xffa818, emissiveIntensity: 3.0 })); forgeSpark.position.set(-0.35, 0.56, 0.25);
    forge.add(hearth, coal, anvil, forgeSpark); scene.add(forge);
    const smith = makeArticulatedHero({ cloak: 0x3d3430, tunic: 0x6b4a34, scale: 0.64 });
    smith.position.set(1.85, 0, -0.65); smith.rotation.y = Math.PI / 2;
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.44, 0.18), paperMat(0x525864)); hammer.position.set(0, -0.28, 0.24);
    smith.userData.armR.add(hammer); smith.userData.act = 'smith'; smith.userData.spark = forgeSpark;
    scene.add(smith); hobbits.push(smith);

    // 3. LAUNDRY STATION (Giặt & Phơi đồ) at (-2.6, -4.0)!
    const laundry = new THREE.Group(); laundry.position.set(-2.6, 0, -4.2);
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.38, 0.42, 8), paperMat(0x7c5334)); tub.position.set(0.4, 0.21, 0.5);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.04, 8), paperMat(0x78d2f0)); water.position.set(0.4, 0.40, 0.5);
    const lPost1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.5, 0.09), paperMat(0x5c3c24)); lPost1.position.set(-0.8, 0.75, -0.3);
    const lPost2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.5, 0.09), paperMat(0x5c3c24)); lPost2.position.set( 0.9, 0.75, -0.3);
    const line = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.03, 0.03), paperMat(0xe8dec8)); line.position.set(0.05, 1.38, -0.3);
    const clothes = [];
    [[-0.45, 0xe85a48], [0.05, 0xf4ecd8], [0.52, 0x528cc4]].forEach(([cx, col]) => {
      const cl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.04), paperMat(col)); cl.position.set(cx, 1.12, -0.3); laundry.add(cl); clothes.push(cl);
    });
    laundry.add(tub, water, lPost1, lPost2, line); scene.add(laundry);
    const washer = makeArticulatedHero({ cloak: 0x4c7a52, tunic: 0xf4ead4, scale: 0.58 });
    washer.position.set(-1.75, 0, -3.7); washer.rotation.y = -Math.PI / 2;
    washer.userData.act = 'wash'; scene.add(washer); hobbits.push(washer);

    // 4. PLAYING HOBBIT CHILDREN (Trẻ con nô đùa đuổi bắt vòng tròn!) at (2.8, -6.0) & (-2.5, 2.2)!
    const kidCenters = [[2.8, -5.8], [-2.8, 2.8]];
    kidCenters.forEach(([kx, kz], cIdx) => {
      for (let k = 0; k < 3; k++) {
        const kid = makeArticulatedHero({ cloak: [0xe07a38, 0x4ca662, 0x5c82d4][(cIdx + k) % 3], scale: 0.42 });
        kid.userData.act = 'kid'; kid.userData.cx = kx; kid.userData.cz = kz;
        kid.userData.rad = 1.05; kid.userData.ph = k * (Math.PI * 2 / 3) + cIdx;
        scene.add(kid); hobbits.push(kid);
      }
    });

    // 5. CHATTING NEIGHBORS (Nói chuyện rôm rả) & STROLLING VILLAGERS along the open central road!
    [[2.4, 2.2, 0xc87a2e, 0x4a6b8c], [-2.5, -7.8, 0x8c4452, 0x4e7c44]].forEach(([nx, nz, c1, c2], pIdx) => {
      [-1, 1].forEach(s => {
        const nb = makeArticulatedHero({ cloak: s < 0 ? c1 : c2, scale: 0.58 });
        nb.position.set(nx + s * 0.42, 0, nz); nb.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
        nb.userData.act = 'chat'; nb.userData.ph = pIdx * 2 + s; scene.add(nb); hobbits.push(nb);
      });
    });
    for (let w = 0; w < 3; w++) {
      const wk = makeArticulatedHero({ cloak: [0x3d6b44, 0xb86432, 0x6b5238][w], hat: w === 0 ? 0x5c422c : null, scale: 0.60 });
      wk.userData.act = 'stroll'; wk.userData.xLane = (w - 1) * 0.55; wk.userData.z0 = 5.5 - w * 5.2; wk.userData.dir = w % 2 === 0 ? -1 : 1;
      scene.add(wk); hobbits.push(wk);
    }

    const sheep = [];
    for (let i = 0; i < 6; i++) {
      const sh = new THREE.Group();
      const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), paperMat(0xf7f2e6, { flat: true })); body.position.y = 0.30;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.17), paperMat(0x3a322c)); head.position.set(0, 0.36, 0.26);
      sh.add(body, head); sh.position.set(i < 3 ? -5.8 - i * 0.9 : 5.8 + (i - 3) * 0.9, 0, 4.2 + (i % 2) * 0.8); sh.rotation.y = rng() * Math.PI * 2;
      scene.add(sh); sheep.push(sh);
    }
    for (let i = 0; i < 34; i++) {
      const x = (rng() - 0.5) * 30, z = 6 - rng() * 24;
      if (Math.abs(x) < 3.8 && z > -9 && z < 4) continue;
      if (Math.abs(x) < 2.2 || Math.abs(z + 2.5) < 1.8 || Math.abs(z + 7.2) < 1.8 || Math.abs(z + 13.2) < 1.8) continue;
      if (Math.hypot(x - 4.2, z + 3.6) < 3.4 || vHouses.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 2.6)) continue;
      const tr = makeSlottedTree('oak', '#4a8037', '#71ac47', '#b8db68', 0.72 + rng() * 0.55);
      tr.position.set(x, 0, z); tr.rotation.y = rng() * Math.PI; scene.add(tr);
    }
    const clouds = [];
    for (let i = 0; i < 8; i++) {
      const cl = new THREE.Mesh(new THREE.BoxGeometry(2.8 + rng() * 1.8, 0.9, 0.25), paperMat(0xfcf7ec, { flat: true }));
      cl.position.set(-14 + i * 4.4, 9.2 + (i % 3) * 1.2, -14 - rng() * 10); scene.add(cl); clouds.push(cl);
    }

    ST.update = (t) => {
      allSails.forEach((s, i) => { s.rotation.z = -t * (1.35 + i * 0.18); });
      clothes.forEach((cl, i) => { cl.rotation.x = Math.sin(t * 4.5 + i * 1.3) * 0.28; });
      hobbits.forEach((h, i) => {
        const d = h.userData;
        if (d.act === 'smith') {
          const strike = Math.sin(t * 7.5);
          d.armR.rotation.x = -1.3 + strike * 1.05;
          d.torso.rotation.x = 0.15 + strike * 0.12;
          const pop = Math.max(0, strike - 0.75) * 4.0;
          d.spark.scale.setScalar(0.01 + pop * 1.5);
        } else if (d.act === 'wash') {
          d.torso.rotation.x = 0.45 + Math.sin(t * 8.5) * 0.15;
          d.armL.rotation.x = -0.7 + Math.sin(t * 10) * 0.35;
          d.armR.rotation.x = -0.7 - Math.sin(t * 10) * 0.35;
        } else if (d.act === 'trade' || d.act === 'chat') {
          d.armR.rotation.x = -0.55 + Math.sin(t * 5.2 + d.ph) * 0.42;
          d.head.rotation.x = Math.sin(t * 4.0 + d.ph) * 0.15;
        } else if (d.act === 'kid') {
          const a = t * 2.2 + d.ph;
          h.position.set(d.cx + Math.cos(a) * d.rad, Math.abs(Math.sin(t * 12 + i)) * 0.22, d.cz + Math.sin(a) * d.rad);
          h.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
          d.legL.rotation.x = Math.sin(t * 13 + i) * 0.7; d.legR.rotation.x = -Math.sin(t * 13 + i) * 0.7;
          d.armL.rotation.z = 0.45; d.armR.rotation.z = -0.45;
        } else if (d.act === 'stroll') {
          const z = ((d.z0 + t * d.dir * 1.45 + 16) % 24) - 16;
          h.position.set(d.xLane, Math.abs(Math.sin(t * 7 + i)) * 0.06, z);
          h.rotation.y = d.dir > 0 ? 0 : Math.PI;
          d.legL.rotation.x = Math.sin(t * 7 + i) * 0.5; d.legR.rotation.x = -Math.sin(t * 7 + i) * 0.5;
        }
      });
      sheep.forEach((sh, i) => { sh.position.y = Math.abs(Math.sin(t * 2.5 + i)) * 0.05; });
      clouds.forEach((cl, i) => { cl.position.x = -16 + ((t * 0.55 + i * 4.5) % 32); });
      const p = smoother(t / DURATION);
      setCam(
        [lerp(-4.5, 0.5, p), lerp(14.5, 2.5, p), lerp(19.5, 4.2, p)],
        [lerp(0.0, 0.0, p), lerp(1.2, 1.3, p), lerp(-5.8, -4.5, p)]
      );
    };
}

// --- 08 ---
export function build08(rng) {
    const envLights = setupEnvironment({
      sky: 0x16241c, fog: 0x0e1812, fogDensity: 0.024,
      hemiSky: 0x8fb882, hemiGround: 0x121e14, keyCol: 0xffe4a0, keyInt: 1.38,
      groundStyle: 'forest', fov: 29
    });
    addLayeredBackdrop(scene, [
      { width: 92, baseH: 2.0, height: 14, z: -56, color: 0x0a140e, freq: 4.5 },
      { width: 112, baseH: 4.0, height: 18, z: -72, color: 0x030604, freq: 3.5 },
    ]);

    // Very long winding dirt road stretching 115 units deep into total blackness!
    const trail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 115), paperMat(0x6d563f));
    trail.position.set(0, 0.025, -46); trail.receiveShadow = true; scene.add(trail);
    // Pitch-black abyss wall & layered shadow curtains swallowing the distant path
    const blackAbyss = new THREE.Mesh(new THREE.PlaneGeometry(46, 24), new THREE.MeshBasicMaterial({ color: 0x010202 }));
    blackAbyss.position.set(0, 8, -74); scene.add(blackAbyss);
    for (let i = 0; i < 6; i++) {
      const darkVeil = new THREE.Mesh(
        new THREE.PlaneGeometry(32, 16),
        new THREE.MeshBasicMaterial({ color: 0x020403, transparent: true, opacity: 0.32 + i * 0.12, side: THREE.DoubleSide })
      );
      darkVeil.position.set(0, 6.0, -24 - i * 8.0); scene.add(darkVeil);
    }

    for (let i = 0; i < 28; i++) {
      const s = i % 2 === 0 ? -1 : 1;
      const rk = makeSculptedRock(0.65 + rng() * 0.5, 0.45 + rng() * 0.35, 0.6, 0x313d30, rng);
      rk.position.set(s * (1.8 + rng() * 2.4), 0.25, 6 - i * 2.6); scene.add(rk);
    }
    // 96 Dense Ancient Trees lining the long road, growing darker & taller deeper inside!
    const trees = [];
    for (let i = 0; i < 96; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const distFromTrail = 2.4 + rng() * 14.5;
      const z = 8 - rng() * 88;
      const veryDark = z < -28, midDark = z < -10;
      const tr = makeSlottedTree(
        i % 3 === 0 ? 'pine' : 'oak',
        veryDark ? '#0b170e' : midDark ? '#162c1c' : '#244a2a',
        veryDark ? '#102114' : midDark ? '#1f3b25' : '#3a6c36',
        veryDark ? '#162c1a' : midDark ? '#2e5232' : '#7ba64a',
        1.25 + rng() * 1.15
      );
      tr.position.set(side * distFromTrail, 0, z); tr.rotation.y = rng() * Math.PI; scene.add(tr); trees.push(tr);
    }
    const flies = [];
    for (let i = 0; i < 36; i++) {
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), paperMat(0xe8ff8a, { emissive: 0xd4ff47, emissiveIntensity: 2.0 }));
      f.userData = { x0: (rng() - 0.5) * 6, y0: 0.8 + rng() * 3.8, z0: 4 - rng() * 44, ph: rng() * 6 }; scene.add(f); flies.push(f);
    }

    const cSkyStart = srgb(0x16241c), cSkyEnd = srgb(0x020403);   // nền và sương theo sRGB (kit.srgb), không phải màu tuyến tính thô
    const cFogStart = srgb(0x0e1812), cFogEnd = srgb(0x020403);
    ST.update = (t) => {
      const p = smoother(t / DURATION);
      // Progressively darken sky, fog & forest light as the camera travels deeper into the dark woods!
      const darkU = smooth(beat(t, 2.8, 9.6));
      scene.background.copy(cSkyStart).lerp(cSkyEnd, darkU);
      scene.fog.color.copy(cFogStart).lerp(cFogEnd, darkU);
      scene.fog.density = lerp(0.022, 0.048, darkU);
      envLights.key.intensity = lerp(1.38, 0.24, darkU);
      envLights.hemi.intensity = lerp(0.78, 0.16, darkU);

      trees.forEach((tr, i) => { tr.rotation.z = Math.sin(t * 1.1 + i) * 0.022; });
      flies.forEach((f, i) => {
        const d = f.userData;
        f.position.set(d.x0 + Math.sin(t * 1.4 + d.ph) * 0.6, d.y0 + Math.cos(t * 1.8 + d.ph) * 0.4, d.z0);
        f.scale.setScalar(0.6 + 0.5 * Math.sin(t * 5 + i));
      });
      setCam(
        [Math.sin(p * Math.PI) * 0.8, lerp(15.2, 1.85, p), lerp(15.5, -28.0, p)],
        [0, lerp(1.5, 1.75, p), lerp(-10.0, -64.0, p)]
      );
    };
}

// --- 09 ---
export function build09(rng) {
    setupEnvironment({
      sky: 0x060910, fog: 0x070b14, fogDensity: 0.021,
      hemiSky: 0x527ca6, hemiGround: 0x121620, keyCol: 0x8ad8ff, keyInt: 1.05,
      rimCol: 0xffa447, rimInt: 0.9, groundStyle: 'moria', fov: 28
    });

    // Endless vaulted cavern ceiling stretching 105 units deep into pitch-black abyss!
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(36, 1.6, 110), paperMat(0x131824, { flat: true }));
    ceiling.position.set(0, 11.4, -42); scene.add(ceiling);
    for (let i = 0; i < 50; i++) {
      const st = new THREE.Mesh(new THREE.ConeGeometry(0.5 + rng() * 0.55, 2.2 + rng() * 2.8, 5), paperMat(0x1f2738, { flat: true }));
      st.rotation.x = Math.PI; st.position.set((rng() - 0.5) * 16, 10.2, 6 - rng() * 92); scene.add(st);
    }

    // Sculpted rocky cavern walls — LEAVING CLEAN OPENINGS FOR DARK SIDE TUNNELS at Left z=-17 and Right z=-31!
    for (let i = 0; i < 76; i++) {
      const s = i % 2 === 0 ? -1 : 1;
      const z = 8 - Math.floor(i / 2) * 2.5;
      if ((s < 0 && Math.abs(z + 17) < 4.2) || (s > 0 && Math.abs(z + 31) < 4.2)) continue; // Open tunnel mouths!
      const wallRock = makeSculptedRock(2.6 + rng() * 1.4, 4.8 + rng() * 3.2, 2.5 + rng() * 1.1, 0x242c3c, rng);
      wallRock.position.set(s * (7.8 + rng() * 2.0), 3.6 + (rng() - 0.5) * 2.2, z); scene.add(wallRock);
    }

    // Build 2 Carved Dark Side-Tunnel Portals (Left at z=-17, Right at z=-31) so branch tracks enter real tunnels!
    const addSideTunnel = (side, tz) => {
      const tg = new THREE.Group(); tg.position.set(side * 6.8, 0, tz); tg.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      const darkBack = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.2), new THREE.MeshBasicMaterial({ color: 0x020306 }));
      darkBack.position.set(0, 3.1, -6.5);
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.55, 0.55), paperMat(0x523724)); topBeam.position.set(0, 5.8, 0);
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.0, 0.45), paperMat(0x523724)); pL.position.set(-2.6, 3.0, 0);
      const pR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.0, 0.45), paperMat(0x523724)); pR.position.set( 2.6, 3.0, 0);
      tg.add(darkBack, topBeam, pL, pR); scene.add(tg);
    };
    addSideTunnel(-1, -17);
    addSideTunnel( 1, -31);

    // Tall Timber Mine Arches receding 90 units into darkness
    for (let i = 0; i < 16; i++) {
      const tz = 4 - i * 5.6;
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 9.2, 0.38), paperMat(0x5b3d28)); postL.position.set(-4.8, 4.6, tz);
      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 9.2, 0.38), paperMat(0x5b3d28)); postR.position.set( 4.8, 4.6, tz);
      const beam  = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.42, 0.42), paperMat(0x5b3d28)); beam.position.set(0, 9.0, tz);
      const bulb  = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), paperMat(0xffdf88, { emissive: 0xffa430, emissiveIntensity: 2.2 }));
      bulb.position.set(i % 2 === 0 ? -4.1 : 4.1, 6.8, tz + 0.25);
      scene.add(postL, postR, beam, bulb);
    }

    const addTrack = (x, y, z, len, rotY = 0) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
      const rL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, len), paperMat(0x8890a2)); rL.position.set(-0.55, 0.08, 0);
      const rR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, len), paperMat(0x8890a2)); rR.position.set( 0.55, 0.08, 0);
      g.add(rL, rR);
      const ties = Math.floor(len / 1.15);
      for (let i = 0; i < ties; i++) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.22), paperMat(0x4e3524));
        tie.position.set(0, 0.03, -len / 2 + i * 1.15); g.add(tie);
      }
      scene.add(g);
    };
    addTrack(0, 0, -40, 108, 0);             // Endless central main rail vanishing into the pitch-black depths!
    addTrack(-5.8, 0, -17, 11.6, Math.PI / 2); // Clean Left side-tunnel branch track!
    addTrack( 5.8, 0, -31, 11.6, Math.PI / 2); // Clean Right side-tunnel branch track!
    // 2 Elevated Wooden Trestle Bridge Tracks crisscrossing cleanly overhead!
    [-13, -27].forEach((bz, idx) => {
      const by = idx === 0 ? 5.2 : 6.8;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.28, 1.9), paperMat(0x523724)); deck.position.set(0, by, bz); scene.add(deck);
      addTrack(0, by + 0.14, bz, 15.5, Math.PI / 2);
    });

    // 72 DENSE GLOWING MINERAL & ORE VEINS (strictly clear of ALL rail lanes & side tunnel openings!)
    const orePalette = [[0x64ecff, 0x2ac8e8], [0xffcb42, 0xd98a14], [0xc078ff, 0x8a38d9], [0x4cff9a, 0x18b862], [0xff5c7c, 0xc81e42]];
    for (let i = 0; i < 72; i++) {
      const s = i % 2 === 0 ? -1 : 1;
      const oz = 6 - rng() * 78;
      if ((s < 0 && Math.abs(oz + 17) < 4.0) || (s > 0 && Math.abs(oz + 31) < 4.0)) continue;
      const [col, emi] = orePalette[i % orePalette.length];
      const oc = makeOreCluster(col, emi, 0.85 + rng() * 1.05, rng);
      const onWall = i % 3 !== 0;
      oc.position.set(s * (onWall ? 5.4 + rng() * 1.4 : 2.8 + rng() * 2.0), onWall ? 1.4 + rng() * 5.6 : 0.05, oz);
      if (onWall) oc.rotation.z = s * 1.1;
      scene.add(oc);
    }

    const makeCart = () => {
      const c = new THREE.Group();
      const tub = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 1.9), paperMat(0x5d4638, { flat: true })); tub.position.y = 0.68; tub.castShadow = true;
      const ore1 = makeOreCluster(0x78f4ff, 0x3ad4ff, 1.05, rng); ore1.position.set(-0.2, 0.95, 0);
      const ore2 = makeOreCluster(0xffd04d, 0xd98c1a, 0.9, rng); ore2.position.set(0.28, 0.92, 0.2);
      c.add(tub, ore1, ore2, pointLight(0x66e8ff, 3.0, 14));
      return c;
    };
    const cartMain = makeCart(); scene.add(cartMain);
    const cartBridge = makeCart(); cartBridge.rotation.y = Math.PI / 2; scene.add(cartBridge);

    ST.update = (t) => {
      const p = smoother(t / DURATION);
      cartMain.position.set(0, Math.abs(Math.sin(t * 14)) * 0.03, lerp(3.5, -45.0, p));
      cartBridge.position.set(lerp(-6.2, 6.2, p), 5.34, -13);
      setCam([0, lerp(3.1, 3.3, p), lerp(11.5, -35.0, p)], [0, 2.5, lerp(-8.0, -68.0, p)]);
    };
}

// --- 10 ---
export function build10(rng) {
    setupEnvironment({
      sky: 0x1b2e32, fog: 0x20383c, fogDensity: 0.024,
      hemiSky: 0x76b8b0, hemiGround: 0x162422, keyCol: 0xb2ece2, keyInt: 1.0,
      groundStyle: 'marsh', fov: 27
    });
    addLayeredBackdrop(scene, [
      { width: 64, baseH: 1.0, height: 6.5, z: -15, color: 0x1f3638, freq: 3.8 },
      { width: 82, baseH: 2.5, height: 9.5, z: -26, color: 0x16282b, freq: 2.8 },
    ]);
    addForegroundFrame(scene, 0x132426, 'foliage');

    for (let i = 0; i < 10; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.55), paperMat(0x524034));
      plank.position.set(0, 0.16, 4.4 - i * 0.72); plank.rotation.y = (rng() - 0.5) * 0.08; scene.add(plank);
    }
    const dockLantern = makeLanternPost(); dockLantern.position.set(1.15, 0, -2.2); dockLantern.rotation.y = Math.PI; scene.add(dockLantern);
    for (let i = 0; i < 20; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tr = makeSlottedTree('deadtree', '#2c3d3a', '#1d2b29', '#3f5752', 0.95 + rng() * 0.75);
      tr.position.set(side * (2.6 + rng() * 8), 0, 4 - rng() * 18); tr.rotation.y = rng() * Math.PI; scene.add(tr);
    }
    const mists = [];
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.8), paperMat(0x9ed9d2, { transparent: true, opacity: 0.22, double: true }));
      m.position.set((i % 2 ? -3 : 3), 0.9 + (i % 3) * 0.45, 3 - i * 2.4); scene.add(m); mists.push(m);
    }
    const wisps = [];
    for (let i = 0; i < 14; i++) {
      const w = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), paperMat(0x88ffe8, { emissive: 0x42ffd8, emissiveIntensity: 2.2 }));
      w.userData = { x0: (rng() - 0.5) * 9, y0: 1.0 + rng() * 2.2, z0: 2 - rng() * 14, ph: rng() * 6 };
      if (i < 3) w.add(pointLight(0x4affd6, 1.8, 8)); scene.add(w); wisps.push(w);
    }
    ST.update = (t) => {
      mists.forEach((m, i) => { m.position.x = Math.sin(t * 0.4 + i) * 3.2; });
      wisps.forEach((w, i) => {
        const d = w.userData;
        w.position.set(d.x0 + Math.sin(t * 1.1 + d.ph) * 0.9, d.y0 + Math.sin(t * 2.0 + d.ph) * 0.45, d.z0); w.rotation.y = t * 2.2;
      });
      const p = smoother(t / DURATION);
      setCam([lerp(-3.2, 2.8, p), lerp(2.8, 2.2, p), lerp(10.5, 4.5, p)], [0, 1.5, -5.5]);
    };
}

// --- 11 ---
export function build11(rng) {
    setupEnvironment({
      sky: 0x7ec2eb, fog: 0xaad8f5, fogDensity: 0.007,
      hemiSky: 0xffffff, hemiGround: 0x6ca2cf, keyCol: 0xfff0c8, keyInt: 1.5,
      groundStyle: 'none', fov: 30
    });

    const attachAngelWings = (hero, wingCol = 0xfaf6ec) => {
      const wGeo = new THREE.BoxGeometry(0.65, 0.42, 0.04); wGeo.translate(0.32, 0.08, 0);
      const wMat = paperMat(wingCol, { emissive: 0xffe4a0, emissiveIntensity: 0.25, flat: true });
      const wL = new THREE.Group(); wL.position.set(-0.14, 0.74, -0.22);
      const mL = new THREE.Mesh(wGeo, wMat); mL.scale.x = -1; wL.add(mL);
      const wR = new THREE.Group(); wR.position.set( 0.14, 0.74, -0.22);
      const mR = new THREE.Mesh(wGeo, wMat); wR.add(mR);
      hero.userData.torso.add(wL, wR);
      hero.userData.wingL = wL; hero.userData.wingR = wR;
      return hero;
    };

    const islands = [], foams = [], villagers = [];
    const islandDefs = [
      [ 0.0,  1.2, -3.5, 4.7, 1.9, true ],
      [-7.8,  2.4, -6.2, 3.2, 1.4, false],
      [ 8.0,  1.6, -5.8, 3.3, 1.4, false],
      [ 0.8,  3.8, -12.8, 3.8, 1.6, true ],
      [-9.2,  4.5, -14.2, 2.6, 1.2, false],
      [ 9.6,  4.0, -13.5, 2.7, 1.2, false],
      [-3.2,  0.2,  3.2, 2.4, 1.1, false],
    ];
    islandDefs.forEach(([x, y, z, r, h, hasWaterfall], idx) => {
      const g = new THREE.Group(); g.position.set(x, y, z);
      const rock = new THREE.Mesh(new THREE.ConeGeometry(r, h * 2.2, 7), paperMat(0x7c6f64, { flat: true })); rock.rotation.x = Math.PI; rock.position.y = -h * 1.1; rock.castShadow = true;
      const grass = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 0.98, 0.45, 8), paperMat(0x63a64b, { flat: true })); grass.receiveShadow = true; g.add(rock, grass);

      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.36, r * 0.38, 0.06, 10), paperMat(0xd4c09a)); plaza.position.y = 0.24; g.add(plaza);
      const road = new THREE.Mesh(new THREE.BoxGeometry(r * 1.45, 0.05, 0.65), paperMat(0xd4c09a)); road.position.set(0, 0.235, 0.1); g.add(road);

      const houseCount = idx === 0 ? 4 : (idx <= 3 ? 2 : 1);
      const colors = ['#b84d35', '#c98836', '#4e7d44', '#9b4b3a'];
      for (let k = 0; k < houseCount; k++) {
        const a = (k / houseCount) * Math.PI * 2 + 0.55;
        const dist = houseCount === 1 ? 0 : r * 0.56;
        const cot = makeHobbitCottage(colors[(idx + k) % colors.length], 0x3b7a3c, idx === 0 ? 0.54 : 0.46);
        cot.position.set(Math.cos(a) * dist, 0.22, Math.sin(a) * dist * 0.78 - 0.15);
        cot.rotation.y = -a * 0.35; g.add(cot);
      }
      for (let k = 0; k < 3; k++) {
        const tr = makeSlottedTree('oak', '#498237', '#73b349', '#c2e272', 0.52 + rng() * 0.24);
        tr.position.set((k - 1) * r * 0.56, 0.22, -r * 0.48 + (k % 2) * 0.5); g.add(tr);
      }
      if (idx <= 3) {
        const palette = [0xc45a38, 0x3b6e9c, 0xc98a32, 0x5c3c82, 0x3a7d5c, 0x9c3b5c];
        for (let v = 0; v < 2; v++) {
          const vil = attachAngelWings(makeArticulatedHero({ cloak: palette[(idx * 2 + v) % palette.length], hat: v === 0 ? 0x6b4c32 : null, scale: 0.44 + v * 0.04 }));
          vil.userData = { ...vil.userData, mode: 'orbit', rad: r * (0.28 + v * 0.14), spd: (v === 0 ? 0.55 : -0.45), ph: idx * 1.5 + v * 3.1 };
          g.add(vil); villagers.push(vil);
        }
        if (idx === 0 || idx === 1 || idx === 2) {
          [-1, 1].forEach(side => {
            const ch = attachAngelWings(makeArticulatedHero({ cloak: palette[(idx + (side > 0 ? 3 : 4)) % palette.length], scale: 0.45 }));
            ch.position.set(side * 0.36 + (idx === 0 ? 0.8 : 0), 0.24, idx === 0 ? 1.35 : 0.75);
            ch.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
            ch.userData = { ...ch.userData, mode: 'chat', side, ph: idx * 2.0 + side };
            g.add(ch); villagers.push(ch);
          });
        }
        if (idx === 0) {
          const wv = attachAngelWings(makeArticulatedHero({ cloak: 0xd99b2e, hat: 0x4b5363, scale: 0.46 }));
          wv.position.set(-1.6, 0.24, 1.85); wv.rotation.y = 0.25;
          wv.userData = { ...wv.userData, mode: 'wave', ph: 0.4 };
          g.add(wv); villagers.push(wv);
        }
      }
      if (hasWaterfall) {
        const wf = new THREE.Mesh(new THREE.BoxGeometry(0.95, 10.5, 0.14), paperMat(0x88e0ff, { emissive: 0x44b8eb, emissiveIntensity: 0.35, transparent: true, opacity: 0.88 }));
        wf.position.set(0.4, -5.0, r * 0.72); g.add(wf);
        for (let f = 0; f < 4; f++) {
          const fm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.2), paperMat(0xf4fbff));
          fm.position.set(0.4, -f * 2.4, r * 0.78); fm.userData = { ph: f * 0.25 }; g.add(fm); foams.push(fm);
        }
      }
      g.userData = { y0: y, ph: idx * 1.2 }; scene.add(g); islands.push(g);
    });

    // 4 WINGED SKY-VILLAGERS actively flying gracefully between the floating islands!
    for (let f = 0; f < 4; f++) {
      const fl = attachAngelWings(makeArticulatedHero({ cloak: [0x3b8ec4, 0xd87a38, 0x7c52b8, 0xe0b440][f], scale: 0.48 }), 0xfff8e6);
      fl.userData = { ...fl.userData, mode: 'fly', radX: 5.2 + f * 1.4, radZ: 4.0 + f * 0.9, yBase: 4.2 + (f % 2) * 1.4, ph: f * 1.6 };
      scene.add(fl); villagers.push(fl);
    }

    const birds = [];
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Group();
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.22), paperMat(0xfdf8ef)); wL.position.x = -0.27;
      const wR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.22), paperMat(0xfdf8ef)); wR.position.x = 0.27;
      b.add(wL, wR); b.userData = { wL, wR, rad: 6.5 + rng() * 5.0, y: 5.5 + rng() * 2.5, ph: rng() * 6 }; scene.add(b); birds.push(b);
    }
    for (let i = 0; i < 20; i++) {
      const cl = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6 + rng() * 2.2, 0), paperMat(0xf5f9fc, { flat: true }));
      cl.scale.set(1.8, 0.45, 1.2); cl.position.set((rng() - 0.5) * 40, -5.8 - rng() * 2.2, -2 - rng() * 24); scene.add(cl);
    }
    ST.update = (t) => {
      islands.forEach(g => { g.position.y = g.userData.y0 + Math.sin(t * 1.15 + g.userData.ph) * 0.28; });
      foams.forEach(fm => { fm.position.y = -((t * 0.45 + fm.userData.ph) % 1) * 9.5; });
      villagers.forEach((v, i) => {
        const d = v.userData;
        const flapSpd = d.mode === 'fly' ? 9.5 : 3.2;
        const flapAmp = d.mode === 'fly' ? 0.65 : 0.22;
        if (d.wingL) {
          const fl = Math.sin(t * flapSpd + i) * flapAmp;
          d.wingL.rotation.y = 0.35 + fl; d.wingR.rotation.y = -0.35 - fl;
        }
        if (d.mode === 'orbit') {
          const a = t * d.spd + d.ph;
          v.position.set(Math.cos(a) * d.rad, 0.24 + Math.abs(Math.sin(t * 8 + i)) * 0.04, Math.sin(a) * d.rad * 0.85);
          v.rotation.y = Math.atan2(-Math.sin(a) * d.spd, Math.cos(a) * d.spd);
          d.legL.rotation.x = Math.sin(t * 8 + i) * 0.5; d.legR.rotation.x = -Math.sin(t * 8 + i) * 0.5;
        } else if (d.mode === 'chat') {
          d.head.rotation.x = Math.sin(t * 4.5 + d.ph) * 0.14;
          d.armR.rotation.x = -0.5 + Math.sin(t * 5.5 + d.ph) * 0.35;
        } else if (d.mode === 'wave') {
          d.armR.rotation.z = -2.4 + Math.sin(t * 8.5) * 0.45;
          d.head.rotation.x = -0.2 + Math.sin(t * 2) * 0.1;
        } else if (d.mode === 'fly') {
          const a = t * 0.58 + d.ph;
          v.position.set(Math.cos(a) * d.radX, d.yBase + Math.sin(t * 2.2 + i) * 0.45, -5.5 + Math.sin(a) * d.radZ);
          v.rotation.y = Math.atan2(-Math.sin(a) * d.radX, Math.cos(a) * d.radZ);
          v.rotation.x = 0.22;
        }
      });
      birds.forEach((b, i) => {
        const d = b.userData, a = t * 0.65 + d.ph;
        b.position.set(Math.cos(a) * d.rad, d.y + Math.sin(t * 2 + i) * 0.25, -5 + Math.sin(a) * d.rad * 0.6); b.rotation.y = -a;
        const flap = Math.sin(t * 9 + i) * 0.55; d.wL.rotation.z = flap; d.wR.rotation.z = -flap;
      });
      const p = smoother(t / DURATION);
      setCam(
        [lerp(-5.5, 4.8, p), lerp(14.5, 3.8, p), lerp(21.0, 9.2, p)],
        [lerp(0, 0.2, p), lerp(2.2, 2.0, p), lerp(-6.5, -3.5, p)]
      );
    };
}

// --- 12 ---
export function build12(rng) {
    setupEnvironment({
      sky: 0x240f0b, fog: 0x33130c, fogDensity: 0.016,
      hemiSky: 0xff7b36, hemiGround: 0x30100a, keyCol: 0xff9242, keyInt: 1.5,
      groundStyle: 'lava', fov: 28
    });
    addLayeredBackdrop(scene, [
      { width: 64, baseH: 1.5, height: 14, z: -16, color: 0x2b1714, jagged: true, peaks: 11 },
      { width: 84, baseH: 3.5, height: 18, z: -28, color: 0x1d0e0c, jagged: true, peaks: 13 },
    ]);
    addForegroundFrame(scene, 0x1c0f0d, 'rock');

    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 6.2, 7.2, 10), paperMat(0x2a1d1b, { flat: true })); cone.position.set(0, 3.6, -7.5); cone.castShadow = true; scene.add(cone);
    const crater = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.45, 0.45, 10), paperMat(0xffc438, { emissive: 0xff5a12, emissiveIntensity: 3.0 })); crater.position.set(0, 7.22, -7.5); scene.add(crater);
    const glow = pointLight(0xff6b1a, 6.8, 30); glow.position.set(0, 8.6, -7.5); scene.add(glow);

    // Scrolling flat liquid lava-wave texture (crescent waves surging continuously downward!)
    const lavaWaveTex = makeCanvasTex('lava_wave_sheet_v8', 128, 512, (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, 0);
      bg.addColorStop(0, '#9c1e04'); bg.addColorStop(0.22, '#ff5208'); bg.addColorStop(0.5, '#ffb824');
      bg.addColorStop(0.78, '#ff5208'); bg.addColorStop(1, '#9c1e04');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // Repeating crescent liquid wave crests!
      for (let y = 0; y < h; y += 64) {
        ctx.strokeStyle = '#fff29c'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(14, y + 18); ctx.quadraticCurveTo(w * 0.5, y + 48, w - 14, y + 18); ctx.stroke();
        ctx.strokeStyle = '#ff7210'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(22, y + 36); ctx.quadraticCurveTo(w * 0.5, y + 60, w - 22, y + 36); ctx.stroke();
      }
    });
    lavaWaveTex.wrapS = THREE.RepeatWrapping; lavaWaveTex.wrapT = THREE.RepeatWrapping;
    lavaWaveTex.repeat.set(1, 2.2);

    const sheetMat = paperMat(0xffffff, { map: lavaWaveTex, emissive: 0xff4c08, emissiveIntensity: 1.5, double: true });
    const waveCrestMat = paperMat(0xffe87a, { emissive: 0xff8814, emissiveIntensity: 2.6, double: true });

    // 5 FLAT RIBBON LIQUID LAVA SHEETS hugging the slope + flat crescent wave surges sliding down!
    const lavaRiverAngles = [-0.34, 0.42];
    const flatWaves = [];
    const slopeAngle = Math.atan2(6.2 - 1.85, 7.2); // Exact volcano slope angle!
    lavaRiverAngles.forEach((ang, rIdx) => {
      // Custom flat ribbon mesh (widens naturally as liquid spreads toward the foot of the mountain!)
      const segs = 14;
      const pos = [], uvs = [], idx = [];
      for (let k = 0; k <= segs; k++) {
        const u = k / segs;
        const r = lerp(1.94, 6.42, u);
        const y = lerp(7.22, 0.08, u);
        const halfW = lerp(0.32, 0.88, u);
        const wig = Math.sin(u * Math.PI * 2.5 + rIdx * 1.6) * 0.08 * u;
        const a = ang + wig;
        const cx = Math.sin(a) * r, cz = -7.5 + Math.cos(a) * r;
        const tx = Math.cos(a) * halfW, tz = -Math.sin(a) * halfW;
        pos.push(cx - tx, y, cz - tz,  cx + tx, y, cz + tz);
        uvs.push(0, u,  1, u);
        if (k < segs) {
          const b = k * 2;
          idx.push(b, b + 1, b + 2,  b + 1, b + 3, b + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      scene.add(new THREE.Mesh(geo, sheetMat));

      // Flat spreading puddle at foot of each lava sheet
      const fx = Math.sin(ang) * 6.5, fz = -7.5 + Math.cos(ang) * 6.5;
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.05, 10), sheetMat);
      pool.position.set(fx, 0.03, fz); scene.add(pool);

      // 5 FLAT liquid wave-crest tongues surging continuously down the slope in rhythmic waves!
      for (let w = 0; w < 5; w++) {
        const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.42), waveCrestMat);
        wMesh.userData = { ang, rIdx, ph: w / 5 + rIdx * 0.17, spd: 0.28 + (rIdx % 2) * 0.05 };
        scene.add(wMesh); flatWaves.push(wMesh);
      }
    });

    for (let i = 0; i < 14; i++) {
      const rk = makeSculptedRock(1.1 + rng() * 0.9, 1.4 + rng() * 1.5, 1.0, 0x2a1b19, rng);
      rk.position.set((i % 2 ? -1 : 1) * (4.4 + rng() * 5.8), 0.7, 3 - rng() * 11); scene.add(rk);
    }

    const dropGeo = new THREE.SphereGeometry(0.085, 5, 4);
    const dropMats = [
      paperMat(0xfff0a0, { emissive: 0xffc428, emissiveIntensity: 2.8 }),
      paperMat(0xff8c1a, { emissive: 0xff480a, emissiveIntensity: 2.4 }),
      paperMat(0xff420c, { emissive: 0xc81e04, emissiveIntensity: 2.0 }),
    ];
    const lavaDrops = [];
    for (let i = 0; i < 160; i++) {
      const a = rng() * Math.PI * 2, spd = 0.6 + rng() * 3.4;
      const d = new THREE.Mesh(dropGeo, dropMats[i % dropMats.length]);
      d.userData = { vx: Math.cos(a) * spd, vy: 5.5 + rng() * 6.8, vz: Math.sin(a) * spd, ph: rng(), dur: 1.5 + rng() * 1.1, sc: 0.55 + rng() * 1.1 };
      scene.add(d); lavaDrops.push(d);
    }

    const smokes = [];
    for (let i = 0; i < 26; i++) {
      const sm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 + rng() * 0.65, 0), paperMat(0x282022, { flat: true, transparent: true, opacity: 0.72 }));
      sm.userData = { x0: (rng() - 0.5) * 1.6, z0: -7.5 + (rng() - 0.5) * 1.6, ph: rng(), spd: 0.16 + rng() * 0.12 };
      scene.add(sm); smokes.push(sm);
    }

    ST.update = (t) => {
      const surge = 0.5 + 0.5 * Math.sin(t * 2.2);
      glow.intensity = 5.5 + surge * 5.2 + Math.sin(t * 14) * 1.2;
      // Scroll the liquid wave texture smoothly downward!
      lavaWaveTex.offset.y = t * 0.75;
      flatWaves.forEach(w => {
        const d = w.userData;
        const u = (t * d.spd + d.ph) % 1;
        const r = lerp(1.98, 6.48, u);
        const y = lerp(7.22, 0.10, u);
        const wig = Math.sin(u * Math.PI * 2.5 + d.rIdx * 1.6) * 0.08 * u;
        const a = d.ang + wig;
        w.position.set(Math.sin(a) * r, y, -7.5 + Math.cos(a) * r);
        w.rotation.order = 'YXZ'; w.rotation.y = a; w.rotation.x = Math.PI / 2 - slopeAngle;
        w.scale.set(lerp(0.65, 1.75, u), 1, 0.8 + Math.sin(u * Math.PI) * 0.5);
      });
      lavaDrops.forEach(d => {
        const dt = ((t + d.userData.ph * d.userData.dur) % d.userData.dur);
        const py = 7.2 + d.userData.vy * dt - 4.8 * dt * dt;
        d.visible = py > 0.2;
        d.position.set(d.userData.vx * dt, py, -7.5 + d.userData.vz * dt);
        const curVy = d.userData.vy - 9.6 * dt;
        d.scale.set(d.userData.sc * 0.8, d.userData.sc * Math.min(2.4, 1 + Math.abs(curVy) * 0.14), d.userData.sc * 0.8);
      });
      smokes.forEach((sm, i) => {
        const u = (t * sm.userData.spd + sm.userData.ph) % 1;
        sm.position.set(sm.userData.x0 + u * 2.4 + Math.sin(t * 1.5 + i) * 0.5, 7.6 + u * 7.8, sm.userData.z0 - u * 1.2);
        sm.scale.setScalar(0.65 + u * 2.2);
        sm.material.opacity = (1 - u) * 0.75;
      });
      const p = smoother(t / DURATION);
      setCam([lerp(-5.8, 5.5, p), lerp(3.4, 6.0, p), lerp(14.5, 10.6, p)], [0, 4.4, -7.5], surge * 0.045);
    };
}
