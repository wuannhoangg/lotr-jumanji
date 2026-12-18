// Quái giấy đợt 2 (bản 8, agent creatures): 8 quái thay mô hình .glb cũ, 8 quái mới cho vùng đất mới, và wargrider2
// (bản làm lại của wargrider). Dựng bằng papercraft như src/monsters.js: mỗi quái là [outline, paint] cho
// world.card / world.cross, buildMonster2 bọc thành hinge (h.group, h.set(0..1, delay), h.reset, h.update(dt)).
// Hệ toạ độ hình: đáy ở y = 0, x = 0 là tâm, đơn vị ~ ô bàn cờ / 3.4. Mặt quái nhìn về +z (camera).
// Mọi nét cắt phải nối nhau (fromDrawing giữ phần lớn nhất): chi tiết rời phải chồng lên thân.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { hinge } from 'papercraft/lib/paperkit-3d.js';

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
  const SKIN = '#3a1d1a', DEEP = '#22100e', LAVA = '#ff7a2a', FIRE = '#ffb13b', HORN = '#2e2420', EYE = '#ffd23a';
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
    g.fillStyle = ink(DEEP); D.ell(g, 0, 2.5, 1.25, 0.55);                         // bụng tối
    g.fillStyle = ink(SKIN); tube(g, [[-2.0, 4.6], [-3.0, 3.5], [-3.0, 2.3]], [0.6, 0.5, 0.42]);   // tay trái rủ
    tube(g, [[2.0, 4.6], [2.9, 5.5], [3.2, 6.3]], [0.55, 0.46, 0.4]);              // tay phải giơ roi
    g.fillStyle = ink(DEEP); tube(g, [[3.2, 6.3], [3.8, 5.2], [3.2, 3.8], [3.7, 2.6]], [0.1, 0.08, 0.06, 0.04]);   // roi
    g.fillStyle = ink(FIRE); D.poly(g, flame(3.7, 2.4, 0.5, 0.9, 0.2));
    g.fillStyle = ink(SKIN); D.ell(g, 0, 6.0, 1.0, 1.0);                           // đầu
    g.fillStyle = ink(HORN);
    for (const s of [-1, 1]) D.poly(g, [[s * 0.7, 6.6], [s * 1.5, 7.5], [s * 1.9, 7.6], [s * 1.5, 7.0], [s * 1.0, 6.4]]);
    g.fillStyle = ink(DEEP);
    for (const s of [-1, 1]) D.poly(g, [[s * 0.25, 6.32], [s * 0.8, 6.18], [s * 0.8, 6.04], [s * 0.25, 6.14]]);   // lông mày
    D.poly(g, [[-0.5, 5.4], [0.5, 5.4], [0.4, 5.12], [-0.4, 5.12]]);                // miệng
    g.fillStyle = ink('#f4efe0', 'print'); for (const x of [-0.35, -0.12, 0.12, 0.35]) D.poly(g, [[x - 0.06, 5.4], [x + 0.06, 5.4], [x, 5.22]]);
    g.fillStyle = ink(LAVA, 'print');                                              // vết dung nham
    tube(g, [[-0.9, 4.5], [-0.4, 3.9], [-0.8, 3.3], [-0.3, 2.8]], [0.07, 0.07, 0.06, 0.05]);
    tube(g, [[0.9, 4.4], [0.4, 3.7], [0.9, 3.0]], [0.07, 0.06, 0.05]);
  }, 9.4, 9.2, 'balrog', (P) => P.glow((g) => {
    g.fillStyle = EYE;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.42, 5.95, 0.2, 0.13, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = LAVA; g.beginPath(); g.moveTo(-0.9, 4.5); g.lineTo(-0.4, 3.9); g.lineTo(-0.8, 3.3); g.lineTo(-0.3, 2.8); g.lineTo(-0.2, 2.9); g.lineTo(-0.7, 3.4); g.lineTo(-0.3, 3.95); g.lineTo(-0.8, 4.5); g.closePath(); g.fill();
  }));
}

// ---- 2. dragon: rồng xanh xám, cánh màng mở, cổ cong, bụng kem; nhìn nghiêng (cắt chéo) ------------------------
function dragon() {
  const BODY = '#3f7a64', SHADE = '#2a5a48', BELLY = '#d8c58a', MEM = '#9cc4a6', MEM_D = '#6f9c7e', BONE = '#2a4a3c', EYE = '#ffb13b';
  const neck = [[1.2, 3.6], [2.0, 4.7], [2.5, 5.6]];
  return piece((g, ink) => {
    g.fillStyle = ink(MEM_D);                                                      // cánh xa (lớp dưới)
    D.poly(g, [[-0.2, 3.6], [-1.0, 5.6], [-2.3, 6.4], [-1.8, 5.2], [-3.2, 4.8], [-2.0, 3.9], [-1.0, 3.2]]);
    g.fillStyle = ink(MEM);                                                        // cánh gần
    D.poly(g, [[0.3, 3.7], [-0.5, 5.9], [-1.5, 6.6], [-1.0, 5.6], [-2.2, 5.5], [-1.4, 4.5], [-3.0, 4.1], [-1.5, 3.3], [-0.6, 3.1]]);
    g.fillStyle = ink(BONE, 'print');
    for (const [a, b] of [[[0.3, 3.7], [-1.5, 6.6]], [[0.3, 3.7], [-2.2, 5.5]], [[0.3, 3.7], [-3.0, 4.1]]]) tube(g, [a, b], [0.06, 0.04]);
    g.fillStyle = ink(SHADE);                                                      // chân
    D.rect(g, -1.7, 0, 0.7, 1.9, 0.25); D.rect(g, 0.5, 0, 0.6, 1.9, 0.22);
    D.poly(g, [[-1.8, 0], [-0.8, 0], [-0.9, 0.3], [-1.8, 0.3]]);
    g.fillStyle = ink(BODY); D.ell(g, -0.4, 2.9, 2.2, 1.15);                       // thân
    g.fillStyle = ink(BELLY); D.ell(g, 0.0, 2.2, 1.7, 0.5);                        // bụng
    g.fillStyle = ink(SHADE);
    for (const x of [-2.0, -1.2, -0.4, 0.4, 1.2]) D.poly(g, [[x - 0.3, 3.8], [x + 0.3, 3.8], [x, 4.5]]);   // gai lưng
    g.fillStyle = ink(BODY); tube(g, [[-1.9, 2.9], [-3.0, 2.0], [-3.9, 2.4]], [0.5, 0.3, 0.1]);   // đuôi
    g.fillStyle = ink(SHADE); D.poly(g, [[-3.9, 2.4], [-4.5, 2.9], [-4.2, 2.0]]);  // mũi đuôi
    g.fillStyle = ink(BODY); tube(g, neck, [0.6, 0.5, 0.42]);                      // cổ
    D.ell(g, 2.8, 5.9, 0.95, 0.55, 0.1);                                           // đầu
    D.poly(g, [[3.3, 6.1], [4.5, 5.8], [4.4, 5.55], [3.4, 5.55]]);                 // mõm
    g.fillStyle = ink(SHADE); D.poly(g, [[3.2, 5.5], [4.1, 5.45], [3.5, 5.15]]);   // hàm dưới
    g.fillStyle = ink(BONE); D.poly(g, [[2.3, 6.3], [1.9, 7.2], [2.6, 6.5]]);      // sừng
    g.fillStyle = ink('#fff6d8', 'print'); for (const x of [3.7, 3.95, 4.2]) D.poly(g, [[x - 0.05, 5.5], [x + 0.05, 5.5], [x, 5.36]]);
    g.fillStyle = ink(EYE); D.ell(g, 3.0, 6.15, 0.15, 0.13);                       // mắt
    g.fillStyle = ink('#1a0a06', 'print'); D.ell(g, 3.02, 6.15, 0.04, 0.1);
    g.fillStyle = ink(SHADE, 'print'); for (const [x, y] of [[0.2, 4.1], [-0.5, 3.9], [1.5, 4.5]]) D.ell(g, x, y, 0.12, 0.1);
  }, 9.2, 7.3, 'dragon', (P) => P.glow((g) => {
    g.fillStyle = EYE; g.beginPath(); g.ellipse(3.0, 6.15, 0.2, 0.17, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 3. eagle: đại bàng xoè cánh, đầu trắng mỏ vàng, lông cánh xẻ ngón --------------------------------------
function eagle() {
  const WING = '#5a3e2a', TIP = '#8a6440', BODY = '#6a4a32', CHEST = '#c8a070', HEAD = '#f4efe0', BEAK = '#e0a030', TAIL = '#4a3020';
  const wingPts = [[0.6, 3.4], [2.5, 3.9], [3.0, 3.4], [2.8, 2.6], [2.4, 2.0], [2.9, 1.6], [2.3, 1.1], [2.6, 0.7], [1.6, 1.4], [0.6, 2.0]];
  return piece((g, ink) => {
    for (const s of [-1, 1]) {
      g.fillStyle = ink(WING); D.poly(g, wingPts.map(([x, y]) => [s * x, y]));
      g.fillStyle = ink(TIP); D.poly(g, [[s * 1.7, 3.5], [s * 2.6, 3.7], [s * 2.6, 3.2], [s * 1.7, 2.9]]);
      D.poly(g, [[s * 2.3, 1.8], [s * 2.8, 1.5], [s * 2.3, 1.1], [s * 1.9, 1.5]]);
      g.fillStyle = ink('#3a2818', 'print'); for (const y of [2.6, 2.2, 1.8]) tube(g, [[s * 0.9, y + 0.6], [s * 2.4, y - 0.1]], [0.03, 0.03]);
    }
    g.fillStyle = ink(TAIL); D.poly(g, [[-0.8, 1.9], [0.8, 1.9], [1.0, 0.2], [0.5, 0.0], [0, 0.5], [-0.5, 0], [-1.0, 0.2]]);
    g.fillStyle = ink(BODY); D.ell(g, 0, 2.4, 0.85, 1.35);                         // thân
    g.fillStyle = ink(CHEST); D.ell(g, 0, 2.2, 0.6, 0.9);                          // ngực sáng
    g.fillStyle = ink(HEAD); D.ell(g, 0, 3.95, 0.8, 0.78);                         // đầu trắng
    g.fillStyle = ink(BEAK); D.poly(g, [[0, 4.1], [0.72, 3.98], [0.62, 3.5], [0.34, 3.2], [0.06, 3.5]]);   // mỏ khoằm
    g.fillStyle = ink('#f1b040', 'print'); D.ell(g, 0.0, 3.8, 0.04, 0.03);
    g.fillStyle = ink('#c9a040', 'print'); D.ell(g, -0.32, 4.1, 0.14, 0.12); D.ell(g, 0.32, 4.1, 0.14, 0.12);   // mắt vàng
    g.fillStyle = ink('#1a1008', 'print'); D.ell(g, -0.32, 4.1, 0.06, 0.07); D.ell(g, 0.32, 4.1, 0.06, 0.07);
  }, 6.4, 4.7, 'eagle', (P) => P.glow((g) => {
    g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(-0.32, 4.1, 0.08, 0.08, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(0.32, 4.1, 0.08, 0.08, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 4. fellbeast: thú bay bóng ma, cánh da dơi xương sườn, hàm đầy răng nanh, mắt đỏ ------------------------
function fellbeast() {
  const MEM = '#7a2e3a', MEM_D = '#55202a', BODY = '#3a1c22', BONE = '#e0cfc0', FANG = '#f2e6d0', EYE = '#ff4d3a';
  const wing = [[0.6, 4.6], [2.2, 5.6], [3.6, 6.3], [3.1, 5.0], [3.4, 4.6], [2.6, 4.0], [3.0, 3.4], [2.0, 3.0], [2.1, 2.2], [1.0, 2.8], [0.5, 2.3]];
  return piece((g, ink) => {
    for (const s of [-1, 1]) {
      g.fillStyle = ink(MEM); D.poly(g, wing.map(([x, y]) => [s * x, y]));
      g.fillStyle = ink(MEM_D); D.poly(g, [[s * 1.2, 4.2], [s * 2.2, 4.4], [s * 2.0, 3.6], [s * 1.2, 3.4]]);
      g.fillStyle = ink(BONE, 'print');
      for (const [x, y] of [[2.2, 5.6], [2.6, 4.0], [2.0, 3.0]]) tube(g, [[s * 0.6, 4.5], [s * x, y]], [0.06, 0.04]);
    }
    g.fillStyle = ink(BODY); tube(g, [[0, 2.0], [0.25, 1.0], [0.05, 0.1]], [0.3, 0.2, 0.05]);   // đuôi nhọn
    D.ell(g, 0, 3.2, 0.9, 1.4);                                                    // thân
    g.fillStyle = ink(BONE, 'print'); for (const y of [2.6, 3.2, 3.8]) tube(g, [[-0.7, y], [0.7, y + 0.1]], [0.05, 0.05]);
    g.fillStyle = ink(BODY); D.poly(g, [[-0.9, 3.4], [-1.3, 2.3], [-0.5, 2.0]]); D.poly(g, [[0.9, 3.4], [1.3, 2.3], [0.5, 2.0]]);  // chân co
    D.ell(g, 0, 5.0, 0.75, 0.8);                                                   // đầu
    D.poly(g, [[-0.55, 4.6], [0.55, 4.6], [0.25, 3.6], [-0.25, 3.6]]);             // hàm dưới (dài)
    g.fillStyle = ink(FANG); for (const s of [-1, 1]) D.poly(g, [[s * 0.42, 4.5], [s * 0.2, 4.5], [s * 0.3, 4.0]]);   // nanh
    g.fillStyle = ink(BONE); D.poly(g, [[-0.5, 5.8], [0, 6.5], [0.5, 5.8]]);       // u xương trên đầu
    g.fillStyle = ink(EYE, 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.32, 5.2, 0.13, 0.1);
    g.fillStyle = ink('#1a0a0c', 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.32, 5.2, 0.05, 0.07);
  }, 7.4, 6.6, 'fellbeast', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.32, 5.2, 0.17, 0.14, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 5. gollum: sinh vật nhỏ xanh xao, gù lưng, mắt to, tay dài, khố da ------------------------------------
function gollum() {
  const SKIN = '#b9c9a8', SPOT = '#6e7d63', SHADE = '#8a9c7a', CLOTH = '#5a4a3a', EYE = '#f2e7b0';
  return piece((g, ink) => {
    g.fillStyle = ink(SHADE);
    for (const s of [-1, 1]) {
      tube(g, [[s * 0.55, 2.2], [s * 1.0, 1.5], [s * 0.95, 0.6]], [0.22, 0.17, 0.2]);   // tay
      D.poly(g, [[s * 0.95, 0.6], [s * 0.7, 0.45], [s * 1.0, 0.25], [s * 1.2, 0.4]]);     // bàn tay
      tube(g, [[s * 0.3, 1.3], [s * 0.4, 0.6], [s * 0.35, 0.0]], [0.2, 0.15, 0.13]);      // chân
      D.poly(g, [[s * 0.35, 0.0], [s * 0.1, 0.0], [s * 0.2, 0.2]]);                      // bàn chân
    }
    g.fillStyle = ink(SKIN); D.poly(g, [[-0.6, 1.2], [0.6, 1.2], [0.75, 2.3], [0.25, 2.6], [-0.25, 2.6], [-0.75, 2.3]]);   // lưng gù
    g.fillStyle = ink(CLOTH); D.poly(g, [[-0.45, 1.3], [0.45, 1.3], [0.3, 0.75], [-0.3, 0.75]]);   // khố
    g.fillStyle = ink(SKIN); for (const s of [-1, 1]) D.poly(g, [[s * 0.8, 3.35], [s * 1.18, 3.45], [s * 0.78, 3.0]]);   // tai
    D.ell(g, 0, 3.3, 0.85, 0.92);                                                  // đầu
    g.fillStyle = ink('#e6f0d8', 'print'); D.ell(g, -0.2, 3.9, 0.3, 0.12);         // ánh đầu
    g.fillStyle = ink(EYE); for (const s of [-1, 1]) D.ell(g, s * 0.36, 3.25, 0.34, 0.36);   // mắt to
    g.fillStyle = ink('#1a1a10', 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.36, 3.2, 0.14, 0.2);
    g.fillStyle = ink('#3a2a18', 'print'); D.poly(g, [[-0.5, 2.7], [0.5, 2.7], [0.2, 2.56], [-0.2, 2.56]]);   // miệng cười
    g.fillStyle = ink(SPOT, 'print'); for (const [x, y] of [[-0.3, 1.9], [0.35, 1.7], [-0.5, 1.2], [0.2, 2.2], [-0.5, 3.8], [0.5, 3.9]]) D.ell(g, x, y, 0.07, 0.07);
  }, 4.6, 5.4, 'gollum', null);
}

// ---- 6. hawk: diều hâu đang bay, cánh giương, đuôi xoè, mỏ móc, mắt vàng (nhìn nghiêng) ----------------------
function hawk() {
  const BROWN = '#8a5a34', BROWN_D = '#4a2e1c', HEAD = '#6a4a30', CHEST = '#e8d6b0', BEAK = '#3a3030', TALON = '#c9a050', EYE = '#ffd23a';
  return piece((g, ink) => {
    g.fillStyle = ink(BROWN_D); D.poly(g, [[-0.6, 1.9], [-3.2, 0.5], [-3.0, 1.1], [-3.4, 1.2], [-2.8, 2.0]]);   // đuôi
    g.fillStyle = ink(TALON); tube(g, [[0.2, 1.9], [0.35, 0.7], [0.5, 0.1]], [0.13, 0.1, 0.09]);   // chân
    D.poly(g, [[0.5, 0.2], [0.85, 0.1], [0.6, 0.0]]);
    g.fillStyle = ink(BROWN); D.poly(g, [[0.2, 2.6], [-0.6, 3.8], [-2.4, 4.8], [-2.0, 4.1], [-2.6, 3.9], [-1.6, 3.1], [-2.3, 2.7], [-0.8, 2.5]]);   // cánh
    g.fillStyle = ink(BROWN_D, 'print'); for (const [x, y] of [[-1.0, 3.5], [-1.6, 3.2], [-2.0, 4.2]]) tube(g, [[x + 0.5, y - 0.1], [x - 0.4, y + 0.2]], [0.05, 0.04]);
    g.fillStyle = ink(BROWN); D.ell(g, -0.2, 2.1, 1.5, 0.75, -0.3);                // thân
    g.fillStyle = ink(CHEST); D.ell(g, 0.7, 2.0, 0.75, 0.5);                       // ngực trắng
    g.fillStyle = ink(BROWN_D, 'print'); for (const x of [-0.8, -0.2, 0.4]) D.poly(g, [[x, 1.9], [x + 0.12, 2.2], [x + 0.24, 1.9]]);
    g.fillStyle = ink(HEAD); D.ell(g, 1.2, 2.9, 0.55, 0.55);                       // đầu
    g.fillStyle = ink(BEAK); D.poly(g, [[1.6, 3.1], [2.3, 2.8], [2.15, 2.5], [1.9, 2.62], [1.7, 2.5]]);   // mỏ móc
    g.fillStyle = ink(EYE); D.ell(g, 1.35, 3.05, 0.13, 0.12);
    g.fillStyle = ink('#1a1008', 'print'); D.ell(g, 1.37, 3.05, 0.05, 0.06);
  }, 7.4, 5.2, 'hawk', (P) => P.glow((g) => {
    g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(1.35, 3.05, 0.17, 0.16, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 7. mumak: voi khổng lồ, tấm giáp đỏ trên lưng, ngà cong, tai xoè, vòi rủ (nhìn nghiêng) ------------------
function mumak() {
  const BODY = '#a8845a', BODY_D = '#8a6a44', EAR = '#9a7448', BLANKET = '#8b3a2a', GOLD = '#e0b245', IVORY = '#f4ead2', LEG = '#8a6a44';
  return piece((g, ink) => {
    g.fillStyle = ink(LEG); for (const x of [-2.0, -1.0, 1.0, 1.9]) D.rect(g, x - 0.52, 0, 1.04, 2.3, 0.45);   // bốn chân mập
    g.fillStyle = ink('#5a4430'); for (const x of [-2.0, -1.0, 1.0, 1.9]) D.ell(g, x, 0.15, 0.55, 0.28);   // móng
    g.fillStyle = ink(BODY); D.ell(g, 0, 3.0, 2.8, 1.5);                           // thân
    g.fillStyle = ink(BODY_D); D.ell(g, 0.2, 2.2, 2.4, 0.55);                      // bụng bóng
    g.fillStyle = ink(BLANKET); D.ell(g, 0.0, 4.0, 2.5, 0.75);                     // tấm giáp lưng
    g.fillStyle = ink(GOLD, 'print'); for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) D.ell(g, x, 4.1, 0.1, 0.1);
    g.fillStyle = ink(BODY); tube(g, [[-2.8, 3.5], [-3.4, 2.6], [-3.5, 1.9]], [0.18, 0.12, 0.1]);   // đuôi
    g.fillStyle = ink(BODY); D.ell(g, 3.1, 3.2, 1.2, 1.3);                         // đầu
    g.fillStyle = ink(EAR); D.ell(g, 2.2, 3.0, 1.5, 1.55);                         // tai xoè
    g.fillStyle = ink(BODY); D.ell(g, 3.1, 3.2, 1.2, 1.3);
    g.fillStyle = ink(BODY_D); tube(g, [[3.9, 2.4], [4.7, 1.3], [4.4, 0.2]], [0.5, 0.4, 0.3]);   // vòi
    g.fillStyle = ink(IVORY); D.poly(g, [[3.9, 2.4], [5.2, 1.6], [5.4, 1.85], [4.2, 2.8]]);   // ngà phải
    g.fillStyle = ink('#d8c8a0', 'print'); tube(g, [[4.2, 2.5], [4.9, 2.0], [5.2, 1.7]], [0.05, 0.04, 0.03]);
    g.fillStyle = ink('#2a1a0c', 'print'); D.ell(g, 3.6, 3.8, 0.12, 0.12);
    g.fillStyle = ink(GOLD); D.poly(g, [[2.2, 4.1], [2.6, 4.1], [2.5, 3.6], [2.2, 3.6]]);   // trang sức
  }, 11.4, 6.6, 'mumak', null);
}

// ---- 8. nazgul: kỵ sĩ đen áo choàng rách, mũ vương miện bạc, gươm đen, mắt xanh lạnh ------------------------
function nazgul() {
  const ROBE = '#1d1a26', ROBE_L = '#2e2a3a', VOID = '#050408', CROWN = '#c7ccd8', SWORD = '#7d8799', EYE = '#9fd8ff';
  return piece((g, ink) => {
    g.fillStyle = ink(ROBE);
    D.poly(g, [[-0.9, 4.6], [0.9, 4.6], [1.4, 3.4], [1.7, 1.8], [1.5, 0.9], [1.0, 1.4], [0.6, 0.0], [0.1, 0.9], [-0.3, 0.1], [-0.8, 1.2], [-1.4, 0.7], [-1.6, 1.9], [-1.3, 3.4]]);
    g.fillStyle = ink(ROBE_L); D.poly(g, [[-0.25, 4.5], [0.25, 4.5], [0.45, 1.2], [-0.1, 1.2]]);   // nếp áo
    g.fillStyle = ink(ROBE); tube(g, [[-1.0, 4.3], [-1.6, 3.6], [-1.7, 2.8]], [0.32, 0.26, 0.22]);   // tay trái giơ
    D.ell(g, -1.7, 2.7, 0.24, 0.22);
    g.fillStyle = ink(ROBE_L); for (const s of [-1, 1]) D.ell(g, s * 1.0, 4.45, 0.42, 0.3);   // vai
    g.fillStyle = ink(ROBE); tube(g, [[1.0, 4.3], [1.4, 3.6], [1.45, 2.4]], [0.3, 0.24, 0.2]);   // tay phải cầm gươm
    g.fillStyle = ink(SWORD); D.poly(g, [[1.3, 2.6], [1.55, 2.6], [1.7, 0.1], [1.45, 0.0], [1.22, 0.1]]);
    g.fillStyle = ink('#3a3440'); D.rect(g, 1.0, 2.5, 0.9, 0.14, 0.05);            // chuôi gươm
    g.fillStyle = ink(ROBE_L); D.rect(g, -0.35, 4.3, 0.7, 0.9, 0.2);               // cổ
    g.fillStyle = ink(VOID); D.ell(g, 0, 5.55, 0.55, 0.62);                        // hốc mũ
    g.fillStyle = ink(ROBE); D.ell(g, 0, 6.0, 0.8, 0.85);                          // mũ trùm
    g.fillStyle = ink(CROWN); D.poly(g, [[-0.7, 6.4], [-0.85, 7.0], [-0.42, 6.6], [0, 7.1], [0.42, 6.6], [0.85, 7.0], [0.7, 6.4]]);   // vương miện
    g.fillStyle = ink(VOID); D.ell(g, 0, 5.5, 0.48, 0.52);
    g.fillStyle = ink(EYE, 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.22, 5.6, 0.1, 0.07);
  }, 4.6, 7.2, 'nazgul', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.22, 5.6, 0.14, 0.1, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 9. crystalcrab: cua hang tinh thể, mai pha lê nhiều mặt, càng kẹp, mắt cuống hồng ---------------------
function crystalcrab() {
  const SHELL = '#7fd0e0', LIGHT = '#b6eef8', DARK = '#4aa6c4', PALE = '#e6fbff', LEG = '#5fb0c4', EYE = '#ff9ad6';
  return piece((g, ink) => {
    g.fillStyle = ink(LEG);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) tube(g, [[s * 1.0, 1.2 - i * 0.4], [s * (1.8 + i * 0.2), 0.7 - i * 0.3], [s * (2.4 + i * 0.2), 0.0]], [0.13, 0.1, 0.07]);
    g.fillStyle = ink(PALE);                                                       // càng kẹp
    for (const s of [-1, 1]) {
      tube(g, [[s * 1.2, 1.9], [s * 2.2, 2.2]], [0.3, 0.26]);
      D.poly(g, [[s * 2.2, 2.4], [s * 3.1, 3.0], [s * 2.9, 3.3], [s * 2.1, 2.8]]);
      D.poly(g, [[s * 2.2, 2.1], [s * 3.0, 1.5], [s * 2.6, 1.3], [s * 2.0, 1.85]]);
    }
    g.fillStyle = ink(DARK); D.poly(g, [[-1.5, 1.5], [-1.1, 2.6], [-0.4, 3.2], [0, 1.8]]); D.poly(g, [[1.5, 1.5], [1.1, 2.6], [0.4, 3.2], [0, 1.8]]);
    g.fillStyle = ink(SHELL); D.poly(g, [[-1.5, 1.4], [-1.1, 2.5], [-0.4, 3.1], [0.4, 3.1], [1.1, 2.5], [1.5, 1.4], [0.9, 0.9], [-0.9, 0.9]]);   // mai
    g.fillStyle = ink(LIGHT); D.poly(g, [[-0.9, 1.5], [-0.4, 3.0], [0.0, 2.0], [-0.3, 1.2]]); D.poly(g, [[0.9, 1.5], [0.4, 3.0], [0.0, 2.0], [0.3, 1.2]]);
    g.fillStyle = ink(PALE); D.poly(g, [[-0.3, 2.1], [0.3, 2.1], [0.0, 2.7]]);       // mảnh sáng giữa mai
    g.fillStyle = ink(DARK, 'print'); tube(g, [[-1.1, 2.5], [0.0, 2.0], [1.1, 2.5]], [0.04, 0.04, 0.04]);
    g.fillStyle = ink(PALE);
    for (const s of [-1, 1]) { tube(g, [[s * 0.5, 3.0], [s * 0.7, 3.7]], [0.09, 0.08]); D.ell(g, s * 0.7, 3.8, 0.2, 0.2); }   // cuống mắt
    g.fillStyle = ink(EYE, 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.7, 3.8, 0.11, 0.11);
    g.fillStyle = ink(PALE); for (const x of [-0.6, 0, 0.6]) D.poly(g, [[x - 0.15, 3.05], [x + 0.15, 3.05], [x, 3.45]]);   // gai trên mai
  }, 8.2, 5.4, 'crystal crab', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.7, 3.8, 0.13, 0.13, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 10. sandworm: giun cát trồi khỏi cát, thân đốt, miệng tròn răng nhọn xoay vào trong --------------------
function sandworm() {
  const SKIN = '#c98f4f', RING = '#8a5a2a', TOOTH = '#f4ead2', MAW = '#4a1e10', SAND = '#e0b070';
  const body = [[0, 0.6], [-0.9, 2.2], [0.5, 3.7], [0, 5.5]];
  const rs = [1.0, 0.85, 0.75, 0.7];
  return piece((g, ink) => {
    g.fillStyle = ink(SAND); D.ell(g, 0, 0.2, 2.6, 0.7);                           // gò cát
    g.fillStyle = ink(SKIN); tube(g, body, rs);                                    // thân
    g.fillStyle = ink(RING, 'print');
    for (let i = 1; i <= 9; i++) { const [x, y] = along(body, i / 10), r = rs[0] + (rs[3] - rs[0]) * (i / 10); D.ell(g, x, y, r * 0.95, r * 0.22); }
    g.fillStyle = ink(RING); D.ell(g, 0, 5.6, 1.3, 1.2);                           // vành miệng
    g.fillStyle = ink(MAW); D.ell(g, 0, 5.6, 0.95, 0.9);                           // lòng miệng
    g.fillStyle = ink(TOOTH);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r0 = 0.96, r1 = 0.5;
      D.poly(g, [[Math.cos(a - 0.14) * r0, 5.6 + Math.sin(a - 0.14) * r0 * 0.94], [Math.cos(a) * r1, 5.6 + Math.sin(a) * r1 * 0.94], [Math.cos(a + 0.14) * r0, 5.6 + Math.sin(a + 0.14) * r0 * 0.94]]);
    }
    g.fillStyle = ink('#f7c27a', 'print'); for (const [x, y] of [[-1.5, 1.4], [1.3, 1.9], [-0.9, 3.2], [0.8, 4.6], [-1.8, 0.4], [1.7, 0.6]]) D.ell(g, x, y, 0.06, 0.06);
  }, 7.4, 7.9, 'sandworm', (P) => P.glow((g) => {
    g.fillStyle = '#ffb13b'; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 0.3, 5.6 + Math.sin(a) * 0.28, 0.06, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 11. icewolf: sói băng, lông xanh trắng, gai băng dựng trên lưng, mắt lam sáng (nhìn nghiêng) ------------
function icewolf() {
  const FUR = '#c5dbe8', FUR_L = '#dbe9f2', FUR_D = '#8fb0c8', ICE = '#9ee4f5', ICE_L = '#e6fbff', NOSE = '#1a2a38', EYE = '#7fe9ff';
  return piece((g, ink) => {
    g.fillStyle = ink(FUR_D);                                                      // chân (lớp dưới)
    for (const x of [-1.5, -0.9, 0.9, 1.5]) D.rect(g, x - 0.2, 0, 0.4, 2.1, 0.15);
    g.fillStyle = ink(FUR); tube(g, [[-1.9, 2.8], [-2.7, 3.4], [-3.4, 3.1]], [0.34, 0.42, 0.24]);   // đuôi bông
    g.fillStyle = ink(FUR_D); D.ell(g, -0.1, 2.25, 1.75, 0.4);                     // bụng bóng
    g.fillStyle = ink(FUR); D.ell(g, -0.1, 2.6, 1.9, 0.8);                         // thân
    D.ell(g, 1.2, 2.8, 0.75, 0.8);                                                 // ngực
    tube(g, [[1.3, 3.0], [2.0, 3.5]], [0.55, 0.5]);                                // cổ
    g.fillStyle = ink(ICE); for (const x of [-0.9, 0.0, 0.9]) D.poly(g, [[x - 0.3, 3.1], [x + 0.3, 3.1], [x + 0.02, 3.95]]);   // gai băng
    g.fillStyle = ink(ICE_L); for (const x of [-0.9, 0.0, 0.9]) D.poly(g, [[x - 0.12, 3.3], [x + 0.12, 3.3], [x + 0.0, 3.7]]);
    g.fillStyle = ink(FUR_D); D.poly(g, [[2.0, 4.0], [2.1, 4.9], [2.6, 4.1]]); D.poly(g, [[2.5, 4.0], [2.8, 4.7], [3.0, 4.0]]);   // tai
    g.fillStyle = ink(FUR_L); D.ell(g, 2.3, 3.5, 0.7, 0.6);                        // đầu
    D.poly(g, [[2.8, 3.4], [3.9, 3.2], [3.8, 2.9], [2.8, 3.0]]);                   // mõm
    g.fillStyle = ink(NOSE); D.ell(g, 3.85, 3.15, 0.1, 0.1);
    g.fillStyle = ink(EYE); D.ell(g, 2.5, 3.7, 0.13, 0.1);
    g.fillStyle = ink('#1a2a38', 'print'); D.ell(g, 2.52, 3.7, 0.05, 0.07);
    g.fillStyle = ink('#f4fbff', 'print'); for (const x of [3.3, 3.55]) D.poly(g, [[x - 0.04, 2.95], [x + 0.04, 2.95], [x, 2.72]]);
    g.fillStyle = ink(ICE_L, 'print'); for (const [x, y] of [[-2.4, 3.2], [-0.5, 2.5], [1.2, 2.2]]) D.ell(g, x, y, 0.1, 0.08);
  }, 7.4, 5.0, 'ice wolf', (P) => P.glow((g) => {
    g.fillStyle = EYE; g.beginPath(); g.ellipse(2.5, 3.7, 0.2, 0.15, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 12. jungleserpent: rắn rừng xoè mang (cobra), mắt vằn ở mang, lưỡi đỏ, cuộn thân ----------------------
function jungleserpent() {
  const SCALE = '#3f8f4a', HOOD = '#4a9e52', HOOD_D = '#2e7038', BAND = '#c9e06a', COIL = '#2f7a3a', TONGUE = '#e0503a', EYE = '#ffd23a';
  return piece((g, ink) => {
    g.fillStyle = ink(COIL); D.ell(g, -1.4, 0.9, 0.85, 0.5); D.ell(g, 1.4, 0.9, 0.85, 0.5); D.ell(g, 0, 0.6, 2.2, 0.55);   // cuộn đáy
    g.fillStyle = ink(SCALE); tube(g, [[0, 1.2], [0, 3.0]], [0.55, 0.5]);          // cổ
    g.fillStyle = ink(HOOD_D); D.poly(g, [[-0.4, 3.0], [-1.7, 4.3], [-1.9, 5.6], [-1.0, 6.5], [0, 6.6], [1.0, 6.5], [1.9, 5.6], [1.7, 4.3], [0.4, 3.0]]);   // mang (lớp sau)
    g.fillStyle = ink(HOOD); D.poly(g, [[-0.3, 3.0], [-1.5, 4.3], [-1.7, 5.5], [-0.9, 6.2], [0, 6.3], [0.9, 6.2], [1.7, 5.5], [1.5, 4.3], [0.3, 3.0]]);
    g.fillStyle = ink(BAND, 'print'); for (const y of [3.7, 4.5, 5.3]) D.poly(g, [[-1.5, y], [-1.2, y + 0.18], [-0.9, y], [-0.6, y + 0.18], [-0.3, y], [0, y + 0.18], [0.3, y], [0.6, y + 0.18], [0.9, y], [1.2, y + 0.18], [1.5, y]].map(([x, yy]) => [x, yy]).concat([[1.5, y - 0.12], [-1.5, y - 0.12]]));
    g.fillStyle = ink('#f2e7b0'); for (const s of [-1, 1]) { D.ell(g, s * 0.9, 5.2, 0.42, 0.42); }    // mắt vằn trên mang
    g.fillStyle = ink('#1a0a06', 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.9, 5.2, 0.2, 0.2);
    g.fillStyle = ink(HOOD); D.ell(g, 0, 6.2, 0.5, 0.42);                          // đầu
    g.fillStyle = ink(EYE, 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.2, 6.35, 0.09, 0.08);
    g.fillStyle = ink(TONGUE); tube(g, [[0, 5.9], [0, 6.0]], [0.04, 0.04]);       // lưỡi
    D.poly(g, [[0, 5.9], [-0.12, 5.6], [0, 5.7], [0.12, 5.6]]);
  }, 4.6, 6.9, 'jungle serpent', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.2, 6.35, 0.13, 0.11, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 13. talisman: lá bùa ma, giấy vàng có chữ đỏ, con dấu, dải giấy lượn bên dưới, mắt lam ma quái --------
function talisman() {
  const PAPER = '#f1dc98', PAPER_D = '#d6b96a', RED = '#b8352a', SEAL = '#c8452d', EYE = '#9fe9ff', INK = '#2a1a10';
  return piece((g, ink) => {
    g.fillStyle = ink(PAPER_D);                                                    // dải giấy lượn (lớp dưới)
    D.poly(g, [[-1.0, 1.5], [-1.5, 0.9], [-1.1, 0.4], [-1.5, 0.0], [-0.9, 0.2], [-0.5, 0.0], [-0.1, 1.2]]);
    D.poly(g, [[1.0, 1.5], [1.5, 0.9], [1.1, 0.4], [1.5, 0.0], [0.9, 0.2], [0.5, 0.0], [0.1, 1.2]]);
    g.fillStyle = ink(PAPER); D.poly(g, [[-0.3, 1.5], [-0.25, 0.4], [0.0, 0.0], [0.25, 0.4], [0.3, 1.5]]);   // dải giữa
    g.fillStyle = ink(PAPER); D.rect(g, -1.1, 1.2, 2.2, 4.4, 0.15);                // thân bùa
    g.fillStyle = ink(PAPER_D, 'print'); D.rect(g, -0.9, 1.4, 1.8, 0.06); D.rect(g, -0.9, 5.2, 1.8, 0.06);   // viền in
    g.fillStyle = ink(RED, 'print'); for (const y of [3.0, 2.5, 2.0]) tube(g, [[-0.6, y], [0.6, y + 0.1]], [0.07, 0.07]);   // nét chữ
    tube(g, [[0, 2.9], [0, 1.9]], [0.07, 0.07]);
    g.fillStyle = ink(SEAL); D.rect(g, -0.45, 4.0, 0.9, 0.95, 0.1);                // con dấu
    g.fillStyle = ink(PAPER, 'print'); D.rect(g, -0.25, 4.2, 0.5, 0.55, 0.06);
    g.fillStyle = ink(SEAL, 'print'); D.rect(g, -0.1, 4.33, 0.2, 0.3, 0.04);
    g.fillStyle = ink(EYE); for (const s of [-1, 1]) D.ell(g, s * 0.36, 2.6, 0.22, 0.24);   // mắt
    g.fillStyle = ink(INK, 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.36, 2.6, 0.08, 0.1);
    g.fillStyle = ink(INK, 'print'); tube(g, [[-0.25, 1.95], [0, 1.8], [0.25, 1.95]], [0.04, 0.04, 0.04]);   // miệng
  }, 3.4, 5.8, 'talisman', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.36, 2.6, 0.17, 0.19, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 14. scarecrow: bù nhìn đồng cỏ, bao vải đầu, mắt chữ X, mũ rơm, quạ đậu vai -----------------------------
function scarecrow() {
  const BURLAP = '#c9a35a', BURLAP_L = '#d9b874', STRAW = '#e6c35a', WOOD = '#6a4a2a', DENIM = '#4a5a72', HAT = '#3a2818', CROW = '#1d1a22', BAND = '#8a2a1a';
  return piece((g, ink) => {
    g.fillStyle = ink(WOOD); D.rect(g, -0.12, 0, 0.24, 6.6, 0.05);                 // cột (cắm dưới đất)
    g.fillStyle = ink(DENIM); D.rect(g, -0.85, 0.3, 0.7, 2.0, 0.2); D.rect(g, 0.15, 0.3, 0.7, 2.0, 0.2);   // quần
    g.fillStyle = ink(WOOD); D.rect(g, -0.95, 0.0, 0.85, 0.4, 0.15); D.rect(g, 0.1, 0.0, 0.85, 0.4, 0.15);  // ủng
    g.fillStyle = ink(BURLAP); D.rect(g, -1.05, 1.9, 2.1, 2.6, 0.35);             // thân bao vải
    g.fillStyle = ink(BURLAP_L, 'print'); D.rect(g, -0.6, 2.3, 0.5, 0.45, 0.08); D.rect(g, 0.3, 3.1, 0.45, 0.4, 0.08);   // mảnh vá
    g.fillStyle = ink(DENIM); D.rect(g, -0.5, 3.7, 1.0, 0.2, 0.05);              // dây nịt
    g.fillStyle = ink(WOOD); D.rect(g, -2.5, 3.2, 5.0, 0.24, 0.1);                 // xà ngang tay
    g.fillStyle = ink(BURLAP); D.rect(g, -2.3, 2.5, 0.8, 1.0, 0.3); D.rect(g, 1.5, 2.5, 0.8, 1.0, 0.3);   // tay áo
    g.fillStyle = ink(STRAW); D.ell(g, -2.35, 2.4, 0.32, 0.3); D.ell(g, 2.35, 2.4, 0.32, 0.3);   // bàn tay rơm
    g.fillStyle = ink(BURLAP_L); D.ell(g, 0, 5.1, 0.95, 1.0);                      // đầu bao
    g.fillStyle = ink(STRAW); for (const [x, y, r] of [[-0.8, 6.0, 0.4], [-0.3, 6.1, 0.35], [0.4, 6.1, 0.4], [0.85, 5.9, 0.3]]) D.poly(g, [[x - 0.1, y - 0.2], [x, y + r], [x + 0.1, y - 0.2]]);   // rơm tóc
    g.fillStyle = ink(HAT); D.ell(g, 0, 5.9, 1.55, 0.3);                           // vành mũ
    D.poly(g, [[-0.85, 5.9], [0.85, 5.9], [0.5, 6.9], [0.1, 7.2], [-0.4, 6.85]]);  // thân mũ
    g.fillStyle = ink(BAND); D.rect(g, -0.85, 6.0, 1.7, 0.14, 0.05);
    g.fillStyle = ink('#2a1a10', 'print');
    for (const s of [-1, 1]) { tube(g, [[s * 0.35 - 0.14, 5.45], [s * 0.35 + 0.14, 5.2]], [0.04, 0.04]); tube(g, [[s * 0.35 + 0.14, 5.45], [s * 0.35 - 0.14, 5.2]], [0.04, 0.04]); }
    tube(g, [[-0.45, 4.7], [0.45, 4.8]], [0.04, 0.04]);                            // miệng chỉ khâu
    for (const x of [-0.3, 0, 0.3]) D.ell(g, x, 4.72, 0.05, 0.05);
    g.fillStyle = ink(CROW); D.ell(g, 1.25, 4.2, 0.42, 0.3); D.ell(g, 1.6, 4.45, 0.22, 0.2);   // quạ đậu vai
    D.poly(g, [[1.8, 4.5], [2.15, 4.4], [1.8, 4.3]]);
    D.poly(g, [[0.9, 4.2], [0.55, 4.5], [0.85, 4.05]]);
  }, 5.6, 7.3, 'scarecrow', (P) => P.glow((g) => {
    g.fillStyle = '#ff7a2a'; g.beginPath(); g.arc(1.65, 4.5, 0.05, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 15. minotaur: ngưu đầu nhân giấy, đầu bò sừng cong, thân nâu, rìu sắt, vòng mũi vàng -------------------
function minotaur() {
  const HIDE = '#8a4a2a', HIDE_D = '#6a3418', HIDE_L = '#c08060', HORN = '#f4ead2', HOOF = '#2a1a10', STEEL = '#aeb7c0', RING = '#e0b245', CLOTH = '#3a2418', EYE = '#ff7a2a';
  return piece((g, ink) => {
    g.fillStyle = ink(HIDE_D); for (const x of [-0.9, 0.1]) D.rect(g, x, 0, 0.8, 2.6, 0.25);   // chân
    g.fillStyle = ink(HOOF); for (const x of [-0.5, 0.5]) D.ell(g, x, 0.15, 0.5, 0.24);
    g.fillStyle = ink(HIDE); D.poly(g, [[-1.2, 2.4], [1.2, 2.4], [1.6, 4.5], [1.0, 5.1], [-1.0, 5.1], [-1.6, 4.5]]);   // thân
    g.fillStyle = ink(HIDE_D); D.ell(g, -0.6, 3.9, 0.45, 0.6); D.ell(g, 0.6, 3.9, 0.45, 0.6);   // cơ ngực
    g.fillStyle = ink(HIDE); tube(g, [[-1.5, 4.6], [-2.1, 3.3], [-2.0, 2.2]], [0.4, 0.32, 0.3]);   // tay trái
    g.fillStyle = ink(HIDE); tube(g, [[1.5, 4.5], [2.1, 3.4], [2.2, 2.4]], [0.4, 0.32, 0.3]);     // tay phải cầm rìu
    g.fillStyle = ink('#5a3418'); tube(g, [[2.2, 1.2], [2.2, 5.0]], [0.13, 0.13]);     // cán rìu
    g.fillStyle = ink(STEEL); D.poly(g, [[2.2, 4.6], [3.3, 5.2], [3.4, 4.2], [2.2, 3.9]]);   // lưỡi rìu
    g.fillStyle = ink('#d8dfe8', 'print'); D.poly(g, [[2.6, 4.7], [3.2, 4.9], [3.1, 4.5], [2.6, 4.4]]);
    g.fillStyle = ink(CLOTH); D.poly(g, [[-0.7, 2.5], [0.7, 2.5], [0.9, 1.4], [0.0, 1.0], [-0.9, 1.4]]);   // khố
    g.fillStyle = ink(RING, 'print'); D.rect(g, -0.85, 2.2, 1.7, 0.1, 0.03);
    g.fillStyle = ink(HIDE); D.rect(g, -0.55, 4.8, 1.1, 0.6, 0.2);                 // cổ
    D.ell(g, 0, 5.9, 0.95, 0.9);                          // đầu bò
    g.fillStyle = ink(HIDE_L); D.ell(g, 0, 5.2, 0.6, 0.45);                        // mõm
    g.fillStyle = ink(RING); D.ell(g, 0, 4.92, 0.14, 0.1);                         // vòng mũi
    g.fillStyle = ink('#3a1a0c', 'print'); D.ell(g, -0.2, 5.25, 0.05, 0.05); D.ell(g, 0.2, 5.25, 0.05, 0.05);
    g.fillStyle = ink(HORN);
    for (const s of [-1, 1]) D.poly(g, [[s * 0.5, 6.3], [s * 1.5, 7.2], [s * 2.1, 7.6], [s * 1.8, 7.0], [s * 1.0, 6.2]]);
    g.fillStyle = ink(HIDE_D); for (const s of [-1, 1]) D.poly(g, [[s * 0.2, 6.5], [s * 0.6, 6.2], [s * 0.9, 6.3], [s * 0.5, 6.7]]);   // trán
    g.fillStyle = ink(EYE); for (const s of [-1, 1]) D.ell(g, s * 0.42, 6.05, 0.16, 0.12);
    g.fillStyle = ink('#1a0a06', 'print'); for (const s of [-1, 1]) D.ell(g, s * 0.42, 6.05, 0.06, 0.08);
  }, 9.6, 9.4, 'minotaur', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.42, 6.05, 0.19, 0.15, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 16. skyjelly: sứa trời trôi trên mây, chuông tím có viền răng, xúc tu lượn, lõi sáng --------------------
function skyjelly() {
  const BELL = '#b8a8f0', BELL_L = '#e6dcff', BELL_D = '#9d8ae0', TENT = '#8f7fd8', GLOW = '#c9f0ff';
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
    g.fillStyle = ink(BELL_D); D.poly(g, [...arcPts(0, 3.9, 1.5, 1.2, Math.PI * 0.9, Math.PI * 0.1, 14), [0.6, 3.6], [-0.6, 3.6]]);   // lớp trong
    g.fillStyle = ink(BELL_L); D.ell(g, 0, 4.8, 0.9, 0.7);                         // bóng sáng đỉnh
    g.fillStyle = ink(GLOW, 'print'); for (const [x, y] of [[-1.1, 3.6], [0.9, 3.7], [-0.4, 2.6], [0.5, 3.0]]) D.ell(g, x, y, 0.1, 0.1);
    g.fillStyle = ink(BELL_D, 'print'); for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) tube(g, [[x, 4.3], [x * 0.9, 3.9]], [0.04, 0.04]);
  }, 5.0, 6.3, 'sky jelly', (P) => P.glow((g) => {
    g.fillStyle = GLOW; g.beginPath(); g.ellipse(0, 4.4, 0.45, 0.4, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 17. wargrider2: kỵ sói bản làm lại: sói sẫm lớn hơn, kỵ sĩ có mũ kín khe mắt sáng, khiên đỏ, thương có cờ --
function wargrider2() {
  const WOLF = '#6b7d96', WOLF_D = '#4a5a72', WOLF_L = '#8ea0b8', IRON = '#9aa3b2', IRON_L = '#c7ccd8', CLOAK = '#b8352a', GOLD = '#e0b245', SHIELD = '#8a2a1a', EYE = '#ff4d3a';
  return piece((g, ink) => {
    g.fillStyle = ink(WOLF_D);                                                     // chân sói
    for (const x of [-1.5, -0.9, 0.8, 1.4]) D.rect(g, x - 0.18, 0, 0.36, 2.1, 0.12);
    g.fillStyle = ink(WOLF); tube(g, [[-1.9, 2.3], [-2.9, 3.0], [-3.5, 2.5]], [0.3, 0.2, 0.1]);   // đuôi
    tube(g, [[1.0, 2.5], [1.9, 2.7], [2.3, 2.7]], [0.55, 0.5, 0.45]);              // cổ
    D.ell(g, -0.4, 2.0, 2.0, 0.9);                                                 // thân
    g.fillStyle = ink(WOLF_D); D.ell(g, -0.4, 1.6, 1.8, 0.4);                      // bụng
    g.fillStyle = ink(WOLF_L); for (const x of [-1.1, -0.5, 0.1, 0.7]) D.poly(g, [[x - 0.25, 2.4], [x + 0.25, 2.4], [x, 3.5]]);   // bờm gai
    g.fillStyle = ink(WOLF); D.ell(g, 2.2, 2.7, 0.75, 0.62);                       // đầu sói
    D.poly(g, [[2.7, 2.5], [3.7, 2.3], [3.6, 2.0], [2.6, 2.1]]);                   // mõm
    g.fillStyle = ink(WOLF_D); D.poly(g, [[1.9, 3.3], [1.9, 4.1], [2.4, 3.5]]); D.poly(g, [[2.4, 3.3], [2.6, 4.0], [2.9, 3.3]]);
    g.fillStyle = ink('#f4fbff', 'print'); for (const x of [3.2, 3.45]) D.poly(g, [[x - 0.04, 2.1], [x + 0.04, 2.1], [x, 1.88]]);
    g.fillStyle = ink(IRON); D.ell(g, 0.1, 3.8, 0.85, 1.0);                        // thân giáp
    g.fillStyle = ink(IRON_L, 'print'); D.rect(g, -0.6, 3.3, 1.4, 0.08, 0.03);
    g.fillStyle = ink(CLOAK); D.poly(g, [[-0.5, 4.5], [-1.9, 3.4], [-1.7, 2.5], [-0.5, 3.1]]);   // áo choàng bay
    g.fillStyle = ink(SHIELD); D.ell(g, -0.7, 3.6, 0.62, 0.72);                    // khiên
    g.fillStyle = ink(GOLD); D.ell(g, -0.7, 3.6, 0.22, 0.22);
    g.fillStyle = ink(IRON); D.ell(g, 0.2, 5.2, 0.62, 0.68);                       // mũ kín
    g.fillStyle = ink('#0a0a10', 'print'); D.rect(g, -0.2, 5.25, 0.55, 0.12, 0.04);   // khe mắt
    g.fillStyle = ink(EYE, 'print'); D.rect(g, -0.05, 5.28, 0.25, 0.06, 0.02);
    g.fillStyle = ink(GOLD); D.poly(g, [[-0.1, 5.8], [0.4, 6.7], [0.8, 5.9]]);     // lông mũ
    g.fillStyle = ink(IRON_L); tube(g, [[0.5, 3.6], [3.2, 4.5]], [0.1, 0.08]);     // thương
    D.poly(g, [[3.1, 4.3], [3.9, 4.6], [3.1, 4.75]]);
    g.fillStyle = ink(CLOAK); D.poly(g, [[1.9, 4.45], [2.9, 4.6], [2.3, 4.0]]);    // cờ thương
  }, 8.0, 6.9, 'warg rider 2', (P) => P.glow((g) => {
    g.fillStyle = EYE; g.beginPath(); g.ellipse(2.2, 2.7, 0.1, 0.07, 0, 0, Math.PI * 2); g.fill();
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
  sandworm:     { make: sandworm, flat: true,  vi: 'Giun cát',      en: 'Sandworm',      blurb_vi: 'Trồi lên từ cát sa mạc thuỷ tinh, miệng tròn đầy răng nhọn.', blurb_en: 'Rises from the glass desert sand, its round mouth full of sharp teeth.' },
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
