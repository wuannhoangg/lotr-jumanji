// Quái giấy đợt 3 (bản 8, agent monsters3): 21 quái ĐỘC LẠ, không bám Tolkien. Nhiều con là VẬT THỂ SỐNG (đèn lồng,
// tủ sách, chuông, ô, cối xay, quả cầu, mặt nạ, đàn, kéo, đồng hồ cát...) để khác hẳn các sinh vật có sẵn.
// Dựng bằng papercraft như src/monsters.js: mỗi quái là [outline, paint] cho world.card (thẻ phẳng, nhìn chính diện)
// hoặc world.cross (thập giấy, nhìn nghiêng). buildMonster3 bọc thành hinge: h.group, h.set(1, delay), h.reset(0),
// h.update(dt). Đặt quái nằm bẹp rồi dựng dậy bằng applyRise/riseUp (src/rise.js).
// Hệ toạ độ hình: đáy ở y = 0, tâm x = 0, đơn vị ~ ô bàn cờ / 3.4. Mặt quái nhìn về +z (camera). Cao 4 đến 8 đơn vị.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { hinge } from 'papercraft/lib/paperkit-3d.js';

const D = P2.draw2;
const RES = 40;

function piece(draw, w, h, name, extra) {
  const [pts, paint] = P2.drawnPiece(draw, { w: w + 2, h: h + 1, res: RES, name });
  return [pts, extra ? (P) => { paint(P); extra(P); } : paint];
}

// ống (dây, râu, vòi, chân mảnh): tròn dọc polyline, tô một lần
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

// vòng tròn thành polyline khép kín (để tube() vẽ vành)
function ring(cx, cy, r, n = 32) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

// mắt cầu: lòng trắng giấy, mống và đồng tử in phẳng, một điểm sáng
function eyeball(g, ink, x, y, r, iris = '#2a1a10') {
  g.fillStyle = ink('#fbf5e6'); D.ell(g, x, y, r, r * 1.05);
  g.fillStyle = ink(iris, 'print'); D.ell(g, x + r * 0.12, y, r * 0.5, r * 0.55);
  g.fillStyle = ink('#ffffff', 'print'); D.ell(g, x + r * 0.32, y + r * 0.3, r * 0.16, r * 0.16);
}

// dải sách xếp hàng trên một kệ: list = [[x, rộng, màu]]
function books(g, ink, y, hgt, list) {
  for (const [x, w, c] of list) { g.fillStyle = ink(c); D.rect(g, x, y, w, hgt, 0.05); }
}

// hạt sáng (glow) cho một danh sách [x, y, r]
const glowDots = (pairs, color) => (P) => P.glow((g) => {
  g.fillStyle = color;
  for (const [x, y, r] of pairs) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
});

// ---- 1. lanternghost: đèn lồng giấy lơ lửng, hai mắt sáng, tua giấy dưới đáy -----------------------------------
function lanternghost() {
  const PAPER = '#f2a64a', RIB = '#c8662a', CAP = '#6b3418', TAIL = '#f7c27a';
  return piece((g, ink) => {
    g.fillStyle = ink(CAP); D.rect(g, -0.07, 5.2, 0.14, 0.7); D.ell(g, 0, 5.95, 0.24, 0.24);       // quai xách
    g.fillStyle = ink(TAIL);
    for (const [x, dx] of [[-0.8, -0.2], [-0.3, 0.15], [0.3, -0.12], [0.8, 0.22]]) {
      D.poly(g, [[x - 0.14, 1.9], [x + 0.14, 1.9], [x + dx + 0.12, 0.12], [x + dx - 0.12, 0.45]]);
    }
    g.fillStyle = ink(PAPER); D.ell(g, 0, 3.5, 1.5, 1.95);                                           // thân đèn
    g.fillStyle = ink(RIB); for (const x of [-0.95, -0.48, 0, 0.48, 0.95]) D.rect(g, x - 0.04, 1.85, 0.08, 3.3);
    g.fillStyle = ink(CAP); D.rect(g, -1.05, 5.2, 2.1, 0.3, 0.12); D.rect(g, -1.0, 1.5, 2.0, 0.28, 0.12);
    eyeball(g, ink, -0.5, 3.7, 0.3, '#1a1008'); eyeball(g, ink, 0.5, 3.7, 0.3, '#1a1008');
    g.fillStyle = ink('#3a1408', 'print'); D.ell(g, 0, 2.7, 0.22, 0.26);                             // miệng o
  }, 3.8, 6.0, 'lantern ghost', glowDots([[-0.5, 3.7, 0.16], [0.5, 3.7, 0.16]], '#ffe27a'));
}

// ---- 2. bookbiter: tủ sách có miệng đầy gáy sách làm răng ----------------------------------------------------
function bookbiter() {
  const WOOD = '#7a4526', WOOD_D = '#4a2614', TOOTH = '#fff4dc', MOUTH = '#2a0c08', RED = '#b8402e';
  return piece((g, ink) => {
    g.fillStyle = ink(WOOD_D); D.rect(g, -1.85, 0, 0.5, 0.95, 0.15); D.rect(g, 1.35, 0, 0.5, 0.95, 0.15);  // chân
    g.fillStyle = ink(WOOD); D.rect(g, -2.1, 0.7, 4.2, 5.0, 0.2);                                         // thân tủ
    g.fillStyle = ink(WOOD_D); D.rect(g, -2.2, 5.5, 4.4, 0.35, 0.1);                                      // nóc
    books(g, ink, 4.95, 0.5, [[-1.9, 0.42, '#b8402e'], [-1.46, 0.3, '#2f5f8f'], [-1.14, 0.46, '#d9a53a'], [-0.66, 0.34, '#3f7a4a'],
      [-0.3, 0.44, '#7a3d8f'], [0.16, 0.32, '#b8402e'], [0.5, 0.42, '#2f5f8f'], [0.94, 0.36, '#d9a53a'], [1.32, 0.5, '#3f7a4a']]);
    eyeball(g, ink, -0.8, 3.7, 0.34, '#2a1408'); eyeball(g, ink, 0.8, 3.7, 0.34, '#2a1408');
    g.fillStyle = ink(MOUTH); D.rect(g, -1.5, 1.2, 3.0, 1.5, 0.3);                                        // miệng
    g.fillStyle = ink(RED); D.ell(g, 0, 1.36, 0.7, 0.2);                                                  // lưỡi
    g.fillStyle = ink(TOOTH); for (let i = 0; i < 6; i++) { const x = -1.3 + i * 0.52; D.poly(g, [[x - 0.2, 2.7], [x + 0.2, 2.7], [x, 2.25]]); }
    for (let i = 0; i < 5; i++) { const x = -1.05 + i * 0.52; D.poly(g, [[x - 0.18, 1.2], [x + 0.18, 1.2], [x, 1.62]]); }
  }, 4.4, 6.0, 'bookbiter', glowDots([[-0.8, 3.7, 0.1], [0.8, 3.7, 0.1]], '#ffb36b'));
}

// ---- 3. bellwalker: quả chuông đồng biết đi, có mắt trên thân, lưỡi chuông là quả cầu đen ---------------------
function bellwalker() {
  const BRONZE = '#c8902e', BRONZE_D = '#8a5a1a', VERDI = '#7fc7a8', TONGUE = '#3a2410', RED = '#c2412d';
  // profil chuông: đỉnh tròn, loe dần xuống váy, mép dưới cong nhẹ
  const bellPts = () => {
    const L = [], R = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, y = 4.5 - t * 2.3, x = 0.45 + 1.6 * Math.pow(t, 0.55); R.push([x, y]); L.push([-x, y]); }
    return [...L.reverse(), ...R, [1.0, 2.05], [0, 1.95], [-1.0, 2.05]];
  };
  return piece((g, ink) => {
    g.fillStyle = ink(BRONZE_D); D.rect(g, -1.1, 0.0, 0.34, 2.2, 0.12); D.rect(g, 0.76, 0.0, 0.34, 2.2, 0.12);  // chân
    D.rect(g, -1.35, 0.0, 0.7, 0.28, 0.1); D.rect(g, 0.6, 0.0, 0.7, 0.28, 0.1);                               // bàn chân
    g.fillStyle = ink(BRONZE); D.poly(g, bellPts());
    g.fillStyle = ink(BRONZE_D); D.rect(g, -2.0, 2.05, 4.0, 0.3, 0.12);                                      // viền váy chuông
    g.fillStyle = ink(BRONZE_D); D.ell(g, 0, 4.7, 0.36, 0.3);                                               // núm
    g.fillStyle = ink(VERDI, 'print'); D.ell(g, -1.2, 3.2, 0.25, 0.18); D.ell(g, 1.05, 2.6, 0.2, 0.16); D.ell(g, 0.3, 3.9, 0.16, 0.12);
    eyeball(g, ink, -0.7, 3.5, 0.34, '#1a1008'); eyeball(g, ink, 0.7, 3.5, 0.34, '#1a1008');
    g.fillStyle = ink(TONGUE); D.ell(g, 0, 1.55, 0.36, 0.52);                                                 // lưỡi chuông (quả cầu)
    g.fillStyle = ink(RED); D.ell(g, 0, 1.2, 0.22, 0.22);
  }, 4.8, 5.4, 'walking bell', glowDots([[-0.7, 3.5, 0.12], [0.7, 3.5, 0.12]], '#ffd27a'));
}

// ---- 4. umbrellawing: ô che giấy bay, cánh dơi hai bên, một mắt dưới tán, chân là ba đầu tua ---------------------
function umbrellawing() {
  const CANOPY = '#3f7fb0', CANOPY_L = '#e8dcc0', WING = '#2c4f7a', SHAFT = '#7a5a3a', TIP = '#d9a53a';
  return piece((g, ink) => {
    g.fillStyle = ink(WING);
    D.poly(g, [[-2.2, 4.6], [-3.5, 5.6], [-4.6, 5.5], [-3.7, 4.4], [-4.3, 3.6], [-2.8, 3.7]]);                 // cánh trái
    D.poly(g, [[2.2, 4.6], [3.5, 5.6], [4.6, 5.5], [3.7, 4.4], [4.3, 3.6], [2.8, 3.7]]);                        // cánh phải
    g.fillStyle = ink(CANOPY_L, 'print'); for (const [x1, y1] of [[-3.4, 5.1], [-3.9, 4.6], [3.4, 5.1], [3.9, 4.6]]) D.ell(g, x1, y1, 0.14, 0.1);
    g.fillStyle = ink(SHAFT); D.rect(g, -0.07, 0.8, 0.14, 4.1);                                                   // cán
    g.fillStyle = ink(TIP); D.ell(g, 0, 6.0, 0.14, 0.22);                                                          // đầu nhọn
    g.fillStyle = ink(WING); tube(g, [[-1.6, 3.8], [-2.0, 1.8], [-1.8, 0.12]], [0.1, 0.08, 0.04]);               // chân trái
    tube(g, [[1.6, 3.8], [2.0, 1.8], [1.8, 0.12]], [0.1, 0.08, 0.04]);                                             // chân phải
    const dome = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; dome.push([-2.6 * Math.cos(a), 4.4 + 1.9 * Math.sin(a)]); }
    const rim = []; for (let i = 0; i < 4; i++) { const xr = 2.6 - i * 1.3; rim.push([xr - 0.65, 3.55], [xr - 1.3, 4.4]); }   // viền xếp nếp, từ phải sang trái
    g.fillStyle = ink(CANOPY); D.poly(g, [...dome, ...rim]);                 // tán (vòm, viền xếp nếp)
    g.fillStyle = ink(CANOPY_L);
    for (const [x0, x1] of [[-2.6, -1.3], [-0.4, 0.4], [1.3, 2.6]]) D.poly(g, [[x0, 4.4], [x1, 4.4], [(x0 + x1) / 2, 2.98]]);  // múi tán
    g.fillStyle = ink(TIP); D.ell(g, 0, 6.35, 0.2, 0.3); D.ell(g, 0, 4.4, 0.3, 0.2);
    g.fillStyle = ink('#fbf5e6'); D.ell(g, 0, 3.6, 0.5, 0.4);                                                       // mắt dưới tán
  }, 9.0, 6.8, 'umbrella wing', glowDots([[-0.14, 3.6, 0.1], [0.14, 3.6, 0.1]], '#ff6a6a'));
}

// ---- 5. windmillrage: cối xay gió giận dữ, cánh vải đỏ, mặt nhăn và lông mày nhọn ------------------------------
function windmillrage() {
  const STONE = '#e7d3a6', STONE_D = '#b89b67', ROOF = '#a0422e', SAIL = '#c93f3f', SAIL_L = '#f2b5a6', HUB = '#6b4a2b';
  return piece((g, ink) => {
    g.fillStyle = ink(STONE_D); D.rect(g, -1.5, 0, 0.5, 0.6, 0.12); D.rect(g, 1.0, 0, 0.5, 0.6, 0.12);            // chân
    g.fillStyle = ink(STONE); D.poly(g, [[-1.0, 0.4], [1.0, 0.4], [0.62, 4.35], [-0.62, 4.35]]);                 // tháp
    g.fillStyle = ink(STONE_D, 'print'); for (const y of [1.0, 1.7, 2.4, 3.1, 3.8]) D.rect(g, -1.0 + (y % 2 ? 0.2 : 0), y, 2.0, 0.05);
    g.fillStyle = ink(ROOF); D.poly(g, [[-0.95, 4.35], [0.95, 4.35], [0, 5.1]]);                                    // mái
    g.fillStyle = ink('#fbf5e6'); D.ell(g, -0.36, 3.45, 0.22, 0.2); D.ell(g, 0.36, 3.45, 0.22, 0.2);                // mắt
    g.fillStyle = ink('#2a1408', 'print'); D.ell(g, -0.32, 3.42, 0.09, 0.1); D.ell(g, 0.36, 3.42, 0.09, 0.1);
    g.fillStyle = ink('#3a1408', 'print'); D.poly(g, [[-0.66, 3.9], [-0.1, 3.7], [-0.14, 3.82], [-0.62, 4.02]]); D.poly(g, [[0.66, 3.9], [0.1, 3.7], [0.14, 3.82], [0.62, 4.02]]);  // lông mày
    g.fillStyle = ink('#3a1408', 'print'); D.poly(g, [[-0.5, 2.9], [0.5, 2.9], [0.3, 2.62], [0, 2.8], [-0.3, 2.62]]);  // miệng gầm
    const hub = [0, 4.85];
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 2 * i + 0.35, L = 2.45, w = 0.42;
      const ux = Math.cos(a), uy = Math.sin(a), px = -uy * w, py = ux * w;
      g.fillStyle = ink(i % 2 ? SAIL : SAIL_L);
      D.poly(g, [[hub[0] + px * 0.2, hub[1] + py * 0.2], [hub[0] + ux * L + px, hub[1] + uy * L + py], [hub[0] + ux * L - px, hub[1] + uy * L - py], [hub[0] - px * 0.2, hub[1] - py * 0.2]]);
    }
    g.fillStyle = ink(HUB); D.ell(g, hub[0], hub[1], 0.36, 0.36);
  }, 6.4, 7.4, 'windmill rage', glowDots([[-0.36, 3.45, 0.1], [0.36, 3.45, 0.1]], '#ff6a3a'));
}

// ---- 6. crystaleye: quả cầu pha lê có một con mắt, ba chân rễ cắm xuống đất ----------------------------------
function crystaleye() {
  const CRYST = '#9ed8f0', FACET = '#5fb0d8', SPARK = '#e8fbff', IRIS = '#1d3b6e', LID = '#2c5f8a', SPIKE = '#c8f2ff';
  return piece((g, ink) => {
    g.fillStyle = ink(FACET); tube(g, [[-0.9, 1.9], [-1.5, 1.0], [-1.8, 0.1]], [0.2, 0.14, 0.06]);
    tube(g, [[0.9, 1.9], [1.5, 1.0], [1.8, 0.1]], [0.2, 0.14, 0.06]); tube(g, [[0, 1.8], [0, 0.9], [0.05, 0.08]], [0.2, 0.14, 0.06]);
    g.fillStyle = ink(SPIKE); D.poly(g, [[-0.7, 4.9], [-0.5, 5.9], [-0.25, 5.0]]); D.poly(g, [[-0.2, 5.2], [0.0, 6.2], [0.25, 5.2]]); D.poly(g, [[0.3, 4.9], [0.55, 5.8], [0.7, 4.8]]);
    g.fillStyle = ink(CRYST); D.ell(g, 0, 3.45, 2.0, 2.0);                                                               // quả cầu
    g.fillStyle = ink(FACET, 'print'); D.poly(g, [[-1.6, 3.2], [-0.4, 5.0], [0.2, 2.1]]); D.poly(g, [[1.3, 2.5], [1.8, 4.2], [0.9, 4.8]]);
    g.fillStyle = ink(SPARK, 'print'); D.ell(g, -1.0, 4.4, 0.32, 0.18, -0.5); D.ell(g, 0.9, 1.9, 0.2, 0.1, 0.4);
    g.fillStyle = ink('#fbf5e6'); D.ell(g, 0, 3.5, 0.95, 0.85);                                                          // mắt
    g.fillStyle = ink(IRIS, 'print'); D.ell(g, 0.1, 3.5, 0.5, 0.52);
    g.fillStyle = ink('#050a14', 'print'); D.ell(g, 0.1, 3.5, 0.2, 0.3);
    g.fillStyle = ink(LID, 'print'); D.poly(g, [[-1.0, 3.6], [-0.4, 4.4], [0.6, 4.45], [1.0, 3.75], [0.95, 4.02], [0.5, 4.25], [-0.4, 4.2], [-0.9, 3.92]]);  // mí trên
  }, 4.6, 6.0, 'crystal eye', glowDots([[0.1, 3.5, 0.12]], '#bff0ff'));
}

// ---- 7. floatmask: mặt nạ đá lơ lửng, khe mắt xanh, dải lụa đỏ xanh buông xuống ---------------------------------
function floatmask() {
  const FACE = '#f4e4c1', FACE_D = '#d7bf8e', RED = '#c2412d', GOLD = '#d9a53a', TEAL = '#2b8c99', RIBBON = ['#d66a3a', '#3a8fa0', '#e8c04a'];
  return piece((g, ink) => {
    g.fillStyle = ink(GOLD); D.ell(g, 0, 4.1, 2.1, 2.3);                                                                 // viền mặt nạ
    g.fillStyle = ink(FACE); D.ell(g, 0, 4.1, 1.9, 2.1);                                                                 // mặt
    g.fillStyle = ink(FACE_D); D.ell(g, 0, 2.85, 1.1, 0.55);                                                             // cằm
    g.fillStyle = ink(RED, 'print'); D.poly(g, [[-1.6, 4.9], [-1.1, 5.7], [-0.6, 5.1], [-1.0, 4.9]]); D.poly(g, [[1.6, 4.9], [1.1, 5.7], [0.6, 5.1], [1.0, 4.9]]);   // họa tiết đỏ
    g.fillStyle = ink(GOLD, 'print'); for (const [x, y] of [[-1.35, 3.7], [1.35, 3.7], [0, 6.0]]) D.ell(g, x, y, 0.16, 0.16);
    g.fillStyle = ink('#2a1408'); D.poly(g, [[-1.05, 4.4], [-0.25, 4.6], [-0.5, 4.2], [-1.05, 4.0]]); D.poly(g, [[1.05, 4.4], [0.25, 4.6], [0.5, 4.2], [1.05, 4.0]]);  // khe mắt
    g.fillStyle = ink(TEAL, 'print'); D.ell(g, -0.66, 4.2, 0.22, 0.15); D.ell(g, 0.66, 4.2, 0.22, 0.15);
    g.fillStyle = ink(FACE_D); D.poly(g, [[-0.14, 4.1], [0.14, 4.1], [0.0, 3.4]]);                                       // sống mũi
    g.fillStyle = ink(RIBBON[0]); tube(g, [[-1.8, 3.9], [-3.0, 4.6], [-3.6, 5.6], [-3.2, 6.4]], [0.22, 0.26, 0.2, 0.12]);   // lụa trái lượn lên
    g.fillStyle = ink(RIBBON[1]); tube(g, [[1.8, 3.9], [3.0, 4.6], [3.6, 5.6], [3.2, 6.4]], [0.22, 0.26, 0.2, 0.12]);       // lụa phải lượn lên
    g.fillStyle = ink(RIBBON[2]); tube(g, [[0, 1.8], [0.5, 1.0], [-0.3, 0.4]], [0.14, 0.12, 0.08]);                          // đuôi lụa treo
    g.fillStyle = ink(RED); D.poly(g, [[-0.9, 2.9], [0.9, 2.9], [0.55, 2.55], [0, 2.7], [-0.55, 2.55]]);                  // miệng cười
  }, 7.6, 6.4, 'floating mask', glowDots([[-0.66, 4.2, 0.1], [0.66, 4.2, 0.1]], '#7ff0ff'));
}

// ---- 8. iceunicorn: kỳ lân băng vỡ, sừng băng nhọn, chân là những mảnh băng xếp chồng (nhìn nghiêng) ----------
function iceunicorn() {
  const ICE = '#dff7ff', ICE_D = '#9fd8f2', CRACK = '#2f78b8', MANE = '#7fc4e6', EYE = '#2b2b5a';
  return piece((g, ink) => {
    g.fillStyle = ink(ICE_D); D.rect(g, -1.5, 0.0, 0.5, 2.4, 0.1); D.rect(g, -0.6, 0.0, 0.5, 2.4, 0.1);     // chân sau
    D.rect(g, 0.6, 0.0, 0.5, 2.4, 0.1); D.rect(g, 1.5, 0.0, 0.5, 2.4, 0.1);                                 // chân trước
    g.fillStyle = ink(ICE); D.poly(g, [[-1.6, 2.1], [-0.9, 2.1], [-1.0, 1.3], [-1.9, 1.1]]);                  // vết chân băng
    g.fillStyle = ink(ICE_D); tube(g, [[-2.0, 3.0], [-2.9, 2.6], [-3.4, 1.7]], [0.22, 0.14, 0.04]);            // đuôi băng
    g.fillStyle = ink(ICE); D.ell(g, 0, 2.7, 2.25, 1.05);                                                       // thân
    g.fillStyle = ink(CRACK, 'print'); D.poly(g, [[-0.8, 2.9], [-0.2, 2.3], [0.3, 2.9], [0.9, 2.3]]);
    g.fillStyle = ink(ICE); tube(g, [[1.3, 3.1], [2.0, 4.1]], [0.48, 0.42]);                                    // cổ
    g.fillStyle = ink(ICE); D.ell(g, 2.4, 4.4, 0.72, 0.5);                                                      // đầu
    D.poly(g, [[2.9, 4.5], [3.7, 4.2], [3.2, 4.75]]);                                                            // mõm
    g.fillStyle = ink(ICE_D); D.poly(g, [[2.0, 4.7], [2.5, 6.0], [2.8, 4.6]]);                                 // sừng băng
    g.fillStyle = ink(MANE); D.poly(g, [[2.0, 4.8], [1.0, 5.1], [1.5, 4.6], [1.0, 4.5], [1.9, 4.3]]);           // bờm
    g.fillStyle = ink(MANE); D.poly(g, [[1.2, 3.3], [0.1, 3.6], [0.9, 3.0], [-0.4, 3.1], [0.6, 2.7]]);
    g.fillStyle = ink(CRACK, 'print'); D.poly(g, [[2.0, 4.6], [2.4, 4.7], [2.2, 4.42]]);
    g.fillStyle = ink(ICE, 'print'); for (const [x, y, s] of [[-2.8, 0.7, 0.3], [3.0, 1.2, 0.26], [-1.9, 5.2, 0.22], [0.2, 5.7, 0.2]]) D.poly(g, [[x, y + s], [x + s * 0.7, y - s * 0.4], [x - s * 0.7, y - s * 0.4]]);
    g.fillStyle = ink(EYE, 'print'); D.ell(g, 2.5, 4.6, 0.11, 0.13);
  }, 7.4, 6.4, 'ice unicorn', glowDots([[2.5, 4.6, 0.07]], '#9ff0ff'));
}

// ---- 9. sandscorpion: bọ cạp cát, đuôi cong cao có ngòi đỏ, càng kẹp to (nhìn nghiêng) ----------------------
function sandscorpion() {
  const SHELL = '#c98a4a', SHELL_D = '#8a5a2a', CLAW = '#d9a86a', STING = '#c2412d', GRAIN = '#f2d59a';
  return piece((g, ink) => {
    g.fillStyle = ink(SHELL_D); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tube(g, [[s * 0.5 + (i - 1.5) * 0.3, 1.3], [s * (0.9 + i * 0.3), 0.9], [s * (1.5 + i * 0.4), 0.06]], [0.1, 0.08, 0.04]);
    g.fillStyle = ink(SHELL); tube(g, [[-1.1, 1.4], [-2.0, 2.6], [-1.6, 4.3], [-0.5, 5.2]], [0.42, 0.34, 0.26, 0.14]);   // đuôi cong
    g.fillStyle = ink(STING); D.poly(g, [[-0.75, 5.1], [-0.25, 5.8], [-0.1, 5.1], [-0.5, 4.9]]);                                        // ngòi
    g.fillStyle = ink(SHELL); D.ell(g, -0.9, 1.4, 1.1, 0.9);                                                             // bụng
    g.fillStyle = ink(SHELL_D); D.ell(g, 0.6, 1.5, 0.8, 0.7);                                                            // ngực
    g.fillStyle = ink(SHELL); D.ell(g, 1.6, 1.8, 0.62, 0.52);                                                            // đầu
    g.fillStyle = ink(CLAW); tube(g, [[2.0, 2.0], [2.9, 2.7], [3.2, 2.25]], [0.14, 0.12, 0.1]);                         // càng trước
    D.poly(g, [[3.0, 2.8], [3.7, 2.7], [3.2, 2.3]]); D.poly(g, [[3.0, 2.35], [3.6, 1.95], [3.1, 1.6], [3.1, 2.2]]);
    g.fillStyle = ink(CLAW); tube(g, [[1.6, 1.4], [2.5, 0.7], [2.8, 0.9]], [0.12, 0.1, 0.08]);
    g.fillStyle = ink('#fbf5e6'); D.ell(g, 1.9, 2.2, 0.16, 0.14); D.ell(g, 1.4, 2.25, 0.14, 0.13);                      // mắt
    g.fillStyle = ink('#1a0a06', 'print'); D.ell(g, 1.94, 2.2, 0.07, 0.08); D.ell(g, 1.44, 2.25, 0.06, 0.07);
    g.fillStyle = ink(GRAIN, 'print'); for (const [x, y] of [[-2.2, 0.5], [-0.4, 0.4], [1.0, 0.25], [-1.3, 3.2], [-0.8, 4.4], [2.4, 0.5]]) D.ell(g, x, y, 0.07, 0.07);
  }, 6.8, 5.8, 'sand scorpion', glowDots([[1.4, 2.25, 0.07], [1.9, 2.2, 0.07]], '#ffd27a'));
}

// ---- 10. pianoplayer: đàn đứng tự gảy, phím đàn là hàm răng, hai bàn tay trắng đặt trên phím ----------------
function pianoplayer() {
  const LACQUER = '#2a1e18', LACQUER_L = '#4a3428', KEY_W = '#fbf5e6', KEY_B = '#1a120c', BRASS = '#d9a53a', HAND = '#f2d6b8', NOTE = '#ffd27a';
  return piece((g, ink) => {
    g.fillStyle = ink(BRASS); D.rect(g, -0.95, 0.0, 0.42, 0.9, 0.1); D.rect(g, 0.53, 0.0, 0.42, 0.9, 0.1);          // bàn đạp
    g.fillStyle = ink(LACQUER); D.rect(g, -2.1, 0.8, 4.2, 4.6, 0.2);                                                // thân đàn
    g.fillStyle = ink(LACQUER_L); D.rect(g, -2.1, 5.1, 4.2, 0.35, 0.12);                                             // nắp
    g.fillStyle = ink(BRASS, 'print'); D.rect(g, -1.9, 4.2, 3.8, 0.12, 0.05);                                       // vạch đồng
    g.fillStyle = ink(KEY_W); D.rect(g, -1.85, 1.95, 3.7, 0.7, 0.08);                                               // phím trắng
    g.fillStyle = ink(KEY_W, 'print'); for (let i = 0; i < 11; i++) D.rect(g, -1.85 + i * 0.34, 1.95, 0.02, 0.7);
    g.fillStyle = ink(KEY_B); for (let i = 0; i < 11; i++) { if (i % 7 === 2 || i % 7 === 6) continue; D.rect(g, -1.85 + i * 0.34 + 0.2, 2.2, 0.22, 0.45, 0.04); }
    g.fillStyle = ink(KEY_W); D.ell(g, -1.2, 2.3, 0.44, 0.34); D.ell(g, 1.25, 2.3, 0.44, 0.34);                      // bàn tay trên phím
    g.fillStyle = ink(HAND); D.ell(g, -1.2, 2.55, 0.4, 0.35); D.ell(g, 1.25, 2.55, 0.4, 0.35);
    g.fillStyle = ink(HAND); tube(g, [[-1.2, 3.3], [-1.0, 2.8]], [0.22, 0.18]); tube(g, [[1.2, 3.3], [1.0, 2.8]], [0.22, 0.18]);
    g.fillStyle = ink('#fbf5e6'); D.rect(g, -1.2, 5.45, 2.4, 0.9, 0.08); D.ell(g, 0, 6.0, 1.3, 0.2);                 // giá nhạc
    g.fillStyle = ink('#2a1408', 'print'); D.rect(g, -0.9, 5.7, 1.8, 0.07); D.rect(g, -0.9, 5.9, 1.8, 0.07);
    g.fillStyle = ink('#fbf5e6'); D.ell(g, -0.75, 4.6, 0.36, 0.34); D.ell(g, 0.75, 4.6, 0.36, 0.34);                 // mắt
    g.fillStyle = ink('#2a1408', 'print'); D.ell(g, -0.7, 4.56, 0.14, 0.15); D.ell(g, 0.8, 4.56, 0.14, 0.15);
    g.fillStyle = ink(NOTE, 'print'); D.ell(g, -1.75, 6.5, 0.12, 0.09, -0.4); D.rect(g, -1.64, 6.5, 0.04, 0.5);
    D.ell(g, 1.9, 6.7, 0.12, 0.09, -0.4); D.rect(g, 2.0, 6.7, 0.04, 0.5);
  }, 5.6, 7.1, 'self piano', glowDots([[-0.7, 4.56, 0.08], [0.8, 4.56, 0.08]], '#ffb36b'));
}

// ---- 11. snowtri: người tuyết ba đầu, mỗi đầu một mũ và một chiếc khăn khác màu ---------------------------------
function snowtri() {
  const SNOW = '#f2f8ff', SNOW_D = '#bcd3e6', CARROT = '#f08a3a', SCARF = ['#c2412d', '#3f7a4a', '#7a3d8f'], STICK = '#7a5a3a', HAT = '#2a2a3a';
  return piece((g, ink) => {
    g.fillStyle = ink(SNOW_D); D.rect(g, -1.4, 0.0, 0.42, 0.6, 0.12); D.rect(g, 1.0, 0.0, 0.42, 0.6, 0.12);
    g.fillStyle = ink(SNOW); D.ell(g, 0, 1.45, 2.1, 1.45);                                                           // quả tuyết dưới
    g.fillStyle = ink(SNOW); D.ell(g, 0, 3.6, 1.6, 1.25);                                                            // quả giữa
    g.fillStyle = ink(SNOW_D, 'print'); D.ell(g, 1.1, 1.0, 0.5, 0.35); D.ell(g, -0.9, 2.4, 0.3, 0.2);
    g.fillStyle = ink(STICK); tube(g, [[-1.1, 3.4], [-2.8, 4.1], [-3.1, 4.7]], [0.1, 0.08, 0.05]); tube(g, [[1.1, 3.4], [2.8, 3.6], [3.0, 4.3]], [0.1, 0.08, 0.05]);
    g.fillStyle = ink(SNOW); D.ell(g, 0, 5.1, 0.95, 0.55);                                                            // cổ
    const heads = [[-1.5, 5.0, 0.8], [1.5, 5.0, 0.8], [0, 6.25, 0.92]];
    heads.forEach(([x, y, r], i) => {
      g.fillStyle = ink(SCARF[i]); D.rect(g, x - r * 0.9, y - r * 0.68, r * 1.8, 0.34, 0.12);                         // khăn
      g.fillStyle = ink(SNOW); D.ell(g, x, y, r, r * 0.92);
      g.fillStyle = ink(HAT); D.rect(g, x - r * 0.72, y + r * 0.56, r * 1.44, 0.28, 0.08); D.rect(g, x - r * 0.4, y + r * 0.8, r * 0.8, r * 0.48, 0.1);  // mũ
      g.fillStyle = ink('#14141e', 'print'); D.ell(g, x - r * 0.36, y + r * 0.12, r * 0.09, r * 0.1); D.ell(g, x + r * 0.36, y + r * 0.12, r * 0.09, r * 0.1);
      g.fillStyle = ink(CARROT); D.poly(g, [[x - 0.05, y - 0.02], [x + 0.05, y - 0.02], [x + r * 0.7, y - r * 0.1]]);
      g.fillStyle = ink('#14141e', 'print'); for (let k = 0; k < 4; k++) D.ell(g, x - r * 0.3 + k * r * 0.2, y - r * 0.42, r * 0.04, r * 0.04);
    });
    g.fillStyle = ink('#2a1408', 'print'); D.ell(g, 0, 3.7, 0.12, 0.12); D.ell(g, 0, 3.0, 0.12, 0.12); D.ell(g, 0, 2.3, 0.12, 0.12);  // cúc áo
  }, 6.4, 7.6, 'three-headed snow', glowDots([[-0.4, 6.0, 0.05]], '#9fe6ff'));
}

// ---- 12. seedgiant: hạt giống khổng lồ nứt ra, mầm xanh nhô lên, một con mắt nằm trong khe nứt ------------------
function seedgiant() {
  const SEED = '#7a4a22', SEED_D = '#5a3416', INNER = '#e8c890', LEAF = '#4f8a3a', LEAF_L = '#7fb35a', ROOT = '#8a6a3a';
  return piece((g, ink) => {
    g.fillStyle = ink(ROOT); tube(g, [[-0.9, 1.4], [-1.6, 0.7], [-1.8, 0.08]], [0.2, 0.14, 0.05]);
    tube(g, [[0.9, 1.4], [1.6, 0.7], [1.8, 0.08]], [0.2, 0.14, 0.05]); tube(g, [[0, 1.3], [0.1, 0.6], [0, 0.08]], [0.18, 0.12, 0.05]);
    g.fillStyle = ink(LEAF); D.ell(g, -0.9, 5.7, 0.9, 0.42, -0.5); D.ell(g, 1.0, 5.8, 0.8, 0.4, 0.35);
    g.fillStyle = ink(LEAF_L); D.ell(g, -0.5, 6.1, 0.36, 0.22, -0.3); D.ell(g, 0.5, 6.2, 0.3, 0.2, 0.2);
    g.fillStyle = ink(SEED); D.ell(g, 0, 3.2, 2.2, 2.5);                                                             // hạt
    g.fillStyle = ink(SEED_D, 'print'); for (const [a, b] of [[-1.7, 2.0], [1.6, 2.2], [-1.2, 4.2], [1.1, 4.4]]) D.ell(g, a, b, 0.3, 0.12, a > 0 ? 0.5 : -0.5);
    g.fillStyle = ink(INNER); D.poly(g, [[-0.9, 5.6], [-0.2, 4.6], [0.3, 5.3], [0.9, 4.5], [1.0, 5.6]]);             // khe nứt sáng
    g.fillStyle = ink('#fbf5e6'); D.ell(g, 0, 3.4, 0.7, 0.6);                                                        // mắt trong khe
    g.fillStyle = ink('#2a1408', 'print'); D.ell(g, 0.1, 3.38, 0.28, 0.3);
    g.fillStyle = ink('#fbf5e6', 'print'); D.ell(g, 0.2, 3.5, 0.08, 0.08);
  }, 5.0, 6.8, 'giant seed', glowDots([[0.1, 3.38, 0.07]], '#c8ff7a'));
}

// ---- 13. coalsmith: thợ rèn than, tạp dề da, búa lớn, đe đặt bên, tia lửa bắn ra ----------------------------
function coalsmith() {
  const COAL = '#2b2a2e', COAL_L = '#4a4a52', GLOW = '#ff7a3a', APRON = '#6b4a2b', IRON = '#56616d', HAMMER = '#8a6a44';
  return piece((g, ink) => {
    g.fillStyle = ink(COAL); D.rect(g, -0.95, 0.0, 0.5, 1.6, 0.12); D.rect(g, 0.35, 0.0, 0.5, 1.6, 0.12);          // chân
    g.fillStyle = ink(COAL); D.rect(g, -1.4, 1.5, 2.8, 2.6, 0.5);                                                    // thân than
    g.fillStyle = ink(APRON); D.rect(g, -0.85, 0.7, 1.7, 2.8, 0.1);                                                  // tạp dề
    g.fillStyle = ink(GLOW, 'print'); D.poly(g, [[-1.0, 3.5], [-0.5, 3.0], [-0.2, 3.6], [0.3, 2.9], [0.9, 3.7]]);    // vết nứt sáng
    g.fillStyle = ink(COAL); tube(g, [[-1.1, 3.8], [-1.9, 2.8], [-2.1, 2.1]], [0.36, 0.3, 0.26]);                   // tay trái
    g.fillStyle = ink(COAL); tube(g, [[1.1, 3.8], [1.9, 4.6], [2.3, 5.3]], [0.36, 0.3, 0.26]);                      // tay phải giơ búa
    g.fillStyle = ink(HAMMER); tube(g, [[2.3, 5.3], [2.9, 5.9]], [0.07, 0.06]);
    g.fillStyle = ink(IRON); D.rect(g, 2.4, 5.7, 0.9, 0.5, 0.08);                                                    // đầu búa
    g.fillStyle = ink(COAL); D.ell(g, 0, 5.0, 1.0, 1.0);                                                             // đầu
    g.fillStyle = ink(COAL_L); D.ell(g, -0.3, 5.3, 0.4, 0.22);
    g.fillStyle = ink(IRON); D.rect(g, 0.5, 0.4, 3.0, 0.4, 0.08); D.poly(g, [[1.4, 0.8], [3.3, 0.8], [3.0, 1.35], [1.9, 1.35]]);   // đe
    g.fillStyle = ink(GLOW, 'print'); for (const [x, y] of [[2.4, 1.6], [2.9, 1.9], [2.1, 2.1], [-2.6, 4.0], [-2.2, 4.6], [0.4, 6.2]]) D.ell(g, x, y, 0.07, 0.07);
  }, 8.6, 8.4, 'coal smith', glowDots([[-0.36, 5.5, 0.1], [0.36, 5.5, 0.1]], '#ff9a3a'));
}

// ---- 14. firejelly: sứa lửa, chuông nóng sáng, xúc tu là lưỡi lửa nhỏ đung đưa ----------------------------------
function firejelly() {
  const FIRE = '#ff7a3d', FIRE_L = '#ffc16a', FIRE_D = '#c2412d', CORE = '#fff0a0';
  return piece((g, ink) => {
    g.fillStyle = ink(FIRE); tube(g, [[-1.2, 3.2], [-1.6, 2.2], [-1.0, 1.2], [-1.5, 0.12]], [0.14, 0.12, 0.1, 0.05]);
    tube(g, [[-0.4, 3.0], [-0.1, 2.0], [-0.6, 1.0], [-0.2, 0.12]], [0.14, 0.12, 0.1, 0.05]);
    tube(g, [[0.4, 3.0], [0.8, 2.0], [0.3, 1.0], [0.7, 0.12]], [0.14, 0.12, 0.1, 0.05]);
    tube(g, [[1.2, 3.2], [1.6, 2.2], [1.0, 1.2], [1.5, 0.12]], [0.14, 0.12, 0.1, 0.05]);
    g.fillStyle = ink(FIRE_L); D.poly(g, [[-0.7, 2.6], [-0.9, 1.5], [-0.6, 0.6], [-0.3, 1.4]]); D.poly(g, [[0.8, 2.6], [1.0, 1.5], [0.6, 0.6], [0.3, 1.4]]);
    g.fillStyle = ink(FIRE_D); D.ell(g, 0, 4.2, 2.0, 1.45);                                                           // chuông
    g.fillStyle = ink(FIRE); D.ell(g, 0, 4.3, 1.8, 1.3);
    g.fillStyle = ink(FIRE_L); D.ell(g, 0, 4.6, 1.1, 0.8);
    g.fillStyle = ink(CORE); D.ell(g, 0, 4.4, 0.55, 0.45);
    g.fillStyle = ink(FIRE_D, 'print'); D.poly(g, [[-1.4, 4.1], [-1.0, 3.7], [-0.8, 4.2]]); D.poly(g, [[1.4, 4.1], [1.0, 3.7], [0.8, 4.2]]);
  }, 4.6, 5.6, 'fire jelly', glowDots([[0, 4.4, 0.6]], '#fff3b0'));
}

// ---- 15. embroidspider: nhện thêu trên khung tròn, chỉ thêu là chân, kim may là ăng-ten --------------------------
function embroidspider() {
  const FABRIC = '#f5ecd6', HOOP = '#8a5a2a', THREAD = ['#c2412d', '#2f5f8f', '#d9a53a', '#3f7a4a'], NEEDLE = '#aeb7c0';
  return piece((g, ink) => {
    const legs = [];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) legs.push([[s * 1.6, 3.1 + (i - 1) * 0.6], [s * (2.6 + i * 0.3), 3.9 - i * 0.5], [s * (3.3 + i * 0.1), 0.1 + i * 0.5]]);
    g.fillStyle = ink(THREAD[1]); for (const L of legs) tube(g, L, [0.13, 0.1, 0.07]);
    g.fillStyle = ink(FABRIC); D.ell(g, 0, 3.2, 1.95, 1.95);
    g.fillStyle = ink(HOOP); tube(g, ring(0, 3.2, 1.95), ring(0, 3.2, 1.95).map(() => 0.14));              // khung tròn (vẽ sau vải)
    g.fillStyle = ink(THREAD[0], 'print'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; D.ell(g, Math.cos(a) * 1.05, 3.2 + Math.sin(a) * 1.05, 0.28, 0.2); }
    g.fillStyle = ink(THREAD[2], 'print'); D.ell(g, 0, 3.2, 0.3, 0.3);
    g.fillStyle = ink(THREAD[3], 'print'); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; D.ell(g, Math.cos(a) * 0.62, 3.2 + Math.sin(a) * 0.62, 0.11, 0.09); }
    g.fillStyle = ink('#14141e'); D.ell(g, -0.55, 3.45, 0.22, 0.24); D.ell(g, 0.55, 3.45, 0.22, 0.24);
    g.fillStyle = ink('#fbf5e6', 'print'); D.ell(g, -0.48, 3.52, 0.07, 0.07); D.ell(g, 0.62, 3.52, 0.07, 0.07);
    g.fillStyle = ink(NEEDLE); D.rect(g, -0.04, 5.0, 0.08, 1.4, 0.03);                                                 // kim
    g.fillStyle = ink(THREAD[0]); tube(g, [[0.04, 5.0], [0.6, 5.4], [0.9, 4.9]], [0.04, 0.03, 0.03]);                   // chỉ đỏ
  }, 7.0, 6.6, 'embroidered spider', glowDots([[-0.55, 3.45, 0.06], [0.55, 3.45, 0.06]], '#ffd0c0'));
}

// ---- 16. whalecity: cá voi mang thành trên lưng, tháp và mái ngói đỏ, vòi nước phun (nhìn nghiêng) ----------------
function whalecity() {
  const BODY = '#3d6f8f', BELLY = '#cfe5ea', FIN = '#2a5470', ROOF = '#b8402e', WALL = '#e7d3a6', WIN = '#2a1a10';
  return piece((g, ink) => {
    g.fillStyle = ink(FIN); D.poly(g, [[-3.2, 2.7], [-4.4, 3.8], [-3.9, 2.4], [-4.5, 1.7], [-3.1, 2.2]]);            // đuôi
    g.fillStyle = ink(BODY); D.ell(g, 0, 2.7, 3.2, 1.3);                                                              // thân
    g.fillStyle = ink(BELLY); D.ell(g, 0.2, 2.0, 2.8, 0.7);                                                           // bụng
    g.fillStyle = ink(FIN); D.poly(g, [[-0.6, 3.7], [0.4, 4.4], [0.9, 3.8]]);                                         // vây lưng
    g.fillStyle = ink(WALL); D.rect(g, -1.5, 3.7, 0.6, 1.1, 0.04); D.rect(g, -0.5, 3.8, 0.7, 1.3, 0.04); D.rect(g, 0.5, 3.6, 0.6, 0.9, 0.04); D.rect(g, 1.3, 3.5, 0.5, 0.8, 0.04);
    g.fillStyle = ink(ROOF); D.poly(g, [[-1.65, 4.8], [-1.2, 5.5], [-0.75, 4.8]]); D.poly(g, [[-0.6, 5.1], [-0.1, 5.9], [0.4, 5.1]]); D.poly(g, [[0.45, 4.5], [0.8, 5.1], [1.1, 4.5]]); D.poly(g, [[1.25, 4.3], [1.55, 4.8], [1.8, 4.3]]);
    g.fillStyle = ink(WIN, 'print'); D.rect(g, -1.35, 4.1, 0.2, 0.25); D.rect(g, -0.35, 4.3, 0.2, 0.25); D.rect(g, 0.7, 4.0, 0.18, 0.22);
    g.fillStyle = ink('#fbf5e6'); D.ell(g, 2.8, 3.0, 0.3, 0.27);                                                       // mắt
    g.fillStyle = ink('#14141e', 'print'); D.ell(g, 2.86, 3.0, 0.13, 0.14);
    g.fillStyle = ink('#cfeef5', 'print'); D.poly(g, [[-0.4, 4.6], [-0.1, 6.0], [0.2, 6.1], [0.0, 4.6]]);              // vòi nước
  }, 9.2, 6.4, 'whale city', glowDots([[2.92, 3.0, 0.07]], '#ffe6a0'));
}

// ---- 17. kitedragon: diều rồng giấy, thân hình thoi, đuôi tua và nơ, dây giữ dưới đất ---------------------------
function kitedragon() {
  const RED = '#d6443a', RED_D = '#8a2a20', GOLD = '#ffd23a', BOW = '#f2c24a', CORD = '#6b4a2b', TAIL = ['#3a8fa0', '#e8c04a', '#c2412d'];
  return piece((g, ink) => {
    g.fillStyle = ink(CORD); tube(g, [[0, 2.4], [0.5, 0.9], [0.2, 0.08]], [0.04, 0.03, 0.02]);                      // dây
    g.fillStyle = ink(TAIL[0]); tube(g, [[0, 2.4], [-0.7, 1.1], [0.3, 0.45], [-0.5, 0.12]], [0.13, 0.11, 0.1, 0.05]);  // tua đuôi
    g.fillStyle = ink(TAIL[1]); tube(g, [[0.2, 2.4], [0.9, 1.2], [0.1, 0.7], [0.9, 0.12]], [0.13, 0.11, 0.1, 0.05]);
    g.fillStyle = ink(TAIL[2]); tube(g, [[-0.2, 2.4], [-1.1, 1.4], [-0.5, 0.9], [-1.4, 0.12]], [0.12, 0.1, 0.09, 0.05]);
    g.fillStyle = ink(BOW); for (const [x, y] of [[-0.3, 1.2], [0.5, 0.9], [-0.9, 0.4]]) { D.poly(g, [[x, y], [x - 0.36, y + 0.22], [x - 0.36, y - 0.22]]); D.poly(g, [[x, y], [x + 0.36, y + 0.22], [x + 0.36, y - 0.22]]); }
    g.fillStyle = ink(RED); D.poly(g, [[0, 6.5], [2.0, 4.2], [0, 1.9], [-2.0, 4.2]]);                                    // thân hình thoi
    g.fillStyle = ink(RED_D, 'print'); D.poly(g, [[0, 6.5], [0.9, 4.2], [0, 1.9]]);
    g.fillStyle = ink(GOLD); D.poly(g, [[-0.1, 5.4], [0, 6.1], [0.1, 5.4]]); D.poly(g, [[-2.0, 4.2], [-2.4, 3.6], [-1.9, 3.5]]); D.poly(g, [[2.0, 4.2], [2.4, 3.6], [1.9, 3.5]]);
    g.fillStyle = ink(RED_D); D.poly(g, [[-1.5, 4.5], [-3.2, 3.4], [-1.3, 3.5]]); D.poly(g, [[1.5, 4.5], [3.2, 3.4], [1.3, 3.5]]);   // cánh
    g.fillStyle = ink('#fbf5e6'); D.ell(g, -0.6, 4.4, 0.42, 0.4); D.ell(g, 0.6, 4.4, 0.42, 0.4);                         // mắt
    g.fillStyle = ink('#14141e', 'print'); D.ell(g, -0.52, 4.38, 0.18, 0.2); D.ell(g, 0.68, 4.38, 0.18, 0.2);
    g.fillStyle = ink(GOLD, 'print'); D.poly(g, [[-0.5, 3.3], [0.5, 3.3], [0.0, 2.6]]);                                     // mũi
  }, 6.6, 6.7, 'kite dragon', glowDots([[-0.6, 4.4, 0.1], [0.6, 4.4, 0.1]], '#ffe27a'));
}

// ---- 18. teapotbeast: ấm trà giận, vòi là cái lưỡi, quai là cánh tay, hơi nước bốc từ nắp ----------------------
function teapotbeast() {
  const JADE = '#2f7a5a', JADE_L = '#5fa88a', GOLD = '#d9a53a', STEAM = '#f7f4ec', MOUTH = '#2a0c08', TONGUE = '#c2412d';
  return piece((g, ink) => {
    g.fillStyle = ink(JADE_L); D.rect(g, -0.9, 0.0, 0.5, 1.3, 0.1); D.rect(g, 0.4, 0.0, 0.5, 1.3, 0.1);            // chân
    g.fillStyle = ink(JADE); tube(g, [[-1.8, 3.0], [-2.6, 3.4], [-3.2, 4.4]], [0.5, 0.36, 0.2]);                    // vòi
    g.fillStyle = ink(TONGUE); D.ell(g, -3.2, 4.45, 0.22, 0.14);
    g.fillStyle = ink(JADE); tube(g, [[1.4, 3.3], [2.9, 3.4], [2.5, 1.6], [1.4, 1.6]], [0.28, 0.26, 0.22, 0.2]);                      // quai
    g.fillStyle = ink(JADE); D.ell(g, 0, 2.8, 2.0, 1.7);                                                             // thân ấm
    g.fillStyle = ink(GOLD, 'print'); for (let i = 0; i < 5; i++) { const a = Math.PI * 0.2 + i * Math.PI * 0.15; D.ell(g, Math.cos(a) * 1.45, 2.8 + Math.sin(a) * 1.2, 0.09, 0.09); }
    g.fillStyle = ink(JADE_L); D.ell(g, 0, 4.6, 1.0, 0.36);                                                            // nắp
    g.fillStyle = ink(GOLD); D.ell(g, 0, 5.0, 0.26, 0.24);                                                             // núm nắp
    g.fillStyle = ink(STEAM, 'print'); D.ell(g, -0.4, 5.6, 0.22, 0.3); D.ell(g, 0.3, 6.0, 0.26, 0.32); D.ell(g, -0.1, 6.5, 0.18, 0.24);
    g.fillStyle = ink('#fbf5e6'); D.ell(g, -0.55, 3.2, 0.34, 0.32); D.ell(g, 0.45, 3.2, 0.34, 0.32);                  // mắt
    g.fillStyle = ink('#14141e', 'print'); D.ell(g, -0.5, 3.16, 0.15, 0.16); D.ell(g, 0.5, 3.16, 0.15, 0.16);
    g.fillStyle = ink(MOUTH); D.poly(g, [[-0.9, 2.3], [0.1, 1.95], [0.9, 2.3], [0.5, 2.1], [-0.2, 2.1]]);            // miệng
  }, 7.4, 6.6, 'angry teapot', glowDots([[-0.5, 3.2, 0.06], [0.5, 3.2, 0.06]], '#ffd27a'));
}

// ---- 19. scissorbird: kéo làm chân, hai lưỡi mở chữ V, hai cán là hai tai, mắt trên khớp ------------------------
function scissorbird() {
  const STEEL = '#c8d1db', STEEL_D = '#7f8a96', HANDLE = '#c2412d', HANDLE_D = '#8a2a20', PIN = '#d9a53a', EYE = '#fbf5e6';
  return piece((g, ink) => {
    g.fillStyle = ink(STEEL); D.poly(g, [[-0.25, 3.25], [0.25, 3.25], [1.6, 0.25], [1.25, 0.05], [-0.1, 2.9]]);       // lưỡi phải
    D.poly(g, [[0.25, 3.25], [-0.25, 3.25], [-1.6, 0.25], [-1.25, 0.05], [0.1, 2.9]]);                              // lưỡi trái
    g.fillStyle = ink(STEEL_D, 'print'); D.poly(g, [[0.1, 2.9], [1.25, 0.05], [1.45, 0.2]]);
    g.fillStyle = ink(HANDLE); D.ell(g, -1.25, 5.35, 0.85, 0.9); D.ell(g, 1.25, 5.35, 0.85, 0.9);                    // cán
    g.fillStyle = ink('#fbf5e6'); D.ell(g, -1.25, 5.35, 0.42, 0.44); D.ell(g, 1.25, 5.35, 0.42, 0.44);
    g.fillStyle = ink(HANDLE_D, 'print'); D.ell(g, -1.25, 5.35, 0.2, 0.22); D.ell(g, 1.25, 5.35, 0.2, 0.22);
    g.fillStyle = ink(PIN); D.ell(g, 0, 3.25, 0.36, 0.36);                                                             // đinh tán
    g.fillStyle = ink(HANDLE); D.ell(g, 0, 3.9, 1.1, 1.0);                                                             // thân
    g.fillStyle = ink(EYE); D.ell(g, -0.42, 4.1, 0.27, 0.28); D.ell(g, 0.42, 4.1, 0.27, 0.28);
    g.fillStyle = ink('#14141e', 'print'); D.ell(g, -0.36, 4.08, 0.12, 0.13); D.ell(g, 0.48, 4.08, 0.12, 0.13);
    g.fillStyle = ink(PIN); D.poly(g, [[-0.22, 3.6], [0.22, 3.6], [0.0, 3.2]]);                                        // mỏ
    g.fillStyle = ink(HANDLE_D, 'print'); D.poly(g, [[-0.5, 2.9], [0.5, 2.9], [0.2, 2.7], [-0.2, 2.7]]);
  }, 5.2, 6.4, 'scissor bird', glowDots([[-0.36, 4.08, 0.05], [0.48, 4.08, 0.05]], '#ffffff'));
}

// ---- 20. hourglassbeast: đồng hồ cát có chân, cát chảy thành dòng nhỏ qua cổ, mặt trên bầu thuỷ tinh ------------
function hourglassbeast() {
  const WOOD = '#6b4a2b', GLASS = '#dce9ea', GLASS_D = '#9ec6cc', SAND = '#e0b56a', SAND_D = '#b8862a', EYE = '#fbf5e6';
  return piece((g, ink) => {
    g.fillStyle = ink(WOOD); D.rect(g, -1.5, 5.9, 3.0, 0.3, 0.12); D.rect(g, -1.5, 0.6, 3.0, 0.3, 0.12);              // mặt bích trên/dưới
    g.fillStyle = ink(WOOD); D.rect(g, -1.0, 0.0, 0.4, 0.7, 0.1); D.rect(g, 0.6, 0.0, 0.4, 0.7, 0.1);                // chân
    g.fillStyle = ink(GLASS); D.poly(g, [[-1.4, 5.9], [1.4, 5.9], [0.25, 3.45], [-0.25, 3.45]]);                       // bầu trên
    D.poly(g, [[-0.25, 3.5], [0.25, 3.5], [0.25, 2.8], [-0.25, 2.8]]);                                               // cổ
    D.poly(g, [[-0.25, 2.85], [0.25, 2.85], [1.4, 0.9], [-1.4, 0.9]]);                                                // bầu dưới
    g.fillStyle = ink(GLASS_D, 'print'); D.poly(g, [[-1.2, 5.75], [1.2, 5.75], [0.3, 3.7], [-0.3, 3.7]]);
    g.fillStyle = ink(SAND); D.poly(g, [[-1.2, 5.75], [1.2, 5.75], [0.7, 4.9], [-0.7, 4.9]]);                         // cát trên
    g.fillStyle = ink(SAND_D); D.poly(g, [[-0.9, 1.1], [0.9, 1.1], [0.9, 1.6], [-0.9, 1.6]]);                         // cát dưới
    g.fillStyle = ink(SAND); D.ell(g, 0, 1.5, 1.2, 0.5);
    g.fillStyle = ink(SAND, 'print'); tube(g, [[0, 3.3], [0, 2.9]], [0.05, 0.05]);
    g.fillStyle = ink(EYE); D.ell(g, -0.45, 2.1, 0.22, 0.24); D.ell(g, 0.45, 2.1, 0.22, 0.24);
    g.fillStyle = ink('#14141e', 'print'); D.ell(g, -0.4, 2.08, 0.1, 0.12); D.ell(g, 0.5, 2.08, 0.1, 0.12);
    g.fillStyle = ink('#2a0c08'); D.poly(g, [[-0.5, 1.75], [0.5, 1.75], [0.25, 1.52], [-0.25, 1.52]]);
  }, 3.8, 6.4, 'hourglass beast', glowDots([[-0.45, 2.1, 0.05], [0.45, 2.1, 0.05]], '#ffe0a0'));
}

// ---- 21. lampeel: lươn đèn nhô khỏi cát, đèn lồng gắn trên cần đầu, răng nhọn lộ ra (nhìn nghiêng) ----------------
function lampeel() {
  const SKIN = '#2f5e54', SKIN_L = '#4f8a7a', FIN = '#1f4a42', LIGHT = '#ffe27a', TEETH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(FIN); D.ell(g, 0.3, 0.45, 1.3, 0.35);                                                           // gốc chìm cát
    g.fillStyle = ink(SKIN); tube(g, [[0.0, 0.5], [1.5, 1.2], [-0.2, 2.4], [1.4, 3.6], [0.1, 4.8]], [0.46, 0.4, 0.36, 0.32, 0.24]);
    g.fillStyle = ink(FIN); tube(g, [[0.0, 0.8], [1.2, 1.4], [-0.3, 2.4], [1.1, 3.6], [0.0, 4.8]], [0.06, 0.06, 0.05, 0.05, 0.04]);
    g.fillStyle = ink(SKIN_L, 'print'); D.ell(g, 0.8, 1.4, 0.18, 0.1); D.ell(g, 0.2, 2.5, 0.14, 0.09); D.ell(g, 1.1, 3.6, 0.14, 0.09);
    g.fillStyle = ink(SKIN); D.ell(g, 0.2, 5.2, 0.62, 0.42);                                                          // đầu
    D.poly(g, [[0.7, 5.25], [1.3, 5.1], [0.7, 4.95]]);                                                               // mõm
    g.fillStyle = ink(TEETH); for (let i = 0; i < 4; i++) D.poly(g, [[0.6 + i * 0.16, 5.0], [0.72 + i * 0.16, 5.0], [0.66 + i * 0.16, 4.82]]);
    g.fillStyle = ink(FIN); tube(g, [[0.2, 5.5], [-0.2, 6.0], [-0.4, 6.5]], [0.08, 0.06, 0.05]);                     // cần đèn
    g.fillStyle = ink(LIGHT); D.ell(g, -0.45, 6.75, 0.36, 0.42);                                                      // đèn
    g.fillStyle = ink('#fbf5e6'); D.ell(g, 0.4, 5.35, 0.14, 0.14);
    g.fillStyle = ink('#14141e', 'print'); D.ell(g, 0.44, 5.35, 0.07, 0.08);
  }, 4.8, 7.4, 'lantern eel', glowDots([[-0.45, 6.75, 0.2]], '#fff3b0'));
}

// ---- bảng quái ---------------------------------------------------------------------------------------------------
const SPEC = {
  lanternghost:  { make: lanternghost, flat: true, vi: 'Đèn lồng ma',       en: 'Lantern wisp',         blurb_vi: 'Chiếc đèn giấy tự lơ lửng trong đêm, hai mắt sáng dẫn bạn lạc vào rừng.', blurb_en: 'A paper lantern that floats through the night, its two eyes leading travellers astray.' },
  bookbiter:     { make: bookbiter, flat: true, vi: 'Tủ sách cắn người', en: 'Bookbiter',            blurb_vi: 'Tủ sách cũ thấy ai đọc to là tự mở miệng, lấy gáy sách làm răng.', blurb_en: 'An old bookcase that opens its mouth at anyone reading aloud, with book spines for teeth.' },
  bellwalker:    { make: bellwalker, flat: true, vi: 'Chuông đồng đi lạc', en: 'Walking bell',        blurb_vi: 'Quả chuông đồng rêu xanh bỏ tháp mà đi, lưỡi là một quả cầu đen.', blurb_en: 'A green-stained bronze bell that left its tower to wander, its tongue a black ball.' },
  umbrellawing:  { make: umbrellawing, flat: true, scale: 1.05, vi: 'Ô che bay', en: 'Flying parasol',   blurb_vi: 'Chiếc ô quên chủ, mở cánh dơi và bay theo người đi mưa.', blurb_en: 'A parasol that forgot its owner, spreads bat wings and follows walkers in the rain.' },
  windmillrage:  { make: windmillrage, flat: true, vi: 'Cối xay giận dữ', en: 'Angry windmill',     blurb_vi: 'Cối xay gió đòi lương thực, cánh vải đỏ quét qua đồng như cơn giận.', blurb_en: 'A windmill demanding its grain, red sails sweeping the fields like a tantrum.' },
  crystaleye:    { make: crystaleye, flat: true, vi: 'Quả cầu nhìn trộm', en: 'Peeping crystal',  blurb_vi: 'Quả cầu pha lê trên ba chân rễ, con mắt trong lòng luôn theo dõi bạn.', blurb_en: 'A crystal ball on three root legs, with an eye inside that never looks away.' },
  floatmask:     { make: floatmask, flat: true, vi: 'Mặt nạ lơ lửng', en: 'Floating mask',      blurb_vi: 'Mặt nạ lễ hội bay giữa sân khấu, dải lụa đỏ xanh quấn lấy người xem.', blurb_en: 'A festival mask drifting over the stage, its silk ribbons wrapping around the audience.' },
  iceunicorn:    { make: iceunicorn, vi: 'Kỳ lân băng vỡ', en: 'Shattered ice unicorn', blurb_vi: 'Kỳ lân làm bằng băng nứt, mỗi bước là một tiếng rắc giòn tan.', blurb_en: 'A unicorn carved from cracked ice, each step a brittle crack.' },
  sandscorpion:  { make: sandscorpion, vi: 'Bọ cạp cát', en: 'Sand scorpion', blurb_vi: 'Bọ cạp khổng lồ nằm im dưới cát, chỉ lộ đuôi khi có người đi qua.', blurb_en: 'A giant scorpion lying still under the sand, showing only its tail when someone passes.' },
  pianoplayer:   { make: pianoplayer, flat: true, vi: 'Đàn tự gảy', en: 'Self-playing piano', blurb_vi: 'Cây đàn đứng tự gảy bản nhạc không ai soạn, phím của nó là hàm răng.', blurb_en: 'An upright piano playing a tune no one wrote, its keys are its teeth.' },
  snowtri:       { make: snowtri, flat: true, vi: 'Người tuyết ba đầu', en: 'Three-headed snowman', blurb_vi: 'Ba cái đầu chung một thân tuyết, cãi nhau không dứt về đường đi.', blurb_en: 'Three heads on one snow body, arguing without end about which way to go.' },
  seedgiant:     { make: seedgiant, flat: true, vi: 'Hạt giống khổng lồ', en: 'Giant seed', blurb_vi: 'Hạt giống bị nứt vỏ, mầm xanh vừa nhú và một con mắt đang mở.', blurb_en: 'A cracked seed, a green sprout just breaking through, and an eye already open.' },
  coalsmith:     { make: coalsmith, flat: true, vi: 'Thợ rèn than', en: 'Coal smith', blurb_vi: 'Thợ rèn làm bằng than, rèn gì cũng ra tia lửa và vết nứt sáng.', blurb_en: 'A blacksmith made of coal, every strike throws sparks and splits glowing cracks.' },
  firejelly:     { make: firejelly, flat: true, vi: 'Sứa lửa', en: 'Fire jelly', blurb_vi: 'Sứa nóng như than, trôi trong gió và thả những lưỡi lửa xuống đất.', blurb_en: 'A jellyfish hot as embers, drifting on the wind and dropping tongues of fire.' },
  embroidspider: { make: embroidspider, flat: true, vi: 'Nhện thêu', en: 'Embroidered spider', blurb_vi: 'Nhện được thêu trên khung vải, chân là chỉ màu, kim may lúc nào cũng chĩa về bạn.', blurb_en: 'A spider stitched onto a hoop, its legs made of coloured thread and its needle always pointed at you.' },
  whalecity:     { make: whalecity, vi: 'Cá voi mang thành', en: 'Whale of the walled town', blurb_vi: 'Cá voi cõng cả một thị trấn trên lưng, mỗi khi lặn là cả phố ướt nhem.', blurb_en: 'A whale carrying a whole town on its back; every dive soaks the streets.' },
  kitedragon:    { make: kitedragon, flat: true, vi: 'Diều rồng', en: 'Kite dragon', blurb_vi: 'Con diều hình rồng buộc dây dưới đất, đuôi tua và nơ bay phần phật.', blurb_en: 'A dragon-shaped kite tethered to the ground, its tail of ribbons and bows flapping.' },
  teapotbeast:   { make: teapotbeast, flat: true, vi: 'Ấm trà giận', en: 'Angry teapot', blurb_vi: 'Ấm trà bốc hơi giận dữ, vòi phun lưỡi đỏ và nắp kêu lên khi sôi.', blurb_en: 'A furious teapot steaming with a red tongue for a spout and a lid that rattles when it boils.' },
  scissorbird:   { make: scissorbird, flat: true, vi: 'Kéo chim', en: 'Scissor bird', blurb_vi: 'Chiếc kéo đứng hai chân, đôi cán như đôi tai, sẵn sàng cắt đứt đường lui.', blurb_en: 'A pair of scissors standing on two blades, its handles like ears, ready to cut off your retreat.' },
  hourglassbeast:{ make: hourglassbeast, flat: true, vi: 'Đồng hồ cát', en: 'Hourglass beast', blurb_vi: 'Đồng hồ cát có chân, cát rơi từng hạt đếm ngược lượt của bạn.', blurb_en: 'An hourglass on legs, its sand falling grain by grain to count down your turns.' },
  lampeel:       { make: lampeel, vi: 'Lươn đèn', en: 'Lantern eel', blurb_vi: 'Lươn nhô khỏi cát, đèn lồng trên đầu nhử con mồi lại gần.', blurb_en: 'An eel rising from the sand, a lantern on its head luring prey closer.' },
};

export const MONSTER3_KEYS = ['lanternghost', 'bookbiter', 'bellwalker', 'umbrellawing', 'windmillrage', 'crystaleye', 'floatmask',
  'iceunicorn', 'sandscorpion', 'pianoplayer', 'snowtri', 'seedgiant', 'coalsmith', 'firejelly', 'embroidspider', 'whalecity',
  'kitedragon', 'teapotbeast', 'scissorbird', 'hourglassbeast', 'lampeel'];
export const MONSTER3_INFO = Object.fromEntries(MONSTER3_KEYS.map((k) => {
  const s = SPEC[k];
  return [k, { vi: s.vi, en: s.en, blurb_vi: s.blurb_vi, blurb_en: s.blurb_en }];
}));

/**
 * Dựng một quái giấy đợt 3. world: World (dùng world.card, world.cross). k: hạt giống nếp giấy.
 * Trả về hinge: h.group tại gốc (đặt vị trí bằng h.group.position), h.set(1, delay) để dựng dậy, h.reset(0) để
 * nằm lại. Thêm h.group vào scene/stageItems và h vào hinges/stageHinges. Gọi applyRise(world, h, {delay}) để có
 * bụi, tiếng và rung khi dựng dậy (src/rise.js).
 */
export function buildMonster3(world, key, k = 0) {
  const s = SPEC[key];
  if (!s) throw new Error(`buildMonster3: không có quái '${key}'`);
  const [pts, paint, holes] = s.make();
  const mesh = s.flat
    ? world.card(pts, paint, { back: 'mirror', seed: 900 + k, holes })
    : world.cross(pts, paint, { seed: 900 + k, angle: 60, holes });
  if (s.scale) mesh.scale.setScalar(s.scale);
  const h = hinge(mesh, { at: new THREE.Vector3(0, 0, 0), open: 0, size: 1 });
  h.update(0);
  h.key = key;
  return h;
}
