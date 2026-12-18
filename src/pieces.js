// Original papercraft pieces for this game, drawn with the papercraft kit (xikhar/papercraft, MIT).
// Every factory returns [outline, paint] in shape units (base on y = 0, x centred), ready for makeCard / crossCard.
import * as P2 from 'papercraft/lib/paperkit-2d.js';

const D = P2.draw2;
const sh = P2.shade;
const RES = 34;                                   // trace resolution: plenty for cards a few units tall
const piece = (draw, w, h, name, extra) => {
  const [pts, paint] = P2.drawnPiece(draw, { w, h, res: RES, name });
  return [pts, extra ? (P) => { paint(P); extra(P); } : paint];
};

// ---- region dressing ------------------------------------------------------------------------------------------
export function roundTree(r, { leaf = '#5f8f3a', trunk = '#6b4a2b', h = 3.4 } = {}) {
  const rx = h * 0.34, cy = h * 0.62;
  const pts = P2.shape.radial(r, { cx: 0, cy, rx, ry: h * 0.36, lobes: 7, depth: 0.16, stalk: { w: h * 0.12, base: 0 } });
  return [pts, (P) => {
    P.gradient(sh(leaf, 0.12), sh(leaf, -0.12), 0.4);
    P.layer((g) => { g.fillStyle = trunk; g.fillRect(-h * 0.06, 0, h * 0.12, cy - h * 0.2); }, trunk, { lip: 0.6 });
    P.marks('leaf', { color: sh(leaf, -0.28), alpha: 0.55, size: 0.12, density: 0.9 });
    P.marks('dab', { color: sh(leaf, 0.3), alpha: 0.35, size: 0.06, density: 0.5 });
    P.innerShade(sh(leaf, -0.6), { alpha: 0.3, blurPx: 6 });
  }];
}
export function pine(r, { leaf = '#3f6b45', trunk = '#5a3d26', h = 4.2 } = {}) {
  const tiers = 4;
  return piece((g, ink) => {
    g.fillStyle = ink(trunk); D.rect(g, -h * 0.05, 0, h * 0.1, h * 0.3);
    for (let i = 0; i < tiers; i++) {
      const y0 = h * (0.18 + i * 0.19), w = h * (0.42 - i * 0.08);
      g.fillStyle = ink(sh(leaf, 0.08 * i - 0.1)); D.poly(g, [[-w, y0], [w, y0], [0, y0 + h * 0.36]]);
    }
  }, h * 0.9, h * 1.14, 'pine');
}
export function goldTree(r, { h = 6.2 } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink('#e9e2cf'); D.poly(g, [[-0.22, 0], [0.22, 0], [0.12, h * 0.7], [-0.12, h * 0.7]]);
    g.fillStyle = ink('#d4cdb9', 'print'); D.rect(g, -0.05, 0.2, 0.04, h * 0.6);
    g.fillStyle = ink('#d9a63a'); D.ell(g, 0, h * 0.72, h * 0.24, h * 0.2);
    g.fillStyle = ink('#efc65a'); D.ell(g, -h * 0.07, h * 0.8, h * 0.15, h * 0.13); D.ell(g, h * 0.1, h * 0.66, h * 0.14, h * 0.11);
  }, h * 0.55, h * 0.95, 'mallorn');
}
export function bush(r, { col = '#6f9a45', w = 2.6 } = {}) {
  const pts = P2.roughen(P2.shape.mound(r, { w, h: w * 0.45, lobes: 6, depth: 0.2 }), r);
  return [pts, (P) => { P.gradient(sh(col, 0.12), sh(col, -0.15), 0.5); P.marks('scallop', { color: sh(col, -0.3), alpha: 0.4, size: 0.14 }); P.marks('dot', { color: '#f3d36b', alpha: 0.6, size: 0.04, density: 0.3 }); }];
}
export function hillDoor(r, { col = '#7fae4c', door = '#2f6b8a', w = 5 } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink(col); D.ell(g, 0, 0, w / 2, w * 0.34);
    g.fillStyle = ink(sh(col, 0.15), 'print'); D.ell(g, -w * 0.12, w * 0.2, w * 0.18, w * 0.07);
    g.fillStyle = ink('#b88a4a'); D.ell(g, 0, 0, w * 0.16, w * 0.16);
    g.fillStyle = ink(door); D.ell(g, 0, 0, w * 0.12, w * 0.12);
    g.fillStyle = ink('#e8c25a', 'print'); D.ell(g, 0, w * 0.05, w * 0.012, w * 0.012);
    g.fillStyle = ink('#f3e6c8'); D.ell(g, w * 0.3, w * 0.1, w * 0.06, w * 0.05);
    g.fillStyle = ink('#3a2a18', 'print'); D.rect(g, w * 0.296, w * 0.06, w * 0.008, w * 0.08); D.rect(g, w * 0.25, w * 0.096, w * 0.1, w * 0.008);
  }, w * 1.02, w * 0.38, 'hill door');
}
export function peak(r, { col = '#8a8a90', snow = '#f4f1ea', w = 6, h = 6, lean = 0.1 } = {}) {
  const pts = P2.roughen([[-w / 2, 0], [w / 2, 0], [w * (0.06 + lean), h], [w * (lean - 0.04), h * 0.97]], r);
  return [pts, (P) => {
    const { box } = P; P.gradient(sh(col, 0.15), sh(col, -0.12), 0.6); P.felt(0.5);
    P.layer((g) => { g.fillStyle = sh(col, -0.22); g.beginPath(); g.moveTo(box.x0 + box.w * (0.55 + lean), box.y1); g.lineTo(box.x1, box.y0); g.lineTo(box.x0 + box.w * 0.5, box.y0); g.closePath(); g.fill(); }, sh(col, -0.22), { lip: 0.6 });
    if (snow) P.layer((g) => { g.fillStyle = snow; g.beginPath(); g.moveTo(w * (0.06 + lean) - w * 0.2, h * 0.7); g.lineTo(w * (0.06 + lean), h * 1.02); g.lineTo(w * (0.06 + lean) + w * 0.2, h * 0.66); g.lineTo(w * lean, h * 0.74); g.closePath(); g.fill(); }, snow, { lip: 0.8 });
    P.marks('tick', { color: sh(col, -0.4), alpha: 0.3, size: 0.05, angle: 0.9 });
  }];
}
export function rocks(r, { col = '#6c5a52', w = 3, h = 2.4 } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink(sh(col, -0.08)); D.poly(g, [[-w / 2, 0], [-w * 0.1, h], [w * 0.05, h * 0.55], [w * 0.2, 0]]);
    g.fillStyle = ink(col); D.poly(g, [[-w * 0.15, 0], [w * 0.22, h * 0.8], [w * 0.34, h * 0.4], [w / 2, 0]]);
    g.fillStyle = ink(sh(col, 0.15), 'print'); D.poly(g, [[-w * 0.08, h * 0.2], [w * 0.2, h * 0.7], [w * 0.16, h * 0.3]]);
  }, w, h, 'rocks');
}
export function tower(r, { stone = '#e8e2d2', roof = '#3d5b8a', w = 1.6, h = 6, glow = '#ffd27a' } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink(stone); D.rect(g, -w / 2, 0, w, h * 0.78);
    g.fillStyle = ink(roof); D.poly(g, [[-w * 0.62, h * 0.76], [w * 0.62, h * 0.76], [0, h]]);
    g.fillStyle = ink(sh(stone, -0.12), 'print'); for (let y = 0.4; y < h * 0.7; y += 0.6) D.rect(g, -w / 2, y, w, 0.04);
  }, w * 1.3, h * 1.02, 'tower', (P) => P.glow((g) => { g.fillStyle = glow; for (const y of [h * 0.35, h * 0.55]) { g.beginPath(); g.ellipse(0, y, w * 0.12, w * 0.18, 0, 0, Math.PI * 2); g.fill(); } }));
}
export function whiteCity(r, { h = 7 } = {}) {
  return piece((g, ink) => {
    const tiers = 4;
    for (let i = 0; i < tiers; i++) { const w = 7 - i * 1.4; g.fillStyle = ink(sh('#efeadb', -0.05 * i)); D.rect(g, -w / 2, i * 1.2, w, 1.3); }
    g.fillStyle = ink('#f7f3e8'); D.rect(g, -0.3, 4.6, 0.6, h - 4.6); D.poly(g, [[-0.45, h - 0.4], [0.45, h - 0.4], [0, h + 0.3]]);
    g.fillStyle = ink('#9a9484', 'print'); for (let i = 0; i < 4; i++) for (let x = -3 + i * 0.7; x < 3 - i * 0.7; x += 0.7) D.rect(g, x, i * 1.2 + 0.5, 0.18, 0.3);
  }, 7.2, h + 0.4, 'white city');
}
export function grassTuft(r, { col = '#c9b35a', h = 1.2 } = {}) {
  const pts = P2.shape.radial(r, { cx: 0, cy: h * 0.45, rx: h * 0.55, ry: h * 0.5, lobes: 9, depth: 0.5, spiky: true, stalk: { w: h * 0.5, base: 0 } });
  return [pts, (P) => { P.gradient(sh(col, 0.15), sh(col, -0.2), 0.3); P.marks('tick', { color: sh(col, -0.35), alpha: 0.5, size: 0.08, angle: 1.4 }); }];
}
export function deadTree(r, { col = '#4a3a34', h = 3.6 } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink(col);
    D.poly(g, [[-0.25, 0], [0.25, 0], [0.12, h * 0.75], [-0.1, h * 0.75]]);
    D.poly(g, [[-0.1, h * 0.38], [0.15, h * 0.52], [h * 0.33, h * 0.82], [h * 0.27, h * 0.87], [-0.05, h * 0.5]]);
    D.poly(g, [[0.1, h * 0.52], [-0.15, h * 0.66], [-h * 0.31, h * 0.95], [-h * 0.24, h * 0.99], [0.05, h * 0.62]]);
    D.poly(g, [[-0.12, h * 0.68], [0.12, h * 0.68], [0.18, h], [0.1, h], [-0.05, h * 0.78]]);
  }, h * 0.75, h * 1.02, 'dead tree');
}
export function ruinArch(r, { stone = '#b9ad94', w = 4, h = 3.6 } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink(stone); D.rect(g, -w / 2, 0, w * 0.25, h); D.rect(g, w * 0.25, 0, w * 0.25, h * 0.84);
    D.rect(g, -w / 2, h * 0.78, w, h * 0.22);
    g.fillStyle = ink(sh(stone, -0.2), 'print'); for (let y = 0.4; y < h; y += 0.5) D.rect(g, -w / 2, y, w * 0.25, 0.04);
  }, w, h, 'ruin');
}
export function volcano(r, { w = 9, h = 6 } = {}) {
  const pts = P2.roughen([[-w / 2, 0], [w / 2, 0], [w * 0.14, h], [-w * 0.12, h]], r);
  return [pts, (P) => {
    P.gradient('#5a3a32', '#2e1d1a', 0.4); P.felt(0.6);
    P.layer((g) => { g.fillStyle = '#c8452d'; g.beginPath(); g.moveTo(-w * 0.02, h); g.lineTo(w * 0.04, h); g.lineTo(w * 0.12, h * 0.4); g.lineTo(w * 0.05, h * 0.55); g.closePath(); g.fill(); }, '#c8452d', { lip: 0.5 });
    P.glow((g) => { g.fillStyle = '#ff8a3a'; g.fillRect(-w * 0.12, h * 0.92, w * 0.26, h * 0.08); g.beginPath(); g.moveTo(-w * 0.02, h); g.lineTo(w * 0.04, h); g.lineTo(w * 0.1, h * 0.5); g.closePath(); g.fill(); });
    P.marks('hatch', { color: '#1a0f0c', alpha: 0.3, size: 0.06 });
  }];
}
export function darkTower(r, { h = 9 } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink('#2a2226'); D.poly(g, [[-1.2, 0], [1.2, 0], [0.7, h * 0.85], [-0.7, h * 0.85]]);
    D.poly(g, [[-0.7, h * 0.8], [-0.2, h * 0.8], [-0.55, h]]); D.poly(g, [[0.2, h * 0.8], [0.7, h * 0.8], [0.55, h]]);
    g.fillStyle = ink('#3b3035', 'print'); for (let y = 1; y < h * 0.8; y += 0.9) D.rect(g, -1, y, 2, 0.06);
  }, 2.6, h + 0.1, 'dark tower', (P) => P.glow((g) => { g.fillStyle = '#ff7a2a'; g.beginPath(); g.ellipse(0, h * 0.86, 0.45, 0.22, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2a0a04'; g.beginPath(); g.ellipse(0, h * 0.86, 0.07, 0.2, 0, 0, Math.PI * 2); g.fill(); }));
}
export function hall(r, { roof = '#d9a33a', wall = '#9a6a3a', w = 6, h = 3.6 } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink(wall); D.rect(g, -w / 2, 0, w, h * 0.5);
    g.fillStyle = ink(roof); D.poly(g, [[-w * 0.58, h * 0.48], [w * 0.58, h * 0.48], [w * 0.2, h], [-w * 0.2, h]]);
    g.fillStyle = ink('#5a3a1f'); D.rect(g, -w * 0.1, 0, w * 0.2, h * 0.36);
    g.fillStyle = ink(sh(roof, -0.25), 'print'); for (let x = -w * 0.5; x < w * 0.5; x += 0.45) D.rect(g, x, h * 0.52, 0.06, h * 0.34);
    g.fillStyle = ink('#f3e6c8'); D.poly(g, [[-w * 0.24, h], [-w * 0.2, h], [-w * 0.3, h * 1.18], [-w * 0.33, h * 1.15]]); D.poly(g, [[w * 0.2, h], [w * 0.24, h], [w * 0.33, h * 1.15], [w * 0.3, h * 1.18]]);
  }, w * 1.2, h * 1.2, 'hall');
}
export function inn(r, { w = 5, h = 4.4 } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink('#c9b48a'); D.rect(g, -w / 2, 0, w, h * 0.6);
    g.fillStyle = ink('#7a4a32'); D.poly(g, [[-w * 0.56, h * 0.58], [w * 0.56, h * 0.58], [0, h]]);
    g.fillStyle = ink('#6b4a2b', 'print'); D.rect(g, -w / 2, h * 0.3, w, 0.08); D.rect(g, -w * 0.3, 0, 0.08, h * 0.6); D.rect(g, w * 0.3, 0, 0.08, h * 0.6);
    g.fillStyle = ink('#4a2f1c'); D.rect(g, -0.4, 0, 0.8, h * 0.32, 0.3);
    g.fillStyle = ink('#e8d6a8'); D.rect(g, w * 0.32, h * 0.32, 0.9, 0.6, 0.06);
  }, w * 1.15, h, 'inn', (P) => P.glow((g) => { g.fillStyle = '#ffcf6a'; g.fillRect(-w * 0.42, h * 0.38, 0.5, 0.5); g.fillRect(w * 0.12, h * 0.38, 0.5, 0.5); }));
}
export function cloud(r, { w = 6, h = 2.6, col = '#e6e3dc' } = {}) {
  const pts = P2.shape.cloud(r, { w, h, puffs: 5 });
  return [pts, (P) => { P.gradient(sh(col, 0.06), sh(col, -0.1), 0.2); P.marks('scallop', { color: sh(col, -0.14), alpha: 0.35, size: 0.16 }); P.innerShade('#7a8090', { alpha: 0.25, blurPx: 8 }); }];
}
export function waterfall(r, { h = 5 } = {}) {
  return piece((g, ink) => {
    g.fillStyle = ink('#8a8a7a'); D.rect(g, -1.8, 0, 3.6, h * 0.25); D.poly(g, [[-1.8, 0], [-1.1, 0], [-1.2, h], [-1.8, h * 0.9]]); D.poly(g, [[1.1, 0], [1.8, 0], [1.8, h * 0.95], [1.2, h]]);
    g.fillStyle = ink('#9fd0e0'); D.rect(g, -1.15, h * 0.2, 2.3, h * 0.8);
    g.fillStyle = ink('#e8f6fa', 'print'); for (let x = -1; x < 1.1; x += 0.34) D.rect(g, x, h * 0.25, 0.08, h * 0.7);
  }, 3.8, h * 1.02, 'falls');
}

// ---- pawns and creatures --------------------------------------------------------------------------------------
export function wanderer(color) {
  return piece((g, ink) => {
    g.fillStyle = ink('#4a2f1c'); D.rect(g, -0.28, 0, 0.22, 0.2, 0.08); D.rect(g, 0.06, 0, 0.22, 0.2, 0.08);
    g.fillStyle = ink(color); D.poly(g, [[-0.55, 0.12], [0.55, 0.12], [0.36, 1.25], [0, 1.78], [-0.36, 1.25]]);
    g.fillStyle = ink('#f1d9b8'); D.ell(g, 0, 1.28, 0.2, 0.22);
    g.fillStyle = ink(sh(color, -0.25)); D.poly(g, [[-0.3, 1.2], [-0.22, 1.5], [0, 1.6], [0.22, 1.5], [0.3, 1.2], [0.36, 1.32], [0, 1.82], [-0.36, 1.32]]);
    g.fillStyle = ink('#2a1608', 'print'); D.ell(g, -0.07, 1.28, 0.03, 0.04); D.ell(g, 0.07, 1.28, 0.03, 0.04);
    g.fillStyle = ink('#e8c25a', 'print'); D.ell(g, 0, 1.02, 0.06, 0.06);
    g.fillStyle = ink(sh(color, -0.35), 'print'); D.rect(g, -0.4, 0.5, 0.8, 0.05);
  }, 1.2, 1.9, 'wanderer');
}
export function rider() {
  return piece((g, ink) => {
    g.fillStyle = ink('#1c1a1f');
    D.rect(g, -1.0, 0, 0.18, 1.0); D.rect(g, -0.6, 0, 0.18, 0.95); D.rect(g, 0.55, 0, 0.18, 0.95); D.rect(g, 0.95, 0, 0.18, 1.0);
    D.ell(g, 0, 1.2, 1.25, 0.5); D.poly(g, [[0.8, 1.2], [1.1, 1.3], [1.55, 2.2], [1.25, 2.3]]); D.ell(g, 1.55, 2.15, 0.38, 0.18, -0.5);
    g.fillStyle = ink('#2b2630'); D.poly(g, [[-0.55, 1.3], [0.45, 1.3], [0.15, 2.7], [-0.05, 3.0], [-0.3, 2.6]]);
    g.fillStyle = ink('#0b0a0c', 'print'); D.ell(g, 0.08, 2.55, 0.14, 0.2);
    g.fillStyle = ink('#3a3440', 'print'); D.rect(g, -1.3, 1.1, 0.5, 0.06);
  }, 4.0, 3.1, 'rider', (P) => P.glow((g) => { g.fillStyle = '#c9e2ff'; g.fillRect(0.02, 2.55, 0.05, 0.04); g.fillRect(0.12, 2.55, 0.05, 0.04); }));
}
export function eyeTower() { return darkTower(null, { h: 9 }); }
export function spider() {
  return piece((g, ink) => {
    g.fillStyle = ink('#2a2420');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = 0.25 + i * 0.3; D.poly(g, [[0, 1.4], [s * 0.12, 1.5], [s * (1.3 + i * 0.25), 1.5 + Math.sin(a) * 1.2], [s * (1.6 + i * 0.3), 0], [s * (1.45 + i * 0.3), 0], [s * (1.15 + i * 0.25), 1.4 + Math.sin(a)]]); }
    D.ell(g, 0, 1.6, 1.0, 0.85); g.fillStyle = ink('#3b322c'); D.ell(g, 0, 0.95, 0.55, 0.45);
    g.fillStyle = ink('#5a4a3a', 'print'); D.ell(g, 0, 1.75, 0.5, 0.35);
  }, 5.4, 2.7, 'spider', (P) => P.glow((g) => { g.fillStyle = '#9cff8a'; for (const x of [-0.18, -0.06, 0.06, 0.18]) { g.beginPath(); g.ellipse(x, 0.98, 0.05, 0.05, 0, 0, 7); g.fill(); } }));
}
export function wolf() {
  return piece((g, ink) => {
    g.fillStyle = ink('#6e6a70'); D.ell(g, 0, 1.1, 1.3, 0.55); D.rect(g, -1.0, 0, 0.2, 1.0); D.rect(g, -0.6, 0, 0.2, 0.95); D.rect(g, 0.6, 0, 0.2, 0.95); D.rect(g, 0.95, 0, 0.2, 1.0);
    D.poly(g, [[0.9, 1.2], [1.2, 1.4], [2.0, 1.4], [1.3, 1.9], [1.15, 2.2], [1.0, 1.85]]);
    D.poly(g, [[-1.1, 1.2], [-1.25, 1.35], [-2.0, 1.0], [-1.95, 0.85]]);
    g.fillStyle = ink('#8a868c', 'print'); D.ell(g, 0, 1.0, 0.9, 0.25);
  }, 4.2, 2.3, 'wolf', (P) => P.glow((g) => { g.fillStyle = '#ffd04a'; g.fillRect(1.32, 1.55, 0.1, 0.06); }));
}
export function flameDemon() {
  return piece((g, ink) => {
    g.fillStyle = ink('#c8452d'); D.poly(g, [[-2.2, 0], [2.2, 0], [1.6, 2.4], [2.6, 4.6], [1.0, 3.6], [0.4, 5.2], [-0.5, 3.8], [-1.7, 4.8], [-1.4, 2.6]]);
    g.fillStyle = ink('#2a1712'); D.poly(g, [[-0.9, 0], [0.9, 0], [0.6, 2.6], [0.9, 3.3], [0, 3.9], [-0.9, 3.3], [-0.6, 2.6]]);
    D.poly(g, [[0.5, 2.8], [2.4, 3.9], [1.6, 2.8]]); D.poly(g, [[-0.5, 2.8], [-2.4, 3.9], [-1.6, 2.8]]);
  }, 5.4, 5.3, 'flame shadow', (P) => P.glow((g) => { g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(-1.6, 0); g.lineTo(-1.2, 2); g.lineTo(-0.6, 0.4); g.lineTo(0, 2.2); g.lineTo(0.6, 0.4); g.lineTo(1.2, 2); g.lineTo(1.6, 0); g.closePath(); g.fill(); g.fillStyle = '#ffe27a'; g.fillRect(-0.32, 3.25, 0.18, 0.08); g.fillRect(0.14, 3.25, 0.18, 0.08); }));
}
export function storm(r) {
  return piece((g, ink) => {
    g.fillStyle = ink('#8f97a8'); D.rect(g, -0.15, 0, 0.3, 2.4);
    g.fillStyle = ink('#c9ced8'); for (const [x, y, rr] of [[-1.4, 3, 0.9], [-0.3, 3.4, 1.2], [1.0, 3.1, 1.0], [0.2, 2.6, 0.9]]) D.ell(g, x, y, rr, rr * 0.8);
    g.fillStyle = ink('#ffffff', 'print'); for (let i = 0; i < 18; i++) D.ell(g, -2 + (i * 0.37) % 4, 0.6 + ((i * 0.61) % 1.8), 0.06, 0.06);
  }, 5, 4.6, 'storm');
}
export function ravens() {
  return piece((g, ink) => {
    g.fillStyle = ink('#3b2a1c'); D.poly(g, [[-0.08, 0], [0.08, 0], [0.04, 2.6], [-0.04, 2.6]]); D.rect(g, -2.2, 2.4, 4.4, 0.12);
    g.fillStyle = ink('#1d1a22');
    for (const [x, y, s] of [[-1.6, 3.2, 1], [0.1, 3.6, 1.2], [1.6, 3.0, 0.9]]) { D.poly(g, [[x - 0.9 * s, y + 0.3 * s], [x, y], [x + 0.9 * s, y + 0.35 * s], [x + 0.2 * s, y + 0.1 * s], [x, y - 0.5]]); D.rect(g, x - 0.05, 2.45, 0.1, y - 2.45); }
  }, 4.8, 4.1, 'crows');
}
export function gnarl() {
  return piece((g, ink) => {
    g.fillStyle = ink('#5a4430'); D.poly(g, [[-1.2, 0], [1.2, 0], [0.7, 2.5], [1.6, 4.2], [0.9, 4.4], [0.3, 3.2], [-0.2, 4.6], [-0.8, 4.3], [-0.5, 3.0], [-1.6, 3.8], [-1.9, 3.4], [-0.8, 2.4]]);
    g.fillStyle = ink('#3e3022', 'print'); D.ell(g, -0.35, 1.9, 0.2, 0.12); D.ell(g, 0.35, 1.9, 0.2, 0.12); D.poly(g, [[-0.4, 1.2], [0.4, 1.2], [0.2, 1.0], [-0.2, 1.0]]);
    g.fillStyle = ink('#4d6b33'); D.ell(g, 0.1, 4.5, 1.4, 0.6); D.ell(g, -1.4, 3.8, 0.7, 0.4); D.ell(g, 1.5, 4.3, 0.6, 0.35);
  }, 4.2, 5.2, 'old tree', (P) => P.glow((g) => { g.fillStyle = '#e8ff8a'; g.fillRect(-0.4, 1.88, 0.1, 0.05); g.fillRect(0.3, 1.88, 0.1, 0.05); }));
}
export function orcs() {
  return piece((g, ink) => {
    for (const [x, s, c] of [[-1.3, 0.9, '#4a5a3a'], [1.3, 0.95, '#3e4a34'], [0, 1.1, '#56663f']]) {
      g.fillStyle = ink('#5a4a3a'); D.rect(g, x + 0.55 * s, 0, 0.08, 3.2 * s); D.poly(g, [[x + 0.45 * s, 3.2 * s], [x + 0.73 * s, 3.2 * s], [x + 0.59 * s, 3.7 * s]]);
      g.fillStyle = ink(c); D.poly(g, [[x - 0.55 * s, 0], [x + 0.55 * s, 0], [x + 0.45 * s, 1.9 * s], [x - 0.45 * s, 1.9 * s]]); D.ell(g, x, 2.2 * s, 0.38 * s, 0.4 * s);
      g.fillStyle = ink('#2c2c30'); D.poly(g, [[x - 0.48 * s, 2.3 * s], [x + 0.48 * s, 2.3 * s], [x + 0.2 * s, 2.85 * s], [x - 0.2 * s, 2.85 * s]]);
    }
  }, 4.6, 4.2, 'orcs', (P) => P.glow((g) => { g.fillStyle = '#ffcf4a'; for (const [x, s] of [[-1.3, 0.9], [1.3, 0.95], [0, 1.1]]) g.fillRect(x - 0.15 * s, 2.15 * s, 0.3 * s, 0.05); }));
}
export function tentacles(color = '#5a6b4a') {
  return piece((g, ink) => {
    g.fillStyle = ink('#3a6a78'); D.ell(g, 0, 0, 2.6, 0.6);
    g.fillStyle = ink(color);
    for (const [x, h, b] of [[-1.6, 2.6, -0.6], [-0.6, 3.6, 0.5], [0.5, 3.0, -0.4], [1.5, 2.2, 0.6]]) D.poly(g, [[x - 0.25, 0], [x + 0.25, 0], [x + b + 0.1, h * 0.7], [x + b * 0.2 + 0.15, h], [x + b * 0.2 - 0.05, h], [x + b - 0.15, h * 0.7]]);
    g.fillStyle = ink(sh(color, 0.25), 'print'); for (const [x, y] of [[-1.5, 0.8], [-0.5, 1.6], [0.45, 1.1], [1.6, 0.7]]) D.ell(g, x, y, 0.07, 0.07);
  }, 5.4, 3.8, 'water');
}
export function troll() {
  return piece((g, ink) => {
    g.fillStyle = ink('#7c7d74'); D.rect(g, -0.9, 0, 0.6, 1.6, 0.2); D.rect(g, 0.3, 0, 0.6, 1.6, 0.2);
    D.ell(g, 0, 2.6, 1.6, 1.4); D.ell(g, 0.2, 4.1, 0.65, 0.6);
    D.poly(g, [[1.3, 3.0], [1.8, 3.1], [2.1, 1.5], [1.7, 1.4]]); D.poly(g, [[-1.3, 3.0], [-1.8, 3.2], [-2.2, 1.8], [-1.8, 1.6]]);
    g.fillStyle = ink('#5a4430'); D.poly(g, [[1.8, 1.3], [2.15, 1.4], [2.5, 4.2], [2.0, 4.3]]);
    g.fillStyle = ink('#5e5f57', 'print'); D.ell(g, -0.4, 2.4, 0.5, 0.4); D.ell(g, 0.1, 4.0, 0.35, 0.08);
  }, 5.2, 4.8, 'troll');
}
export function oliphaunt() {
  return piece((g, ink) => {
    g.fillStyle = ink('#76706a'); D.ell(g, 0, 2.4, 2.4, 1.4); for (const x of [-1.6, -0.6, 0.7, 1.6]) D.rect(g, x - 0.35, 0, 0.7, 2.2, 0.2);
    D.ell(g, 2.3, 2.8, 0.9, 0.8); D.poly(g, [[2.7, 2.6], [3.1, 2.4], [3.3, 0.6], [3.0, 0.5], [2.8, 1.8]]);
    g.fillStyle = ink('#f3ead2'); D.poly(g, [[2.6, 2.3], [2.8, 2.2], [3.6, 3.0], [3.5, 3.15]]);
    g.fillStyle = ink('#8a4a2a'); D.rect(g, -1.2, 3.5, 2.2, 1.4); D.poly(g, [[-1.4, 4.9], [1.2, 4.9], [-0.1, 5.6]]);
    g.fillStyle = ink('#c8452d', 'print'); D.rect(g, -1.2, 4.0, 2.2, 0.15);
  }, 7.6, 5.7, 'oliphaunt');
}
export function ring() {
  const pts = P2.fromDrawing((g) => { D.ell(g, 0, 1.7, 1.4, 1.4); D.rect(g, -0.35, 0, 0.7, 0.6); }, { w: 3, h: 3.2, res: 40, name: 'ring' });
  const holes = [P2.shape.ngon(32, 0.95).map(([x, y]) => [x, y + 1.7])];
  return [pts, (P) => { P.gradient('#f3d77a', '#b8862a', 0.8); P.marks('stripe', { color: '#8a5a1a', alpha: 0.25, size: 0.05 }); P.glow((g) => { g.fillStyle = '#ffb04a'; g.font = '0.22px serif'; for (let a = 0; a < 6.28; a += 0.5) g.fillRect(Math.cos(a) * 1.18 - 0.06, 1.7 + Math.sin(a) * 1.18 - 0.02, 0.12, 0.04); }); }, holes];
}
export function marsh() {
  return piece((g, ink) => {
    g.fillStyle = ink('#4f6152'); D.ell(g, 0, 0, 3, 0.9);
    g.fillStyle = ink('#6b7a4a'); for (const x of [-2.4, -1.6, 1.7, 2.5]) D.poly(g, [[x - 0.1, 0], [x + 0.1, 0], [x + 0.2, 1.6], [x, 1.7]]);
    g.fillStyle = ink('#3e4a3c'); D.ell(g, 0, 0.3, 1.2, 0.35);
  }, 6.2, 1.8, 'marsh', (P) => P.glow((g) => { g.fillStyle = '#bfffd8'; for (const [x, y] of [[-1.0, 0.5], [0.3, 0.7], [1.1, 0.45], [-0.3, 0.25]]) { g.beginPath(); g.ellipse(x, y, 0.08, 0.08, 0, 0, 7); g.fill(); } }));
}
export function doomMount() { return volcano(P2.rng(9), { w: 10, h: 7 }); }
