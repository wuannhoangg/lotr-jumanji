// 10 boss giấy (bản 8). Dựng bằng papercraft như src/pieces.js và src/monsters.js.
// Mỗi boss là nhiều thẻ giấy phẳng ở các độ sâu khác nhau (z âm = phía sau, dương = phía trước), mỗi thẻ là
// một mảnh cắt liên thông (fromDrawing giữ mảnh lớn nhất), tay/đuôi/xúc tu có trục xoay riêng để lay động.
// Hệ tọa độ: đáy ở y = 0, tâm x = 0, đơn vị ~ ô bàn cờ / 3.4, boss cao 9 đến 14 đơn vị. Mặt nhìn về +z.
// buildBoss(world, key, k) trả về hinge (như buildMonster): h.group đặt vị trí, h.set(1, delay) để bật lên,
// h.reset(0) để chơi lại; h.update(dt) đã bọc thêm hoạt hình (thở, lay động, mắt phát sáng).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { hinge } from 'papercraft/lib/paperkit-3d.js';
import { brow, slitEye, fang, fangRow, spike, crack } from './faces.js';

const D = P2.draw2;
const RES = 36;

// tô một ống (cổ, tay, đuôi, xúc tu): các hình tròn dọc polyline, một lần tô (một lớp giấy)
function tubeFill(g, pts, rs) {
  g.beginPath();
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const SEG = Math.max(12, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.04)); for (let k = 0; k <= SEG; k++) {
      const t = k / SEG, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, r = rs[i] + (rs[i + 1] - rs[i]) * t;
      g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  g.fill();
}

// người vẽ: mỗi lệnh đặt màu qua ink(c, how) (how 'print' = nét in phẳng, không đổi đường cắt)
function painter(g, ink) {
  const set = (c, how) => { g.fillStyle = ink(c, how); };
  return {
    ell(c, x, y, rx, ry, how) { set(c, how); D.ell(g, x, y, rx, ry); },
    poly(c, pts, how) { set(c, how); D.poly(g, pts); },
    rect(c, x, y, w, h, rr = 0, how) { set(c, how); D.rect(g, x, y, w, h, rr); },
    tube(c, pts, rs, how) { set(c, how); tubeFill(g, pts, rs); },
  };
}

// vẽ đốm sáng (chỉ dùng trong P.glow: nền đen, điểm sáng màu)
function gl(g, c, x, y, rx, ry = rx) {
  g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
}

const mx = (pts) => pts.map(([x, y]) => [-x, y]);
const SIDES = [-1, 1];

// ============================================================================================================
// 1. rootking: Vô Danh Căn Vương. Thân cổ thụ, rễ làm chân, hai cành tay, lõi hổ phách trong ngực, mắt lửa.
// ============================================================================================================
function rootkingParts() {
  const BARK = '#6e5a44', BARK_D = '#3f3226', BARK_L = '#8c7659', MOSS = '#7d9a4e';
  const AMBER = '#ffb040', CREAM = '#efe3c4', RED = '#b8342c', HOLE = '#1c140e';
  return [
    { name: 'crown', half: 7.4, h: 13.4, z: -1.4, pivot: [0, 9], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(BARK_D, 0, 9.6, 3.8, 2.8);
      for (const s of SIDES) {
        p.tube(BARK, [[s * 1.0, 9.0], [s * 3.0, 10.6], [s * 5.4, 11.4], [s * 6.8, 12.6]], [0.55, 0.4, 0.26, 0.1]);
        p.tube(BARK_L, [[s * 3.2, 10.6], [s * 4.4, 12.4], [s * 4.8, 13.0]], [0.26, 0.16, 0.06]);
        p.tube(BARK, [[s * 0.5, 9.4], [s * 1.2, 11.6], [s * 0.8, 12.9]], [0.42, 0.28, 0.1]);
      }
      p.tube(BARK, [[0, 9.6], [0.3, 11.8], [-0.2, 13.0]], [0.36, 0.24, 0.08]);
      for (const [x, y] of [[-5.4, 11.0], [5.4, 11.0], [-2.0, 9.4]]) p.poly(CREAM, [[x - 0.24, y + 0.2], [x + 0.24, y + 0.2], [x + 0.22, y - 1.9], [x, y - 2.2], [x - 0.22, y - 1.9]]);
      for (const [x, y] of [[-5.4, 10.4], [5.4, 10.4], [-2.0, 8.8]]) p.rect(RED, x - 0.14, y - 0.4, 0.28, 0.5, 0.05);
    } },
    { name: 'trunk', half: 6.4, h: 12.0, z: 0, pivot: [0, 0], glow: (g) => {
      gl(g, AMBER, -1.25, 8.6, 0.5, 0.3); gl(g, AMBER, 1.25, 8.6, 0.5, 0.3); gl(g, AMBER, 0, 4.6, 0.95, 1.2);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(BARK, [[-4.6, 0.2], [4.6, 0.2], [3.6, 2.4], [2.6, 6.0], [2.8, 9.0], [3.5, 10.4], [0, 11.4], [-3.5, 10.4], [-2.8, 9.0], [-2.6, 6.0], [-3.6, 2.4]]);
      for (const s of SIDES) {
        p.tube(BARK_D, [[s * 3.4, 1.6], [s * 5.6, 0.8], [s * 6.2, 0.3]], [0.66, 0.42, 0.2]);
        p.tube(BARK_D, [[s * 2.2, 2.4], [s * 3.2, 0.8], [s * 3.6, 0.3]], [0.5, 0.34, 0.2]);
      }
      p.poly(BARK_D, [[-4.6, 0.2], [-3.6, 2.4], [-2.6, 6.0], [-2.8, 9.0], [-3.5, 10.4], [-1.0, 10.8], [-0.8, 4.0]]);
      p.ell(HOLE, -1.25, 8.6, 0.95, 0.62); p.ell(HOLE, 1.25, 8.6, 0.95, 0.62);
      slitEye(g, ink, -1.25, 8.6, 0.5, 0.36, AMBER, -1, HOLE); slitEye(g, ink, 1.25, 8.6, 0.5, 0.36, AMBER, 1, HOLE);
      brow(g, ink, -1.25, 9.6, 1.1, -1, '#0f0a06', 0.14); brow(g, ink, 1.25, 9.6, 1.1, 1, '#0f0a06', 0.14);
      p.rect(HOLE, -1.7, 6.5, 3.4, 0.6, 0.3);
      g.fillStyle = ink(CREAM); for (const x of [-1.3, -0.5, 0.3, 1.1]) fang(g, x, 6.6, 0.22, 0.6, -1);
      p.ell(BARK_D, 0, 4.6, 1.7, 2.0);
      p.ell('#2b1d12', 0, 4.6, 1.45, 1.75, 'print');
      p.ell(AMBER, 0, 4.6, 0.95, 1.2, 'print');
      p.rect(BARK_D, -1.6, 4.45, 3.2, 0.26, 0.1);
      p.ell(MOSS, -2.6, 2.6, 0.8, 0.45); p.ell(MOSS, 2.9, 5.6, 0.6, 0.4); p.ell(MOSS, -1.8, 10.2, 0.9, 0.4);
      p.rect(BARK_D, 1.2, 3.0, 0.12, 2.4, 0.06, 'print'); p.rect(BARK_D, -2.2, 6.4, 0.1, 2.2, 0.05, 'print');
    } },
    ...SIDES.map((s) => ({ name: s < 0 ? 'armL' : 'armR', half: 8.2, h: 10.0, z: 1.1, pivot: [s * 2.8, 7.0], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.tube(BARK, [[s * 2.8, 7.0], [s * 5.0, 4.6], [s * 6.4, 2.4]], [0.95, 0.72, 0.55]);
      p.ell(BARK_L, s * 6.6, 2.0, 0.95, 0.8);
      p.tube(BARK_D, [[s * 6.6, 1.6], [s * 7.8, 0.5]], [0.24, 0.14]);
      p.tube(BARK_D, [[s * 6.6, 1.2], [s * 6.8, 0.3]], [0.22, 0.12]);
      p.tube(BARK_D, [[s * 6.2, 1.2], [s * 5.4, 0.4]], [0.22, 0.12]);
      p.rect(MOSS, s * 5.2, 4.2, 0.5, 0.4, 0.2, 'print');
    } })),
  ];
}

// ============================================================================================================
// 2. brineemperor: Hải Đế Đáy Vực. Cua khổng lồ, đuôi rắn quét ngang, boong tàu gãy có chuông đồng, mắt trên cuống.
// ============================================================================================================
function brineParts() {
  const WOOD = '#6b4a30', WOOD_D = '#3e2a1c', COPPER = '#4f8a7a', COPPER_L = '#8fc7bf', RED = '#a3383a';
  const SHELL = '#3f6a70', SHELL_D = '#26484f', TEAL = '#3f7f86', TEAL_L = '#8fc7bf', CORAL = '#a64b44', CORAL_L = '#c95f4c';
  const BARNACLE = '#f2ecd8', EYE = '#fff4cf', TEETH = '#f2ead4';
  return [
    { name: 'ship', half: 7.4, h: 11.4, z: -1.4, glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.rect(WOOD, -6.4, 7.0, 12.8, 0.6, 0.1);
      p.rect(WOOD_D, -6.0, 5.0, 0.6, 2.1); p.rect(WOOD_D, 5.4, 5.0, 0.6, 2.1);
      p.poly(WOOD_D, [[1.2, 7.4], [1.9, 7.4], [1.7, 11.2], [1.1, 11.4]]);
      p.rect(WOOD, -4.6, 8.0, 9.2, 0.5, 0.1);
      p.poly(RED, [[1.4, 10.8], [5.2, 10.2], [4.4, 9.4], [5.0, 8.8], [1.6, 9.2]]);
      for (const [x, y] of [[-3.4, 6.2], [0.2, 5.6], [3.4, 6.2]]) {
        p.rect(WOOD_D, x - 0.06, y + 0.4, 0.12, 1.4);
        p.poly(COPPER, [[x - 0.55, y + 0.5], [x + 0.55, y + 0.5], [x + 0.82, y - 0.5], [x - 0.82, y - 0.5]]);
        p.ell(COPPER_L, x, y - 0.5, 0.82, 0.22);
        p.ell('#2b1d12', x, y - 0.7, 0.14, 0.14, 'print');
      }
    } },
    { name: 'tail', half: 8.0, h: 6.4, z: -0.3, pivot: [0, 3.4], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.tube(TEAL, [[0, 3.4], [3.2, 2.2], [6.0, 1.6], [7.8, 2.8]], [1.5, 1.0, 0.6, 0.3]);
      for (const [x, y] of [[1.4, 4.4], [2.8, 3.8], [4.2, 2.9], [5.4, 2.6]]) p.poly(SHELL_D, [[x - 0.4, y], [x + 0.4, y], [x + 0.2, y + 0.9], [x - 0.1, y + 0.4]]);
      for (const [x, y] of [[1.0, 2.8], [2.6, 2.2], [4.2, 2.1], [5.6, 3.0], [6.6, 4.4]]) p.ell(TEAL_L, x, y, 0.14, 0.11, 'print');
    } },
    { name: 'body', half: 6.2, h: 9.4, z: 0, pivot: [0, 0], glow: (g) => {
      for (const s of SIDES) gl(g, '#ff3a1a', s * 1.8, 8.9, 0.3, 0.27);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      for (const s of SIDES) p.tube(SHELL_D, [[s * 1.6, 6.4], [s * 2.0, 8.0], [s * 1.8, 8.8]], [0.22, 0.17, 0.14]);
      p.ell(SHELL_D, 0, 4.9, 4.8, 2.4);
      p.ell(SHELL, 0, 5.4, 4.2, 2.0);
      g.fillStyle = ink(SHELL_D); spike(g, -3.6, 6.0, -2.6, 6.4, -4.6, 8.0); spike(g, 2.6, 6.4, 3.6, 6.0, 4.6, 8.0);
      p.tube(SHELL_D, [[-3.0, 5.8], [0, 6.4], [3.0, 5.8]], [0.08, 0.08, 0.08], 'print');
      for (const [x, y] of [[-3.1, 5.0], [-1.4, 6.1], [1.6, 6.2], [3.2, 5.1], [0.2, 4.4]]) p.ell(BARNACLE, x, y, 0.24, 0.2, 'print');
      for (const s of SIDES) { slitEye(g, ink, s * 1.8, 8.9, 0.38, 0.34, '#ff3a1a', s, '#1a1212'); brow(g, ink, s * 1.8, 9.5, 0.7, s, '#1a1212', 0.1); }
      p.ell('#3a1a22', 0, 3.2, 2.5, 1.2, 'print');
      for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) p.poly(TEETH, [[x - 0.2, 3.9], [x + 0.2, 3.9], [x, 3.4]], 'print');
      for (const x of [-1.5, 0, 1.5]) p.poly(TEETH, [[x - 0.2, 2.5], [x + 0.2, 2.5], [x, 2.9]], 'print');
    } },
    { name: 'legs', half: 7.4, h: 3.8, z: -0.4, glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      for (const s of SIDES) {
        p.tube(SHELL_D, [[s * 2.4, 3.0], [s * 5.4, 1.8], [s * 6.6, 0.2]], [0.55, 0.42, 0.14]);
        p.tube(SHELL_D, [[s * 1.8, 2.6], [s * 3.8, 0.9], [s * 4.4, 0.2]], [0.5, 0.4, 0.12]);
      }
      p.tube(SHELL_D, [[-1.4, 3.1], [1.4, 3.1]], [0.7, 0.7]);                             // nối hai bên qua thân (một thẻ giấy liền)
    } },
    ...SIDES.map((s) => ({ name: s < 0 ? 'clawL' : 'clawR', half: 9.0, h: 8.8, z: 1.1, pivot: [s * 3.6, 4.6], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.tube(CORAL, [[s * 3.6, 4.6], [s * 5.4, 5.8], [s * 6.8, 6.6]], [0.9, 0.72, 0.55]);
      p.poly(CORAL_L, [[s * 6.8, 6.6], [s * 8.2, 7.8], [s * 8.4, 8.4], [s * 7.8, 8.1], [s * 7.0, 7.4]]);
      p.poly(CORAL, [[s * 6.8, 6.6], [s * 8.0, 5.6], [s * 7.6, 5.2], [s * 6.6, 5.9]]);
      p.poly(TEETH, [[s * 7.4, 7.3], [s * 7.9, 7.0], [s * 7.2, 6.9]], 'print');
      p.poly(TEETH, [[s * 7.6, 5.8], [s * 7.1, 5.6], [s * 7.4, 5.3]], 'print');
      p.ell(BARNACLE, s * 5.6, 5.4, 0.22, 0.2, 'print');
    } })),
  ];
}

// ============================================================================================================
// 3. shadowmother: Mẹ Trăm Bóng. Người phụ nữ tóc dài ngồi trong ao sen, thân là tổ ong có khuôn mặt bóng trẻ con.
// ============================================================================================================
function shadowmotherParts() {
  const LEAF = '#4f7b5a', LEAF_L = '#7aa37a', PINK = '#e7a2b8', SKIN = '#e8e4da', HAIR = '#c5c3c8', HAIR_D = '#8f8e98';
  const GOWN = '#d9d6dd', GOWN_D = '#a7a4b2', CELL = '#7e7a80', CELL_D = '#2b2b33', CHILD = '#2c3b39', CHILD_D = '#1d2927';
  const GLOW = '#c9ffd8', LOTUS = '#5f8f60';
  return [
    { name: 'lotus', half: 7.2, h: 2.4, z: -0.6, glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(LEAF, -3.6, 0.9, 2.8, 0.8); p.ell(LEAF_L, 3.4, 1.0, 2.9, 0.8); p.ell(LEAF, 0, 0.6, 4.6, 1.0);
      p.ell(LEAF_L, -1.2, 1.4, 1.2, 0.5, 'print');
      p.poly(PINK, [[-1.2, 1.6], [-0.4, 2.4], [0.2, 1.6], [-0.6, 1.4]]);
      p.poly(PINK, [[2.2, 1.4], [2.8, 2.2], [3.4, 1.4]]);
    } },
    { name: 'shadows', half: 7.6, h: 11.2, z: -1.4, glow: (g) => {
      for (const [x, y] of [[-5.2, 8.8], [-2.8, 10.2], [0, 10.8], [2.8, 10.1], [5.1, 8.6], [-5.8, 4.8], [5.6, 4.6]]) {
        gl(g, GLOW, x - 0.25, y + 0.05, 0.12, 0.1); gl(g, GLOW, x + 0.25, y + 0.05, 0.12, 0.1);
      }
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(CHILD, 0, 5.6, 6.0, 4.6);
      for (const [x, y, r] of [[-5.2, 8.8, 0.9], [-2.8, 10.2, 0.9], [0, 10.8, 1.0], [2.8, 10.1, 0.9], [5.1, 8.6, 0.9], [-5.8, 4.8, 0.8], [5.6, 4.6, 0.8]]) {
        p.ell(CHILD_D, x, y, r, r * 1.1);
      }
      p.ell(CHILD_D, 0, 2.4, 4.8, 1.2, 'print');
    } },
    { name: 'shawl', half: 4.6, h: 9.2, z: 0.7, pivot: [0, 0], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(CHILD, [[-3.0, 8.4], [-1.4, 9.0], [1.4, 9.0], [3.0, 8.4], [3.6, 4.6], [2.4, 1.6], [0.6, 2.8], [-0.6, 2.8], [-2.4, 1.6], [-3.6, 4.6]]);
      p.poly(CHILD_D, [[-1.4, 9.0], [0, 7.0], [1.4, 9.0]], 'print');
      p.tube(LOTUS, [[-3.2, 4.4], [0, 3.6], [3.2, 4.4]], [0.2, 0.2, 0.2], 'print');
    } },
    { name: 'body', half: 6.2, h: 12.9, z: 0, pivot: [0, 0], glow: (g) => {
      for (const [x, y] of [[-1.3, 6.2], [1.3, 6.2], [0, 7.3], [0, 5.2]]) gl(g, GLOW, x, y, 0.42, 0.42);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(GOWN, [[-3.2, 0.4], [3.2, 0.4], [4.2, 3.4], [3.0, 6.6], [2.2, 8.2], [-2.2, 8.2], [-3.0, 6.6], [-4.2, 3.4]]);
      p.poly(GOWN_D, [[-0.4, 8.0], [0.4, 8.0], [1.0, 0.6], [-0.9, 0.6]], 'print');
      crack(g, ink, [[2.2, 3.6], [2.8, 4.8], [2.0, 5.8]], 0.05, GOWN_D);
      for (const s of SIDES) {
        p.tube(HAIR, [[s * 1.3, 9.6], [s * 2.6, 7.4], [s * 3.6, 4.0], [s * 4.4, 1.0]], [0.85, 0.65, 0.5, 0.25]);
        p.tube(HAIR_D, [[s * 1.0, 8.8], [s * 2.2, 6.2], [s * 2.8, 3.0]], [0.4, 0.3, 0.18], 'print');
      }
      p.tube(HAIR, [[0, 8.4], [0.4, 5.0], [-0.2, 1.4]], [0.5, 0.4, 0.2]);
      p.ell(LOTUS, 0, 11.4, 2.5, 0.9);
      for (const s of SIDES) p.poly(LOTUS, [[s * 2.2, 11.1], [s * 3.6, 12.6], [s * 1.2, 11.8]]);
      p.poly(LEAF_L, [[-0.6, 11.7], [0, 12.9], [0.6, 11.7]], 'print');
      p.ell(SKIN, 0, 9.6, 1.35, 1.5);
      p.ell(HAIR_D, 0, 10.8, 1.5, 0.9, 'print');
      for (const s of SIDES) { slitEye(g, ink, s * 0.7, 9.5, 0.3, 0.2, '#e8ff5a', s, CELL_D); brow(g, ink, s * 0.7, 9.98, 0.5, s, CELL_D, 0.06); }   // mắt mở hẹp, mày giận
      g.fillStyle = ink('#3a0c14', 'print'); D.poly(g, [[-0.5, 9.1], [0.5, 9.1], [0.3, 8.6], [-0.3, 8.6]]);                          // miệng gầm
      g.fillStyle = ink('#fff4e0', 'print'); fang(g, -0.22, 9.1, 0.07, 0.32, -1); fang(g, 0.22, 9.1, 0.07, 0.32, -1);
      for (const [x, y] of [[-1.3, 6.2], [1.3, 6.2], [0, 7.3], [0, 5.2]]) {
        p.ell(CELL, x, y, 0.8, 0.8); p.ell(CELL_D, x, y, 0.58, 0.58, 'print');
      }
    } },
    ...SIDES.map((s) => ({ name: s < 0 ? 'armL' : 'armR', half: 8.2, h: 8.6, z: 1.1, pivot: [s * 2.8, 7.4], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.tube(SKIN, [[s * 2.8, 7.4], [s * 5.2, 5.6], [s * 6.4, 3.2], [s * 6.8, 1.4]], [0.8, 0.6, 0.42, 0.3]);
      p.ell(SKIN, s * 6.9, 1.1, 0.8, 0.55);
      p.tube(GOWN_D, [[s * 7.2, 1.2], [s * 8.0, 0.2]], [0.2, 0.1]);
      p.tube(GOWN_D, [[s * 6.8, 1.0], [s * 7.0, 0.1]], [0.18, 0.1]);
      p.tube(GOWN_D, [[s * 6.4, 1.0], [s * 5.6, 0.2]], [0.18, 0.1]);
    } })),
  ];
}

// ============================================================================================================
// 4. mirrorqueen: Nữ Hoàng Gương Vỡ. Váy pha lê, bốn khung gương vàng phía sau, một tay cầm gương tròn.
// ============================================================================================================
function mirrorqueenParts() {
  const GOLD = '#d7a94a', GOLD_D = '#9b7226', GLASS = '#cfe6f2', GLASS_L = '#f2fbff', STONE = '#8b7b8f', STONE_D = '#5e5266';
  const GOWN = '#cfe4f0', GOWN_D = '#8fb6d3', GOWN_L = '#eef9ff', VIOLET = '#4d3d74', SKIN = '#f1ece6', LIP = '#b8344c', GEM = '#9fe8ff';
  const shard = (cx, cy, r, n, rot) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a + Math.PI / n) * r * 0.45, cy + Math.sin(a + Math.PI / n) * r * 0.45]);
    }
    return pts;
  };
  return [
    { name: 'mirrors', half: 8.4, h: 12.8, z: -1.5, glow: (g) => {
      for (const [x, y] of [[-7.0, 4.6], [7.0, 4.6], [-3.4, 3.6], [3.4, 3.6]]) gl(g, GEM, x, y, 0.22);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.rect(STONE, -8.2, 0, 16.4, 1.4, 0.2);
      for (const [x, y, w, h] of [[-7.4, 1.2, 2.8, 8.8], [7.4, 1.2, 2.8, 8.8], [-3.6, 1.2, 2.0, 6.6], [3.6, 1.2, 2.0, 6.6]]) {
        p.rect(GOLD, x - w / 2, y, w, h, 0.6);
        p.rect(GLASS, x - w / 2 + 0.28, y + 0.28, w - 0.56, h - 0.56, 0.4);
        p.rect(GLASS_L, x - w / 2 + 0.5, y + 0.5, 0.36, h - 1.4, 0.15, 'print');
        p.rect(GOLD_D, x - w / 2 + 0.2, y + h - 0.5, w - 0.4, 0.2, 0.1, 'print');
      }
    } },
    { name: 'plinth', half: 8.4, h: 3.0, z: -0.8, glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.rect(STONE_D, -8.2, 0, 16.4, 1.2, 0.2);
      for (const [x, h] of [[-6.4, 1.4], [-3.8, 2.4], [-1.2, 1.8], [1.6, 2.8], [4.4, 2.0], [6.8, 1.2]]) {
        p.poly(GOWN_D, [[x - 0.6, 1.0], [x + 0.6, 1.0], [x + 0.1, 1.0 + h], [x - 0.2, 1.0 + h * 0.6]]);
      }
    } },
    { name: 'gown', half: 5.4, h: 9.8, z: 0, pivot: [0, 0], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(GOWN, [[-4.6, 0.6], [4.6, 0.6], [3.4, 4.6], [1.4, 6.6], [-1.4, 6.6], [-3.4, 4.6]]);
      p.poly(GOWN_D, [[-4.6, 0.6], [-1.6, 0.6], [-2.4, 3.6], [-3.4, 4.6]]);
      p.poly(GOWN_L, [[0.5, 0.8], [2.6, 0.8], [1.6, 4.4]], 'print');
      p.poly(GOWN_D, [[-4.2, 1.2], [-2.4, 4.8], [-3.4, 4.4]]);
      p.poly(GOWN_L, [[2.8, 1.2], [4.2, 3.2], [2.0, 4.2]], 'print');
      p.poly(GOWN_D, [[-0.2, 2.8], [1.4, 5.8], [0.2, 6.2]], 'print');
      p.poly(GOWN_D, [[-0.6, 0.8], [0.4, 0.8], [0.4, 3.4], [-0.6, 3.4]], 'print');
      p.poly(GOWN_L, [[-2.6, 6.2], [-1.6, 6.8], [-1.2, 5.0]], 'print');
      crack(g, ink, [[2.0, 2.4], [2.6, 3.4], [1.8, 4.2]], 0.04, GOWN_D);
      p.poly(GOWN, [[-1.6, 6.4], [1.6, 6.4], [1.1, 8.0], [-1.1, 8.0]]);
      p.rect(SKIN, -0.45, 7.8, 0.9, 0.9, 0.3);
      for (const x of [-1.0, -0.5, 0, 0.5, 1.0]) p.rect(GOLD, x - 0.06, 6.9, 0.12, 0.34, 0.04, 'print');
    } },
    { name: 'crown', half: 6.4, h: 13.6, z: 0.7, pivot: [0, 9.6], glow: (g) => {
      for (const [x, y] of [[-0.5, 11.2], [0.5, 11.2], [0, 12.2]]) gl(g, GEM, x, y, 0.18);
      gl(g, GEM, -0.6, 8.9, 0.1, 0.08); gl(g, GEM, 0.6, 8.9, 0.1, 0.08);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(GOWN_L, shard(0, 9.6, 2.6, 9, 0.2));
      p.poly(GOWN_D, shard(0, 9.6, 2.0, 9, 0.5), 'print');
      p.ell(SKIN, 0, 9.5, 1.2, 1.3);
      p.ell(VIOLET, 0, 10.4, 1.1, 0.9);
      p.poly(VIOLET, [[-1.1, 10.2], [-1.6, 8.6], [-1.0, 7.4], [-0.6, 8.8]]);
      p.poly(VIOLET, [[1.1, 10.2], [1.6, 8.6], [1.0, 7.4], [0.6, 8.8]]);
      p.rect(GOWN_L, -1.7, 10.2, 3.4, 0.5, 0.2);
      for (const [x, y] of [[-1.0, 11.0], [0, 11.6], [1.0, 11.0]]) p.poly(GOWN_L, [[x - 0.32, y], [x + 0.32, y], [x, y + 1.2]]);
      p.poly(GEM, [[-0.4, 12.8], [0.4, 12.8], [0, 13.4]], 'print');
      slitEye(g, ink, -0.5, 9.45, 0.24, 0.18, '#ff4a6a', -1, VIOLET); slitEye(g, ink, 0.5, 9.45, 0.24, 0.18, '#ff4a6a', 1, VIOLET);
      brow(g, ink, -0.5, 9.9, 0.7, -1, VIOLET, 0.07); brow(g, ink, 0.5, 9.9, 0.7, 1, VIOLET, 0.07);
      p.rect(LIP, -0.3, 8.7, 0.6, 0.22, 0.1);
      g.fillStyle = ink('#2a0a12', 'print'); D.poly(g, [[-0.4, 8.7], [0.4, 8.7], [0.0, 8.3]]);
      g.fillStyle = ink('#fff4e0', 'print'); fang(g, -0.3, 8.7, 0.08, 0.26, -1); fang(g, 0.3, 8.7, 0.08, 0.26, -1);
    } },
    { name: 'armL', half: 8.0, h: 8.6, z: 1.2, pivot: [-3.8, 6.8], glow: (g) => {
      gl(g, GEM, -6.6, 1.6, 0.4, 0.4);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(GOWN, [[-3.8, 6.8], [-2.6, 7.2], [-5.6, 4.6], [-7.2, 4.0], [-6.9, 3.4], [-4.8, 3.2], [-3.4, 5.4]]);
      p.rect(GOLD, -6.9, 3.2, 0.32, 0.9, 0.1);
      p.ell(GOLD, -6.8, 2.0, 1.6, 1.7);
      p.ell(GLASS, -6.8, 2.0, 1.3, 1.4);
      p.ell(GLASS_L, -6.9, 2.3, 0.5, 0.6, 'print');
    } },
    { name: 'armR', half: 8.0, h: 10.8, z: 1.2, pivot: [3.8, 6.8], glow: (g) => {
      gl(g, GEM, 6.8, 11.2, 0.2, 0.3);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(GOWN, [[3.8, 6.8], [5.6, 8.0], [6.6, 10.0], [6.2, 10.4], [4.9, 8.6], [3.2, 7.4]]);
      p.poly(GEM, [[6.4, 10.0], [7.0, 12.0], [6.2, 11.8], [5.6, 10.4]]);
      p.poly(GOWN_L, [[6.6, 10.4], [6.8, 11.4], [6.4, 11.2]], 'print');
    } },
  ];
}

// ============================================================================================================
// 5. spiderqueen: Nữ Hoàng Nhện Rừng. Thân người trên, bụng nhện có ngọc, tám chân gai, móng vuốt chitin.
// ============================================================================================================
function spiderqueenParts() {
  const CHITIN = '#2e2538', CHITIN_L = '#6c5a86', BELLY = '#4a3a63', BELLY_L = '#8a79a8', GEM = '#7ef0c2', GEM_D = '#2a8f72';
  const SKIN = '#e9dcd4', HAIR = '#15121c', GOLD = '#d8b04a', EYE = '#ff5a6a';
  return [
    { name: 'legs', half: 8.6, h: 6.8, z: -1.0, pivot: [0, 4.4], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      const legs = [
        [[0.9, 4.6], [3.2, 6.6], [5.8, 6.0], [7.6, 2.4], [7.8, 0.4]],
        [[0.7, 4.0], [3.6, 4.6], [6.2, 3.4], [7.8, 1.2], [8.0, 0.25]],
        [[0.5, 3.6], [2.2, 1.8], [4.4, 0.8], [5.6, 0.25]],
        [[0.9, 4.8], [2.8, 7.8], [4.6, 8.2], [6.2, 5.6], [6.6, 1.2]],
      ];
      for (const L of legs) {
        p.tube(CHITIN, L, L.map((_, i) => 0.5 - i * 0.09), 'layer');
        p.tube(CHITIN_L, L.map(([x, y]) => [-x, y]), L.map((_, i) => 0.5 - i * 0.09), 'print');
      }
      p.ell(CHITIN, 0, 4.2, 1.6, 1.0);                                                   // nối hai bên dưới bụng
    } },
    { name: 'abdomen', half: 4.6, h: 7.4, z: -0.2, pivot: [0, 3.4], glow: (g) => {
      gl(g, GEM, 0, 3.4, 0.9, 0.9);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(BELLY, 0, 3.8, 3.1, 2.8);
      p.ell(CHITIN, 0, 3.6, 3.2, 2.9, 'print');
      p.poly(CHITIN, [[-0.8, 1.6], [0.8, 1.6], [0, 0.3]]);
      p.poly(BELLY_L, [[-1.2, 4.2], [0, 5.6], [1.2, 4.2], [0, 2.9]], 'print');
      p.ell(GEM_D, 0, 3.4, 1.2, 1.2);
      p.ell(GEM, 0, 3.4, 0.9, 0.9, 'print');
      for (const y of [1.8, 2.6]) p.rect(CHITIN, -2.6, y, 5.2, 0.16, 0.08, 'print');
      g.fillStyle = ink(CHITIN); for (const s of SIDES) spike(g, s * 2.6, 3.4, s * 2.6, 2.4, s * 4.2, 2.0);
    } },
    { name: 'torso', half: 4.8, h: 12.4, z: 0.4, pivot: [0, 0], glow: (g) => {
      for (const [x, y] of [[-0.5, 11.0], [0.5, 11.0], [-0.85, 10.7], [0.85, 10.7], [-0.3, 11.4], [0.3, 11.4]]) gl(g, EYE, x, y, 0.13);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(BELLY, [[-2.2, 5.6], [2.2, 5.6], [2.8, 7.8], [2.0, 9.0], [-2.0, 9.0], [-2.8, 7.8]]);
      p.rect(GOLD, -2.6, 6.2, 5.2, 0.25, 0.1);
      p.ell(GEM, 0, 6.3, 0.4, 0.4);
      p.rect(SKIN, -0.6, 8.6, 1.2, 0.8, 0.3);
      p.ell(SKIN, 0, 10.4, 1.5, 1.6);
      p.poly(HAIR, [[-1.1, 10.8], [-2.6, 9.6], [-3.0, 6.8], [-2.0, 7.0], [-1.4, 9.2]]);
      p.poly(HAIR, [[1.1, 10.8], [2.6, 9.6], [3.0, 6.8], [2.0, 7.0], [1.4, 9.2]]);
      p.poly(HAIR, [[-1.0, 11.2], [0, 10.6], [1.0, 11.2], [0.8, 12.0], [0, 11.6], [-0.8, 12.0]]);
      p.poly(GOLD, [[-1.1, 11.2], [-1.4, 12.2], [-0.6, 11.6]]);
      p.poly(GOLD, [[1.1, 11.2], [1.4, 12.2], [0.6, 11.6]]);
      p.poly(GOLD, [[-0.4, 11.5], [0, 12.6], [0.4, 11.5]]);
      slitEye(g, ink, -0.5, 11.0, 0.17, 0.13, '#ff5a6a', -1, '#0b1a1c'); slitEye(g, ink, 0.5, 11.0, 0.17, 0.13, '#ff5a6a', 1, '#0b1a1c');
      for (const [x, y] of [[-0.85, 10.7], [0.85, 10.7], [-0.3, 11.4], [0.3, 11.4]]) p.ell('#0b1a1c', x, y, 0.13, 0.13, 'print');
      p.tube('#8a3a4a', [[-0.7, 9.3], [0, 9.0], [0.7, 9.3]], [0.07, 0.07, 0.07], 'print');   // nụ cười nhếch
      p.poly('#f4f0e4', [[-0.52, 9.12], [-0.44, 8.7], [-0.36, 9.12]], 'print');             // nanh
      p.poly('#f4f0e4', [[0.36, 9.12], [0.44, 8.7], [0.52, 9.12]], 'print');
    } },
    ...SIDES.map((s) => ({ name: s < 0 ? 'armL' : 'armR', half: 8.4, h: 9.0, z: 1.1, pivot: [s * 2.2, 8.0], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.tube(CHITIN, [[s * 2.2, 8.0], [s * 4.2, 6.4], [s * 5.4, 4.2], [s * 6.2, 2.4]], [0.56, 0.4, 0.3, 0.14]);
      p.poly(CHITIN, [[s * 6.2, 2.4], [s * 7.4, 1.0], [s * 6.8, 0.9], [s * 5.6, 2.0]]);
      p.poly(CHITIN_L, [[s * 7.4, 1.0], [s * 7.6, 1.2], [s * 6.9, 1.3]], 'print');
      p.tube(CHITIN_L, [[s * 3.0, 7.4], [s * 4.4, 5.2]], [0.12, 0.1], 'print');
    } })),
  ];
}

// ============================================================================================================
// 6. frosttitan: Người Băng Cổ Đại. Thân băng có lõi sáng, sừng pha lê, hai nắm đấm băng, mắt xanh.
// ============================================================================================================
function frosttitanParts() {
  const ICE = '#a9d9ee', ICE_D = '#5b8fb4', ICE_L = '#eaf8ff', BODY = '#c5e6f4', BODY_D = '#7fb4d6', CORE = '#9fe8ff', CRACK = '#3d6f94', SNOW = '#f7fcff';
  return [
    { name: 'spires', half: 7.4, h: 12.8, z: -1.3, glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(ICE_D, 0, 7.4, 4.4, 3.6);
      for (const s of SIDES) {
        p.poly(ICE, [[s * 3.2, 7.0], [s * 5.4, 10.4], [s * 6.6, 12.8], [s * 4.8, 9.6], [s * 4.8, 7.2], [s * 4.0, 4.4]]);
        p.poly(ICE_L, [[s * 4.6, 6.0], [s * 5.4, 10.4], [s * 6.2, 12.2], [s * 5.4, 6.8]], 'print');
        p.poly(ICE, [[s * 1.8, 10.2], [s * 2.6, 12.4], [s * 1.2, 11.0]]);
      }
    } },
    { name: 'shards', half: 6.4, h: 12.6, z: -0.7, glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      for (const s of SIDES) {
        p.poly(ICE_D, [[s * 2.2, 8.6], [s * 4.6, 11.8], [s * 3.6, 7.0]]);
        p.poly(ICE_D, [[s * 3.0, 6.4], [s * 5.6, 6.8], [s * 3.4, 4.6]]);
      }
      p.poly(ICE_D, [[-3.2, 6.2], [3.2, 6.2], [2.4, 9.2], [-2.4, 9.2]]);                 // lõi nối các gai
    } },
    { name: 'chest', half: 3.6, h: 9.0, z: 0.5, pivot: [0, 0], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(ICE, [[-2.6, 8.0], [2.6, 8.0], [1.9, 4.8], [0, 3.9], [-1.9, 4.8]]);   // mảnh giáp băng trước ngực
      p.poly(ICE_L, [[-0.8, 7.6], [0.8, 7.6], [0.5, 5.4], [-0.5, 5.4]], 'print');
      for (const [x, y] of [[-1.6, 6.8], [1.6, 6.8], [0, 5.0]]) p.ell(ICE_D, x, y, 0.12, 0.12, 'print');
    } },
    { name: 'body', half: 5.0, h: 10.0, z: 0, pivot: [0, 0], glow: (g) => {
      gl(g, CORE, 0, 6.2, 1.1, 1.3); gl(g, '#f4feff', 0, 6.2, 0.5, 0.6);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(BODY, [[-3.4, 3.2], [-3.9, 5.4], [-3.0, 8.2], [-1.8, 9.2], [1.8, 9.2], [3.0, 8.2], [3.9, 5.4], [3.4, 3.2], [1.2, 2.8], [-1.2, 2.8]]);
      p.poly(BODY_D, [[-3.9, 5.4], [-3.0, 8.2], [-1.8, 9.2], [-1.4, 7.2], [-2.6, 5.0]]);
      p.poly(ICE_L, [[1.6, 8.2], [3.0, 8.2], [3.9, 5.4], [2.2, 6.0]], 'print');
      p.ell(CORE, 0, 6.2, 1.1, 1.3); p.ell('#f4feff', 0, 6.2, 0.5, 0.6, 'print');
      p.tube(CRACK, [[-2.4, 3.6], [-1.6, 5.0], [-2.6, 6.8]], [0.1, 0.1, 0.1], 'print');
      p.tube(CRACK, [[2.6, 4.0], [1.8, 5.6], [2.4, 7.2]], [0.1, 0.1, 0.1], 'print');
    } },
    { name: 'legs', half: 5.2, h: 4.6, z: -0.2, glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      for (const s of SIDES) {
        p.poly(BODY_D, [[s * 3.0, 3.6], [s * 3.8, 0.8], [s * 2.8, 0.2], [s * 1.2, 0.2], [s * 0.4, 3.6]]);
        p.poly(ICE, [[s * 3.8, 1.4], [s * 4.6, 0.2], [s * 2.8, 0.2]]);
        p.ell(SNOW, s * 3.2, 0.9, 1.6, 0.6, 'print');
        crack(g, ink, [[s * 2.6, 2.6], [s * 1.9, 1.8], [s * 2.4, 0.9]], 0.05, CRACK);
      }
      p.poly(BODY_D, [[-0.9, 3.9], [0.9, 3.9], [0.9, 3.0], [-0.9, 3.0]]);                // nối hai chân (một thẻ liền)
    } },
    { name: 'head', half: 3.8, h: 13.2, z: 0.8, pivot: [0, 9.8], glow: (g) => {
      gl(g, '#7be6ff', -0.8, 11.0, 0.34, 0.24); gl(g, '#7be6ff', 0.8, 11.0, 0.34, 0.24);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(BODY, [[-1.8, 9.6], [-2.2, 11.4], [-1.0, 12.2], [1.0, 12.2], [2.2, 11.4], [1.8, 9.6]]);
      for (const s of SIDES) {
        p.poly(ICE, [[s * 1.4, 11.2], [s * 2.0, 11.6], [s * 3.6, 12.8], [s * 3.2, 13.0], [s * 1.6, 12.1]]);
        p.poly(ICE_D, [[s * 2.0, 11.6], [s * 2.8, 12.4], [s * 2.2, 11.8]], 'print');
      }
      p.poly(ICE_D, [[-2.4, 11.2], [2.4, 11.2], [1.6, 10.6], [-1.6, 10.6]]);
      p.poly(ICE_D, [[-1.6, 11.5], [-0.1, 11.2], [-0.2, 11.0], [-1.6, 11.2]], 'print');   // lông mày nhíu
      p.poly(ICE_D, [[1.6, 11.5], [0.1, 11.2], [0.2, 11.0], [1.6, 11.2]], 'print');
      p.tube(CRACK, [[-0.9, 9.9], [0, 10.1], [0.9, 9.9]], [0.07, 0.07, 0.07], 'print');   // miệng mím chặt
      slitEye(g, ink, -0.8, 11.0, 0.3, 0.2, '#7be6ff', -1, '#0e2a3c'); slitEye(g, ink, 0.8, 11.0, 0.3, 0.2, '#7be6ff', 1, '#0e2a3c');
      for (const x of [-1.0, -0.4, 0.2, 0.8]) p.poly(ICE_L, [[x - 0.2, 9.8], [x + 0.2, 9.8], [x, 8.8]]);
      p.rect(CRACK, -0.5, 10.0, 1.0, 0.1, 0.05, 'print');
    } },
    ...SIDES.map((s) => ({ name: s < 0 ? 'armL' : 'armR', half: 7.8, h: 9.2, z: 1.1, pivot: [s * 3.3, 8.2], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.tube(BODY, [[s * 3.3, 8.2], [s * 5.4, 6.4], [s * 6.4, 4.0], [s * 6.6, 2.4]], [0.9, 0.7, 0.6, 0.55]);
      p.ell(ICE, s * 6.6, 1.6, 1.1, 1.0);
      g.fillStyle = ink(ICE_D); spike(g, s * 4.6, 6.6, s * 5.8, 5.6, s * 6.2, 8.2);
      p.poly(ICE_L, [[s * 5.8, 2.6], [s * 7.6, 3.0], [s * 6.6, 3.6]], 'print');
      p.poly(ICE, [[s * 6.2, 0.8], [s * 6.6, 0.1], [s * 7.0, 0.8]]);
      p.poly(ICE, [[s * 7.4, 1.4], [s * 7.9, 2.2], [s * 7.4, 2.4]]);
    } })),
  ];
}

// ============================================================================================================
// 7. idolcolossus: Thần Tượng Nứt. Tượng đá khổng lồ trên bệ vỡ, mặt nứt một bên, một mắt hổ phách, tay cầm trượng gãy.
// ============================================================================================================
function idolParts() {
  const STONE = '#b8ad9c', STONE_D = '#7d7363', STONE_L = '#d9d0bd', PLINTH = '#8e8576', PLINTH_D = '#5f5649', GOLD = '#c9a24a', AMBER = '#ffb23a', DARK = '#2b2520';
  return [
    { name: 'plinth', half: 6.4, h: 3.2, z: -0.8, glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.rect(PLINTH_D, -6.2, 0, 12.4, 1.2, 0.1);
      p.rect(PLINTH, -5.2, 1.0, 10.4, 1.2, 0.1);
      p.rect(PLINTH_D, -4.2, 2.1, 8.4, 0.8, 0.1, 'print');
      for (const [x, y, w, h] of [[-5.6, 0.8, 1.2, 0.8], [4.6, 0.8, 1.1, 1.0], [-3.0, 2.4, 0.6, 0.6]]) p.poly(PLINTH_D, [[x, y], [x + w, y], [x + w * 0.8, y + h], [x + w * 0.2, y + h * 0.9]]);
    } },
    { name: 'robe', half: 5.0, h: 10.2, z: 0, pivot: [0, 0], glow: (g) => {
      gl(g, AMBER, 0.6, 5.2, 0.15, 1.9); gl(g, AMBER, -1.8, 3.4, 0.12, 1.1);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(STONE, [[-4.4, 1.4], [4.4, 1.4], [4.2, 5.6], [4.9, 7.4], [3.8, 9.2], [-3.8, 9.2], [-4.9, 7.4], [-4.2, 5.6]]);   // vai và áo nhô ra
      p.poly(STONE_D, [[-4.4, 1.4], [-2.4, 1.4], [-2.6, 6.0], [-4.0, 6.2]]);
      for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) p.rect(STONE_D, x - 0.05, 2.0, 0.1, 6.6, 0.04, 'print');
      p.rect(GOLD, -3.6, 5.6, 7.2, 0.5, 0.1);
      p.ell(GOLD, 0, 5.9, 0.4, 0.4, 'print');
      for (const x of [-3.2, 3.2]) p.poly(STONE_L, [[x - 0.5, 9.0], [x + 0.5, 9.0], [x, 6.4]], 'print');   // nếp áo hai bên vai
      p.tube(STONE_D, [[-1.0, 8.6], [0.4, 5.2], [-0.2, 1.8]], [0.12, 0.1, 0.1], 'print');
      p.tube(AMBER, [[0.6, 9.0], [1.0, 4.0], [0.2, 1.6]], [0.1, 0.12, 0.1], 'print');
      crack(g, ink, [[-2.8, 8.4], [-2.0, 7.0], [-2.6, 5.4]], 0.05, STONE_D);
    } },
    { name: 'head', half: 3.8, h: 13.2, z: 0.6, pivot: [0, 9.6], glow: (g) => {
      gl(g, AMBER, -0.7, 10.8, 0.36, 0.26); gl(g, AMBER, 0.2, 12.2, 0.1, 0.5);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(STONE, 0, 10.6, 2.3, 2.3);                                                       // đầu to hơn để đọc được mặt
      p.rect(STONE_L, -1.8, 10.2, 3.6, 0.3, 0.1, 'print');
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.18 + i * 0.12);
        const bx = Math.cos(a) * 2.2, by = 10.6 + Math.sin(a) * 2.3;
        p.poly(GOLD, [[bx - 0.32, by], [bx + 0.32, by], [Math.cos(a) * 3.3, 10.6 + Math.sin(a) * 3.3]]);
      }
      slitEye(g, ink, -0.7, 10.8, 0.3, 0.22, AMBER, -1, STONE_D); p.ell(DARK, 0.7, 10.8, 0.36, 0.26, 'print');
      p.poly(STONE_D, [[-0.4, 9.6], [0.2, 9.8], [0.0, 9.6], [0.6, 9.2], [0.2, 9.0]], 'print');
      p.rect(STONE_D, -0.9, 9.2, 1.8, 0.2, 0.08, 'print');
      g.fillStyle = ink(STONE_L, 'print'); for (const x of [-0.6, -0.2, 0.2, 0.6]) fang(g, x, 9.2, 0.12, 0.34, -1);
      p.poly(STONE_D, [[-1.6, 11.3], [-0.2, 11.0], [-0.2, 11.2], [-1.6, 11.5]], 'print');   // mày nặng
      p.poly(STONE_D, [[0.2, 11.0], [1.6, 11.3], [1.6, 11.5], [0.2, 11.2]], 'print');
      p.poly(STONE_D, [[0.2, 12.2], [0.5, 11.6], [0.1, 11.2], [0.7, 10.4], [1.4, 9.2], [1.0, 9.1], [0.4, 10.2], [-0.1, 10.8], [0.2, 11.3], [-0.2, 11.9]], 'print');
    } },
    { name: 'armR', half: 6.6, h: 11.2, z: 1.0, pivot: [3.2, 8.0], glow: (g) => {
      gl(g, AMBER, 5.8, 9.0, 0.12, 0.12);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.tube(STONE, [[3.2, 8.0], [4.6, 10.2], [5.2, 12.0]], [0.8, 0.6, 0.5]);
      p.tube(GOLD, [[5.4, 12.2], [5.8, 6.0], [6.0, 1.4]], [0.3, 0.28, 0.26]);
      p.ell(STONE, 5.2, 12.0, 0.55, 0.5);
      p.poly(STONE_L, [[5.2, 12.4], [5.8, 13.0], [6.4, 12.2], [5.8, 11.9]], 'print');
      p.poly(STONE, [[4.7, 12.6], [5.1, 13.2], [5.5, 12.8]]);
    } },
    { name: 'armL', half: 6.2, h: 9.0, z: 1.1, pivot: [-3.2, 8.0], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.tube(STONE, [[-3.2, 8.0], [-2.2, 6.4], [1.8, 6.2]], [0.8, 0.7, 0.6]);
      p.ell(STONE_L, 2.2, 6.2, 0.6, 0.55);
      for (const y of [5.6, 6.4]) p.rect(STONE_D, 1.4, y, 0.12, 0.6, 0.04, 'print');
    } },
  ];
}

// ============================================================================================================
// 8. magmaking: Vua Dung Nham. Thân đá bazan nứt, lõi dung nham trong ngực, sừng đen, nắm đấm nóng chảy.
// ============================================================================================================
function magmaParts() {
  const BASALT = '#3a2f2c', BASALT_L = '#5c4a44', BASALT_D = '#241d1b', LAVA = '#ff7a2a', LAVA_L = '#ffd27a', HORN = '#1f1917';
  return [
    { name: 'legs', half: 4.6, h: 3.8, z: -0.2, glow: (g) => {
      for (const s of SIDES) { gl(g, LAVA, s * 2.4, 1.6, 0.14, 0.7); gl(g, LAVA, s * 2.0, 0.6, 0.12, 0.2); }
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      for (const s of SIDES) {
        p.rect(BASALT_D, s * 3.0 - 1.2, 0.2, 2.4, 3.4, 0.5);
        p.poly(BASALT_L, [[s * 3.0 - 1.2, 0.2], [s * 3.0 + 0.2, 0.2], [s * 3.0 + 0.2, 2.4], [s * 3.0 - 1.2, 3.2]], 'print');
      }
      p.rect(BASALT_D, -2.0, 1.2, 4.0, 2.2, 0.4);                                         // dải nối hai chân
    } },
    { name: 'body', half: 5.8, h: 9.8, z: 0, pivot: [0, 2.2], glow: (g) => {
      gl(g, LAVA, 0, 5.8, 1.4, 1.6); gl(g, LAVA_L, 0, 5.8, 0.7, 0.8);
      gl(g, LAVA, -2.6, 5.2, 0.14, 0.9); gl(g, LAVA, 2.4, 7.2, 0.14, 0.9);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(BASALT, [[-4.6, 2.6], [-5.4, 5.8], [-4.2, 8.8], [-2.2, 9.6], [2.2, 9.6], [4.2, 8.8], [5.4, 5.8], [4.6, 2.6], [2.6, 2.2], [-2.6, 2.2]]);
      p.poly(BASALT_D, [[-5.4, 5.8], [-4.2, 8.8], [-2.2, 9.6], [-2.6, 6.8], [-4.2, 4.8]]);
      p.ell(LAVA, 0, 5.8, 1.4, 1.6, 'print'); p.ell(LAVA_L, 0, 5.8, 0.7, 0.8, 'print');
      p.tube(LAVA, [[-2.6, 5.2], [-2.0, 3.2], [-2.8, 2.6]], [0.14, 0.12, 0.1], 'print');
      p.tube(LAVA, [[2.4, 7.2], [3.0, 5.6], [2.2, 4.2]], [0.14, 0.12, 0.1], 'print');
      p.tube(BASALT_L, [[-1.4, 9.0], [0.2, 7.6], [-0.2, 4.6]], [0.12, 0.1, 0.1], 'print');
      p.poly(BASALT_L, [[-3.0, 8.0], [-2.6, 9.1], [-1.8, 8.4]], 'print');
      g.fillStyle = ink(BASALT_D); spike(g, -4.4, 8.4, -3.6, 9.0, -5.2, 9.6); spike(g, 3.6, 9.0, 4.4, 8.4, 5.2, 9.6);
    } },
    { name: 'head', half: 5.2, h: 13.0, z: 0.8, pivot: [0, 9.2], glow: (g) => {
      gl(g, LAVA, -0.8, 10.9, 0.5, 0.32); gl(g, LAVA, 0.8, 10.9, 0.5, 0.32);
      gl(g, LAVA_L, 0, 8.8, 1.2, 0.2);
      gl(g, LAVA, -3.8, 12.4, 0.2, 0.2); gl(g, LAVA, 3.8, 12.4, 0.2, 0.2);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(BASALT, 0, 10.6, 2.0, 1.9);
      p.poly(HORN, [[-1.6, 11.6], [-3.6, 12.8], [-4.4, 12.4], [-3.0, 11.0], [-1.7, 10.4]]);
      p.poly(HORN, [[1.6, 11.6], [3.6, 12.8], [4.4, 12.4], [3.0, 11.0], [1.7, 10.4]]);
      slitEye(g, ink, -0.8, 10.9, 0.5, 0.32, LAVA, -1, HORN); slitEye(g, ink, 0.8, 10.9, 0.5, 0.32, LAVA, 1, HORN);
      brow(g, ink, -0.8, 11.5, 0.8, -1, HORN, 0.1); brow(g, ink, 0.8, 11.5, 0.8, 1, HORN, 0.1);
      p.poly(BASALT, [[-1.5, 9.4], [1.5, 9.4], [1.1, 8.3], [-1.1, 8.3]]);
      for (const x of [-1.0, -0.4, 0.2, 0.8]) p.poly(LAVA_L, [[x - 0.2, 9.4], [x + 0.2, 9.4], [x, 8.7]], 'print');
      p.tube(BASALT_L, [[-0.4, 12.3], [0.2, 11.4], [-0.2, 10.0]], [0.1, 0.1, 0.1], 'print');
    } },
    ...SIDES.map((s) => ({ name: s < 0 ? 'armL' : 'armR', half: 8.0, h: 10.0, z: 1.1, pivot: [s * 4.4, 7.0], glow: (g) => {
      gl(g, LAVA, s * 6.9, 2.0, 0.7, 0.7); gl(g, LAVA_L, s * 6.9, 2.0, 0.3, 0.3);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.tube(BASALT, [[s * 4.4, 7.0], [s * 6.2, 5.0], [s * 6.8, 2.6]], [1.2, 1.0, 0.9]);
      p.ell(LAVA, s * 6.9, 2.0, 1.3, 1.2, 'print');
      p.ell(BASALT_D, s * 6.9, 2.0, 1.3, 1.2);
      p.ell(LAVA, s * 6.9, 2.0, 0.7, 0.7, 'print');
      p.poly(LAVA, [[s * 6.2, 0.8], [s * 6.5, 0.1], [s * 6.9, 0.7]], 'print');
      p.poly(BASALT_L, [[s * 4.0, 9.0], [s * 6.2, 9.6], [s * 4.6, 8.0]], 'print');
    } })),
  ];
}

// ============================================================================================================
// 9. gatelord: Vua Cổng Đóng. Giáp đen đứng trước cổng vòm có ánh vàng, mặt nạ mũ có khe mắt đỏ, xích nối cổng.
// ============================================================================================================
function gateParts() {
  const STONE = '#4d4a56', STONE_D = '#2e2b35', STONE_L = '#6e6a78', DOOR = '#2a2320', GOLD = '#e0b245', GOLD_D = '#9b7226', STEEL = '#5a6170', STEEL_D = '#2e333d', STEEL_L = '#8a92a4', RED = '#ff4a3a';
  return [
    { name: 'gate', half: 7.8, h: 12.6, z: -1.6, glow: (g) => {
      g.fillStyle = GOLD; g.beginPath(); g.moveTo(-2.4, 2.0); g.lineTo(2.4, 2.0); g.lineTo(2.4, 8.0); g.arc(0, 8.0, 2.4, 0, Math.PI, true); g.closePath(); g.fill();
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.rect(STONE, -6.8, 0, 13.6, 12.2, 0.2);
      p.rect(STONE_D, -6.8, 0, 1.8, 12.2, 0.2); p.rect(STONE_D, 5.0, 0, 1.8, 12.2, 0.2);
      p.rect(STONE_L, -4.4, 10.8, 8.8, 0.8, 0.2, 'print');
      p.rect(DOOR, -2.6, 0, 5.2, 2.0);
      p.poly(DOOR, [[-2.6, 2.0], [-2.6, 8.0], [-2.4, 8.6], [-1.6, 9.8], [0, 10.3], [1.6, 9.8], [2.4, 8.6], [2.6, 8.0], [2.6, 2.0]]);
      p.poly(GOLD_D, [[-2.6, 2.0], [-2.6, 8.0], [-2.4, 8.6], [-2.0, 8.6], [-2.2, 8.0], [-2.2, 2.0]], 'print');
      p.poly(GOLD_D, [[2.6, 2.0], [2.6, 8.0], [2.4, 8.6], [2.0, 8.6], [2.2, 8.0], [2.2, 2.0]], 'print');
      for (let i = 0; i < 4; i++) p.rect(STONE_D, -6.8 + 0.7 + i * 0.6, 0.5 + i * 2.4, 0.2, 1.0, 0.04, 'print');
    } },
    { name: 'body', half: 5.0, h: 10.8, z: 0, pivot: [0, 2.2], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      const BR = '#9c8a62', BR_D = '#5e5238', BR_L = '#cdb98e';   // đồng cũ: tách khỏi cổng đá tối phía sau
      p.poly(BR, [[-2.6, 1.4], [-3.4, 2.8], [-4.0, 4.6], [-4.2, 6.4], [-3.8, 8.0], [-2.8, 9.4], [-1.4, 9.9], [1.4, 9.9], [2.8, 9.4], [3.8, 8.0], [4.2, 6.4], [4.0, 4.6], [3.4, 2.8], [2.6, 1.4], [0, 1.0]]);
      p.poly(BR_D, [[-4.2, 6.4], [-3.8, 8.0], [-2.8, 9.4], [-2.2, 8.6], [-3.0, 7.0], [-3.4, 5.2]]);
      p.poly(BR_L, [[-1.0, 9.2], [1.0, 9.2], [1.6, 7.2], [0.0, 6.6], [-1.6, 7.2]], 'print');
      p.poly(BR_D, [[-3.8, 2.4], [3.8, 2.4], [3.2, 0.9], [-3.2, 0.9]]);
      for (const y of [3.2, 4.4]) p.rect(BR_D, -3.6, y, 7.2, 0.14, 0.05, 'print');
      for (const [x, y] of [[-2.8, 8.2], [2.8, 8.2], [-3.2, 4.8], [3.2, 4.8]]) p.ell(BR_L, x, y, 0.16, 0.16, 'print');
      p.ell(GOLD, 0, 6.2, 1.0, 1.1); p.ell(DOOR, 0, 6.2, 0.6, 0.7, 'print');
      p.ell(BR_L, 0, 6.2, 1.2, 1.3, 'print');
      p.rect(STEEL_L, -2.0, 1.6, 1.6, 0.8, 0.2); p.rect(STEEL_L, 0.4, 1.6, 1.6, 0.8, 0.2);
      p.rect(STEEL_D, -2.4, 0, 1.9, 2.2, 0.3); p.rect(STEEL_D, 0.5, 0, 1.9, 2.2, 0.3);
      crack(g, ink, [[-3.0, 6.0], [-2.2, 5.2], [-3.0, 4.2]], 0.05, '#2a2010');
      for (const s of SIDES) p.tube(STEEL, [[s * 1.4, 2.6], [s * 1.6, 1.2], [s * 1.6, 0.7]], [0.8, 0.7, 0.5]);
    } },
    { name: 'helm', half: 4.8, h: 13.4, z: 0.8, pivot: [0, 9.2], glow: (g) => {
      gl(g, RED, -1.0, 10.9, 0.5, 0.12); gl(g, RED, 1.0, 10.9, 0.5, 0.12);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(STEEL, [[-2.4, 9.2], [-2.6, 11.8], [-1.6, 12.6], [1.6, 12.6], [2.6, 11.8], [2.4, 9.2]]);
      p.poly(STEEL_L, [[-1.6, 12.6], [-0.6, 12.6], [-0.2, 11.2], [-1.2, 11.2]], 'print');
      for (const s of SIDES) {
        p.poly(STEEL_L, [[s * 2.4, 12.0], [s * 4.4, 13.0], [s * 3.8, 12.0], [s * 2.5, 11.2]]);
        p.poly(STEEL_D, [[s * 2.4, 12.0], [s * 3.2, 12.6], [s * 2.8, 11.8]], 'print');
      }
      p.rect(STEEL_D, -1.8, 10.8, 3.6, 0.5, 0.1);
      p.rect(RED, -1.4, 10.8, 1.0, 0.25, 0.08, 'print'); p.rect(RED, 0.4, 10.8, 1.0, 0.25, 0.08, 'print');
      for (const y of [9.8, 9.4]) p.rect(STEEL_D, -1.2, y, 2.4, 0.12, 0.04, 'print');
      brow(g, ink, -0.9, 11.4, 0.9, -1, STEEL_D, 0.12); brow(g, ink, 0.9, 11.4, 0.9, 1, STEEL_D, 0.12);
      fangRow(g, ink, -1.2, 1.2, 9.2, 0.45, 4, '#e8e4da', -1);
    } },
    ...SIDES.map((s) => ({ name: s < 0 ? 'armL' : 'armR', half: 6.4, h: 8.6, z: 1.1, pivot: [s * 4.2, 7.6], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(STEEL_L, s * 4.4, 8.4, 1.6, 1.1);
      p.poly(STEEL_D, [[s * 3.4, 9.2], [s * 4.8, 9.8], [s * 5.4, 8.6], [s * 4.0, 8.0]]);
      p.tube(STEEL, [[s * 4.2, 7.6], [s * 5.2, 5.4], [s * 4.4, 3.0]], [1.0, 0.9, 0.85]);
      p.ell(STEEL_D, s * 4.4, 2.8, 0.9, 0.8);
      p.tube(STEEL_L, [[s * 4.4, 2.2], [s * 5.4, 0.6]], [0.22, 0.22], 'print');
      if (s > 0) p.tube(STEEL_D, [[s * 4.6, 3.0], [s * 5.8, 4.8], [s * 6.2, 6.4]], [0.28, 0.2, 0.2]);
    } })),
  ];
}

// ============================================================================================================
// 10. eyeofnight: Nguyệt Nhãn. Con mắt khổng lồ lơ lửng trên bệ đá đổ nát, mi trên chớp, tơ dài rủ xuống.
// ============================================================================================================
function eyeParts() {
  const STONE = '#7d7591', STONE_D = '#4d4563', STONE_L = '#a59cbc', VEIL = '#2b1f44', VEIL_L = '#6a4fa0', SCLERA = '#e8e2f2', VEIN = '#b02a44',
    IRIS = '#8a1830', IRIS_L = '#ff5a7a', PUPIL = '#120a1c', LID = '#1c1430', LASH = '#0c0816';
  return [
    { name: 'ruin', half: 7.4, h: 2.8, z: -0.6, glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.rect(STONE_D, -6.8, 0, 13.6, 1.2, 0.2);
      for (const [x, h] of [[-6.2, 2.6], [5.0, 1.6]]) {
        p.rect(STONE, x, 1.0, 1.4, h, 0.1);
        p.poly(STONE_L, [[x, 1.0 + h], [x + 0.7, 1.0 + h + 0.7], [x + 1.4, 1.0 + h]], 'print');
      }
      p.rect(STONE, -4.6, 1.0, 1.2, 0.8, 0.1); p.rect(STONE, 3.6, 1.0, 1.2, 0.6, 0.1);
    } },
    { name: 'tendrils', half: 6.6, h: 8.6, z: -0.8, pivot: [0, 8.2], glow: (g) => {
      for (const s of [-1, 1]) gl(g, IRIS_L, s * 2.4, 5.2, 0.12, 0.12);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(VEIL, 0, 7.8, 4.6, 1.8);
      const T = [
        [[-4.4, 7.0], [-5.4, 4.8], [-4.2, 2.8], [-5.6, 1.1]],
        [[-2.0, 7.0], [-2.6, 4.4], [-1.2, 2.4], [-2.4, 0.9]],
        [[0.4, 7.0], [0.2, 4.0], [1.8, 2.2], [1.0, 0.8]],
        [[2.4, 7.0], [3.0, 4.4], [1.6, 2.4], [2.8, 0.9]],
        [[4.4, 7.0], [5.4, 4.8], [4.0, 2.8], [5.6, 1.1]],
      ];
      for (const L of T) p.tube(VEIL, L, [1.0, 0.8, 0.6, 0.2]);
      p.tube(VEIL_L, [[-4.0, 7.0], [-4.6, 4.6], [-3.6, 2.4]], [0.2, 0.14, 0.1], 'print');
      p.tube(VEIL_L, [[4.0, 7.0], [4.8, 4.6], [3.8, 2.6]], [0.2, 0.14, 0.1], 'print');
    } },
    { name: 'eye', half: 6.4, h: 12.8, z: 0, pivot: [0, 8.2], glow: (g) => {
      g.strokeStyle = IRIS_L; g.lineWidth = 0.14; g.beginPath(); g.arc(0, 8.2, 2.5, 0, Math.PI * 2); g.stroke();
      gl(g, '#ffffff', -0.5, 9.4, 0.16, 0.16);
    }, draw: (g, ink) => {
      const p = painter(g, ink);
      p.ell(SCLERA, 0, 8.2, 5.6, 3.6);
      p.ell(VEIN, 0, 8.2, 5.2, 3.2, 'print');
      p.ell(SCLERA, 0, 8.2, 4.8, 3.0, 'print');
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.3, s = Math.sign(Math.cos(a)) || 1;
        p.tube(VEIN, [[Math.cos(a) * 3.0, 8.2 + Math.sin(a) * 2.0], [Math.cos(a) * 4.6, 8.2 + Math.sin(a) * 2.8]], [0.06, 0.04], 'print');
      }
      p.ell(IRIS, 0, 8.2, 2.5, 2.5);
      p.ell(IRIS_L, 0, 8.2, 2.0, 2.0, 'print');
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        p.tube(IRIS, [[Math.cos(a) * 0.9, 8.2 + Math.sin(a) * 0.9], [Math.cos(a) * 2.2, 8.2 + Math.sin(a) * 2.2]], [0.08, 0.1], 'print');
      }
      p.ell(PUPIL, 0, 8.2, 0.8, 2.1);
      p.ell('#ffffff', -0.6, 9.4, 0.16, 0.16, 'print');
    } },
    { name: 'lid', half: 6.6, h: 12.8, z: 0.8, pivot: [-5.4, 8.2], glow: null, draw: (g, ink) => {
      const p = painter(g, ink);
      p.poly(LID, [[-6.0, 8.4], [-4.4, 10.6], [-1.6, 11.8], [1.6, 11.8], [4.4, 10.6], [6.0, 8.4], [0, 9.4]]);
      for (const x of [-4.0, -2.4, -0.8, 0.8, 2.4, 4.0]) p.poly(LASH, [[x - 0.22, 10.4 + Math.abs(x) * -0.12], [x + 0.22, 10.4], [x + 0.6, 11.8 + 0.2 - Math.abs(x) * 0.12]], 'print');
      g.fillStyle = ink(LID); for (const x of [-3.2, -1.0, 1.0, 3.2]) spike(g, x - 0.45, 11.0 + 0.2 * (1 - Math.abs(x) / 4), x + 0.45, 11.0 + 0.2 * (1 - Math.abs(x) / 4), x, 12.5);
    } },
  ];
}

// ============================================================================================================
// Bảng boss. blurb và tên song ngữ. biome: khóa vùng đất gợi ý (dùng theo src/biomes.js khi nó có).
// ============================================================================================================
const SPEC = {
  rootking: {
    parts: rootkingParts, size: 1.6, vi: { name: 'Vô Danh Căn Vương', title: 'Cây cổ thụ không tên', blurb: 'Gốc rễ của khu rừng đã chết, thức giấc giữa đêm khuya, ôm chặt lõi hổ phách trong lồng ngực.' },
    en: { name: 'The Nameless Rootking', title: 'The unnamed old tree', blurb: 'The root of a dead forest wakes at night and guards the amber core in its chest.' }, biome: 'forest',
    anim: (P, M, T) => {
      P.trunk.rotation.z = Math.sin(T * 0.8) * 0.012;
      P.crown.rotation.z = Math.sin(T * 0.55 + 1) * 0.02;
      P.armL.rotation.z = Math.sin(T * 0.6) * 0.05;
      P.armR.rotation.z = -Math.sin(T * 0.6 + 0.6) * 0.05;
      M.trunk.userData.setGlow?.(1.0 + 0.35 * Math.sin(T * 1.8));
    },
  },
  brineemperor: {
    parts: brineParts, size: 1.2, vi: { name: 'Uyên Hải Đế', title: 'Vua cua của những con tàu đắm', blurb: 'Con cua khổng lồ cõng trên lưng một con tàu gãy treo đầy chuông đồng. Mỗi lần chuông ngân, thủy triều lại kéo về.' },
    en: { name: 'The Brine Emperor', title: 'Crab lord of the sunken deck', blurb: 'A giant crab carrying a broken ship hung with bronze bells; each ring calls the tide back.' }, biome: 'coast',
    anim: (P, M, T) => {
      P.tail.rotation.z = Math.sin(T * 0.7) * 0.05;
      P.clawL.rotation.z = Math.sin(T * 1.0) * 0.06;
      P.clawR.rotation.z = -Math.sin(T * 1.0) * 0.06;
      P.body.rotation.x = Math.sin(T * 0.9) * 0.01;
      M.body.userData.setGlow?.(1.0 + 0.4 * Math.sin(T * 2.2));
    },
  },
  shadowmother: {
    parts: shadowmotherParts, size: 1.4, vi: { name: 'Bách Ảnh Mẫu', title: 'Người mẹ bên ao sen', blurb: 'Bóng của những đứa trẻ chết đuối đã kéo nàng lên khỏi mặt nước, và nàng dang tay ôm lấy cả trăm cái bóng ấy.' },
    en: { name: 'The Mother of a Hundred Shadows', title: 'The mother in the lotus pond', blurb: 'Shadows of drowned children pull her from the water, and she holds all hundred of them.' }, biome: 'marsh',
    anim: (P, M, T) => {
      P.body.rotation.z = Math.sin(T * 0.6) * 0.02;
      P.armL.rotation.z = Math.sin(T * 0.5) * 0.06;
      P.armR.rotation.z = -Math.sin(T * 0.5 + 0.8) * 0.06;
      M.body.userData.setGlow?.(0.9 + 0.5 * Math.sin(T * 1.4));
      M.shadows.userData.setGlow?.(0.6 + 0.4 * Math.sin(T * 1.1 + 2));
    },
  },
  mirrorqueen: {
    parts: mirrorqueenParts, size: 1.0, vi: { name: 'Toái Kính Hậu', title: 'Người canh bốn khung gương', blurb: 'Nàng nhìn thấy mọi bước đi của bạn trong gương. Mỗi khung gương vỡ là một lần bạn vấp ngã.' },
    en: { name: 'The Shattered Mirror Queen', title: 'Keeper of four mirror frames', blurb: 'She sees every step you take in the mirrors, and each cracked frame marks a failure.' }, biome: 'glass',
    anim: (P, M, T) => {
      P.armL.rotation.z = Math.sin(T * 0.7) * 0.035;
      P.armR.rotation.z = Math.sin(T * 0.9 + 1.2) * 0.05;
      P.crown.rotation.z = Math.sin(T * 0.5) * 0.015;
      M.mirrors.userData.setGlow?.(0.8 + 0.5 * Math.sin(T * 1.3));
      M.crown.userData.setGlow?.(0.8 + 0.4 * Math.sin(T * 2.0));
    },
  },
  spiderqueen: {
    parts: spiderqueenParts, size: 1.2, vi: { name: 'Lâm Chu Hậu', title: 'Mẹ của loài tám chân', blurb: 'Nửa người nửa nhện, nàng giăng tơ khắp tán rừng rồi lặng lẽ chờ kẻ lạc đường tự sa lưới.' },
    en: { name: 'The Forest Spider Queen', title: 'Mother of eight legs', blurb: 'Half woman and half spider, she spins her silk through the canopy and waits for travelers to walk in.' }, biome: 'jungle',
    anim: (P, M, T) => {
      P.legs.rotation.z = Math.sin(T * 0.8) * 0.02;
      P.abdomen.rotation.z = Math.sin(T * 0.9) * 0.03;
      P.armL.rotation.z = Math.sin(T * 0.7) * 0.05;
      P.armR.rotation.z = -Math.sin(T * 0.7 + 0.5) * 0.05;
      M.torso.userData.setGlow?.(1.0 + 0.5 * Math.sin(T * 2.6));
      M.abdomen.userData.setGlow?.(0.8 + 0.4 * Math.sin(T * 1.5));
    },
  },
  frosttitan: {
    parts: frosttitanParts, size: 1.8, vi: { name: 'Cổ Băng Cự Nhân', title: 'Pho tượng băng của núi tuyết', blurb: 'Gã khổng lồ đắp từ băng vạn năm. Mỗi lần gã thở ra hơi lạnh, lõi băng trong ngực lại sáng thêm một chút.' },
    en: { name: 'The Elder Frost Titan', title: 'Ice colossus of the high snows', blurb: 'A giant built from ten thousand years of ice; its frozen core brightens with each breath of cold.' }, biome: 'snow',
    anim: (P, M, T) => {
      P.body.rotation.x = Math.sin(T * 0.6) * 0.015;
      P.head.rotation.z = Math.sin(T * 0.45) * 0.02;
      P.armL.rotation.z = Math.sin(T * 0.5) * 0.04;
      P.armR.rotation.z = -Math.sin(T * 0.5 + 0.7) * 0.04;
      M.body.userData.setGlow?.(0.8 + 0.6 * Math.sin(T * 1.0));
      M.head.userData.setGlow?.(0.9 + 0.4 * Math.sin(T * 1.6));
    },
  },
  idolcolossus: {
    parts: idolParts, size: 1.6, vi: { name: 'Liệt Thần Tượng', title: 'Pho tượng thần nứt nửa mặt', blurb: 'Tượng thần ngồi giữa cao nguyên, nửa mặt đã nứt toác, chỉ còn một con mắt hổ phách vẫn đăm đăm canh cổng.' },
    en: { name: 'The Cracked Colossus', title: 'The idol cracked in half', blurb: 'A god-statue on the plateau, half its face split open, with one amber eye still guarding the gate.' }, biome: 'plateau',
    anim: (P, M, T) => {
      P.armR.rotation.z = Math.sin(T * 0.5) * 0.05;
      P.head.rotation.z = Math.sin(T * 0.35) * 0.012;
      M.head.userData.setGlow?.(0.9 + 0.5 * Math.sin(T * 1.2));
      M.robe.userData.setGlow?.(0.6 + 0.4 * Math.sin(T * 0.8 + 1));
    },
  },
  magmaking: {
    parts: magmaParts, size: 1.6, vi: { name: 'Dung Nham Vương', title: 'Gã đá đang tan chảy', blurb: 'Thân bazan nứt ra từng mạch đỏ rực. Mỗi bước gã đi qua đều để lại một vệt dung nham trên mặt đất.' },
    en: { name: 'The Magma King', title: 'Basalt giant at boiling point', blurb: 'His basalt body splits into glowing seams, and each step leaves lava on the ground.' }, biome: 'volcano',
    anim: (P, M, T) => {
      P.body.rotation.x = Math.sin(T * 0.8) * 0.012;
      P.head.rotation.z = Math.sin(T * 0.5) * 0.015;
      P.armL.rotation.z = Math.sin(T * 0.6) * 0.05;
      P.armR.rotation.z = -Math.sin(T * 0.6 + 0.9) * 0.05;
      M.body.userData.setGlow?.(0.9 + 0.5 * Math.sin(T * 1.6));
      M.head.userData.setGlow?.(1.0 + 0.4 * Math.sin(T * 2.2));
    },
  },
  gatelord: {
    parts: gateParts, size: 1.4, vi: { name: 'Bế Môn Vương', title: 'Kẻ canh cánh cổng cuối cùng', blurb: 'Hắn đứng chắn trước cánh cổng ánh vàng, chẳng cho ai qua nếu không mang theo sợi xích của hắn.' },
    en: { name: 'The Gate Lord', title: 'Warden of the last gate', blurb: 'He stands before a golden gate and lets no one through without the chain he holds.' }, biome: 'peaks',
    anim: (P, M, T) => {
      P.body.rotation.x = Math.sin(T * 0.7) * 0.01;
      P.armL.rotation.z = Math.sin(T * 0.6) * 0.04;
      P.armR.rotation.z = -Math.sin(T * 0.6 + 0.5) * 0.04;
      M.gate.userData.setGlow?.(0.8 + 0.5 * Math.sin(T * 0.9));
      M.helm.userData.setGlow?.(0.9 + 0.5 * Math.sin(T * 1.8));
    },
  },
  eyeofnight: {
    parts: eyeParts, size: 1.0, vi: { name: 'Nguyệt Nhãn', title: 'Con mắt trên đảo trời', blurb: 'Giữa trời đêm, một con mắt khổng lồ mở ra. Tơ tím rủ xuống như những sợi rễ, và nó chưa từng chớp lấy một lần.' },
    en: { name: 'The Eye at Night\'s End', title: 'The eye above the sky-isle', blurb: 'A giant eye opens in the night sky, violet veils hanging from it like roots; it has never blinked.' }, biome: 'sky',
    anim: (P, M, T) => {
      P.eye.rotation.z = Math.sin(T * 0.4) * 0.03;
      P.tendrils.rotation.z = Math.sin(T * 0.7) * 0.04;
      const cyc = T % 6;
      P.lid.rotation.z = cyc > 5.6 ? -Math.sin(((cyc - 5.6) / 0.4) * Math.PI) * 0.5 : 0;
      M.eye.userData.setGlow?.(0.9 + 0.5 * Math.sin(T * 1.3));
    },
  },
};

export const BOSS_KEYS = ['rootking', 'brineemperor', 'shadowmother', 'mirrorqueen', 'spiderqueen', 'frosttitan', 'idolcolossus', 'magmaking', 'gatelord', 'eyeofnight'];
export const BOSS_INFO = Object.fromEntries(BOSS_KEYS.map((k) => {
  const s = SPEC[k];
  return [k, { vi: s.vi, en: s.en, biome: s.biome }];
}));

/**
 * Dựng một boss giấy. world: World (dùng world.card, mỗi thẻ là một mảnh giấy). k: hạt giống.
 * Trả về hinge (giống buildMonster): h.group đặt vị trí, h.set(1, delay) để bật lên, h.reset(0) để chơi lại.
 * h.update(dt) đã bọc hoạt hình: thở, lay động tay/đuôi/tơ, mắt và lõi phát sáng (userData.setGlow của thẻ).
 */
export function buildBoss(world, key, k = 0) {
  const s = SPEC[key];
  if (!s) throw new Error(`buildBoss: không có boss '${key}'`);
  const root = new THREE.Group();
  const P = {}, M = {};
  s.parts().forEach((part, i) => {
    const [pts, paint] = P2.drawnPiece(part.draw, { w: part.half * 2 + 2, h: part.h + 1.5, res: RES, name: part.name });   // hộp rộng hơn: không cắt nét ở mép
    const paintFn = part.glow ? (Q) => { paint(Q); Q.glow(part.glow); } : paint;
    const mesh = world.card(pts, paintFn, { back: 'mirror', seed: 1300 + 37 * k + i });
    M[part.name] = mesh;
    if (part.pivot) {
      const pv = new THREE.Group();
      pv.position.set(part.pivot[0], part.pivot[1], part.z);
      mesh.position.set(-part.pivot[0], -part.pivot[1], 0);
      pv.add(mesh); root.add(pv); P[part.name] = pv;
    } else {
      mesh.position.z = part.z; root.add(mesh); P[part.name] = mesh;
    }
  });
  const h = hinge(root, { at: new THREE.Vector3(0, 0, 0), open: 0, size: s.size ?? 1 });
  h.update(0);
  h.key = key;
  const base = h.update;
  let T = 0;
  h.update = (dt) => {
    T += dt;
    const p = base(dt);
    s.anim?.(P, M, T);
    return p;
  };
  return h;
}
