// 11 nhân vật giấy cắt (bản 8): con rối giấy nhiều lớp dựng bằng papercraft (makeCard), không dùng mô hình .glb.
// Mỗi nhân vật: đế tròn màu người chơi (colorHex), các lớp giấy ở độ sâu riêng (đuôi/cánh sau, thân, đầu, tóc, râu,
// mũ), tay và chân là pivot quay quanh trục z (đi bộ đung đưa ngược chân). Mặt in ở cả hai phía (back: 'mirror') nên đọc
// được từ camera dù mặt hướng -z.
// Toạ độ hình: gốc (0,0) ở giữa đáy (bàn chân), đơn vị ~ ô bàn cờ / 3.4, cao khoảng 2.6 (mũ pháp sư, tai cáo có thể cao hơn).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

const D = P2.draw2;
const sh = P2.shade;
const RES = 56;
const PXU = 52;
let PAPER = null;

/** Gọi một lần với world.paper (paperTextures) trước khi makeHero; hoặc truyền { paper } vào makeHero. */
export function setHeroPaper(paper) { PAPER = paper; }

// ---- helpers ----------------------------------------------------------------------------------------------------
const part = (id, R, Y, draw, o = {}) => ({ id, R, Y, draw, ...o });
const E = (g, ink, c, x, y, rx, ry, rot = 0) => { g.fillStyle = ink(c); D.ell(g, x, y, rx, ry, rot); };
const Q = (g, ink, c, x, y, w, h, r = 0) => { g.fillStyle = ink(c); D.rect(g, x, y, w, h, r); };
const G = (g, ink, c, pts) => { g.fillStyle = ink(c); D.poly(g, pts); };
const K = (g, ink, c, x, y, rx, ry) => { g.fillStyle = ink(c, 'print'); D.ell(g, x, y, rx, ry); };      // chi tiết in, không đổi đường cắt
const KQ = (g, ink, c, x, y, w, h) => { g.fillStyle = ink(c, 'print'); D.rect(g, x, y, w, h); };
const KP = (g, ink, c, pts) => { g.fillStyle = ink(c, 'print'); D.poly(g, pts); };
const KS = (g, ink, c, path, ws) => { g.fillStyle = ink(c, 'print'); D.poly(g, strip(path, ws)); };   // dải chi tiết in (dây cung): không đổi đường cắt
const mx = (pts) => pts.map(([x, y]) => [-x, y]);

// dải có độ rộng thay đổi dọc đường (cánh tay, đuôi, cành, cán vũ khí)
function strip(path, ws) {
  const L = [], R = [];
  path.forEach((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l, w = ws[i];
    L.push([p[0] + nx * w, p[1] + ny * w]); R.push([p[0] - nx * w, p[1] - ny * w]);
  });
  return L.concat(R.reverse());
}
const Ds = (g, ink, c, path, ws) => { g.fillStyle = ink(c); D.poly(g, strip(path, ws)); };
const arcPts = (cx, cy, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
// tay áo: dải từ vai xuống bàn tay, rồi bàn tay tròn
const arm = (g, ink, sleeve, skin, sh0, hand, w0 = 0.15, w1 = 0.13, hr = 0.1) => {
  Ds(g, ink, sleeve, [sh0, [(sh0[0] + hand[0]) / 2, (sh0[1] + hand[1]) / 2], hand], [w0, (w0 + w1) / 2, w1]);
  E(g, ink, skin, hand[0], hand[1], hr, hr * 1.05);
};
// hình đế: vòng tròn màu người chơi (xem makeHero)
const ring = (r = 0.62, n = 40) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r];
});

// ---- 1. Hobbit: người nhỏ, đầu to, chân ngắn bàn chân to, tóc xoăn, áo gilê màu người chơi --------------------------
function hobbit(c) {
  const SK = '#f0c59a', COAT = '#5f8a3a', TROU = '#7a5a2a', BOOT = '#5a3a20', HAIR = '#6b4a2b', CHEEK = '#e8806a';
  const legDraw = (s) => (g, ink) => { Q(g, ink, TROU, s < 0 ? -0.34 : 0.06, 0, 0.28, 0.6, 0.12); E(g, ink, BOOT, s * 0.22, 0.1, 0.2, 0.12); };
  return {
    pivots: { legL: [-0.2, 0.55, 0], legR: [0.2, 0.55, 0], armL: [-0.5, 1.3, 0.12], armR: [0.5, 1.3, 0.12] },
    parts: [
      part('legL', 0.55, 0.6, legDraw(-1), { pv: 'legL' }),
      part('legR', 0.55, 0.6, legDraw(1), { pv: 'legR' }),
      part('body', 0.62, 1.72, (g, ink) => {
        E(g, ink, COAT, 0, 1.05, 0.58, 0.56);
        G(g, ink, c, [[-0.36, 1.62], [0.36, 1.62], [0.31, 0.82], [-0.31, 0.82]]);       // gilê màu người chơi
        for (const y of [1.45, 1.22, 0.99]) K(g, ink, '#2a1a0c', 0, y, 0.035, 0.035);
        Q(g, ink, '#6b4a2b', -0.5, 0.78, 1.0, 0.1, 0.04);                                  // thắt lưng
      }, { z: 0 }),
      part('armL', 0.8, 1.4, (g, ink) => arm(g, ink, COAT, SK, [-0.5, 1.3], [-0.63, 0.74], 0.17, 0.14, 0.13), { pv: 'armL' }),
      part('armR', 0.9, 1.4, (g, ink) => {
        arm(g, ink, COAT, SK, [0.5, 1.3], [0.66, 0.74], 0.17, 0.14, 0.13);
        Ds(g, ink, '#8a5a2a', [[0.7, 0.45], [0.82, 1.2], [0.95, 2.02]], [0.035, 0.03, 0.025]);   // gậy đi đường
      }, { pv: 'armR' }),
      part('head', 0.74, 2.56, (g, ink) => {
        E(g, ink, SK, -0.5, 2.0, 0.13, 0.08, -0.3); E(g, ink, SK, 0.5, 2.0, 0.13, 0.08, 0.3);   // tai nhọn nhỏ
        E(g, ink, SK, 0, 1.98, 0.54, 0.52);
        E(g, ink, CHEEK, -0.3, 1.86, 0.1, 0.07); E(g, ink, CHEEK, 0.3, 1.86, 0.1, 0.07);
        K(g, ink, '#2a1a0c', -0.19, 2.02, 0.075, 0.085); K(g, ink, '#2a1a0c', 0.19, 2.02, 0.075, 0.085);
        K(g, ink, '#ffffff', -0.16, 2.05, 0.025, 0.025); K(g, ink, '#ffffff', 0.22, 2.05, 0.025, 0.025);
        KP(g, ink, '#7a4a2a', [[-0.06, 1.92], [0.06, 1.92], [0.0, 1.82]]);
        { const smile = arcPts(0, 1.9, 0.14, 25, 155, 8); g.fillStyle = ink('#7a3a2a', 'print'); D.poly(g, strip(smile, smile.map(() => 0.025))); }
      }, { z: 0.3 }),
      part('hair', 0.56, 2.7, (g, ink) => {
        E(g, ink, HAIR, -0.3, 2.44, 0.18, 0.16); E(g, ink, HAIR, 0, 2.52, 0.2, 0.18); E(g, ink, HAIR, 0.3, 2.44, 0.18, 0.16);
        E(g, ink, HAIR, -0.44, 2.2, 0.1, 0.14); E(g, ink, HAIR, 0.44, 2.2, 0.1, 0.14);
        G(g, ink, HAIR, [[-0.52, 2.2], [0.52, 2.2], [0.46, 2.32], [-0.46, 2.32]]);
      }, { z: 0.36 }),
    ],
  };
}

// ---- 2. Elf: cao, tai nhọn dài, tóc bạc, áo choàng sẫm đối với áo kem, cung lớn trên tay trái ----------------------------
function elf(c) {
  const SK = '#f1d6b6', COAT = '#1f4a45', TUNIC = '#c4e4d4', HAIR = '#e6ecf2', TRIM = '#e8c76a', BOW = '#eac07a', BOOT = '#2a2a2e';
  return {
    pivots: { legL: [-0.18, 1.02, 0], legR: [0.18, 1.02, 0], armL: [-0.4, 1.95, 0.14], armR: [0.4, 1.95, 0.14] },
    parts: [
      part('legL', 0.36, 1.1, (g, ink) => { Q(g, ink, '#3a4a3a', -0.3, 0, 0.22, 1.04, 0.08); Q(g, ink, BOOT, -0.31, 0, 0.24, 0.2, 0.06); }, { pv: 'legL' }),
      part('legR', 0.36, 1.1, (g, ink) => { Q(g, ink, '#3a4a3a', 0.08, 0, 0.22, 1.04, 0.08); Q(g, ink, BOOT, 0.07, 0, 0.24, 0.2, 0.06); }, { pv: 'legR' }),
      part('tunic', 0.62, 2.05, (g, ink) => {
        G(g, ink, TUNIC, [[-0.4, 1.0], [0.4, 1.0], [0.36, 2.02], [-0.36, 2.02]]);
        G(g, ink, COAT, [[-0.5, 2.0], [0.5, 2.0], [0.6, 0.46], [0.24, 0.62], [0, 0.4], [-0.24, 0.62], [-0.6, 0.46]]);
        G(g, ink, c, [[-0.46, 1.4], [0.46, 1.4], [0.46, 1.26], [-0.46, 1.26]]);          // dải màu người chơi
        for (let x = -0.4; x <= 0.4; x += 0.2) KQ(g, ink, TRIM, x - 0.02, 0.6, 0.04, 0.7);   // chỉ vàng trên áo
      }, { z: 0.02 }),
      part('armL', 1.3, 2.0, (g, ink) => {
        arm(g, ink, COAT, SK, [-0.4, 1.95], [-0.95, 1.2], 0.14, 0.12, 0.1);
        const bow = arcPts(-0.15, 1.2, 0.8, 130, 230, 18);                                      // cung lớn, bụng hướng ra ngoài, cầm ở cổ tay (dính với tay để không rời)
        Ds(g, ink, BOW, bow, bow.map(() => 0.05));
        const b0 = bow[0], b1 = bow[bow.length - 1];
        KS(g, ink, '#f4f0e4', [b0, [-0.9, 1.2], b1], [0.014, 0.014, 0.014]);                 // dây cung trắng
      }, { pv: 'armL' }),
      part('armR', 0.7, 1.9, (g, ink) => arm(g, ink, COAT, SK, [0.4, 1.95], [0.6, 1.2], 0.14, 0.12, 0.1), { pv: 'armR' }),
      part('hairBack', 0.46, 2.6, (g, ink) => {
        E(g, ink, HAIR, 0, 2.44, 0.36, 0.26);
        G(g, ink, HAIR, [[-0.34, 2.44], [0.34, 2.44], [0.4, 1.8], [0.24, 1.68], [-0.24, 1.68], [-0.4, 1.8]]);
      }, { z: -0.02 }),
      part('head', 0.82, 3.0, (g, ink) => {
        G(g, ink, SK, [[-0.2, 2.52], [-0.66, 2.98], [-0.22, 2.28]]); G(g, ink, SK, [[0.2, 2.52], [0.66, 2.98], [0.22, 2.28]]);   // tai nhọn dài, chĩa lên
        G(g, ink, '#e0a48a', [[-0.25, 2.5], [-0.56, 2.86], [-0.25, 2.36]]); G(g, ink, '#e0a48a', [[0.25, 2.5], [0.56, 2.86], [0.25, 2.36]]);
        E(g, ink, SK, 0, 2.3, 0.28, 0.31);
        G(g, ink, c, [[-0.29, 2.52], [0.29, 2.52], [0.29, 2.44], [-0.29, 2.44]]);            // vòng trán màu người chơi
        K(g, ink, '#1f2c4a', -0.1, 2.3, 0.055, 0.04); K(g, ink, '#1f2c4a', 0.1, 2.3, 0.055, 0.04);
        K(g, ink, '#ffffff', -0.088, 2.315, 0.016, 0.016); K(g, ink, '#ffffff', 0.112, 2.315, 0.016, 0.016);
        KQ(g, ink, '#a8735a', -0.05, 2.14, 0.1, 0.02);
      }, { z: 0.12 }),
      part('fringe', 0.3, 2.56, (g, ink) => { G(g, ink, HAIR, [[-0.27, 2.52], [0.27, 2.52], [0.2, 2.4], [0, 2.46], [-0.2, 2.38]]); }, { z: 0.2 }),
    ],
  };
}

// ---- 3. Người Lùn: thân vuông cao, mặt to, râu đỏ chia hai bím, mũ sắt có má, rìu lớn -----------------------------------
function dwarf(c) {
  const SK = '#e6b98f', LEATHER = '#6a3f22', STEEL = '#b4bcc6', STEEL_D = '#5e6772', BEARD = '#d0622e', BEARD_D = '#8a3218', BOOT = '#3a2a20', GOLD = '#e0b040';
  return {
    // chân nối tới thân (y 1.0) và hông là pivot ở y 1.0 (trước đây chân dừng ở y 0.6: hở một khoảng giữa chân và thân)
    pivots: { legL: [-0.3, 1.0, 0], legR: [0.3, 1.0, 0], armL: [-0.66, 1.72, 0.12], armR: [0.66, 1.72, 0.12] },
    parts: [
      part('legL', 0.58, 1.04, (g, ink) => { Q(g, ink, '#5a4030', -0.54, 0.3, 0.44, 0.78, 0.1); Q(g, ink, BOOT, -0.54, 0, 0.44, 0.34, 0.12); }, { pv: 'legL' }),
      part('legR', 0.58, 1.04, (g, ink) => { Q(g, ink, '#5a4030', 0.1, 0.3, 0.44, 0.78, 0.1); Q(g, ink, BOOT, 0.1, 0, 0.44, 0.34, 0.12); }, { pv: 'legR' }),
      part('torso', 0.7, 2.02, (g, ink) => {
        G(g, ink, LEATHER, [[-0.56, 2.0], [0.56, 2.0], [0.62, 1.0], [-0.62, 1.0]]);          // thân vuông, cao (không phải thanh ngang)
        Q(g, ink, STEEL_D, -0.64, 1.2, 1.28, 0.09);                                           // đai sắt
        G(g, ink, c, [[-0.5, 2.0], [-0.34, 2.0], [0.3, 1.02], [0.14, 1.0]]);                // dải màu người chơi chéo ngực
        for (const x of [-0.42, 0.42]) K(g, ink, STEEL, x, 1.24, 0.05, 0.05);
      }, { z: 0 }),
      part('armL', 1.0, 1.9, (g, ink) => arm(g, ink, LEATHER, SK, [-0.66, 1.72], [-0.8, 1.08], 0.2, 0.18, 0.15), { pv: 'armL' }),
      part('armR', 1.8, 3.1, (g, ink) => {
        arm(g, ink, LEATHER, SK, [0.66, 1.72], [0.8, 1.08], 0.2, 0.18, 0.15);
        Ds(g, ink, '#6a4426', [[0.82, 1.08], [0.94, 1.8], [0.98, 2.5]], [0.06, 0.055, 0.05]);   // cán rìu
        G(g, ink, STEEL, [[0.95, 2.34], [1.0, 2.66], [1.44, 2.98], [1.72, 2.72], [1.56, 2.3], [1.1, 2.2]]);   // lưỡi rìu lớn
        G(g, ink, STEEL_D, [[1.44, 2.98], [1.72, 2.72], [1.66, 2.66], [1.4, 2.9]]);          // cạnh tối
        K(g, ink, STEEL_D, 1.3, 2.6, 0.05, 0.05);
      }, { pv: 'armR' }),
      part('beard', 0.7, 2.2, (g, ink) => {
        G(g, ink, BEARD, [[-0.44, 2.08], [0.44, 2.08], [0.5, 1.72], [0.2, 1.52], [-0.2, 1.52], [-0.5, 1.72]]);   // khối râu dưới cằm
        for (const s of [-1, 1]) {                                                              // hai bím râu rủ xuống
          Ds(g, ink, BEARD, [[s * 0.26, 1.6], [s * 0.34, 1.3], [s * 0.24, 1.02]], [0.13, 0.12, 0.1]);
          for (const y of [1.44, 1.26]) K(g, ink, BEARD_D, s * 0.3, y, 0.1, 0.03);
          KQ(g, ink, GOLD, s * 0.24 - 0.06, 0.98, 0.12, 0.06);                                // dây buộc đuôi bím
        }
      }, { z: 0.14 }),
      part('head', 0.64, 2.56, (g, ink) => {
        E(g, ink, SK, 0, 2.12, 0.44, 0.42);                                                      // mặt tròn to hơn
        E(g, ink, SK, -0.44, 2.12, 0.08, 0.12); E(g, ink, SK, 0.44, 2.12, 0.08, 0.12);          // tai
        E(g, ink, '#d99a72', 0, 2.06, 0.11, 0.1);                                                // mũi
        K(g, ink, '#2a1a0c', -0.16, 2.22, 0.05, 0.06); K(g, ink, '#2a1a0c', 0.16, 2.22, 0.05, 0.06);
        KQ(g, ink, '#4a2a18', -0.28, 2.34, 0.2, 0.05); KQ(g, ink, '#4a2a18', 0.08, 2.34, 0.2, 0.05);
      }, { z: 0.3 }),
      part('helmet', 0.7, 3.0, (g, ink) => {
        E(g, ink, STEEL, 0, 2.7, 0.5, 0.3);                                                  // vòm mũ
        Q(g, ink, STEEL_D, -0.6, 2.4, 1.2, 0.09, 0.05);                                          // vành mũ
        Q(g, ink, STEEL_D, -0.58, 1.98, 0.14, 0.44, 0.05); Q(g, ink, STEEL_D, 0.44, 1.98, 0.14, 0.44, 0.05);   // má mũ
        G(g, ink, c, [[-0.12, 2.96], [0.12, 2.96], [0.14, 2.62], [-0.14, 2.62]]);                // lông mũ màu người chơi
      }, { z: 0.42 }),
    ],
  };
}

// ---- 4. Pháp sư: áo choàng dài, mũ nhọn, râu trắng, gậy có quả cầu sáng ---------------------------------------------
function wizard(c) {
  const SK = '#f1d2ae', ROBE = '#3e3a7a', ROBE_D = '#2a2658', HAT = '#2e2a66', GOLD = '#f2c85a', BEARD = '#f2efe6', WOOD = '#7a5a34';
  const star = (g, ink, x, y, r) => K(g, ink, GOLD, x, y, r, r);
  return {
    pivots: { legL: [-0.08, 1.02, 0], legR: [0.08, 1.02, 0], armL: [-0.34, 1.86, 0.12], armR: [0.34, 1.86, 0.12] },
    parts: [
      part('robeL', 0.56, 1.05, (g, ink) => { G(g, ink, ROBE_D, [[-0.4, 1.0], [-0.02, 1.0], [-0.02, 0.0], [-0.56, 0.0]]); }, { pv: 'legL' }),
      part('robeR', 0.56, 1.05, (g, ink) => { G(g, ink, ROBE_D, [[0.4, 1.0], [0.02, 1.0], [0.02, 0.0], [0.56, 0.0]]); }, { pv: 'legR' }),
      part('robe', 0.6, 2.0, (g, ink) => {
        G(g, ink, ROBE, [[-0.36, 1.0], [0.36, 1.0], [0.32, 1.9], [-0.32, 1.9]]);
        G(g, ink, ROBE, [[-0.5, 0.02], [0.5, 0.02], [0.38, 1.02], [-0.38, 1.02]]);
        Q(g, ink, c, -0.4, 1.0, 0.8, 0.12, 0.05);                                           // thắt lưng màu người chơi
        Q(g, ink, c, -0.5, 0.0, 1.0, 0.1, 0.03);                                            // viền gấu màu người chơi
        for (const [x, y] of [[-0.2, 1.6], [0.18, 1.45], [-0.1, 1.2], [0.22, 0.6], [-0.28, 0.4]]) star(g, ink, x, y, 0.035);
      }, { z: 0 }),
      part('armL', 0.8, 1.3, (g, ink) => {
        Ds(g, ink, ROBE, [[-0.34, 1.86], [-0.56, 1.5], [-0.7, 1.2]], [0.14, 0.2, 0.24]);
        E(g, ink, SK, -0.7, 1.16, 0.1, 0.09);
        Q(g, ink, c, -0.78, 1.3, 0.16, 0.08, 0.03);                                         // cổ tay áo màu người chơi
      }, { pv: 'armL' }),
      part('armR', 0.9, 2.94, (g, ink) => {
        Ds(g, ink, ROBE, [[0.34, 1.86], [0.56, 1.5], [0.72, 1.24]], [0.14, 0.2, 0.24]);
        E(g, ink, SK, 0.72, 1.2, 0.1, 0.09);
        Ds(g, ink, WOOD, [[0.74, 1.2], [0.86, 2.0], [0.9, 2.8]], [0.04, 0.035, 0.03]);    // gậy
        E(g, ink, '#ffd27a', 0.92, 2.9, 0.15, 0.15);
      }, { pv: 'armR', extra: (P) => P.glow((g) => { g.fillStyle = '#ffe07a'; g.beginPath(); g.arc(0.92, 2.9, 0.13, 0, Math.PI * 2); g.fill(); }) }),
      part('beard', 0.3, 2.1, (g, ink) => {
        G(g, ink, BEARD, [[-0.22, 2.04], [0.22, 2.04], [0.14, 1.26], [0, 1.02], [-0.14, 1.26]]);
        for (const y of [1.7, 1.45]) K(g, ink, '#9a9488', 0, y, 0.12, 0.02);
      }, { z: 0.14 }),
      part('head', 0.3, 2.26, (g, ink) => {
        E(g, ink, SK, 0, 1.98, 0.27, 0.3);
        K(g, ink, '#2a1a0c', -0.1, 2.0, 0.04, 0.04); K(g, ink, '#2a1a0c', 0.1, 2.0, 0.04, 0.04);
        KQ(g, ink, '#b8806a', -0.04, 1.86, 0.08, 0.02);
      }, { z: 0.25 }),
      part('hat', 0.62, 2.9, (g, ink) => {
        E(g, ink, HAT, 0, 2.2, 0.52, 0.1);
        G(g, ink, HAT, [[-0.42, 2.22], [0.42, 2.22], [0.08, 2.66], [0.26, 2.82], [0.12, 2.9], [-0.1, 2.62]]);
        Q(g, ink, c, -0.42, 2.2, 0.84, 0.08, 0.03);                                          // dải mũ màu người chơi
        for (const [x, y] of [[-0.22, 2.4], [0.18, 2.5], [-0.02, 2.6]]) star(g, ink, x, y, 0.045);
      }, { z: 0.36 }),
    ],
  };
}

// ---- 5. Orc: vai rộng, da xanh xám, răng nanh, gậy gỗ -----------------------------------------------------------------
function orc(c) {
  const SKIN = '#6e8a4a', SKIN_H = '#7aa05a', SKIN_D = '#4f6634', STEEL = '#7a7f88', LEATHER = '#3a2a1a', WOOD = '#5a3a22', TUSK = '#efe7d2';
  return {
    pivots: { legL: [-0.3, 1.02, 0], legR: [0.3, 1.02, 0], armL: [-0.9, 1.9, 0.12], armR: [0.9, 1.9, 0.12] },
    parts: [
      part('legL', 0.6, 1.1, (g, ink) => { Q(g, ink, SKIN_D, -0.56, 0.2, 0.5, 0.86, 0.14); Q(g, ink, LEATHER, -0.6, 0, 0.56, 0.24, 0.1); }, { pv: 'legL' }),
      part('legR', 0.6, 1.1, (g, ink) => { Q(g, ink, SKIN_D, 0.06, 0.2, 0.5, 0.86, 0.14); Q(g, ink, LEATHER, 0.04, 0, 0.56, 0.24, 0.1); }, { pv: 'legR' }),
      part('torso', 0.92, 2.08, (g, ink) => {
        G(g, ink, SKIN, [[-0.85, 1.0], [0.85, 1.0], [0.72, 2.05], [-0.72, 2.05]]);
        Q(g, ink, LEATHER, -0.86, 1.0, 1.72, 0.16, 0.05);                                    // đai da
        G(g, ink, '#5a3a22', [[-0.5, 1.18], [0.5, 1.18], [0.4, 0.8], [-0.4, 0.8]]);          // khố
        G(g, ink, c, [[-0.7, 2.0], [-0.56, 2.02], [0.6, 1.1], [0.46, 1.06]]);              // dải màu người chơi
        for (const x of [-0.3, 0.1]) KQ(g, ink, SKIN_D, x, 1.4, 0.05, 0.3);
      }, { z: 0 }),
      part('armL', 1.2, 2.0, (g, ink) => {
        Ds(g, ink, SKIN_D, [[-0.9, 1.9], [-1.0, 1.45], [-1.04, 1.0]], [0.24, 0.22, 0.2]);
        E(g, ink, SKIN_D, -1.04, 0.94, 0.17, 0.15);
        E(g, ink, STEEL, -0.9, 1.94, 0.26, 0.24); K(g, ink, '#c8ccd2', -0.94, 1.98, 0.05, 0.05);
      }, { pv: 'armL' }),
      part('armR', 1.72, 2.75, (g, ink) => {
        Ds(g, ink, SKIN_D, [[0.9, 1.9], [1.0, 1.45], [1.04, 1.0]], [0.24, 0.22, 0.2]);
        E(g, ink, SKIN_D, 1.04, 0.94, 0.17, 0.15);
        E(g, ink, STEEL, 0.9, 1.94, 0.26, 0.24); K(g, ink, '#c8ccd2', 0.94, 1.98, 0.05, 0.05);
        Ds(g, ink, WOOD, [[1.04, 1.0], [1.22, 1.7], [1.4, 2.2]], [0.07, 0.09, 0.1]);         // cán gậy
        E(g, ink, WOOD, 1.46, 2.4, 0.24, 0.3, -0.2);                                         // đầu gậy
        for (const [x, y] of [[1.36, 2.56], [1.52, 2.3], [1.42, 2.24]]) K(g, ink, '#2e1e12', x, y, 0.035, 0.035);
      }, { pv: 'armR' }),
      part('head', 0.56, 2.84, (g, ink) => {
        G(g, ink, SKIN_H, [[-0.42, 2.15], [-0.46, 2.45], [-0.3, 2.66], [0.3, 2.66], [0.46, 2.45], [0.42, 2.15], [0.3, 2.0], [-0.3, 2.0]]);
        G(g, ink, TUSK, [[-0.4, 2.14], [-0.54, 2.38], [-0.34, 2.22]]); G(g, ink, TUSK, [[0.4, 2.14], [0.54, 2.38], [0.34, 2.22]]);
        G(g, ink, '#2a2a20', [[-0.12, 2.64], [0, 2.84], [0.12, 2.64]]);                      // búi tóc
        KQ(g, ink, '#3a4a24', -0.36, 2.5, 0.72, 0.06);                                       // gờ mày
        E(g, ink, '#ffd23a', -0.16, 2.4, 0.07, 0.05); E(g, ink, '#ffd23a', 0.16, 2.4, 0.07, 0.05);
        K(g, ink, '#1a1a10', -0.16, 2.4, 0.03, 0.03); K(g, ink, '#1a1a10', 0.16, 2.4, 0.03, 0.03);
        KQ(g, ink, '#2e3a1c', -0.1, 2.2, 0.2, 0.04);
      }, { z: 0.2 }),
    ],
  };
}

// ---- 6. Tàn Vĩ Hồ Tộc (mới): tai cáo, một đuôi lớn cong xuống đất phía sau bên trái (chóp trắng), áo nhiều lớp, quạt tay ----
function foxkin(c) {
  const SKIN = '#f0d2b0', ROBE = '#c8602c', CREAM = '#e8dcc0', HAIR = '#c85a2a', ASH = '#8a8680', INK = '#2a1a10';
  // đuôi: gốc ở hông sau, rũ xuống sát đất bên trái, chóp cong lên; phần chóp là sọc trắng, tách hẳn khỏi tay
  const TAIL = [[-0.2, 1.0], [-0.7, 0.8], [-1.15, 0.4], [-1.5, 0.2], [-1.78, 0.2], [-1.94, 0.4]];
  const TAIL_W = [0.26, 0.32, 0.34, 0.28, 0.22, 0.14];
  return {
    pivots: { legL: [-0.14, 1.02, 0], legR: [0.14, 1.02, 0], armL: [-0.4, 1.9, 0.14], armR: [0.4, 1.9, 0.14], tails: [0, 1.0, -0.34] },
    parts: [
      part('tail', 2.0, 1.3, (g, ink) => {
        Ds(g, ink, ROBE, TAIL, TAIL_W);
        Ds(g, ink, CREAM, TAIL.slice(4), TAIL_W.slice(4));                                    // chóp trắng
        KP(g, ink, ASH, [[-0.98, 0.58], [-1.06, 0.66], [-1.0, 0.7], [-0.92, 0.62]]);          // vệt xám đầu sọc
      }, { pv: 'tails' }),
      part('legL', 0.3, 1.1, (g, ink) => { Q(g, ink, '#3a2a20', -0.26, 0, 0.2, 1.08, 0.08); E(g, ink, '#3a2a20', -0.16, 0.06, 0.14, 0.08); }, { pv: 'legL' }),
      part('legR', 0.3, 1.1, (g, ink) => { Q(g, ink, '#3a2a20', 0.06, 0, 0.2, 1.08, 0.08); E(g, ink, '#3a2a20', 0.16, 0.06, 0.14, 0.08); }, { pv: 'legR' }),
      part('robe', 0.66, 2.05, (g, ink) => {
        G(g, ink, ROBE, [[-0.42, 0.95], [0.42, 0.95], [0.62, 0.3], [-0.62, 0.3]]);
        G(g, ink, CREAM, [[-0.62, 0.3], [0.62, 0.3], [0.6, 0.4], [-0.6, 0.4]]);            // viền gấu kem
        G(g, ink, ROBE, [[-0.36, 0.9], [0.36, 0.9], [0.32, 2.0], [-0.32, 2.0]]);
        G(g, ink, CREAM, [[-0.2, 2.0], [0.2, 2.0], [0.0, 1.15]]);                           // yếm kem
        Q(g, ink, c, -0.4, 1.02, 0.8, 0.12, 0.04);                                          // đai màu người chơi
        for (const y of [1.6, 1.3]) K(g, ink, '#a8382a', 0, y, 0.03, 0.03);
      }, { z: 0 }),
      part('armL', 0.9, 1.9, (g, ink) => {
        Ds(g, ink, ROBE, [[-0.4, 1.9], [-0.56, 1.55], [-0.72, 1.22]], [0.16, 0.2, 0.24]);
        E(g, ink, SKIN, -0.72, 1.18, 0.09, 0.08);
        Q(g, ink, c, -0.8, 1.32, 0.2, 0.07, 0.03);
      }, { pv: 'armL' }),
      part('armR', 1.3, 1.9, (g, ink) => {
        Ds(g, ink, ROBE, [[0.4, 1.9], [0.56, 1.55], [0.72, 1.22]], [0.16, 0.2, 0.24]);
        E(g, ink, SKIN, 0.72, 1.18, 0.09, 0.08);
        Q(g, ink, c, 0.62, 1.32, 0.2, 0.07, 0.03);
        // quạt xếp mở hình quạt
        const fan = [[0.8, 1.22], ...arcPts(0.8, 1.22, 0.42, 30, 150, 12)];
        G(g, ink, CREAM, fan);
        for (let i = 1; i < 6; i++) { const a = (30 + i * 24) * Math.PI / 180; KP(g, ink, ROBE, [[0.8, 1.22], [0.8 + 0.4 * Math.cos(a), 1.22 + 0.4 * Math.sin(a)], [0.8 + 0.44 * Math.cos(a + 0.03), 1.22 + 0.44 * Math.sin(a + 0.03)]]); }
      }, { pv: 'armR' }),
      part('head', 0.42, 2.94, (g, ink) => {
        G(g, ink, HAIR, [[-0.26, 2.42], [-0.44, 2.92], [-0.06, 2.52]]);                       // tai cáo
        G(g, ink, HAIR, [[0.26, 2.42], [0.44, 2.92], [0.06, 2.52]]);
        G(g, ink, CREAM, [[-0.2, 2.44], [-0.36, 2.8], [-0.1, 2.5]]); G(g, ink, CREAM, [[0.2, 2.44], [0.36, 2.8], [0.1, 2.5]]);
        E(g, ink, HAIR, 0, 2.36, 0.33, 0.22);
        G(g, ink, HAIR, [[-0.33, 2.36], [-0.36, 2.0], [-0.26, 2.0], [-0.3, 2.3]]); G(g, ink, HAIR, [[0.33, 2.36], [0.36, 2.0], [0.26, 2.0], [0.3, 2.3]]);
        E(g, ink, SKIN, 0, 2.2, 0.28, 0.3);
        KP(g, ink, INK, [[-0.2, 2.26], [-0.04, 2.22], [-0.2, 2.24]]); KP(g, ink, INK, [[0.2, 2.26], [0.04, 2.22], [0.2, 2.24]]);
        K(g, ink, '#c8302a', -0.14, 2.24, 0.04, 0.02); K(g, ink, '#c8302a', 0.14, 2.24, 0.04, 0.02);
        KQ(g, ink, ASH, -0.22, 2.1, 0.1, 0.03);
      }, { z: 0.14 }),
    ],
  };
}

// ---- 7. Ô Nha Tộc (mới): áo choàng đen tím với màng lượn ở vai, mũi cong như mỏ, túi thư -----------------------------
function ravenkin(c) {
  const SKIN = '#d6c3ae', DARK = '#2a2036', MEM = '#3a2a4a', SHEEN = '#5a3f78', GOLD = '#c8a04a', WOOD = '#8a6a44';
  const membrane = (s) => [[-0.3 * s, 2.0], [-1.15 * s, 2.2], [-1.35 * s, 1.6], [-1.1 * s, 1.35], [-1.25 * s, 0.95], [-0.85 * s, 0.85], [-0.7 * s, 0.4], [-0.3 * s, 0.85], [-0.25 * s, 1.0]];
  return {
    pivots: { legL: [-0.16, 1.0, 0], legR: [0.16, 1.0, 0], armL: [-0.36, 1.95, 0.12], armR: [0.36, 1.95, 0.12], cape: [0, 2.0, -0.06] },
    parts: [
      part('membraneL', 1.4, 2.3, (g, ink) => {
        G(g, ink, MEM, membrane(1));
        for (const [x0, y0, x1, y1] of [[-0.4, 1.9, -1.0, 1.3], [-0.4, 1.8, -1.1, 0.9]]) KP(g, ink, SHEEN, [[x0, y0], [x1, y1], [x1 + 0.06, y1 - 0.04], [x0, y0 - 0.06]]);
      }, { pv: 'cape', z: 0 }),
      part('membraneR', 1.4, 2.3, (g, ink) => {
        G(g, ink, MEM, mx(membrane(1)));
        for (const [x0, y0, x1, y1] of [[0.4, 1.9, 1.0, 1.3], [0.4, 1.8, 1.1, 0.9]]) KP(g, ink, SHEEN, [[x0, y0], [x1, y1], [x1 - 0.06, y1 - 0.04], [x0, y0 - 0.06]]);
      }, { pv: 'cape', z: 0 }),
      part('legL', 0.36, 1.1, (g, ink) => { Q(g, ink, '#1d1a22', -0.27, 0, 0.2, 1.0, 0.06); }, { pv: 'legL' }),
      part('legR', 0.36, 1.1, (g, ink) => { Q(g, ink, '#1d1a22', 0.07, 0, 0.2, 1.0, 0.06); }, { pv: 'legR' }),
      part('robe', 0.42, 2.05, (g, ink) => {
        G(g, ink, MEM, [[-0.34, 0.98], [0.34, 0.98], [0.3, 2.0], [-0.3, 2.0]]);
        G(g, ink, c, [[-0.3, 1.98], [-0.22, 2.0], [0.3, 1.16], [0.22, 1.12]]);              // dải màu người chơi chéo người
        Q(g, ink, DARK, -0.34, 0.98, 0.68, 0.1, 0.03);
        KQ(g, ink, SHEEN, -0.2, 1.5, 0.05, 0.4); KQ(g, ink, SHEEN, 0.16, 1.4, 0.05, 0.4);
      }, { z: 0 }),
      part('pouch', 0.5, 1.4, (g, ink) => { Q(g, ink, GOLD, 0.14, 0.9, 0.3, 0.32, 0.05); KQ(g, ink, DARK, 0.2, 1.02, 0.18, 0.04); }, { z: 0.05 }),
      part('armL', 0.7, 2.0, (g, ink) => arm(g, ink, DARK, SKIN, [-0.36, 1.95], [-0.56, 1.2], 0.15, 0.13, 0.09), { pv: 'armL' }),
      part('armR', 0.84, 2.0, (g, ink) => {
        arm(g, ink, DARK, SKIN, [0.36, 1.95], [0.58, 1.2], 0.15, 0.13, 0.09);
        Ds(g, ink, WOOD, [[0.6, 1.3], [0.7, 1.7], [0.76, 1.98]], [0.03, 0.03, 0.03]);          // sáo gió
      }, { pv: 'armR' }),
      part('head', 0.42, 2.78, (g, ink) => {
        E(g, ink, DARK, 0, 2.34, 0.37, 0.38);
        G(g, ink, DARK, [[-0.24, 2.58], [0, 2.8], [0.24, 2.58]]);                           // đỉnh mũ trùm
        G(g, ink, c, [[-0.36, 2.34], [-0.3, 2.44], [0.3, 2.44], [0.36, 2.34]]);            // viền mũ trùm màu người chơi
        E(g, ink, SKIN, 0, 2.2, 0.22, 0.24);
        K(g, ink, '#0a0810', -0.1, 2.26, 0.05, 0.05); K(g, ink, '#0a0810', 0.1, 2.26, 0.05, 0.05);
        K(g, ink, '#ffffff', -0.08, 2.28, 0.014, 0.014); K(g, ink, '#ffffff', 0.12, 2.28, 0.014, 0.014);
        G(g, ink, GOLD, [[-0.07, 2.3], [0.07, 2.3], [0.03, 2.04], [0, 1.99]]);              // mỏ cong
        KP(g, ink, '#8a6a2a', [[-0.02, 2.2], [0.02, 2.2], [0.0, 2.08]]);
      }, { z: 0.12 }),
    ],
  };
}

// ---- 8. Tịch Căn Mộc Nhân (mới): thân gỗ cao, vỏ nhiều lớp, rễ thay chân, cành thay tay ------------------------------
function treefolk(c) {
  const BARK = '#5a4632', BARK_L = '#7a6244', BARK_D = '#3a2a1a', MOSS = '#5e7040', AMBER = '#d8a030', LEAF = '#6b8a3a';
  return {
    pivots: { legL: [-0.2, 0.46, 0], legR: [0.2, 0.46, 0], armL: [-0.52, 1.9, 0.12], armR: [0.52, 1.9, 0.12] },
    parts: [
      part('rootL', 0.7, 0.5, (g, ink) => { Ds(g, ink, BARK_D, [[-0.2, 0.46], [-0.4, 0.22], [-0.66, 0.03]], [0.13, 0.1, 0.07]); }, { pv: 'legL' }),
      part('rootR', 0.7, 0.5, (g, ink) => { Ds(g, ink, BARK_D, [[0.2, 0.46], [0.4, 0.22], [0.66, 0.03]], [0.13, 0.1, 0.07]); }, { pv: 'legR' }),
      part('rootC', 0.3, 0.5, (g, ink) => { Ds(g, ink, BARK_D, [[0, 0.5], [0.02, 0.2], [-0.04, 0.02]], [0.1, 0.08, 0.06]); }, { z: 0 }),
      part('trunk', 0.58, 2.2, (g, ink) => {
        Q(g, ink, BARK, -0.52, 0.42, 1.04, 1.72, 0.22);
        KQ(g, ink, BARK_D, -0.2, 0.6, 0.05, 0.9); KQ(g, ink, BARK_D, 0.26, 0.9, 0.05, 0.7);
        KQ(g, ink, BARK_L, -0.34, 1.0, 0.1, 0.22);
        E(g, ink, MOSS, -0.34, 0.62, 0.16, 0.1); E(g, ink, MOSS, 0.3, 1.6, 0.14, 0.09);
        Q(g, ink, c, -0.5, 2.02, 1.0, 0.1, 0.05);                                            // vòng hoa màu người chơi
      }, { z: 0 }),
      part('armL', 1.6, 2.0, (g, ink) => {
        Ds(g, ink, BARK, [[-0.52, 1.9], [-1.1, 1.45], [-1.42, 1.02]], [0.16, 0.1, 0.05]);
        E(g, ink, LEAF, -1.45, 1.0, 0.2, 0.16); E(g, ink, MOSS, -1.22, 1.22, 0.18, 0.14); E(g, ink, LEAF, -1.36, 1.22, 0.14, 0.12);
      }, { pv: 'armL' }),
      part('armR', 1.6, 2.0, (g, ink) => {
        Ds(g, ink, BARK, [[0.52, 1.9], [1.1, 1.45], [1.42, 1.02]], [0.16, 0.1, 0.05]);
        E(g, ink, LEAF, 1.45, 1.0, 0.2, 0.16); E(g, ink, MOSS, 1.22, 1.22, 0.18, 0.14); E(g, ink, LEAF, 1.36, 1.22, 0.14, 0.12);
      }, { pv: 'armR' }),
      part('head', 0.92, 2.84, (g, ink) => {
        Q(g, ink, BARK_L, -0.46, 2.1, 0.92, 0.66, 0.24);
        for (const x of [-0.42, -0.18, 0.12, 0.36]) Ds(g, ink, BARK_D, [[x, 2.44], [x + 0.02, 2.2], [x - 0.02, 2.14]], [0.05, 0.04, 0.03]);
        Ds(g, ink, BARK_D, [[-0.42, 2.22], [-0.56, 1.9], [-0.52, 1.7]], [0.03, 0.02, 0.01]);   // rễ thay tóc
        Ds(g, ink, BARK_D, [[0.42, 2.22], [0.56, 1.9], [0.52, 1.7]], [0.03, 0.02, 0.01]);
        E(g, ink, MOSS, 0, 2.76, 0.46, 0.12); E(g, ink, LEAF, -0.26, 2.8, 0.18, 0.12); E(g, ink, LEAF, 0.26, 2.8, 0.18, 0.12);
        E(g, ink, AMBER, -0.2, 2.42, 0.12, 0.12); E(g, ink, AMBER, 0.2, 2.42, 0.12, 0.12);
        K(g, ink, '#2a1a0c', -0.2, 2.42, 0.05, 0.05); K(g, ink, '#2a1a0c', 0.2, 2.42, 0.05, 0.05);
        K(g, ink, '#1a1208', -0.2, 2.36, 0.018, 0.018);
        KQ(g, ink, BARK_D, -0.16, 2.2, 0.32, 0.03);
      }, { z: 0.12, extra: (P) => P.glow((g) => { g.fillStyle = '#ffc45a'; g.beginPath(); g.arc(-0.2, 2.42, 0.05, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(0.2, 2.42, 0.05, 0, Math.PI * 2); g.fill(); }) }),
    ],
  };
}

// ---- bảng tộc ------------------------------------------------------------------------------------------------------
const BUILD = { hobbit, elf, dwarf, wizard, orc, foxkin, ravenkin, treefolk };

/** Khóa các tộc: 5 tộc gốc (quyển 1) + 3 tộc mới. */
export const HERO_KEYS = ['hobbit', 'elf', 'dwarf', 'wizard', 'orc', 'foxkin', 'ravenkin', 'treefolk'];

/**
 * Tên, kỹ năng và hiệu ứng bị động của 3 tộc mới (agent gameplay gắn effect vào luật).
 * effect: trapImmune | riderImmune | gateBonus (chọn từ danh sách của docs/DESIGN-V8B.md).
 */
export const RACES_EXTRA = [
  {
    key: 'foxkin', color: '#c8602c', effect: 'trapImmune',
    vi: { name: 'Tàn Vĩ Hồ Tộc', skill: 'Đuôi tàn', desc: 'Bẫy nào cũng chẳng giữ chân được bạn: ô Bẫy không bao giờ làm bạn mất lượt.' },
    en: { name: 'Brokentail Foxkin', skill: 'Broken tails', desc: 'Traps cannot hold you: a Trap never costs you a turn.' },
  },
  {
    key: 'ravenkin', color: '#5a3f78', effect: 'riderImmune',
    vi: { name: 'Ô Nha Tộc', skill: 'Màng lượn', desc: 'Bạn lượn qua được các kỵ sĩ đen: Hắc Kỵ Sĩ và đồng bọn không chặn được đường bạn.' },
    en: { name: 'Ravenkin', skill: 'Gliding membrane', desc: 'Glide past the riders: no rider blocks your path.' },
  },
  {
    key: 'treefolk', color: '#5e7040', effect: 'gateBonus',
    vi: { name: 'Tịch Căn Mộc Nhân', skill: 'Rễ sâu', desc: 'Khi có người hi sinh ở Cổng Hi Sinh, cả đoàn được giảm thêm 1 Bóng Tối.' },
    en: { name: 'Hushroot Treefolk', skill: 'Deep roots', desc: 'A sacrifice at a Gate lowers Shadow by 1 more for the whole group.' },
  },
];

function discMesh(paper, colorHex, pxPerUnit) {
  const paint = (P) => {
    P.gradient(sh(colorHex, 0.15), sh(colorHex, -0.22), 0.5);
    P.marks('dot', { color: sh(colorHex, -0.4), alpha: 0.25, size: 0.05, density: 0.6 });
    P.innerShade(sh(colorHex, -0.6), { alpha: 0.3, blurPx: 6 });
  };
  const m = makeCard(ring(0.5), { paint, paper, pxPerUnit, back: 'kraft', seed: 9, thickness: 0.07, effects: 1 });
  m.rotation.x = -Math.PI / 2; m.position.y = 0.035;
  return m;
}

/**
 * Dựng một nhân vật giấy. raceKey: khóa trong HERO_KEYS (không biết thì dùng hobbit). colorHex: màu người chơi
 * (đế tròn, dải áo, băng tay). opts.paper: paperTextures (mặc định là paper đặt bằng setHeroPaper).
 * Trả về THREE.Group: chân ở y=0, nhìn về -z, cao khoảng 2.6 (tối đa ~3). userData:
 *   tick(dt, t)        gọi mỗi khung: thở nhẹ, tà áo/đuôi đung đưa, hoạt ảnh đi bộ (theo hop).
 *   hop(t01)           t01 0..1 trong một bước đi (nhảy + đung chân tay); gọi null hoặc 1 để về đứng yên.
 *   setFallen(bool)    nằm xuống (bia mộ lật ngang) / đứng lại.
 */
export function makeHero(raceKey, colorHex = '#c9a24a', opts = {}) {
  const paper = opts.paper || PAPER;
  if (!paper) throw new Error('makeHero: chưa có paper. Gọi setHeroPaper(world.paper) trước, hoặc truyền { paper }.');
  const px = opts.pxPerUnit || PXU;
  const key = BUILD[raceKey] ? raceKey : 'hobbit';
  const spec = BUILD[key](colorHex);

  const root = new THREE.Group();
  const sway = new THREE.Group(); root.add(sway);                       // bob + nằm xuống
  const disc = discMesh(paper, colorHex, px); root.add(disc);           // đế tròn màu người chơi (nằm yên khi ngã)

  const pivots = {};
  for (const [name, [x, y, z]] of Object.entries(spec.pivots)) {
    const p = new THREE.Group(); p.position.set(x, y, z); sway.add(p); pivots[name] = p;
  }
  const anchors = {};
  const anchor = (name, parent, x, y, z) => {
    const point = new THREE.Group(); point.position.set(x, y, z); parent.add(point); anchors[name] = point;
  };
  anchor('rightHand', pivots.armR, 0.18, -1.02, 0.28);
  anchor('leftHand', pivots.armL, -0.18, -1.02, 0.28);
  anchor('head', sway, 0, 2.45, 0.34);
  anchor('back', sway, 0, 1.48, -0.38);
  anchor('body', sway, 0, 1.12, 0.38);
  anchor('leftFoot', pivots.legL, 0, -0.02, 0.16);
  anchor('rightFoot', pivots.legR, 0, -0.02, 0.16);
  spec.parts.forEach((pt, i) => {
    const [pts, paint] = P2.drawnPiece(pt.draw, { w: 2 * pt.R + 0.8, h: pt.Y + 0.8, res: RES, name: pt.id });   // hộp rộng hơn một chút để không cắt nét ở mép
    const painter = pt.extra ? (P) => { paint(P); pt.extra(P); } : paint;
    const m = makeCard(pts, { paint: painter, paper, pxPerUnit: px, back: 'mirror', seed: 4000 + i * 13 + key.length, thickness: 0.07 });
    if (pt.pv) {
      const [jx, jy] = spec.pivots[pt.pv];
      m.position.set(-jx, -jy, 0);                                        // hình giữ tọa độ tuyệt đối, khớp ở pivot
      pivots[pt.pv].add(m);
    } else {
      m.position.set(0, 0, pt.z ?? 0); sway.add(m);
    }
  });

  const st = { hopT: null, fallT: 0 };
  root.userData.hop = (t01) => { st.hopT = (t01 == null || t01 >= 1) ? null : Math.max(0, t01); };
  root.userData.setFallen = (b) => { st.fallT = b ? -Math.PI / 2 : 0; };
  root.userData.tick = (dt, t) => {
    const k = 1 - Math.exp(-dt * 8);
    sway.rotation.z += (st.fallT - sway.rotation.z) * k;
    const h = st.hopT;
    const air = h == null ? 0 : Math.sin(Math.PI * h);
    sway.position.y = h == null ? 0.012 * Math.sin(t * 2.1) : 0.26 * air;   // thở nhẹ khi đứng, nhảy khi bước
    const sw = h == null ? 0 : Math.sin(2 * Math.PI * h) * 0.45;
    if (pivots.legL) { pivots.legL.rotation.z = sw; pivots.legR.rotation.z = -sw; }
    if (pivots.armL) { pivots.armL.rotation.z = -sw * 0.6 + 0.03 * Math.sin(t * 2.1); pivots.armR.rotation.z = sw * 0.6 - 0.03 * Math.sin(t * 2.1); }
    if (pivots.tails) pivots.tails.rotation.z = 0.03 * Math.sin(t * 1.7);   // đuôi chạm đất: đung nhẹ
    if (pivots.cape) pivots.cape.rotation.z = 0.035 * Math.sin(t * 1.3);
  };
  root.userData.race = key;
  root.userData.parts = pivots;
  root.userData.anchors = anchors;
  root.userData.paper = paper;
  root.userData.fallen = false;
  const setFallen = root.userData.setFallen;
  root.userData.setFallen = (b) => {
    root.userData.fallen = !!b; setFallen(b);
    for (const { group } of root.userData.gearCache?.values?.() || []) group.visible = !root.userData.fallen;
  };
  return root;
}
