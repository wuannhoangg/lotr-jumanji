// Quái giấy đợt 2 (bản 8, agent creatures): 8 quái thay mô hình .glb cũ, 8 quái mới cho vùng đất mới, và wargrider2
// (bản làm lại của wargrider). Dựng bằng papercraft như src/monsters.js: mỗi quái là [outline, paint] cho
// world.card / world.cross, buildMonster2 bọc thành hinge (h.group, h.set(0..1, delay), h.reset, h.update(dt)).
// Hệ toạ độ hình: đáy ở y = 0, x = 0 là tâm, đơn vị ~ ô bàn cờ / 3.4. Mặt quái nhìn về +z (camera).
// Mọi nét cắt phải nối nhau (fromDrawing giữ phần lớn nhất): chi tiết rời phải chồng lên thân.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { hinge } from 'papercraft/lib/paperkit-3d.js';
import { brow, slitEye, fang, fangRow, spike, crack, scorch } from './faces.js';

const D = P2.draw2;
const RES = 40;

function piece(draw, w, h, name, extra) {
  const [pts, paint] = P2.drawnPiece(draw, { w: w + 2, h: h + 1, res: RES, name });
  return [pts, extra ? (P) => { paint(P); extra(P); } : paint];
}

// ống (cổ, chân, đuôi, vòi): tròn dọc polyline, tô một lần (một lớp giấy)
function tube(g, pts, rs) {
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

// điểm dọc polyline tại t (0..1)
function along(pts, t) {
  const n = pts.length - 1, f = Math.min(0.9999, Math.max(0, t)) * n, i = Math.floor(f), u = f - i;
  const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
  return [ax + (bx - ax) * u, ay + (by - ay) * u];
}

// cung elip (vòm, mái, chuông)
function arcPts(cx, cy, rx, ry, a0, a1, n = 18) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  return out;
}

// ngọn lửa một lưỡi: đáy (x, y), rộng w, cao h, nghiêng lean
function flame(x, y, w, h, lean = 0) {
  return [[x - w / 2, y], [x - w * 0.42, y + h * 0.42], [x + lean * 0.4 - w * 0.12, y + h * 0.62], [x + lean, y + h],
    [x + lean * 0.4 + w * 0.2, y + h * 0.5], [x + w * 0.22, y + h * 0.8], [x + w / 2, y]];
}

// ---- 1. balrog: quỷ lửa khổng lồ, sừng đen, bờm lửa, roi lửa, vết dung nham trên ngực -----------------------
function balrog() {
  const SKIN = '#3a1d1a', DEEP = '#22100e', LAVA = '#ff7a2a', FIRE = '#ffb13b', HORN = '#2e2420', EYE = '#ffd23a', TOOTH = '#f4efe0';
  return piece((g, ink) => {
    g.fillStyle = ink('#c8452d');                                                  // bờm lửa sau lưng (lớp dưới)
    for (const [x, y, w, h, l] of [[-2.1, 2.9, 1.1, 3.0, -0.3], [2.1, 2.9, 1.1, 3.0, 0.3], [-1.9, 5.0, 1.0, 2.6, -0.4],
      [1.9, 5.0, 1.0, 2.6, 0.4], [-0.9, 6.4, 0.9, 1.5, -0.2], [0.9, 6.4, 0.9, 1.5, 0.2], [0, 6.7, 0.9, 1.2, 0]]) D.poly(g, flame(x, y, w, h, l));
    g.fillStyle = ink(FIRE);                                                       // lõi lửa sáng hơn (lớp trên)
    for (const [x, y, w, h, l] of [[-2.1, 2.9, 0.6, 1.8, -0.3], [2.1, 2.9, 0.6, 1.8, 0.3], [-1.9, 5.0, 0.55, 1.5, -0.4],
      [1.9, 5.0, 0.55, 1.5, 0.4], [0, 6.7, 0.5, 0.8, 0]]) D.poly(g, flame(x, y, w, h, l));
    g.fillStyle = ink(DEEP);                                                       // chân
    for (const s of [-1, 1]) { D.rect(g, s * 1.05 - 0.55, 0, 1.1, 2.4, 0.4); D.ell(g, s * 1.1, 0.2, 0.9, 0.32); }
    g.fillStyle = ink(SKIN);                                                       // thân
    D.poly(g, [[-1.6, 2.2], [1.6, 2.2], [2.3, 4.6], [1.3, 5.2], [-1.3, 5.2], [-2.3, 4.6]]);
    g.fillStyle = ink(HORN); spike(g, -2.2, 4.7, -1.5, 5.0, -3.1, 5.4); spike(g, 2.2, 4.7, 1.5, 5.0, 3.1, 5.4);   // gai vai
    g.fillStyle = ink(DEEP); D.ell(g, 0, 2.5, 1.25, 0.55);                         // bụng tối
    g.fillStyle = ink(SKIN); tube(g, [[-2.0, 4.6], [-3.0, 3.5], [-3.0, 2.3]], [0.6, 0.5, 0.42]);   // tay trái rủ
    tube(g, [[2.0, 4.6], [2.9, 5.5], [3.2, 6.3]], [0.55, 0.46, 0.4]);              // tay phải giơ roi
    g.fillStyle = ink(DEEP); tube(g, [[3.2, 6.3], [3.8, 5.2], [3.2, 3.8], [3.7, 2.6]], [0.1, 0.08, 0.06, 0.04]);   // roi
    g.fillStyle = ink(FIRE); D.poly(g, flame(3.7, 2.4, 0.5, 0.9, 0.2));
    g.fillStyle = ink(SKIN); D.ell(g, 0, 6.0, 1.0, 1.0);                           // đầu
    g.fillStyle = ink(HORN);
    for (const s of [-1, 1]) D.poly(g, [[s * 0.7, 6.6], [s * 1.5, 7.5], [s * 1.9, 7.6], [s * 1.5, 7.0], [s * 1.0, 6.4]]);
    brow(g, ink, -0.42, 6.4, 0.5, -1, DEEP, 0.07); brow(g, ink, 0.42, 6.4, 0.5, 1, DEEP, 0.07);      // lông mày giận
    slitEye(g, ink, -0.42, 5.95, 0.2, 0.15, EYE, -1, DEEP); slitEye(g, ink, 0.42, 5.95, 0.2, 0.15, EYE, 1, DEEP);
    g.fillStyle = ink(DEEP); D.poly(g, [[-0.5, 5.4], [0.5, 5.4], [0.4, 5.12], [-0.4, 5.12]]);   // miệng
    fangRow(g, ink, -0.45, 0.45, 5.4, 0.3, 4, TOOTH, -1);                          // nanh trên
    fangRow(g, ink, -0.35, 0.35, 5.12, 0.22, 3, TOOTH, 1);                         // nanh dưới
    g.fillStyle = ink(LAVA, 'print');                                              // vết dung nham
    tube(g, [[-0.9, 4.5], [-0.4, 3.9], [-0.8, 3.3], [-0.3, 2.8]], [0.07, 0.07, 0.06, 0.05]);
    tube(g, [[0.9, 4.4], [0.4, 3.7], [0.9, 3.0]], [0.07, 0.06, 0.05]);
  }, 9.4, 9.2, 'balrog', (P) => P.glow((g) => {
    g.fillStyle = LAVA; g.beginPath(); g.moveTo(-0.9, 4.5); g.lineTo(-0.4, 3.9); g.lineTo(-0.8, 3.3); g.lineTo(-0.3, 2.8); g.lineTo(-0.2, 2.9); g.lineTo(-0.7, 3.4); g.lineTo(-0.3, 3.95); g.lineTo(-0.8, 4.5); g.closePath(); g.fill();
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.42, 5.95, 0.22, 0.15, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 2. dragon: rồng xanh xám, cánh màng mở, cổ cong, bụng kem; nhìn nghiêng (cắt chéo) ------------------------
function dragon() {
  const BODY = '#2f5e4c', SHADE = '#1a3a2e', BELLY = '#c8b070', MEM = '#6f9c7e', MEM_D = '#4a7458', BONE = '#2a4a3c', EYE = '#ffb13b', TOOTH = '#fff6d8';
  const neck = [[1.2, 3.6], [2.0, 4.7], [2.5, 5.6]];
  return piece((g, ink) => {
    g.fillStyle = ink(MEM_D);                                                      // cánh xa (lớp dưới)
    D.poly(g, [[-0.2, 3.6], [-1.0, 5.6], [-2.3, 6.4], [-1.8, 5.2], [-3.2, 4.8], [-2.0, 3.9], [-1.0, 3.2]]);
    g.fillStyle = ink(MEM);                                                        // cánh gần
    D.poly(g, [[0.3, 3.7], [-0.5, 5.9], [-1.5, 6.6], [-1.0, 5.6], [-2.2, 5.5], [-1.4, 4.5], [-3.0, 4.1], [-1.5, 3.3], [-0.6, 3.1]]);
    g.fillStyle = ink(BONE, 'print');
    for (const [a, b] of [[[0.3, 3.7], [-1.5, 6.6]], [[0.3, 3.7], [-2.2, 5.5]], [[0.3, 3.7], [-3.0, 4.1]]]) tube(g, [a, b], [0.06, 0.04]);
    crack(g, ink, [[-1.8, 5.2], [-2.4, 4.8], [-2.1, 4.3]], 0.03, BONE);             // rách màng cánh
    g.fillStyle = ink(SHADE);                                                      // chân
    D.rect(g, -1.7, 0, 0.7, 1.9, 0.25); D.rect(g, 0.5, 0, 0.6, 1.9, 0.22);
    D.poly(g, [[-1.8, 0], [-0.8, 0], [-0.9, 0.3], [-1.8, 0.3]]);
    g.fillStyle = ink(BODY); D.ell(g, -0.4, 2.9, 2.2, 1.15);                       // thân
    g.fillStyle = ink(BELLY); D.ell(g, 0.0, 2.2, 1.7, 0.5);                        // bụng
    g.fillStyle = ink(SHADE);
    for (const x of [-2.0, -1.2, -0.4, 0.4, 1.2]) spike(g, x - 0.3, 3.8, x + 0.3, 3.8, x, 4.7);   // gai lưng
    g.fillStyle = ink(BODY); tube(g, [[-1.9, 2.9], [-3.0, 2.0], [-3.9, 2.4]], [0.5, 0.3, 0.1]);   // đuôi
    g.fillStyle = ink(SHADE); D.poly(g, [[-3.9, 2.4], [-4.5, 2.9], [-4.2, 2.0]]);  // mũi đuôi
    g.fillStyle = ink(BODY); tube(g, neck, [0.6, 0.5, 0.42]);                      // cổ
    D.ell(g, 2.8, 5.9, 0.95, 0.55, 0.1);                                           // đầu
    D.poly(g, [[3.3, 6.1], [4.5, 5.8], [4.4, 5.55], [3.4, 5.55]]);                 // mõm
    g.fillStyle = ink(SHADE); D.poly(g, [[3.2, 5.5], [4.1, 5.45], [3.5, 5.15]]);   // hàm dưới
    g.fillStyle = ink(BONE); spike(g, 2.3, 6.3, 2.6, 6.5, 1.9, 7.3); spike(g, 3.4, 6.3, 3.7, 6.2, 3.9, 6.9);   // hai sừng
    fangRow(g, ink, 3.3, 4.3, 5.55, 0.22, 4, TOOTH, -1);                            // nanh trên
    brow(g, ink, 3.0, 6.45, 0.45, 1, '#0a1a10', 0.07);                              // lông mày giận
    slitEye(g, ink, 3.0, 6.15, 0.16, 0.13, EYE, 1, '#0a1a10');                      // mắt khe
    g.fillStyle = ink(SHADE, 'print'); for (const [x, y] of [[0.2, 4.1], [-0.5, 3.9], [1.5, 4.5]]) D.ell(g, x, y, 0.12, 0.1);
  }, 9.2, 7.3, 'dragon', (P) => P.glow((g) => {
    g.fillStyle = EYE; g.beginPath(); g.ellipse(3.0, 6.15, 0.2, 0.17, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 3. eagle: đại bàng xoè cánh, đầu trắng mỏ vàng, lông cánh xẻ ngón --------------------------------------
function eagle() {
  const WING = '#3a2418', TIP = '#6a4a30', BODY = '#4a3020', CHEST = '#b08860', HEAD = '#f4efe0', BEAK = '#d89020', BEAK_D = '#7a4a10', TAIL = '#2a1a10', INK = '#1a1008';
  const wingPts = [[0.6, 3.4], [2.5, 3.9], [3.0, 3.4], [2.8, 2.6], [2.4, 2.0], [2.9, 1.6], [2.3, 1.1], [2.6, 0.7], [1.6, 1.4], [0.6, 2.0]];
  return piece((g, ink) => {
    for (const s of [-1, 1]) {
      g.fillStyle = ink(WING); D.poly(g, wingPts.map(([x, y]) => [s * x, y]));
      g.fillStyle = ink(TIP); D.poly(g, [[s * 1.7, 3.5], [s * 2.6, 3.7], [s * 2.6, 3.2], [s * 1.7, 2.9]]);
      D.poly(g, [[s * 2.3, 1.8], [s * 2.8, 1.5], [s * 2.3, 1.1], [s * 1.9, 1.5]]);
      g.fillStyle = ink(WING); spike(g, s * 2.6, 0.7, s * 2.2, 1.0, s * 2.9, 0.1);   // móng cánh
      g.fillStyle = ink(INK, 'print'); for (const y of [2.6, 2.2, 1.8]) tube(g, [[s * 0.9, y + 0.6], [s * 2.4, y - 0.1]], [0.03, 0.03]);
    }
    g.fillStyle = ink(TAIL); D.poly(g, [[-0.8, 1.9], [0.8, 1.9], [1.0, 0.2], [0.5, 0.0], [0, 0.5], [-0.5, 0], [-1.0, 0.2]]);
    g.fillStyle = ink(BODY); D.ell(g, 0, 2.4, 0.85, 1.35);                         // thân
    g.fillStyle = ink(CHEST); D.ell(g, 0, 2.2, 0.6, 0.9);                          // ngực
    g.fillStyle = ink(HEAD); D.ell(g, 0, 3.95, 0.8, 0.78);                         // đầu trắng
    g.fillStyle = ink(BEAK); D.poly(g, [[0, 4.1], [0.72, 3.98], [0.62, 3.5], [0.34, 3.2], [0.06, 3.5]]);   // mỏ khoằm
    g.fillStyle = ink(BEAK_D); spike(g, 0.34, 3.2, 0.5, 3.35, 0.46, 2.85);          // móc mỏ
    brow(g, ink, -0.32, 4.4, 0.42, -1, INK, 0.05); brow(g, ink, 0.32, 4.4, 0.42, 1, INK, 0.05);   // lông mày giận
    slitEye(g, ink, -0.32, 4.1, 0.15, 0.13, '#ffb020', -1, INK); slitEye(g, ink, 0.32, 4.1, 0.15, 0.13, '#ffb020', 1, INK);
  }, 6.4, 4.7, 'eagle', (P) => P.glow((g) => {
    g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(-0.32, 4.1, 0.1, 0.08, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(0.32, 4.1, 0.1, 0.08, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 4. fellbeast: thú bay bóng ma, cánh da dơi xương sườn, hàm đầy răng nanh, mắt đỏ ------------------------
function fellbeast() {
  const MEM = '#5a1a26', MEM_D = '#3a1018', BODY = '#2a1218', BONE = '#e0cfc0', FANG = '#f2e6d0', EYE = '#ff4d3a', INK = '#1a0a0c';
  const wing = [[0.6, 4.6], [2.2, 5.6], [3.6, 6.3], [3.1, 5.0], [3.4, 4.6], [2.6, 4.0], [3.0, 3.4], [2.0, 3.0], [2.1, 2.2], [1.0, 2.8], [0.5, 2.3]];
  return piece((g, ink) => {
    for (const s of [-1, 1]) {
      g.fillStyle = ink(MEM); D.poly(g, wing.map(([x, y]) => [s * x, y]));
      g.fillStyle = ink(MEM_D); D.poly(g, [[s * 1.2, 4.2], [s * 2.2, 4.4], [s * 2.0, 3.6], [s * 1.2, 3.4]]);
      g.fillStyle = ink(BONE); spike(g, s * 3.6, 6.3, s * 3.2, 6.0, s * 3.9, 6.9);   // gai đầu cánh
      g.fillStyle = ink(BONE, 'print');
      for (const [x, y] of [[2.2, 5.6], [2.6, 4.0], [2.0, 3.0]]) tube(g, [[s * 0.6, 4.5], [s * x, y]], [0.06, 0.04]);
    }
    g.fillStyle = ink(BODY); tube(g, [[0, 2.0], [0.25, 1.0], [0.05, 0.1]], [0.3, 0.2, 0.05]);   // đuôi nhọn
    D.ell(g, 0, 3.2, 0.9, 1.4);                                                    // thân
    g.fillStyle = ink(BONE, 'print'); for (const y of [2.6, 3.2, 3.8]) tube(g, [[-0.7, y], [0.7, y + 0.1]], [0.05, 0.05]);
    g.fillStyle = ink(BODY); D.poly(g, [[-0.9, 3.4], [-1.3, 2.3], [-0.5, 2.0]]); D.poly(g, [[0.9, 3.4], [1.3, 2.3], [0.5, 2.0]]);  // chân co
    D.ell(g, 0, 5.0, 0.75, 0.8);                                                   // đầu
    g.fillStyle = ink(BODY); D.poly(g, [[-0.55, 4.6], [0.55, 4.6], [0.25, 3.6], [-0.25, 3.6]]);   // hàm dưới (dài)
    g.fillStyle = ink(INK, 'print'); D.poly(g, [[-0.45, 4.6], [0.45, 4.6], [0.2, 4.2], [-0.2, 4.2]]);   // khe miệng
    fangRow(g, ink, -0.45, 0.45, 4.6, 0.36, 5, FANG, -1);                          // răng trên
    fangRow(g, ink, -0.38, 0.38, 3.6, 0.3, 4, FANG, 1);                            // răng dưới
    g.fillStyle = ink(BONE); D.poly(g, [[-0.5, 5.8], [0, 6.5], [0.5, 5.8]]);       // u xương trên đầu
    brow(g, ink, -0.32, 5.5, 0.5, -1, INK, 0.06); brow(g, ink, 0.32, 5.5, 0.5, 1, INK, 0.06);   // lông mày giận
    slitEye(g, ink, -0.32, 5.2, 0.15, 0.12, EYE, -1, INK); slitEye(g, ink, 0.32, 5.2, 0.15, 0.12, EYE, 1, INK);
  }, 7.4, 6.6, 'fellbeast', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.32, 5.2, 0.19, 0.15, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 5. gollum: sinh vật nhỏ xanh xao, gù lưng, mắt to, tay dài, khố da ------------------------------------
function gollum() {
  const SKIN = '#8fa07a', SPOT = '#4a5a3e', SHADE = '#5a6a4a', CLOTH = '#4a3a2a', EYE = '#f2d060', CLAW = '#e6e0c0', INK = '#1a1a10';
  return piece((g, ink) => {
    g.fillStyle = ink(SHADE);
    for (const s of [-1, 1]) {
      tube(g, [[s * 0.55, 2.2], [s * 1.0, 1.5], [s * 0.95, 0.6]], [0.22, 0.17, 0.2]);   // tay
      D.poly(g, [[s * 0.95, 0.6], [s * 0.7, 0.45], [s * 1.0, 0.25], [s * 1.2, 0.4]]);     // bàn tay
      g.fillStyle = ink(CLAW); spike(g, s * 0.8, 0.4, s * 0.95, 0.35, s * 0.8, 0.0); spike(g, s * 1.0, 0.4, s * 1.15, 0.35, s * 1.1, 0.0);   // móng vuốt
      g.fillStyle = ink(SHADE); tube(g, [[s * 0.3, 1.3], [s * 0.4, 0.6], [s * 0.35, 0.0]], [0.2, 0.15, 0.13]);      // chân
      D.poly(g, [[s * 0.35, 0.0], [s * 0.1, 0.0], [s * 0.2, 0.2]]);                      // bàn chân
    }
    g.fillStyle = ink(SKIN); D.poly(g, [[-0.6, 1.2], [0.6, 1.2], [0.75, 2.3], [0.25, 2.6], [-0.25, 2.6], [-0.75, 2.3]]);   // lưng gù
    crack(g, ink, [[0.3, 1.6], [0.5, 2.0], [0.2, 2.3]], 0.03, SHADE);              // nếp da khô
    g.fillStyle = ink(CLOTH); D.poly(g, [[-0.45, 1.3], [0.45, 1.3], [0.3, 0.75], [-0.3, 0.75]]);   // khố
    g.fillStyle = ink(SKIN); for (const s of [-1, 1]) D.poly(g, [[s * 0.8, 3.35], [s * 1.18, 3.45], [s * 0.78, 3.0]]);   // tai
    D.ell(g, 0, 3.3, 0.85, 0.92);                                                  // đầu
    brow(g, ink, -0.36, 3.78, 0.6, -1, INK, 0.06); brow(g, ink, 0.36, 3.78, 0.6, 1, INK, 0.06);   // lông mày giận
    slitEye(g, ink, -0.36, 3.25, 0.3, 0.32, EYE, -1, INK); slitEye(g, ink, 0.36, 3.25, 0.3, 0.32, EYE, 1, INK);
    g.fillStyle = ink('#3a2a18', 'print'); D.poly(g, [[-0.5, 2.7], [0.5, 2.7], [0.2, 2.5], [-0.2, 2.5]]);   // miệng cười
    fangRow(g, ink, -0.42, 0.42, 2.7, 0.2, 5, CLAW, -1);                           // răng
    g.fillStyle = ink(SPOT, 'print'); for (const [x, y] of [[-0.3, 1.9], [0.35, 1.7], [-0.5, 1.2], [0.2, 2.2], [-0.5, 3.8], [0.5, 3.9]]) D.ell(g, x, y, 0.07, 0.07);
  }, 4.6, 5.4, 'gollum', null);
}

// ---- 6. hawk: diều hâu đang bay, cánh giương, đuôi xoè, mỏ móc, mắt vàng (nhìn nghiêng) ----------------------
function hawk() {
  const BROWN = '#6a4026', BROWN_D = '#3a2216', HEAD = '#4a2e1c', CHEST = '#c8b088', BEAK = '#2a2424', TALON = '#c9a050', INK = '#1a1008';
  return piece((g, ink) => {
    g.fillStyle = ink(BROWN_D); D.poly(g, [[-0.6, 1.9], [-3.2, 0.5], [-3.0, 1.1], [-3.4, 1.2], [-2.8, 2.0]]);   // đuôi
    g.fillStyle = ink(TALON); tube(g, [[0.2, 1.9], [0.35, 0.7], [0.5, 0.1]], [0.13, 0.1, 0.09]);   // chân
    spike(g, 0.5, 0.2, 0.85, 0.2, 0.9, -0.0); spike(g, 0.2, 0.3, 0.45, 0.3, 0.05, 0.0);   // móng
    g.fillStyle = ink(BROWN); D.poly(g, [[0.2, 2.6], [-0.6, 3.8], [-2.4, 4.8], [-2.0, 4.1], [-2.6, 3.9], [-1.6, 3.1], [-2.3, 2.7], [-0.8, 2.5]]);   // cánh
    g.fillStyle = ink(BROWN_D); spike(g, -2.0, 4.2, -2.3, 4.0, -2.9, 4.9); spike(g, -2.6, 3.9, -2.9, 3.6, -3.4, 3.7);   // lông đầu cánh nhọn
    g.fillStyle = ink(BROWN_D, 'print'); for (const [x, y] of [[-1.0, 3.5], [-1.6, 3.2], [-2.0, 4.2]]) tube(g, [[x + 0.5, y - 0.1], [x - 0.4, y + 0.2]], [0.05, 0.04]);
    g.fillStyle = ink(BROWN); D.ell(g, -0.2, 2.1, 1.5, 0.75, -0.3);                // thân
    g.fillStyle = ink(CHEST); D.ell(g, 0.7, 2.0, 0.75, 0.5);                       // ngực
    g.fillStyle = ink(BROWN_D, 'print'); for (const x of [-0.8, -0.2, 0.4]) D.poly(g, [[x, 1.9], [x + 0.12, 2.2], [x + 0.24, 1.9]]);
    g.fillStyle = ink(HEAD); D.ell(g, 1.2, 2.9, 0.55, 0.55);                       // đầu
    g.fillStyle = ink(BEAK); D.poly(g, [[1.6, 3.1], [2.3, 2.8], [2.15, 2.5], [1.9, 2.62], [1.7, 2.5]]);   // mỏ móc
    fangRow(g, ink, 1.75, 2.05, 2.6, 0.1, 2, '#e8d8b8', 1);                        // răng mỏ
    brow(g, ink, 1.35, 3.3, 0.4, 1, INK, 0.05);                                    // lông mày giận
    slitEye(g, ink, 1.35, 3.05, 0.14, 0.12, '#ffd23a', 1, INK);
  }, 7.4, 5.2, 'hawk', (P) => P.glow((g) => {
    g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(1.35, 3.05, 0.16, 0.14, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 7. mumak: voi khổng lồ, tấm giáp đỏ trên lưng, ngà cong, tai xoè, vòi rủ (nhìn nghiêng) ------------------
function mumak() {
  const BODY = '#8a6440', BODY_D = '#6a4a2c', EAR = '#7a5a34', BLANKET = '#7a1e14', GOLD = '#e0b245', IVORY = '#f4ead2', LEG = '#6a4a2c', INK = '#2a1a0c';
  return piece((g, ink) => {
    g.fillStyle = ink(LEG); for (const x of [-2.0, -1.0, 1.0, 1.9]) D.rect(g, x - 0.52, 0, 1.04, 2.3, 0.45);   // bốn chân mập
    g.fillStyle = ink('#3a2a1a'); for (const x of [-2.0, -1.0, 1.0, 1.9]) D.ell(g, x, 0.15, 0.55, 0.28);   // móng
    g.fillStyle = ink(BODY); D.ell(g, 0, 3.0, 2.8, 1.5);                           // thân
    g.fillStyle = ink(BODY_D); D.ell(g, 0.2, 2.2, 2.4, 0.55);                      // bụng bóng
    g.fillStyle = ink(BLANKET); D.ell(g, 0.0, 4.0, 2.5, 0.75);                     // tấm giáp lưng
    g.fillStyle = ink(GOLD); for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) spike(g, x - 0.22, 4.4, x + 0.22, 4.4, x, 5.0);   // gai giáp
    crack(g, ink, [[-0.8, 2.5], [-0.4, 2.8], [-0.7, 3.2]], 0.03, INK);            // sẹo trên hông
    g.fillStyle = ink(BODY); tube(g, [[-2.8, 3.5], [-3.4, 2.6], [-3.5, 1.9]], [0.18, 0.12, 0.1]);   // đuôi
    g.fillStyle = ink(BODY); D.ell(g, 3.1, 3.2, 1.2, 1.3);                         // đầu
    g.fillStyle = ink(EAR); D.ell(g, 2.2, 3.0, 1.5, 1.55);                         // tai xoè
    g.fillStyle = ink(BODY); D.ell(g, 3.1, 3.2, 1.2, 1.3);
    g.fillStyle = ink(BODY_D); tube(g, [[3.9, 2.4], [4.7, 1.3], [4.4, 0.2]], [0.5, 0.4, 0.3]);   // vòi
    g.fillStyle = ink(IVORY); spike(g, 3.9, 2.4, 4.3, 2.6, 5.4, 1.7); spike(g, 3.6, 2.1, 4.0, 2.0, 4.8, 0.9);   // hai ngà cong
    g.fillStyle = ink(INK, 'print'); tube(g, [[4.2, 2.5], [4.9, 2.0], [5.2, 1.7]], [0.04, 0.03, 0.02]);
    brow(g, ink, 3.6, 4.0, 0.45, 1, INK, 0.06);                                    // lông mày giận
    slitEye(g, ink, 3.6, 3.7, 0.16, 0.14, '#ff3a1a', 1, INK);                      // mắt khe đỏ
    g.fillStyle = ink(GOLD); D.poly(g, [[2.2, 4.1], [2.6, 4.1], [2.5, 3.6], [2.2, 3.6]]);   // trang sức
  }, 11.4, 6.6, 'mumak', null);
}

// ---- 8. nazgul: kỵ sĩ đen áo choàng rách, mũ vương miện bạc, gươm đen, mắt xanh lạnh ------------------------
function nazgul() {
  const ROBE = '#15121e', ROBE_L = '#2a2636', VOID = '#050408', CROWN = '#d8dce8', SWORD = '#8d97a9', EYE = '#9fd8ff';
  return piece((g, ink) => {
    g.fillStyle = ink(ROBE);
    D.poly(g, [[-0.9, 4.6], [0.9, 4.6], [1.4, 3.4], [1.7, 1.8], [1.5, 0.9], [1.0, 1.4], [0.6, 0.0], [0.1, 0.9], [-0.3, 0.1], [-0.8, 1.2], [-1.4, 0.7], [-1.6, 1.9], [-1.3, 3.4]]);
    g.fillStyle = ink(ROBE_L); D.poly(g, [[-0.25, 4.5], [0.25, 4.5], [0.45, 1.2], [-0.1, 1.2]]);   // nếp áo
    crack(g, ink, [[-0.9, 3.0], [-0.5, 2.6], [-0.8, 2.1]], 0.03, VOID);            // áo rách
    g.fillStyle = ink(ROBE); tube(g, [[-1.0, 4.3], [-1.6, 3.6], [-1.7, 2.8]], [0.32, 0.26, 0.22]);   // tay trái giơ
    D.ell(g, -1.7, 2.7, 0.24, 0.22);
    g.fillStyle = ink('#2a2a34'); spike(g, -1.9, 2.5, -1.75, 2.4, -2.0, 2.0); spike(g, -1.6, 2.5, -1.45, 2.4, -1.5, 2.0);   // móng tay
    g.fillStyle = ink(ROBE_L); for (const s of [-1, 1]) D.ell(g, s * 1.0, 4.45, 0.42, 0.3);   // vai
    g.fillStyle = ink(ROBE); tube(g, [[1.0, 4.3], [1.4, 3.6], [1.45, 2.4]], [0.3, 0.24, 0.2]);   // tay phải cầm gươm
    g.fillStyle = ink(SWORD); D.poly(g, [[1.3, 2.6], [1.55, 2.6], [1.8, 0.0], [1.45, 0.0], [1.22, 0.1]]);
    g.fillStyle = ink('#3a3440'); D.rect(g, 1.0, 2.5, 0.9, 0.14, 0.05);            // chuôi gươm
    g.fillStyle = ink(ROBE_L); D.rect(g, -0.35, 4.3, 0.7, 0.9, 0.2);               // cổ
    g.fillStyle = ink(VOID); D.ell(g, 0, 5.55, 0.55, 0.62);                        // hốc mũ
    g.fillStyle = ink(ROBE); D.ell(g, 0, 6.0, 0.8, 0.85);                          // mũ trùm
    g.fillStyle = ink(CROWN); D.poly(g, [[-0.7, 6.4], [-1.0, 7.4], [-0.42, 6.7], [0, 7.5], [0.42, 6.7], [1.0, 7.4], [0.7, 6.4]]);   // vương miện nhọn
    g.fillStyle = ink(VOID); D.ell(g, 0, 5.5, 0.48, 0.52);
    g.fillStyle = ink(EYE, 'print'); for (const s of [-1, 1]) D.poly(g, [[s * 0.1, 5.62], [s * 0.36, 5.66], [s * 0.1, 5.56], [s * 0.36, 5.6]]);   // khe mắt
  }, 4.6, 7.6, 'nazgul', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.22, 5.6, 0.16, 0.06, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 9. crystalcrab: cua hang tinh thể, mai pha lê nhiều mặt, càng kẹp, mắt cuống hồng ---------------------
function crystalcrab() {
  const SHELL = '#4f9ab0', LIGHT = '#8fd0e0', DARK = '#2e6e88', PALE = '#d8f4fc', LEG = '#3f8aa4', EYE = '#ff2a4a', INK = '#2a0a14';
  return piece((g, ink) => {
    g.fillStyle = ink(LEG);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) tube(g, [[s * 1.0, 1.2 - i * 0.4], [s * (1.8 + i * 0.2), 0.7 - i * 0.3], [s * (2.4 + i * 0.2), 0.0]], [0.13, 0.1, 0.07]);
    g.fillStyle = ink(PALE);                                                       // càng kẹp
    for (const s of [-1, 1]) {
      tube(g, [[s * 1.2, 1.9], [s * 2.2, 2.2]], [0.3, 0.26]);
      D.poly(g, [[s * 2.2, 2.4], [s * 3.1, 3.0], [s * 2.9, 3.3], [s * 2.1, 2.8]]);
      D.poly(g, [[s * 2.2, 2.1], [s * 3.0, 1.5], [s * 2.6, 1.3], [s * 2.0, 1.85]]);
      spike(g, s * 2.3, 2.8, s * 2.8, 3.15, s * 2.55, 3.5); spike(g, s * 2.3, 1.9, s * 2.75, 1.5, s * 2.5, 1.2);   // răng càng
    }
    g.fillStyle = ink(DARK); D.poly(g, [[-1.5, 1.5], [-1.1, 2.6], [-0.4, 3.2], [0, 1.8]]); D.poly(g, [[1.5, 1.5], [1.1, 2.6], [0.4, 3.2], [0, 1.8]]);
    g.fillStyle = ink(SHELL); D.poly(g, [[-1.5, 1.4], [-1.1, 2.5], [-0.4, 3.1], [0.4, 3.1], [1.1, 2.5], [1.5, 1.4], [0.9, 0.9], [-0.9, 0.9]]);   // mai
    g.fillStyle = ink(LIGHT); D.poly(g, [[-0.9, 1.5], [-0.4, 3.0], [0.0, 2.0], [-0.3, 1.2]]); D.poly(g, [[0.9, 1.5], [0.4, 3.0], [0.0, 2.0], [0.3, 1.2]]);
    g.fillStyle = ink(PALE); D.poly(g, [[-0.3, 2.1], [0.3, 2.1], [0.0, 2.7]]);       // mảnh sáng giữa mai
    crack(g, ink, [[-0.6, 2.4], [-0.2, 1.9], [-0.5, 1.5]], 0.03, DARK);
    g.fillStyle = ink(PALE); fangRow(g, ink, -0.8, 0.8, 1.0, 0.3, 5, PALE, 1);     // răng miệng dưới mai
    g.fillStyle = ink(PALE);
    for (const s of [-1, 1]) tube(g, [[s * 0.5, 3.0], [s * 0.7, 3.7]], [0.09, 0.08]);   // cuống mắt
    for (const s of [-1, 1]) { D.ell(g, s * 0.7, 3.8, 0.2, 0.2); }
    for (const s of [-1, 1]) { brow(g, ink, s * 0.7, 4.12, 0.36, s, INK, 0.05); }   // lông mày giận
    for (const s of [-1, 1]) slitEye(g, ink, s * 0.7, 3.8, 0.14, 0.13, EYE, s, INK);
    g.fillStyle = ink(PALE); for (const x of [-0.6, 0, 0.6]) spike(g, x - 0.15, 3.05, x + 0.15, 3.05, x, 3.5);   // gai trên mai
  }, 8.2, 5.4, 'crystal crab', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.7, 3.8, 0.14, 0.13, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 10. sandworm: giun cát trồi khỏi cát, thân đốt, miệng tròn răng nhọn xoay vào trong --------------------
function sandworm() {
  const SKIN = '#a8703a', RING = '#5a3418', TOOTH = '#fff4dc', MAW = '#3a140a', SAND = '#e0b070', INK = '#1a0a06';
  const body = [[0, 0.6], [-0.9, 2.2], [0.5, 3.7], [0, 5.5]];
  const rs = [1.0, 0.85, 0.75, 0.7];
  return piece((g, ink) => {
    g.fillStyle = ink(SAND); D.ell(g, 0, 0.2, 2.6, 0.7);                           // gò cát
    g.fillStyle = ink(SKIN); tube(g, body, rs);                                    // thân
    g.fillStyle = ink(RING, 'print');
    for (let i = 1; i <= 9; i++) { const [x, y] = along(body, i / 10), r = rs[0] + (rs[3] - rs[0]) * (i / 10); D.ell(g, x, y, r * 0.95, r * 0.22); }
    g.fillStyle = ink(RING); D.ell(g, 0, 5.6, 1.3, 1.2);                           // vành miệng
    for (let i = 0; i < 6; i++) {                                                  // gai toả quanh vành
      const a = (i / 6) * Math.PI * 2 + 0.5;
      spike(g, Math.cos(a - 0.2) * 1.15, 5.6 + Math.sin(a - 0.2) * 1.1, Math.cos(a + 0.2) * 1.15, 5.6 + Math.sin(a + 0.2) * 1.1, Math.cos(a) * 1.7, 5.6 + Math.sin(a) * 1.6);
    }
    g.fillStyle = ink(MAW); D.ell(g, 0, 5.6, 0.95, 0.9);                           // lòng miệng
    g.fillStyle = ink(TOOTH);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r0 = 0.96, r1 = 0.42;
      D.poly(g, [[Math.cos(a - 0.14) * r0, 5.6 + Math.sin(a - 0.14) * r0 * 0.94], [Math.cos(a) * r1, 5.6 + Math.sin(a) * r1 * 0.94], [Math.cos(a + 0.14) * r0, 5.6 + Math.sin(a + 0.14) * r0 * 0.94]]);
    }
    brow(g, ink, -1.0, 6.7, 0.42, -1, INK, 0.05); brow(g, ink, 1.0, 6.7, 0.42, 1, INK, 0.05);   // lông mày giận
    slitEye(g, ink, -1.0, 6.25, 0.15, 0.14, '#ffb13b', -1, INK); slitEye(g, ink, 1.0, 6.25, 0.15, 0.14, '#ffb13b', 1, INK);
    g.fillStyle = ink('#f7c27a', 'print'); for (const [x, y] of [[-1.5, 1.4], [1.3, 1.9], [-0.9, 3.2], [0.8, 4.6], [-1.8, 0.4], [1.7, 0.6]]) D.ell(g, x, y, 0.06, 0.06);
  }, 7.4, 7.9, 'sandworm', (P) => P.glow((g) => {
    g.fillStyle = '#ffb13b'; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 0.3, 5.6 + Math.sin(a) * 0.28, 0.06, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 11. icewolf: sói băng, lông xanh trắng, gai băng dựng trên lưng, mắt lam sáng (nhìn nghiêng) ------------
function icewolf() {
  const FUR = '#a8bccd', FUR_L = '#c8dae6', FUR_D = '#5a7290', ICE = '#7fd8ef', ICE_L = '#e6fbff', NOSE = '#1a2a38', EYE = '#7fe9ff', INK = '#1a2a38';
  return piece((g, ink) => {
    g.fillStyle = ink(FUR_D);                                                      // chân (lớp dưới)
    for (const x of [-1.5, -0.9, 0.9, 1.5]) D.rect(g, x - 0.2, 0, 0.4, 2.1, 0.15);
    g.fillStyle = ink(FUR); tube(g, [[-1.9, 2.8], [-2.7, 3.4], [-3.4, 3.1]], [0.34, 0.42, 0.24]);   // đuôi bông
    g.fillStyle = ink(FUR_D); D.ell(g, -0.1, 2.25, 1.75, 0.4);                     // bụng bóng
    g.fillStyle = ink(FUR); D.ell(g, -0.1, 2.6, 1.9, 0.8);                         // thân
    D.ell(g, 1.2, 2.8, 0.75, 0.8);                                                 // ngực
    tube(g, [[1.3, 3.0], [2.0, 3.5]], [0.55, 0.5]);                                // cổ
    g.fillStyle = ink(ICE); for (const x of [-1.1, -0.2, 0.7]) spike(g, x - 0.3, 3.1, x + 0.3, 3.1, x + 0.02, 4.3);   // gai băng cao
    g.fillStyle = ink(ICE_L); for (const x of [-1.1, -0.2, 0.7]) D.poly(g, [[x - 0.12, 3.3], [x + 0.12, 3.3], [x + 0.0, 3.8]]);
    g.fillStyle = ink(FUR_D); D.poly(g, [[2.0, 4.0], [2.1, 4.9], [2.6, 4.1]]); D.poly(g, [[2.5, 4.0], [2.8, 4.7], [3.0, 4.0]]);   // tai nhọn
    g.fillStyle = ink(FUR_L); D.ell(g, 2.3, 3.5, 0.7, 0.6);                        // đầu
    D.poly(g, [[2.8, 3.4], [3.9, 3.2], [3.8, 2.9], [2.8, 3.0]]);                   // mõm
    g.fillStyle = ink(NOSE); D.ell(g, 3.85, 3.15, 0.1, 0.1);
    brow(g, ink, 2.5, 4.05, 0.42, 1, INK, 0.05);                                   // lông mày giận
    slitEye(g, ink, 2.5, 3.7, 0.15, 0.12, EYE, 1, INK);
    fangRow(g, ink, 2.9, 3.6, 2.95, 0.3, 4, '#f4fbff', -1);                        // nanh
    fangRow(g, ink, 3.0, 3.5, 3.0, 0.1, 2, '#f4fbff', 1);
    g.fillStyle = ink(ICE_L, 'print'); for (const [x, y] of [[-2.4, 3.2], [-0.5, 2.5], [1.2, 2.2]]) D.ell(g, x, y, 0.1, 0.08);
  }, 7.4, 5.0, 'ice wolf', (P) => P.glow((g) => {
    g.fillStyle = EYE; g.beginPath(); g.ellipse(2.5, 3.7, 0.2, 0.14, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 12. jungleserpent: rắn rừng xoè mang (cobra), mắt vằn ở mang, lưỡi đỏ, cuộn thân ----------------------
function jungleserpent() {
  const SCALE = '#2f7a3a', HOOD = '#2f7a3a', HOOD_D = '#1a4a22', BAND = '#d8f060', COIL = '#245a2c', TONGUE = '#e0503a', EYE = '#ffd23a', TOOTH = '#fff4dc', INK = '#1a0a06';
  return piece((g, ink) => {
    g.fillStyle = ink(COIL); D.ell(g, -1.4, 0.9, 0.85, 0.5); D.ell(g, 1.4, 0.9, 0.85, 0.5); D.ell(g, 0, 0.6, 2.2, 0.55);   // cuộn đáy
    g.fillStyle = ink(SCALE); tube(g, [[0, 1.2], [0, 3.0]], [0.55, 0.5]);          // cổ
    g.fillStyle = ink(HOOD_D); D.poly(g, [[-0.4, 3.0], [-1.7, 4.3], [-1.9, 5.6], [-1.0, 6.5], [0, 6.6], [1.0, 6.5], [1.9, 5.6], [1.7, 4.3], [0.4, 3.0]]);   // mang (lớp sau)
    g.fillStyle = ink(HOOD); D.poly(g, [[-0.3, 3.0], [-1.5, 4.3], [-1.7, 5.5], [-0.9, 6.2], [0, 6.3], [0.9, 6.2], [1.7, 5.5], [1.5, 4.3], [0.3, 3.0]]);
    g.fillStyle = ink(HOOD_D); spike(g, -1.6, 4.4, -1.4, 4.6, -2.3, 4.8); spike(g, 1.6, 4.4, 1.4, 4.6, 2.3, 4.8);   // gai mép mang
    g.fillStyle = ink(BAND, 'print'); for (const y of [3.7, 4.5, 5.3]) D.poly(g, [[-1.5, y], [-1.2, y + 0.18], [-0.9, y], [-0.6, y + 0.18], [-0.3, y], [0, y + 0.18], [0.3, y], [0.6, y + 0.18], [0.9, y], [1.2, y + 0.18], [1.5, y], [1.5, y - 0.12], [-1.5, y - 0.12]]);
    g.fillStyle = ink('#f2e7b0'); for (const s of [-1, 1]) D.ell(g, s * 0.9, 5.2, 0.42, 0.42);    // vòng mắt trên mang
    brow(g, ink, -0.9, 5.7, 0.55, -1, INK, 0.06); brow(g, ink, 0.9, 5.7, 0.55, 1, INK, 0.06);   // lông mày giận
    for (const s of [-1, 1]) slitEye(g, ink, s * 0.9, 5.2, 0.34, 0.34, '#ff3a1a', s, INK);
    g.fillStyle = ink(HOOD); D.ell(g, 0, 6.2, 0.5, 0.42);                          // đầu
    fangRow(g, ink, -0.32, 0.32, 5.9, 0.3, 2, TOOTH, -1);                          // nanh
    g.fillStyle = ink(EYE, 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.2, 6.35, 0.09, 0.08);
    g.fillStyle = ink(TONGUE); tube(g, [[0, 5.9], [0, 6.0]], [0.04, 0.04]);       // lưỡi
    D.poly(g, [[0, 5.9], [-0.12, 5.6], [0, 5.7], [0.12, 5.6]]);
  }, 4.6, 6.9, 'jungle serpent', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.2, 6.35, 0.13, 0.11, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 13. talisman: lá bùa ma, giấy vàng có chữ đỏ, con dấu, dải giấy lượn bên dưới, mắt lam ma quái --------
function talisman() {
  const PAPER = '#e4c880', PAPER_D = '#b8924a', RED = '#8a1a14', SEAL = '#a8321e', EYE = '#9fe9ff', INK = '#2a1a10', TOOTH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(PAPER_D);                                                    // dải giấy lượn (lớp dưới)
    D.poly(g, [[-1.0, 1.5], [-1.5, 0.9], [-1.1, 0.4], [-1.5, 0.0], [-0.9, 0.2], [-0.5, 0.0], [-0.1, 1.2]]);
    D.poly(g, [[1.0, 1.5], [1.5, 0.9], [1.1, 0.4], [1.5, 0.0], [0.9, 0.2], [0.5, 0.0], [0.1, 1.2]]);
    g.fillStyle = ink(PAPER); D.poly(g, [[-0.3, 1.5], [-0.25, 0.4], [0.0, 0.0], [0.25, 0.4], [0.3, 1.5]]);   // dải giữa
    g.fillStyle = ink(PAPER); D.rect(g, -1.1, 1.2, 2.2, 4.4, 0.15);                // thân bùa
    crack(g, ink, [[-0.8, 4.2], [-0.4, 3.7], [-0.75, 3.2]], 0.03, INK);            // vết rách
    g.fillStyle = ink(PAPER_D, 'print'); D.rect(g, -0.9, 1.4, 1.8, 0.06); D.rect(g, -0.9, 5.2, 1.8, 0.06);   // viền in
    g.fillStyle = ink(RED, 'print'); for (const y of [3.0, 2.5, 2.0]) tube(g, [[-0.6, y], [0.6, y + 0.1]], [0.07, 0.07]);   // nét chữ
    tube(g, [[0, 2.9], [0, 1.9]], [0.07, 0.07]);
    g.fillStyle = ink(SEAL); D.rect(g, -0.45, 4.0, 0.9, 0.95, 0.1);                // con dấu
    g.fillStyle = ink(PAPER, 'print'); D.rect(g, -0.25, 4.2, 0.5, 0.55, 0.06);
    g.fillStyle = ink(SEAL, 'print'); D.rect(g, -0.1, 4.33, 0.2, 0.3, 0.04);
    brow(g, ink, -0.36, 3.05, 0.5, -1, INK, 0.05); brow(g, ink, 0.36, 3.05, 0.5, 1, INK, 0.05);   // lông mày giận
    for (const s of [-1, 1]) slitEye(g, ink, s * 0.36, 2.6, 0.2, 0.22, EYE, s, INK);              // mắt khe
    g.fillStyle = ink('#3a1a10', 'print'); D.poly(g, [[-0.4, 1.98], [0.4, 1.98], [0.2, 1.84], [-0.2, 1.84]]);   // miệng
    fangRow(g, ink, -0.38, 0.38, 1.98, 0.22, 4, TOOTH, -1);                        // nanh
    fangRow(g, ink, -0.3, 0.3, 1.84, 0.16, 3, TOOTH, 1);
  }, 3.4, 5.8, 'talisman', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.36, 2.6, 0.17, 0.19, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 14. scarecrow: bù nhìn đồng cỏ, bao vải đầu, mắt chữ X, mũ rơm, quạ đậu vai -----------------------------
function scarecrow() {
  const BURLAP = '#9a7a40', BURLAP_L = '#b8964e', STRAW = '#d8b04a', WOOD = '#4a3420', DENIM = '#3a4a62', HAT = '#2a1c10', CROW = '#15121a', BAND = '#7a1e14', TOOTH = '#f4ead2', INK = '#2a1a10';
  return piece((g, ink) => {
    g.fillStyle = ink(WOOD); D.rect(g, -0.12, 0, 0.24, 6.6, 0.05);                 // cột (cắm dưới đất)
    g.fillStyle = ink(DENIM); D.rect(g, -0.85, 0.3, 0.7, 2.0, 0.2); D.rect(g, 0.15, 0.3, 0.7, 2.0, 0.2);   // quần
    g.fillStyle = ink(WOOD); D.rect(g, -0.95, 0.0, 0.85, 0.4, 0.15); D.rect(g, 0.1, 0.0, 0.85, 0.4, 0.15);  // ủng
    g.fillStyle = ink(BURLAP); D.rect(g, -1.05, 1.9, 2.1, 2.6, 0.35);             // thân bao vải
    g.fillStyle = ink(BURLAP_L, 'print'); D.rect(g, -0.6, 2.3, 0.5, 0.45, 0.08); D.rect(g, 0.3, 3.1, 0.45, 0.4, 0.08);   // mảnh vá
    crack(g, ink, [[0.5, 2.0], [0.7, 2.6], [0.45, 3.0]], 0.03, INK);               // vết rách bao
    g.fillStyle = ink(DENIM); D.rect(g, -0.5, 3.7, 1.0, 0.2, 0.05);              // dây nịt
    g.fillStyle = ink(WOOD); D.rect(g, -2.5, 3.2, 5.0, 0.24, 0.1);                 // xà ngang tay
    g.fillStyle = ink(BURLAP); D.rect(g, -2.3, 2.5, 0.8, 1.0, 0.3); D.rect(g, 1.5, 2.5, 0.8, 1.0, 0.3);   // tay áo
    g.fillStyle = ink(STRAW); D.ell(g, -2.35, 2.4, 0.32, 0.3); D.ell(g, 2.35, 2.4, 0.32, 0.3);   // bàn tay rơm
    g.fillStyle = ink(STRAW); spike(g, -2.6, 2.5, -2.45, 2.55, -2.95, 2.1); spike(g, 2.6, 2.5, 2.45, 2.55, 2.95, 2.1);   // ngón rơm nhọn
    g.fillStyle = ink(BURLAP_L); D.ell(g, 0, 5.1, 0.95, 1.0);                      // đầu bao
    g.fillStyle = ink(STRAW); for (const [x, y, r] of [[-0.8, 6.0, 0.4], [-0.3, 6.1, 0.35], [0.4, 6.1, 0.4], [0.85, 5.9, 0.3]]) D.poly(g, [[x - 0.1, y - 0.2], [x, y + r], [x + 0.1, y - 0.2]]);   // rơm tóc
    g.fillStyle = ink(HAT); D.ell(g, 0, 5.9, 1.55, 0.3);                           // vành mũ
    spike(g, -1.55, 5.9, -1.2, 5.9, -1.9, 5.5); spike(g, 1.2, 5.9, 1.55, 5.9, 1.9, 5.5);   // vành mũ rách nhọn
    D.poly(g, [[-0.85, 5.9], [0.85, 5.9], [0.5, 6.9], [0.1, 7.2], [-0.4, 6.85]]);  // thân mũ
    g.fillStyle = ink(BAND); D.rect(g, -0.85, 6.0, 1.7, 0.14, 0.05);
    brow(g, ink, -0.36, 5.5, 0.42, -1, INK, 0.04); brow(g, ink, 0.36, 5.5, 0.42, 1, INK, 0.04);   // lông mày giận
    g.fillStyle = ink(INK, 'print');
    for (const s of [-1, 1]) { tube(g, [[s * 0.35 - 0.14, 5.4], [s * 0.35 + 0.14, 5.15]], [0.04, 0.04]); tube(g, [[s * 0.35 + 0.14, 5.4], [s * 0.35 - 0.14, 5.15]], [0.04, 0.04]); }
    g.fillStyle = ink('#3a1a10', 'print'); D.poly(g, [[-0.5, 4.8], [0.5, 4.8], [0.35, 4.66], [-0.35, 4.66]]);   // miệng khâu
    fangRow(g, ink, -0.42, 0.42, 4.8, 0.2, 4, TOOTH, -1);                          // răng khâu
    g.fillStyle = ink(CROW); D.ell(g, 1.25, 4.2, 0.42, 0.3); D.ell(g, 1.6, 4.45, 0.22, 0.2);   // quạ đậu vai
    D.poly(g, [[1.8, 4.5], [2.15, 4.4], [1.8, 4.3]]);
    D.poly(g, [[0.9, 4.2], [0.55, 4.5], [0.85, 4.05]]);
    slitEye(g, ink, 1.6, 4.5, 0.09, 0.08, '#ff7a2a', 1, CROW);                     // mắt quạ khe
  }, 5.6, 7.3, 'scarecrow', (P) => P.glow((g) => {
    g.fillStyle = '#ff7a2a'; g.beginPath(); g.arc(1.6, 4.5, 0.05, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 15. minotaur: ngưu đầu nhân giấy, đầu bò sừng cong, thân nâu, rìu sắt, vòng mũi vàng -------------------
function minotaur() {
  const HIDE = '#6a3418', HIDE_D = '#4a2410', HIDE_L = '#a06a4a', HORN = '#f4ead2', HOOF = '#1a0a04', STEEL = '#aeb7c0', RING = '#e0b245', CLOTH = '#2a1810', EYE = '#ff7a2a', INK = '#1a0a06', TOOTH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(HIDE_D); for (const x of [-0.9, 0.1]) D.rect(g, x, 0, 0.8, 2.6, 0.25);   // chân
    g.fillStyle = ink(HOOF); for (const x of [-0.5, 0.5]) D.ell(g, x, 0.15, 0.5, 0.24);
    g.fillStyle = ink(HIDE); D.poly(g, [[-1.2, 2.4], [1.2, 2.4], [1.6, 4.5], [1.0, 5.1], [-1.0, 5.1], [-1.6, 4.5]]);   // thân
    g.fillStyle = ink(HIDE_D); D.ell(g, -0.6, 3.9, 0.45, 0.6); D.ell(g, 0.6, 3.9, 0.45, 0.6);   // cơ ngực
    crack(g, ink, [[-0.2, 4.6], [0.1, 4.1], [-0.2, 3.6]], 0.03, INK);              // sẹo ngực
    crack(g, ink, [[1.0, 3.2], [1.3, 2.8]], 0.03, INK);
    g.fillStyle = ink(HIDE); tube(g, [[-1.5, 4.6], [-2.1, 3.3], [-2.0, 2.2]], [0.4, 0.32, 0.3]);   // tay trái
    tube(g, [[1.5, 4.5], [2.1, 3.4], [2.2, 2.4]], [0.4, 0.32, 0.3]);     // tay phải cầm rìu
    g.fillStyle = ink('#4a2a14'); tube(g, [[2.2, 1.2], [2.2, 5.0]], [0.13, 0.13]);     // cán rìu
    g.fillStyle = ink(STEEL); spike(g, 2.2, 4.8, 2.2, 3.8, 3.5, 4.8); D.poly(g, [[2.2, 4.6], [3.3, 5.2], [3.4, 4.2], [2.2, 3.9]]);   // lưỡi rìu có gai
    g.fillStyle = ink('#d8dfe8', 'print'); D.poly(g, [[2.6, 4.7], [3.2, 4.9], [3.1, 4.5], [2.6, 4.4]]);
    g.fillStyle = ink(CLOTH); D.poly(g, [[-0.7, 2.5], [0.7, 2.5], [0.9, 1.4], [0.0, 1.0], [-0.9, 1.4]]);   // khố
    g.fillStyle = ink(RING, 'print'); D.rect(g, -0.85, 2.2, 1.7, 0.1, 0.03);
    g.fillStyle = ink(HIDE); D.rect(g, -0.55, 4.8, 1.1, 0.6, 0.2);                 // cổ
    D.ell(g, 0, 5.9, 0.95, 0.9);                          // đầu bò
    g.fillStyle = ink(HIDE_L); D.ell(g, 0, 5.2, 0.6, 0.45);                        // mõm
    fangRow(g, ink, -0.45, 0.45, 4.85, 0.3, 4, TOOTH, -1);                         // nanh trên
    fangRow(g, ink, -0.38, 0.38, 4.7, 0.22, 3, TOOTH, 1);                          // nanh dưới
    g.fillStyle = ink(RING); D.ell(g, 0, 4.92, 0.14, 0.1);                         // vòng mũi
    g.fillStyle = ink(HORN);
    for (const s of [-1, 1]) spike(g, s * 0.5, 6.3, s * 1.0, 6.2, s * 2.1, 7.6);
    g.fillStyle = ink(HIDE_D); for (const s of [-1, 1]) D.poly(g, [[s * 0.2, 6.5], [s * 0.6, 6.2], [s * 0.9, 6.3], [s * 0.5, 6.7]]);   // trán
    brow(g, ink, -0.42, 6.38, 0.5, -1, INK, 0.06); brow(g, ink, 0.42, 6.38, 0.5, 1, INK, 0.06);   // lông mày giận
    for (const s of [-1, 1]) slitEye(g, ink, s * 0.42, 6.05, 0.17, 0.14, EYE, s, INK);
  }, 9.6, 9.4, 'minotaur', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.42, 6.05, 0.19, 0.15, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 16. skyjelly: sứa trời trôi trên mây, chuông tím có viền răng, xúc tu lượn, lõi sáng --------------------
function skyjelly() {
  const BELL = '#9a8ae0', BELL_L = '#d8ccff', BELL_D = '#6a58b0', TENT = '#5a4aa8', GLOW = '#c9f0ff', TOOTH = '#fff4dc', INK = '#2a1a4a';
  const dome = arcPts(0, 4.2, 2.1, 1.8, Math.PI, 0, 20);                          // vòm chuông (trái -> phải qua trên)
  const scallop = [];                                                              // viền răng cưa dưới chuông
  for (let i = 0; i <= 10; i++) { const x = 2.1 - (4.2 * i) / 10; scallop.push([x, 4.2 - (i % 2 ? 0.45 : 0)]); }
  const bell = [...dome.slice(0, -0), ...scallop.slice(1)];
  return piece((g, ink) => {
    g.fillStyle = ink(TENT);
    for (const [x0, ph, amp] of [[-1.5, 0.4, 0.42], [-0.7, 2.0, 0.34], [0.5, 3.6, 0.36], [1.4, 5.1, 0.42], [0.0, 1.2, 0.3]]) {
      // xúc tu uốn lượn như dải dây mềm (không thẳng như chân nhện), đầu phình
      const pts = [], rs = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, y = 4.4 - 4.25 * t, x = x0 + amp * Math.sin(t * Math.PI * 1.6 + ph) * (0.5 + 0.5 * t);
        pts.push([x, y]); rs.push(0.2 - 0.1 * t);
      }
      tube(g, pts, rs);
      const [ex, ey] = pts[pts.length - 1];
      g.fillStyle = ink(BELL_D); D.ell(g, ex, ey, 0.13, 0.11);                       // đầu xúc tu phình nhẹ
      g.fillStyle = ink(TENT);
    }
    g.fillStyle = ink(BELL); D.poly(g, bell);                                       // chuông
    g.fillStyle = ink(BELL_D); spike(g, -0.6, 5.95, -0.3, 5.95, -0.45, 6.8); spike(g, 0.3, 5.95, 0.6, 5.95, 0.45, 6.8);   // sừng đỉnh
    g.fillStyle = ink(BELL_D); D.poly(g, [...arcPts(0, 3.9, 1.5, 1.2, Math.PI * 0.9, Math.PI * 0.1, 14), [0.6, 3.6], [-0.6, 3.6]]);   // lớp trong
    g.fillStyle = ink(BELL_L); D.ell(g, 0, 4.8, 0.9, 0.7);                         // bóng sáng đỉnh
    g.fillStyle = ink(TOOTH); fangRow(g, ink, -2.0, 2.0, 4.2, 0.36, 8, TOOTH, -1);   // răng viền chuông
    brow(g, ink, -0.75, 5.0, 0.5, -1, INK, 0.06); brow(g, ink, 0.75, 5.0, 0.5, 1, INK, 0.06);   // lông mày giận
    for (const s of [-1, 1]) slitEye(g, ink, s * 0.75, 4.6, 0.24, 0.21, '#ff5a8a', s, INK);
    g.fillStyle = ink(GLOW, 'print'); for (const [x, y] of [[-1.1, 3.6], [0.9, 3.7], [-0.4, 2.6], [0.5, 3.0]]) D.ell(g, x, y, 0.1, 0.1);
  }, 5.0, 6.3, 'sky jelly', (P) => P.glow((g) => {
    g.fillStyle = GLOW; g.beginPath(); g.ellipse(0, 3.9, 0.35, 0.3, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 17. wargrider2: kỵ sói bản làm lại: sói sẫm lớn hơn, kỵ sĩ có mũ kín khe mắt sáng, khiên đỏ, thương có cờ --
function wargrider2() {
  const WOLF = '#4f5e74', WOLF_D = '#343e52', WOLF_L = '#7a8aa4', IRON = '#6a7384', IRON_L = '#a8b0c0', CLOAK = '#a02a20', GOLD = '#e0b245', SHIELD = '#7a1e14', EYE = '#ff4d3a', INK = '#0a0a10';
  return piece((g, ink) => {
    g.fillStyle = ink(WOLF_D);                                                     // chân sói
    for (const x of [-1.5, -0.9, 0.8, 1.4]) D.rect(g, x - 0.18, 0, 0.36, 2.1, 0.12);
    g.fillStyle = ink(WOLF); tube(g, [[-1.9, 2.3], [-2.9, 3.0], [-3.5, 2.5]], [0.3, 0.2, 0.1]);   // đuôi
    tube(g, [[1.0, 2.5], [1.9, 2.7], [2.3, 2.7]], [0.55, 0.5, 0.45]);              // cổ
    D.ell(g, -0.4, 2.0, 2.0, 0.9);                                                 // thân
    g.fillStyle = ink(WOLF_D); D.ell(g, -0.4, 1.6, 1.8, 0.4);                      // bụng
    g.fillStyle = ink(WOLF_L); for (const x of [-1.1, -0.5, 0.1, 0.7]) spike(g, x - 0.25, 2.4, x + 0.25, 2.4, x, 3.7);   // bờm gai
    g.fillStyle = ink(WOLF); D.ell(g, 2.2, 2.7, 0.75, 0.62);                       // đầu sói
    D.poly(g, [[2.7, 2.5], [3.7, 2.3], [3.6, 2.0], [2.6, 2.1]]);                   // mõm
    g.fillStyle = ink(WOLF_D); D.poly(g, [[1.9, 3.3], [1.9, 4.1], [2.4, 3.5]]); D.poly(g, [[2.4, 3.3], [2.6, 4.0], [2.9, 3.3]]);
    fangRow(g, ink, 3.0, 3.5, 2.1, 0.26, 3, '#f4fbff', -1);                        // nanh sói
    brow(g, ink, 2.3, 3.25, 0.4, 1, INK, 0.05);                                    // lông mày sói
    slitEye(g, ink, 2.3, 2.95, 0.13, 0.1, EYE, 1, INK);
    g.fillStyle = ink(IRON); D.ell(g, 0.1, 3.8, 0.85, 1.0);                        // thân giáp
    g.fillStyle = ink(IRON_L, 'print'); D.rect(g, -0.6, 3.3, 1.4, 0.08, 0.03);
    g.fillStyle = ink(CLOAK); D.poly(g, [[-0.5, 4.5], [-1.9, 3.4], [-1.7, 2.5], [-0.5, 3.1]]);   // áo choàng bay
    crack(g, ink, [[-1.4, 3.3], [-1.1, 2.9], [-1.5, 2.6]], 0.03, '#4a0e0a');       // áo rách
    g.fillStyle = ink(SHIELD); D.ell(g, -0.7, 3.6, 0.62, 0.72);                    // khiên
    g.fillStyle = ink(GOLD); D.ell(g, -0.7, 3.6, 0.22, 0.22);
    g.fillStyle = ink(IRON); D.ell(g, 0.2, 5.2, 0.62, 0.68);                       // mũ kín
    spike(g, -0.2, 5.8, 0.1, 5.8, -0.35, 6.6); spike(g, 0.4, 5.8, 0.7, 5.8, 0.9, 6.5);   // sừng mũ
    brow(g, ink, 0.0, 5.5, 0.5, -1, INK, 0.05); brow(g, ink, 0.45, 5.5, 0.5, 1, INK, 0.05);   // lông mày giận trên khe mắt
    g.fillStyle = ink('#0a0a10', 'print'); D.rect(g, -0.2, 5.25, 0.55, 0.12, 0.04);   // khe mắt
    g.fillStyle = ink(EYE, 'print'); D.rect(g, -0.05, 5.28, 0.25, 0.06, 0.02);
    g.fillStyle = ink(GOLD); D.poly(g, [[-0.1, 5.8], [0.4, 6.7], [0.8, 5.9]]);     // lông mũ
    g.fillStyle = ink(IRON_L); tube(g, [[0.5, 3.6], [3.2, 4.5]], [0.1, 0.08]);     // thương
    D.poly(g, [[3.1, 4.3], [3.9, 4.6], [3.1, 4.75]]);
    g.fillStyle = ink(CLOAK); D.poly(g, [[1.9, 4.45], [2.9, 4.6], [2.3, 4.0]]);    // cờ thương
  }, 8.0, 6.9, 'warg rider 2', (P) => P.glow((g) => {
    g.fillStyle = EYE; g.beginPath(); g.ellipse(2.3, 2.95, 0.12, 0.08, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- bảng quái --------------------------------------------------------------------------------------------------
const SPEC = {
  balrog:       { make: balrog, flat: true,  vi: 'Quỷ lửa',       en: 'Balrog',        blurb_vi: 'Bóng quỷ từ hầm sâu, roi lửa và bờm lửa cháy không tắt.', blurb_en: 'A demon of the deep halls, with a fiery whip and a mane of flame that never goes out.' },
  dragon:       { make: dragon, flat: true, vi: 'Rồng xanh',     en: 'Dragon',        blurb_vi: 'Rồng cổ đại cánh màng xoè kín trời, cổ cong như lưỡi liềm.', blurb_en: 'An ancient dragon whose membrane wings blot out the sky, its neck curved like a sickle.' },
  eagle:        { make: eagle, flat: true,      vi: 'Đại bàng',      en: 'Eagle',         blurb_vi: 'Chim săn trên đỉnh núi, sà xuống nhanh như mũi tên.', blurb_en: 'A hunter of the high peaks that dives faster than an arrow.' },
  fellbeast:    { make: fellbeast, flat: true,  vi: 'Thú bóng ma',   en: 'Fellbeast',     blurb_vi: 'Thú bay cánh da dơi, hàm đầy nanh, cưỡi lên thì đừng nhìn xuống.', blurb_en: 'A flying beast with bat-leather wings and a jaw full of fangs; do not look down while mounted.' },
  gollum:       { make: gollum, flat: true, scale: 1.2, vi: 'Gollum', en: 'Gollum', blurb_vi: 'Sinh vật nhỏ, xanh xao, sống dưới hầm nước, thèm thứ gì đó không phải của mình.', blurb_en: 'A small, pale creature of the underground pools, craving something that is not its own.' },
  hawk:         { make: hawk, flat: true, vi: 'Diều hâu',      en: 'Hawk',          blurb_vi: 'Chim săn bay vòng trên trời, mắt vàng nhìn thấy mọi bước đi.', blurb_en: 'A hunting bird circling the sky, its yellow eyes spotting every step.' },
  mumak:        { make: mumak, flat: true, vi: 'Voi ma mút',    en: 'Mumak',         blurb_vi: 'Voi khổng lồ mang giáp đỏ, ngà cong như lưỡi cày, húc đổ cả hàng quân.', blurb_en: 'A giant beast in red armour, with curved tusks that plough through a whole line.' },
  nazgul:       { make: nazgul, flat: true,  vi: 'Kỵ sĩ đen',     en: 'Nazgul',        blurb_vi: 'Kỵ sĩ áo choàng đen, vương miện bạc, gươm không bao giờ tra vỏ.', blurb_en: 'A black-robed rider with a silver crown, whose blade never returns to its sheath.' },
  crystalcrab:  { make: crystalcrab, flat: true, vi: 'Cua pha lê',   en: 'Crystal crab',  blurb_vi: 'Cua có mai pha lê nhiều mặt, càng kẹp như đá vỡ, ẩn trong hang tinh thể.', blurb_en: 'A crab with a faceted crystal shell and pincers like broken stone, hiding in crystal caves.' },
  sandworm:     { make: sandworm, flat: true,  vi: 'Giun cát',      en: 'Sandworm',      blurb_vi: 'Trồi lên từ cát sa mạc thủy tinh, miệng tròn đầy răng nhọn.', blurb_en: 'Rises from the glass desert sand, its round mouth full of sharp teeth.' },
  icewolf:      { make: icewolf, flat: true, vi: 'Sói băng',      en: 'Ice wolf',      blurb_vi: 'Sói núi tuyết, lông trắng như băng, gai băng dựng trên lưng.', blurb_en: 'A mountain wolf with frost-white fur and ice spikes rising along its back.' },
  jungleserpent:{ make: jungleserpent, flat: true, vi: 'Rắn rừng',  en: 'Jungle serpent', blurb_vi: 'Rắn độc xoè mang có mắt vằn, đứng dậy chặn đường giữa rừng rậm.', blurb_en: 'A venomous serpent with an eye-spotted hood, rearing up to block the jungle path.' },
  talisman:     { make: talisman, flat: true,  vi: 'Lá bùa ma',     en: 'Cursed charm',  blurb_vi: 'Lá bùa giấy vàng bay lơ lửng, chữ đỏ rơi xuống như máu.', blurb_en: 'A yellow paper charm floating in the air, its red letters dripping like blood.' },
  scarecrow:    { make: scarecrow, flat: true, vi: 'Bù nhìn',       en: 'Scarecrow',     blurb_vi: 'Bù nhìn đồng cỏ đứng im từ mùa gặt, quạ đậu trên vai không bao giờ bay đi.', blurb_en: 'A field scarecrow that has stood still since harvest, with a crow on its shoulder that never flies off.' },
  minotaur:     { make: minotaur, flat: true,  vi: 'Ngưu đầu nhân', en: 'Minotaur',      blurb_vi: 'Đầu bò thân người, cầm rìu sắt, canh giữ lối vào hầm đá.', blurb_en: 'A bull-headed warrior with an iron axe, guarding the gate of the stone labyrinth.' },
  skyjelly:     { make: skyjelly, flat: true,  vi: 'Sứa trời',      en: 'Sky jelly',     blurb_vi: 'Sứa trôi trên đảo trời, xúc tu quét qua mây như tơ.', blurb_en: 'A jellyfish drifting above the sky islands, its tendrils sweeping the clouds like silk.' },
  wargrider2:   { make: wargrider2, flat: true, vi: 'Kỵ sói (bản 2)', en: 'Warg rider II', blurb_vi: 'Kỵ sĩ mũ kín cưỡi sói sẫm, khiên đỏ, ngọn thương treo cờ. Đi đâu, khói cũng bốc lên theo vó.', blurb_en: 'A closed-helm rider on a dark warg, red shield on his arm and a bannered lance. Wherever he rides, smoke trails from the hooves.' },
};

export const MONSTER2_KEYS = ['balrog', 'dragon', 'eagle', 'fellbeast', 'gollum', 'hawk', 'mumak', 'nazgul',
  'crystalcrab', 'sandworm', 'icewolf', 'jungleserpent', 'talisman', 'scarecrow', 'minotaur', 'skyjelly', 'wargrider2'];
export const MONSTER2_INFO = Object.fromEntries(MONSTER2_KEYS.map((k) => {
  const s = SPEC[k];
  return [k, { vi: s.vi, en: s.en, blurb_vi: s.blurb_vi, blurb_en: s.blurb_en }];
}));

/**
 * Dựng một quái giấy đợt 2. world: World (dùng world.card, world.cross). k: hạt giống nếp giấy.
 * Trả về hinge: h.group nằm tại gốc, đặt vị trí bằng h.group.position, bật lên bằng h.set(1, delay), h.reset(0).
 * Thêm h.group vào scene và h vào world.hinges (hoặc stageHinges). Không gọi hinge() thêm lần nữa.
 */
export function buildMonster2(world, key, k = 0) {
  const s = SPEC[key];
  if (!s) throw new Error(`buildMonster2: không có quái '${key}'`);
  const [pts, paint, holes] = s.make();
  // quái nhìn chính diện: thẻ phẳng; quái nhìn nghiêng (cổ, đuôi, thân ngang): thập giấy để có khối từ mọi phía
  const mesh = s.flat
    ? world.card(pts, paint, { back: 'mirror', seed: 900 + k, holes })
    : world.cross(pts, paint, { seed: 900 + k, angle: 60, holes });
  if (s.scale) mesh.scale.setScalar(s.scale);
  const h = hinge(mesh, { at: new THREE.Vector3(0, 0, 0), open: 0, size: 1 });
  h.update(0);
  h.key = key;
  return h;
}
