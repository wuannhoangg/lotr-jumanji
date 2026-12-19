// 12 quái giấy (bản 8). Dựng bằng papercraft như src/pieces.js: mỗi quái là [outline, paint] cho world.cross,
// buildMonster bọc thành hinge giống World._creature (h.group, h.set(0..1, delay), h.reset).
// Hình vẽ theo hệ tọa độ hình: đáy ở y = 0, tâm x = 0, đơn vị ~ ô bàn cờ / 3.4. Mặt quái nhìn về +z (camera).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { hinge } from 'papercraft/lib/paperkit-3d.js';
import { brow, slitEye, fang, fangRow, spike, crack, scorch } from './faces.js';

const D = P2.draw2;
const RES = 40;

function piece(draw, w, h, name, extra) {
  const [pts, paint] = P2.drawnPiece(draw, { w, h, res: RES, name });
  return [pts, extra ? (P) => { paint(P); extra(P); } : paint];
}

// một đoạn ống (cổ rắn, chân nhện, cành cây): các hình tròn dọc polyline, tô một lần (một lớp giấy)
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

// mắt cầu: lòng trắng giấy, mống và đồng tử in phẳng, một điểm sáng
function eyeball(g, ink, x, y, r, iris = '#2a1a10') {
  g.fillStyle = ink('#fbf5e6'); D.ell(g, x, y, r, r * 1.05);
  g.fillStyle = ink(iris, 'print'); D.ell(g, x + r * 0.12, y, r * 0.5, r * 0.55);
  g.fillStyle = ink('#ffffff', 'print'); D.ell(g, x + r * 0.32, y + r * 0.3, r * 0.16, r * 0.16);
}

// ---- 1. yeti: người tuyết lông trắng, móng dài, răng nanh ---------------------------------------------------
function yeti() {
  const FUR = '#dfe9f2', SHADE = '#9fb4c8', DEEP = '#5f7a92', ICE = '#ff3a1a', INK = '#0b1620', TOOTH = '#fff4dc', CLAW = '#eef4f8';
  return piece((g, ink) => {
    g.fillStyle = ink(SHADE);
    D.rect(g, -1.2, 0, 0.82, 1.75, 0.35); D.rect(g, 0.38, 0, 0.82, 1.75, 0.35);           // chân
    D.poly(g, [[-1.3, 3.3], [-2.0, 2.5], [-2.45, 1.0], [-2.05, 0.5], [-1.5, 1.0], [-1.25, 2.2]]);  // tay trái
    D.poly(g, [[1.3, 3.3], [2.0, 2.5], [2.45, 1.0], [2.05, 0.5], [1.5, 1.0], [1.25, 2.2]]);        // tay phải
    g.fillStyle = ink(CLAW); spike(g, -2.0, 0.75, -2.3, 0.6, -2.45, 0.1);   // móng trái
    spike(g, 2.0, 0.75, 2.3, 0.6, 2.45, 0.1);                                  // móng phải
    g.fillStyle = ink(DEEP); D.ell(g, -2.2, 0.62, 0.3, 0.22); D.ell(g, 2.2, 0.62, 0.3, 0.22);    // nắm tay
    g.fillStyle = ink(FUR); D.ell(g, 0, 2.75, 1.6, 1.4);                                          // thân
    g.fillStyle = ink(SHADE); D.ell(g, 0, 2.05, 1.1, 0.55);                                       // bụng bóng
    crack(g, ink, [[-0.9, 3.4], [-0.5, 3.0], [-0.8, 2.6]], 0.03, DEEP);                            // vết cào
    g.fillStyle = ink(FUR); D.ell(g, 0, 4.4, 0.95, 0.9);                                          // đầu
    g.fillStyle = ink(FUR); spike(g, -0.95, 4.8, -0.6, 4.9, -0.8, 5.9); spike(g, -0.25, 5.0, 0.2, 5.1, -0.02, 6.0); spike(g, 0.45, 4.9, 0.85, 4.9, 0.8, 5.8);   // lông gai đầu
    g.fillStyle = ink(SHADE); D.ell(g, 0, 4.05, 0.62, 0.5);                                       // mặt
    brow(g, ink, -0.34, 4.72, 0.5, -1, INK, 0.07); brow(g, ink, 0.34, 4.72, 0.5, 1, INK, 0.07);   // lông mày giận
    slitEye(g, ink, -0.33, 4.5, 0.18, 0.15, ICE, -1, INK); slitEye(g, ink, 0.33, 4.5, 0.18, 0.15, ICE, 1, INK);
    g.fillStyle = ink('#5a1d28', 'print'); D.poly(g, [[-0.5, 4.0], [0.5, 4.0], [0.36, 3.78], [-0.36, 3.78]]);   // miệng há
    fangRow(g, ink, -0.44, 0.44, 4.0, 0.3, 4, TOOTH, -1);                          // nanh trên
    fangRow(g, ink, -0.36, 0.36, 3.78, 0.24, 3, TOOTH, 1);                         // nanh dưới
  }, 5.0, 5.8, 'yeti', (P) => P.glow((g) => {
    g.fillStyle = ICE; for (const x of [-0.33, 0.33]) { g.beginPath(); g.ellipse(x, 4.5, 0.1, 0.07, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 2. skeleton: bộ xương cầm kiếm gỉ, hốc mắt phát lục -------------------------------------------------------
function skeleton() {
  const BONE = '#e6dcc4', BONE_SH = '#a8997a', DARK = '#140e0a', STEEL = '#9aa3b0', RUST = '#7a4a2a', FIRE = '#ff3a1a';
  return piece((g, ink) => {
    g.fillStyle = ink(BONE_SH);
    D.rect(g, -0.62, 0, 0.3, 2.1, 0.12); D.rect(g, 0.32, 0, 0.3, 2.1, 0.12);             // chân
    g.fillStyle = ink(BONE); D.ell(g, -0.47, 0.12, 0.26, 0.14); D.ell(g, 0.47, 0.12, 0.26, 0.14);
    g.fillStyle = ink(BONE_SH); D.rect(g, -0.72, 1.95, 1.44, 0.55, 0.2);                   // xương chậu
    g.fillStyle = ink(BONE_SH); D.rect(g, -1.22, 2.45, 0.24, 1.9, 0.12); D.ell(g, -1.1, 2.35, 0.2, 0.2);   // tay trái
    spike(g, -1.3, 2.6, -1.15, 2.7, -1.5, 3.2); spike(g, -1.3, 3.4, -1.15, 3.5, -1.5, 3.9);   // gai khuỷu tay
    g.fillStyle = ink(BONE); for (const y of [2.6, 3.05, 3.5, 3.95]) D.rect(g, -0.8, y, 1.6, 0.26, 0.12);  // sườn
    g.fillStyle = ink(BONE_SH); D.rect(g, -0.06, 2.4, 0.12, 2.2);                           // cột sống
    g.fillStyle = ink(BONE); D.rect(g, -0.85, 4.3, 1.7, 0.18, 0.09);                        // xương đòn
    D.ell(g, -0.85, 4.4, 0.3, 0.26); D.ell(g, 0.85, 4.4, 0.3, 0.26);
    g.fillStyle = ink(BONE_SH); D.rect(g, 1.0, 2.5, 0.24, 1.8, 0.12); D.ell(g, 1.12, 2.4, 0.2, 0.2);     // tay phải cầm kiếm
    g.fillStyle = ink('#4a3420'); D.rect(g, 0.8, 2.55, 0.7, 0.13, 0.05);                    // chuôi kiếm
    g.fillStyle = ink(STEEL); D.poly(g, [[1.0, 2.6], [1.26, 2.6], [1.3, 4.9], [1.14, 5.7], [1.03, 4.9]]);
    g.fillStyle = ink(RUST, 'print'); D.ell(g, 1.12, 3.6, 0.05, 0.05); D.ell(g, 1.2, 4.3, 0.04, 0.04); crack(g, ink, [[1.08, 4.0], [1.18, 4.5]], 0.02, RUST);
    g.fillStyle = ink(BONE); D.ell(g, 0, 5.25, 0.82, 0.8);                                  // sọ
    spike(g, -0.55, 5.8, -0.25, 5.8, -0.5, 6.6); spike(g, 0.25, 5.8, 0.55, 5.8, 0.5, 6.6);  // sừng xương
    g.fillStyle = ink(BONE); D.rect(g, -0.5, 4.25, 1.0, 0.5, 0.2);                          // hàm
    fangRow(g, ink, -0.44, 0.44, 4.25, 0.3, 5, '#fff4dc', -1);                              // răng
    g.fillStyle = ink(DARK); D.ell(g, -0.32, 5.25, 0.25, 0.28); D.ell(g, 0.32, 5.25, 0.25, 0.28);   // hốc mắt
    g.fillStyle = ink(FIRE, 'print'); D.poly(g, [[-0.42, 5.3], [-0.2, 5.36], [-0.2, 5.22]]); D.poly(g, [[0.42, 5.3], [0.2, 5.36], [0.2, 5.22]]);   // mắt đỏ khe
    brow(g, ink, -0.34, 5.66, 0.45, -1, DARK, 0.05); brow(g, ink, 0.34, 5.66, 0.45, 1, DARK, 0.05);   // lông mày giận
    g.fillStyle = ink(DARK, 'print'); D.poly(g, [[-0.08, 4.85], [0.08, 4.85], [0, 4.68]]);            // mũi
  }, 3.6, 6.3, 'skeleton', (P) => P.glow((g) => {
    g.fillStyle = FIRE;
    for (const x of [-0.32, 0.32]) { g.beginPath(); g.ellipse(x, 5.27, 0.14, 0.06, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 3. mudgolem: người đất sét khối, mắt cam, vết nứt phát sáng ------------------------------------------------
function mudgolem() {
  const CLAY = '#6a4a30', LIGHT = '#8a6440', DEEP = '#3e2a18', LAVA = '#ff7a1a', INK = '#1a0c04';
  return piece((g, ink) => {
    g.fillStyle = ink(DEEP); D.rect(g, -1.45, 0, 1.2, 1.7, 0.3); D.rect(g, 0.25, 0, 1.2, 1.7, 0.3);   // chân
    g.fillStyle = ink(CLAY); D.rect(g, -1.6, 1.2, 3.2, 2.5, 0.6);                                       // thân
    g.fillStyle = ink(DEEP); D.rect(g, -2.45, 1.2, 0.95, 2.8, 0.4); D.rect(g, 1.5, 1.2, 0.95, 2.8, 0.4); // tay
    g.fillStyle = ink(DEEP); D.ell(g, -1.95, 0.9, 0.7, 0.6); D.ell(g, 1.95, 0.9, 0.7, 0.6);            // nắm đấm
    g.fillStyle = ink(DEEP); spike(g, -2.6, 1.1, -2.4, 1.0, -2.9, 0.6); spike(g, 2.6, 1.1, 2.4, 1.0, 2.9, 0.6);   // đá nhọn nắm tay
    g.fillStyle = ink(CLAY); D.rect(g, -1.1, 3.55, 2.2, 1.9, 0.5);                                      // đầu khối
    spike(g, -0.9, 5.4, -0.4, 5.4, -0.7, 6.2); spike(g, 0.4, 5.4, 0.9, 5.4, 0.7, 6.1);                 // đá gai trên đầu
    g.fillStyle = ink(LIGHT); D.ell(g, -1.5, 2.45, 0.7, 0.6); D.ell(g, 1.5, 2.45, 0.7, 0.6);           // cục vai
    spike(g, -2.0, 3.0, -1.4, 3.2, -2.4, 3.7); spike(g, 1.4, 3.2, 2.0, 3.0, 2.4, 3.7);                 // gai vai
    g.fillStyle = ink(LIGHT); D.ell(g, -0.9, 3.5, 0.5, 0.42); D.ell(g, 0.9, 3.45, 0.5, 0.42); D.ell(g, -0.45, 5.35, 0.5, 0.36); D.ell(g, 0.55, 5.3, 0.45, 0.32);
    crack(g, ink, [[-1.2, 2.2], [-0.8, 1.8], [-1.1, 1.4]], 0.035, INK); crack(g, ink, [[1.0, 2.8], [1.3, 2.4]], 0.03, INK);   // nứt đất
    brow(g, ink, -0.5, 4.9, 0.6, -1, INK, 0.07); brow(g, ink, 0.5, 4.9, 0.6, 1, INK, 0.07);             // lông mày giận
    g.fillStyle = ink(DEEP); D.rect(g, -0.75, 4.2, 0.55, 0.42, 0.12); D.rect(g, 0.2, 4.2, 0.55, 0.42, 0.12);   // hốc mắt
    g.fillStyle = ink(LAVA, 'print'); D.poly(g, [[-0.7, 4.5], [-0.26, 4.4], [-0.26, 4.34], [-0.7, 4.38]]); D.poly(g, [[0.26, 4.5], [0.7, 4.4], [0.7, 4.34], [0.26, 4.38]]);   // mắt lửa khe
    g.fillStyle = ink('#2a1a0c', 'print'); D.rect(g, -0.5, 3.8, 1.0, 0.12, 0.05);                       // miệng
    fangRow(g, ink, -0.45, 0.45, 3.8, 0.26, 4, '#e0c890', -1);                                          // răng đất
    g.fillStyle = ink(DEEP, 'print');
    D.poly(g, [[-0.12, 2.9], [0.12, 2.45], [-0.05, 2.1], [0.15, 1.7], [0.02, 1.55], [-0.1, 1.75], [-0.27, 2.2], [-0.02, 2.55]]);
  }, 5.8, 6.0, 'mudgolem', (P) => P.glow((g) => {
    g.fillStyle = LAVA;
    g.beginPath(); g.moveTo(-0.7, 4.5); g.lineTo(-0.26, 4.4); g.lineTo(-0.26, 4.34); g.lineTo(-0.7, 4.38); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0.26, 4.5); g.lineTo(0.7, 4.4); g.lineTo(0.7, 4.34); g.lineTo(0.26, 4.38); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-0.1, 2.85); g.lineTo(0.08, 2.42); g.lineTo(-0.03, 2.12); g.lineTo(0.1, 1.72); g.lineTo(0.02, 1.62); g.lineTo(-0.02, 1.8); g.lineTo(-0.16, 2.2); g.lineTo(-0.02, 2.5); g.closePath(); g.fill();
  }));
}

// ---- 4. mimic: rương kho báu có miệng đầy răng, mắt trên nắp ----------------------------------------------------
function mimic() {
  const WOOD = '#7a4a22', WOOD_D = '#3e2410', GOLD = '#e0b245', MOUTH = '#2a0808', RED = '#d6434f', TOOTH = '#f4efe0', INK = '#1a0a04';
  return piece((g, ink) => {
    g.fillStyle = ink(WOOD_D); D.rect(g, -1.6, 0, 0.6, 0.95, 0.25); D.rect(g, 1.0, 0, 0.6, 0.95, 0.25);   // chân ngắn
    g.fillStyle = ink(WOOD); D.rect(g, -1.9, 0.8, 3.8, 2.0, 0.18);                                       // thân rương
    spike(g, -1.95, 0.9, -1.7, 0.9, -2.05, 0.4); spike(g, 1.7, 0.9, 1.95, 0.9, 2.05, 0.4);                  // gai góc
    g.fillStyle = ink(MOUTH); D.rect(g, -1.7, 2.55, 3.4, 0.6, 0.1);                                       // miệng
    g.fillStyle = ink(TOOTH); fangRow(g, ink, -1.6, 1.6, 2.55, 0.42, 6, TOOTH, 1);                       // răng dưới
    fangRow(g, ink, -1.5, 1.5, 3.15, 0.4, 6, TOOTH, -1);                                                  // răng trên
    g.fillStyle = ink(RED); D.poly(g, [[-0.42, 2.6], [0.42, 2.6], [0.27, 1.9], [0, 1.62], [-0.27, 1.9]]);   // lưỡi
    g.fillStyle = ink(GOLD); D.rect(g, -1.95, 1.9, 3.9, 0.2, 0.05); D.rect(g, -1.95, 0.9, 0.3, 2.6, 0.05); D.rect(g, 1.65, 0.9, 0.3, 2.6, 0.05);
    g.fillStyle = ink(WOOD); D.rect(g, -1.95, 3.15, 3.9, 1.0, 0.5);                                       // nắp
    crack(g, ink, [[-0.9, 3.9], [-0.6, 3.6], [-0.9, 3.3]], 0.03, WOOD_D);                                 // nứt nắp
    g.fillStyle = ink(GOLD); D.rect(g, -0.28, 3.3, 0.56, 0.5, 0.1);                                       // khóa
    g.fillStyle = ink('#3a2a10', 'print'); D.ell(g, 0, 3.55, 0.06, 0.1);
    brow(g, ink, -1.05, 4.15, 0.7, -1, INK, 0.08); brow(g, ink, 1.05, 4.15, 0.7, 1, INK, 0.08);           // lông mày giận
    slitEye(g, ink, -1.05, 3.65, 0.36, 0.34, '#ff3a1a', -1, INK); slitEye(g, ink, 1.05, 3.65, 0.36, 0.34, '#ff3a1a', 1, INK);
  }, 4.2, 4.4, 'mimic');
}

// ---- 5. batswarm: đàn dơi ba con, cánh răng cưa, mắt đỏ --------------------------------------------------------
function batswarm() {
  const WING = '#3a2d50', BODY = '#140e1a', EYE = '#ff3a3a', TOOTH = '#fff4dc';
  const bats = [[-1.55, 1.95, 0.78], [1.6, 1.9, 0.8], [0, 1.45, 1.0]];
  const eyes = bats.flatMap(([cx, cy, s]) => [[cx - 0.11 * s, cy + 0.46 * s, 0.07 * s], [cx + 0.11 * s, cy + 0.46 * s, 0.07 * s]]);
  const WING_PTS = [[-0.18, 0.1], [-0.85, 0.55], [-0.78, 0.2], [-1.25, 0.2], [-1.0, -0.2], [-1.15, -0.55], [-0.55, -0.28], [-0.25, -0.45]];
  return piece((g, ink) => {
    for (const [cx, cy, s] of bats) {
      g.fillStyle = ink(WING);
      D.poly(g, WING_PTS.map(([x, y]) => [cx + x * s, cy + y * s]));
      D.poly(g, WING_PTS.map(([x, y]) => [cx - x * s, cy + y * s]));
      g.fillStyle = ink(WING); spike(g, cx - 1.2 * s, cy + 0.22 * s, cx - 1.0 * s, cy + 0.05 * s, cx - 1.5 * s, cy - 0.1 * s); spike(g, cx + 1.2 * s, cy + 0.22 * s, cx + 1.0 * s, cy + 0.05 * s, cx + 1.5 * s, cy - 0.1 * s);   // móng cánh
      g.fillStyle = ink(BODY); D.ell(g, cx, cy, 0.3 * s, 0.4 * s); D.ell(g, cx, cy + 0.42 * s, 0.26 * s, 0.24 * s);
      D.poly(g, [[cx - 0.22 * s, cy + 0.55 * s], [cx - 0.2 * s, cy + 0.95 * s], [cx - 0.02 * s, cy + 0.62 * s]]);
      D.poly(g, [[cx + 0.22 * s, cy + 0.55 * s], [cx + 0.2 * s, cy + 0.95 * s], [cx + 0.02 * s, cy + 0.62 * s]]);
      fangRow(g, ink, cx - 0.14 * s, cx + 0.14 * s, cy + 0.3 * s, 0.14 * s, 2, TOOTH, -1);   // nanh nhỏ
      brow(g, ink, cx - 0.11 * s, cy + 0.6 * s, 0.2 * s, -1, '#0a0610', 0.03 * s); brow(g, ink, cx + 0.11 * s, cy + 0.6 * s, 0.2 * s, 1, '#0a0610', 0.03 * s);   // lông mày
    }
    g.fillStyle = ink(EYE, 'print'); for (const [x, y, r] of eyes) D.ell(g, x, y, r, r);
  }, 5.4, 3.5, 'bat swarm', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const [x, y, r] of eyes) { g.beginPath(); g.arc(x, y, r * 1.3, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 6. shroom: nấm độc, mũ đốm đỏ, mặt trên thân, chân ngắn ----------------------------------------------------
function shroom() {
  const CAP = '#b8342a', CAP_D = '#7a1e18', STEM = '#efe0c2', STEM_D = '#c9b08a', SPOT = '#fff4e0', TOOTH = '#fff8ec', INK = '#3a1a14';
  return piece((g, ink) => {
    g.fillStyle = ink(STEM_D); D.rect(g, -0.95, 0, 0.6, 1.1, 0.25); D.rect(g, 0.35, 0, 0.6, 1.1, 0.25);   // chân
    g.fillStyle = ink(STEM); D.rect(g, -0.95, 0.6, 1.9, 2.6, 0.6);                                          // thân
    g.fillStyle = ink(CAP_D); D.ell(g, 0, 3.75, 2.25, 1.45);
    g.fillStyle = ink(CAP); D.ell(g, 0, 3.8, 2.15, 1.35);                                                    // mũ
    g.fillStyle = ink(CAP_D); spike(g, -1.9, 3.4, -1.5, 3.1, -2.3, 2.9); spike(g, 1.9, 3.3, 1.5, 3.0, 2.3, 2.9);   // gai mép mũ
    g.fillStyle = ink(STEM_D); D.rect(g, -1.6, 2.25, 3.2, 0.35, 0.15);                                      // viền mũ
    g.fillStyle = ink(SPOT, 'print'); D.ell(g, -1.05, 3.3, 0.24, 0.2); D.ell(g, 0.9, 3.2, 0.22, 0.18); D.ell(g, 0.1, 4.45, 0.3, 0.24); D.ell(g, -0.9, 4.5, 0.18, 0.15);
    brow(g, ink, -0.42, 2.45, 0.5, -1, INK, 0.05); brow(g, ink, 0.42, 2.45, 0.5, 1, INK, 0.05);            // lông mày giận
    slitEye(g, ink, -0.42, 1.95, 0.24, 0.22, '#ff3a1a', -1, INK); slitEye(g, ink, 0.42, 1.95, 0.24, 0.22, '#ff3a1a', 1, INK);
    g.fillStyle = ink('#c8282a'); D.ell(g, -0.85, 1.5, 0.2, 0.13); D.ell(g, 0.85, 1.5, 0.2, 0.13);          // má đỏ
    g.fillStyle = ink('#3a1a14', 'print'); D.poly(g, [[-0.3, 1.42], [0.3, 1.42], [0.15, 1.2], [-0.15, 1.2]]);   // miệng há
    fangRow(g, ink, -0.27, 0.27, 1.42, 0.2, 3, TOOTH, -1);                         // răng trên
    fangRow(g, ink, -0.22, 0.22, 1.2, 0.16, 2, TOOTH, 1);                          // răng dưới
  }, 4.5, 5.2, 'shroom', (P) => P.glow((g) => {
    g.fillStyle = '#c9ffb0';
    for (const [x, y] of [[-1.9, 4.5], [1.9, 4.3], [-1.3, 5.2], [1.4, 5.0], [0.1, 5.4]]) { g.beginPath(); g.arc(x, y, 0.1, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 7. cavespider: nhện hang xanh đá, sáu mắt, mảnh pha lê trên bụng -----------------------------------------
function cavespider() {
  const BODY = '#9fd0dc', BODY_D = '#5f96a8', LEG = '#6f9fb0', CRYST = '#e4fbff', FANG = '#3a5563', INK = '#0a1a20';
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    legs.push([[s * 0.35, 2.0 + (i - 1.5) * 0.12], [s * (1.1 + i * 0.3), 3.2 - i * 0.35], [s * (2.8 + i * 0.2), 0.08]]);
  }
  return piece((g, ink) => {
    g.fillStyle = ink(LEG); for (const L of legs) tube(g, L, [0.14, 0.1, 0.04]);
    g.fillStyle = ink(INK); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const kx = s * (1.1 + i * 0.3), ky = 3.2 - i * 0.35; spike(g, kx - 0.1, ky + 0.05, kx + 0.1, ky + 0.05, kx + s * 0.22, ky + 0.42); }   // gai khớp chân
    g.fillStyle = ink(BODY_D); D.ell(g, 0, 1.45, 0.95, 0.85);
    g.fillStyle = ink(BODY); D.ell(g, 0, 2.35, 0.6, 0.5);
    g.fillStyle = ink(CRYST); D.poly(g, [[-0.5, 1.4], [-0.38, 1.95], [-0.22, 1.42]]); D.poly(g, [[0.5, 1.4], [0.38, 1.95], [0.22, 1.42]]);
    D.poly(g, [[-0.1, 1.0], [0.02, 1.6], [0.14, 1.0]]);
    g.fillStyle = ink(FANG); D.poly(g, [[-0.24, 2.0], [-0.08, 2.0], [-0.16, 1.7]]); D.poly(g, [[0.24, 2.0], [0.08, 2.0], [0.16, 1.7]]);
    fangRow(g, ink, -0.24, -0.08, 2.0, 0.18, 1, '#fff4dc', -1);
    brow(g, ink, -0.22, 2.8, 0.36, -1, INK, 0.04); brow(g, ink, 0.22, 2.8, 0.36, 1, INK, 0.04);           // lông mày giận
    slitEye(g, ink, -0.22, 2.55, 0.13, 0.12, '#ff3a1a', -1, INK); slitEye(g, ink, 0.22, 2.55, 0.13, 0.12, '#ff3a1a', 1, INK);
    g.fillStyle = ink('#eafcff', 'print');
    D.ell(g, -0.09, 2.75, 0.08, 0.08); D.ell(g, 0.09, 2.75, 0.08, 0.08);
    D.ell(g, -0.36, 2.42, 0.06, 0.06); D.ell(g, 0.36, 2.42, 0.06, 0.06);
  }, 7.2, 3.4, 'cave spider', (P) => P.glow((g) => {
    g.fillStyle = '#ff7a6a';
    for (const [x, y, r] of [[-0.22, 2.55, 0.08], [0.22, 2.55, 0.08], [-0.09, 2.75, 0.05], [0.09, 2.75, 0.05], [-0.36, 2.42, 0.04], [0.36, 2.42, 0.04]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 8. waterbeast: rắn biển nổi từ hồ, mào gai, mắt vàng --------------------------------------------------------
function waterbeast() {
  const SCALE = '#1f6674', SCALE_L = '#4fa0a8', DARK = '#0f3e4a', BELLY = '#cfe9e4', GOLD = '#ffd04a', INK = '#0a1a1a', TOOTH = '#fff6d8';
  const neck = [[-0.2, 1.3], [0.0, 2.4], [0.5, 3.4], [0.95, 4.1]];
  return piece((g, ink) => {
    g.fillStyle = ink(DARK); D.ell(g, -0.2, 0.9, 2.2, 0.8);                                             // thân cuộn
    g.fillStyle = ink(SCALE); D.ell(g, -0.2, 1.0, 2.05, 0.72);
    g.fillStyle = ink(DARK); for (const x of [-1.5, -0.9, -0.3, 0.3, 0.9]) spike(g, x - 0.22, 1.5, x + 0.22, 1.5, x, 2.05);  // mào gai
    g.fillStyle = ink(SCALE); tube(g, neck, [0.8, 0.55, 0.42, 0.36]);                                   // cổ
    g.fillStyle = ink(DARK); spike(g, 0.45, 2.7, 0.7, 2.7, 0.9, 3.4); spike(g, 0.3, 3.4, 0.6, 3.5, 0.5, 4.2);   // gai cổ
    g.fillStyle = ink(SCALE); D.ell(g, 1.0, 4.35, 0.62, 0.44);                                          // đầu
    D.poly(g, [[1.4, 4.25], [2.1, 4.05], [1.95, 4.55], [1.35, 4.55]]);                                 // mõm
    g.fillStyle = ink(DARK); spike(g, 0.6, 4.6, 0.8, 4.6, 0.7, 5.25);                                   // sừng
    g.fillStyle = ink(BELLY); D.poly(g, [[1.4, 4.1], [2.0, 4.0], [1.9, 4.2], [1.35, 4.22]]);          // hàm dưới
    fangRow(g, ink, 1.45, 2.0, 4.2, 0.24, 4, TOOTH, -1);                                               // nanh
    brow(g, ink, 1.08, 4.84, 0.36, 1, INK, 0.05);                                                       // lông mày giận
    slitEye(g, ink, 1.08, 4.6, 0.14, 0.13, '#ff3a1a', 1, INK);
    g.fillStyle = ink(SCALE_L, 'print'); for (const [x, y] of [[-1.1, 0.9], [-0.4, 0.7], [0.3, 0.95], [1.0, 0.8], [-0.6, 0.3], [0.5, 0.35]]) D.ell(g, x, y, 0.08, 0.06);
  }, 4.8, 5.4, 'sea serpent', (P) => P.glow((g) => {
    g.fillStyle = '#ff3a1a'; g.beginPath(); g.ellipse(1.08, 4.6, 0.09, 0.08, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 9. ghost: hồn ma trùm mũ, tay dài, vạt áo rách lượn ---------------------------------------------------------
function ghost() {
  const CLOAK = '#cfd3e6', CLOAK_D = '#7a8198', HOOD = '#2a2540', VOID = '#0c0a14', EYE = '#9fe9ff', INK = '#050408';
  return piece((g, ink) => {
    g.fillStyle = ink(CLOAK);
    D.poly(g, [[-1.1, 3.9], [1.1, 3.9], [1.5, 2.4], [1.25, 1.6], [1.45, 0.9], [0.85, 1.3], [0.6, 0.2], [0.2, 1.0], [-0.2, 0.15], [-0.55, 1.1], [-1.2, 0.8], [-1.1, 1.9], [-1.45, 2.6]]);
    g.fillStyle = ink(CLOAK_D); D.poly(g, [[-0.2, 3.7], [0.2, 3.7], [0.35, 1.0], [-0.1, 1.2]]);      // nếp gấp
    crack(g, ink, [[-0.9, 2.4], [-0.6, 2.0], [-0.9, 1.6]], 0.03, CLOAK_D);                          // áo rách
    g.fillStyle = ink(CLOAK); D.poly(g, [[-1.0, 3.6], [-2.1, 2.6], [-2.6, 2.2], [-2.45, 2.0], [-1.7, 2.35], [-0.9, 3.1]]);   // tay trái
    D.poly(g, [[1.0, 3.6], [2.1, 2.6], [2.6, 2.2], [2.45, 2.0], [1.7, 2.35], [0.9, 3.1]]);                                    // tay phải
    g.fillStyle = ink(INK); spike(g, -2.5, 2.2, -2.7, 2.1, -2.9, 1.8); spike(g, 2.5, 2.2, 2.7, 2.1, 2.9, 1.8);   // móng vuốt
    g.fillStyle = ink(CLOAK_D); D.ell(g, -2.45, 2.1, 0.22, 0.16); D.ell(g, 2.45, 2.1, 0.22, 0.16);
    g.fillStyle = ink(HOOD); D.ell(g, 0, 4.45, 0.98, 1.0);
    D.poly(g, [[-0.9, 4.9], [0, 5.6], [0.9, 4.9]]);
    g.fillStyle = ink(VOID); D.ell(g, 0, 4.3, 0.6, 0.66);
    brow(g, ink, -0.25, 4.62, 0.36, -1, INK, 0.05); brow(g, ink, 0.25, 4.62, 0.36, 1, INK, 0.05);           // lông mày giận
    slitEye(g, ink, -0.25, 4.4, 0.14, 0.1, EYE, -1, INK); slitEye(g, ink, 0.25, 4.4, 0.14, 0.1, EYE, 1, INK);
  }, 5.4, 5.7, 'ghost', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const x of [-0.25, 0.25]) { g.beginPath(); g.ellipse(x, 4.4, 0.14, 0.08, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 10. treant: người cây, thân có mặt, mắt xanh lục, cành làm tay ---------------------------------------------
function treant() {
  const BARK = '#4e321c', BARK_D = '#2a1a0c', LEAF = '#2f6a2a', LEAF_L = '#5a9a48', LEAF_D = '#1f4a1c', EYE = '#ffd23a', INK = '#1a1408', TOOTH = '#eef7d8';
  const armL = [[-1.0, 3.6], [-2.5, 4.9], [-2.9, 5.5]], armR = [[1.0, 3.6], [2.3, 4.4], [2.7, 3.8]];
  return piece((g, ink) => {
    g.fillStyle = ink(BARK_D); D.rect(g, -1.0, 0, 0.7, 1.45, 0.3); D.rect(g, 0.3, 0, 0.7, 1.45, 0.3);   // rễ chân
    g.fillStyle = ink(BARK); D.rect(g, -1.15, 1.2, 2.3, 3.0, 0.5);                                        // thân
    g.fillStyle = ink(BARK_D, 'print'); D.rect(g, -0.62, 1.4, 0.08, 2.2); D.rect(g, 0.42, 1.6, 0.08, 1.8);
    crack(g, ink, [[0.7, 2.0], [0.5, 2.5], [0.8, 2.9]], 0.03, BARK_D);
    g.fillStyle = ink(BARK); tube(g, armL, [0.38, 0.22, 0.1]); tube(g, armR, [0.38, 0.22, 0.1]);       // cành tay
    g.fillStyle = ink(BARK_D); spike(g, -2.5, 4.9, -2.6, 4.6, -2.8, 5.3); spike(g, 2.3, 4.4, 2.4, 4.7, 2.2, 4.9); spike(g, 1.6, 3.9, 1.9, 4.2, 1.7, 3.6);   // gai cành
    g.fillStyle = ink(LEAF); D.ell(g, -2.85, 5.45, 0.7, 0.55); D.ell(g, 2.75, 3.9, 0.6, 0.48);
    g.fillStyle = ink(LEAF_D); D.ell(g, -0.95, 4.85, 1.1, 0.8); D.ell(g, 0.95, 4.85, 1.1, 0.8);         // tán lá (chạm thân)
    g.fillStyle = ink(LEAF); D.ell(g, 0, 5.2, 1.45, 1.05);
    g.fillStyle = ink(LEAF_L); D.ell(g, -0.55, 5.8, 0.7, 0.5); D.ell(g, 0.75, 5.6, 0.6, 0.45);
    brow(g, ink, -0.45, 3.22, 0.5, -1, INK, 0.06); brow(g, ink, 0.45, 3.22, 0.5, 1, INK, 0.06);           // lông mày giận
    slitEye(g, ink, -0.45, 2.8, 0.2, 0.18, EYE, -1, INK); slitEye(g, ink, 0.45, 2.8, 0.2, 0.18, EYE, 1, INK);
    g.fillStyle = ink('#2a1a0c', 'print'); D.rect(g, -0.5, 2.0, 1.0, 0.26, 0.12);                       // miệng
    fangRow(g, ink, -0.44, 0.44, 2.26, 0.3, 4, TOOTH, -1);                                              // răng trên
    fangRow(g, ink, -0.4, 0.4, 2.0, 0.22, 3, TOOTH, 1);                                                 // răng dưới
  }, 7.4, 6.5, 'treant', (P) => P.glow((g) => {
    g.fillStyle = EYE; for (const x of [-0.45, 0.45]) { g.beginPath(); g.ellipse(x, 2.8, 0.14, 0.09, 0, 0, Math.PI * 2); g.fill(); }
  }));
}

// ---- 11. wargrider: lính cưỡi sói quỷ, giáo dài, mũ gai ----------------------------------------------------------
function wargrider() {
  const FUR = '#5f6e86', FUR_D = '#3e4a5e', FUR_L = '#a8b8cc', SKIN = '#6fae4f', IRON = '#4a4e58', WOOD = '#6a4a2a', EYE = '#ff3a1a', INK = '#1a0a08', TOOTH = '#f4fbff';
  const spear = [[0.2, 3.3], [2.2, 5.0]];
  const STEEL = '#e4e8f0';
  return piece((g, ink) => {
    g.fillStyle = ink(FUR_D); D.rect(g, -1.45, 0, 0.34, 1.7, 0.15); D.rect(g, -0.85, 0, 0.34, 1.7, 0.15);   // chân sau
    D.rect(g, 0.7, 0, 0.34, 1.7, 0.15); D.rect(g, 1.3, 0, 0.34, 1.7, 0.15);                                // chân trước
    g.fillStyle = ink(FUR); tube(g, [[-1.8, 2.0], [-2.6, 2.9], [-2.9, 3.6]], [0.22, 0.14, 0.05]);          // đuôi
    g.fillStyle = ink(FUR_D); spike(g, -2.4, 3.0, -2.6, 2.8, -2.95, 3.9);                                  // gai đuôi
    g.fillStyle = ink(FUR); D.ell(g, 0, 1.9, 1.85, 0.85);                                                  // thân sói
    g.fillStyle = ink(FUR_L); spike(g, -1.2, 2.7, -0.9, 2.7, -1.05, 3.4); spike(g, -0.3, 2.8, 0.0, 2.8, -0.15, 3.5); spike(g, 0.6, 2.7, 0.9, 2.7, 0.75, 3.4);   // bờm gai lưng
    g.fillStyle = ink(FUR); D.ell(g, 1.95, 2.55, 0.66, 0.5);                                               // đầu sói
    D.poly(g, [[2.4, 2.45], [3.25, 2.2], [3.0, 2.85], [2.4, 2.9]]);                                        // mõm
    D.poly(g, [[1.7, 2.95], [1.8, 3.4], [2.0, 3.0]]);                                                      // tai
    fangRow(g, ink, 2.5, 3.0, 2.45, 0.22, 3, TOOTH, 1);                                                    // nanh sói
    brow(g, ink, 2.2, 2.92, 0.34, 1, INK, 0.05);                                                            // lông mày sói
    slitEye(g, ink, 2.2, 2.72, 0.13, 0.1, EYE, 1, INK);
    g.fillStyle = ink(FUR_L, 'print'); for (const x of [-1.2, -0.4, 0.4]) D.poly(g, [[x, 2.6], [x + 0.15, 2.45], [x + 0.25, 2.7]]);   // vằn
    // người cưỡi to hơn 1.25 lần quanh yên ngựa, giáo dày và sáng màu hơn (bản cũ quá nhỏ, nhìn từ xa thành cột)
    g.save(); g.translate(-0.1, 3.0); g.scale(1.25, 1.25); g.translate(0.1, -3.0);
    g.fillStyle = ink('#6f9a4a'); D.ell(g, -0.1, 3.3, 0.66, 0.76);                                        // người cưỡi (thân)
    g.fillStyle = ink(IRON); D.rect(g, -0.7, 3.1, 1.1, 0.7, 0.14);                                         // giáp
    g.fillStyle = ink('#7fa86a'); D.ell(g, -0.05, 4.45, 0.54, 0.52);                                       // đầu người
    g.fillStyle = ink('#a8b0bc'); D.poly(g, [[-0.66, 4.5], [-0.55, 5.05], [0.5, 5.1], [0.58, 4.55]]);      // mũ sắt
    g.fillStyle = ink(IRON); spike(g, -0.62, 4.95, -0.45, 5.0, -0.95, 5.5); spike(g, 0.45, 5.0, 0.55, 4.95, 0.9, 5.45);   // sừng mũ
    g.fillStyle = ink('#ff7a2a'); D.poly(g, [[-0.15, 5.0], [0.0, 5.55], [0.2, 5.0]]);                    // lông mũ
    brow(g, ink, -0.3, 4.62, 0.3, -1, INK, 0.04); brow(g, ink, 0.2, 4.62, 0.3, 1, INK, 0.04);             // lông mày giận
    g.fillStyle = ink('#c8924e'); tube(g, spear, [0.12, 0.1]);                                            // cán giáo
    g.fillStyle = ink(STEEL); D.poly(g, [[2.0, 4.8], [2.45, 5.35], [2.7, 4.8]]);                          // mũi giáo sáng
    g.restore();
  }, 7.0, 6.6, 'warg rider', (P) => P.glow((g) => {
    g.fillStyle = EYE; g.beginPath(); g.ellipse(2.2, 2.72, 0.08, 0.05, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- 12. drake: rồng đất nhỏ, cánh màng xương, đuôi gai, bụng kem ----------------------------------------------
function drake() {
  const BODY = '#8a3a1a', BODY_D = '#5a2010', MEM = '#b84a20', BONE = '#4a1a0c', BELLY = '#f0c070', EYE = '#ffd23a', INK = '#1a0a06', TOOTH = '#fff6d8';
  const neck = [[1.1, 2.6], [2.0, 3.6], [2.4, 4.1]];
  const wing = [[0.3, 2.9], [0.0, 4.4], [-0.6, 4.9], [-0.9, 4.3], [-1.1, 4.9], [-1.8, 4.0], [-1.6, 3.2], [-2.3, 2.8], [-1.3, 2.4]];
  return piece((g, ink) => {
    g.fillStyle = ink(BODY_D); D.rect(g, -1.1, 0, 0.42, 1.2, 0.15); D.rect(g, 0.7, 0, 0.42, 1.2, 0.15);    // chân
    g.fillStyle = ink(BODY); tube(g, [[-1.5, 2.0], [-2.6, 1.3], [-3.2, 1.6]], [0.35, 0.18, 0.05]);         // đuôi
    g.fillStyle = ink(BODY_D); spike(g, -2.9, 1.5, -2.9, 1.9, -3.4, 1.7);                                   // mũi đuôi nhọn
    g.fillStyle = ink(MEM); D.poly(g, wing);                                                                 // cánh
    g.fillStyle = ink(BONE); spike(g, -0.9, 4.3, -1.1, 4.9, -1.2, 5.1); spike(g, -0.6, 4.9, -0.2, 5.0, -0.4, 5.15);   // gai đầu cánh
    g.fillStyle = ink(BONE, 'print'); for (const [a, b] of [[[0.3, 2.9], [0.0, 4.4]], [[0.3, 2.9], [-1.1, 4.9]], [[0.3, 2.9], [-2.3, 2.8]]]) tube(g, [a, b], [0.05, 0.03]);
    crack(g, ink, [[-1.4, 3.6], [-1.0, 3.3], [-1.3, 3.0]], 0.03, BONE);                                      // rách màng cánh
    g.fillStyle = ink(BODY); D.ell(g, 0, 2.0, 1.7, 0.9);                                                     // thân
    g.fillStyle = ink(BODY); tube(g, neck, [0.45, 0.4, 0.34]);
    g.fillStyle = ink(BODY_D); D.poly(g, [[-1.2, 2.9], [-0.9, 3.25], [-0.6, 2.9], [-0.3, 3.25], [0.0, 2.95], [0.3, 3.2], [0.6, 2.95]]);   // gai lưng
    g.fillStyle = ink(BELLY); D.ell(g, 0.05, 1.6, 1.3, 0.42);                                                // bụng
    g.fillStyle = ink(BODY); D.ell(g, 2.7, 4.2, 0.62, 0.44);                                                 // đầu
    D.poly(g, [[3.0, 4.2], [3.6, 3.95], [3.25, 4.45]]);                                                      // mõm
    g.fillStyle = ink(BONE); spike(g, 2.3, 4.5, 2.6, 4.6, 2.1, 5.1); spike(g, 2.6, 4.5, 2.9, 4.6, 2.9, 5.0);  // hai sừng
    fangRow(g, ink, 3.1, 3.5, 3.97, 0.2, 3, TOOTH, 1);                                                      // nanh dưới
    brow(g, ink, 2.85, 4.62, 0.4, 1, INK, 0.06);                                                             // lông mày giận
    slitEye(g, ink, 2.85, 4.35, 0.14, 0.13, EYE, 1, INK);
    g.fillStyle = ink(BODY_D); D.poly(g, [[0.6, 1.3], [0.8, 1.6], [1.0, 1.3]]);
  }, 7.0, 5.2, 'drake', (P) => P.glow((g) => {
    g.fillStyle = EYE; g.beginPath(); g.ellipse(2.85, 4.35, 0.11, 0.1, 0, 0, Math.PI * 2); g.fill();
  }));
}

// ---- bảng quái ---------------------------------------------------------------------------------------------------
const SPEC = {
  yeti:       { make: yeti, flat: true,       vi: 'Tuyết Nhân',  en: 'Yeti',          blurb_vi: 'Gã khổng lồ lông trắng trên đỉnh băng, ẩn mình trong bão tuyết.', blurb_en: 'A white-furred giant of the ice peaks, hidden in blizzards.' },
  skeleton:   { make: skeleton, flat: true,   vi: 'Khô Lâu',     en: 'Skeleton',      blurb_vi: 'Xác chết trỗi dậy từ mồ, tay vẫn nắm thanh kiếm gỉ.', blurb_en: 'The dead rise from their barrows, still holding a rusted blade.' },
  mudgolem:   { make: mudgolem, flat: true,   vi: 'Nê Nhân',    en: 'Mud golem',     blurb_vi: 'Đất sét nắn thành hình người, đôi mắt rực như than hồng.', blurb_en: 'Clay packed into a body, its eyes burning like embers.' },
  mimic:      { make: mimic, flat: true,      vi: 'Rương nhái',   en: 'Mimic',         blurb_vi: 'Chiếc rương báu kiên nhẫn chờ bạn mở nắp, rồi đớp một phát.', blurb_en: 'A treasure chest that waits to be opened, then bites.' },
  batswarm:   { make: batswarm, flat: true, scale: 1.3, vi: 'Đàn dơi',      en: 'Bat swarm',     blurb_vi: 'Cả đàn ào xuống từ trần hang, cánh sắc như dao.', blurb_en: 'A flock pours from the cave roof, wings sharp as knives.' },
  shroom:     { make: shroom, flat: true,     vi: 'Nấm độc',      en: 'Shroom',        blurb_vi: 'Nấm cao ngang người, phả ra bào tử làm mờ mắt.', blurb_en: 'A mushroom as tall as a man that breathes out spores to blind you.' },
  cavespider: { make: cavespider, flat: true, vi: 'Nhện hang',    en: 'Cave spider',   blurb_vi: 'Nhện mù sống dưới đá, nghe rõ từng bước chân của bạn.', blurb_en: 'A blind spider from the deep stone that hears every footstep.' },
  waterbeast: { make: waterbeast, vi: 'Thủy quái',    en: 'Water serpent',   blurb_vi: 'Rắn nước trồi lên từ hồ sâu, quẫy một cái là lật cả thuyền.', blurb_en: 'A serpent surfacing from the deep lake, capsizing boats.' },
  ghost:      { make: ghost, flat: true,      vi: 'Du Hồn',       en: 'Ghost',         blurb_vi: 'Linh hồn không chốn yên nghỉ, lướt đi mà chân chẳng chạm đất.', blurb_en: 'A restless soul that drifts without touching the ground.' },
  treant:     { make: treant, flat: true,     vi: 'Thụ Nhân',    en: 'Treant',        blurb_vi: 'Cây cổ thụ biết đi, nổi trận lôi đình mỗi khi rừng bị đốn.', blurb_en: 'An ancient tree that walks, furious when its forest is cut.' },
  wargrider:  { make: wargrider,  vi: 'Lang Kỵ Binh',       en: 'Warg rider',    blurb_vi: 'Lính cưỡi sói quỷ, lao qua đồng cỏ như cơn bão.', blurb_en: 'A raider on a demon wolf, charging like a storm across the plains.' },
  drake:      { make: drake,      vi: 'Địa Long',     en: 'Drake',         blurb_vi: 'Rồng nhỏ, lửa phun chẳng bao nhiêu nhưng cắn thì đau điếng.', blurb_en: 'A small dragon whose bite hurts more than its fire.' },
};

export const MONSTER_KEYS = ['yeti', 'skeleton', 'mudgolem', 'mimic', 'batswarm', 'shroom', 'cavespider', 'waterbeast', 'ghost', 'treant', 'wargrider', 'drake'];
export const MONSTER_INFO = Object.fromEntries(MONSTER_KEYS.map((k) => {
  const s = SPEC[k];
  return [k, { vi: s.vi, en: s.en, blurb_vi: s.blurb_vi, blurb_en: s.blurb_en }];
}));

/**
 * Dựng một quái giấy. world: World (dùng world.cross, world.paper). k: hạt giống (đổi nếp giấy giữa các quái).
 * Trả về hinge (như World._creature được bọc bằng hinge): h.group nằm tại gốc, đặt vị trí bằng h.group.position,
 * bật lên bằng h.set(1, delay), h.reset(0) để chơi lại. Thêm h.group vào scene và h vào world.hinges (hoặc stageHinges).
 */
export function buildMonster(world, key, k = 0) {
  const s = SPEC[key];
  if (!s) throw new Error(`buildMonster: không có quái '${key}'`);
  const [pts, paint, holes] = s.make();
  // quái nhìn chính diện: thẻ phẳng (không có mặt cắt chéo lộ ra như cây thánh); quái nhìn nghiêng: thập giấy
  const mesh = s.flat
    ? world.card(pts, paint, { back: 'mirror', seed: 900 + k, holes })
    : world.cross(pts, paint, { seed: 900 + k, angle: 60, holes });
  if (s.scale) mesh.scale.setScalar(s.scale);
  const h = hinge(mesh, { at: new THREE.Vector3(0, 0, 0), open: 0, size: 1 });
  h.update(0);
  h.key = key;
  return h;
}
