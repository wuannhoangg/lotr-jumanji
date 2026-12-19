// Phim giấy 3D giữa các chương: sáu đoạn ngắn (6 đến 12 giây) dựng bằng three.js + papercraft, không dùng video.
// Cảnh được dựng xa bàn cờ (x = OX), camera và trạng thái cũ của world được lưu rồi khôi phục khi xong hoặc bị bỏ qua.
// Chỉ dùng world.scene, world.camera (qua world.cam), world.renderer, world.paper, world.card()/cross(), world.lights,
// world.sound (tuỳ chọn) và world.mode. Không sửa world.js.
import * as THREE from 'three';
import { hinge, fitShadow } from 'papercraft/lib/paperkit-3d.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import * as PC from './pieces.js';
import { makeHero } from './heroes.js';
import { buildMonster2 } from './monsters2.js';
import { buildBoss } from './bosses.js';
import { applyRise } from './rise.js';

export const CUTSCENES = ['intro', 'moria', 'ringfall', 'sacrifice', 'victory', 'defeat'];

// Đội hình mặc định (4 người) khi main.js không truyền races/colors. Màu khớp bảng người chơi.
const DEF_PARTY = [['hobbit', '#3d6fb4'], ['elf', '#b8553a'], ['dwarf', '#5a8a3a'], ['wizard', '#d9a33a']];
function partyOf(opts) {
  const races = Array.isArray(opts.races) ? opts.races : [], colors = Array.isArray(opts.colors) ? opts.colors : [];
  // Số người theo ván thật (2-4 người); không truyền thì giữ đội mặc định 4 người.
  const n = Math.max(races.length, colors.length) || DEF_PARTY.length;
  return Array.from({ length: n }, (_, i) => {
    const [r, c] = DEF_PARTY[i % DEF_PARTY.length];
    return { race: races[i] || r, color: colors[i] || c };
  });
}

const OX = -420;                                  // cảnh nằm xa bàn (x = 0) và sân khấu nhánh (x = 420)
const D = P2.draw2, shade = P2.shade, shape = P2.shape, RAD = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
const inQ = (x) => clamp01(x) ** 2;               // khởi động chậm, như rơi
const outQ = (x) => 1 - (1 - clamp01(x)) ** 2;
const lerp = (a, b, k) => a + (b - a) * k;
const WHO = { vi: 'người giữ nhẫn', en: 'the ring-bearer' };

// Phụ đề: [t0, t1, vi, en]. {who} được thay bằng names.who hoặc mặc định theo ngôn ngữ.
const LINES = {
  intro: [
    [1.4, 4.4, 'Trang sách lật mở, mặt bàn dựng đứng dậy.', 'The pages open, and the tabletop rises.'],
    [4.8, 7.6, 'Ba bóng người bước ra. Ở giữa, chiếc nhẫn lấp lánh.', 'The travelers step out. The ring glimmers between them.'],
    [8.0, 9.8, 'Cuộc hành trình bắt đầu, hướng về Núi Lửa.', 'The journey begins, toward Fire Mountain.'],
  ],
  moria: [
    [1.2, 4.6, 'Cổng đá của hầm mỏ hoang phế hiện ra.', 'A stone gate rises in the abandoned mine.'],
    [5.0, 8.0, 'Một chiếc cầu hẹp vắt qua vực thẳm tối om.', 'A narrow bridge crosses a black abyss.'],
    [8.6, 10.6, 'Dưới đáy vực, ánh lửa đỏ rực dần lên. Tiếng trống vọng về.', 'Red light climbs from below. Drums answer.'],
  ],
  ringfall: [
    [0.4, 2.2, '{who} trượt chân, ngã xuống.', '{who} stumbles and falls.'],
    [2.5, 5.0, 'Chiếc nhẫn giấy lăn đi, không ai kịp giữ lại.', 'The paper ring rolls away, and no one catches it.'],
    [5.4, 8.2, 'Từ phía xa, một bóng đen đang tiến tới.', 'Dark shapes close in from the distance.'],
  ],
  sacrifice: [
    [1.2, 4.4, '{who} ở lại giữ cổng.', '{who} stays behind to hold the gate.'],
    [4.8, 8.0, 'Cả đoàn đi qua. Cánh cổng khép lại sau lưng.', 'The others pass through. The gate closes.'],
    [8.4, 10.6, 'Không một ai ngoảnh lại.', 'No one looks back.'],
  ],
  victory: [
    [1.0, 3.6, 'Chiếc nhẫn bay về phía Núi Lửa.', 'The ring flies toward the mountain.'],
    [5.2, 7.6, 'Lửa nuốt chửng lấy nó. Trang sách bừng sáng.', 'The fire takes it. The page blazes with light.'],
    [7.8, 8.9, 'Hành trình đã tới đích.', 'The journey has reached its end.'],
  ],
  defeat: [
    [0.9, 3.2, 'Trên ngọn tháp, con mắt mở ra.', 'The eye on the tower opens.'],
    [3.8, 6.4, 'Bóng tối tràn qua từng trang giấy.', 'Darkness spills across every page.'],
    [6.8, 8.4, 'Lần này, không ai giữ nổi chiếc nhẫn.', 'This time, no one keeps the ring.'],
  ],
};
// v9: defeat khi hết giờ (opts.reason === 'time'): đồng hồ cát cạn trước khi tới Núi Lửa.
const TIME_LINES = {
  defeat: [
    [0.9, 3.2, 'Hạt cát cuối cùng rơi xuống đáy bình.', 'The last grain of sand falls to the bottom.'],
    [3.8, 6.4, 'Đường vẫn còn dài lắm.', 'The road is still long.'],
    [6.8, 8.4, 'Lần này, nhẫn chưa kịp tới Núi Lửa.', 'This time, the ring never reached the mountain.'],
  ],
};

// ---- hình giấy riêng của đoạn phim (cùng kiểu với pieces.js: drawnPiece + draw2) -------------------------------
const piece = (draw, w, h, name, extra) => {
  const [pts, paint] = P2.drawnPiece(draw, { w, h, res: 34, name });
  return [pts, extra ? (P) => { paint(P); extra(P); } : paint];
};
function gatePiece(w, h, stone) {
  const pw = w * 0.22;
  return piece((g, ink) => {
    g.fillStyle = ink(stone);
    D.rect(g, -w / 2, 0, pw, h); D.rect(g, w / 2 - pw, 0, pw, h); D.rect(g, -w / 2, h * 0.8, w, h * 0.2);
    g.fillStyle = ink(shade(stone, -0.28), 'print');
    for (let y = 0.5; y < h * 0.78; y += 0.9) { D.rect(g, -w / 2 + 0.12, y, pw - 0.24, 0.07); D.rect(g, w / 2 - pw + 0.12, y, pw - 0.24, 0.07); }
  }, w, h, 'gate');
}

// ---- bề mặt in (hàm paint nhận P của papercraft; tọa độ shape, y hướng lên) ---------------------------------
const dots = (base, mark = '#6b4a2a') => (P) => { P.gradient(shade(base, 0.07), shade(base, -0.07), 0.4); P.marks('dot', { color: mark, alpha: 0.18, size: 0.04, density: 0.6 }); };
const cracks = (base) => (P) => {
  P.gradient(shade(base, 0.05), shade(base, -0.08), 0.3);
  P.draw((g) => { g.strokeStyle = shade(base, -0.4); g.lineWidth = 0.05; g.globalAlpha = 0.5;
    for (const [x, y] of [[-14, 6], [-6, 14], [4, 9], [12, 18], [-2, 22]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2.2, y - 1.3); g.lineTo(x + 3.4, y - 3.4); g.stroke(); } g.globalAlpha = 1; });
};
const skyBoard = (P) => {
  P.gradient('#f6e7bd', '#e2c088', 0.5);
  P.draw((g) => {
    g.fillStyle = '#fff4d0'; D.ell(g, 10, 17, 3.4, 3.4);
    g.fillStyle = '#9dba72'; g.beginPath(); g.moveTo(-23, 0); g.quadraticCurveTo(-14, 9, -4, 3); g.quadraticCurveTo(6, -1, 23, 7); g.lineTo(23, 0); g.closePath(); g.fill();
    g.fillStyle = '#6e9356'; g.beginPath(); g.moveTo(-23, 0); g.quadraticCurveTo(-8, 4, 2, 0); g.quadraticCurveTo(12, -2, 23, 2); g.lineTo(23, 0); g.closePath(); g.fill();
  });
};
const grass = (P) => { P.gradient('#8fa46a', '#6e8450', 0.4); P.marks('tick', { color: '#4e6236', alpha: 0.35, size: 0.06, angle: 1.4 }); };
const ash = (base) => (P) => { P.gradient(shade(base, 0.06), shade(base, -0.1), 0.4); P.marks('dot', { color: '#100a08', alpha: 0.3, size: 0.05, density: 0.7 }); };
const iron = (base) => (P) => { P.gradient(shade(base, 0.08), shade(base, -0.1), 0.2);
  P.draw((g) => { g.fillStyle = '#2a2320'; for (const y of [1.2, 4.6]) D.rect(g, -3.35, y, 6.7, 0.25); D.rect(g, -0.2, 0, 0.4, 7.2); }); };
const plank = (P) => { P.gradient('#8a6a44', '#66492e', 0.2);
  P.draw((g) => { g.strokeStyle = '#3e2a18'; g.lineWidth = 0.07; for (let y = 0.5; y < 16; y += 1.2) { g.beginPath(); g.moveTo(-1.6, y); g.lineTo(1.6, y); g.stroke(); } }); };
const chasm = (P) => { P.gradient('#1e1828', '#0a0709', 0.5);
  P.draw((g) => { g.fillStyle = '#e8643a'; g.globalAlpha = 0.35; for (const x of [-22, -8, 6, 19]) D.ell(g, x, 2, 4, 1.2); g.globalAlpha = 1; }); };
const wall = (P) => { P.gradient('#1c1622', '#0c080e', 0.5);
  P.draw((g) => { g.strokeStyle = 'rgba(150,110,170,0.22)'; g.lineWidth = 0.5; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(-60 + i * 8, 4 + (i * 7) % 30); g.quadraticCurveTo(-56 + i * 8, 14 + (i * 5) % 20, -52 + i * 8, 2 + (i * 9) % 30); g.stroke(); } }); };

// ---- cảnh: mỗi đoạn là dữ liệu + build(c) trả về { step(t, dt) } ----------------------------------------------
// cam: [t, x, y, z, dist, pitchDeg, yawDeg] (tọa độ cục bộ; x cộng OX khi áp dụng). fade: [màu vào, màu ra].
// ---- cảnh: mỗi đoạn là dữ liệu + build(c, S) trả về { step(t, dt) } -------------------------------------------
// cam: [t, x, y, z, dist, pitchDeg, yawDeg] (tọa độ cục bộ; x cộng OX khi áp dụng). fade: [màu vào, màu ra].
// S: { party: [{race, color} x4], hi: chỉ số người giữ nhẫn/người hi sinh trong party }.
// Nhân vật: c.hero(race, color, at, o) (heroes.js, tick tự động mỗi khung; hop(t01) để bước, setFallen để ngã).
// Quái/boss: c.monster(buildMonster2|buildBoss(...), at, o) (rise.js: nằm bẹp rồi dựng đứng).
const SCENES = {
  intro: {
    dur: 10, fade: ['#f3ead6', '#f3ead6'],
    cam: [[0, 0, 4, -6, 66, 70, 0], [4.5, 0, 3, -4, 34, 28, 0.35], [10, 0, 4, -4, 27, 16, -0.25]],
    build(c, S) {
      c.flat(shape.rect(60, 40), dots('#efe3c8'), V(0, 0, 14), { ppu: 14 });
      const board = c.piece([shape.rect(46, 26), skyBoard], V(0, 0, -22), { open: 0, rise: 0.5, size: 1.4, ppu: 20 });
      c.piece(PC.hillDoor(P2.rng(5), { col: '#7fae4c' }), V(-4, 0, -18), { open: 0, rise: 1.0, scale: 1.5, size: 1.2 });
      c.piece(PC.roundTree(P2.rng(3), {}), V(-11, 0, -14), { cross: true, open: 0, rise: 1.2, scale: 1.2 });
      c.piece(PC.pine(P2.rng(8), {}), V(12, 0, -13), { cross: true, open: 0, rise: 1.4, scale: 1.1 });
      // ba người lữ hành nằm bẹp trên bàn, lần lượt đứng dậy
      const crew = S.party.slice(0, 3);
      const f = crew.map((p, i) => c.hero(p.race, p.color, V(-5 + i * 5, 0, -3), { yaw: Math.PI, scale: 1.1, fallen: true }));
      const ring = c.free(PC.ring(), V(0, 6.6, -2), { center: 1.7, scale: 1.25, seed: 310 });
      const glow = c.sprite('#ffd58a', V(0, 6.6, -2.6), 9, 0.55);
      const stood = f.map(() => false);
      return {
        step(t) {
          board.group.visible = true;
          f.forEach((h, i) => {
            if (!stood[i] && t > 1.8 + i * 0.35) { stood[i] = true; h.userData.setFallen(false); }
            h.userData.hop(t > 4.5 ? ((t - 4.5) * 1.8 + i * 0.25) % 1 : null);
          });
          ring.group.position.y = 6.6 + Math.sin(t * 1.4) * 0.35;
          glow.material.opacity = 0.4 + 0.2 * Math.sin(t * 1.4);
        },
      };
    },
  },

  moria: {
    dur: 11, fade: ['#000', '#000'],
    cam: [[0, 0, 4, 6, 40, 20, 0], [6, 0, 3, -6, 36, 12, 0.12], [11, 0, 3.5, -12, 30, 9, -0.1]],
    build(c, S) {
      c.flat(shape.rect(60, 46), cracks('#6d6670'), V(0, 0, 16), { ppu: 14 });
      c.flat(shape.rect(70, 8), chasm, V(0, 0.05, -4), { ppu: 14 });
      c.flat(shape.rect(3.2, 16), plank, V(0, 0.2, 4), { ppu: 26 });
      c.piece(gatePiece(12, 9, '#7a776f'), V(0, 0, -20), { open: 0, rise: 0.4, size: 1.5, ppu: 26 });
      c.piece([shape.rect(6.72, 7.2), iron('#5f5a55')], V(0, 0, -19.6), { open: 0, rise: 1.4, size: 1.2, ppu: 26 });
      // quỷ lửa giấy (monsters2 balrog) trồi lên bên kia vực, sau cổng
      const balrog = c.monster(buildMonster2(c.world, 'balrog', 2), V(0, 0, -9.5), { delay: 1.4, scale: 0.6 });
      const fire = c.light('#ff8a3a', 0, V(0, 2, -8), 45);
      const halo = c.sprite('#ff7a2a', V(0, 4.5, -9), 12, 0);
      const crew = S.party.slice(0, 3);
      const walkers = crew.map((p, i) => ({ g: c.hero(p.race, p.color, V((i - 1) * 1.4, 0, 10), { scale: 1.05 }), i }));
      return {
        step(t) {
          const k = smooth((t - 2) / 6);
          walkers.forEach(({ g, i }) => {
            g.position.z = lerp(10, -3, k) - i * 0.6;
            g.position.x = (i - 1) * 1.4;
            g.userData.hop(k > 0 && k < 1 ? ((t - 2) * 2.6 + i * 0.3) % 1 : null);
          });
          const pulse = 0.9 + 0.1 * Math.sin(t * 17);
          fire.intensity = 14 * smooth((t - 1) / 6) * pulse;
          halo.material.opacity = 0.8 * smooth((t - 1) / 5) * pulse;
          halo.scale.setScalar(lerp(6, 14, smooth((t - 1) / 6)));
        },
      };
    },
  },

  ringfall: {
    dur: 8.5, fade: ['#241d28', '#241d28'],
    cam: [[0, -3, 3, 2, 26, 18, 0.3], [3, 0, 2, 0, 20, 14, 0.1], [6, 6, 1, -2, 20, 12, -0.25], [8.5, 10, 1, -4, 22, 12, -0.3]],
    build(c, S) {
      c.flat(shape.rect(60, 90), grass, V(0, 0, 14), { ppu: 12 });
      const H = S.party[S.hi];
      const mates = S.party.filter((_, i) => i !== S.hi).slice(0, 2);
      const hero = c.hero(H.race, H.color, V(0, 0, 0), { scale: 1.1, yaw: Math.PI });
      const mate = mates.map((p, i) => c.hero(p.race, p.color, V(-5 + i * 10, 0, 0), { scale: 1.05, yaw: Math.PI }));
      const ring = c.free(PC.ring(), V(0.9, 5, 0.6), { center: 1.7, scale: 1, seed: 310 });
      // hai kỵ sĩ đen (monsters2) trồi lên từ xa rồi tiến tới
      const riders = [
        { h: c.monster(buildMonster2(c.world, 'wargrider2', 401), V(-7, 0, -34), { delay: 2.4, scale: 1.1 }), x: -7, z: -34 },
        { h: c.monster(buildMonster2(c.world, 'nazgul', 402), V(5, 0, -30), { delay: 2.9, scale: 1.1 }), x: 5, z: -30 },
      ];
      const puffs = [];
      for (let i = 0; i < 5; i++) puffs.push(c.sprite('#e7dcc4', V(-1.2 + i * 0.6, 0.6, -1 - i * 0.4), 0.1, 0, false));
      let fell = false;
      return {
        step(t) {
          if (!fell && t > 1.6) { fell = true; hero.userData.setFallen(true); }
          const mk = smooth((t - 1.2) / 1.4);
          mate.forEach((m, i) => {
            m.position.z = 1.5 * mk;
            m.userData.hop(t > 1.2 && t < 2.6 ? ((t - 1.2) * 2.5 + i * 0.3) % 1 : null);
          });
          const drop = inQ((t - 2.0) / 0.55);
          const cy = lerp(5, 1.7, drop);
          const rollX = t < 2.6 ? 0.9 : Math.min(11, 0.9 + (t - 2.6) * 2.2);
          ring.group.position.set(rollX, cy, 0.6 * (1 - smooth((t - 2) / 1)));
          ring.group.rotation.z = t < 2.6 ? 0 : -(rollX - 0.9) / 1.4;
          const dk = clamp01((t - 2.3) / 1.0);
          puffs.forEach((s, i) => { s.position.set(-1.2 + i * 0.6, 0.6 + dk * 0.6, -1 - i * 0.5); s.scale.setScalar(0.5 + dk * 3.2); s.material.opacity = 0.75 * (1 - dk) * (t > 2.3 ? 1 : 0); });
          for (const r of riders) r.h.group.position.z = lerp(r.z, -14, smooth((t - 3) / 5));
        },
      };
    },
  },

  sacrifice: {
    dur: 11, fade: ['#efe6d0', '#000'],
    cam: [[0, 0, 3, 2, 34, 12, 0], [5, 0, 3, 0, 28, 10, 0.06], [11, 0, 3, 1, 22, 8, -0.05]],
    build(c, S) {
      c.flat(shape.rect(60, 46), cracks('#7b7a74'), V(0, 0, 16), { ppu: 14 });
      c.piece(gatePiece(12, 9, '#7b7a74'), V(0, 0, 0), { open: 1, ppu: 26 });
      const doorDeco = (P) => iron('#6b5a4a')(P);
      const dl = new THREE.Group(), dr = new THREE.Group();
      const mkDoor = (grp, x, side) => { const m = c.card(shape.rect(3.36, 7.2), doorDeco, { seed: side > 0 ? 511 : 512, pxPerUnit: 26 }); m.position.x = side * 1.68; grp.add(m); grp.position.set(x, 0, 0); c.root.add(grp); };
      mkDoor(dl, -3.36, 1); mkDoor(dr, 3.36, -1);
      const H = S.party[S.hi];
      const hold = c.hero(H.race, H.color, V(-1.2, 0, 4.2), { scale: 1.1 });
      const mates = S.party.filter((_, i) => i !== S.hi).slice(0, 3).map((p, i) => {
        const x0 = [-2.5, 1.0, 3.4][i], z0 = [8.0, 8.5, 7.3][i], xt = [-0.8, 0.6, 0.2][i];
        return { g: c.hero(p.race, p.color, V(x0, 0, z0), { scale: 1.05 }), x0, z0, xt, i };
      });
      const ember = c.sprite('#ffb04a', V(-1.2, 0.8, 4.2), 2.5, 0.6);
      return {
        step(t) {
          for (const m of mates) {
            const k = smooth((t - 1.5) / 5.5);
            m.g.position.set(lerp(m.x0, m.xt, k), 0, lerp(m.z0, -10, k));
            m.g.userData.hop(k > 0 && k < 1 ? ((t - 1.5) * 2.2 + m.i * 0.3) % 1 : null);
          }
          const closing = smooth((t - 7.6) / 1.6);
          dl.rotation.y = lerp(1.35, 0, closing);
          dr.rotation.y = lerp(-1.35, 0, closing);
          ember.material.opacity = 0.45 + 0.2 * Math.sin(t * 7);
        },
      };
    },
  },

  victory: {
    dur: 9, fade: ['#f6ecd4', '#f6ecd4'],
    cam: [[0, 2, 4, 4, 40, 12, 0.05], [5, 0, 5, -8, 42, 11, 0], [9, 0, 6, -12, 36, 13, -0.05]],
    build(c, S) {
      c.flat(shape.rect(60, 46), ash('#4a3f3a'), V(0, 0, 16), { ppu: 14 });
      c.piece(PC.doomMount(), V(0, 0, -16), { open: 1, scale: 1.9, size: 1.5, ppu: 40 });
      const mouth = V(0, 12.6, -16);
      const crew = S.party.slice(0, 3);
      const walkers = crew.map((p, i) => ({ g: c.hero(p.race, p.color, V(-4 + i * 4, 0, -2), { scale: 1.1 }), i }));
      const ring = c.free(PC.ring(), V(-1.5, 2.6, 4), { center: 1.7, scale: 0.9, seed: 350 });
      const halo = c.sprite('#ffb347', mouth.clone().add(V(0, 1, 0)), 2, 0);
      const fire = c.light('#ffa040', 0, mouth.clone().add(V(0, 2, 0)), 50);
      const embers = [];
      for (let i = 0; i < 10; i++) embers.push({ s: c.sprite('#ffcf6a', mouth, 0.7, 0), t0: 5.0 + i * 0.22, dx: (i % 5 - 2) * 0.9, dz: (i % 3 - 1) * 0.8 });
      const bez = (k, a, b, d) => { const u = 1 - k; return V(u * u * a.x + 2 * u * k * b.x + k * k * d.x, u * u * a.y + 2 * u * k * b.y + k * k * d.y, u * u * a.z + 2 * u * k * b.z + k * k * d.z); };
      const P0 = V(-1.5, 2.6, 4), P1 = V(-4, 16, -4), P2v = mouth.clone();
      return {
        step(t) {
          const fk = smooth((t - 1.8) / 3.2);
          ring.group.position.copy(bez(fk, P0, P1, P2v));
          ring.group.scale.setScalar(lerp(1, 0.5, fk));
          ring.group.rotation.y = t * 4;
          // người chơi bước về phía núi, rồi nhảy mừng khi nhẫn vào miệng lửa
          walkers.forEach(({ g, i }) => g.userData.hop(t > 5 ? ((t - 5) * 1.5 + i * 0.2) % 1 : null));
          const glowK = smooth((t - 4.8) / 2);
          halo.material.opacity = 0.9 * glowK; halo.scale.setScalar(lerp(2, 26, glowK));
          fire.intensity = t < 5 ? 0 : lerp(16, 5, smooth((t - 6.5) / 2.5));
          for (const e of embers) {
            const u = t - e.t0;
            e.s.position.set(mouth.x + e.dx * clamp01(u / 1.6), mouth.y + u * 1.6, mouth.z + e.dz * clamp01(u / 1.6));
            e.s.material.opacity = u > 0 ? 0.9 * (1 - clamp01(u / 2.2)) : 0;
          }
        },
      };
    },
  },

  defeat: {
    dur: 8.5, fade: ['#0d0a0c', '#000'],
    cam: [[0, 0, 5, -6, 46, 5, 0], [6, 0, 5.5, -9, 40, 4, 0.03], [8.5, 0, 6, -11, 36, 3, 0]],
    build(c, S) {
      c.flat(shape.rect(60, 46), ash('#2e2628'), V(0, 0, 16), { ppu: 14 });
      // Nguyệt Nhãn (bosses eyeofnight) trồi lên bệ đá đổ nát; nó tự mở và chớp mắt
      const eye = c.monster(buildBoss(c.world, 'eyeofnight', 0), V(0, 0, -14), { delay: 0.9, scale: 1 });
      const fire = c.light('#ff6a2a', 0, V(0, 9, -10), 40);
      const H = S.party[S.hi];
      const fig = c.hero(H.race, H.color, V(0, 0, 6), { scale: 1 });
      const trees = [[-9, 2, 0.5], [10, 3, 0.9], [-3, 8, 1.2]].map(([x, z, d], i) =>
        c.piece(PC.deadTree(P2.rng(i + 2), { col: '#2a2024' }), V(x, 0, z), { cross: true, open: 0, rise: d, scale: 1.3, size: 0.9 }));
      const wallH = c.piece([shape.rect(120, 40), wall], V(-130, 0, -4), { open: 1, ppu: 6 });
      let fell = false;
      return {
        step(t) {
          const open = smooth((t - 1.5) / 2);
          fire.intensity = 8 * open * (0.9 + 0.1 * Math.sin(t * 9));
          if (!fell && t > 6) { fell = true; fig.userData.setFallen(true); }
          fig.scale.setScalar(1 - 0.7 * smooth((t - 6) / 2));
          wallH.group.position.x = lerp(-130, 0, smooth((t - 3) / 4));
        },
      };
    },
  },
};


// ---- dựng cảnh: các hàm trợ giúp đều thêm vào root (đã đặt ở x = OX) ---------------------------------------
let glowTexture = null;
function makeCtx(world, root) {
  const hinges = [], owned = [], figs = [];
  const tex = () => {
    if (!glowTexture) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      glowTexture = new THREE.CanvasTexture(cv); glowTexture.colorSpace = THREE.SRGBColorSpace; owned.push(glowTexture);
    }
    return glowTexture;
  };
  const c = {
    root, hinges, world,
    /** Nhân vật giấy (heroes.js makeHero). Đứng ở at, quay yaw; fallen: bắt đầu ở tư thế nằm. Tick do advance(). */
    hero(race, color, at, o = {}) {
      const g = makeHero(race, color, { paper: world.paper });
      g.scale.setScalar(o.scale ?? 1); g.position.copy(at); g.rotation.y = o.yaw ?? 0;
      if (o.fallen) g.userData.setFallen(true);
      root.add(g); figs.push(g); return g;
    },
    /** Quái/boss giấy đã dựng (buildMonster2, buildBoss...): đặt vị trí, thêm vào cảnh và cho nằm bẹp rồi dựng đứng (rise.js). */
    monster(h, at, o = {}) {
      h.group.position.copy(at); h.group.rotation.y = o.yaw ?? 0; h.group.scale.setScalar(o.scale ?? 1);
      root.add(h.group); hinges.push(h);
      applyRise(world, h, { delay: o.delay ?? 0, sound: o.sound ?? true });
      return h;
    },
    card(pts, paint, opts = {}) { return world.card(pts, paint, { effects: 0, ...opts }); },
    /** Tấm nằm phẳng trên bàn (đầu dưới ở at, mở về phía -z). */
    flat(pts, paint, at, o = {}) {
      const m = world.card(pts, paint, { effects: 0, ...(o.ppu ? { pxPerUnit: o.ppu } : {}) });
      m.rotation.x = -Math.PI / 2; const g = new THREE.Group(); g.add(m); g.position.copy(at); root.add(g); return g;
    },
    /** Hình gập từ mặt bàn (open 0) lên đứng (open 1). o.rise = giây trước khi bắt đầu gập lên. */
    piece(out, at, o = {}) {
      const [pts, paint, holes] = out;
      const opts = { seed: o.seed ?? 7, effects: 0, ...(holes ? { holes } : {}), ...(o.ppu ? { pxPerUnit: o.ppu } : {}) };
      const m = o.cross ? world.cross(pts, paint, { ...opts, angle: o.angle ?? 80 }) : world.card(pts, paint, opts);
      m.scale.setScalar(o.scale ?? 1);
      const open = o.rise != null ? 0 : (o.open ?? 1);
      const h = hinge(m, { at: at.clone(), yaw: o.yaw ?? 0, open, size: o.size ?? 1 });
      if (o.rise != null) h.set(1, o.rise);
      h.onStart = () => { try { world.sound?.flap?.({ size: 0.6, up: true, distance: 3 }); } catch (e) { /* no audio yet */ } };
      h.update(0); root.add(h.group); hinges.push(h); return h;
    },
    /** Hình không gập, tâm quay ở center (cho nhẫn lăn và bay). */
    free(out, at, o = {}) {
      const [pts, paint, holes] = out;
      const m = world.card(pts, paint, { seed: o.seed ?? 500, effects: 0, ...(holes ? { holes } : {}) });
      m.position.y = -(o.center ?? 0);
      const g = new THREE.Group(); g.add(m); g.position.copy(at); g.scale.setScalar(o.scale ?? 1); root.add(g);
      return { group: g, mesh: m };
    },
    sprite(color, at, size = 2, opacity = 1, additive = true) {
      const mat = new THREE.SpriteMaterial({ map: tex(), color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
      const s = new THREE.Sprite(mat); s.position.copy(at); s.scale.set(size, size, 1); root.add(s); return s;
    },
    light(color, intensity, at, distance = 30) {
      const l = new THREE.PointLight(color, intensity, distance, 1.6); l.position.copy(at); root.add(l); return l;
    },
  };
  return { c, owned, figs };
}

// Dọn cảnh: bỏ vật khỏi scene, giải phóng hình học, vật liệu và texture riêng (không đụng texture giấy của world).
function disposeRoot(world, root, owned) {
  const keep = new Set([world.paper.map, world.paper.normalMap]);
  root.traverse((o) => {
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
    if (o.material) for (const m of [].concat(o.material)) {
      for (const k of Object.keys(m)) { const v = m[k]; if (v && v.isTexture && !keep.has(v)) v.dispose(); }
      m.dispose();
    }
  });
  world.scene.remove(root);
  for (const t of owned) t.dispose();
}

const track = (keys, t) => {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const a = keys[i - 1], b = keys[i], k = smooth((t - a[0]) / (b[0] - a[0]));
    return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
  }
  return keys[keys.length - 1].slice(1);
};

// ---- lớp DOM: thanh đen, màn mờ, phụ đề, gợi ý bỏ qua -----------------------------------------------------------
let styled = false;
function ensureStyle() {
  if (styled) return; styled = true;
  const s = document.createElement('style');
  s.textContent = `
#cine{position:fixed;inset:0;z-index:60;cursor:pointer;overflow:hidden;font-family:'Noto Serif Paper','Times New Roman',Georgia,serif;transition:opacity .45s}
#cine.out{opacity:0;pointer-events:none}
#cine .bar{position:absolute;left:0;right:0;background:#050403;height:0}
#cine .top{top:0}#cine .bot{bottom:0}
#cine .fade{position:absolute;inset:0;opacity:0;pointer-events:none}
#cine .sub{position:absolute;left:8%;right:8%;bottom:13vh;text-align:center;color:#f6ecd4;background:rgba(18,12,6,.62);padding:.45em 1em;border-radius:6px;text-shadow:0 1px 3px #000,0 0 2px #000;transition:opacity .35s;opacity:0;pointer-events:none}
#cine .sub.on{opacity:1}
#cine .sub .main{font-size:clamp(16px,2.1vw,24px);line-height:1.35}
#cine .sub .alt{font-size:clamp(12px,1.4vw,16px);opacity:.78;margin-top:.3em;font-style:italic}
#cine .hint{position:absolute;right:2vw;bottom:1.4vh;font-size:12px;color:#9c8c70;letter-spacing:.02em}
#cine .hint .t{display:none}
#cine .skip{display:none;position:absolute;z-index:2;top:calc(10px + env(safe-area-inset-top,0px));right:calc(10px + env(safe-area-inset-right,0px));min-width:44px;min-height:44px;padding:0 18px;align-items:center;justify-content:center;font:600 16px/1 'Noto Serif Paper','Times New Roman',Georgia,serif;color:#f6ecd4;background:rgba(18,12,6,.72);border:1px solid rgba(246,236,212,.55);border-radius:22px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#cine .skip:active{background:rgba(60,42,20,.9)}
html[data-input="touch"] #cine .skip{display:inline-flex}
html[data-input="touch"] #cine .hint{right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));font-size:14px;color:#cdbd9c}
html[data-input="touch"] #cine .hint .m{display:none}
html[data-input="touch"] #cine .hint .t{display:inline}`;
  document.head.appendChild(s);
}
function makeOverlay(lang) {
  ensureStyle();
  const el = document.createElement('div'); el.id = 'cine'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Phim giấy');
  el.innerHTML = '<div class="bar top"></div><div class="bar bot"></div><div class="fade"></div><div class="sub"><div class="main"></div><div class="alt"></div></div><div class="hint"><span class="m">Bấm hoặc Space để bỏ qua · Click or Space to skip</span><span class="t"></span></div><button type="button" class="skip"></button>';
  document.body.appendChild(el);
  document.body.classList.add('cine-on');   // styles.css hides the HUD, panel and story while the film plays
  const [top, bot] = el.querySelectorAll('.bar'), fade = el.querySelector('.fade'), sub = el.querySelector('.sub');
  const main = sub.querySelector('.main'), alt = sub.querySelector('.alt');
  // touch: a real Skip button (>= 44 px, inside the safe area) and a 14 px hint that points at it; text is fixed bilingual here, no i18n dependency
  const skipBtn = el.querySelector('.skip'), en = lang === 'en';
  skipBtn.textContent = en ? 'Skip' : 'Bỏ qua'; skipBtn.setAttribute('aria-label', en ? 'Skip film' : 'Bỏ qua phim');
  el.querySelector('.hint .t').textContent = en ? 'Tap Skip' : 'Chạm để bỏ qua';
  return {
    skipBtn,
    el, sub,
    bars(v) { const h = `${(v * 11).toFixed(2)}vh`; top.style.height = h; bot.style.height = h; },
    fade(color, a) { fade.style.background = color; fade.style.opacity = String(clamp01(a)); },
    line(l) {
      if (!l) { sub.classList.remove('on'); return; }
      main.textContent = lang === 'en' ? l.en : l.vi; alt.textContent = lang === 'en' ? l.vi : l.en; sub.classList.add('on');
    },
    remove() { el.remove(); document.body.classList.remove('cine-on'); },
  };
}

// ---- API ----------------------------------------------------------------------------------------------------
let active = null;

/**
 * Bắt đầu một đoạn phim và trả về điều khiển: { id, done (Promise), skip(), seek(t) (chế độ manual), errors[] }.
 * opts: lang ('vi'|'en'), names ({who}), races (mảng khóa tộc theo thứ tự người chơi, vd ['elf','dwarf']),
 *       colors (mảng mã màu hex cùng thứ tự), holder (chỉ số người giữ nhẫn / người hi sinh trong races, mặc định 0),
 *       manual (không tự chạy theo thời gian, dùng seek(t) để chụp khung hình).
 * Thiếu races/colors thì dùng đội mặc định (hobbit, elf, dwarf, wizard).
 */
export function startCutscene(world, id, opts = {}) {
  const def = SCENES[id];
  if (!def) return null;
  if (active) return active;
  const lang = opts.lang || 'vi';
  const lines = (opts.reason === 'time' && TIME_LINES[id] ? TIME_LINES[id] : LINES[id]).map(([a, b, vi, en]) => ({ t0: a, t1: b, vi: vi.replace('{who}', opts.names?.who || WHO.vi), en: en.replace('{who}', opts.names?.who || WHO.en) }));
  const party = partyOf(opts);
  const S = { party, hi: Math.min(party.length - 1, Math.max(0, opts.holder | 0)), lang };

  const saved = {
    mode: world.mode, target: world.cam.target.clone(), want: world.cam.want.clone(),
    dist: world.cam.dist, pitch: world.cam.pitch, yaw: world.cam.yaw, camLock: world.camLock,
  };
  world.mode = 'cine'; world.camLock = false;
  const ov = makeOverlay(lang);
  const ctl = { id, errors: [], done: null, skip: () => finish(true), seek: null, buildMs: 0, playMs: 0 };
  let resolveDone; ctl.done = new Promise((r) => { resolveDone = r; });
  const state = { t: 0, ended: false };
  let raf = 0, last = 0, sc = null, root = null, owned = [], hingesRef = [], figsRef = [];
  const startedAt = performance.now();

  const build = () => {
    const t0 = performance.now();
    root = new THREE.Group(); root.position.set(OX, 0, 0); world.scene.add(root);
    const { c, owned: o, figs } = makeCtx(world, root); owned = o; hingesRef = c.hinges; figsRef = figs;
    sc = def.build(c, S);
    ctl.buildMs += performance.now() - t0;
  };
  const teardown = () => { if (root) disposeRoot(world, root, owned); root = null; owned = []; hingesRef = []; figsRef = []; sc = null; };

  const applyCam = (t) => {
    const [x, y, z, dist, pitch, yaw] = track(def.cam, t);
    const tg = world.cam.target; tg.set(OX + x, y, z); world.cam.want.copy(tg);
    world.cam.dist = dist; world.cam.pitch = pitch * RAD; world.cam.yaw = yaw;
  };
  const advance = (dt) => {
    if (state.ended) return;
    const dur = def.dur;
    state.t = Math.min(dur, state.t + dt);
    const t = state.t;
    sc.step?.(t, dt);
    for (const g of figsRef) g.userData.tick(dt, t);
    for (const h of hingesRef) h.update(dt);
    applyCam(t);
    fitShadow(world.lights, V(OX, 3, -4));
    const bar = smooth(t / 0.7) * (1 - smooth((t - (dur - 0.7)) / 0.6));
    ov.bars(bar);
    const inA = 1 - smooth(t / 0.9), outA = smooth((t - (dur - 0.7)) / 0.7);
    ov.fade(t < dur / 2 ? def.fade[0] : def.fade[1], Math.max(inA, outA));
    ov.line(lines.find((l) => t >= l.t0 && t <= l.t1));
    if (t >= dur) finish(false);
  };
  const cleanupAll = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true);
    teardown();
    try { fitShadow(world.lights, world.cam.want); } catch (e) { /* lights exist in the game */ }
  };
  function finish(skipped) {
    if (state.ended) return;
    state.ended = true;
    cleanupAll();
    world.mode = saved.mode; world.camLock = saved.camLock;
    world.cam.target.copy(saved.target); world.cam.want.copy(saved.want);
    world.cam.dist = saved.dist; world.cam.pitch = saved.pitch; world.cam.yaw = saved.yaw;
    ov.el.classList.add('out'); setTimeout(() => ov.remove(), 480);
    if (active === ctl) active = null;
    ctl.playMs = Math.round(performance.now() - startedAt);
    resolveDone({ id, skipped, playMs: ctl.playMs, buildMs: Math.round(ctl.buildMs), errors: ctl.errors });
  }
  const fail = (e) => { ctl.errors.push(String(e && e.message || e)); console.error('cinematic', id, e); finish(true); };
  const onKey = (e) => {
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown') finish(true); }
  };
  ov.el.addEventListener('click', () => finish(true));
  ov.skipBtn.addEventListener('click', (e) => { e.stopPropagation(); finish(true); });
  window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
  document.activeElement?.blur?.();
  active = ctl;

  try { build(); } catch (e) { fail(e); return ctl; }

  const safe = (fn) => { try { fn(); } catch (e) { fail(e); } };
  if (opts.manual) {
    ctl.seek = (t) => safe(() => {
      if (t < state.t) { teardown(); state.t = 0; build(); }
      while (state.t < t - 1e-6 && !state.ended) advance(Math.min(1 / 30, t - state.t));
    });
  } else {
    last = performance.now();
    const loop = (now) => {
      if (state.ended) return;
      const dt = Math.min(1 / 20, (now - last) / 1000); last = now;
      safe(() => advance(dt));
      if (!state.ended) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }
  ctl.getT = () => state.t;
  ctl.getRoot = () => root;    // để kiểm tra khi dựng (chụp khung, đo kích thước); không dùng trong game
  return ctl;
}

/** Phát một đoạn và trả về khi xong hoặc khi người chơi bỏ qua. Game tiếp tục bình thường sau đó. */
export function playCutscene(world, id, opts = {}) {
  const ctl = startCutscene(world, id, opts);
  return ctl ? ctl.done : Promise.resolve(null);
}
