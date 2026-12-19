// Phim giấy 3D, nhóm tộc và boss (17-20): mỗi hàm buildNN(rng) dựng cảnh vào scene của kit và gán ST.update = (t) => {...} (t = giây nguồn 0..10).
import * as THREE from 'three';
import { DURATION, ST, addForegroundFrame, addLayeredBackdrop, beat, camera, lerp, makeArticulatedHero, makeAuthenticGateLord, makeImperialRavenLord, makeNineTailedFoxkin, makePaperMonster, makeSculptedRock, makeSlottedTree, paperMat, pointLight, setCam, setupEnvironment, smooth, smoother, springPop, scene } from './kit.js';

// --- 17 ---
export function build17(rng) {
    setupEnvironment({
      sky: 0x1c2136, fog: 0x222842, fogDensity: 0.017,
      hemiSky: 0xffe8b0, hemiGround: 0x26293d, keyCol: 0xffe09c, keyInt: 1.35,
      groundStyle: 'stone', fov: 28
    });
    addLayeredBackdrop(scene, [{ width: 64, baseH: 1.5, height: 11, z: -18, color: 0x262c42, jagged: true, peaks: 11 }]);
    const wiz = makeArticulatedHero({ cloak: 0xe6dfd0, tunic: 0xf7f2e6, hat: 0xcfc7b6, staff: true, scale: 1.2 }); wiz.position.set(0, 0, 0.5); scene.add(wiz);
    const runeRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.0, 12), paperMat(0xffe078, { emissive: 0xffb828, emissiveIntensity: 2.0, transparent: true, opacity: 0, double: true }));
    runeRing.rotation.x = -Math.PI / 2; runeRing.position.set(0, 0.06, 0.5); scene.add(runeRing);
    const blastRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.8, 24), paperMat(0xfff4b0, { emissive: 0xffd240, emissiveIntensity: 2.5, transparent: true, opacity: 0, double: true }));
    blastRing.rotation.x = -Math.PI / 2; blastRing.position.set(0, 0.2, 0.5); scene.add(blastRing);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.65, 15, 10, 1, true), paperMat(0xfff4b0, { emissive: 0xffc838, emissiveIntensity: 2.2, transparent: true, opacity: 0, double: true, flat: true }));
    beam.position.set(0, 7.5, 0.5); scene.add(beam);
    const bLight = pointLight(0xffd25c, 0, 26); bLight.position.set(0, 3.5, 0.5); scene.add(bLight);

    const monsters = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.15;
      const m = makePaperMonster(i % 2 === 0 ? 'orc' : 'goblin', i % 2 === 0 ? 1.05 : 0.92);
      Object.assign(m.userData, { a, rStart: 6.4, rClose: 2.55, spinX: (rng() - 0.5) * 9, spinZ: (rng() - 0.5) * 9, baseSc: i % 2 === 0 ? 1.05 : 0.92 });
      scene.add(m); monsters.push(m);
    }

    ST.update = (t) => {
      // ACT 1 (0.0 -> 3.4s): Orcs & Goblins encircle & close in around the Wizard!
      // ACT 2 (3.4 -> 5.1s): Wizard raises staff, golden rune circle ignites, staff slams down!
      // ACT 3 (5.1 -> 10.0s): Quang Minh Trụ erupts & blasts all 12 monsters flying away!
      const charge = smooth(beat(t, 3.4, 4.75)), slam = smooth(beat(t, 4.75, 5.12));
      wiz.userData.armR.rotation.x = -charge * 1.75 + slam * 1.55;
      wiz.userData.staffTip.material.emissiveIntensity = 1.0 + charge * 4.2;
      runeRing.material.opacity = charge * (1 - smooth(beat(t, 8.2, 9.7))) * 0.95;
      runeRing.rotation.z = t * 2.6;

      const blastT = 5.1;
      const kick = (t > blastT && t < blastT + 0.7) ? (1 - beat(t, blastT, blastT + 0.7)) * 0.30 : 0;
      if (t >= blastT) {
        const open = springPop(beat(t, blastT, blastT + 0.65)) * (1 - smooth(beat(t, 8.2, 9.7)));
        beam.visible = open > 0.01; blastRing.visible = true; runeRing.visible = true; beam.scale.set(open * 1.25, 1, open * 1.25); beam.material.opacity = open * 0.80; beam.rotation.y = t * 2.5;
        bLight.intensity = open * 10.0;
        const bu = beat(t, blastT, blastT + 2.4);
        blastRing.scale.setScalar(1 + bu * 7.8); blastRing.material.opacity = Math.max(0, (1 - bu * 1.15) * 0.96);
        monsters.forEach(m => {
          const su = beat(t, blastT + 0.05, blastT + 3.4);
          const r = m.userData.rClose + su * 12.0;
          m.position.set(Math.cos(m.userData.a) * r, Math.max(0, su * 8.2 - su * su * 5.8), 0.5 + Math.sin(m.userData.a) * r);
          m.rotation.x = su * m.userData.spinX; m.rotation.z = su * m.userData.spinZ;
          m.scale.setScalar(Math.max(0.01, m.userData.baseSc * (1 - su * 0.72)));
        });
      } else {
        beam.visible = false; blastRing.visible = false; runeRing.visible = charge > 0.01; bLight.intensity = charge * 2.5;
        const stalk = smooth(beat(t, 0.0, 3.6));
        monsters.forEach((m, i) => {
          const r = lerp(m.userData.rStart, m.userData.rClose, stalk);
          m.position.set(Math.cos(m.userData.a) * r, Math.abs(Math.sin(t * 8.5 + i)) * 0.14, 0.5 + Math.sin(m.userData.a) * r);
          m.rotation.set(0, Math.atan2(-Math.cos(m.userData.a), -Math.sin(m.userData.a)), 0);
          m.userData.armR.rotation.x = -0.5 + Math.sin(t * 7 + i) * 0.4;
          m.scale.setScalar(m.userData.baseSc);
        });
      }
      const p = smoother(t / DURATION);
      setCam([lerp(5.2, -3.8, p), lerp(3.4, 4.5, p), lerp(11.4, 8.8, p)], [0, 1.9, 0.5], kick);
    };
}

// --- 18 ---
export function build18(rng) {
    setupEnvironment({
      sky: 0x32344a, fog: 0x3e3b54, fogDensity: 0.011,
      hemiSky: 0xffd9c2, hemiGround: 0x262436, keyCol: 0xffe0b0, keyInt: 1.55,
      rimCol: 0xff8a66, rimInt: 0.75, groundStyle: 'none', fov: 29
    });
    addLayeredBackdrop(scene, [
      { width: 96, baseH: -3, height: 15, z: -18, color: 0x2a273d, jagged: true, peaks: 11 },
      { width: 120, baseH: -1, height: 20, z: -32, color: 0x1d1b2e, jagged: true, peaks: 13 },
    ]);

    // Swirling valley mist far below the widely spaced mountain peaks
    for (let i = 0; i < 16; i++) {
      const cl = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8 + rng() * 2.2, 0), paperMat(0xd4cee2, { flat: true, transparent: true, opacity: 0.55 }));
      cl.scale.set(2.2, 0.45, 1.4); cl.position.set(-18 + i * 2.6, -4.8 - (i % 3) * 0.8, -2 - rng() * 10); scene.add(cl);
    }

    // 4 WIDELY SPACED TOWERING MOUNTAIN CLIFF PEAKS (wide 7.2-unit chasms between peaks!)
    const peaks = [
      { x: -10.8, topY: 1.2 },
      { x:  -3.6, topY: 1.8 },
      { x:   3.6, topY: 1.4 },
      { x:  10.8, topY: 2.0 },
    ];
    peaks.forEach((pk, idx) => {
      const cg = new THREE.Group(); cg.position.set(pk.x, 0, 0.5);
      const cap = makeSculptedRock(1.75, 0.55, 1.85, 0x524c5c, rng); cap.position.y = pk.topY - 0.35; cg.add(cap);
      const grassTop = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.22, 7), paperMat(0x527a44, { flat: true }));
      grassTop.position.y = pk.topY - 0.08; grassTop.receiveShadow = true; cg.add(grassTop);
      for (let k = 0; k < 5; k++) {
        const shaft = makeSculptedRock(1.85 + k * 0.25, 2.2, 2.0 + k * 0.2, k > 2 ? 0x262332 : 0x3d3848, rng);
        shaft.position.set((rng() - 0.5) * 0.4, pk.topY - 1.8 - k * 2.1, (rng() - 0.5) * 0.4); cg.add(shaft);
      }
      // Autumn crimson tree on the back edge of each mountain cliff
      const tr = makeSlottedTree('oak', '#9c3b28', '#d96838', '#f5b864', 0.72 + (idx % 2) * 0.15);
      tr.position.set(idx % 2 === 0 ? -0.9 : 0.9, pk.topY, -1.0); cg.add(tr);
      scene.add(cg);
    });

    const fox = makeNineTailedFoxkin(1.16);
    fox.rotation.y = Math.PI / 2; scene.add(fox);

    const petals = [];
    for (let i = 0; i < 28; i++) {
      const pt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.12), paperMat(i % 2 ? 0xff9e7d : 0xffe4b8, { emissive: 0xff6b38, emissiveIntensity: 0.7 }));
      pt.userData = { ph: rng() * 6, offY: (rng() - 0.5) * 1.4, offZ: (rng() - 0.5) * 1.2 }; scene.add(pt); petals.push(pt);
    }

    // 3 Wide Majestic Chasm Leaps across the 4 Peaks!
    // Seg 0 (0.0 -> 3.2s): Peak 0 -> Peak 1
    // Seg 1 (3.2 -> 6.5s): Peak 1 -> Peak 2
    // Seg 2 (6.5 -> 10.0s): Peak 2 -> Peak 3
    const segs = [[0.0, 3.2, 0, 1], [3.2, 6.5, 1, 2], [6.5, 10.0, 2, 3]];
    ST.update = (t) => {
      let fx = peaks[0].x, fy = peaks[0].topY, pitch = 0, airborne = false;
      for (const [t0, t1, iA, iB] of segs) {
        if (t >= t0 && t <= t1) {
          const pA = peaks[iA], pB = peaks[iB];
          const u = (t - t0) / (t1 - t0);
          if (u < 0.22) {
            // Sprint to cliff edge
            const su = u / 0.22;
            fx = lerp(pA.x - 0.6, pA.x + 1.1, su);
            fy = pA.topY + Math.abs(Math.sin(t * 14)) * 0.12;
            pitch = 0; airborne = false;
          } else if (u < 0.84) {
            // HUGE MAJESTIC LEAP ACROSS THE WIDE MOUNTAIN CHASM!
            const lu = (u - 0.22) / 0.62;
            fx = lerp(pA.x + 1.1, pB.x - 1.0, lu);
            fy = lerp(pA.topY, pB.topY, lu) + Math.sin(lu * Math.PI) * 3.45;
            pitch = -Math.cos(lu * Math.PI) * 0.42;
            airborne = true;
          } else {
            // Graceful landing stride on next mountain peak
            const ru = (u - 0.84) / 0.16;
            fx = lerp(pB.x - 1.0, pB.x - 0.6, ru);
            fy = pB.topY + Math.abs(Math.sin(t * 12)) * 0.10;
            pitch = 0.08 * (1 - ru); airborne = false;
          }
          break;
        }
      }
      fox.position.set(fx, fy, 0.5);
      fox.userData.body.rotation.x = pitch;
      const g1 = Math.sin(t * 13.5), g2 = Math.sin(t * 13.5 + Math.PI * 0.85);
      fox.userData.legFL.rotation.x = airborne ? -0.82 : g1 * 0.78;
      fox.userData.legFR.rotation.x = airborne ? -0.72 : (g1 * 0.78 - 0.15);
      fox.userData.legBL.rotation.x = airborne ?  0.85 : g2 * 0.78;
      fox.userData.legBR.rotation.x = airborne ?  0.75 : (g2 * 0.78 + 0.15);
      fox.userData.tails.forEach((tp, i) => {
        tp.rotation.y = tp.userData.baseYaw + Math.sin(t * 7.5 + i * 0.6) * 0.18;
        tp.rotation.x = tp.userData.basePitch + (airborne ? 0.32 : Math.cos(t * 6.5 + i * 0.5) * 0.12);
      });
      petals.forEach((pt, i) => {
        const lag = ((t * 1.8 + i * 0.14) % 1);
        pt.position.set(fx - lag * 4.8, fy + 0.8 + pt.userData.offY + Math.sin(t * 4 + i) * 0.35, 0.5 + pt.userData.offZ);
        pt.rotation.set(t * 4 + i, t * 3, i); pt.scale.setScalar(1 - lag * 0.7);
      });
      setCam([fx * 0.9 + 1.2, fy * 0.45 + 3.2, 13.5], [fx + 0.6, fy * 0.5 + 1.6, 0.5]);
    };
}

// --- 19 ---
export function build19(rng) {
    setupEnvironment({
      sky: 0x221e34, fog: 0x2d2644, fogDensity: 0.012,
      hemiSky: 0xd9c2ff, hemiGround: 0x1e182e, keyCol: 0xffe0a6, keyInt: 1.55,
      rimCol: 0xffc048, rimInt: 0.95, groundStyle: 'none', fov: 29
    });
    addLayeredBackdrop(scene, [
      { width: 90, baseH: -3, height: 16, z: -22, color: 0x2b2440, jagged: true, peaks: 11 },
      { width: 110, baseH: -1, height: 20, z: -36, color: 0x1d172e, jagged: true, peaks: 13 },
    ]);

    // Towering mountain canyon cliffs on both sides rushing past as the Raven weaves through!
    const crags = [];
    for (let i = 0; i < 24; i++) {
      const s = i % 2 === 0 ? -1 : 1;
      const crag = makeSculptedRock(2.2 + rng() * 1.6, 5.5 + rng() * 4.5, 2.2, 0x312a44, rng);
      crag.userData = { x: s * (5.6 + rng() * 4.5), z0: -26 + i * 2.0 };
      crag.position.set(crag.userData.x, -1.8, crag.userData.z0); scene.add(crag); crags.push(crag);
    }

    const raven = makeImperialRavenLord(1.22);
    scene.add(raven);

    const streams = [];
    for (let i = 0; i < 24; i++) {
      const st = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.04, 3.0),
        paperMat(i % 3 === 0 ? 0xffd268 : 0xdcc8ff, { emissive: i % 3 === 0 ? 0xffa828 : 0x7c4dff, emissiveIntensity: 0.9, transparent: true, opacity: 0.72 })
      );
      st.userData = { x: (rng() - 0.5) * 11, y: -0.5 + rng() * 6.5, z0: -16 + rng() * 30 };
      scene.add(st); streams.push(st);
    }

    ST.update = (t) => {
      // Dynamic S-curve weaving flight across the canyon!
      const xPos = Math.sin(t * 1.35) * 3.1;
      const dxDt = Math.cos(t * 1.35) * 3.1 * 1.35;
      const yPos = 2.4 + Math.sin(t * 0.9) * 0.85;
      raven.position.set(xPos, yPos, 0);
      // Raven naturally turns & banks sharply into each weaving turn!
      raven.rotation.y = Math.atan2(dxDt, 6.0);
      raven.rotation.z = -dxDt * 0.14;
      raven.rotation.x = -Math.cos(t * 0.9) * 0.12;
      const flap = Math.sin(t * 5.8) * 0.58 * (0.45 + 0.55 * Math.max(0, Math.sin(t * 1.6)));
      raven.userData.wingL.rotation.z = flap;
      raven.userData.wingR.rotation.z = -flap;

      crags.forEach(c => { c.position.z = ((c.userData.z0 - t * 6.5 + 48) % 46) - 26; });
      streams.forEach(st => { st.position.set(st.userData.x, st.userData.y, ((st.userData.z0 - t * 15 + 46) % 32) - 16); });
      // Sweeping cinematic front-3/4 camera tracking the imperial raven as it weaves across the canyon!
      const p = smoother(t / DURATION);
      setCam([xPos * 0.45 + lerp(-2.6, 3.0, p), yPos + 0.85, lerp(9.4, 8.2, p)], [xPos * 0.8, yPos, 0]);
    };
}

// --- 20 ---
export function build20(rng) {
    setupEnvironment({
      sky: 0x0e080b, fog: 0x160a0e, fogDensity: 0.012,
      hemiSky: 0x9c4836, hemiGround: 0x160a0d, keyCol: 0xffb662, keyInt: 1.55,
      rimCol: 0xffc84a, rimInt: 1.25, groundStyle: 'moria', fov: 32
    });
    addLayeredBackdrop(scene, [
      { width: 88, baseH: 1.5, height: 15, z: -22, color: 0x221016, jagged: true, peaks: 11 },
      { width: 112, baseH: 3.5, height: 21, z: -36, color: 0x15090e, jagged: true, peaks: 13 },
    ]);
    addForegroundFrame(scene, 0x12080a, 'rock');

    const boss = makeAuthenticGateLord();
    boss.position.set(0, 0, -3.2);
    scene.add(boss);

    // RICH FORTRESS ARCHITECTURE & PROPS: Ruined Obsidian Pillars, Flaming Iron Braziers, Crimson War Banners & Spiked Barricades!
    const brazierFlames = [], banners = [];
    [-1, 1].forEach(side => {
      // 3 tall ruined fortress pillars receding on each side
      [2.2, -2.6, -7.4].forEach((pz, idx) => {
        const px = side * (6.8 + idx * 1.4);
        const ph = 7.2 + (idx % 2) * 1.6;
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, ph, 6), paperMat(0x2b2530, { flat: true }));
        pil.position.set(px, ph / 2, pz); pil.castShadow = true; scene.add(pil);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 1.7), paperMat(0x3a3240, { flat: true }));
        cap.position.set(px, ph + 0.2, pz); scene.add(cap);
        // Flaming iron brazier in front of each pillar
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.35, 1.25, 6), paperMat(0x282a32));
        br.position.set(px - side * 1.4, 0.62, pz + 0.6); scene.add(br);
        const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), paperMat(0xffb840, { emissive: 0xff5a12, emissiveIntensity: 2.5 }));
        fl.position.set(px - side * 1.4, 1.55, pz + 0.6); scene.add(fl); brazierFlames.push(fl);
        // Tattered crimson-and-gold war banner hanging from pillar
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.10, 4.8, 0.10), paperMat(0x3a2c24));
        pole.position.set(px - side * 0.9, 2.4, pz - 0.8); scene.add(pole);
        const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.6), paperMat(0x7c1824, { emissive: 0x3a080c, emissiveIntensity: 0.3, double: true }));
        ban.position.set(px - side * 0.9, 3.2, pz - 0.72); scene.add(ban); banners.push(ban);
      });
      // Jagged basalt rock spires & spiked iron barricades framing the courtyard
      for (let k = 0; k < 4; k++) {
        const rk = makeSculptedRock(1.4 + rng() * 0.9, 2.2 + rng() * 1.8, 1.4, 0x261e2a, rng);
        rk.position.set(side * (9.5 + rng() * 4.0), 1.0, 4.0 - k * 4.5); scene.add(rk);
      }
    });

    // 8 ANIMATED MINION GUARDS ("những thằng đệ": 4 Orcs + 4 Goblins flanking Bế Môn Vương in V-formation!)
    const minions = [];
    const minionSlots = [
      [-4.2,  0.4, 'orc',    1.12], [ 4.2,  0.4, 'orc',    1.12],
      [-5.8,  2.6, 'goblin', 0.96], [ 5.8,  2.6, 'goblin', 0.96],
      [-3.2,  3.2, 'goblin', 0.94], [ 3.2,  3.2, 'goblin', 0.94],
      [-6.6, -1.6, 'orc',    1.15], [ 6.6, -1.6, 'orc',    1.15],
    ];
    minionSlots.forEach(([mx, mz, type, sc], i) => {
      const m = makePaperMonster(type, sc);
      m.position.set(mx, 0, mz);
      m.rotation.y = mx < 0 ? 0.28 : -0.28;
      m.userData.ph = i * 0.9;
      scene.add(m); minions.push(m);
    });

    const slamWave = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.9, 28), paperMat(0xffaa38, { emissive: 0xff3b08, emissiveIntensity: 2.6, transparent: true, opacity: 0, double: true }));
    slamWave.rotation.x = -Math.PI / 2; slamWave.position.set(0, 0.1, -1.0); scene.add(slamWave);
    const rubble = [];
    for (let i = 0; i < 24; i++) {
      const r = makeSculptedRock(0.26 + rng() * 0.22, 0.22, 0.24, 0x45404d, rng);
      const a = rng() * Math.PI * 2; r.userData = { vx: Math.cos(a) * (2.8 + rng() * 4.2), vy: 3.6 + rng() * 4.8, vz: Math.sin(a) * (2.8 + rng() * 4.2) };
      r.visible = false; scene.add(r); rubble.push(r);
    }
    const embers = [];
    for (let i = 0; i < 36; i++) {
      const em = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), paperMat(0xffcc52, { emissive: 0xff5a12, emissiveIntensity: 2.4 }));
      em.userData = { x0: (rng() - 0.5) * 16, z0: -6.5 + rng() * 11, ph: rng(), spd: 0.25 + rng() * 0.2 };
      scene.add(em); embers.push(em);
    }

    ST.update = (t) => {
      const emerge = smooth(beat(t, 0.2, 2.4));
      boss.position.y = lerp(-5.5, 0, emerge);
      const slamRaise = smooth(beat(t, 3.2, 4.7)), slamDown = smoother(beat(t, 4.8, 5.25));
      boss.userData.bodyCard.rotation.x = Math.sin(t * 1.4) * 0.025 - slamRaise * 0.08 + slamDown * 0.14;
      boss.userData.helmCard.rotation.z = Math.sin(t * 1.1) * 0.03;
      boss.userData.armL.rotation.z = Math.sin(t * 1.2) * 0.06 - slamRaise * 0.32 + slamDown * 0.42;
      boss.userData.armR.rotation.z = -Math.sin(t * 1.2 + 0.5) * 0.06 + slamRaise * 0.32 - slamDown * 0.42;
      boss.userData.chains.forEach((ch, i) => { ch.position.y = Math.sin(t * 8 + i) * 0.06; });
      boss.userData.gateGlow.intensity = 5.5 + Math.sin(t * 3.0) * 1.4;
      boss.userData.eyeGlowL.intensity = 2.6 + Math.sin(t * 6.0) * 1.0;
      boss.userData.eyeGlowR.intensity = 2.6 + Math.sin(t * 6.0) * 1.0;

      // Minions chant, pump weapons & hop on the boss's slam!
      minions.forEach((m, i) => {
        const cheer = t >= 5.22 ? Math.abs(Math.sin(t * 11 + i)) * 0.32 : Math.abs(Math.sin(t * 5 + m.userData.ph)) * 0.08;
        m.position.y = cheer;
        m.userData.armR.rotation.x = (t >= 5.22 ? -1.4 : -0.45) + Math.sin(t * 8 + i) * 0.42;
      });
      brazierFlames.forEach((fl, i) => { fl.scale.setScalar(0.85 + Math.sin(t * 12 + i * 1.7) * 0.22); fl.rotation.y = t * 3 + i; });
      banners.forEach((bn, i) => { bn.rotation.y = Math.sin(t * 2.5 + i) * 0.16; });

      let kick = 0;
      if (t >= 5.22) {
        const u = beat(t, 5.22, 8.8);
        slamWave.scale.setScalar(1 + u * 9.5); slamWave.material.opacity = Math.max(0, (1 - u * 1.25) * 0.98);
        kick = Math.exp(-u * 5.8) * 0.36;
        boss.userData.gateGlow.intensity = 6.5 + Math.exp(-u * 4.5) * 12.0;
        rubble.forEach((r, i) => {
          r.visible = true;
          r.position.set(r.userData.vx * u * 1.6, Math.max(0.15, 0.2 + r.userData.vy * u - 5.2 * u * u), -1.0 + r.userData.vz * u * 1.6);
          r.rotation.set(t * 5 + i, t * 4, 0);
        });
      } else {
        slamWave.material.opacity = 0; rubble.forEach(r => r.visible = false);
      }
      embers.forEach(em => {
        const u = (t * em.userData.spd + em.userData.ph) % 1;
        em.position.set(em.userData.x0 + Math.sin(t * 2 + em.userData.ph * 6) * 0.4, u * 8.5, em.userData.z0);
        em.scale.setScalar(1 - u * 0.7);
      });
      // WIDER GRAND CINEMATIC CAMERA framing Bế Môn Vương, all 8 Minions, Pillars, Braziers & Banners!
      const p = smoother(t / DURATION);
      setCam([lerp(-4.8, 4.2, p), lerp(3.4, 5.0, p), lerp(18.6, 14.2, p)], [0, lerp(3.0, 3.6, p), -2.4], kick);
    };
}
