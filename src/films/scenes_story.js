// Phim giấy 3D, nhóm cốt truyện (1-6): mỗi hàm buildNN(rng) dựng cảnh vào scene của kit và gán ST.update = (t) => {...} (t = giây nguồn 0..10).
import * as THREE from 'three';
import { DURATION, ST, addForegroundFrame, addLayeredBackdrop, beat, clamp01, createLiveDarkEye, getCardTexture, getGroundTexture, lerp, makeArticulatedHero, makeElderWizard, makeFence, makeHobbitCottage, makeLanternPost, makeOreCluster, makeSculptedRock, makeSlottedTree, paperMat, pointLight, setCam, setupEnvironment, smooth, smoother, springPop, scene } from './kit.js';

// --- 01 ---
export function build01(rng) {
    setupEnvironment({
      sky: 0x9cd2ea, fog: 0xb7dff0, fogDensity: 0.011,
      hemiSky: 0xfff5db, hemiGround: 0x4b7438, keyCol: 0xffe8ba, keyInt: 1.55,
      groundStyle: 'hills', fov: 28
    });
    addLayeredBackdrop(scene, [
      { width: 68, baseH: 1.2, height: 4.8, z: -18, color: 0x6ba654, freq: 3.2 },
      { width: 84, baseH: 2.8, height: 7.8, z: -28, color: 0x568d52, freq: 2.6 },
      { width: 102, baseH: 4.5, height: 11.5, z: -40, color: 0x6e989c, freq: 2.2 },
    ]);
    addForegroundFrame(scene, 0x355c28, 'foliage');

    const road = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 32), paperMat(0xdac496));
    road.position.set(0, 0.025, -5); road.receiveShadow = true; scene.add(road);

    const houseSpecs = [
      [-4.1, 0, -2.4,  0.48, '#b84d35', 0x3a803e, 0.96], [ 4.3, 0, -3.2, -0.52, '#c97a32', 0x2f6b7a, 0.94],
      [-5.2, 0, -6.8,  0.35, '#4e7d44', 0x8c4a2e, 0.90], [ 4.9, 0, -7.8, -0.42, '#9e4738', 0x3b7a3c, 0.92],
      [-8.6, 0, -4.6,  0.22, '#c48634', 0x446e52, 0.86], [ 8.4, 0, -5.4, -0.28, '#5c7c48', 0x7c3e2e, 0.85],
      [-3.8, 0, -11.4, 0.25, '#b85c3a', 0x2f6b7a, 0.84], [ 3.6, 0, -12.6,-0.32, '#8a4c3a', 0x3a803e, 0.82],
    ];
    const cottages = houseSpecs.map(([x, y, z, ry, rc, dc, sc]) => {
      const c = makeHobbitCottage(rc, dc, sc); c.position.set(x, y, z); c.rotation.y = ry; scene.add(c); return c;
    });
    for (let i = 0; i < 6; i++) {
      const fL = makeFence(2.4); fL.position.set(-2.0, 0, 2.2 - i * 2.6); fL.rotation.y = Math.PI / 2; scene.add(fL);
      const fR = makeFence(2.4); fR.position.set( 2.0, 0, 2.2 - i * 2.6); fR.rotation.y = Math.PI / 2; scene.add(fR);
    }
    [[-2.2, 0.8], [2.2, -1.8], [-2.2, -5.2], [2.2, -8.5]].forEach(([lx, lz]) => {
      const lp = makeLanternPost(); lp.position.set(lx, 0, lz); if (lx > 0) lp.rotation.y = Math.PI; scene.add(lp);
    });
    const mill = new THREE.Group(); mill.position.set(7.4, 0, -12.8);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.35, 4.6, 8), paperMat(0xeadcc2, { flat: true })); tower.position.y = 2.3; tower.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.0, 8), paperMat(0xa64632, { flat: true })); cap.position.y = 5.0; cap.castShadow = true;
    const sails = new THREE.Group(); sails.position.set(0, 4.15, 1.12);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.06), paperMat(0x5d3d26)); beam.position.y = 1.25;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.8, 0.03), paperMat(0xf5ebd6)); cloth.position.set(0.31, 1.45, 0.03);
      arm.add(beam, cloth); sails.add(arm);
    }
    mill.add(tower, cap, sails); scene.add(mill);

    for (let i = 0; i < 32; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (3.2 + rng() * 13), z = 5 - rng() * 22;
      if (houseSpecs.some(([hx, , hz]) => Math.hypot(x - hx, z - hz) < 2.4)) continue;
      const t = makeSlottedTree('oak', '#497d36', '#6da645', '#b4d665', 0.68 + rng() * 0.55);
      t.position.set(x, 0, z); t.rotation.y = rng() * Math.PI; scene.add(t);
    }

    const h1 = makeArticulatedHero({ cloak: 0x3b6e3f, hat: 0x4b5c7a, staff: true, scale: 0.96 });
    const h2 = makeArticulatedHero({ cloak: 0x7c4a2d, tunic: 0xd9b86c, scale: 0.76 });
    const h3 = makeArticulatedHero({ cloak: 0x2c5c52, tunic: 0xc2d6a0, scale: 0.88 });
    scene.add(h1, h2, h3);

    const puffs = [];
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), paperMat(0xf5efe3, { transparent: true, opacity: 0.85 }));
      scene.add(p); puffs.push(p);
    }

    ST.update = (t) => {
      sails.rotation.z = -t * 1.1;
      cottages[0].userData.doorPivot.rotation.y = -smooth(beat(t, 0.2, 1.8)) * 1.3;
      cottages[1].userData.doorPivot.rotation.y = -smooth(beat(t, 0.8, 2.4)) * 1.15;
      const march = (hero, zStart, zEnd, xOff, phase, speed) => {
        const u = smooth(beat(t, 0.2, 9.8));
        const z = lerp(zStart, zEnd, u), x = xOff + Math.sin(z * 0.35) * 0.35;
        hero.position.set(x, Math.abs(Math.sin(t * speed + phase)) * 0.12, z);
        hero.rotation.y = Math.atan2(Math.cos(z * 0.35) * 0.12, 1.0);
        hero.userData.legL.rotation.x = Math.sin(t * speed + phase) * 0.62;
        hero.userData.legR.rotation.x = -Math.sin(t * speed + phase) * 0.62;
        hero.userData.armL.rotation.x = -Math.sin(t * speed + phase) * 0.45;
        hero.userData.armR.rotation.x = Math.sin(t * speed + phase) * 0.35;
      };
      march(h1, -5.2, 3.2, 0.0, 0, 5.2); march(h2, -6.6, 1.8, -0.88, 1.3, 6.2); march(h3, -6.9, 1.5, 0.92, 2.6, 5.6);
      puffs.forEach((p, i) => {
        const ph = ((t * 0.36 + i * 0.083) % 1), base = cottages[i % 4];
        p.position.set(base.position.x + 0.5 + Math.sin(ph * 5 + i) * 0.28, 2.5 + ph * 3.4, base.position.z - 0.3);
        p.scale.setScalar(0.45 + ph * 1.3); p.material.opacity = (1 - ph) * 0.78;
      });
      const p = smoother(t / DURATION);
      setCam([lerp(-5.2, 3.8, p), lerp(5.6, 3.1, p), lerp(12.4, 9.8, p)], [0, 1.5, lerp(-4.2, 0.8, p)]);
    };
}

// --- 02 ---
export function build02(rng) {
    setupEnvironment({
      sky: 0x111722, fog: 0x121926, fogDensity: 0.019,
      hemiSky: 0x5c7aa8, hemiGround: 0x222630, keyCol: 0x9ec5ff, keyInt: 0.95,
      rimCol: 0xffa64d, rimInt: 0.7, groundStyle: 'moria', fov: 27
    });
    addForegroundFrame(scene, 0x141822, 'rock');

    const gate = new THREE.Group(); gate.position.set(0, 0, -5.5);
    for (let i = 0; i < 14; i++) {
      const s = i % 2 === 0 ? -1 : 1;
      const crag = makeSculptedRock(2.4 + rng() * 1.4, 3.2 + rng() * 2.5, 2.2, 0x2c3342, rng);
      crag.position.set(s * (4.6 + rng() * 5.2), 1.5 + (i % 4) * 2.2, (rng() - 0.5) * 2.2); gate.add(crag);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.6, 2.6), paperMat(0x2f3644, { flat: true })); lintel.position.set(0, 8.1, 0); gate.add(lintel);

    // TRUE DEEP MINE SHAFT BEHIND THE MỎ DOORS (NO staircase!)
    const mineGroup = new THREE.Group();
    const mineCeiling = new THREE.Mesh(new THREE.BoxGeometry(18, 1.4, 46), paperMat(0x141924, { flat: true })); mineCeiling.position.set(0, 9.2, -28); mineGroup.add(mineCeiling);
    const mineBackVoid = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), new THREE.MeshBasicMaterial({ color: 0x05070c })); mineBackVoid.position.set(0, 4.5, -50); mineGroup.add(mineBackVoid);

    // Rough rocky cavern side walls + stalactites
    for (let i = 0; i < 28; i++) {
      const s = i % 2 === 0 ? -1 : 1;
      const rk = makeSculptedRock(2.2 + rng() * 1.2, 4.2 + rng() * 2.4, 2.4, 0x222836, rng);
      rk.position.set(s * (5.6 + rng() * 1.6), 3.4 + (rng() - 0.5) * 2.0, -7.5 - Math.floor(i / 2) * 2.9); mineGroup.add(rk);
    }
    for (let i = 0; i < 18; i++) {
      const st = new THREE.Mesh(new THREE.ConeGeometry(0.35 + rng() * 0.35, 1.6 + rng() * 1.8, 5), paperMat(0x1f2533, { flat: true }));
      st.rotation.x = Math.PI; st.position.set((rng() - 0.5) * 8.5, 8.4, -8 - rng() * 36); mineGroup.add(st);
    }
    // Timber mine support arches + warm hanging mine lanterns
    const mineLanterns = [];
    for (let i = 0; i < 8; i++) {
      const tz = -7.8 - i * 4.8;
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 8.4, 0.36), paperMat(0x563924)); pL.position.set(-3.4, 4.2, tz);
      const pR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 8.4, 0.36), paperMat(0x563924)); pR.position.set( 3.4, 4.2, tz);
      const bm = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.38, 0.38), paperMat(0x563924)); bm.position.set(0, 8.3, tz);
      const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), paperMat(0xffcf6e, { emissive: 0xff8c24, emissiveIntensity: 2.2 }));
      fl.position.set(i % 2 === 0 ? -2.85 : 2.85, 5.8, tz + 0.22);
      mineGroup.add(pL, pR, bm, fl); mineLanterns.push(fl);
    }
    // Minecart rail track running straight from gate threshold deep into the darkness!
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 44), paperMat(0x8890a2)); railL.position.set(-0.55, 0.08, -28);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 44), paperMat(0x8890a2)); railR.position.set( 0.55, 0.08, -28);
    mineGroup.add(railL, railR);
    for (let i = 0; i < 38; i++) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.22), paperMat(0x4b3322));
      tie.position.set(0, 0.03, -6.5 - i * 1.15); mineGroup.add(tie);
    }
    // Loaded ore minecart sitting inside the tunnel
    const cart = new THREE.Group(); cart.position.set(0, 0, -14.5);
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.85), paperMat(0x5a4436, { flat: true })); tub.position.y = 0.65;
    const cOre = makeOreCluster(0x70f0ff, 0x30c8f0, 1.0, rng); cOre.position.set(0, 0.95, 0);
    cart.add(tub, cOre); mineGroup.add(cart);
    // Glowing crystal & gold ore veins lining the rocky mine walls
    const oreColors = [[0x64ecff, 0x2ac8e8], [0xffcb42, 0xd98a14], [0xc078ff, 0x8a38d9]];
    for (let i = 0; i < 28; i++) {
      const s = i % 2 === 0 ? -1 : 1;
      const [col, emi] = oreColors[i % oreColors.length];
      const oc = makeOreCluster(col, emi, 0.7 + rng() * 0.8, rng);
      oc.position.set(s * (3.9 + rng() * 1.2), 0.6 + rng() * 4.2, -8 - rng() * 34);
      oc.rotation.z = s * 1.0; mineGroup.add(oc);
    }
    const hallWarmLight = pointLight(0xffa447, 0.4, 28); hallWarmLight.position.set(0, 4.5, -13.5); mineGroup.add(hallWarmLight);
    const mineBlueLight = pointLight(0x58d8ff, 2.2, 24); mineBlueLight.position.set(0, 3.2, -23.0); mineGroup.add(mineBlueLight);
    scene.add(mineGroup);

    const doorTex = getCardTexture('moria_door', '#2e3748', '#1d2330', '#79e2ff');
    const doorMat = paperMat(0xffffff, { map: doorTex, emissive: 0x4ac8ff, emissiveIntensity: 0.15 });
    const dGeo = new THREE.BoxGeometry(2.2, 6.8, 0.35);
    const doorLPivot = new THREE.Group(); doorLPivot.position.set(-2.2, 3.4, 0);
    const doorL = new THREE.Mesh(dGeo, doorMat); doorL.position.x = 1.1; doorL.castShadow = true; doorLPivot.add(doorL);
    const doorRPivot = new THREE.Group(); doorRPivot.position.set(2.2, 3.4, 0);
    const doorR = new THREE.Mesh(dGeo, doorMat); doorR.position.x = -1.1; doorR.castShadow = true; doorRPivot.add(doorR);
    gate.add(doorLPivot, doorRPivot); scene.add(gate);

    const braziers = [];
    [-2.8, 2.8].forEach(bx => {
      [0.5, -3.2].forEach(bz => {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.32, 1.1, 6), paperMat(0x3a3e48)); b.position.set(bx, 0.55, bz); b.castShadow = true; scene.add(b);
        const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), paperMat(0xffa838, { emissive: 0xff6e1a, emissiveIntensity: 1.8 }));
        fl.position.set(bx, 1.35, bz); scene.add(fl); braziers.push(fl);
      });
    });

    const wiz = makeArticulatedHero({ cloak: 0x5c6474, hat: 0x4b5363, staff: true, scale: 1.05 });
    wiz.rotation.y = Math.PI; scene.add(wiz);

    ST.update = (t) => {
      const walkU = smooth(beat(t, 0.0, 1.5));
      wiz.position.set(-1.1, walkU < 1 ? Math.abs(Math.sin(t * 7)) * 0.1 : 0, lerp(3.4, 1.4, walkU));
      wiz.userData.legL.rotation.x = walkU < 1 ? Math.sin(t * 7) * 0.55 : 0;
      wiz.userData.legR.rotation.x = walkU < 1 ? -Math.sin(t * 7) * 0.55 : 0;
      const cast = smooth(beat(t, 1.5, 2.7));
      wiz.userData.armR.rotation.x = -cast * 1.25; wiz.userData.staffTip.material.emissiveIntensity = 1.0 + cast * 3.0;
      doorMat.emissiveIntensity = 0.12 + smooth(beat(t, 1.9, 3.4)) * 1.9;
      const open = smoother(beat(t, 3.4, 7.2));
      doorLPivot.rotation.y = open * 1.5; doorRPivot.rotation.y = -open * 1.5;
      hallWarmLight.intensity = 0.5 + open * 5.8;
      const rumble = (t > 3.3 && t < 4.5) ? Math.sin(beat(t, 3.3, 4.5) * Math.PI) * 0.08 : 0;
      [...braziers, ...mineLanterns].forEach((fl, i) => { fl.scale.setScalar(0.85 + Math.sin(t * 11 + i * 2) * 0.18); fl.rotation.y = t * 2.5 + i; });
      const p = smoother(t / DURATION);
      setCam([lerp(2.0, 0.0, p), lerp(2.6, 3.0, p), lerp(10.2, -1.8, p)], [0, 2.9, lerp(-6.0, -24.0, p)], rumble);
    };
}

// --- 03 ---
export function build03(rng) {
    setupEnvironment({
      sky: 0x050508, fog: 0x030305, fogDensity: 0.032,
      hemiSky: 0x4b5468, hemiGround: 0x020204, keyCol: 0xc8d8f0, keyInt: 0.72,
      rimCol: 0x3b4860, rimInt: 0.35, groundStyle: 'none', fov: 28
    });

    const leftCliff = new THREE.Group();
    const rimRock1 = makeSculptedRock(3.2, 0.95, 2.6, 0x4c4a4e, rng); rimRock1.position.set(-4.2, 3.55, 0); leftCliff.add(rimRock1);
    const rimRock2 = makeSculptedRock(2.2, 0.85, 2.2, 0x575458, rng); rimRock2.position.set(-2.7, 3.7, 0.1); leftCliff.add(rimRock2);
    const cliffTree = makeSlottedTree('deadtree', '#2c292b', '#1c191c', '#3d3a3e', 0.95);
    cliffTree.position.set(-4.6, 4.1, -0.8); cliffTree.rotation.z = -0.25; leftCliff.add(cliffTree);
    for (let i = 0; i < 18; i++) {
      const y = 2.4 - i * 1.35;
      const c = makeSculptedRock(2.6 + rng() * 1.6, 1.5 + rng() * 1.1, 2.8 + rng() * 1.5, i > 10 ? 0x1a191f : 0x343238, rng);
      c.position.set(-4.6 - (rng() * 1.2) + (i === 4 ? 1.8 : 0), y, (rng() - 0.5) * 1.8); leftCliff.add(c);
    }
    scene.add(leftCliff);

    const rightCliff = new THREE.Group();
    for (let i = 0; i < 16; i++) {
      const y = 3.5 - i * 1.5;
      const c = makeSculptedRock(2.8 + rng() * 1.5, 1.8 + rng() * 1.2, 3.0 + rng() * 1.6, i > 9 ? 0x141318 : 0x29282e, rng);
      c.position.set(5.8 + rng() * 1.4 - i * 0.08, y, -1.0 + (rng() - 0.5) * 2.2); rightCliff.add(c);
    }
    scene.add(rightCliff);

    const voidBottom = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    voidBottom.rotation.x = -Math.PI / 2; voidBottom.position.y = -22; scene.add(voidBottom);
    for (let i = 0; i < 4; i++) {
      const darkFogCard = new THREE.Mesh(new THREE.PlaneGeometry(22, 16), new THREE.MeshBasicMaterial({ color: 0x020204, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
      darkFogCard.rotation.x = -Math.PI / 2; darkFogCard.position.set(0.5, -6.5 - i * 3.4, -1); scene.add(darkFogCard);
    }

    const pebbles = [];
    for (let i = 0; i < 12; i++) {
      const pb = makeSculptedRock(0.14, 0.11, 0.13, 0x5d5a60, rng);
      pb.userData = { x0: -1.7 + rng() * 0.3, z0: (rng() - 0.5) * 1.1, delay: 1.0 + rng() * 1.3, vx: 0.4 + rng() * 0.8 };
      scene.add(pb); pebbles.push(pb);
    }

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.13, 14, 32),
      paperMat(0xf7cc52, { roughness: 0.22, metalness: 0.72, emissive: 0xe6951a, emissiveIntensity: 0.85 })
    );
    ring.add(pointLight(0xffcb5c, 4.2, 13)); scene.add(ring);

    const sparkRing = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.45, 20),
      paperMat(0xffe484, { emissive: 0xffb830, emissiveIntensity: 2.0, transparent: true, opacity: 0, double: true })
    );
    sparkRing.position.set(-1.1, -1.6, 0.3); scene.add(sparkRing);

    ST.update = (t) => {
      let rx, ry, kick = 0;
      if (t < 2.1) {
        const u = smooth(t / 2.1); rx = lerp(-4.2, -1.45, u); ry = 4.65; ring.rotation.set(0.25, 0.4, -u * 4.5);
      } else if (t < 4.3) {
        const u = (t - 2.1) / 2.2; rx = lerp(-1.45, -0.9, u); ry = lerp(4.65, -1.6, u * u); ring.rotation.set(0.25 + u * 5.2, 0.4 + u * 3.8, -4.5 - u * 6.5);
      } else {
        const u = (t - 4.3) / 5.7; rx = lerp(-0.9, 1.05, smooth(u));
        ry = -1.6 - u * u * 13.5 + Math.sin(clamp01(u * 3.5) * Math.PI) * 0.45;
        ring.rotation.set(5.45 + u * 8.5, 4.2 + u * 6.5, -11.0 - u * 7.5);
      }
      ring.position.set(rx, ry, 0);
      const spU = beat(t, 4.25, 5.0);
      if (spU > 0 && spU < 1) { sparkRing.scale.setScalar(1 + spU * 4.0); sparkRing.material.opacity = (1 - spU) * 0.95; kick = (1 - spU) * 0.14; }
      else sparkRing.material.opacity = 0;
      pebbles.forEach(pb => {
        const dt = Math.max(0, t - pb.userData.delay);
        pb.position.set(pb.userData.x0 + pb.userData.vx * dt, 4.1 - 3.8 * dt * dt, pb.userData.z0); pb.rotation.set(dt * 5, dt * 4, 0);
      });
      setCam([rx * 0.3 + 1.5, ry + 2.2, lerp(9.4, 7.6, smoother(t / DURATION))], [rx, ry - 1.5, 0], kick);
    };
}

// --- 04 ---
export function build04(rng) {
    setupEnvironment({
      sky: 0x0b0c10, fog: 0x0a0b0f, fogDensity: 0.02,
      hemiSky: 0x6a7284, hemiGround: 0x08090c, keyCol: 0xdce4f5, keyInt: 0.95,
      rimCol: 0x8aa4c8, rimInt: 0.45, groundStyle: 'none', fov: 28
    });
    addLayeredBackdrop(scene, [
      { width: 65, baseH: -2, height: 15, z: -18, color: 0x15171e, jagged: true, peaks: 11 },
      { width: 85, baseH: -1, height: 19, z: -30, color: 0x0d0e13, jagged: true, peaks: 13 },
    ]);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 24), paperMat(0x4c4f58, { flat: true }));
    bridge.position.set(0, -0.55, -2); bridge.receiveShadow = true; bridge.castShadow = true; scene.add(bridge);
    [-1.7, 1.7].forEach(bx => {
      for (let i = 0; i < 10; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 0.9), paperMat(0x5b5f6a, { flat: true }));
        post.position.set(bx, 0.25, 6 - i * 2.1); post.castShadow = true; scene.add(post);
      }
    });
    const abyss = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: 0x020204 }));
    abyss.rotation.x = -Math.PI / 2; abyss.position.y = -8.5; scene.add(abyss);

    const wiz = makeArticulatedHero({ cloak: 0xe6e0d4, tunic: 0xf7f2e8, hat: 0xd4ccc0, staff: true, scale: 1.15 });
    wiz.position.set(0, 0, 2.2); wiz.rotation.y = Math.PI; scene.add(wiz);

    // Radiant translucent white-gold protective barrier shield
    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(2.45, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      paperMat(0xfff4d0, { emissive: 0xffd268, emissiveIntensity: 1.65, transparent: true, opacity: 0, double: true })
    );
    shield.rotation.x = -Math.PI / 2;
    shield.position.set(0, 1.65, 1.25); shield.scale.set(1.15, 0.35, 1.05); scene.add(shield);
    const shieldLight = pointLight(0xffe08a, 0, 24); shieldLight.position.set(0, 2.2, 1.8); scene.add(shieldLight);

    // 220 TINY SHAPELESS PITCH-BLACK SHADOW PARTICLES / ASH MOTES (ZERO cones or rigid blocks!)
    const m1 = new THREE.MeshBasicMaterial({ color: 0x040406 });
    const m2 = new THREE.MeshBasicMaterial({ color: 0x0d0e14 });
    const gSmall = new THREE.DodecahedronGeometry(0.085, 0);
    const motes = [];
    for (let i = 0; i < 220; i++) {
      const m = new THREE.Mesh(gSmall, i % 4 === 0 ? m2 : m1);
      const ang = rng() * Math.PI * 2;
      const spreadR = 0.2 + rng() * 1.9;
      m.userData = {
        x0: (rng() - 0.5) * 3.8,
        y0: 0.3 + rng() * 3.0,
        z0: -14.5 - rng() * 10.0,
        ph: rng() * Math.PI * 2,
        freq: 3.5 + rng() * 4.5,
        amp: 0.25 + rng() * 0.55,
        dx: Math.cos(ang) * (2.6 + rng() * 4.5),
        dy: Math.sin(ang) * (1.8 + rng() * 3.8) + 1.2,
        sc: 0.55 + rng() * 1.15,
        delay: rng() * 0.9,
        hitR: spreadR
      };
      m.position.set(m.userData.x0, m.userData.y0, m.userData.z0);
      scene.add(m); motes.push(m);
    }

    ST.update = (t) => {
      const raise = smooth(beat(t, 0.4, 2.1)), slam = smooth(beat(t, 2.1, 2.65));
      wiz.userData.armR.rotation.x = -raise * 1.6 + slam * 1.45; wiz.userData.torso.rotation.x = -raise * 0.14 + slam * 0.2;
      const slamKick = (t > 2.55 && t < 3.2) ? (1 - beat(t, 2.55, 3.2)) * 0.22 : 0;
      const shieldOpen = springPop(beat(t, 2.6, 3.5));
      shield.scale.set(1.18 * shieldOpen, 0.38 * shieldOpen, 1.08 * shieldOpen);
      shield.material.opacity = shieldOpen * (0.68 + Math.sin(t * 14) * 0.08) * (1 - smooth(beat(t, 8.4, 9.9)) * 0.55);
      shieldLight.intensity = shieldOpen * 7.2;

      let hitKick = 0;
      motes.forEach((m, i) => {
        const d = m.userData;
        const impactT = 3.55 + d.delay;
        if (t < impactT) {
          const u = smooth(beat(t, 0.3 + d.delay * 0.4, impactT));
          const swirlX = Math.sin(t * d.freq + d.ph) * d.amp * (1 - u * 0.35);
          const swirlY = Math.cos(t * d.freq * 0.9 + d.ph) * d.amp * 0.7;
          m.position.set(lerp(d.x0, d.x0 * 0.55, u) + swirlX, d.y0 + swirlY, lerp(d.z0, 0.65, u));
          m.scale.set(d.sc, d.sc * 0.75, d.sc * (1.2 + u * 1.6));
        } else {
          const u = beat(t, impactT, impactT + 3.2);
          m.position.set(d.x0 * 0.55 + d.dx * u, d.y0 + d.dy * u - 3.8 * u * u, 0.65 - u * 4.2);
          m.scale.setScalar(Math.max(0.01, d.sc * (1 - u)));
          if (u < 0.18) hitKick = Math.max(hitKick, (1 - u / 0.18) * 0.16);
        }
        m.rotation.set(t * 6 + i, t * 5 + d.ph, 0);
      });
      const p = smoother(t / DURATION);
      setCam([lerp(3.8, -2.6, p), lerp(2.8, 2.2, p), lerp(9.2, 6.4, p)], [0, 1.6, -1.5], Math.max(slamKick, hitKick));
    };
}

// --- 05 ---
export function build05(rng) {
    setupEnvironment({
      sky: 0x24110d, fog: 0x2d130c, fogDensity: 0.018,
      hemiSky: 0xff8a3d, hemiGround: 0x3b1208, keyCol: 0xff9d47, keyInt: 1.6,
      rimCol: 0xff3d14, rimInt: 1.0, groundStyle: 'none', fov: 28
    });
    addLayeredBackdrop(scene, [
      { width: 62, baseH: -2, height: 16, z: -15, color: 0x2c1714, jagged: true, peaks: 11 },
      { width: 82, baseH: 0, height: 21, z: -26, color: 0x1d0e0d, jagged: true, peaks: 13 },
    ]);
    const magmaSea = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), paperMat(0xff9224, { map: getGroundTexture('lava'), emissive: 0xff4d0a, emissiveIntensity: 1.15 }));
    magmaSea.rotation.x = -Math.PI / 2; magmaSea.position.y = -3.4; scene.add(magmaSea);
    for (let i = 0; i < 12; i++) {
      const a = -0.3 + (i / 11) * Math.PI * 1.15;
      const r = makeSculptedRock(2.4 + rng() * 1.5, 4.2 + rng() * 3.0, 2.2, 0x281b1a, rng);
      r.position.set(Math.cos(a) * 11.5, 0.5, -2.5 - Math.sin(a) * 10.5); scene.add(r);
    }
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.9, 2.5), paperMat(0x3a2e2e, { flat: true }));
    walkway.position.set(-4.6, 2.6, -1.2); walkway.castShadow = true; scene.add(walkway);
    const pillar = makeSculptedRock(2.0, 4.2, 2.0, 0x2a2020, rng); pillar.position.set(-6.0, -0.8, -1.2); scene.add(pillar);
    const lavaLight = pointLight(0xff6b1a, 5.2, 26); lavaLight.position.set(1.2, -1.2, -1.2); scene.add(lavaLight);

    // ELDER (White beard, long silver hair, wizard hat & staff) standing at the edge dropping the Ring!
    const gandalf = makeElderWizard(1.16);
    gandalf.position.set(-2.2, 3.05, -1.2);
    gandalf.rotation.y = Math.PI / 2; // Facing +X out over the lava!
    scene.add(gandalf);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 12, 28), paperMat(0xffd252, { roughness: 0.25, metalness: 0.7, emissive: 0xff981a, emissiveIntensity: 0.85 }));
    scene.add(ring);

    const waves = [];
    for (let i = 0; i < 3; i++) {
      const wv = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.72, 28), paperMat(0xffe080, { emissive: 0xff6e14, emissiveIntensity: 2.3, transparent: true, opacity: 0, double: true }));
      wv.rotation.x = -Math.PI / 2; wv.position.set(0.55, -3.32 + i * 0.02, -1.2); scene.add(wv); waves.push(wv);
    }

    const dropGeo = new THREE.SphereGeometry(0.068, 5, 4);
    const dropMats = [
      paperMat(0xfff2a8, { emissive: 0xffc830, emissiveIntensity: 2.6 }),
      paperMat(0xff9c24, { emissive: 0xff5a0c, emissiveIntensity: 2.2 }),
      paperMat(0xff5212, { emissive: 0xd92604, emissiveIntensity: 1.8 }),
    ];
    const droplets = [];
    for (let i = 0; i < 240; i++) {
      const isJet = i < 65, isCrown = i >= 65 && i < 165;
      const a = rng() * Math.PI * 2;
      const rSpd = isJet ? (0.15 + rng() * 0.9) : isCrown ? (1.2 + rng() * 2.2) : (2.2 + rng() * 3.8);
      const vy = isJet ? (6.8 + rng() * 5.2) : isCrown ? (4.0 + rng() * 3.4) : (2.4 + rng() * 3.6);
      const d = new THREE.Mesh(dropGeo, dropMats[i % dropMats.length]);
      d.userData = {
        vx: Math.cos(a) * rSpd, vy, vz: Math.sin(a) * rSpd,
        delay: isJet ? 0.08 + rng() * 0.25 : rng() * 0.14,
        sc: 0.45 + rng() * 0.85
      };
      d.visible = false; scene.add(d); droplets.push(d);
    }

    ST.update = (t) => {
      const stepU = smooth(beat(t, 0.0, 1.35));
      gandalf.position.set(lerp(-3.3, -1.75, stepU), 3.05 + (stepU < 1 ? Math.abs(Math.sin(t * 7)) * 0.08 : 0), -1.2);
      gandalf.userData.legL.rotation.x = stepU < 1 ? Math.sin(t * 7) * 0.45 : 0;
      gandalf.userData.legR.rotation.x = stepU < 1 ? -Math.sin(t * 7) * 0.45 : 0;
      const extendArm = smooth(beat(t, 1.1, 1.9));
      gandalf.userData.armR.rotation.x = -extendArm * 1.48;
      gandalf.userData.torso.rotation.x = extendArm * 0.14;

      const dropT = 2.05, fallT = 4.65; let kick = 0;
      if (t < dropT) {
        // Ring held aloft in Elder's outstretched right hand over the lava abyss!
        ring.visible = true;
        ring.position.set(gandalf.position.x + 0.95 * extendArm + 0.45, 4.22 + Math.sin(t * 3) * 0.05, -0.95);
        ring.rotation.set(0.3, t * 2.0, 0.2);
        droplets.forEach(d => d.visible = false); waves.forEach(wv => wv.material.opacity = 0);
      } else if (t < fallT) {
        // Ring released from Elder's hand & tumbling down into the molten magma!
        const u = beat(t, dropT, fallT); ring.visible = true;
        ring.position.set(lerp(-0.35, 0.55, u), lerp(4.22, -3.28, u * u), lerp(-0.95, -1.2, u));
        ring.rotation.set(t * 2.8, t * 3.8, t * 2.1);
        droplets.forEach(d => d.visible = false); waves.forEach(wv => wv.material.opacity = 0);
      } else {
        ring.visible = false;
        const u = beat(t, fallT, 9.6), flash = Math.exp(-u * 5.2);
        lavaLight.intensity = 5.2 + flash * 14.5; kick = flash * 0.24;
        waves.forEach((wv, idx) => {
          const wu = beat(t, fallT + idx * 0.28, 9.5);
          wv.scale.setScalar(1 + wu * (9.5 - idx * 1.4));
          wv.material.opacity = wu > 0 ? Math.max(0, (1 - wu * 1.35) * 0.92) : 0;
        });
        droplets.forEach(d => {
          const dt = t - (fallT + d.userData.delay);
          if (dt <= 0) { d.visible = false; return; }
          const py = -3.3 + d.userData.vy * dt - 4.9 * dt * dt;
          if (py < -3.45) { d.visible = false; return; }
          d.visible = true;
          d.position.set(0.55 + d.userData.vx * dt, py, -1.2 + d.userData.vz * dt);
          const curVy = d.userData.vy - 9.8 * dt;
          const stretch = Math.min(2.6, 1.0 + Math.abs(curVy) * 0.16);
          d.scale.set(d.userData.sc * 0.75, d.userData.sc * stretch, d.userData.sc * 0.75);
        });
      }
      const p = smoother(t / DURATION);
      setCam([lerp(-0.8, 4.4, p), lerp(4.4, 1.5, p), lerp(11.8, 9.6, p)], [lerp(-0.8, 0.4, p), lerp(2.2, -1.5, p), -1.2], kick);
    };
}

// --- 06 ---
export function build06(rng) {
    setupEnvironment({
      sky: 0x160a0d, fog: 0x200c10, fogDensity: 0.015,
      hemiSky: 0x993524, hemiGround: 0x1c0b0c, keyCol: 0xff6e2e, keyInt: 1.4,
      rimCol: 0xffb347, rimInt: 0.85, groundStyle: 'lava', fov: 28
    });
    addLayeredBackdrop(scene, [
      { width: 66, baseH: 1.0, height: 12, z: -18, color: 0x281214, jagged: true, peaks: 11 },
      { width: 88, baseH: 3.0, height: 17, z: -30, color: 0x180a0c, jagged: true, peaks: 13 },
    ]);

    const tower = new THREE.Group(); tower.position.set(0, 0, -5.5);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 3.0, 9.2, 6), paperMat(0x1c151a, { flat: true }));
    base.position.y = 4.6; base.castShadow = true; tower.add(base);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bt = new THREE.Mesh(new THREE.ConeGeometry(1.0, 5.4, 5), paperMat(0x161116, { flat: true }));
      bt.position.set(Math.cos(a) * 2.6, 2.7, Math.sin(a) * 2.6); tower.add(bt);
    }
    [-1.75, 1.75].forEach(hx => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.65, 4.4, 5), paperMat(0x130e13, { flat: true }));
      horn.position.set(hx, 10.6, 0); horn.rotation.z = hx > 0 ? -0.22 : 0.22; tower.add(horn);
    });

    const liveEye = createLiveDarkEye();
    const eyeGroup = new THREE.Group(); eyeGroup.position.set(0, 10.3, 0.2);
    const eyeCard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.85, 2.4),
      new THREE.MeshBasicMaterial({ map: liveEye.tex, transparent: true, side: THREE.DoubleSide })
    );
    const eyeLight = pointLight(0xff6b1a, 6.5, 28);
    eyeGroup.add(eyeCard, eyeLight);
    tower.add(eyeGroup);

    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 16, 12, 1, true),
      paperMat(0xff7728, { emissive: 0xff4510, emissiveIntensity: 1.2, transparent: true, opacity: 0.22, double: true })
    );
    beam.position.set(0, -8, 0);
    const beamPivot = new THREE.Group(); beamPivot.position.set(0, 10.2, 0.4); beamPivot.add(beam);
    tower.add(beamPivot); scene.add(tower);

    for (let i = 0; i < 18; i++) {
      const s = i % 2 === 0 ? -1 : 1;
      const sp = makeSculptedRock(0.7 + rng() * 0.7, 1.6 + rng() * 2.2, 0.7, 0x21181c, rng);
      sp.position.set(s * (3.2 + rng() * 7), 1.0, 4 - rng() * 14); scene.add(sp);
    }

    ST.update = (t) => {
      const pulse = 1 + Math.sin(t * 5.0) * 0.04;
      eyeGroup.scale.setScalar(pulse);
      const lock = smooth(beat(t, 6.2, 7.6));
      const sweep = Math.sin(t * 0.95) * (1 - lock);
      eyeGroup.rotation.y = sweep * 0.25;
      const narrow = 1.0 - smooth(beat(t, 6.5, 8.2)) * 0.48;
      liveEye.redraw(sweep * 0.85, narrow, t);
      beamPivot.rotation.set(0.62, sweep * 0.52, 0);

      const p = smoother(t / DURATION);
      setCam([lerp(-3.4, 1.2, p), lerp(2.6, 9.8, p), lerp(14.8, 7.2, p)], [0, lerp(5.8, 10.2, p), -5.5]);
    };
}
