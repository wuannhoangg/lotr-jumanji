// 12 vùng đất giấy (bản 8, agent biomes). Mỗi vùng có: bảng màu nền/đường/sương/trời, hàm vẽ nền riêng,
// ánh sáng riêng, và danh sách cảnh vật (dress) dựng bằng papercraft như src/pieces.js.
// Hợp đồng và cách cắm vào world.js: docs/INTEGRATION-biomes.md.
// Hệ tọa độ hình vật: đáy ở y = 0, tâm x = 0, đơn vị ~ ô bàn cờ / 3.4, mặt nhìn về +z (camera).
// Hệ tọa độ nền (paint): g đã được world biến đổi sẵn, 1 đơn vị = 1 đơn vị bàn; x trong [-w/2, w/2], y trong [0, h],
// y tăng dần về phía xa (phía -z), như world._buildGround. Đừng đặt lại transform trong paint.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { hinge } from 'papercraft/lib/paperkit-3d.js';

const D = P2.draw2;
const sh = P2.shade;
const RES = 34;
const piece = (draw, w, h, name, extra) => {
  const [pts, paint] = P2.drawnPiece(draw, { w, h, res: RES, name });
  return [pts, extra ? (P) => { paint(P); extra(P); } : paint];
};
// Hình cắt một lần (cache), dùng lại cho mọi bản sao trên bàn.
const def = (flat, w, h, name, draw, extra) => {
  let cache = null;
  return { flat, make: () => cache || (cache = piece(draw, w, h, name, extra)) };
};
const R = (rnd, a, b) => a + (b - a) * rnd();
const pick = (rnd, arr) => arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))];
const blobs = (g, ink, col, list) => { g.fillStyle = ink(col); for (const [x, y, rx, ry, rot = 0] of list) D.ell(g, x, y, rx, ry, rot); };
const dome = (rx, ry, n = 24) => { const p = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; p.push([Math.cos(a) * rx, Math.sin(a) * ry]); } return p; };
const glowDot = (x, y, r, col) => (P) => P.glow((g) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r, 0, 0, Math.PI * 2); g.fill(); });

// ---- hàm vẽ nền (g đã biến đổi, xem đầu file) ----------------------------------------------------------------
function dots(g, rnd, w, h, n, cols, rMin, rMax, alpha = 0.6) {
  g.save(); g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const r = R(rnd, rMin, rMax); g.fillStyle = pick(rnd, cols);
    g.beginPath(); g.ellipse(R(rnd, -w / 2, w / 2), R(rnd, 0, h), r, r * R(rnd, 0.5, 1), R(rnd, 0, 3), 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
function blots(g, rnd, w, h, n, cols, rMin, rMax, alpha = 0.3) {
  g.save();
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.6 + rnd() * 0.6); g.fillStyle = pick(rnd, cols);
    g.beginPath(); g.ellipse(R(rnd, -w / 2, w / 2), R(rnd, 0, h), R(rnd, rMin, rMax), R(rnd, rMin, rMax) * 0.55, R(rnd, -0.4, 0.4), 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
function strokes(g, rnd, w, h, n, cols, len, lw, ang = Math.PI / 2, alpha = 0.6) {
  g.save(); g.globalAlpha = alpha; g.lineWidth = lw; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = R(rnd, -w / 2, w / 2), y = R(rnd, 0, h), a = ang + R(rnd, -0.5, 0.5), l = len * R(rnd, 0.6, 1.2);
    g.strokeStyle = pick(rnd, cols); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();
}
/** Đường lượn ngang qua band: y = y0 + amp*sin(...). */
function wave(g, w, y0, amp, period, phase, col, lw, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath();
  for (let x = -w / 2; x <= w / 2; x += 0.2) { const y = y0 + Math.sin(x / period * Math.PI * 2 + phase) * amp; x === -w / 2 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke(); g.restore();
}
/** Dải nước/sông dọc band: tâm x(y) = cx + sway*sin(y*k), rộng `half`. */
function river(g, h, cx, sway, k, cols) {
  g.save();
  for (let i = 0; i < cols.length; i++) {
    g.strokeStyle = cols[i][0]; g.lineWidth = cols[i][1]; g.lineCap = 'round'; g.beginPath();
    for (let y = 0; y <= h; y += 0.3) { const x = cx + Math.sin(y * k) * sway; y === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  }
  g.restore();
}

// ---- 12 vùng ------------------------------------------------------------------------------------------------------
export const BIOMES = [
  {
    key: 'hills',
    vi: { name: 'Đồi Xanh', desc: 'Đồi tròn phủ cỏ, nhà tròn cửa xanh, một cối xay gió chậm rãi quay. Dân làng xưa nay vẫn tin rằng, rồi con đường nào cũng sẽ dẫn về nhà.' },
    en: { name: 'Green Hills', desc: 'Round grassy hills, cottages with blue doors and a windmill turning slowly. Here people still believe every road leads home.' },
    ground: {
      base: '#a7c96e', path: '#f1e3bf', accents: ['#86ad55', '#c5dd8c', '#f2d36b', '#e7a9b0'],
      paint: (g, w, h, rnd) => {
        for (let i = 0; i < 26; i++) {       // dải đồi sáng tối
          g.globalAlpha = 0.16 + rnd() * 0.14; g.fillStyle = pick(rnd, ['#86ad55', '#c5dd8c', '#9cc166']);
          g.beginPath(); g.ellipse(R(rnd, -w / 2, w / 2), R(rnd, 0, h), R(rnd, 4, 9), R(rnd, 1.2, 3), R(rnd, -0.3, 0.3), 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        g.strokeStyle = 'rgba(90,120,60,0.28)'; g.lineWidth = 0.08;   // đường đồng mức
        for (let k = 0; k < 9; k++) { const y = R(rnd, 0, h); g.beginPath(); g.moveTo(-w / 2, y); g.bezierCurveTo(-w / 4, y + 1.2, w / 4, y - 1.2, w / 2, y + 0.4); g.stroke(); }
        strokes(g, rnd, w, h, 420, ['#6f9446', '#86ad55', '#9fc46a'], 0.28, 0.05, Math.PI / 2, 0.75);
        dots(g, rnd, w, h, 200, ['#f2d36b', '#fff4c4', '#e7a9b0', '#ffffff'], 0.05, 0.1, 0.9);
      },
    },
    sky: '#e8eed6', fog: '#e2e6cf', light: { intensity: 1.0, color: '#ffe1ae' },
    dress: [
      { piece: 'cottage', weight: 3, scaleRange: [0.9, 1.1], offset: [9, 18] },
      { piece: 'appleTree', weight: 3, scaleRange: [0.9, 1.2], offset: [8, 20] },
      { piece: 'windmill', weight: 1, scaleRange: [1.0, 1.1], offset: [14, 20] },
      { piece: 'picketFence', weight: 2, scaleRange: [0.9, 1.1], offset: [6, 9] },
      { piece: 'flowerHill', weight: 2, scaleRange: [0.9, 1.3], offset: [8, 16] },
    ],
  },
  {
    key: 'oldwood',
    vi: { name: 'Rừng Già', desc: 'Cổ thụ rỗng ruột, rêu rủ như màn, nấm mọc to bằng mặt bàn. Mới đi vài bước, tiếng chân đã bị khu rừng nuốt mất.' },
    en: { name: 'Old Forest', desc: 'Hollow giant oaks hung with moss and toadstools as big as tables. Your footsteps are swallowed by the wood after a few paces.' },
    ground: {
      base: '#3f5a35', path: '#9b8359', accents: ['#2c4327', '#6f8c4a', '#b9612e', '#7d5a3a'],
      paint: (g, w, h, rnd) => {
        blots(g, rnd, w, h, 60, ['#2c4327', '#34502e', '#4a6a3a'], 1.2, 3.2, 0.35);
        dots(g, rnd, w, h, 420, ['#b9612e', '#c98a3a', '#7d5a3a', '#8a6a3a'], 0.06, 0.15, 0.7);   // lá rụng
        strokes(g, rnd, w, h, 300, ['#2e4d2c', '#4a6a3a', '#5e7d45'], 0.4, 0.07, Math.PI / 2 + 0.3, 0.6);  // dương xỉ
        dots(g, rnd, w, h, 120, ['#7fa05a', '#9cb36c'], 0.1, 0.22, 0.5);                                 // rêu
      },
    },
    sky: '#cfd6c0', fog: '#bfc7b0', light: { intensity: 0.75, color: '#f2d59a' },
    dress: [
      { piece: 'giantOak', weight: 4, scaleRange: [0.9, 1.25], offset: [9, 15] },
      { piece: 'toadstools', weight: 3, scaleRange: [0.9, 1.2], offset: [5, 9] },
      { piece: 'fern', weight: 3, scaleRange: [0.9, 1.3], offset: [5, 8] },
      { piece: 'mossLog', weight: 2, scaleRange: [0.9, 1.1], offset: [6, 11] },
      { piece: 'hollowStump', weight: 2, scaleRange: [0.9, 1.1], offset: [7, 10] },
    ],
  },
  {
    key: 'windpeak',
    vi: { name: 'Đỉnh Gió', desc: 'Đỉnh núi trơ trụi toàn đá. Cờ phướn bay tả tơi, cột đá gãy đứng nghiêng ngả. Gió thổi đều đặn đến nỗi cây cối cũng phải mọc cong.' },
    en: { name: 'Windward Peaks', desc: 'A bare rock summit with tattered prayer flags and broken columns standing askew. The wind blows so steadily that the trees grow bent.' },
    ground: {
      base: '#a39a84', path: '#e6dccb', accents: ['#7d7566', '#c8bfa9', '#dad2bb', '#8d9aa6'],
      paint: (g, w, h, rnd) => {
        for (let i = 0; i < 70; i++) {       // phiến đá
          const x = R(rnd, -w / 2, w / 2), y = R(rnd, 0, h), s = R(rnd, 0.5, 1.4);
          g.fillStyle = pick(rnd, ['#8f8778', '#7d7566', '#b5ad98']); g.globalAlpha = 0.5;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s * 0.2); g.lineTo(x + s * 0.7, y + s * 0.8); g.lineTo(x - s * 0.2, y + s * 0.6); g.closePath(); g.fill();
        }
        g.globalAlpha = 1;
        strokes(g, rnd, w, h, 160, ['#dfe6ea', '#ffffff', '#c3cbd0'], 2.4, 0.04, 0.25, 0.55);   // vệt gió
        dots(g, rnd, w, h, 160, ['#5a5448', '#6f6a5c'], 0.04, 0.1, 0.6);
      },
    },
    sky: '#dfe3e6', fog: '#d7dadd', light: { intensity: 1.05, color: '#fff0d8' },
    dress: [
      { piece: 'prayerFlags', weight: 2, scaleRange: [0.9, 1.1], offset: [7, 11] },
      { piece: 'brokenPillar', weight: 3, scaleRange: [0.9, 1.2], offset: [8, 13] },
      { piece: 'crag', weight: 3, scaleRange: [1.0, 1.4], offset: [10, 18] },
      { piece: 'windTree', weight: 2, scaleRange: [0.9, 1.1], offset: [9, 14] },
      { piece: 'statueBust', weight: 1, scaleRange: [0.9, 1.1], offset: [9, 13] },
    ],
  },
  {
    key: 'mine',
    vi: { name: 'Mỏ Hầm Sâu', desc: 'Đường ray cũ chạy xuyên lòng núi. Xà gỗ đỡ vòm đá, tinh thể xanh tím sáng lên trong bóng tối. Càng xuống sâu, tiếng búa của người lùn thuở trước càng vọng gần.' },
    en: { name: 'Deep Mines', desc: 'Old rails run through the tunnels, timber beams prop up stone vaults and blue-violet crystals glow in the dark. The deeper you go, the closer the sound of hammers.' },
    ground: {
      base: '#4b4553', path: '#8c8189', accents: ['#2f2a36', '#65c9c0', '#9d86e0', '#6b6373'],
      paint: (g, w, h, rnd) => {
        blots(g, rnd, w, h, 80, ['#3a3443', '#56505f', '#2f2a36'], 1.0, 3.0, 0.35);
        strokes(g, rnd, w, h, 140, ['#252029', '#302a36'], 1.6, 0.07, 0.15, 0.6);   // khe nứt
        for (let y = 0.4; y < h; y += 1.5) { g.fillStyle = 'rgba(40,34,44,0.3)'; g.fillRect(-w / 2, y, w, 0.1); }   // tà vẹt
        dots(g, rnd, w, h, 260, ['#6b6373', '#7d7585', '#4a4452'], 0.05, 0.12, 0.8);     // sỏi
        for (let i = 0; i < 80; i++) {       // tinh thể lấp lánh
          const x = R(rnd, -w / 2, w / 2), y = R(rnd, 0, h), s = R(rnd, 0.06, 0.16);
          g.fillStyle = pick(rnd, ['#65c9c0', '#9d86e0', '#b5f2ea']); g.globalAlpha = 0.75;
          g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.5, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.5, y); g.closePath(); g.fill();
        }
        g.globalAlpha = 1;
      },
    },
    sky: '#2c2a33', fog: '#3b3742', light: { intensity: 0.7, color: '#c4e6ff' },
    dress: [
      { piece: 'crystals', weight: 3, scaleRange: [0.9, 1.2], offset: [8, 14] },
      { piece: 'mineCart', weight: 2, scaleRange: [0.9, 1.1], offset: [6, 9] },
      { piece: 'timberFrame', weight: 2, scaleRange: [0.9, 1.1], offset: [8, 11] },
      { piece: 'caveMouth', weight: 2, scaleRange: [1.0, 1.2], offset: [12, 18] },
      { piece: 'oreRock', weight: 2, scaleRange: [0.9, 1.2], offset: [6, 10] },
    ],
  },
  {
    key: 'goldriver',
    vi: { name: 'Rừng Vàng', desc: 'Liễu vàng rủ xuống dòng sông xanh, lá rụng thả mình trôi theo nước. Có chiếc cầu ván bắc ngang, và một con thuyền đã buộc sẵn bên bờ, như chờ ai đó.' },
    en: { name: 'Golden Woods', desc: 'Golden willows bow over a green river and drifting leaves ride the current. A plank bridge crosses it, and a small boat is tied at the bank for anyone who needs it.' },
    ground: {
      base: '#d9b35c', path: '#f4e3b8', accents: ['#b98f3a', '#ecd38a', '#4f8fb0', '#f3ffff'],
      paint: (g, w, h, rnd) => {
        blots(g, rnd, w, h, 70, ['#c79a3e', '#e6c46a', '#b98f3a'], 1.0, 3.0, 0.3);
        dots(g, rnd, w, h, 340, ['#e9b84a', '#f1d27a', '#c48a2e'], 0.05, 0.13, 0.7);   // lá vàng
        river(g, h, -15.5, 2.2, 0.28, [['#4f8fb0', 4.2], ['#7fb8cc', 2.2], ['#d8f0f4', 0.25]]);
        for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.7)'; const y = R(rnd, 0, h); g.fillRect(-15.5 + Math.sin(y * 0.28) * 2.2 + R(rnd, -1, 1), y, 0.4, 0.06); }
        strokes(g, rnd, w, h, 200, ['#a8803a', '#ecd38a'], 0.3, 0.06, Math.PI / 2, 0.6);
      },
    },
    sky: '#f4e2a6', fog: '#efdca0', light: { intensity: 1.15, color: '#ffd58a' },
    dress: [
      { piece: 'goldWillow', weight: 4, scaleRange: [0.9, 1.2], offset: [9, 15] },
      { piece: 'reeds', weight: 2, scaleRange: [0.9, 1.2], offset: [11, 14] },
      { piece: 'plankBridge', weight: 1, scaleRange: [1.0, 1.1], offset: [7, 9] },
      { piece: 'rowBoat', weight: 1, scaleRange: [0.9, 1.1], offset: [12, 15] },
      { piece: 'stepStones', weight: 2, scaleRange: [0.9, 1.2], offset: [9, 12] },
    ],
  },
  {
    key: 'fen',
    vi: { name: 'Đầm Lầy Sương', desc: 'Nước đục lấm tấm lá súng. Nhà sàn treo đèn ma trơi, cây bách rủ rêu xám. Lối đi lát ván, chỉ lệch một bước là ngập tới đầu gối trong bùn.' },
    en: { name: 'Misty Marsh', desc: 'Murky water dotted with lily pads, stilt houses lit by will-o-the-wisp lanterns and cypresses hung with gray moss. The plank path is the only firm ground.' },
    ground: {
      base: '#5d6d52', path: '#8f6e4c', accents: ['#43543e', '#34575a', '#7c8f5e', '#2f4a3d'],
      paint: (g, w, h, rnd) => {
        blots(g, rnd, w, h, 90, ['#4a5b44', '#6b7b5a', '#3c4d3a'], 1.0, 3.2, 0.35);
        for (let i = 0; i < 12; i++) {       // vũng nước
          const x = R(rnd, -w / 2, w / 2), y = R(rnd, 0, h), rx = R(rnd, 1.2, 2.8);
          g.fillStyle = '#34575a'; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(x, y, rx, rx * 0.5, R(rnd, -0.3, 0.3), 0, 7); g.fill();
          g.fillStyle = '#5f8a84'; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x - 0.2, y + 0.1, rx * 0.5, rx * 0.2, 0, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        strokes(g, rnd, w, h, 180, ['#6b7a4a', '#7f8f58', '#4f6152'], 0.9, 0.07, Math.PI / 2 + 0.2, 0.7);   // cỏ lác
        dots(g, rnd, w, h, 200, ['#2a3a2c', '#5a4a34'], 0.04, 0.1, 0.6);
      },
    },
    sky: '#b9c2b0', fog: '#aeb9a6', light: { intensity: 0.7, color: '#e6e2b0' },
    dress: [
      { piece: 'stiltHut', weight: 2, scaleRange: [0.9, 1.1], offset: [8, 12] },
      { piece: 'cypress', weight: 3, scaleRange: [0.9, 1.2], offset: [8, 13] },
      { piece: 'lilyPads', weight: 2, scaleRange: [0.9, 1.2], offset: [5, 8] },
      { piece: 'rootTangle', weight: 2, scaleRange: [0.9, 1.2], offset: [6, 9] },
      { piece: 'bogLantern', weight: 2, scaleRange: [0.9, 1.1], offset: [7, 10] },
    ],
  },
  {
    key: 'glass',
    vi: { name: 'Sa Mạc Thủy Tinh', desc: 'Cồn cát gợn sóng, lấp lánh như mảnh chai vỡ. Thỉnh thoảng lại trồi lên một vòm đá bị vùi lấp, bên vũng nước soi bóng trời. Gió ngân lên như tiếng chuông nhỏ.' },
    en: { name: 'Glass Desert', desc: 'Rippled dunes glitter like broken bottle glass, and now and then a buried stone arch shows through, beside a pool that mirrors the sky. The wind here rings like small bells.' },
    ground: {
      base: '#dcc5c6', path: '#f3ebe6', accents: ['#b79fa6', '#a9c4d9', '#f7f0f2', '#8fb0c9'],
      paint: (g, w, h, rnd) => {
        for (let y = 0.6; y < h; y += 1.6) {  // sóng cát
          wave(g, w, y, 0.22, 9, y * 0.4, '#b79fa6', 0.16, 0.55);
          wave(g, w, y + 0.5, 0.18, 9, y * 0.4 + 0.6, '#f7f0f2', 0.12, 0.7);
        }
        for (let i = 0; i < 60; i++) {       // mảnh thủy tinh lấp lánh
          const x = R(rnd, -w / 2, w / 2), y = R(rnd, 0, h), s = R(rnd, 0.08, 0.2);
          g.fillStyle = pick(rnd, ['#a9c4d9', '#8fb0c9', '#ffffff']); g.globalAlpha = 0.8;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s * 0.4); g.lineTo(x + s * 0.2, y + s * 1.1); g.closePath(); g.fill();
        }
        g.globalAlpha = 1;
        dots(g, rnd, w, h, 160, ['#f7f0f2', '#ffffff'], 0.04, 0.09, 0.8);
      },
    },
    sky: '#eadde3', fog: '#e6d6dd', light: { intensity: 1.2, color: '#ffe7ea' },
    dress: [
      { piece: 'glassSpire', weight: 3, scaleRange: [0.9, 1.2], offset: [9, 14] },
      { piece: 'buriedArch', weight: 2, scaleRange: [0.9, 1.1], offset: [9, 13] },
      { piece: 'mirrorPool', weight: 2, scaleRange: [0.9, 1.2], offset: [7, 10] },
      { piece: 'glassCactus', weight: 2, scaleRange: [0.9, 1.1], offset: [8, 12] },
      { piece: 'buriedSword', weight: 2, scaleRange: [0.9, 1.1], offset: [5, 8] },
    ],
  },
  {
    key: 'ice',
    vi: { name: 'Núi Tuyết', desc: 'Đỉnh núi phủ tuyết, rặng thông oằn mình dưới băng. Bên trong những lều tuyết tròn vẫn ấm áp. Mặt băng có thể rạn ngay dưới chân, nên hãy bước chậm và nhìn cho kỹ.' },
    en: { name: 'Snowbound Peaks', desc: 'Snow-capped ridges, pines bowed under ice and round snow huts warm inside. The ice cracks underfoot, so step slowly and look carefully.' },
    ground: {
      base: '#dfeaf1', path: '#f7fbfd', accents: ['#9dbcd3', '#c4dbe9', '#ffffff', '#7fa6c2'],
      paint: (g, w, h, rnd) => {
        blots(g, rnd, w, h, 60, ['#cfe0ec', '#e8f2f8', '#c0d6e4'], 1.4, 3.6, 0.35);
        for (let i = 0; i < 14; i++) {       // vết nứt băng
          let x = R(rnd, -w / 2, w / 2), y = R(rnd, 0, h);
          g.strokeStyle = '#7fa6c2'; g.lineWidth = 0.07; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y);
          for (let s = 0; s < 6; s++) { x += R(rnd, -0.6, 0.6); y += R(rnd, 0.2, 0.7); g.lineTo(x, y); }
          g.stroke();
        }
        for (let i = 0; i < 40; i++) {       // gò tuyết
          g.fillStyle = '#ffffff'; g.globalAlpha = 0.7;
          g.beginPath(); g.ellipse(R(rnd, -w / 2, w / 2), R(rnd, 0, h), R(rnd, 1, 2.2), R(rnd, 0.3, 0.6), 0, Math.PI, 0, true); g.fill();
        }
        g.globalAlpha = 1;
        dots(g, rnd, w, h, 260, ['#ffffff', '#9dbcd3', '#c4dbe9'], 0.03, 0.08, 0.7);
      },
    },
    sky: '#dfe9f2', fog: '#d4e0ea', light: { intensity: 0.95, color: '#eaf6ff' },
    dress: [
      { piece: 'snowPine', weight: 3, scaleRange: [0.9, 1.2], offset: [9, 14] },
      { piece: 'iceSpire', weight: 2, scaleRange: [0.9, 1.2], offset: [8, 12] },
      { piece: 'iceHut', weight: 2, scaleRange: [0.9, 1.1], offset: [7, 11] },
      { piece: 'snowPeak', weight: 1, scaleRange: [1.0, 1.4], offset: [16, 24] },
      { piece: 'iceFloe', weight: 2, scaleRange: [0.9, 1.1], offset: [5, 8] },
    ],
  },
  {
    key: 'coast',
    vi: { name: 'Bờ Biển Tàn Tích', desc: 'Mỗi sớm, thủy triều lại lên liếm qua bãi cát vàng. Phía xa, một cổng đá đã chìm quá nửa. Con tàu đắm nằm nghiêng, san hô đỏ bám kín những cột đổ.' },
    en: { name: 'Ruined Coast', desc: 'Golden sand licked by the tide each morning, and beyond it a stone gate half sunk in the water. A shipwreck lies on its side, and red coral grows on the fallen pillars.' },
    ground: {
      base: '#e7d6a6', path: '#f2e8cf', accents: ['#d3bd86', '#5f9fb4', '#b9dbe0', '#f4fbfc'],
      paint: (g, w, h, rnd) => {
        g.fillStyle = '#5f9fb4'; g.globalAlpha = 0.8; g.fillRect(-26, 0, 11, h); g.globalAlpha = 1;   // biển bên trái, trong khung hình
        g.fillStyle = '#8fc6d2'; g.globalAlpha = 0.5; g.fillRect(-19, 0, 3, h); g.globalAlpha = 1;
        river(g, h, -15, 0.5, 0.7, [['#f4fbfc', 0.3]]);                                         // bọt mép biển
        for (let y = 0.7; y < h; y += 1.8) wave(g, w, y, 0.2, 6, y * 0.3, '#d3bd86', 0.12, 0.55);     // vân cát
        blots(g, rnd, w, h, 50, ['#d3bd86', '#eedba9'], 1.0, 2.8, 0.3);
        dots(g, rnd, w, h, 260, ['#b89d6a', '#c9ad78', '#f4eccb'], 0.03, 0.08, 0.8);                 // hạt cát
        for (let i = 0; i < 20; i++) { g.fillStyle = '#ffffff'; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(R(rnd, -w / 2 + 4, w / 2), R(rnd, 0, h), 0.25, 0.1, 0, 0, 7); g.fill(); }
        g.globalAlpha = 1;
      },
    },
    sky: '#bfe3ea', fog: '#cfe6e6', light: { intensity: 1.1, color: '#fff2cf' },
    dress: [
      { piece: 'palm', weight: 3, scaleRange: [0.9, 1.2], offset: [9, 14] },
      { piece: 'shipwreck', weight: 1, scaleRange: [0.9, 1.1], offset: [12, 16] },
      { piece: 'coral', weight: 2, scaleRange: [0.9, 1.2], offset: [6, 9] },
      { piece: 'sunkenPillar', weight: 2, scaleRange: [0.9, 1.1], offset: [8, 12] },
      { piece: 'seaStack', weight: 2, scaleRange: [1.0, 1.3], offset: [13, 18] },
    ],
  },
  {
    key: 'jungle',
    vi: { name: 'Rừng Rậm Đá Rêu', desc: 'Cây đa quấn rễ quanh ngôi đền đá. Lá to như chiếc ô, lan đỏ bám khắp nơi. Tiếng chim gần đến nỗi nghe như có ai đang gọi tên bạn.' },
    en: { name: 'Mossy Jungle', desc: 'Banyan trees wrap their roots around old stone temples, leaves as broad as umbrellas and red orchids cling everywhere. The bird calls sound so close that they seem to call your name.' },
    ground: {
      base: '#3e7450', path: '#b58d5e', accents: ['#2c5b3c', '#5fa465', '#2a4f3a', '#8c5d3a'],
      paint: (g, w, h, rnd) => {
        blots(g, rnd, w, h, 110, ['#2c5b3c', '#4f8a5a', '#2a4f3a'], 1.0, 3.2, 0.4);
        dots(g, rnd, w, h, 480, ['#2a4f3a', '#5fa465', '#78b874', '#244a34'], 0.06, 0.18, 0.8);   // lá
        strokes(g, rnd, w, h, 200, ['#1f4530', '#2e6b43'], 0.6, 0.06, Math.PI / 2 + 0.4, 0.7);     // dây leo
        dots(g, rnd, w, h, 60, ['#d8432f', '#f3a33a'], 0.04, 0.08, 0.9);                             // hoa
      },
    },
    sky: '#bcd3b0', fog: '#a9c59c', light: { intensity: 0.85, color: '#ffe6a6' },
    dress: [
      { piece: 'banyan', weight: 3, scaleRange: [0.9, 1.2], offset: [9, 14] },
      { piece: 'monstera', weight: 3, scaleRange: [0.9, 1.2], offset: [5, 8] },
      { piece: 'jungleTemple', weight: 2, scaleRange: [0.9, 1.1], offset: [11, 16] },
      { piece: 'orchidBush', weight: 2, scaleRange: [0.9, 1.2], offset: [6, 9] },
      { piece: 'stoneIdol', weight: 1, scaleRange: [0.9, 1.1], offset: [7, 10] },
    ],
  },
  {
    key: 'sky',
    vi: { name: 'Đảo Trời', desc: 'Những mảng đất lơ lửng trên mây, nối với nhau bằng cầu dây và những vòng đá phát sáng. Dưới chân chỉ có biển mây trắng xóa. Đừng nhìn xuống lâu.' },
    en: { name: 'Sky Isles', desc: 'Pieces of land hang above the clouds, linked by rope bridges and glowing stone rings. Below your feet there is only white cloud, so do not look down for too long.' },
    ground: {
      base: '#b9cfe9', path: '#f4efe4', accents: ['#eef4fc', '#9db7d8', '#d6e4f3', '#ffffff'],
      paint: (g, w, h, rnd) => {
        blots(g, rnd, w, h, 40, ['#d6e4f3', '#eef4fc', '#a6c0e0'], 2.0, 5.0, 0.4);     // mây
        for (let i = 0; i < 14; i++) { g.fillStyle = '#ffffff'; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(R(rnd, -w / 2, w / 2), R(rnd, 0, h), R(rnd, 3, 6), R(rnd, 0.9, 1.6), 0, 0, 7); g.fill(); }
        g.globalAlpha = 1;
        dots(g, rnd, w, h, 160, ['#ffffff', '#9db7d8'], 0.05, 0.12, 0.7);
        for (let y = 1.5; y < h; y += 4) wave(g, w, y, 0.3, 8, y, '#ffffff', 0.12, 0.6);
      },
    },
    sky: '#c9dcf2', fog: '#e9f1fa', light: { intensity: 1.2, color: '#fffaf0' },
    dress: [
      { piece: 'skyIsland', weight: 3, scaleRange: [0.9, 1.2], offset: [10, 15] },
      { piece: 'floatRing', weight: 2, scaleRange: [0.9, 1.1], offset: [9, 12] },
      { piece: 'cloudPuff', weight: 3, scaleRange: [0.9, 1.4], offset: [11, 18] },
      { piece: 'skyRock', weight: 2, scaleRange: [0.9, 1.2], offset: [6, 9] },
      { piece: 'ropeBridge', weight: 1, scaleRange: [1.0, 1.1], offset: [9, 12] },
    ],
  },
  {
    key: 'volcano',
    vi: { name: 'Núi Lửa', desc: 'Nền đá đen nứt toác những khe lửa đỏ. Tro xám phủ dày lên mấy lò rèn bỏ hoang. Ngọn núi vẫn thở nhè nhẹ, và mỗi tiếng rít lại làm mặt đất rùng mình.' },
    en: { name: 'Fire Mountain', desc: 'Black stone splits into red fissures of fire, with gray ash over abandoned forges. The mountain still breathes softly, and every hiss shakes the ground.' },
    ground: {
      base: '#3c322f', path: '#7b5f52', accents: ['#2b221f', '#d8562e', '#6e5d56', '#ff9a4a'],
      paint: (g, w, h, rnd) => {
        blots(g, rnd, w, h, 70, ['#2b221f', '#4a3d38', '#5a4a44'], 1.0, 3.0, 0.4);
        dots(g, rnd, w, h, 300, ['#6e5d56', '#7d6c63', '#55473f'], 0.04, 0.12, 0.7);      // tro
        for (let k = 0; k < 10; k++) {       // khe nứt dung nham
          let x = R(rnd, -w / 2, w / 2), y = R(rnd, 0, h);
          g.strokeStyle = '#d8562e'; g.lineWidth = 0.14; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y);
          for (let s = 0; s < 6; s++) { x += R(rnd, -0.8, 0.8); y += R(rnd, 0.3, 0.9); g.lineTo(x, y); }
          g.stroke();
          g.strokeStyle = '#ff9a4a'; g.lineWidth = 0.05; g.stroke();
        }
        strokes(g, rnd, w, h, 120, ['#1d1513', '#2b221f'], 0.6, 0.06, 0.2, 0.7);            // vết đá vỡ
      },
    },
    sky: '#3b2c2a', fog: '#4a3a36', light: { intensity: 0.9, color: '#ff9a4a' },
    dress: [
      { piece: 'obsidianSpire', weight: 3, scaleRange: [0.9, 1.2], offset: [9, 14] },
      { piece: 'ashTree', weight: 2, scaleRange: [0.9, 1.1], offset: [8, 12] },
      { piece: 'forgeHut', weight: 2, scaleRange: [0.9, 1.1], offset: [9, 13] },
      { piece: 'lavaPool', weight: 2, scaleRange: [0.9, 1.2], offset: [6, 9] },
      { piece: 'lavaRock', weight: 2, scaleRange: [0.9, 1.2], offset: [6, 10] },
    ],
  },
];

// ---- hình giấy của từng vùng (BIOME_PIECES[khóa] = { flat, make() -> [outline, paint] }) -----------------------
export const BIOME_PIECES = {
  // hills
  cottage: def(true, 4.2, 3.4, 'cottage', (g, ink) => {
    g.fillStyle = ink('#e9d7ac'); D.rect(g, -1.5, 0, 3.0, 1.55, 0.12);
    g.fillStyle = ink('#c9a86a', 'print'); for (let y = 0.25; y < 1.5; y += 0.42) D.rect(g, -1.5, y, 3.0, 0.05);
    g.fillStyle = ink('#b07a3e'); D.poly(g, [[-2.0, 1.45], [2.0, 1.45], [1.0, 2.75], [-1.0, 2.75]]);
    g.fillStyle = ink('#d19a58'); D.poly(g, [[-1.7, 1.5], [1.7, 1.5], [0.85, 2.25], [-0.85, 2.25]]);
    g.fillStyle = ink('#7a4a22', 'print'); for (let x = -1.7; x <= 1.7; x += 0.34) D.rect(g, x, 1.5, 0.04, 0.7);
    g.fillStyle = ink('#8a5a2c'); D.rect(g, 0.9, 2.4, 0.4, 0.9);
    g.fillStyle = ink('#2f6b8a'); D.ell(g, 0, 0.62, 0.42, 0.55);
    g.fillStyle = ink('#fff3d6'); D.ell(g, -0.95, 0.9, 0.22, 0.22); D.ell(g, 0.95, 0.9, 0.22, 0.22);
    g.fillStyle = ink('#e8604c', 'print'); for (const x of [-1.7, -1.3, 1.3, 1.7]) D.ell(g, x, 0.12, 0.09, 0.09);
  }),
  appleTree: def(false, 3.6, 4.2, 'apple tree', (g, ink) => {
    g.fillStyle = ink('#6b4a2b'); D.poly(g, [[-0.2, 0], [0.2, 0], [0.12, 1.9], [-0.12, 1.9]]);
    blobs(g, ink, '#4f8a3c', [[0, 2.8, 1.6, 1.1], [-1.0, 2.4, 1.0, 0.9], [1.0, 2.5, 1.05, 0.95], [0, 3.6, 1.2, 0.8]]);
    blobs(g, ink, '#6fae52', [[-0.4, 3.1, 0.45, 0.4], [0.5, 2.9, 0.42, 0.38], [-1.0, 2.7, 0.3, 0.27]]);
    g.fillStyle = ink('#d8432f', 'print'); for (const [x, y] of [[-0.9, 2.5], [0.7, 3.0], [0.2, 3.6], [-0.3, 2.4], [1.2, 2.3]]) D.ell(g, x, y, 0.13, 0.13);
  }),
  windmill: def(true, 3.6, 5.0, 'windmill', (g, ink) => {
    g.fillStyle = ink('#efe3c4'); D.poly(g, [[-0.8, 0], [0.8, 0], [0.5, 3.0], [-0.5, 3.0]]);
    g.fillStyle = ink('#b8462f'); D.poly(g, [[-0.7, 2.9], [0.7, 2.9], [0, 3.9]]);
    g.fillStyle = ink('#5a3a22'); D.rect(g, -0.22, 0, 0.44, 1.1, 0.1);
    g.save(); g.translate(0, 3.2);
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2 + 0.3); g.fillStyle = ink('#f7f0dc'); D.rect(g, -0.14, 0, 0.28, 1.6, 0.04); g.fillStyle = ink('#c9a86a', 'print'); D.rect(g, -0.14, 0.4, 0.28, 0.1); g.restore(); }
    g.restore();
    g.fillStyle = ink('#8a5a2c', 'print'); D.ell(g, 0, 3.2, 0.16, 0.16);
  }),
  picketFence: def(true, 5.2, 1.5, 'picket fence', (g, ink) => {
    g.fillStyle = ink('#f1e6cc'); D.rect(g, -2.6, 0.45, 5.2, 0.22, 0.05); D.rect(g, -2.6, 0.95, 5.2, 0.22, 0.05);
    for (let i = 0; i < 13; i++) { const x = -2.5 + i * 0.4; g.fillStyle = ink(i % 2 ? '#e0d1b0' : '#fff7e2'); D.poly(g, [[x, 0], [x + 0.26, 0], [x + 0.26, 1.1], [x + 0.13, 1.3], [x, 1.1]]); }
  }),
  flowerHill: def(true, 4.2, 1.6, 'flower hill', (g, ink) => {
    blobs(g, ink, '#8fbc5a', [[-0.9, 0.7, 2.1, 0.7], [1.0, 0.5, 1.6, 0.5]]);
    blobs(g, ink, '#a8cf70', [[-0.6, 1.0, 1.2, 0.45]]);
    g.fillStyle = ink('#f2d36b', 'print'); for (const [x, y] of [[-1.6, 0.6], [-0.4, 0.9], [0.5, 0.5], [1.4, 0.7], [-1.0, 1.1], [0.9, 0.9]]) D.ell(g, x, y, 0.1, 0.1);
    g.fillStyle = ink('#e7a9b0', 'print'); for (const [x, y] of [[-1.2, 0.35], [0.2, 0.7], [1.9, 0.4], [-0.2, 0.25]]) D.ell(g, x, y, 0.09, 0.09);
  }),

  // oldwood
  giantOak: def(false, 4.6, 6.0, 'giant oak', (g, ink) => {
    g.fillStyle = ink('#4a3322'); D.poly(g, [[-0.55, 0], [0.55, 0], [0.35, 3.0], [-0.35, 3.0]]);
    g.fillStyle = ink('#5a4030'); D.poly(g, [[0.2, 2.6], [0.9, 3.5], [0.75, 3.7], [0.1, 3.0]]); D.poly(g, [[-0.25, 2.8], [-1.0, 3.6], [-0.85, 3.8], [-0.1, 3.1]]);
    blobs(g, ink, '#2f5a2e', [[0, 4.7, 2.1, 1.0], [-1.4, 4.2, 1.2, 0.9], [1.5, 4.3, 1.2, 0.9], [0, 5.3, 1.5, 0.7]]);
    blobs(g, ink, '#4f7d3a', [[-0.6, 4.9, 1.0, 0.6], [0.9, 5.0, 0.9, 0.5], [-1.5, 4.5, 0.7, 0.5]]);
    g.fillStyle = ink('#7b9a55'); for (const x of [-1.9, -1.1, 1.2, 1.9]) D.poly(g, [[x - 0.08, 4.2], [x + 0.08, 4.2], [x + 0.04, 3.0], [x - 0.04, 3.0]]);
    g.fillStyle = ink('#8aa860', 'print'); for (const [x, y] of [[-0.9, 5.2], [0.3, 4.5], [1.2, 4.9]]) D.ell(g, x, y, 0.12, 0.12);
    g.fillStyle = ink('#1b2a1c', 'print'); D.ell(g, 0, 1.3, 0.24, 0.32);
  }),
  toadstools: def(true, 3.2, 1.5, 'toadstools', (g, ink) => {
    for (const [x, s, c] of [[-0.8, 1, '#c8452d'], [0.1, 0.75, '#e0743a'], [0.9, 0.6, '#d8432f']]) {
      g.fillStyle = ink('#f2e6cc'); D.rect(g, x - 0.12 * s, 0, 0.24 * s, 0.8 * s, 0.05);
      g.fillStyle = ink(c); D.ell(g, x, 0.8 * s, 0.55 * s, 0.42 * s);
      g.fillStyle = ink('#fff8ea', 'print'); for (const [dx, dy] of [[-0.2, 0.1], [0.15, 0.2], [0, 0.05]]) D.ell(g, x + dx * s, 0.8 * s + dy * s, 0.07 * s, 0.07 * s);
    }
  }),
  fern: def(false, 4.2, 2.6, 'fern', (g, ink) => {
    for (let k = 0; k < 7; k++) {
      const a = -1.1 + k * 0.37, L = 2.2 - Math.abs(k - 3) * 0.2;
      g.fillStyle = ink(k % 2 ? '#3f7a3a' : '#5a9a4a');
      D.poly(g, [[0, 0], [Math.sin(a + 0.25) * L * 0.5, Math.cos(a + 0.25) * L * 0.5], [Math.sin(a) * L, Math.cos(a) * L], [Math.sin(a - 0.25) * L * 0.5, Math.cos(a - 0.25) * L * 0.5]]);
    }
  }),
  mossLog: def(true, 5.2, 1.4, 'moss log', (g, ink) => {
    g.fillStyle = ink('#7a5238'); D.rect(g, -2.1, 0.15, 4.2, 1.1, 0.5);
    g.fillStyle = ink('#5a3a26'); D.ell(g, 2.1, 0.7, 0.5, 0.55);
    g.fillStyle = ink('#3a2616', 'print'); D.ell(g, 2.1, 0.7, 0.28, 0.3);
    g.fillStyle = ink('#7fa05a'); D.ell(g, -0.9, 1.25, 1.2, 0.2); D.ell(g, 0.8, 1.22, 0.9, 0.18);
    g.fillStyle = ink('#c98a3a', 'print'); for (const x of [-1.6, -0.2, 1.1]) D.ell(g, x, 0.6, 0.1, 0.1);
  }),
  hollowStump: def(true, 2.6, 2.4, 'hollow stump', (g, ink) => {
    g.fillStyle = ink('#6b4a2b'); D.rect(g, -1.1, 0, 2.2, 1.8, 0.25);
    g.fillStyle = ink('#a07a4a'); D.ell(g, 0, 1.8, 1.1, 0.42);
    g.fillStyle = ink('#3a2616', 'print'); D.ell(g, 0, 1.8, 0.6, 0.22);
    g.fillStyle = ink('#7fa05a'); D.ell(g, -0.8, 1.9, 0.3, 0.15);
  }, glowDot(0, 1.7, 0.25, '#ffd27a')),

  // windpeak
  prayerFlags: def(true, 4.6, 3.8, 'prayer flags', (g, ink) => {
    g.fillStyle = ink('#5a3a22'); D.rect(g, -1.9, 0, 0.14, 3.5); D.rect(g, 1.76, 0, 0.14, 3.5);
    g.fillStyle = ink('#3a2a1c', 'print'); D.rect(g, -1.85, 3.2, 3.7, 0.06);
    const cols = ['#c8452d', '#e8b33a', '#3f6fa6', '#f4efe2', '#4f8a3c'];
    for (let i = 0; i < 5; i++) { const x = -1.5 + i * 0.75, top = 3.25; g.fillStyle = ink(cols[i]); D.poly(g, [[x - 0.3, top], [x + 0.3, top], [x + 0.3, top - 0.9], [x, top - 1.1], [x - 0.3, top - 0.9]]); }
  }),
  brokenPillar: def(true, 2.2, 3.8, 'broken pillar', (g, ink) => {
    g.fillStyle = ink('#c9bfa6'); D.rect(g, -1.0, 0, 2.0, 0.5, 0.05); D.rect(g, -0.85, 0.5, 1.7, 0.3, 0.05);
    g.fillStyle = ink('#e6dcc4'); D.rect(g, -0.6, 0.8, 1.2, 2.6);
    g.fillStyle = ink('#a99f88', 'print'); for (let x = -0.4; x <= 0.6; x += 0.25) D.rect(g, x, 0.9, 0.05, 2.4);
    g.fillStyle = ink('#e6dcc4'); D.poly(g, [[-0.6, 3.4], [-0.3, 3.7], [0.05, 3.45], [0.4, 3.8], [0.6, 3.4]]);
  }),
  crag: def(true, 3.8, 3.2, 'crag', (g, ink) => {
    g.fillStyle = ink('#6d675d'); D.poly(g, [[-1.9, 0], [1.9, 0], [1.5, 1.3], [0.9, 2.8], [0.1, 3.1], [-0.8, 2.2], [-1.5, 1.4]]);
    g.fillStyle = ink('#948c7e'); D.poly(g, [[-0.2, 0.2], [1.8, 0], [1.4, 1.2], [0.6, 2.0], [0.2, 1.1]]);
    g.fillStyle = ink('#b6ad9a'); D.poly(g, [[-1.2, 1.5], [-0.3, 2.6], [0.2, 1.6], [-0.6, 1.2]]);
    g.fillStyle = ink('#4c463f', 'print'); D.poly(g, [[0.9, 0.2], [0.6, 0.9], [0.8, 1.2], [0.4, 0.6]]);
  }),
  windTree: def(false, 4.0, 4.2, 'wind tree', (g, ink) => {
    g.fillStyle = ink('#5b4636'); D.poly(g, [[-0.25, 0], [0.25, 0], [0.45, 1.6], [1.1, 2.6], [0.8, 2.8], [0.2, 2.1], [0.0, 2.9], [-0.3, 3.0], [0.05, 1.8], [-0.25, 0.8]]);
    blobs(g, ink, '#7f8f5a', [[1.2, 3.2, 0.9, 0.4, -0.2], [-0.2, 3.4, 0.8, 0.35, 0], [1.9, 2.8, 0.6, 0.3, 0]]);
    blobs(g, ink, '#a2b06e', [[0.8, 3.0, 0.7, 0.3, -0.2]]);
  }),
  statueBust: def(true, 2.0, 3.4, 'statue bust', (g, ink) => {
    g.fillStyle = ink('#b9b09a'); D.rect(g, -0.9, 0, 1.8, 0.8, 0.05);
    g.fillStyle = ink('#cfc6ae'); D.rect(g, -0.6, 0.8, 1.2, 0.7, 0.1);
    g.fillStyle = ink('#e6dcc6'); D.ell(g, 0, 2.3, 0.72, 0.9); D.rect(g, -0.25, 1.55, 0.5, 0.5, 0.1);
    g.fillStyle = ink('#8a8170'); D.poly(g, [[-0.7, 2.6], [-0.2, 3.1], [0.2, 2.9], [0.7, 3.2], [0.5, 2.5]]);
    g.fillStyle = ink('#5b5448', 'print'); D.ell(g, -0.25, 2.35, 0.08, 0.06); D.ell(g, 0.25, 2.35, 0.08, 0.06); D.poly(g, [[-0.05, 2.25], [0.05, 2.25], [0, 2.05]]);
  }),

  // mine
  crystals: def(false, 3.2, 3.8, 'crystals', (g, ink) => {
    for (const [x, h, w, c] of [[-0.9, 2.6, 0.36, '#5fd1c4'], [0.0, 3.6, 0.42, '#9b7fd6'], [0.9, 2.2, 0.32, '#7fe6d8']]) {
      g.fillStyle = ink(c); D.poly(g, [[x - w, 0], [x + w, 0], [x + w * 1.1, h * 0.45], [x, h], [x - w * 1.1, h * 0.45]]);
      g.fillStyle = ink('#e8fffb', 'print'); D.poly(g, [[x - w * 0.1, h * 0.2], [x + w * 0.5, h * 0.2], [x + w * 0.1, h * 0.85], [x - w * 0.5, h * 0.4]]);
    }
  }, (P) => P.glow((g) => { g.fillStyle = '#9ff5ea'; g.beginPath(); g.ellipse(0, 3.5, 0.2, 0.2, 0, 0, 7); g.fill(); })),
  mineCart: def(true, 3.2, 2.2, 'mine cart', (g, ink) => {
    g.fillStyle = ink('#7b6b5e'); D.rect(g, -1.5, 0.6, 3.0, 0.9, 0.1);
    g.fillStyle = ink('#4f4a52'); D.rect(g, -1.6, 1.4, 3.2, 0.25, 0.05);
    g.fillStyle = ink('#65c9c0'); for (const [x, y, r] of [[-0.7, 1.6, 0.35], [0.1, 1.7, 0.42], [0.8, 1.55, 0.3]]) D.ell(g, x, y, r, r * 0.8);
    g.fillStyle = ink('#2b2530'); D.ell(g, -0.95, 0.4, 0.36, 0.36); D.ell(g, 0.95, 0.4, 0.36, 0.36);
    g.fillStyle = ink('#8f8794', 'print'); D.rect(g, -1.5, 0.6, 3.0, 0.12);
  }),
  timberFrame: def(true, 3.4, 3.6, 'timber frame', (g, ink) => {
    g.fillStyle = ink('#6b4a2b'); D.rect(g, -1.5, 0, 0.42, 3.2, 0.05); D.rect(g, 1.08, 0, 0.42, 3.2, 0.05); D.rect(g, -1.7, 2.9, 3.4, 0.42, 0.08);
    g.fillStyle = ink('#5a3c22', 'print'); D.rect(g, -1.4, 0.6, 0.2, 0.08); D.rect(g, 1.2, 1.8, 0.2, 0.08);
    g.fillStyle = ink('#3e3a44'); D.rect(g, -0.02, 2.2, 0.04, 0.7); D.poly(g, [[-0.25, 1.7], [0.25, 1.7], [0.2, 2.3], [-0.2, 2.3]]);
  }, glowDot(0, 1.95, 0.22, '#ffd27a')),
  caveMouth: def(true, 4.4, 3.4, 'cave mouth', (g, ink) => {
    g.fillStyle = ink('#6e6876'); D.poly(g, [[-2.2, 0], [2.2, 0], [2.0, 1.8], [1.2, 3.1], [0, 3.4], [-1.2, 3.1], [-2.0, 1.8]]);
    g.fillStyle = ink('#8d8596'); D.poly(g, [[-1.9, 0.3], [-1.5, 2.1], [-0.8, 2.9], [0, 3.1], [-0.3, 2.2]]);
    g.fillStyle = ink('#1f1b26'); D.poly(g, [[-1.0, 0], [1.0, 0], [0.8, 1.5], [0, 2.1], [-0.8, 1.5]]);
    g.fillStyle = ink('#65c9c0', 'print'); D.ell(g, -0.6, 0.9, 0.08, 0.08); D.ell(g, 0.7, 1.4, 0.07, 0.07);
  }),
  oreRock: def(true, 2.4, 2.0, 'ore rock', (g, ink) => {
    g.fillStyle = ink('#59515f'); D.poly(g, [[-1.2, 0], [1.2, 0], [1.0, 1.3], [0.2, 1.9], [-0.9, 1.5]]);
    g.fillStyle = ink('#746b7b'); D.poly(g, [[-0.6, 0.3], [0.9, 0.1], [0.7, 0.9], [-0.3, 1.2]]);
    g.fillStyle = ink('#65c9c0'); D.poly(g, [[-0.5, 0.8], [-0.1, 1.0], [0.1, 1.4], [-0.3, 1.1]]); D.poly(g, [[0.3, 0.6], [0.7, 0.8], [0.5, 1.0]]);
  }, glowDot(-0.1, 1.1, 0.2, '#65c9c0')),

  // goldriver
  goldWillow: def(false, 5.4, 5.0, 'gold willow', (g, ink) => {
    g.fillStyle = ink('#6a4a2c'); D.poly(g, [[-0.3, 0], [0.3, 0], [0.2, 2.2], [0.5, 2.6], [0.3, 2.7], [0, 2.4], [-0.4, 2.7], [-0.5, 2.5], [-0.2, 2.1]]);
    blobs(g, ink, '#e0b04a', [[0, 3.8, 2.1, 1.2], [-1.3, 3.4, 1.2, 0.9], [1.3, 3.4, 1.2, 0.9]]);
    blobs(g, ink, '#f1cd6a', [[-0.5, 4.2, 1.0, 0.6]]);
    g.fillStyle = ink('#d69a36'); for (let i = 0; i < 9; i++) { const x = -2.0 + i * 0.5, b = 1.4 + (i % 3) * 0.4; D.poly(g, [[x - 0.05, 3.2], [x + 0.05, 3.2], [x + 0.08, b], [x - 0.02, b]]); }
    g.fillStyle = ink('#fbe08a', 'print'); for (const [x, y] of [[-1.6, 3.9], [0.4, 4.4], [1.6, 3.6], [-0.2, 3.3]]) D.ell(g, x, y, 0.1, 0.1);
  }),
  reeds: def(false, 2.8, 2.6, 'reeds', (g, ink) => {
    g.fillStyle = ink('#4f7a3a'); D.ell(g, 0, 0.3, 1.3, 0.3);   // gốc bụi: giữ hình cắt liền (nét mảnh dưới độ phân giải không vào hình)
    for (let i = 0; i < 7; i++) {
      const x = -1.1 + i * 0.37, h = 1.6 + (i * 0.37) % 0.9;
      g.fillStyle = ink(i % 2 ? '#7a9a4a' : '#5f8a3c'); D.poly(g, [[x - 0.09, 0.2], [x + 0.09, 0.2], [x + 0.05, h], [x - 0.05, h]]);
      g.fillStyle = ink('#7a4e2a'); D.rect(g, x - 0.12, h - 0.02, 0.24, 0.42, 0.1);
    }
  }),
  plankBridge: def(true, 5.6, 1.6, 'plank bridge', (g, ink) => {
    for (let i = 0; i < 11; i++) { g.fillStyle = ink(i % 2 ? '#a88058' : '#7d5c3d'); D.rect(g, -2.6 + i * 0.48, 0.5, 0.44, 0.4, 0.03); }
    g.fillStyle = ink('#5a3c22'); D.rect(g, -2.7, 0, 0.28, 1.5, 0.05); D.rect(g, 2.42, 0, 0.28, 1.5, 0.05); D.rect(g, -2.7, 1.2, 5.4, 0.14, 0.04);
  }),
  rowBoat: def(true, 4.2, 1.8, 'row boat', (g, ink) => {
    g.fillStyle = ink('#9a6a3a'); D.poly(g, [[-1.6, 0.9], [1.6, 0.9], [1.1, 0.1], [-1.0, 0.1]]);
    g.fillStyle = ink('#c9a06a'); D.rect(g, -1.5, 0.9, 3.0, 0.28, 0.05);
    g.fillStyle = ink('#6a4a2c', 'print'); for (let x = -1.1; x < 1.2; x += 0.55) D.rect(g, x, 0.2, 0.04, 0.7);
    g.save(); g.translate(0.4, 1.3); g.rotate(-0.35); g.fillStyle = ink('#e0d1b0'); D.rect(g, -1.8, -0.05, 3.4, 0.1, 0.05); g.restore();
  }),
  stepStones: def(true, 3.2, 0.9, 'step stones', (g, ink) => {
    for (const [x, y, r, c] of [[-1.1, 0.35, 0.5, '#b8ad9a'], [0.1, 0.5, 0.55, '#cfc5b0'], [1.2, 0.3, 0.42, '#a39a88']]) {
      g.fillStyle = ink(c); D.ell(g, x, y, r, r * 0.6);
      g.fillStyle = ink('#7d7463', 'print'); D.ell(g, x + 0.1, y - 0.05, r * 0.4, r * 0.22);
    }
  }),

  // fen
  stiltHut: def(true, 4.6, 4.9, 'stilt hut', (g, ink) => {
    g.fillStyle = ink('#5a3c22'); for (const x of [-1.6, -0.6, 0.5, 1.5]) D.rect(g, x - 0.08, 0, 0.16, 2.0, 0.03);
    g.fillStyle = ink('#8a6a44'); D.rect(g, -2.1, 1.9, 4.2, 0.28, 0.04);
    g.fillStyle = ink('#c9a86a'); D.rect(g, -1.7, 2.15, 3.4, 1.5, 0.08);
    g.fillStyle = ink('#6a4a2c', 'print'); for (let x = -1.6; x < 1.6; x += 0.4) D.rect(g, x, 2.2, 0.04, 1.4);
    g.fillStyle = ink('#7a5a3a'); D.poly(g, [[-2.1, 3.6], [2.1, 3.6], [0, 4.8]]);
    g.fillStyle = ink('#3a2a1c'); D.rect(g, -0.35, 2.15, 0.7, 1.0, 0.05);
    g.fillStyle = ink('#ffcf6a'); D.rect(g, -1.2, 2.8, 0.5, 0.45);
  }, (P) => P.glow((g) => { g.fillStyle = '#ffcf6a'; g.fillRect(-1.2, 2.8, 0.5, 0.45); })),
  cypress: def(false, 2.6, 4.7, 'cypress', (g, ink) => {
    g.fillStyle = ink('#4a3a2a'); D.rect(g, -0.1, 0, 0.2, 1.2, 0.03);
    g.fillStyle = ink('#3e5a40'); D.poly(g, [[-0.9, 1.0], [0.9, 1.0], [0.5, 3.2], [0.2, 4.6], [-0.2, 4.6], [-0.5, 3.2]]);
    g.fillStyle = ink('#56785a'); D.poly(g, [[-0.5, 1.2], [0.5, 1.2], [0.2, 3.0], [-0.1, 3.0]]);
    g.fillStyle = ink('#9aa592'); for (const x of [-0.8, -0.4, 0.2, 0.7]) D.poly(g, [[x - 0.05, 2.4], [x + 0.05, 2.4], [x + 0.02, 1.1], [x - 0.1, 1.1]]);
  }),
  lilyPads: def(true, 3.2, 1.2, 'lily pads', (g, ink) => {
    for (const [x, y, r] of [[-1.0, 0.5, 0.5], [0.2, 0.35, 0.42], [1.1, 0.75, 0.45], [-0.1, 0.95, 0.3]]) {
      g.fillStyle = ink('#5f9a4a'); D.ell(g, x, y, r, r * 0.7);
      g.fillStyle = ink('#2f5a3a', 'print'); D.poly(g, [[x, y], [x + r * 0.9, y + r * 0.2], [x + r * 0.9, y - r * 0.2]]);
    }
    g.fillStyle = ink('#f7b7c8'); D.ell(g, 0.2, 0.85, 0.14, 0.14);
  }),
  rootTangle: def(true, 3.4, 1.6, 'root tangle', (g, ink) => {
    g.fillStyle = ink('#5a3f2a');
    D.poly(g, [[-1.6, 0], [-1.2, 0], [-0.6, 0.9], [0.1, 0.2], [0.6, 1.1], [0.3, 1.2], [-0.4, 0.5], [-1.1, 0.4]]);
    D.poly(g, [[0.2, 0], [0.5, 0], [1.4, 0.6], [1.6, 0.9], [1.2, 0.8], [0.3, 0.3]]);
    D.poly(g, [[-0.2, 0], [0.05, 0], [0.2, 0.5], [0.0, 0.8], [-0.4, 0.3]]);
    g.fillStyle = ink('#7a5a3a', 'print'); for (const [x, y] of [[-1.0, 0.25], [0.9, 0.45]]) D.ell(g, x, y, 0.06, 0.06);
  }),
  bogLantern: def(false, 1.6, 3.6, 'bog lantern', (g, ink) => {
    g.fillStyle = ink('#4a3a2a'); D.rect(g, -0.08, 0, 0.16, 2.6, 0.03); D.rect(g, -0.1, 2.4, 0.8, 0.14, 0.04);
    g.fillStyle = ink('#3e3a44'); D.rect(g, 0.25, 1.6, 0.3, 0.5, 0.06);
  }, glowDot(0.4, 1.85, 0.22, '#bfffd8')),

  // glass
  glassSpire: def(false, 2.4, 5.2, 'glass spire', (g, ink) => {
    for (const [x, h, w, c] of [[-0.6, 3.8, 0.45, '#9fc7de'], [0.1, 5.0, 0.5, '#c9e4f2'], [0.8, 2.8, 0.4, '#8fb8d4']]) {
      g.fillStyle = ink(c); D.poly(g, [[x - w, 0], [x + w, 0], [x + w * 0.4, h * 0.8], [x, h], [x - w * 0.4, h * 0.8]]);
      g.fillStyle = ink('#ffffff', 'print'); D.poly(g, [[x - w * 0.3, h * 0.2], [x, h * 0.25], [x - w * 0.1, h * 0.7]]);
    }
  }),
  buriedArch: def(true, 4.4, 3.2, 'buried arch', (g, ink) => {
    g.fillStyle = ink('#d9c6a6'); D.rect(g, -1.9, 0, 0.6, 2.6, 0.05); D.rect(g, 1.3, 0, 0.6, 2.6, 0.05);
    g.fillStyle = ink('#e8d8b8'); D.rect(g, -2.1, 2.4, 4.2, 0.5, 0.08);
    g.fillStyle = ink('#e4cfc8'); D.ell(g, 0, 0.3, 2.4, 0.7);
  }),
  mirrorPool: def(true, 3.6, 1.4, 'mirror pool', (g, ink) => {
    g.fillStyle = ink('#e6d6d0'); D.ell(g, 0, 0.7, 1.8, 0.7);
    g.fillStyle = ink('#8fb0c9'); D.ell(g, 0, 0.7, 1.5, 0.5);
    g.fillStyle = ink('#f4fbff', 'print'); D.ell(g, -0.6, 0.9, 0.5, 0.06); D.ell(g, 0.5, 0.55, 0.35, 0.05);
  }),
  glassCactus: def(false, 2.6, 3.2, 'glass cactus', (g, ink) => {
    g.fillStyle = ink('#8fc0c8'); D.rect(g, -0.4, 0, 0.8, 3.0, 0.3);
    g.fillStyle = ink('#a9d4da'); D.rect(g, -1.0, 1.3, 0.6, 0.35, 0.15); D.rect(g, -1.0, 1.3, 0.35, 1.1, 0.15);
    g.fillStyle = ink('#a9d4da'); D.rect(g, 0.4, 0.9, 0.6, 0.35, 0.15); D.rect(g, 0.65, 0.9, 0.35, 1.4, 0.15);
    g.fillStyle = ink('#ffffff', 'print'); D.rect(g, -0.2, 0.3, 0.1, 2.2, 0.05);
  }),
  buriedSword: def(true, 1.4, 3.0, 'buried sword', (g, ink) => {
    g.fillStyle = ink('#c9e0ea'); D.poly(g, [[-0.12, 0.9], [0.12, 0.9], [0.1, 2.9], [0, 3.1], [-0.1, 2.9]]);
    g.fillStyle = ink('#7a6a5a'); D.rect(g, -0.45, 0.75, 0.9, 0.16, 0.05); D.rect(g, -0.08, 0, 0.16, 0.8, 0.05);
    g.fillStyle = ink('#e4cfc8'); D.ell(g, 0, 0.2, 0.9, 0.4);
  }),

  // ice
  snowPine: def(false, 3.2, 5.0, 'snow pine', (g, ink) => {
    g.fillStyle = ink('#4a6a5a'); D.rect(g, -0.1, 0, 0.2, 1.0, 0.03);
    for (let i = 0; i < 4; i++) {
      const y0 = 0.8 + i * 0.9, w = 1.5 - i * 0.28;
      g.fillStyle = ink(i % 2 ? '#2f5a4a' : '#3f6e58'); D.poly(g, [[-w, y0], [w, y0], [0, y0 + 1.4]]);
      g.fillStyle = ink('#f4f8fb'); D.poly(g, [[-w * 0.9, y0 + 0.3], [w * 0.9, y0 + 0.3], [w * 0.5, y0 + 0.5], [0.1, y0 + 0.4], [-w * 0.5, y0 + 0.55]]);
    }
  }),
  iceSpire: def(false, 2.4, 4.4, 'ice spire', (g, ink) => {
    for (const [x, h, w] of [[-0.5, 2.8, 0.4], [0.3, 4.2, 0.55], [0.9, 2.2, 0.35]]) {
      g.fillStyle = ink(x < 0 ? '#9fd3ea' : '#bfe6f5'); D.poly(g, [[x - w, 0], [x + w, 0], [x + w * 0.6, h * 0.7], [x, h], [x - w * 0.6, h * 0.7]]);
      g.fillStyle = ink('#2f78b8', 'print'); D.poly(g, [[x, 0.2], [x + w * 0.4, 0.2], [x, h * 0.6]]);
      g.fillStyle = ink('#ffffff', 'print'); D.poly(g, [[x - w * 0.3, h * 0.5], [x, h * 0.9], [x - w * 0.1, h * 0.55]]);
    }
  }),
  iceHut: def(true, 3.6, 2.6, 'ice hut', (g, ink) => {
    g.fillStyle = ink('#f4fbff'); D.poly(g, dome(1.8, 2.2));
    g.fillStyle = ink('#c4dbe9', 'print'); for (let k = 1; k < 4; k++) { const a = Math.PI * k / 4; D.rect(g, Math.cos(a) * 1.5 - 0.2, Math.sin(a) * 1.2, 0.4, 0.4, 0.05); }
    g.fillStyle = ink('#9dbcd3'); D.rect(g, -0.5, 0, 1.0, 0.9, 0.12);
    g.fillStyle = ink('#2f4a5e', 'print'); D.rect(g, -0.3, 0, 0.6, 0.7, 0.1);
  }),
  snowPeak: def(true, 7.0, 5.0, 'snow peak', (g, ink) => {
    g.fillStyle = ink('#8aa3b5'); D.poly(g, [[-3.5, 0], [3.5, 0], [0.9, 4.8], [0.3, 4.9], [-0.6, 4.6]]);
    g.fillStyle = ink('#a8c0d0'); D.poly(g, [[0.3, 0], [3.5, 0], [0.9, 4.8], [0.6, 2.4]]);
    g.fillStyle = ink('#f4f8fb'); D.poly(g, [[-0.6, 3.6], [0.1, 4.9], [0.6, 4.2], [0.9, 4.8], [1.2, 3.4], [0.5, 3.1], [-0.2, 3.0]]);
  }),
  iceFloe: def(true, 3.2, 1.2, 'ice floe', (g, ink) => {
    g.fillStyle = ink('#dff1fa'); D.poly(g, [[-1.5, 0.2], [-0.6, 0], [1.2, 0.1], [1.6, 0.6], [0.8, 1.1], [-0.9, 1.0]]);
    g.fillStyle = ink('#9dcbe0', 'print'); D.poly(g, [[-0.4, 0.3], [0.2, 0.7], [0.9, 0.3], [0.3, 0.55]]);
    g.fillStyle = ink('#7fa6c2', 'print'); D.rect(g, -0.5, 0.2, 0.04, 0.6); D.rect(g, 0.4, 0.1, 0.04, 0.5);
  }),

  // coast
  palm: def(false, 4.0, 4.6, 'palm', (g, ink) => {
    g.fillStyle = ink('#8a6a44'); D.poly(g, [[-0.2, 0], [0.2, 0], [0.4, 2.0], [0.2, 3.3], [-0.1, 3.3], [0.1, 2.0]]);
    g.fillStyle = ink('#6a4a2c', 'print'); for (let y = 0.4; y < 3.2; y += 0.45) D.rect(g, -0.15, y, 0.4, 0.04);
    const cx = 0.1, cy = 3.35;
    for (let k = 0; k < 7; k++) {
      const a = -2.6 + k * 0.6, L = 1.8 + (k % 2) * 0.3;
      g.fillStyle = ink(k % 2 ? '#4f8a3c' : '#6fa84e');
      D.poly(g, [[cx, cy], [cx + Math.cos(a + 0.2) * L * 0.5, cy + Math.sin(a + 0.2) * L * 0.5 + 0.1], [cx + Math.cos(a) * L, cy + Math.sin(a) * L * 0.7 + 0.25], [cx + Math.cos(a - 0.2) * L * 0.5, cy + Math.sin(a - 0.2) * L * 0.5 - 0.05]]);
    }
    g.fillStyle = ink('#6a4a2c'); D.ell(g, -0.1, 3.0, 0.16, 0.16); D.ell(g, 0.35, 3.05, 0.16, 0.16);
  }),
  shipwreck: def(true, 5.0, 2.8, 'shipwreck', (g, ink) => {
    g.fillStyle = ink('#7a4a2a'); D.poly(g, [[-2.4, 0.9], [2.2, 1.1], [1.9, 0.2], [-1.6, 0.1], [-2.0, 0.5]]);
    g.fillStyle = ink('#9a6a3a'); D.poly(g, [[-2.2, 0.9], [2.0, 1.1], [1.9, 1.3], [-2.1, 1.2]]);
    g.fillStyle = ink('#3a2616', 'print'); for (let x = -1.8; x < 2; x += 0.6) D.rect(g, x, 0.4, 0.05, 0.5);
    g.save(); g.translate(-0.4, 1.3); g.rotate(0.5); g.fillStyle = ink('#5a3a22'); D.rect(g, -0.08, 0, 0.16, 2.6, 0.03); g.restore();
    g.fillStyle = ink('#e6dcc6'); D.poly(g, [[-0.2, 2.2], [0.8, 2.1], [0.9, 1.4], [0.0, 1.6]]);
  }),
  coral: def(true, 2.6, 2.4, 'coral', (g, ink) => {
    g.fillStyle = ink('#c8452d'); D.rect(g, -0.12, 0, 0.24, 1.0, 0.1);
    blobs(g, ink, '#e0643a', [[-0.6, 1.4, 0.18, 0.55, 0.3], [0.5, 1.5, 0.18, 0.6, -0.3], [0, 1.9, 0.2, 0.45, 0]]);
    blobs(g, ink, '#f08a6a', [[-0.9, 2.1, 0.18, 0.18], [0.9, 2.2, 0.18, 0.2], [0.1, 2.4, 0.22, 0.22]]);
    g.fillStyle = ink('#fff2e2', 'print'); for (const [x, y] of [[-0.9, 2.1], [0.9, 2.2], [0.1, 2.4]]) D.ell(g, x, y, 0.05, 0.05);
  }),
  sunkenPillar: def(true, 1.8, 3.4, 'sunken pillar', (g, ink) => {
    g.fillStyle = ink('#d9cdb0'); D.rect(g, -0.7, 0.6, 1.4, 2.6);
    g.fillStyle = ink('#f2eadb'); D.poly(g, [[-0.8, 3.2], [-0.2, 3.4], [0.3, 3.1], [0.8, 3.3], [0.8, 3.2]]);
    g.fillStyle = ink('#bdb29a', 'print'); for (let x = -0.4; x < 0.6; x += 0.35) D.rect(g, x, 0.7, 0.04, 2.3);
    g.fillStyle = ink('#f4fbfc', 'print'); for (const [x, y] of [[-0.5, 1.0], [0.2, 0.9], [0.5, 1.8], [-0.2, 2.2]]) D.ell(g, x, y, 0.07, 0.07);
    g.fillStyle = ink('#5c9fb4'); D.rect(g, -0.9, 0, 1.8, 0.9, 0.05);
    g.fillStyle = ink('#f4fbfc', 'print'); for (let y = 0.25; y < 0.9; y += 0.3) D.rect(g, -0.8, y, 1.6, 0.03);
  }),
  seaStack: def(true, 3.4, 3.2, 'sea stack', (g, ink) => {
    g.fillStyle = ink('#f4fbfc'); D.ell(g, 0, 0.3, 1.7, 0.42);
    g.fillStyle = ink('#8a8070'); D.poly(g, [[-1.1, 0.3], [-0.8, 2.1], [-0.2, 3.0], [0.5, 2.8], [1.0, 1.9], [1.1, 0.3]]);
    g.fillStyle = ink('#a39a88'); D.poly(g, [[-0.2, 0.4], [-0.1, 2.6], [0.5, 2.8], [0.9, 1.6], [0.8, 0.4]]);
    g.fillStyle = ink('#5c5448', 'print'); D.poly(g, [[-0.6, 1.2], [-0.3, 1.9], [-0.1, 1.3]]);
  }),

  // jungle
  banyan: def(false, 5.2, 5.6, 'banyan', (g, ink) => {
    g.fillStyle = ink('#5a4430'); D.poly(g, [[-0.6, 0], [0.6, 0], [0.4, 3.0], [-0.4, 3.0]]);
    for (const x of [-1.2, -0.5, 0.6, 1.3]) { g.fillStyle = ink('#4a3822'); D.poly(g, [[x - 0.12, 3.2], [x + 0.12, 3.2], [x + 0.1, 0.4], [x - 0.1, 0.4]]); }
    blobs(g, ink, '#24502f', [[0, 4.6, 2.5, 1.0], [-1.8, 4.1, 1.2, 0.8], [1.8, 4.2, 1.3, 0.8], [0, 5.2, 1.6, 0.6]]);
    blobs(g, ink, '#3f7a4a', [[-0.8, 4.9, 1.0, 0.5], [1.0, 4.9, 0.9, 0.5]]);
    g.fillStyle = ink('#7fb874', 'print'); for (const [x, y] of [[-1.5, 4.6], [0.4, 5.1], [1.7, 4.4]]) D.ell(g, x, y, 0.14, 0.14);
  }),
  monstera: def(false, 3.2, 3.6, 'monstera', (g, ink) => {
    g.fillStyle = ink('#3a7a4a'); D.rect(g, -0.04, 0, 0.08, 1.5, 0.02);
    for (const [x, y, a, c] of [[-0.6, 2.0, -0.5, '#4f9a5a'], [0.6, 2.2, 0.5, '#2f7a4a'], [0, 2.8, 0, '#5fa868']]) {
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = ink(c); D.ell(g, 0, 0, 0.8, 1.2);
      g.fillStyle = ink('#1f4a2f', 'print'); for (let k = 0; k < 4; k++) D.ell(g, (k % 2 ? 0.35 : -0.3), -0.4 + k * 0.35, 0.12, 0.12);
      g.restore();
    }
  }),
  jungleTemple: def(true, 4.6, 3.4, 'jungle temple', (g, ink) => {
    g.fillStyle = ink('#9a8a6a'); D.rect(g, -2.2, 0, 4.4, 1.0, 0.05);
    g.fillStyle = ink('#a99a78'); D.rect(g, -1.7, 1.0, 3.4, 0.9, 0.05);
    g.fillStyle = ink('#b9a886'); D.rect(g, -1.1, 1.9, 2.2, 0.8, 0.05);
    g.fillStyle = ink('#1f1b16'); D.rect(g, -0.35, 1.0, 0.7, 0.9, 0.2);
    g.fillStyle = ink('#3f7a4a'); for (const x of [-2.0, -1.4, 1.6, 2.0]) D.poly(g, [[x - 0.05, 2.8], [x + 0.05, 2.8], [x + 0.1, 1.0], [x - 0.1, 1.0]]);
    g.fillStyle = ink('#6fa868', 'print'); D.ell(g, -1.2, 3.0, 0.5, 0.2);
  }),
  orchidBush: def(true, 2.8, 1.8, 'orchid bush', (g, ink) => {
    blobs(g, ink, '#3f7a4a', [[-0.8, 0.7, 0.9, 0.7], [0.8, 0.6, 1.0, 0.7], [0, 1.0, 0.9, 0.6]]);
    g.fillStyle = ink('#e8749a', 'print'); for (const [x, y] of [[-0.9, 1.2], [0.3, 1.3], [1.1, 0.9], [-0.3, 0.6]]) { D.ell(g, x, y, 0.13, 0.13); D.ell(g, x + 0.09, y + 0.06, 0.05, 0.05); }
  }),
  stoneIdol: def(true, 1.8, 3.2, 'stone idol', (g, ink) => {
    g.fillStyle = ink('#9a9080'); D.rect(g, -0.8, 0, 1.6, 0.5, 0.05);
    g.fillStyle = ink('#bdb29c'); D.rect(g, -0.6, 0.5, 1.2, 2.5, 0.15);
    g.fillStyle = ink('#a39a84', 'print'); D.rect(g, -0.6, 1.0, 1.2, 0.05); D.rect(g, -0.6, 2.0, 1.2, 0.05);
    g.fillStyle = ink('#2a2420', 'print'); D.poly(g, [[-0.45, 2.4], [-0.15, 2.5], [-0.25, 2.2]]); D.poly(g, [[0.45, 2.4], [0.15, 2.5], [0.25, 2.2]]);
    D.ell(g, -0.3, 1.8, 0.1, 0.1); D.ell(g, 0.3, 1.8, 0.1, 0.1);
  }),

  // sky
  skyIsland: def(true, 5.0, 4.2, 'sky island', (g, ink) => {
    g.fillStyle = ink('#6d5a4a'); D.poly(g, [[-2.4, 2.2], [2.4, 2.2], [1.2, 1.0], [0.3, 0.2], [-0.3, 0.2], [-1.2, 1.0]]);
    g.fillStyle = ink('#8f7a64', 'print'); D.poly(g, [[-1.6, 2.0], [-0.5, 1.2], [0.2, 1.5], [-0.8, 2.1]]);
    g.fillStyle = ink('#7fae55'); D.ell(g, 0, 2.5, 2.5, 0.75);
    g.fillStyle = ink('#5a3c22'); D.rect(g, 0.5, 2.9, 0.16, 0.9, 0.04);
    g.fillStyle = ink('#4f8a3c'); D.ell(g, 0.58, 3.7, 0.6, 0.55);
  }),
  floatRing: def(true, 3.2, 3.2, 'float ring', (g, ink) => {
    g.fillStyle = ink('#d9cdb0'); D.ell(g, 0, 1.6, 1.5, 1.5);
    g.fillStyle = ink('#b3a68a'); D.ell(g, 0, 1.45, 1.1, 1.1);
    g.fillStyle = ink('#65c9c0', 'print'); for (let a = 0; a < 6.28; a += 0.8) D.ell(g, Math.cos(a) * 1.3, 1.6 + Math.sin(a) * 1.3, 0.07, 0.07);
  }, (P) => P.glow((g) => { g.fillStyle = '#9ff5ea'; g.beginPath(); g.ellipse(0, 1.5, 0.4, 0.4, 0, 0, 7); g.fill(); })),
  cloudPuff: def(true, 5.2, 2.6, 'cloud puff', (g, ink) => {
    blobs(g, ink, '#e8eef6', [[-1.6, 0.9, 1.2, 0.9], [0.0, 1.1, 1.6, 1.1], [1.7, 0.8, 1.2, 0.85]]);
    g.fillStyle = ink('#c8d6e6', 'print'); D.ell(g, -0.2, 0.4, 3.0, 0.3);
  }),
  skyRock: def(true, 2.2, 2.2, 'sky rock', (g, ink) => {
    g.fillStyle = ink('#7a6a5a'); D.poly(g, [[-1.0, 1.2], [1.0, 1.2], [0.5, 0.3], [0.0, 0.0], [-0.5, 0.3]]);
    g.fillStyle = ink('#9a8a78'); D.poly(g, [[-0.9, 1.2], [1.0, 1.2], [0.3, 0.5], [-0.3, 0.9]]);
    g.fillStyle = ink('#7fae55'); D.ell(g, 0, 1.55, 1.0, 0.45);
  }),
  ropeBridge: def(true, 5.6, 2.2, 'rope bridge', (g, ink) => {
    g.fillStyle = ink('#5a3c22'); D.rect(g, -2.8, 0, 0.26, 2.0, 0.04); D.rect(g, 2.54, 0, 0.26, 2.0, 0.04);
    g.fillStyle = ink('#c9a06a'); for (let i = 0; i < 9; i++) { const x = -2.5 + i * 0.6, sag = Math.sin((i + 0.5) / 9 * Math.PI) * 0.4; D.rect(g, x, 0.4 - sag * 0.5, 0.5, 0.2, 0.03); }
    g.fillStyle = ink('#8a6a44', 'print'); for (let i = 0; i < 9; i++) { const x = -2.5 + i * 0.6; D.rect(g, x, 1.1 + (i % 2) * 0.1, 0.02, 0.4); }
    g.fillStyle = ink('#8a6a44'); D.rect(g, -2.6, 1.3, 5.2, 0.08, 0.03);
  }),

  // volcano
  obsidianSpire: def(false, 2.6, 5.4, 'obsidian spire', (g, ink) => {
    g.fillStyle = ink('#241d1c'); D.poly(g, [[-1.0, 0], [1.0, 0], [0.5, 3.4], [0.2, 5.2], [-0.2, 5.2], [-0.5, 3.4]]);
    g.fillStyle = ink('#3b302d'); D.poly(g, [[0.2, 0.2], [1.0, 0], [0.5, 3.4], [0.3, 2.0]]);
    g.fillStyle = ink('#2b2220', 'print'); D.poly(g, [[-0.6, 3.6], [-0.1, 4.6], [0.1, 3.5]]);
  }, (P) => P.glow((g) => { g.fillStyle = '#ff7a2a'; g.beginPath(); g.moveTo(-0.3, 1.2); g.lineTo(0.1, 2.0); g.lineTo(-0.1, 3.0); g.lineTo(0.25, 3.8); g.lineTo(0.1, 4.2); g.lineTo(0.15, 1.0); g.closePath(); g.fill(); })),
  ashTree: def(false, 3.4, 4.2, 'ash tree', (g, ink) => {
    g.fillStyle = ink('#3a3230'); D.poly(g, [[-0.25, 0], [0.25, 0], [0.12, 2.2], [0.8, 3.4], [0.6, 3.6], [0.0, 2.6], [-0.4, 3.9], [-0.6, 3.7], [-0.15, 2.1]]);
    g.fillStyle = ink('#5a4e4a'); D.poly(g, [[0.3, 2.5], [1.2, 3.3], [1.05, 3.5], [0.3, 2.9]]);
    g.fillStyle = ink('#6e625e', 'print'); D.poly(g, [[-0.1, 0.5], [0.1, 0.5], [0.05, 1.5], [-0.05, 1.5]]);
  }),
  forgeHut: def(true, 3.6, 3.4, 'forge hut', (g, ink) => {
    g.fillStyle = ink('#5a4a44'); D.rect(g, -1.6, 0, 3.2, 2.0, 0.08);
    g.fillStyle = ink('#3a302c'); D.poly(g, [[-1.9, 1.9], [1.9, 1.9], [0, 2.9]]);
    g.fillStyle = ink('#3a302c'); D.rect(g, 0.9, 2.4, 0.4, 1.0, 0.05);
    g.fillStyle = ink('#2a2220'); D.rect(g, -0.5, 0, 1.0, 1.2, 0.1);
    g.fillStyle = ink('#6e625e', 'print'); for (let y = 0.3; y < 2.0; y += 0.45) D.rect(g, -1.6, y, 3.2, 0.04);
    g.fillStyle = ink('#8a7a72'); D.ell(g, 1.1, 3.6, 0.4, 0.3);
  }, (P) => P.glow((g) => { g.fillStyle = '#ff9a3a'; g.fillRect(-0.4, 0.1, 0.8, 0.9); })),
  lavaPool: def(true, 3.2, 1.2, 'lava pool', (g, ink) => {
    g.fillStyle = ink('#2b221f'); D.ell(g, 0, 0.6, 1.5, 0.6);
    g.fillStyle = ink('#d8562e'); D.ell(g, 0, 0.6, 1.1, 0.4);
    g.fillStyle = ink('#ffb36a', 'print'); D.ell(g, -0.3, 0.7, 0.4, 0.14);
  }),
  lavaRock: def(true, 2.6, 2.2, 'lava rock', (g, ink) => {
    g.fillStyle = ink('#2b221f'); D.poly(g, [[-1.2, 0], [1.2, 0], [1.0, 1.3], [0.2, 2.0], [-0.9, 1.5]]);
    g.fillStyle = ink('#4a3d38'); D.poly(g, [[-0.6, 0.3], [0.9, 0.2], [0.7, 0.9], [-0.3, 1.2]]);
    g.fillStyle = ink('#ff9a4a'); D.poly(g, [[-0.5, 0.6], [0.0, 0.9], [0.2, 1.4], [-0.1, 1.0]]);
    g.fillStyle = ink('#ff9a4a'); D.poly(g, [[0.5, 0.4], [0.8, 0.6], [0.6, 0.7]]);
  }, glowDot(0.0, 1.0, 0.25, '#ff7a2a')),
};

/** Chọn cảnh vật ngẫu nhiên có trọng số của một vùng. */
export function pickDress(biome, rnd) {
  const total = biome.dress.reduce((s, d) => s + d.weight, 0);
  let t = rnd() * total;
  for (const d of biome.dress) { t -= d.weight; if (t <= 0) return d; }
  return biome.dress[biome.dress.length - 1];
}

/** Vẽ nền một vùng vào một band của bàn. g đã biến đổi như world._buildGround; (x0, y0) là góc gần-trái của band
 *  trong hệ đó, w là bề rộng, h là chiều sâu (y tăng về phía xa). Nền đổ màu base, paint vẽ họa tiết, rồi cắt. */
export function paintBiomeGround(g, biome, x0, y0, w, h, rnd) {
  g.save();
  g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.translate(x0 + w / 2, y0);
  g.fillStyle = biome.ground.base; g.fillRect(-w / 2, 0, w, h);
  biome.ground.paint(g, w, h, rnd);
  g.restore();
}

/** Dựng một cảnh vật của vùng thành hinge (giống World._buildChapter): gọi world.card/world.cross, trả về hinge
 *  đã ẩn (h.group.visible = false), world tự đặt vị trí, thêm vào scene và đẩy vào hinges/dressing. */
export function buildDressPiece(world, pieceKey, rnd, { at = null, yaw = 0, scale = 1, seed = null, size = null } = {}) {
  const spec = BIOME_PIECES[pieceKey];
  if (!spec) return null;
  const [pts, paint] = spec.make();
  const sd = seed ?? Math.floor(rnd() * 1e6);
  const m = spec.flat ? world.card(pts, paint, { back: 'kraft', seed: sd }) : world.cross(pts, paint, { seed: sd, angle: 70 });
  m.scale.setScalar(scale);
  const pos = at ?? new THREE.Vector3();
  const h = hinge(m, { at: new THREE.Vector3(pos.x, 0, pos.z), yaw, open: 0, size: size ?? Math.min(1, 0.3 + scale * 0.15) });
  h.update(0); h.group.visible = false;
  return h;
}

/** Chọn n vùng khác nhau theo rnd (không lặp), dùng khi world muốn xáo thứ tự vùng theo hạt giống. */
export function pickBiomes(rnd, n) {
  const pool = BIOMES.slice();
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}

export const BIOME_KEYS = BIOMES.map((b) => b.key);
