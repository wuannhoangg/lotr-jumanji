// Phim giấy 3D, nhóm hiệu ứng (13-16): mỗi hàm buildNN(rng) dựng cảnh vào scene của kit và gán ST.update = (t) => {...} (t = giây nguồn 0..10).
import * as THREE from 'three';
import { DURATION, ST, addLayeredBackdrop, beat, camera, getGroundTexture, lerp, makeD8Die, makeSculptedRock, makeSlottedTree, paperMat, pointLight, setCam, setupEnvironment, smooth, smoother, springPop, scene } from './kit.js';

// --- 13 ---
export function build13(rng) {
    setupEnvironment({
      sky: 0x221a14, fog: 0x241b14, fogDensity: 0.015,
      hemiSky: 0xffe8bf, hemiGround: 0x4d3a24, keyCol: 0xffe4aa, keyInt: 1.55,
      groundStyle: 'arena', fov: 27
    });
    addLayeredBackdrop(scene, [{ width: 64, baseH: 1.5, height: 8, z: -18, color: 0x3b2f24, freq: 3 }]);

    const d8Radius = 1.62;
    const restY = d8Radius / Math.sqrt(3); // Exact center height when resting FLAT on opposite face 7!
    const die = makeD8Die(d8Radius);
    scene.add(die);

    // EXACT resting quaternion: maps face 8 outward normal (1,1,1)/sqrt(3) STRAIGHT UP to (0,1,0),
    // and rotates around +Y so the upright top vertex of face 8 points straight away from camera (-Z)!
    const qAlignUp = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(1, 1, 1).normalize(),
      new THREE.Vector3(0, 1, 0)
    );
    const topVertWorld = new THREE.Vector3(0, 1, 0).applyQuaternion(qAlignUp);
    const yawToNorth = Math.atan2(topVertWorld.x, -topVertWorld.z);
    const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yawToNorth);
    const restQuat = qYaw.multiply(qAlignUp);
    const tmpQuat = new THREE.Quaternion();
    const tmpEuler = new THREE.Euler();

    const critLight = pointLight(0xff4218, 0, 28); critLight.position.set(0, 2.4, 0); scene.add(critLight);
    const critPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.75, 16, 12, 1, true),
      paperMat(0xffe080, { emissive: 0xff5a14, emissiveIntensity: 2.6, transparent: true, opacity: 0, double: true })
    );
    critPillar.position.set(0, 8.0, 0); scene.add(critPillar);

    const runeRing = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 2.15, 8),
      paperMat(0xff9238, { emissive: 0xff3b10, emissiveIntensity: 2.6, transparent: true, opacity: 0, double: true })
    );
    runeRing.rotation.x = -Math.PI / 2; runeRing.position.y = 0.05; scene.add(runeRing);

    const shockRings = [];
    for (let i = 0; i < 3; i++) {
      const sr = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.35, 28), paperMat(0xffd268, { emissive: i === 0 ? 0xff2e0c : 0xffa818, emissiveIntensity: 2.7, transparent: true, opacity: 0, double: true }));
      sr.rotation.x = -Math.PI / 2; sr.position.y = 0.07 + i * 0.02; scene.add(sr); shockRings.push(sr);
    }

    const stars = [];
    for (let i = 0; i < 64; i++) {
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14 + rng() * 0.14, 0), paperMat(i % 2 === 0 ? 0xff6224 : 0xffdf70, { emissive: i % 2 === 0 ? 0xff2208 : 0xffa818, emissiveIntensity: 2.6 }));
      const a = rng() * Math.PI * 2, spd = 2.0 + rng() * 5.2;
      st.userData = { vx: Math.cos(a) * spd, vy: 3.2 + rng() * 6.2, vz: Math.sin(a) * spd };
      st.visible = false; scene.add(st); stars.push(st);
    }

    const setCritMode = (isRed) => {
      const cm = die.userData.critMat;
      if (!cm) return;
      const targetTex = isRed ? die.userData.tex8Red : die.userData.tex8Black;
      if (cm.map !== targetTex) { cm.map = targetTex; cm.needsUpdate = true; }
      cm.emissive.setHex(isRed ? 0xff3b10 : 0x000000);
      if (!isRed) cm.emissiveIntensity = 0;
    };

    ST.update = (t) => {
      let kick = 0;
      if (t < 2.8) {
        setCritMode(false);
        const u = t / 2.8;
        die.position.set(lerp(-5.6, -1.2, u), restY + Math.sin(u * Math.PI) * 3.8, lerp(-2.4, 0.2, u));
        die.rotation.set(u * Math.PI * 3.6, u * Math.PI * 2.5, u * Math.PI * 2.8);
        critLight.intensity = 0; critPillar.material.opacity = 0; runeRing.material.opacity = 0;
        shockRings.forEach(sr => sr.material.opacity = 0); stars.forEach(st => st.visible = false);
      } else if (t < 4.1) {
        setCritMode(false);
        const u = (t - 2.8) / 1.3;
        die.position.set(lerp(-1.2, 0.0, u), restY + Math.sin(u * Math.PI) * 1.6, lerp(0.2, 0, u));
        tmpEuler.set(Math.PI * 3.6, Math.PI * 2.5, Math.PI * 2.8);
        tmpQuat.setFromEuler(tmpEuler).slerp(restQuat, smooth(u));
        die.quaternion.copy(tmpQuat);
        if (u < 0.15) kick = (1 - u / 0.15) * 0.12;
      } else if (t < 4.75) {
        setCritMode(false);
        const u = (t - 4.1) / 0.65;
        die.position.set(0, restY + Math.sin(u * Math.PI) * 0.36, 0);
        die.quaternion.copy(restQuat);
        if (u < 0.2) kick = (1 - u / 0.2) * 0.08;
      } else {
        // LANDED FLAT WITH FACE 8 POINTING STRAIGHT UP -> TURNS BLAZING RED + MASSIVE CRITICAL EXPLOSION!
        setCritMode(true);
        const u = beat(t, 4.75, 9.2), flash = Math.exp(-u * 4.5);
        die.position.set(0, restY, 0);
        die.quaternion.copy(restQuat);
        if (die.userData.critMat) die.userData.critMat.emissiveIntensity = 0.35 + flash * 2.4 + 0.25 * Math.sin(t * 10);
        kick = flash * 0.34;
        critLight.intensity = 4.0 + flash * 16.0;
        const pilOpen = springPop(beat(t, 4.75, 5.25)) * (1 - smooth(beat(t, 7.6, 9.5)));
        critPillar.scale.set(pilOpen * 1.25, 1, pilOpen * 1.25);
        critPillar.material.opacity = pilOpen * 0.72; critPillar.rotation.y = t * 2.8;
        runeRing.scale.setScalar(1 + pilOpen * 0.65); runeRing.material.opacity = pilOpen * 0.95; runeRing.rotation.z = -t * 1.8;
        shockRings.forEach((sr, idx) => {
          const su = beat(t, 4.75 + idx * 0.22, 8.8);
          sr.scale.setScalar(1 + su * (6.2 - idx * 0.8));
          sr.material.opacity = su > 0 ? Math.max(0, (1 - su * 1.25) * 0.96) : 0;
        });
        stars.forEach((st, i) => {
          st.visible = true;
          st.position.set(st.userData.vx * u * 1.75, restY + 0.5 + st.userData.vy * u * 1.4 - 4.2 * u * u, st.userData.vz * u * 1.75);
          st.rotation.set(t * 6 + i, t * 5, 0); st.scale.setScalar(Math.max(0.01, 1 - u * 0.95));
        });
      }
      const p = smoother(t / DURATION);
      // Camera lifts smoothly overhead at the end so the straight-up face "8" is crystal clear!
      setCam([lerp(-2.2, 0.0, p), lerp(5.2, 7.4, p), lerp(9.0, 3.8, p)], [die.position.x * 0.45, restY, 0], kick);
    };
}

// --- 14 ---
export function build14(rng) {
    setupEnvironment({
      sky: 0x0b0912, fog: 0x0f0c18, fogDensity: 0.019,
      hemiSky: 0x5c527a, hemiGround: 0x08060e, keyCol: 0xc4b4f0, keyInt: 1.05,
      rimCol: 0x8c4dff, rimInt: 0.85, groundStyle: 'none', fov: 28
    });
    addLayeredBackdrop(scene, [{ width: 64, baseH: 1.5, height: 11, z: -18, color: 0x1a1626, jagged: true, peaks: 11 }]);

    // Deep pitch-black glowing chasm visible underneath when the stone ground physically splits open!
    const chasmFloor = new THREE.Mesh(new THREE.PlaneGeometry(36, 40), paperMat(0x090414, { emissive: 0x5a14b8, emissiveIntensity: 1.8 }));
    chasmFloor.rotation.x = -Math.PI / 2; chasmFloor.position.set(0, -1.8, -2); scene.add(chasmFloor);
    const chasmLight = pointLight(0x9a4aff, 0, 22); chasmLight.position.set(0, -0.5, -1); scene.add(chasmLight);

    // Build 14 paired LEFT & RIGHT jagged stone floor segments along Z that physically tear apart sequentially!
    const stoneMat = paperMat(0x525560, { map: getGroundTexture('stone'), flat: true });
    const edgeMat  = paperMat(0x282730, { flat: true });
    const slabsL = [], slabsR = [], branchCracks = [], rubbleChunks = [];
    for (let i = 0; i < 14; i++) {
      const z = -10.5 + i * 1.45;
      const jag = (i % 2 === 0 ? 0.35 : -0.35);
      const sL = new THREE.Mesh(new THREE.BoxGeometry(14, 0.9, 1.5), [edgeMat, stoneMat, stoneMat, edgeMat, edgeMat, edgeMat]);
      sL.position.set(-7.0 + jag, -0.45, z); sL.receiveShadow = true; sL.userData = { x0: -7.0 + jag, trigger: 0.55 + i * 0.32 };
      const sR = new THREE.Mesh(new THREE.BoxGeometry(14, 0.9, 1.5), [stoneMat, edgeMat, stoneMat, edgeMat, edgeMat, edgeMat]);
      sR.position.set( 7.0 + jag, -0.45, z); sR.receiveShadow = true; sR.userData = { x0:  7.0 + jag, trigger: 0.55 + i * 0.32 };
      scene.add(sL, sR); slabsL.push(sL); slabsR.push(sR);

      // Secondary jagged spiderweb branch cracks radiating outward on the stone surface
      [-1, 1].forEach(side => {
        const bc = new THREE.Mesh(new THREE.BoxGeometry(2.6 + rng() * 1.6, 0.06, 0.14), new THREE.MeshBasicMaterial({ color: 0x05030a }));
        bc.position.set(side * (1.5 + rng() * 1.2), 0.03, z + (rng() - 0.5) * 0.5);
        bc.rotation.y = side * (0.35 + rng() * 0.55); bc.scale.x = 0.01;
        bc.userData = { trigger: 0.7 + i * 0.32 }; scene.add(bc); branchCracks.push(bc);
      });

      // Shattered stone floor chunks heaving up along the jagged fracture lip
      for (let k = 0; k < 2; k++) {
        const side = k === 0 ? -1 : 1;
        const ch = makeSculptedRock(0.32 + rng() * 0.25, 0.24 + rng() * 0.18, 0.30, 0x454854, rng);
        ch.position.set(side * (0.4 + rng() * 0.8), -0.3, z);
        ch.userData = { trigger: 0.6 + i * 0.32, side, x0: ch.position.x, yT: 0.35 + rng() * 0.65 };
        scene.add(ch); rubbleChunks.push(ch);
      }
    }

    // Dark jagged shadow blades erupting from INSIDE the newly opened chasm!
    const blades = [];
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.32 + rng() * 0.22, 2.4 + rng() * 2.0, 4), paperMat(0x06060b, { flat: true }));
      b.position.set(side * (0.15 + rng() * 0.35), -2.8, -9.5 + i * 1.05); b.rotation.z = side * -0.18;
      b.userData = { trigger: 0.9 + i * 0.26, yTarget: 1.1 + rng() * 0.6 }; scene.add(b); blades.push(b);
    }

    ST.update = (t) => {
      let kick = 0;
      const overall = smooth(beat(t, 0.5, 5.5));
      chasmLight.intensity = overall * 6.5;
      slabsL.forEach((sL, i) => {
        const sR = slabsR[i];
        const u = smooth(beat(t, sL.userData.trigger, sL.userData.trigger + 0.75));
        sL.position.x = sL.userData.x0 - u * 0.92; sL.rotation.z = u * 0.08;
        sR.position.x = sR.userData.x0 + u * 0.92; sR.rotation.z = -u * 0.08;
        if (t > sL.userData.trigger && t < sL.userData.trigger + 0.22) kick = Math.max(kick, 0.11);
      });
      branchCracks.forEach(bc => {
        const u = smooth(beat(t, bc.userData.trigger, bc.userData.trigger + 0.5));
        bc.scale.x = Math.max(0.01, u);
      });
      rubbleChunks.forEach((ch, i) => {
        const u = springPop(beat(t, ch.userData.trigger, ch.userData.trigger + 0.65));
        ch.position.y = lerp(-0.3, ch.userData.yT, u);
        ch.position.x = ch.userData.x0 + ch.userData.side * u * 0.65;
        ch.rotation.set(u * 1.2 + i, u * 0.8, ch.userData.side * u * 0.9);
      });
      blades.forEach(b => {
        const u = springPop(beat(t, b.userData.trigger, b.userData.trigger + 0.7));
        b.position.y = lerp(-2.8, b.userData.yTarget, u);
      });
      const p = smoother(t / DURATION);
      setCam([lerp(3.8, -3.2, p), lerp(4.6, 3.2, p), lerp(11.8, 7.6, p)], [0, 0.4, -1.5], kick);
    };
}

// --- 15 ---
export function build15(rng) {
    setupEnvironment({
      sky: 0x1b2434, fog: 0x222c3f, fogDensity: 0.017,
      hemiSky: 0xffe4a8, hemiGround: 0x252d3a, keyCol: 0xffd27a, keyInt: 1.2,
      groundStyle: 'forest', fov: 27
    });
    addLayeredBackdrop(scene, [{ width: 64, baseH: 1.5, height: 9, z: -18, color: 0x233042, freq: 3.5 }]);
    const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 0.9, 8), paperMat(0x525a68, { flat: true })); altar.position.y = 0.45; altar.receiveShadow = true; scene.add(altar);
    const lantern = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 1.05, 6), paperMat(0xfff1b8, { emissive: 0xffb838, emissiveIntensity: 2.2, flat: true }));
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.42, 6), paperMat(0x8c5a2b, { flat: true })); cap.position.y = 0.72;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.18, 6), paperMat(0x8c5a2b, { flat: true })); foot.position.y = -0.58;
    const lLight = pointLight(0xffcb5c, 4.5, 22); lantern.add(core, cap, foot, lLight); scene.add(lantern);
    const petals = [];
    for (let i = 0; i < 8; i++) {
      const pv = new THREE.Group(); pv.rotation.y = (i / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.15, 4), paperMat(0xffe082, { emissive: 0xffa828, emissiveIntensity: 0.7, flat: true }));
      pet.position.set(0, 0.55, 0.52); pv.add(pet); lantern.add(pv); petals.push(pet);
    }
    const healRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.35, 28), paperMat(0xffe99a, { emissive: 0xffc440, emissiveIntensity: 1.8, transparent: true, opacity: 0, double: true }));
    healRing.rotation.x = -Math.PI / 2; healRing.position.y = 0.12; scene.add(healRing);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const tr = makeSlottedTree('oak', '#2c4a38', '#44704d', '#86b56e', 0.85 + rng() * 0.4);
      tr.position.set(Math.cos(a) * (5.5 + rng() * 3), 0, Math.sin(a) * (5.5 + rng() * 3)); scene.add(tr);
    }
    ST.update = (t) => {
      const rise = smooth(beat(t, 0.5, 3.8)); lantern.position.y = lerp(1.5, 3.4, rise) + Math.sin(t * 2.5) * 0.15; lantern.rotation.y = t * 0.8;
      const bloom = springPop(beat(t, 2.8, 4.8)); petals.forEach(pet => { pet.rotation.x = bloom * 1.15; });
      const waveU = beat(t, 3.6, 8.2); healRing.scale.setScalar(1 + waveU * 7.5); healRing.material.opacity = waveU > 0 ? Math.max(0, (1 - waveU) * 0.88) : 0;
      lLight.intensity = 2.5 + bloom * 5.0;
      const p = smoother(t / DURATION); setCam([lerp(-4.5, 4.2, p), lerp(3.4, 4.6, p), lerp(10.2, 8.2, p)], [0, 2.4, 0]);
    };
}

// --- 16 ---
export function build16(rng) {
    setupEnvironment({
      sky: 0x26201a, fog: 0x2c241d, fogDensity: 0.016,
      hemiSky: 0xffe4b3, hemiGround: 0x453422, keyCol: 0xffd584, keyInt: 1.5,
      groundStyle: 'arena', fov: 27
    });
    const hg = new THREE.Group(); hg.position.set(0, 3.0, 0);
    const capGeo = new THREE.CylinderGeometry(1.55, 1.55, 0.28, 8);
    const topC = new THREE.Mesh(capGeo, paperMat(0x7c4e28, { flat: true })); topC.position.y = 2.05;
    const botC = new THREE.Mesh(capGeo, paperMat(0x7c4e28, { flat: true })); botC.position.y = -2.05;
    const bulbT = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.95, 8), paperMat(0xf5e8cf, { transparent: true, opacity: 0.42, flat: true })); bulbT.rotation.x = Math.PI; bulbT.position.y = 0.98;
    const bulbB = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.95, 8), paperMat(0xf5e8cf, { transparent: true, opacity: 0.42, flat: true })); bulbB.position.y = -0.98;
    const sandT = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.4, 8), paperMat(0xffcb4d, { emissive: 0xd9921a, emissiveIntensity: 0.65, flat: true })); sandT.rotation.x = Math.PI; sandT.position.y = 1.25;
    const sandB = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.4, 8), paperMat(0xffcb4d, { emissive: 0xd9921a, emissiveIntensity: 0.65, flat: true })); sandB.position.y = -1.25;
    hg.add(topC, botC, bulbT, bulbB, sandT, sandB); scene.add(hg);
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.85, 6), paperMat(0xffe078, { emissive: 0xffb830, emissiveIntensity: 1.5 })); stream.position.set(0, 2.2, 0); stream.visible = false; scene.add(stream);
    const ribbons = [];
    for (let i = 0; i < 10; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(2.0 + (i % 3) * 0.75, 0.06, 6, 28, Math.PI * 0.85), paperMat(i % 2 ? 0xffe484 : 0x88e4ff, { emissive: i % 2 ? 0xffa824 : 0x3ac8ff, emissiveIntensity: 1.4 }));
      r.rotation.x = Math.PI / 2; r.position.y = 1.0 + i * 0.42; scene.add(r); ribbons.push(r);
    }
    ST.update = (t) => {
      const flip = smoother(beat(t, 0.6, 2.2)); hg.rotation.z = flip * Math.PI; hg.rotation.y = t * 0.65;
      const flow = smooth(beat(t, 2.2, 9.2)); sandB.scale.setScalar(Math.max(0.12, 1.0 - flow * 0.88)); sandT.scale.setScalar(0.12 + flow * 0.88);
      stream.visible = (t > 2.25 && t < 9.1);
      ribbons.forEach((r, i) => { r.rotation.z = t * (2.5 + flow * 6.5) * (i % 2 ? 1 : -1) + i; r.scale.setScalar(0.75 + flow * 0.55); });
      const p = smoother(t / DURATION); setCam([lerp(-4.2, 4.4, p), lerp(4.2, 3.2, p), lerp(10.5, 7.6, p)], [0, 3.0, 0]);
    };
}
