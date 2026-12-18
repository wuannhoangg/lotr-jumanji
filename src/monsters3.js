// Quái giấy đợt 3 (bản 8, agent monsters3): 21 quái ĐỘC LẠ, không bám Tolkien. Nhiều con là VẬT THỂ SỐNG (đèn lồng,
// tủ sách, chuông, ô, cối xay, quả cầu, mặt nạ, đàn, kéo, đồng hồ cát...) để khác hẳn các sinh vật có sẵn.
// Dựng bằng papercraft như src/monsters.js: mỗi quái là [outline, paint] cho world.card (thẻ phẳng, nhìn chính diện)
// hoặc world.cross (thập giấy, nhìn nghiêng). buildMonster3 bọc thành hinge: h.group, h.set(1, delay), h.reset(0),
// h.update(dt). Đặt quái nằm bẹp rồi dựng dậy bằng applyRise/riseUp (src/rise.js).
// Hệ toạ độ hình: đáy ở y = 0, tâm x = 0, đơn vị ~ ô bàn cờ / 3.4. Mặt quái nhìn về +z (camera). Cao 4 đến 8 đơn vị.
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
  const PAPER = '#e07a2a', RIB = '#7a2a12', CAP = '#3e1808', TAIL = '#f0a04a', DARK = '#8a3416';
  return piece((g, ink) => {
    g.fillStyle = ink(CAP); D.rect(g, -0.07, 5.2, 0.14, 0.7); D.ell(g, 0, 5.95, 0.24, 0.24);       // quai xách
    g.fillStyle = ink(CAP); spike(g, -1.0, 5.4, -0.45, 5.4, -0.9, 6.6); spike(g, 0.45, 5.4, 1.0, 5.4, 0.9, 6.6);   // hai sừng đèn
    g.fillStyle = ink(TAIL);
    for (const [x, dx] of [[-0.8, -0.2], [-0.3, 0.15], [0.3, -0.12], [0.8, 0.22]]) {
      D.poly(g, [[x - 0.14, 1.9], [x + 0.14, 1.9], [x + dx + 0.12, 0.45], [x + dx, 0.0], [x + dx - 0.12, 0.45]]);   // tua lửa nhọn
    }
    g.fillStyle = ink(PAPER); D.ell(g, 0, 3.5, 1.5, 1.95);                                           // thân đèn
    g.fillStyle = ink(DARK); D.ell(g, 0.15, 1.9, 1.2, 0.5);                                          // đáy cháy đen
    g.fillStyle = ink(RIB); for (const x of [-0.95, -0.48, 0, 0.48, 0.95]) D.rect(g, x - 0.04, 1.85, 0.08, 3.3);
    g.fillStyle = ink(CAP); D.rect(g, -1.05, 5.2, 2.1, 0.3, 0.12); D.rect(g, -1.0, 1.5, 2.0, 0.28, 0.12);
    brow(g, ink, -0.5, 4.2, 0.62, -1, '#2a0c04'); brow(g, ink, 0.5, 4.2, 0.62, 1, '#2a0c04');   // lông mày giận
    slitEye(g, ink, -0.5, 3.72, 0.3, 0.27, '#ff4a1a', -1); slitEye(g, ink, 0.5, 3.72, 0.3, 0.27, '#ff4a1a', 1);
    g.fillStyle = ink('#2a0a04', 'print'); D.poly(g, [[-0.8, 2.98], [0.8, 2.98], [0.5, 2.45], [0, 2.32], [-0.5, 2.45]]);   // há miệng
    fangRow(g, ink, -0.7, 0.7, 2.98, 0.42, 4, '#fff4dc', -1);                                       // nanh trên
    fangRow(g, ink, -0.55, 0.55, 2.45, 0.32, 3, '#fff4dc', 1);                                       // nanh dưới
    crack(g, ink, [[0.95, 4.9], [1.25, 4.35], [1.0, 3.85], [1.3, 3.2]], 0.035);                      // vết rách giấy
  }, 3.8, 6.0, 'lantern ghost', glowDots([[-0.5, 3.72, 0.16], [0.5, 3.72, 0.16]], '#ffe27a'));
}

// ---- 2. bookbiter: tủ sách có miệng đầy gáy sách làm răng ----------------------------------------------------
function bookbiter() {
  const WOOD = '#5a2e18', WOOD_D = '#2e140a', TOOTH = '#fff4dc', MOUTH = '#1a0604', RED = '#c8281e';
  return piece((g, ink) => {
    g.fillStyle = ink(WOOD_D); D.poly(g, [[-2.0, 0.8], [-2.6, 0.05], [-1.7, 0.8]]); D.poly(g, [[-1.4, 0.8], [-1.7, 0.0], [-1.0, 0.8]]);   // vuốt trái
    D.poly(g, [[2.0, 0.8], [2.6, 0.05], [1.7, 0.8]]); D.poly(g, [[1.4, 0.8], [1.7, 0.0], [1.0, 0.8]]);                                   // vuốt phải
    g.fillStyle = ink(WOOD); D.poly(g, [[-2.1, 0.7], [2.1, 0.7], [2.2, 4.8], [1.6, 5.7], [-1.6, 5.7], [-2.2, 4.8]]);                     // thân tủ góc cạnh
    g.fillStyle = ink(WOOD_D); spike(g, -2.2, 5.3, -1.5, 5.7, -2.9, 6.3); spike(g, 1.5, 5.7, 2.2, 5.3, 2.9, 6.3);                         // hai sừng góc tủ
    g.fillStyle = ink(WOOD_D); D.rect(g, -2.2, 5.5, 4.4, 0.35, 0.1);                                                                       // nóc
    books(g, ink, 4.95, 0.5, [[-1.9, 0.42, '#8f2a1e'], [-1.46, 0.3, '#2a4a6e'], [-1.14, 0.46, '#b8801e'], [-0.66, 0.34, '#2e5a36'],
      [-0.3, 0.44, '#5a2a6e'], [0.16, 0.32, '#8f2a1e'], [0.5, 0.42, '#2a4a6e'], [0.94, 0.36, '#b8801e'], [1.32, 0.5, '#2e5a36']]);
    brow(g, ink, -0.8, 4.35, 0.8, -1, '#1a0604'); brow(g, ink, 0.8, 4.35, 0.8, 1, '#1a0604');                                              // lông mày giận
    slitEye(g, ink, -0.8, 3.7, 0.34, 0.3, RED, -1); slitEye(g, ink, 0.8, 3.7, 0.34, 0.3, RED, 1);
    g.fillStyle = ink(MOUTH); D.rect(g, -1.5, 1.2, 3.0, 1.5, 0.3);                                                                         // miệng
    g.fillStyle = ink(RED); D.ell(g, 0, 1.36, 0.7, 0.2);                                                                                  // lưỡi
    fangRow(g, ink, -1.4, 1.4, 2.75, 0.5, 6, TOOTH, -1);                                                                                  // nanh trên
    fangRow(g, ink, -1.2, 1.2, 1.25, 0.42, 5, TOOTH, 1);                                                                                  // nanh dưới
    crack(g, ink, [[-1.6, 2.3], [-1.0, 2.0], [-0.6, 2.5]], 0.03); crack(g, ink, [[1.2, 3.1], [1.8, 2.6]], 0.03);                         // vết cào
  }, 4.4, 6.0, 'bookbiter', glowDots([[-0.8, 3.7, 0.1], [0.8, 3.7, 0.1]], '#ffb36b'));
}

// ---- 3. bellwalker: quả chuông đồng biết đi, có mắt trên thân, lưỡi chuông là quả cầu đen ---------------------
function bellwalker() {
  const BRONZE = '#a86a22', BRONZE_D = '#4e2e10', VERDI = '#3e8a6a', TONGUE = '#1a0c06', RED = '#e0301e', BONE = '#f4ead2';
  // profil chuông: đỉnh tròn, loe dần xuống váy, mép dưới cong nhẹ
  const bellPts = () => {
    const L = [], R = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, y = 4.5 - t * 2.3, x = 0.45 + 1.6 * Math.pow(t, 0.55); R.push([x, y]); L.push([-x, y]); }
    return [...L.reverse(), ...R, [1.0, 2.05], [0, 1.95], [-1.0, 2.05]];
  };
  return piece((g, ink) => {
    g.fillStyle = ink(BRONZE_D); D.rect(g, -1.1, 0.0, 0.34, 2.2, 0.12); D.rect(g, 0.76, 0.0, 0.34, 2.2, 0.12);          // chân
    D.rect(g, -1.35, 0.0, 0.7, 0.28, 0.1); D.rect(g, 0.6, 0.0, 0.7, 0.28, 0.1);                                       // bàn chân
    D.poly(g, [[-1.35, 0.25], [-1.78, 0.05], [-1.2, 0.28]]); D.poly(g, [[1.35, 0.25], [1.78, 0.05], [1.2, 0.28]]);   // móng vuốt
    g.fillStyle = ink(BRONZE); D.poly(g, bellPts());
    g.fillStyle = ink(BRONZE_D); D.rect(g, -2.0, 2.05, 4.0, 0.3, 0.12);                                              // viền váy chuông
    fangRow(g, ink, -1.9, 1.9, 2.05, 0.4, 7, BONE, -1);                                                              // răng mép chuông
    g.fillStyle = ink(BRONZE_D); D.ell(g, 0, 4.7, 0.36, 0.3);                                                        // núm
    g.fillStyle = ink(VERDI, 'print'); D.ell(g, -1.2, 3.2, 0.25, 0.18); D.ell(g, 1.05, 2.6, 0.2, 0.16); D.ell(g, 0.3, 3.9, 0.16, 0.12);
    brow(g, ink, -0.7, 3.98, 0.6, -1, '#1a0c06'); brow(g, ink, 0.7, 3.98, 0.6, 1, '#1a0c06');                        // lông mày giận
    slitEye(g, ink, -0.7, 3.5, 0.32, 0.28, RED, -1); slitEye(g, ink, 0.7, 3.5, 0.32, 0.28, RED, 1);
    g.fillStyle = ink(TONGUE); D.ell(g, 0, 1.55, 0.36, 0.52);                                                        // lưỡi chuông (quả cầu)
    g.fillStyle = ink(RED); D.ell(g, 0, 1.2, 0.22, 0.22);
    crack(g, ink, [[0.9, 4.8], [1.3, 4.2], [1.0, 3.6]], 0.03);                                                       // vết nứt chuông
  }, 4.8, 5.4, 'walking bell', glowDots([[-0.7, 3.5, 0.12], [0.7, 3.5, 0.12]], '#ff8a4a'));
}

// ---- 4. umbrellawing: ô che giấy bay, cánh dơi hai bên, một mắt dưới tán, chân là ba đầu tua ---------------------
function umbrellawing() {
  const CANOPY = '#2a2f4a', CANOPY_L = '#6a5a7a', WING = '#14141e', SHAFT = '#4a3424', TIP = '#c8281e', BONE = '#f4ead2';
  return piece((g, ink) => {
    g.fillStyle = ink(WING);
    D.poly(g, [[-2.2, 4.6], [-3.5, 5.6], [-4.6, 5.5], [-3.7, 4.4], [-4.3, 3.6], [-2.8, 3.7]]);                 // cánh trái
    D.poly(g, [[2.2, 4.6], [3.5, 5.6], [4.6, 5.5], [3.7, 4.4], [4.3, 3.6], [2.8, 3.7]]);                        // cánh phải
    D.poly(g, [[-4.6, 5.5], [-5.0, 6.2], [-4.3, 5.7]]); D.poly(g, [[4.6, 5.5], [5.0, 6.2], [4.3, 5.7]]);       // móng cánh
    g.fillStyle = ink(TIP, 'print'); for (const [x1, y1] of [[-3.4, 5.1], [-3.9, 4.6], [3.4, 5.1], [3.9, 4.6]]) D.ell(g, x1, y1, 0.14, 0.1);
    g.fillStyle = ink(SHAFT); D.rect(g, -0.07, 0.8, 0.14, 4.1);                                                   // cán
    g.fillStyle = ink(TIP); D.poly(g, [[-0.1, 6.1], [0.0, 6.6], [0.12, 6.1]]);                                    // đầu nhọn
    g.fillStyle = ink(WING); tube(g, [[-1.6, 3.8], [-2.0, 1.8], [-1.8, 0.12]], [0.1, 0.08, 0.04]);               // chân trái
    tube(g, [[1.6, 3.8], [2.0, 1.8], [1.8, 0.12]], [0.1, 0.08, 0.04]);                                             // chân phải
    D.poly(g, [[-1.8, 0.2], [-2.1, 0.02], [-1.6, 0.14]]); D.poly(g, [[1.8, 0.2], [2.1, 0.02], [1.6, 0.14]]);     // móng chân
    const dome = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; dome.push([-2.6 * Math.cos(a), 4.4 + 1.9 * Math.sin(a)]); }
    const rim = []; for (let i = 0; i < 4; i++) { const xr = 2.6 - i * 1.3; rim.push([xr - 0.65, 3.55], [xr - 1.3, 4.4]); }   // viền xếp nếp, từ phải sang trái
    g.fillStyle = ink(CANOPY); D.poly(g, [...dome, ...rim]);                 // tán (vòm, viền xếp nếp)
    g.fillStyle = ink(CANOPY_L);
    for (const [x0, x1] of [[-2.6, -1.3], [-0.4, 0.4], [1.3, 2.6]]) D.poly(g, [[x0, 4.4], [x1, 4.4], [(x0 + x1) / 2, 2.98]]);  // múi tán
    fangRow(g, ink, -2.5, 2.5, 3.6, 0.42, 6, BONE, -1);                                                           // răng viền tán
    g.fillStyle = ink(TIP); D.ell(g, 0, 4.4, 0.3, 0.2);
    // mắt dưới tán (slitEye)
    slitEye(g, ink, 0, 3.4, 0.46, 0.38, TIP, 0, '#14141e');
    brow(g, ink, -0.55, 3.95, 0.5, -1, '#14141e', 0.12); brow(g, ink, 0.55, 3.95, 0.5, 1, '#14141e', 0.12);     // lông mày giận
  }, 9.0, 6.8, 'umbrella wing', glowDots([[-0.14, 3.4, 0.1], [0.14, 3.4, 0.1]], '#ff3a3a'));
}

// ---- 5. windmillrage: cối xay gió giận dữ, cánh vải đỏ, mặt nhăn và lông mày nhọn ------------------------------
function windmillrage() {
  const STONE = '#cbb27a', STONE_D = '#7a5c36', ROOF = '#6a1e14', SAIL = '#b82828', SAIL_L = '#e8806a', HUB = '#3a2414', TOOTH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(STONE_D); D.rect(g, -1.5, 0, 0.5, 0.6, 0.12); D.rect(g, 1.0, 0, 0.5, 0.6, 0.12);            // chân
    g.fillStyle = ink(STONE); D.poly(g, [[-1.0, 0.4], [1.0, 0.4], [0.62, 4.35], [-0.62, 4.35]]);                 // tháp
    g.fillStyle = ink(STONE_D, 'print'); for (const y of [1.0, 1.7, 2.4, 3.1, 3.8]) D.rect(g, -1.0 + (y % 2 ? 0.2 : 0), y, 2.0, 0.05);
    crack(g, ink, [[-0.6, 1.2], [-0.2, 1.9], [-0.5, 2.6], [0.1, 3.2]], 0.03);                                     // vết nứt tháp
    g.fillStyle = ink(ROOF); D.poly(g, [[-0.95, 4.35], [0.95, 4.35], [0, 5.1]]);                                    // mái
    brow(g, ink, -0.36, 3.85, 0.62, -1, '#2a0c04'); brow(g, ink, 0.36, 3.85, 0.62, 1, '#2a0c04');                  // lông mày giận
    slitEye(g, ink, -0.36, 3.45, 0.22, 0.2, '#ff3a1a', -1); slitEye(g, ink, 0.36, 3.45, 0.22, 0.2, '#ff3a1a', 1);
    g.fillStyle = ink('#2a0c04', 'print'); D.poly(g, [[-0.62, 2.95], [0.62, 2.95], [0.36, 2.55], [-0.36, 2.55]]);   // miệng gầm
    fangRow(g, ink, -0.5, 0.5, 2.95, 0.26, 4, TOOTH, -1);                                                         // nanh trên
    fangRow(g, ink, -0.4, 0.4, 2.55, 0.2, 3, TOOTH, 1);                                                           // nanh dưới
    const hub = [0, 4.85];
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 2 * i + 0.35, L = 2.45, w = 0.42;
      const ux = Math.cos(a), uy = Math.sin(a), px = -uy * w, py = ux * w;
      g.fillStyle = ink(i % 2 ? SAIL : SAIL_L);
      D.poly(g, [[hub[0] + px * 0.2, hub[1] + py * 0.2], [hub[0] + ux * L + px, hub[1] + uy * L + py], [hub[0] + ux * L - px, hub[1] + uy * L - py], [hub[0] - px * 0.2, hub[1] - py * 0.2]]);
      g.fillStyle = ink(ROOF); spike(g, hub[0] + ux * (L - 0.5) + px, hub[1] + uy * (L - 0.5) + py, hub[0] + ux * (L - 0.5) - px, hub[1] + uy * (L - 0.5) - py, hub[0] + ux * (L + 0.5), hub[1] + uy * (L + 0.5));   // gai cánh
    }
    g.fillStyle = ink(HUB); D.ell(g, hub[0], hub[1], 0.36, 0.36);
  }, 6.4, 7.4, 'windmill rage', glowDots([[-0.36, 3.45, 0.1], [0.36, 3.45, 0.1]], '#ff6a3a'));
}

// ---- 6. crystaleye: quả cầu pha lê có một con mắt, ba chân rễ cắm xuống đất ----------------------------------
function crystaleye() {
  const CRYST = '#6fb0d0', FACET = '#2a5f88', SPARK = '#e8fbff', IRIS = '#c8281e', SPIKE = '#b8f0ff', DARK = '#1d3b6e';
  return piece((g, ink) => {
    g.fillStyle = ink(FACET); tube(g, [[-0.9, 1.9], [-1.5, 1.0], [-1.8, 0.1]], [0.2, 0.14, 0.06]);
    tube(g, [[0.9, 1.9], [1.5, 1.0], [1.8, 0.1]], [0.2, 0.14, 0.06]); tube(g, [[0, 1.8], [0, 0.9], [0.05, 0.08]], [0.2, 0.14, 0.06]);
    D.poly(g, [[-1.85, 0.2], [-2.05, 0.02], [-1.6, 0.05]]); D.poly(g, [[1.85, 0.2], [2.05, 0.02], [1.6, 0.05]]);  // móng rễ
    g.fillStyle = ink(SPIKE); D.poly(g, [[-0.7, 4.9], [-0.5, 5.9], [-0.25, 5.0]]); D.poly(g, [[-0.2, 5.2], [0.0, 6.2], [0.25, 5.2]]); D.poly(g, [[0.3, 4.9], [0.55, 5.8], [0.7, 4.8]]);
    D.poly(g, [[-1.5, 4.2], [-2.1, 4.9], [-1.3, 4.6]]); D.poly(g, [[1.5, 4.2], [2.1, 4.9], [1.3, 4.6]]);            // gai hai bên
    g.fillStyle = ink(CRYST); D.ell(g, 0, 3.45, 2.0, 2.0);                                                               // quả cầu
    g.fillStyle = ink(FACET, 'print'); D.poly(g, [[-1.6, 3.2], [-0.4, 5.0], [0.2, 2.1]]); D.poly(g, [[1.3, 2.5], [1.8, 4.2], [0.9, 4.8]]);
    g.fillStyle = ink(SPARK, 'print'); D.ell(g, -1.0, 4.4, 0.32, 0.18, -0.5); D.ell(g, 0.9, 1.9, 0.2, 0.1, 0.4);
    crack(g, ink, [[-1.2, 2.0], [-0.6, 2.6], [-0.9, 3.1]], 0.04, DARK);                                                 // vết nứt pha lê
    slitEye(g, ink, 0.1, 3.5, 0.95, 0.85, IRIS, 0, '#0a1424');                                                           // mắt giận (mí dày)
    brow(g, ink, -0.75, 4.42, 0.9, -1, DARK, 0.12); brow(g, ink, 0.95, 4.42, 0.9, 1, DARK, 0.12);
  }, 4.6, 6.0, 'crystal eye', glowDots([[0.1, 3.5, 0.12]], '#ff8a8a'));
}

// ---- 7. floatmask: mặt nạ đá lơ lửng, khe mắt xanh, dải lụa đỏ xanh buông xuống ---------------------------------
function floatmask() {
  const FACE = '#e8d2a0', FACE_D = '#a88850', RED = '#8a1a14', GOLD = '#b8801e', TOOTH = '#fff4dc', RIBBON = ['#8a2a1a', '#2a5a6a', '#b8801e'];
  return piece((g, ink) => {
    g.fillStyle = ink(GOLD); spike(g, -1.3, 6.0, -0.7, 6.1, -1.1, 7.0); spike(g, 0.7, 6.1, 1.3, 6.0, 1.1, 7.0);      // sừng vàng
    g.fillStyle = ink(GOLD); D.ell(g, 0, 4.1, 2.1, 2.3);                                                                 // viền mặt nạ
    g.fillStyle = ink(FACE); D.ell(g, 0, 4.1, 1.9, 2.1);                                                                 // mặt
    g.fillStyle = ink(FACE_D); D.ell(g, 0, 2.85, 1.1, 0.55);                                                             // cằm
    g.fillStyle = ink(RED, 'print'); D.poly(g, [[-1.6, 4.9], [-1.1, 5.7], [-0.6, 5.1], [-1.0, 4.9]]); D.poly(g, [[1.6, 4.9], [1.1, 5.7], [0.6, 5.1], [1.0, 4.9]]);   // họa tiết đỏ
    g.fillStyle = ink(GOLD, 'print'); for (const [x, y] of [[-1.35, 3.7], [1.35, 3.7], [0, 6.0]]) D.ell(g, x, y, 0.16, 0.16);
    brow(g, ink, -0.66, 4.72, 0.7, -1, '#1a0604'); brow(g, ink, 0.66, 4.72, 0.7, 1, '#1a0604');                       // lông mày giận
    slitEye(g, ink, -0.66, 4.2, 0.3, 0.2, '#ff3a1a', -1); slitEye(g, ink, 0.66, 4.2, 0.3, 0.2, '#ff3a1a', 1);
    g.fillStyle = ink(FACE_D); D.poly(g, [[-0.14, 4.1], [0.14, 4.1], [0.0, 3.4]]);                                       // sống mũi
    g.fillStyle = ink(RIBBON[0]); tube(g, [[-1.8, 3.9], [-3.0, 4.6], [-3.6, 5.6], [-3.2, 6.4]], [0.22, 0.26, 0.2, 0.12]);   // lụa trái lượn lên
    g.fillStyle = ink(RIBBON[1]); tube(g, [[1.8, 3.9], [3.0, 4.6], [3.6, 5.6], [3.2, 6.4]], [0.22, 0.26, 0.2, 0.12]);       // lụa phải lượn lên
    g.fillStyle = ink(RIBBON[2]); tube(g, [[0, 1.8], [0.5, 1.0], [-0.3, 0.4]], [0.14, 0.12, 0.08]);                          // đuôi lụa treo
    g.fillStyle = ink(RED); D.poly(g, [[-0.9, 2.95], [0.9, 2.95], [0.55, 2.55], [0, 2.7], [-0.55, 2.55]]);                 // miệng gầm
    fangRow(g, ink, -0.8, 0.8, 2.95, 0.42, 4, TOOTH, -1);                                                                 // nanh trên
    fangRow(g, ink, -0.6, 0.6, 2.55, 0.3, 3, TOOTH, 1);                                                                   // nanh dưới
    crack(g, ink, [[0.5, 5.8], [0.9, 5.0], [0.6, 4.5]], 0.03);                                                            // vết nứt mặt nạ
  }, 7.6, 6.4, 'floating mask', glowDots([[-0.66, 4.2, 0.1], [0.66, 4.2, 0.1]], '#ff5a3a'));
}

// ---- 8. iceunicorn: kỳ lân băng vỡ, sừng băng nhọn, chân là những mảnh băng xếp chồng (nhìn nghiêng) ----------
function iceunicorn() {
  const ICE = '#a8d8f0', ICE_D = '#4f86b0', CRACK = '#1a2a5a', MANE = '#3f6f9a', TOOTH = '#fff4dc', DARK = '#1a2a5a';
  return piece((g, ink) => {
    g.fillStyle = ink(ICE_D); D.rect(g, -1.5, 0.0, 0.5, 2.4, 0.1); D.rect(g, -0.6, 0.0, 0.5, 2.4, 0.1);     // chân sau
    D.rect(g, 0.6, 0.0, 0.5, 2.4, 0.1); D.rect(g, 1.5, 0.0, 0.5, 2.4, 0.1);                                 // chân trước
    g.fillStyle = ink(DARK); D.poly(g, [[-1.6, 0.0], [-1.1, 0.0], [-1.35, 0.35]]); D.poly(g, [[0.6, 0.0], [1.1, 0.0], [0.85, 0.35]]);   // móng
    g.fillStyle = ink(ICE); D.poly(g, [[-1.6, 2.1], [-0.9, 2.1], [-1.0, 1.3], [-1.9, 1.1]]);                  // vết chân băng
    g.fillStyle = ink(ICE_D); tube(g, [[-2.0, 3.0], [-2.9, 2.6], [-3.4, 1.7]], [0.22, 0.14, 0.04]);            // đuôi băng
    D.poly(g, [[-3.0, 2.3], [-3.7, 2.0], [-3.1, 1.9]]);                                                          // gai đuôi
    g.fillStyle = ink(ICE); D.ell(g, 0, 2.7, 2.25, 1.05);                                                       // thân
    g.fillStyle = ink(ICE_D); spike(g, -1.2, 3.5, -0.5, 3.7, -0.9, 4.5); spike(g, -0.3, 3.7, 0.4, 3.8, 0.0, 4.7); spike(g, 0.6, 3.7, 1.1, 3.9, 0.9, 4.8);   // gai lưng
    g.fillStyle = ink(CRACK, 'print'); D.poly(g, [[-0.8, 2.9], [-0.2, 2.3], [0.3, 2.9], [0.9, 2.3]]);
    crack(g, ink, [[-1.6, 1.8], [-1.0, 2.2], [-0.4, 1.7]], 0.03, CRACK);
    g.fillStyle = ink(ICE); tube(g, [[1.3, 3.1], [2.0, 4.1]], [0.48, 0.42]);                                    // cổ
    g.fillStyle = ink(ICE); D.ell(g, 2.4, 4.4, 0.72, 0.5);                                                      // đầu
    D.poly(g, [[2.9, 4.5], [3.7, 4.2], [3.2, 4.75]]);                                                            // mõm
    fangRow(g, ink, 2.85, 3.6, 4.3, 0.26, 3, TOOTH, -1);                                                         // nanh
    g.fillStyle = ink(ICE_D); spike(g, 2.1, 4.8, 2.6, 4.7, 2.4, 6.3); g.fillStyle = ink(DARK); spike(g, 2.3, 5.2, 2.55, 5.1, 2.42, 6.0);   // sừng băng nhọn
    g.fillStyle = ink(MANE); D.poly(g, [[2.0, 4.8], [1.0, 5.1], [1.5, 4.6], [1.0, 4.5], [1.9, 4.3]]);           // bờm
    g.fillStyle = ink(MANE); D.poly(g, [[1.2, 3.3], [0.1, 3.6], [0.9, 3.0], [-0.4, 3.1], [0.6, 2.7]]);
    brow(g, ink, 2.5, 4.98, 0.5, 1, DARK, 0.06);                                                                 // lông mày giận
    slitEye(g, ink, 2.5, 4.6, 0.15, 0.13, '#ff3a1a', 1, DARK);                                                  // mắt đỏ khe
    g.fillStyle = ink(ICE, 'print'); for (const [x, y, s] of [[-2.8, 0.7, 0.3], [3.0, 1.2, 0.26], [-1.9, 5.2, 0.22], [0.2, 5.7, 0.2]]) D.poly(g, [[x, y + s], [x + s * 0.7, y - s * 0.4], [x - s * 0.7, y - s * 0.4]]);
  }, 7.4, 6.4, 'ice unicorn', glowDots([[2.5, 4.6, 0.07]], '#ff6a4a'));
}

// ---- 9. sandscorpion: bọ cạp cát, đuôi cong cao có ngòi đỏ, càng kẹp to (nhìn nghiêng) ----------------------
function sandscorpion() {
  const SHELL = '#a85a24', SHELL_D = '#5a2e12', CLAW = '#c08a4a', STING = '#c8281e', GRAIN = '#f2d59a', TOOTH = '#fff4dc', DARK = '#1a0a06';
  return piece((g, ink) => {
    g.fillStyle = ink(SHELL_D); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tube(g, [[s * 0.5 + (i - 1.5) * 0.3, 1.3], [s * (0.9 + i * 0.3), 0.9], [s * (1.5 + i * 0.4), 0.06]], [0.1, 0.08, 0.04]);
    g.fillStyle = ink(SHELL); tube(g, [[-1.1, 1.4], [-2.0, 2.6], [-1.6, 4.3], [-0.5, 5.2]], [0.42, 0.34, 0.26, 0.14]);   // đuôi cong
    g.fillStyle = ink(SHELL_D); spike(g, -1.8, 3.0, -1.5, 3.1, -2.4, 3.4); spike(g, -1.5, 3.9, -1.2, 4.0, -2.0, 4.2); spike(g, -1.0, 4.7, -0.7, 4.8, -1.4, 5.0);   // gai đuôi
    g.fillStyle = ink(STING); spike(g, -0.9, 5.0, -0.05, 5.0, -0.4, 6.1);                                                                 // ngòi đỏ
    g.fillStyle = ink(SHELL); D.ell(g, -0.9, 1.4, 1.1, 0.9);                                                                              // bụng
    g.fillStyle = ink(SHELL_D); D.ell(g, 0.6, 1.5, 0.8, 0.7);                                                                             // ngực
    crack(g, ink, [[-0.4, 1.6], [0.2, 2.2], [-0.2, 2.8]], 0.03, DARK);
    g.fillStyle = ink(SHELL); D.ell(g, 1.6, 1.8, 0.62, 0.52);                                                                             // đầu
    g.fillStyle = ink(CLAW); tube(g, [[2.0, 2.0], [2.9, 2.7], [3.2, 2.25]], [0.14, 0.12, 0.1]);                                          // càng trước
    D.poly(g, [[3.0, 2.8], [3.7, 2.7], [3.2, 2.3]]); D.poly(g, [[3.0, 2.35], [3.6, 1.95], [3.1, 1.6], [3.1, 2.2]]);
    fangRow(g, ink, 3.05, 3.6, 2.72, 0.2, 3, TOOTH, -1);                                                                                  // răng kìm
    g.fillStyle = ink(CLAW); tube(g, [[1.6, 1.4], [2.5, 0.7], [2.8, 0.9]], [0.12, 0.1, 0.08]);                                           // càng sau
    D.poly(g, [[2.7, 0.9], [3.0, 0.5], [2.6, 0.7]]);
    brow(g, ink, 1.85, 2.5, 0.5, 1, DARK, 0.06); brow(g, ink, 1.35, 2.55, 0.5, -1, DARK, 0.06);                                         // lông mày giận
    slitEye(g, ink, 1.85, 2.1, 0.17, 0.15, '#ff3a1a', 1, DARK); slitEye(g, ink, 1.35, 2.15, 0.15, 0.14, '#ff3a1a', -1, DARK);            // hai mắt đỏ khe
    g.fillStyle = ink(GRAIN, 'print'); for (const [x, y] of [[-2.2, 0.5], [-0.4, 0.4], [1.0, 0.25], [-1.3, 3.2], [-0.8, 4.4], [2.4, 0.5]]) D.ell(g, x, y, 0.07, 0.07);
  }, 6.8, 5.8, 'sand scorpion', glowDots([[1.85, 2.1, 0.07], [1.35, 2.15, 0.07]], '#ff8a4a'));
}

// ---- 10. pianoplayer: đàn đứng tự gảy, phím đàn là hàm răng, hai bàn tay trắng đặt trên phím ----------------
function pianoplayer() {
  const LACQUER = '#1a0a0c', LACQUER_L = '#3a1418', KEY_W = '#f4ead2', KEY_B = '#140a06', BRASS = '#c8862a', CLAW = '#e8d8b8', NOTE = '#ffd27a', TOOTH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(BRASS); D.rect(g, -0.95, 0.0, 0.42, 0.9, 0.1); D.rect(g, 0.53, 0.0, 0.42, 0.9, 0.1);          // bàn đạp
    g.fillStyle = ink(LACQUER); D.poly(g, [[-2.1, 0.8], [2.1, 0.8], [2.2, 5.0], [1.6, 5.4], [-1.6, 5.4], [-2.2, 5.0]]);   // thân đàn
    g.fillStyle = ink(LACQUER_L); D.rect(g, -2.1, 5.1, 4.2, 0.35, 0.12);                                             // nắp
    g.fillStyle = ink('#8a1a14', 'print'); D.rect(g, -1.9, 4.2, 3.8, 0.12, 0.05);                                    // vạch đỏ
    g.fillStyle = ink(KEY_W); D.rect(g, -1.85, 1.95, 3.7, 0.7, 0.08);                                                // phím trắng
    g.fillStyle = ink(KEY_W, 'print'); for (let i = 0; i < 11; i++) D.rect(g, -1.85 + i * 0.34, 1.95, 0.02, 0.7);
    g.fillStyle = ink(KEY_B); for (let i = 0; i < 11; i++) { if (i % 7 === 2 || i % 7 === 6) continue; D.rect(g, -1.85 + i * 0.34 + 0.2, 2.2, 0.22, 0.45, 0.04); }
    fangRow(g, ink, -1.85, 1.85, 1.95, 0.32, 9, TOOTH, -1);                                                         // răng phím dưới
    g.fillStyle = ink(CLAW); spike(g, -1.5, 2.6, -1.25, 2.6, -1.6, 1.9); spike(g, -1.2, 2.6, -0.95, 2.6, -1.1, 1.85); spike(g, -0.9, 2.6, -0.7, 2.6, -0.75, 1.95);   // móng tay trái
    spike(g, 0.95, 2.6, 1.2, 2.6, 0.85, 1.95); spike(g, 1.25, 2.6, 1.5, 2.6, 1.4, 1.85); spike(g, 1.55, 2.6, 1.8, 2.6, 1.9, 1.95);   // móng tay phải
    g.fillStyle = ink(CLAW); tube(g, [[-1.2, 3.3], [-1.0, 2.8]], [0.22, 0.18]); tube(g, [[1.2, 3.3], [1.0, 2.8]], [0.22, 0.18]);
    g.fillStyle = ink('#fbf5e6'); D.rect(g, -1.2, 5.45, 2.4, 0.9, 0.08); D.ell(g, 0, 6.0, 1.3, 0.2);                 // giá nhạc
    g.fillStyle = ink('#2a1408', 'print'); D.rect(g, -0.9, 5.7, 1.8, 0.07); D.rect(g, -0.9, 5.9, 1.8, 0.07);
    brow(g, ink, -0.75, 4.98, 0.5, -1, '#0a0404', 0.06); brow(g, ink, 0.75, 4.98, 0.5, 1, '#0a0404', 0.06);             // lông mày giận
    slitEye(g, ink, -0.75, 4.6, 0.34, 0.3, '#ff3a1a', -1, '#0a0404'); slitEye(g, ink, 0.75, 4.6, 0.34, 0.3, '#ff3a1a', 1, '#0a0404');
    g.fillStyle = ink(NOTE, 'print'); D.ell(g, -1.75, 6.5, 0.12, 0.09, -0.4); D.rect(g, -1.64, 6.5, 0.04, 0.5);
    D.ell(g, 1.9, 6.7, 0.12, 0.09, -0.4); D.rect(g, 2.0, 6.7, 0.04, 0.5);
  }, 5.6, 7.1, 'self piano', glowDots([[-0.75, 4.6, 0.08], [0.75, 4.6, 0.08]], '#ff5a3a'));
}

// ---- 11. snowtri: người tuyết ba đầu, mỗi đầu một mũ và một chiếc khăn khác màu ---------------------------------
function snowtri() {
  const SNOW = '#e4eef8', SNOW_D = '#8fa8c4', CARROT = '#d8502a', SCARF = ['#8a1a14', '#2a4a2a', '#4a1a5a'], STICK = '#4a3424', HAT = '#14141e', TOOTH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(SNOW_D); D.rect(g, -1.4, 0.0, 0.42, 0.6, 0.12); D.rect(g, 1.0, 0.0, 0.42, 0.6, 0.12);
    g.fillStyle = ink(SNOW); D.ell(g, 0, 1.45, 2.1, 1.45);                                                           // quả tuyết dưới
    g.fillStyle = ink(SNOW); D.ell(g, 0, 3.6, 1.6, 1.25);                                                            // quả giữa
    g.fillStyle = ink(SNOW_D, 'print'); D.ell(g, 1.1, 1.0, 0.5, 0.35); D.ell(g, -0.9, 2.4, 0.3, 0.2);
    crack(g, ink, [[0.3, 1.0], [0.7, 1.6], [0.3, 2.1]], 0.03, SNOW_D);
    g.fillStyle = ink(STICK); spike(g, -1.2, 3.5, -1.0, 3.6, -3.1, 4.7); spike(g, 1.0, 3.5, 1.2, 3.6, 3.0, 4.4);   // cành gai
    g.fillStyle = ink(SNOW); D.ell(g, 0, 5.1, 0.95, 0.55);                                                           // cổ
    const heads = [[-1.5, 5.0, 0.8], [1.5, 5.0, 0.8], [0, 6.25, 0.92]];
    heads.forEach(([x, y, r], i) => {
      g.fillStyle = ink(SCARF[i]); D.rect(g, x - r * 0.9, y - r * 0.68, r * 1.8, 0.34, 0.12);                         // khăn
      g.fillStyle = ink(SNOW); D.ell(g, x, y, r, r * 0.92);
      g.fillStyle = ink(HAT); D.rect(g, x - r * 0.72, y + r * 0.56, r * 1.44, 0.28, 0.08); D.rect(g, x - r * 0.4, y + r * 0.8, r * 0.8, r * 0.48, 0.1);  // mũ
      brow(g, ink, x - r * 0.36, y + r * 0.42, r * 0.8, -1, HAT, 0.035); brow(g, ink, x + r * 0.36, y + r * 0.42, r * 0.8, 1, HAT, 0.035);   // lông mày giận
      slitEye(g, ink, x - r * 0.36, y + r * 0.12, r * 0.2, r * 0.18, '#ff3a1a', -1, HAT);
      slitEye(g, ink, x + r * 0.36, y + r * 0.12, r * 0.2, r * 0.18, '#ff3a1a', 1, HAT);
      g.fillStyle = ink(CARROT); D.poly(g, [[x - 0.05, y - 0.02], [x + 0.05, y - 0.02], [x + r * 0.75, y - r * 0.12]]);   // mũi cà rốt nhọn
      g.fillStyle = ink('#2a0a06', 'print'); D.rect(g, x - r * 0.5, y - r * 0.6, r, r * 0.16, 0.05);                      // miệng
      fangRow(g, ink, x - r * 0.45, x + r * 0.45, y - r * 0.45, r * 0.26, 5, TOOTH, -1);                                  // nanh băng
    });
    g.fillStyle = ink('#2a1408', 'print'); D.ell(g, 0, 3.7, 0.12, 0.12); D.ell(g, 0, 3.0, 0.12, 0.12); D.ell(g, 0, 2.3, 0.12, 0.12);  // cúc áo
  }, 6.4, 7.6, 'three-headed snow', glowDots([[-0.4, 6.0, 0.05]], '#ff8a6a'));
}

// ---- 12. seedgiant: hạt giống khổng lồ nứt ra, mầm xanh nhô lên, một con mắt nằm trong khe nứt ------------------
function seedgiant() {
  const SEED = '#4a2a14', SEED_D = '#24120a', INNER = '#e0301e', LEAF = '#2f5a24', LEAF_L = '#5a8a3a', ROOT = '#4a3020', TOOTH = '#e8d8b8';
  return piece((g, ink) => {
    g.fillStyle = ink(ROOT); tube(g, [[-0.9, 1.4], [-1.6, 0.7], [-1.8, 0.08]], [0.2, 0.14, 0.05]);
    tube(g, [[0.9, 1.4], [1.6, 0.7], [1.8, 0.08]], [0.2, 0.14, 0.05]); tube(g, [[0, 1.3], [0.1, 0.6], [0, 0.08]], [0.18, 0.12, 0.05]);
    g.fillStyle = ink(LEAF); D.ell(g, -0.9, 5.7, 0.9, 0.42, -0.5); D.ell(g, 1.0, 5.8, 0.8, 0.4, 0.35);
    g.fillStyle = ink(LEAF_L); D.ell(g, -0.5, 6.1, 0.36, 0.22, -0.3); D.ell(g, 0.5, 6.2, 0.3, 0.2, 0.2);
    g.fillStyle = ink(SEED); D.ell(g, 0, 3.2, 2.2, 2.5);                                                             // hạt
    g.fillStyle = ink(SEED_D); spike(g, -2.1, 3.0, -1.9, 3.5, -2.9, 3.4); spike(g, 2.1, 3.0, 1.9, 3.5, 2.9, 3.4);      // gai hai bên
    spike(g, -1.2, 5.4, -0.6, 5.5, -1.5, 6.1); spike(g, 1.0, 5.3, 1.6, 5.4, 1.6, 6.0); spike(g, -1.2, 1.4, -0.6, 1.5, -1.0, 0.7);
    g.fillStyle = ink(SEED_D, 'print'); for (const [a, b] of [[-1.7, 2.0], [1.6, 2.2], [-1.2, 4.2], [1.1, 4.4]]) D.ell(g, a, b, 0.3, 0.12, a > 0 ? 0.5 : -0.5);
    g.fillStyle = ink(INNER); D.poly(g, [[-0.9, 5.6], [-0.2, 4.6], [0.3, 5.3], [0.9, 4.5], [1.0, 5.6]]);             // khe nứt đỏ
    brow(g, ink, -0.55, 4.2, 0.7, -1, SEED_D, 0.07); brow(g, ink, 0.55, 4.2, 0.7, 1, SEED_D, 0.07);                   // lông mày giận
    slitEye(g, ink, 0, 3.4, 0.7, 0.6, '#ff3a1a', 0, SEED_D);                                                         // mắt trong khe
  }, 5.0, 6.8, 'giant seed', glowDots([[0.0, 3.4, 0.07]], '#ff6a4a'));
}

// ---- 13. coalsmith: thợ rèn than, tạp dề da, búa lớn, đe đặt bên, tia lửa bắn ra ----------------------------
function coalsmith() {
  const COAL = '#1a1a1e', COAL_L = '#3a3a44', GLOW = '#ff5a1a', APRON = '#4a2e1a', IRON = '#2a2e38', HAMMER = '#5a3a24', TOOTH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(COAL); D.rect(g, -0.95, 0.0, 0.5, 1.6, 0.12); D.rect(g, 0.35, 0.0, 0.5, 1.6, 0.12);          // chân
    g.fillStyle = ink(COAL); D.rect(g, -1.4, 1.5, 2.8, 2.6, 0.5);                                                    // thân than
    g.fillStyle = ink(APRON); D.rect(g, -0.85, 0.7, 1.7, 2.8, 0.1);                                                  // tạp dề
    g.fillStyle = ink(GLOW, 'print'); D.poly(g, [[-1.0, 3.5], [-0.5, 3.0], [-0.2, 3.6], [0.3, 2.9], [0.9, 3.7]]);    // vết nứt sáng
    g.fillStyle = ink(COAL); spike(g, -1.35, 3.9, -1.0, 4.0, -1.9, 4.6); spike(g, 1.0, 4.0, 1.35, 3.9, 1.9, 4.7);    // gai vai
    g.fillStyle = ink(COAL); tube(g, [[-1.1, 3.8], [-1.9, 2.8], [-2.1, 2.1]], [0.36, 0.3, 0.26]);                   // tay trái
    tube(g, [[1.1, 3.8], [1.9, 4.6], [2.3, 5.3]], [0.36, 0.3, 0.26]);                                                 // tay phải giơ búa
    g.fillStyle = ink(HAMMER); tube(g, [[2.3, 5.3], [2.9, 5.9]], [0.07, 0.06]);
    g.fillStyle = ink(IRON); D.rect(g, 2.4, 5.7, 0.9, 0.5, 0.08); spike(g, 2.6, 6.2, 3.0, 6.2, 2.8, 6.8);           // đầu búa có gai
    g.fillStyle = ink(COAL); D.ell(g, 0, 5.0, 1.0, 1.0);                                                             // đầu
    g.fillStyle = ink(COAL_L); D.ell(g, -0.3, 5.3, 0.4, 0.22);
    brow(g, ink, -0.38, 5.24, 0.5, -1, '#000000', 0.07); brow(g, ink, 0.38, 5.24, 0.5, 1, '#000000', 0.07);           // lông mày giận
    slitEye(g, ink, -0.36, 5.0, 0.2, 0.16, '#ff7a1a', -1, '#000000'); slitEye(g, ink, 0.36, 5.0, 0.2, 0.16, '#ff7a1a', 1, '#000000');
    g.fillStyle = ink('#000000', 'print'); D.poly(g, [[-0.5, 4.5], [0.5, 4.5], [0.3, 4.25], [-0.3, 4.25]]);            // miệng gầm
    fangRow(g, ink, -0.45, 0.45, 4.5, 0.22, 4, TOOTH, -1);                                                           // nanh
    g.fillStyle = ink(IRON); D.rect(g, 0.5, 0.4, 3.0, 0.4, 0.08); D.poly(g, [[1.4, 0.8], [3.3, 0.8], [3.0, 1.35], [1.9, 1.35]]);   // đe
    g.fillStyle = ink(GLOW, 'print'); for (const [x, y] of [[2.4, 1.6], [2.9, 1.9], [2.1, 2.1], [-2.6, 4.0], [-2.2, 4.6], [0.4, 6.2]]) D.ell(g, x, y, 0.07, 0.07);
  }, 8.6, 8.4, 'coal smith', glowDots([[-0.36, 5.0, 0.1], [0.36, 5.0, 0.1]], '#ff9a3a'));
}

// ---- 14. firejelly: sứa lửa, chuông nóng sáng, xúc tu là lưỡi lửa nhỏ đung đưa ----------------------------------
function firejelly() {
  const FIRE = '#e0401e', FIRE_L = '#ff9a3a', FIRE_D = '#7a1a0a', CORE = '#ffc85a', TEETH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(FIRE); tube(g, [[-1.2, 3.2], [-1.6, 2.2], [-1.0, 1.2], [-1.5, 0.12]], [0.14, 0.12, 0.1, 0.05]);
    tube(g, [[-0.4, 3.0], [-0.1, 2.0], [-0.6, 1.0], [-0.2, 0.12]], [0.14, 0.12, 0.1, 0.05]);
    tube(g, [[0.4, 3.0], [0.8, 2.0], [0.3, 1.0], [0.7, 0.12]], [0.14, 0.12, 0.1, 0.05]);
    tube(g, [[1.2, 3.2], [1.6, 2.2], [1.0, 1.2], [1.5, 0.12]], [0.14, 0.12, 0.1, 0.05]);
    g.fillStyle = ink(FIRE_L); D.poly(g, [[-0.7, 2.6], [-0.9, 1.5], [-0.6, 0.6], [-0.3, 1.4]]); D.poly(g, [[0.8, 2.6], [1.0, 1.5], [0.6, 0.6], [0.3, 1.4]]);
    g.fillStyle = ink(FIRE_D); D.ell(g, 0, 4.2, 2.0, 1.45);                                                           // chuông
    g.fillStyle = ink(FIRE); D.ell(g, 0, 4.3, 1.8, 1.3);
    fangRow(g, ink, -1.6, 1.6, 2.95, 0.32, 7, TEETH, -1);                                                              // răng mép chuông
    g.fillStyle = ink(FIRE_L); D.ell(g, 0, 4.6, 1.1, 0.8);
    g.fillStyle = ink(CORE); D.ell(g, 0, 4.4, 0.55, 0.45);
    slitEye(g, ink, 0, 4.35, 0.5, 0.42, '#c8281e', 0, '#5a0e04');                                                      // mắt lửa khe
    brow(g, ink, -0.6, 5.0, 0.7, -1, '#3a0a04', 0.07); brow(g, ink, 0.6, 5.0, 0.7, 1, '#3a0a04', 0.07);                 // lông mày giận
    g.fillStyle = ink(FIRE_D, 'print'); D.poly(g, [[-1.4, 4.1], [-1.0, 3.7], [-0.8, 4.2]]); D.poly(g, [[1.4, 4.1], [1.0, 3.7], [0.8, 4.2]]);
  }, 4.6, 5.6, 'fire jelly', glowDots([[0, 4.35, 0.12]], '#fff3b0'));
}

// ---- 15. embroidspider: nhện thêu trên khung tròn, chỉ thêu là chân, kim may là ăng-ten --------------------------
function embroidspider() {
  const FABRIC = '#d8c49a', HOOP = '#4a2a10', THREAD = ['#7a1a14', '#1f3550', '#c8862a', '#3f5a2a'], NEEDLE = '#aeb7c0', TOOTH = '#fff4dc';
  return piece((g, ink) => {
    const legs = [];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) legs.push([[s * 1.6, 3.1 + (i - 1) * 0.6], [s * (2.6 + i * 0.3), 3.9 - i * 0.5], [s * (3.3 + i * 0.1), 0.1 + i * 0.5]]);
    g.fillStyle = ink(THREAD[1]); for (const L of legs) tube(g, L, [0.17, 0.13, 0.08]);
    g.fillStyle = ink('#14141e'); for (const s of [-1, 1]) spike(g, s * 2.4, 3.9, s * 2.7, 3.5, s * 3.0, 4.5);     // gai khớp chân
    g.fillStyle = ink(FABRIC); D.ell(g, 0, 3.2, 1.95, 1.95);
    g.fillStyle = ink(HOOP); tube(g, ring(0, 3.2, 1.95), ring(0, 3.2, 1.95).map(() => 0.14));              // khung tròn (vẽ sau vải)
    g.fillStyle = ink(THREAD[0], 'print'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; D.ell(g, Math.cos(a) * 1.05, 3.2 + Math.sin(a) * 1.05, 0.28, 0.2); }
    g.fillStyle = ink(THREAD[2], 'print'); D.ell(g, 0, 3.2, 0.3, 0.3);
    g.fillStyle = ink(THREAD[3], 'print'); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; D.ell(g, Math.cos(a) * 0.62, 3.2 + Math.sin(a) * 0.62, 0.11, 0.09); }
    brow(g, ink, -0.55, 3.9, 0.55, -1, '#14141e', 0.07); brow(g, ink, 0.55, 3.9, 0.55, 1, '#14141e', 0.07);     // lông mày giận (chỉ đen)
    slitEye(g, ink, -0.55, 3.45, 0.24, 0.22, '#ff3a1a', -1, '#14141e'); slitEye(g, ink, 0.55, 3.45, 0.24, 0.22, '#ff3a1a', 1, '#14141e');
    g.fillStyle = ink('#2a0a06', 'print'); D.rect(g, -0.55, 2.55, 1.1, 0.16, 0.05);                              // miệng chỉ đen
    fangRow(g, ink, -0.5, 0.5, 2.72, 0.24, 4, TOOTH, -1);                                                         // nanh thêu
    g.fillStyle = ink(NEEDLE); D.rect(g, -0.04, 5.0, 0.08, 1.4, 0.03);                                             // kim
    g.fillStyle = ink(THREAD[0]); tube(g, [[0.04, 5.0], [0.6, 5.4], [0.9, 4.9]], [0.04, 0.03, 0.03]);              // chỉ đỏ
  }, 7.0, 6.6, 'embroidered spider', glowDots([[-0.55, 3.45, 0.06], [0.55, 3.45, 0.06]], '#ff6a4a'));
}

// ---- 16. whalecity: cá voi mang thành trên lưng, tháp và mái ngói đỏ, vòi nước phun (nhìn nghiêng) ----------------
function whalecity() {
  const BODY = '#2a4d66', BELLY = '#7fa8b8', FIN = '#14303f', ROOF = '#8a1a14', WALL = '#c8b080', WIN = '#0a0404', TOOTH = '#fff4dc', DARK = '#0a1a24';
  return piece((g, ink) => {
    g.fillStyle = ink(FIN); D.poly(g, [[-3.2, 2.7], [-4.4, 3.8], [-3.9, 2.4], [-4.5, 1.7], [-3.1, 2.2]]);            // đuôi
    g.fillStyle = ink(BODY); D.ell(g, 0, 2.7, 3.2, 1.3);                                                              // thân
    g.fillStyle = ink(BELLY); D.ell(g, 0.2, 2.0, 2.8, 0.7);                                                           // bụng
    g.fillStyle = ink(FIN); D.poly(g, [[-0.6, 3.7], [0.4, 4.4], [0.9, 3.8]]);                                         // vây lưng
    g.fillStyle = ink(FIN); spike(g, -1.9, 3.8, -1.4, 3.9, -1.7, 4.7); spike(g, 1.3, 3.7, 1.8, 3.8, 1.6, 4.6);       // gai lưng
    g.fillStyle = ink(WALL); D.rect(g, -1.5, 3.7, 0.6, 1.1, 0.04); D.rect(g, -0.5, 3.8, 0.7, 1.3, 0.04); D.rect(g, 0.5, 3.6, 0.6, 0.9, 0.04); D.rect(g, 1.3, 3.5, 0.5, 0.8, 0.04);
    g.fillStyle = ink(ROOF); D.poly(g, [[-1.65, 4.8], [-1.2, 5.5], [-0.75, 4.8]]); D.poly(g, [[-0.6, 5.1], [-0.1, 5.9], [0.4, 5.1]]); D.poly(g, [[0.45, 4.5], [0.8, 5.1], [1.1, 4.5]]); D.poly(g, [[1.25, 4.3], [1.55, 4.8], [1.8, 4.3]]);
    g.fillStyle = ink(WIN, 'print'); D.rect(g, -1.35, 4.1, 0.2, 0.25); D.rect(g, -0.35, 4.3, 0.2, 0.25); D.rect(g, 0.7, 4.0, 0.18, 0.22);
    crack(g, ink, [[-2.4, 2.3], [-1.9, 2.8], [-2.2, 3.2]], 0.03, DARK);
    g.fillStyle = ink(DARK, 'print'); D.rect(g, 1.5, 2.1, 1.6, 0.15, 0.05);                                            // khe miệng
    fangRow(g, ink, 1.6, 3.0, 2.2, 0.3, 5, TOOTH, -1);                                                                // răng cá
    brow(g, ink, 2.8, 3.5, 0.6, 1, DARK, 0.1);                                                                        // lông mày giận
    slitEye(g, ink, 2.8, 3.0, 0.3, 0.27, '#ff3a1a', 1, DARK);                                                         // mắt đỏ khe
    g.fillStyle = ink('#cfeef5', 'print'); D.poly(g, [[-0.4, 4.6], [-0.1, 6.0], [0.2, 6.1], [0.0, 4.6]]);              // vòi nước
  }, 9.2, 6.4, 'whale city', glowDots([[2.8, 3.0, 0.07]], '#ff6a4a'));
}

// ---- 17. kitedragon: diều rồng giấy, thân hình thoi, đuôi tua và nơ, dây giữ dưới đất ---------------------------
function kitedragon() {
  const RED = '#b82a20', RED_D = '#4a0e0a', GOLD = '#f0b020', BOW = '#e8a02a', CORD = '#2a1a0a', TAIL = ['#1f5a6a', '#b89020', '#8a1a14'], TOOTH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(CORD); tube(g, [[0, 2.4], [0.5, 0.9], [0.2, 0.08]], [0.04, 0.03, 0.02]);                      // dây
    g.fillStyle = ink(TAIL[0]); tube(g, [[0, 2.4], [-0.7, 1.1], [0.3, 0.45], [-0.5, 0.12]], [0.13, 0.11, 0.1, 0.05]);  // tua đuôi
    g.fillStyle = ink(TAIL[1]); tube(g, [[0.2, 2.4], [0.9, 1.2], [0.1, 0.7], [0.9, 0.12]], [0.13, 0.11, 0.1, 0.05]);
    g.fillStyle = ink(TAIL[2]); tube(g, [[-0.2, 2.4], [-1.1, 1.4], [-0.5, 0.9], [-1.4, 0.12]], [0.12, 0.1, 0.09, 0.05]);
    g.fillStyle = ink(BOW); for (const [x, y] of [[-0.3, 1.2], [0.5, 0.9], [-0.9, 0.4]]) { D.poly(g, [[x, y], [x - 0.36, y + 0.22], [x - 0.36, y - 0.22]]); D.poly(g, [[x, y], [x + 0.36, y + 0.22], [x + 0.36, y - 0.22]]); }
    g.fillStyle = ink(RED); D.poly(g, [[0, 6.5], [2.0, 4.2], [0, 1.9], [-2.0, 4.2]]);                                    // thân hình thoi
    g.fillStyle = ink(RED_D, 'print'); D.poly(g, [[0, 6.5], [0.9, 4.2], [0, 1.9]]);
    g.fillStyle = ink(GOLD); spike(g, -0.45, 6.1, -0.1, 6.1, -0.9, 7.0); spike(g, 0.1, 6.1, 0.45, 6.1, 0.9, 7.0);       // hai sừng vàng
    D.poly(g, [[-2.0, 4.2], [-2.4, 3.6], [-1.9, 3.5]]); D.poly(g, [[2.0, 4.2], [2.4, 3.6], [1.9, 3.5]]);
    g.fillStyle = ink(RED_D); D.poly(g, [[-1.5, 4.5], [-3.2, 3.4], [-1.3, 3.5]]); D.poly(g, [[1.5, 4.5], [3.2, 3.4], [1.3, 3.5]]);   // cánh
    crack(g, ink, [[1.1, 5.6], [1.5, 5.0], [1.2, 4.6]], 0.03, RED_D);
    brow(g, ink, -0.6, 4.95, 0.8, -1, '#1a0404', 0.09); brow(g, ink, 0.6, 4.95, 0.8, 1, '#1a0404', 0.09);            // lông mày giận
    slitEye(g, ink, -0.6, 4.4, 0.42, 0.4, '#ffd23a', -1, '#1a0404'); slitEye(g, ink, 0.6, 4.4, 0.42, 0.4, '#ffd23a', 1, '#1a0404');
    g.fillStyle = ink('#1a0404', 'print'); D.poly(g, [[-0.9, 3.2], [0.9, 3.2], [0.4, 2.8], [-0.4, 2.8]]);          // há miệng
    fangRow(g, ink, -0.8, 0.8, 3.2, 0.38, 4, TOOTH, -1);                                                              // nanh trên
    fangRow(g, ink, -0.5, 0.5, 2.8, 0.3, 3, TOOTH, 1);                                                                // nanh dưới
  }, 6.6, 6.7, 'kite dragon', glowDots([[-0.6, 4.4, 0.1], [0.6, 4.4, 0.1]], '#ffb020'));
}

// ---- 18. teapotbeast: ấm trà giận, vòi là cái lưỡi, quai là cánh tay, hơi nước bốc từ nắp ----------------------
function teapotbeast() {
  const JADE = '#1f5a44', JADE_L = '#3f8a6a', GOLD = '#d9a53a', STEAM = '#b8b4a8', MOUTH = '#0a0404', TONGUE = '#c8281e', TOOTH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(JADE_L); D.rect(g, -0.9, 0.0, 0.5, 1.3, 0.1); D.rect(g, 0.4, 0.0, 0.5, 1.3, 0.1);            // chân
    g.fillStyle = ink(JADE); tube(g, [[-1.8, 3.0], [-2.6, 3.4], [-3.2, 4.4]], [0.5, 0.36, 0.2]);                    // vòi
    g.fillStyle = ink(TONGUE); D.ell(g, -3.2, 4.45, 0.22, 0.14);
    g.fillStyle = ink(JADE); tube(g, [[1.4, 3.3], [2.9, 3.4], [2.5, 1.6], [1.4, 1.6]], [0.28, 0.26, 0.22, 0.2]);      // quai
    g.fillStyle = ink(JADE); D.ell(g, 0, 2.8, 2.0, 1.7);                                                              // thân ấm
    g.fillStyle = ink(GOLD, 'print'); for (let i = 0; i < 5; i++) { const a = Math.PI * 0.2 + i * Math.PI * 0.15; D.ell(g, Math.cos(a) * 1.45, 2.8 + Math.sin(a) * 1.2, 0.09, 0.09); }
    g.fillStyle = ink(JADE_L); D.ell(g, 0, 4.6, 1.0, 0.36);                                                            // nắp
    g.fillStyle = ink(JADE_L); spike(g, -0.75, 4.8, -0.4, 4.9, -0.95, 5.6); spike(g, 0.4, 4.9, 0.75, 4.8, 0.95, 5.6);   // sừng nắp
    g.fillStyle = ink(GOLD); D.ell(g, 0, 5.0, 0.26, 0.24);                                                             // núm nắp
    g.fillStyle = ink(STEAM, 'print'); D.ell(g, -0.4, 5.6, 0.22, 0.3); D.ell(g, 0.3, 6.0, 0.26, 0.32); D.ell(g, -0.1, 6.5, 0.18, 0.24);
    brow(g, ink, -0.55, 3.72, 0.7, -1, MOUTH, 0.08); brow(g, ink, 0.45, 3.72, 0.7, 1, MOUTH, 0.08);                   // lông mày giận
    slitEye(g, ink, -0.55, 3.2, 0.34, 0.32, '#ff3a1a', -1, MOUTH); slitEye(g, ink, 0.45, 3.2, 0.34, 0.32, '#ff3a1a', 1, MOUTH);
    g.fillStyle = ink(MOUTH); D.poly(g, [[-0.9, 2.3], [0.1, 1.95], [0.9, 2.3], [0.5, 2.1], [-0.2, 2.1]]);            // miệng
    fangRow(g, ink, -0.85, 0.85, 2.32, 0.34, 5, TOOTH, -1);                                                           // răng trên
    crack(g, ink, [[1.2, 2.6], [1.6, 2.0], [1.3, 1.6]], 0.03, MOUTH);
  }, 7.4, 6.6, 'angry teapot', glowDots([[-0.55, 3.2, 0.06], [0.45, 3.2, 0.06]], '#ff6a3a'));
}

// ---- 19. scissorbird: kéo làm chân, hai lưỡi mở chữ V, hai cán là hai tai, mắt trên khớp ------------------------
function scissorbird() {
  const STEEL = '#c8d1db', STEEL_D = '#5a6670', HANDLE = '#8a1a14', HANDLE_D = '#3a0a06', PIN = '#c8862a', EYE = '#fbf5e6', TOOTH = '#fff4dc';
  return piece((g, ink) => {
    g.fillStyle = ink(STEEL); D.poly(g, [[-0.25, 3.25], [0.25, 3.25], [1.6, 0.25], [1.25, 0.05], [-0.1, 2.9]]);       // lưỡi phải
    D.poly(g, [[0.25, 3.25], [-0.25, 3.25], [-1.6, 0.25], [-1.25, 0.05], [0.1, 2.9]]);                              // lưỡi trái
    g.fillStyle = ink(STEEL_D, 'print'); D.poly(g, [[0.1, 2.9], [1.25, 0.05], [1.45, 0.2]]);
    g.fillStyle = ink(HANDLE); D.ell(g, -1.25, 5.35, 0.85, 0.9); D.ell(g, 1.25, 5.35, 0.85, 0.9);                    // cán
    g.fillStyle = ink(HANDLE); spike(g, -1.6, 6.0, -0.9, 6.1, -1.3, 6.9); spike(g, 0.9, 6.1, 1.6, 6.0, 1.3, 6.9);     // sừng cán
    g.fillStyle = ink(EYE); D.ell(g, -1.25, 5.35, 0.42, 0.44); D.ell(g, 1.25, 5.35, 0.42, 0.44);
    g.fillStyle = ink(HANDLE_D, 'print'); D.ell(g, -1.25, 5.35, 0.2, 0.22); D.ell(g, 1.25, 5.35, 0.2, 0.22);
    g.fillStyle = ink(PIN); D.ell(g, 0, 3.25, 0.36, 0.36);                                                             // đinh tán
    g.fillStyle = ink(HANDLE); D.ell(g, 0, 3.9, 1.1, 1.0);                                                             // thân
    brow(g, ink, -0.42, 4.5, 0.6, -1, HANDLE_D, 0.07); brow(g, ink, 0.42, 4.5, 0.6, 1, HANDLE_D, 0.07);                 // lông mày giận
    slitEye(g, ink, -0.42, 4.1, 0.27, 0.27, '#ff3a1a', -1, HANDLE_D); slitEye(g, ink, 0.42, 4.1, 0.27, 0.27, '#ff3a1a', 1, HANDLE_D);
    g.fillStyle = ink(PIN); D.poly(g, [[-0.22, 3.6], [0.22, 3.6], [0.0, 3.2]]);                                        // mỏ
    g.fillStyle = ink(HANDLE_D, 'print'); D.poly(g, [[-0.5, 2.9], [0.5, 2.9], [0.2, 2.7], [-0.2, 2.7]]);
    fangRow(g, ink, -0.45, 0.45, 2.9, 0.22, 4, TOOTH, -1);                                                              // răng kéo
  }, 5.2, 6.4, 'scissor bird', glowDots([[-0.42, 4.1, 0.05], [0.42, 4.1, 0.05]], '#ff8a4a'));
}

// ---- 20. hourglassbeast: đồng hồ cát có chân, cát chảy thành dòng nhỏ qua cổ, mặt trên bầu thuỷ tinh ------------
function hourglassbeast() {
  const WOOD = '#4a2a14', GLASS = '#c8dcde', GLASS_D = '#7aa0a8', SAND = '#c8862a', SAND_D = '#8a4a14', TOOTH = '#fff4dc', MOUTH = '#2a0c08';
  return piece((g, ink) => {
    g.fillStyle = ink(WOOD); D.rect(g, -1.5, 5.9, 3.0, 0.3, 0.12); D.rect(g, -1.5, 0.6, 3.0, 0.3, 0.12);              // mặt bích trên/dưới
    spike(g, -1.2, 6.2, -0.7, 6.2, -1.0, 6.9); spike(g, 0.7, 6.2, 1.2, 6.2, 1.0, 6.9);                               // gai đỉnh
    g.fillStyle = ink(WOOD); D.rect(g, -1.0, 0.0, 0.4, 0.7, 0.1); D.rect(g, 0.6, 0.0, 0.4, 0.7, 0.1);                // chân
    spike(g, -1.0, 0.12, -0.6, 0.12, -1.25, 0.0); spike(g, 0.6, 0.12, 1.0, 0.12, 1.25, 0.0);                          // móng
    g.fillStyle = ink(GLASS); D.poly(g, [[-1.4, 5.9], [1.4, 5.9], [0.25, 3.45], [-0.25, 3.45]]);                       // bầu trên
    D.poly(g, [[-0.25, 3.5], [0.25, 3.5], [0.25, 2.8], [-0.25, 2.8]]);                                                 // cổ
    D.poly(g, [[-0.25, 2.85], [0.25, 2.85], [1.4, 0.9], [-1.4, 0.9]]);                                                 // bầu dưới
    g.fillStyle = ink(GLASS_D, 'print'); D.poly(g, [[-1.2, 5.75], [1.2, 5.75], [0.3, 3.7], [-0.3, 3.7]]);
    crack(g, ink, [[0.8, 5.2], [1.1, 4.6], [0.9, 4.0]], 0.03, '#5a3a1a');
    g.fillStyle = ink(SAND); D.poly(g, [[-1.2, 5.75], [1.2, 5.75], [0.7, 4.9], [-0.7, 4.9]]);                         // cát trên
    g.fillStyle = ink(SAND_D); D.poly(g, [[-0.9, 1.1], [0.9, 1.1], [0.9, 1.6], [-0.9, 1.6]]);                         // cát dưới
    g.fillStyle = ink(SAND); D.ell(g, 0, 1.5, 1.2, 0.5);
    g.fillStyle = ink(SAND, 'print'); tube(g, [[0, 3.3], [0, 2.9]], [0.05, 0.05]);
    brow(g, ink, -0.45, 2.6, 0.5, -1, MOUTH, 0.06); brow(g, ink, 0.45, 2.6, 0.5, 1, MOUTH, 0.06);                     // lông mày giận
    slitEye(g, ink, -0.45, 2.1, 0.22, 0.24, '#ff3a1a', -1, MOUTH); slitEye(g, ink, 0.45, 2.1, 0.22, 0.24, '#ff3a1a', 1, MOUTH);
    g.fillStyle = ink(MOUTH); D.poly(g, [[-0.5, 1.75], [0.5, 1.75], [0.25, 1.52], [-0.25, 1.52]]);
    fangRow(g, ink, -0.45, 0.45, 1.75, 0.2, 4, TOOTH, -1);                                                              // nanh trên
    fangRow(g, ink, -0.35, 0.35, 1.52, 0.16, 3, TOOTH, 1);                                                              // nanh dưới
  }, 3.8, 6.4, 'hourglass beast', glowDots([[-0.45, 2.1, 0.05], [0.45, 2.1, 0.05]], '#ff8a4a'));
}

// ---- 21. lampeel: lươn đèn nhô khỏi cát, đèn lồng gắn trên cần đầu, răng nhọn lộ ra (nhìn nghiêng) ----------------
function lampeel() {
  const SKIN = '#1f4a42', SKIN_L = '#3f7a6a', FIN = '#0f2a24', LIGHT = '#ffb040', TEETH = '#fff4dc', DARK = '#0a0404';
  return piece((g, ink) => {
    g.fillStyle = ink(FIN); D.ell(g, 0.3, 0.45, 1.3, 0.35);                                                           // gốc chìm cát
    g.fillStyle = ink(SKIN); tube(g, [[0.0, 0.5], [1.5, 1.2], [-0.2, 2.4], [1.4, 3.6], [0.1, 4.8]], [0.46, 0.4, 0.36, 0.32, 0.24]);
    tube(g, [[0.0, 0.8], [1.2, 1.4], [-0.3, 2.4], [1.1, 3.6], [0.0, 4.8]], [0.06, 0.06, 0.05, 0.05, 0.04]);
    g.fillStyle = ink(FIN); spike(g, -0.55, 2.3, -0.3, 2.7, -1.1, 2.6); spike(g, 1.25, 3.3, 1.6, 3.8, 2.0, 3.7);      // gai sống lưng
    g.fillStyle = ink(SKIN_L, 'print'); D.ell(g, 0.8, 1.4, 0.18, 0.1); D.ell(g, 0.2, 2.5, 0.14, 0.09); D.ell(g, 1.1, 3.6, 0.14, 0.09);
    g.fillStyle = ink(SKIN); D.ell(g, 0.2, 5.2, 0.62, 0.42);                                                          // đầu
    D.poly(g, [[0.7, 5.25], [1.3, 5.1], [0.7, 4.95]]);                                                               // mõm
    brow(g, ink, 0.0, 5.62, 0.45, -1, DARK, 0.06); brow(g, ink, 0.42, 5.62, 0.45, 1, DARK, 0.06);                    // lông mày giận
    slitEye(g, ink, 0.0, 5.35, 0.14, 0.13, '#ff3a1a', -1, DARK); slitEye(g, ink, 0.42, 5.35, 0.14, 0.13, '#ff3a1a', 1, DARK);
    fangRow(g, ink, 0.55, 1.15, 5.0, 0.26, 4, TEETH, -1);                                                             // nanh trên
    fangRow(g, ink, 0.5, 1.2, 4.88, 0.2, 4, TEETH, 1);                                                                // nanh dưới
    g.fillStyle = ink(FIN); tube(g, [[0.2, 5.5], [-0.2, 6.0], [-0.4, 6.5]], [0.08, 0.06, 0.05]);                     // cần đèn
    g.fillStyle = ink(LIGHT); D.ell(g, -0.45, 6.75, 0.36, 0.42);                                                      // đèn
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
