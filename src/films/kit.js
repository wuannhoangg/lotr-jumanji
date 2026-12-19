// Bộ dựng chung của phim giấy 3D (chuyển từ công cụ studio, three r128 -> three của game).
// Khác biệt đã xử lý: màu hex dùng như số tuyến tính thô (withRaw), đèn nhân π lúc vẽ (reg/pointLight, thay physicallyCorrectLights),
// texture colorSpace, bộ nhớ đệm texture/geometry được dọn bằng disposeKit().
import * as THREE from 'three';

/** Chất lượng: player.js đặt trước khi dựng cảnh (lite = điện thoại hoặc world.lowfx). */
export const Q = { lite: false, shadows: true, shadowMap: 1024, density: 1 };
/** Đồng hồ cảnh (giây theo thời gian nguồn 0..DURATION), player.js cập nhật. */
export const CLOCK = { t: 0 };
/** Hàm cập nhật của cảnh đang dựng; mỗi build gán ST.update = (t) => {...}. */
export const ST = { update: () => {} };
export const DURATION = 10.0;

// ---- màu: hex là số tuyến tính thô như r128 (không chuyển sRGB). Nền và sương dùng srgb() vì được chuyển lúc vẽ. ----
const _CP = THREE.Color.prototype, _setHex = _CP.setHex, _setStyle = _CP.setStyle;
/** Chạy fn với Color.setHex/setStyle mặc định LinearSRGB (giữ nguyên diện mạo r128). Đồng bộ; luôn trả lại như cũ. */
export function withRaw(fn) {
  _CP.setHex = function (h, cs) { return _setHex.call(this, h, cs || THREE.LinearSRGBColorSpace); };
  _CP.setStyle = function (s, cs) { return _setStyle.call(this, s, cs || THREE.LinearSRGBColorSpace); };
  try { return fn(); } finally { _CP.setHex = _setHex; _CP.setStyle = _setStyle; }
}
export const srgb = (hex) => (typeof hex === 'string' ? new THREE.Color().setStyle(hex, THREE.SRGBColorSpace) : new THREE.Color().setHex(hex, THREE.SRGBColorSpace));

// ---- đèn: r128 (không physicallyCorrectLights) nhân π cho mọi đèn trực tiếp; r187 thì không. Nhân lúc vẽ. ----
const LIGHTS = [];
export function reg(l) { LIGHTS.push(l); return l; }
export function pointLight(color, intensity, distance = 0) { return reg(new THREE.PointLight(color, intensity, distance, 0)); }
let _saved = null;
export function lightsOn() { _saved = LIGHTS.map((l) => l.intensity); LIGHTS.forEach((l) => { l.intensity *= Math.PI; }); }
export function lightsOff() { if (_saved) LIGHTS.forEach((l, i) => { l.intensity = _saved[i]; }); _saved = null; }

export let scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.2, 260);
/** Cảnh mới (setupEnvironment gọi): bỏ cảnh cũ nếu còn. */
export function resetScene() { LIGHTS.length = 0; _saved = null; scene = new THREE.Scene(); return scene; }

export function makeRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const clamp01 = v => Math.max(0, Math.min(1, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp01(t); return t * t * (3 - 2 * t); };
export const smoother = t => { t = clamp01(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const springPop = t => {
  t = clamp01(t);
  if (t === 0 || t === 1) return t;
  return 1 - Math.exp(-7.5 * t) * Math.cos(14.0 * t);
};
export const beat = (t, t0, t1) => clamp01((t - t0) / Math.max(0.0001, t1 - t0));

// =========================================================================
// HAND-PAINTED LAYERED CARDSTOCK TEXTURES
// =========================================================================
const texCache = new Map();
export function addPaperFiber(ctx, w, h, alpha = 0.075, seed = 42) {
  const rng = makeRng(seed);
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const x = rng() * w, y = rng() * h, r = (0.12 + rng() * 0.24) * Math.min(w, h);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rng() > 0.5;
    g.addColorStop(0, dark ? `rgba(42,28,18,${alpha * 0.7})` : `rgba(255,248,232,${alpha * 0.85})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 1100; i++) {
    const x = rng() * w, y = rng() * h;
    ctx.fillStyle = rng() > 0.5 ? `rgba(38,24,14,${alpha})` : `rgba(255,250,238,${alpha * 1.1})`;
    ctx.fillRect(x, y, 1 + rng() * 1.6, 1 + rng() * 1.4);
  }
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 65; i++) {
    const x = rng() * w, y = rng() * h, ang = rng() * Math.PI * 2, len = 4 + rng() * 10;
    ctx.strokeStyle = rng() > 0.5 ? `rgba(60,42,28,${alpha * 0.75})` : `rgba(255,248,232,${alpha * 0.8})`;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
  }
  ctx.restore();
}

export function makeCanvasTex(key, w, h, drawFn, repeatX = 1, repeatY = 1) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  texCache.set(key, tex);
  return tex;
}

export function getGroundTexture(style) {
  return makeCanvasTex('ground_' + style, 512, 512, (ctx, w, h) => {
    const rng = makeRng(style.length * 997 + 13);
    if (style === 'hills') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#5f9a49'); g.addColorStop(0.5, '#72ad52'); g.addColorStop(1, '#4f863c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(155,204,102,0.22)' : 'rgba(54,104,42,0.18)';
        ctx.beginPath();
        ctx.ellipse(rng() * w, rng() * h, 40 + rng() * 90, 22 + rng() * 55, rng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = rng() > 0.3 ? '#3b6d2e' : (rng() > 0.5 ? '#f7df79' : '#f4ece0');
        ctx.beginPath(); ctx.arc(rng() * w, rng() * h, 1.5 + rng() * 2.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (style === 'forest') {
      ctx.fillStyle = '#2d4c2d'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(72,112,56,0.34)' : 'rgba(22,42,26,0.35)';
        ctx.beginPath();
        ctx.ellipse(rng() * w, rng() * h, 35 + rng() * 75, 25 + rng() * 60, rng() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = rng() > 0.5 ? '#b37a3b' : '#588241';
        ctx.beginPath(); ctx.ellipse(rng() * w, rng() * h, 4, 2, rng() * 3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (style === 'stone' || style === 'moria') {
      ctx.fillStyle = '#4a4e57'; ctx.fillRect(0, 0, w, h);
      const rows = 10, cols = 8, rw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const shade = 64 + Math.floor(rng() * 30);
          ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 12})`;
          ctx.fillRect(c * rw + off + 2, r * rh + 2, rw - 4, rh - 4);
          ctx.strokeStyle = '#23262d'; ctx.lineWidth = 2.2;
          ctx.strokeRect(c * rw + off + 2, r * rh + 2, rw - 4, rh - 4);
          ctx.strokeStyle = 'rgba(235,228,214,0.22)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(c * rw + off + 4, r * rh + 4); ctx.lineTo(c * rw + off + rw - 4, r * rh + 4); ctx.stroke();
        }
      }
    } else if (style === 'marsh') {
      ctx.fillStyle = '#243a3a'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const x = rng() * w, y = rng() * h, rx = 38 + rng() * 80, ry = 22 + rng() * 48;
        ctx.fillStyle = i % 3 === 0 ? '#182930' : '#324d43';
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rng() * 2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(130,210,196,0.28)'; ctx.lineWidth = 2; ctx.stroke();
      }
    } else if (style === 'lava') {
      ctx.fillStyle = '#261c1b'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = i % 2 ? '#312321' : '#1e1615';
        ctx.beginPath();
        const cx = rng() * w, cy = rng() * h, rad = 40 + rng() * 65;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + rng() * 0.4;
          const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
          k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ff6a1a'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = '#ff9830'; ctx.lineWidth = 6;
        ctx.beginPath(); let x = rng() * w, y = 0; ctx.moveTo(x, y);
        for (let s = 1; s <= 6; s++) { x += (rng() - 0.5) * 90; y = (s / 6) * h; ctx.lineTo(x, y); }
        ctx.stroke(); ctx.strokeStyle = '#fff0a8'; ctx.lineWidth = 2; ctx.stroke();
      }
    } else { // arena
      ctx.fillStyle = '#c8b48e'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(92,66,40,0.38)'; ctx.lineWidth = 3;
      [90, 155, 220].forEach(r => { ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.stroke(); });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(a) * 90, h / 2 + Math.sin(a) * 90);
        ctx.lineTo(w / 2 + Math.cos(a) * 220, h / 2 + Math.sin(a) * 220);
        ctx.stroke();
      }
    }
    addPaperFiber(ctx, w, h, 0.08, style.length * 31);
  }, style === 'arena' ? 1 : 4, style === 'arena' ? 1 : 4);
}

// Hand-painted almond-shaped Fiery Eye of DarkEye texture (512x320)
export function getDarkEyeTex() {
  return makeCanvasTex('darkeye_v5', 512, 320, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    // Outer fiery flame tongues radiating around the almond lid
    const rng = makeRng(666);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const rx = Math.cos(a) * 190, ry = Math.sin(a) * 92;
      const len = 28 + rng() * 44;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(220,42,10,0.88)' : 'rgba(255,112,18,0.82)';
      ctx.beginPath();
      ctx.moveTo(cx + rx * 0.78, cy + ry * 0.78);
      ctx.lineTo(cx + rx + Math.cos(a) * len, cy + ry + Math.sin(a) * len * 0.8);
      ctx.lineTo(cx + rx * 0.88 + Math.cos(a + 0.16) * 16, cy + ry * 0.88 + Math.sin(a + 0.16) * 16);
      ctx.closePath(); ctx.fill();
    }
    // Pointed Almond Eye silhouette (clip region)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 210, cy);
    ctx.quadraticCurveTo(cx, cy - 155, cx + 210, cy);
    ctx.quadraticCurveTo(cx, cy + 155, cx - 210, cy);
    ctx.closePath();
    ctx.clip();

    // Blazing crimson -> orange -> molten gold radial iris gradient
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 200);
    grad.addColorStop(0.0, '#fff7b8');
    grad.addColorStop(0.28, '#ffc830');
    grad.addColorStop(0.55, '#ff6810');
    grad.addColorStop(0.82, '#c81c08');
    grad.addColorStop(1.0, '#3a0604');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fiery radial iris striations (makes it unmistakably an EYE!)
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,244,168,0.65)' : (i % 2 === 0 ? 'rgba(130,14,4,0.55)' : 'rgba(255,130,20,0.55)');
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 44);
      ctx.lineTo(cx + Math.cos(a) * 195, cy + Math.sin(a) * 125);
      ctx.stroke();
    }

    // Dark burnt-lid vignette shadow along top & bottom almond rims
    ctx.strokeStyle = '#1b0404'; ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(cx - 210, cy);
    ctx.quadraticCurveTo(cx, cy - 155, cx + 210, cy);
    ctx.quadraticCurveTo(cx, cy + 155, cx - 210, cy);
    ctx.stroke();
    ctx.restore();
  });
}

export function getCardTexture(type, primaryHex, secondaryHex, accentHex) {
  const key = `card_${type}_${primaryHex}_${secondaryHex}_${accentHex || ''}`;
  return makeCanvasTex(key, 256, 256, (ctx, w, h) => {
    const rng = makeRng(key.length * 733);
    if (type === 'oak') {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#6c4930'; ctx.fillRect(w * 0.43, h * 0.56, w * 0.14, h * 0.42);
      ctx.strokeStyle = '#2b1b11'; ctx.lineWidth = 5; ctx.strokeRect(w * 0.43, h * 0.56, w * 0.14, h * 0.42);
      const blobs = [
        [0.50, 0.42, 0.34, primaryHex], [0.31, 0.46, 0.22, primaryHex], [0.69, 0.46, 0.22, primaryHex],
        [0.50, 0.26, 0.25, secondaryHex], [0.37, 0.36, 0.19, secondaryHex], [0.62, 0.35, 0.18, accentHex || secondaryHex],
      ];
      ctx.fillStyle = '#f3ead8';
      blobs.forEach(([bx, by, br]) => { ctx.beginPath(); ctx.arc(bx * w, by * h, br * w + 6, 0, Math.PI * 2); ctx.fill(); });
      blobs.forEach(([bx, by, br, col]) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx * w, by * h, br * w, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#261a12'; ctx.lineWidth = 4; ctx.stroke();
      });
      ctx.fillStyle = accentHex || '#c6e27c';
      for (let i = 0; i < 24; i++) {
        const a = rng() * Math.PI * 2, d = rng() * 0.27 * w;
        ctx.beginPath(); ctx.ellipse(w * 0.5 + Math.cos(a) * d, h * 0.37 + Math.sin(a) * d * 0.75, 7, 4, a, 0, Math.PI * 2); ctx.fill();
      }
      addPaperFiber(ctx, w, h, 0.06, 17);
    } else if (type === 'pine') {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#5c3c27'; ctx.fillRect(w * 0.44, h * 0.74, w * 0.12, h * 0.24);
      ctx.strokeStyle = '#23160f'; ctx.lineWidth = 4; ctx.strokeRect(w * 0.44, h * 0.74, w * 0.12, h * 0.24);
      [[0.80, 0.44, 0.46, primaryHex], [0.60, 0.36, 0.28, secondaryHex], [0.42, 0.27, 0.12, accentHex || secondaryHex]].forEach(([yb, hw, yt, col]) => {
        ctx.fillStyle = '#efe5d2';
        ctx.beginPath(); ctx.moveTo(w * 0.5, h * yt - 7); ctx.lineTo(w * (0.5 - hw) - 6, h * yb + 4); ctx.lineTo(w * (0.5 + hw) + 6, h * yb + 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(w * 0.5, h * yt); ctx.lineTo(w * (0.5 - hw), h * yb); ctx.lineTo(w * (0.5 + hw), h * yb); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#1f1610'; ctx.lineWidth = 4; ctx.stroke();
      });
      addPaperFiber(ctx, w, h, 0.06, 29);
    } else if (type === 'deadtree') {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#efe5d2'; ctx.lineWidth = 22; ctx.lineCap = 'round';
      const drawBranches = () => {
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.96); ctx.quadraticCurveTo(w * 0.46, h * 0.62, w * 0.52, h * 0.34);
        ctx.moveTo(w * 0.49, h * 0.60); ctx.lineTo(w * 0.22, h * 0.36); ctx.lineTo(w * 0.14, h * 0.20);
        ctx.moveTo(w * 0.51, h * 0.52); ctx.lineTo(w * 0.78, h * 0.30); ctx.lineTo(w * 0.86, h * 0.16);
        ctx.moveTo(w * 0.52, h * 0.34); ctx.lineTo(w * 0.38, h * 0.14);
        ctx.moveTo(w * 0.52, h * 0.34); ctx.lineTo(w * 0.66, h * 0.16);
        ctx.stroke();
      };
      drawBranches(); ctx.strokeStyle = primaryHex; ctx.lineWidth = 14; drawBranches();
      ctx.strokeStyle = '#141c1c'; ctx.lineWidth = 4; drawBranches();
    } else if (type === 'wall') {
      ctx.fillStyle = primaryHex; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = secondaryHex; ctx.lineWidth = 14; ctx.strokeRect(7, 7, w - 14, h - 14);
      ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h); ctx.stroke();
      ctx.fillStyle = accentHex || '#ffcf6e'; ctx.fillRect(w * 0.28, h * 0.22, w * 0.44, h * 0.36);
      ctx.strokeStyle = '#332014'; ctx.lineWidth = 6; ctx.strokeRect(w * 0.28, h * 0.22, w * 0.44, h * 0.36);
      ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.22); ctx.lineTo(w * 0.5, h * 0.58); ctx.moveTo(w * 0.28, h * 0.40); ctx.lineTo(w * 0.72, h * 0.40); ctx.stroke();
      addPaperFiber(ctx, w, h, 0.08, 53);
    } else if (type === 'roof') {
      ctx.fillStyle = primaryHex; ctx.fillRect(0, 0, w, h);
      const rows = 8, cols = 8, rw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * rw + (r % 2) * (rw * 0.5) - rw * 0.5, y = r * rh;
          ctx.fillStyle = (r + c) % 2 === 0 ? primaryHex : secondaryHex;
          ctx.beginPath(); ctx.arc(x + rw / 2, y + rh * 0.6, rw * 0.55, 0, Math.PI); ctx.fill();
          ctx.strokeStyle = '#2c1c12'; ctx.lineWidth = 2.5; ctx.stroke();
        }
      }
      addPaperFiber(ctx, w, h, 0.07, 61);
    } else if (type === 'moria_door') {
      ctx.fillStyle = primaryHex; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#202631'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.strokeStyle = accentHex || '#7ae4ff'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.42, w * 0.30, Math.PI, 0);
      ctx.lineTo(w * 0.80, h * 0.88); ctx.moveTo(w * 0.20, h * 0.42); ctx.lineTo(w * 0.20, h * 0.88); ctx.stroke();
      ctx.save(); ctx.translate(w * 0.5, h * 0.45);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, i % 2 === 0 ? -42 : -24); ctx.stroke();
      }
      ctx.restore();
      addPaperFiber(ctx, w, h, 0.07, 89);
    } else if (type === 'die') {
      const pipCount = parseInt(accentHex || '6', 10);
      ctx.fillStyle = primaryHex; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = secondaryHex; ctx.lineWidth = 14; ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.strokeStyle = '#3a2515'; ctx.lineWidth = 4; ctx.strokeRect(24, 24, w - 48, h - 48);
      const pos = {
        1: [[0.5,0.5]], 2: [[0.32,0.32],[0.68,0.68]], 3: [[0.3,0.3],[0.5,0.5],[0.7,0.7]],
        4: [[0.32,0.32],[0.68,0.32],[0.32,0.68],[0.68,0.68]],
        5: [[0.3,0.3],[0.7,0.3],[0.5,0.5],[0.3,0.7],[0.7,0.7]],
        6: [[0.32,0.28],[0.68,0.28],[0.32,0.5],[0.68,0.5],[0.32,0.72],[0.68,0.72]],
      }[pipCount] || [[0.5,0.5]];
      pos.forEach(([px, py]) => {
        ctx.fillStyle = pipCount === 6 ? '#c88d28' : '#2a1c14';
        ctx.beginPath(); ctx.arc(px * w, py * h, 19, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2a1c14'; ctx.lineWidth = 3; ctx.stroke();
      });
      addPaperFiber(ctx, w, h, 0.08, pipCount * 19);
    }
  });
}

export function paperMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: opts.roughness ?? 0.96, metalness: opts.metalness ?? 0.0,
    map: opts.map || null, emissive: opts.emissive || 0x000000, emissiveIntensity: opts.emissiveIntensity || 0,
    transparent: !!opts.transparent, opacity: opts.opacity ?? 1.0,
    side: opts.double ? THREE.DoubleSide : THREE.FrontSide,
    alphaTest: opts.alphaTest || 0, flatShading: opts.flat ?? false,
  });
}

// =========================================================================
// BUILDING BLOCKS
// =========================================================================
export function makeSlottedTree(type, c1, c2, c3, scale = 1.0) {
  const g = new THREE.Group();
  const tex = getCardTexture(type, c1, c2, c3);
  const mat = paperMat(0xffffff, { map: tex, transparent: true, alphaTest: 0.45, double: true });
  const geo = new THREE.PlaneGeometry(2.6, 3.0); geo.translate(0, 1.5, 0);
  const p1 = new THREE.Mesh(geo, mat); p1.castShadow = true; p1.receiveShadow = true;
  const p2 = new THREE.Mesh(geo, mat); p2.rotation.y = Math.PI / 2; p2.castShadow = true; p2.receiveShadow = true;
  g.add(p1, p2); g.scale.setScalar(scale);
  return g;
}

export function makeSculptedRock(rx, ry, rz, color, rng, opts = {}) {
  const geo = new THREE.DodecahedronGeometry(1.0, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const n = 0.78 + rng() * 0.42;
    pos.setXYZ(i, pos.getX(i) * rx * n, pos.getY(i) * ry * n, pos.getZ(i) * rz * n);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, paperMat(color, { flat: true, ...opts }));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function makeOreCluster(color, emissive, scale, rng) {
  const g = new THREE.Group();
  const mat = paperMat(color, { emissive, emissiveIntensity: emissive ? 1.35 : 0, flat: true, roughness: emissive ? 0.5 : 0.85 });
  const count = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    const h = (0.55 + rng() * 0.9) * scale, r = (0.14 + rng() * 0.14) * scale;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mat);
    shard.position.set((rng() - 0.5) * 0.45 * scale, h * 0.38, (rng() - 0.5) * 0.45 * scale);
    shard.rotation.set((rng() - 0.5) * 0.75, rng() * Math.PI, (rng() - 0.5) * 0.75);
    g.add(shard);
  }
  return g;
}

export function makeFence(len = 2.6) {
  const g = new THREE.Group(), m = paperMat(0x6e4b30);
  const rail1 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.08), m); rail1.position.y = 0.48;
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.08), m); rail2.position.y = 0.24;
  g.add(rail1, rail2);
  [-len / 2, 0, len / 2].forEach(px => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.65, 0.11), m); p.position.set(px, 0.32, 0); p.castShadow = true; g.add(p);
  });
  return g;
}

export function makeLanternPost() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.85, 0.12), paperMat(0x523724)); post.position.y = 0.92; post.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), paperMat(0x523724)); arm.position.set(0.18, 1.78, 0);
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), paperMat(0xffe699, { emissive: 0xffae33, emissiveIntensity: 1.9 }));
  bulb.position.set(0.36, 1.62, 0); g.add(post, arm, bulb);
  return g;
}

export function addLayeredBackdrop(parent, layers, yBase = -0.3) {
  layers.forEach((cfg, idx) => {
    const shape = new THREE.Shape(), halfW = cfg.width / 2;
    shape.moveTo(-halfW, 0);
    const steps = cfg.peaks || 9;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, x = lerp(-halfW, halfW, u);
      const ridge = Math.sin(u * Math.PI * (cfg.freq || 3) + (cfg.phase || idx * 1.4)) * 0.5 + 0.5;
      const jagged = cfg.jagged ? ((i % 2 === 0 ? 1 : 0.42) * cfg.height) : (cfg.height * (0.35 + 0.65 * ridge));
      const y = cfg.baseH + jagged * (0.45 + 0.55 * Math.sin(u * Math.PI));
      if (i === 0 || cfg.jagged) shape.lineTo(x, y);
      else shape.quadraticCurveTo(lerp(-halfW, halfW, (i - 0.5) / steps), y * 1.06, x, y);
    }
    shape.lineTo(halfW, 0); shape.closePath();
    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false }),
      [paperMat(cfg.color, { flat: true }), paperMat(cfg.edgeColor || 0xeae0ce, { flat: true })]
    );
    mesh.position.set(cfg.x || 0, yBase, cfg.z); mesh.rotation.y = cfg.rotY || 0; mesh.receiveShadow = true;
    parent.add(mesh);
  });
}

export function addForegroundFrame(parent, color, style = 'foliage') {
  const g = new THREE.Group(), mat = paperMat(color, { flat: true });
  const pts = [[-7.2, 0.2, 8.6], [-5.8, -0.2, 9.2], [-8.0, 0.8, 7.6], [7.2, 0.2, 8.6], [5.8, -0.2, 9.2], [8.0, 0.8, 7.6]];
  const geo = style === 'rock' ? new THREE.ConeGeometry(1.4, 2.8, 5) : new THREE.DodecahedronGeometry(1.3, 0);
  pts.forEach(([x, y, z], i) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.scale.set(1.1, style === 'rock' ? 1.4 : 0.8, 0.35);
    m.rotation.z = (i < 3 ? -0.25 : 0.25); g.add(m);
  });
  parent.add(g); return g;
}

export function makeHobbitCottage(roofCol = '#b54a35', doorCol = 0x3b7a3c, scale = 1.0) {
  const g = new THREE.Group();
  const wallTex = getCardTexture('wall', '#efe3cc', '#6d4c33', '#ffd478');
  const roofTex = getCardTexture('roof', roofCol, '#8c3525');
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 2.1), paperMat(0xffffff, { map: wallTex }));
  body.position.y = 0.75; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const roofGeo = new THREE.ConeGeometry(2.2, 1.25, 4); roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, paperMat(0xffffff, { map: roofTex, flat: true }));
  roof.position.y = 2.08; roof.scale.set(1.12, 1, 0.94); roof.castShadow = true; g.add(roof);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.9, 0.38), paperMat(0x8a5b44));
  chim.position.set(0.7, 2.3, -0.35); chim.castShadow = true; g.add(chim);

  const recess = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.04, 18), paperMat(0xffc966, { emissive: 0xff9a2e, emissiveIntensity: 1.1 }));
  recess.rotation.x = Math.PI / 2; recess.position.set(0, 0.62, 1.06); g.add(recess);

  const doorPivot = new THREE.Group(); doorPivot.position.set(-0.42, 0.62, 1.09);
  const doorMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 18), paperMat(doorCol));
  doorMesh.rotation.x = Math.PI / 2; doorMesh.position.x = 0.42;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), paperMat(0xe5b85c, { roughness: 0.45, metalness: 0.3 }));
  knob.position.set(0.42, 0, 0.06);
  doorPivot.add(doorMesh, knob); g.add(doorPivot);
  g.scale.setScalar(scale); g.userData.doorPivot = doorPivot;
  return g;
}

// Standard articulated hero
export function makeArticulatedHero(cfg = {}) {
  const root = new THREE.Group();
  const cloakCol = cfg.cloak ?? 0x3b5c42, tunicCol = cfg.tunic ?? 0xc8a978, skinCol = cfg.skin ?? 0xf3d4b4;
  const legGeo = new THREE.BoxGeometry(0.18, 0.46, 0.14); legGeo.translate(0, -0.23, 0);
  const legMat = paperMat(0x4a3425);
  const legL = new THREE.Mesh(legGeo, legMat); legL.position.set(-0.13, 0.48, 0); legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, legMat); legR.position.set(0.13, 0.48, 0); legR.castShadow = true;

  const torso = new THREE.Group(); torso.position.y = 0.48;
  const bodyMesh = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.92, 6), paperMat(cloakCol, { flat: true }));
  bodyMesh.position.y = 0.46; bodyMesh.castShadow = true;
  const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.32, 6), paperMat(tunicCol, { flat: true }));
  trim.position.y = 0.62; torso.add(bodyMesh, trim);

  const head = new THREE.Group(); head.position.y = 1.04;
  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), paperMat(skinCol)); skull.castShadow = true; head.add(skull);
  const eyeMat = paperMat(0x1b120c);
  const eL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), eyeMat); eL.position.set(-0.08, 0.03, 0.21);
  const eR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), eyeMat); eR.position.set(0.08, 0.03, 0.21);
  head.add(eL, eR);

  if (cfg.hat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.05, 12), paperMat(cfg.hat)); brim.position.y = 0.16; brim.castShadow = true;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 8), paperMat(cfg.hat, { flat: true }));
    cone.position.y = 0.52; cone.rotation.z = -0.14; cone.castShadow = true; head.add(brim, cone);
  }

  const armGeo = new THREE.BoxGeometry(0.14, 0.56, 0.14); armGeo.translate(0, -0.24, 0);
  const armL = new THREE.Group(); armL.position.set(-0.34, 0.76, 0); armL.add(new THREE.Mesh(armGeo, paperMat(cloakCol)));
  const armR = new THREE.Group(); armR.position.set(0.34, 0.76, 0); armR.add(new THREE.Mesh(armGeo, paperMat(cloakCol)));

  let staffTip = null;
  if (cfg.staff) {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.05, 6), paperMat(0x6e472b));
    staff.position.set(0, -0.05, 0.18); staff.castShadow = true;
    staffTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), paperMat(0xfff1b0, { emissive: 0xffc84a, emissiveIntensity: 1.5, flat: true }));
    staffTip.position.set(0, 1.02, 0.18); armR.add(staff, staffTip);
  }

  torso.add(head, armL, armR); root.add(legL, legR, torso);
  root.scale.setScalar(cfg.scale ?? 1.0);
  root.userData = { legL, legR, torso, head, armL, armR, staffTip };
  return root;
}

// LIVE UNIFIED DARK EYE EYE (Pupil painted & clipped INSIDE the fiery almond iris on the exact same plane!)
export function createLiveDarkEye() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 320;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;

  const redraw = (offsetX = 0, slitScale = 1.0, flicker = 0) => {
    const w = 512, h = 320, cx = w * 0.5, cy = h * 0.5;
    ctx.clearRect(0, 0, w, h);

    // Outer licking flame aura around the almond rim
    const rng = makeRng(777);
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const rx = Math.cos(a) * 195, ry = Math.sin(a) * 102;
      const len = 24 + rng() * 32 + Math.sin(flicker * 6 + i) * 7;
      const g = ctx.createLinearGradient(cx + rx * 0.85, cy + ry * 0.85, cx + rx + Math.cos(a) * len, cy + ry + Math.sin(a) * len);
      g.addColorStop(0, 'rgba(255,150,20,0.92)');
      g.addColorStop(0.55, 'rgba(230,50,10,0.65)');
      g.addColorStop(1, 'rgba(180,15,0,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 10 + rng() * 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + rx * 0.82, cy + ry * 0.82);
      ctx.lineTo(cx + rx + Math.cos(a) * len, cy + ry + Math.sin(a) * len);
      ctx.stroke();
    }

    // Almond Eye clip path so iris AND black cat-slit pupil NEVER detach or float outside!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 210, cy);
    ctx.quadraticCurveTo(cx, cy - 135, cx + 210, cy);
    ctx.quadraticCurveTo(cx, cy + 135, cx - 210, cy);
    ctx.closePath();
    ctx.clip();

    // Fiery molten iris gradient
    const bg = ctx.createRadialGradient(cx + offsetX * 36, cy, 18, cx, cy, 205);
    bg.addColorStop(0, '#fff7b0');
    bg.addColorStop(0.28, '#ffc226');
    bg.addColorStop(0.62, '#ff5a0e');
    bg.addColorStop(0.88, '#a61408');
    bg.addColorStop(1, '#260404');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Radial burning iris striations
    const px = cx + offsetX * 42;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,235,120,0.45)' : 'rgba(120,10,0,0.42)';
      ctx.lineWidth = 2.5 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * 18, cy + Math.sin(a) * 28);
      ctx.lineTo(px + Math.cos(a) * 190, cy + Math.sin(a) * 120);
      ctx.stroke();
    }

    // Glowing amber halo hugging the vertical cat-slit pupil (welded directly inside the iris!)
    const halfW = 26 * slitScale;
    ctx.fillStyle = 'rgba(255,245,160,0.92)';
    ctx.beginPath();
    ctx.moveTo(px, cy - 102);
    ctx.quadraticCurveTo(px + halfW * 1.48, cy, px, cy + 102);
    ctx.quadraticCurveTo(px - halfW * 1.48, cy, px, cy - 102);
    ctx.closePath();
    ctx.fill();

    // Razor-sharp pitch-black vertical cat-slit pupil
    ctx.fillStyle = '#050202';
    ctx.beginPath();
    ctx.moveTo(px, cy - 94);
    ctx.quadraticCurveTo(px + halfW, cy, px, cy + 94);
    ctx.quadraticCurveTo(px - halfW, cy, px, cy - 94);
    ctx.closePath();
    ctx.fill();

    // Dark burnt eyelid rim shading inside the almond
    ctx.strokeStyle = '#1a0404';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(cx - 210, cy);
    ctx.quadraticCurveTo(cx, cy - 135, cx + 210, cy);
    ctx.quadraticCurveTo(cx, cy + 135, cx - 210, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    tex.needsUpdate = true;
  };
  redraw(0, 1.0, 0);
  return { tex, redraw };
}

// BESPOKE TRUE 4-LEGGED MYTHIC NINE-TAILED FOX (Cáo 9 Đuôi 4 Chân — Không Phải Hình Dạng Người!)
export function makeNineTailedFoxkin(scale = 1.15) {
  const root = new THREE.Group();
  const FUR = 0xd64a1c, FUR_L = 0xf27a34, CREAM = 0xfaf2e2, DARK = 0x261610, GOLD = 0xffcf54;

  const body = new THREE.Group(); body.position.y = 0.72;
  // Sleek sculpted quadrupedal fox torso + fluffy snow-white chest ruff
  const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), paperMat(FUR, { flat: true }));
  chest.scale.set(0.85, 0.95, 1.25); chest.position.set(0, 0.08, 0.25); chest.castShadow = true;
  const flank = new THREE.Mesh(new THREE.DodecahedronGeometry(0.31, 1), paperMat(FUR, { flat: true }));
  flank.scale.set(0.78, 0.88, 1.35); flank.position.set(0, 0.04, -0.35); flank.castShadow = true;
  const ruff = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 7), paperMat(CREAM, { flat: true }));
  ruff.rotation.x = Math.PI * 0.68; ruff.position.set(0, 0.02, 0.52); ruff.castShadow = true;
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.85), paperMat(CREAM, { flat: true }));
  belly.position.set(0, -0.18, -0.05);
  // Gold mythic collar ribbon
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 12), paperMat(GOLD, { emissive: 0xd98a18, emissiveIntensity: 0.4 }));
  collar.rotation.x = Math.PI * 0.42; collar.position.set(0, 0.22, 0.46);
  body.add(chest, flank, ruff, belly, collar);

  // Regal sculpted Fox Head (pointed snout, black nose, tall crimson-and-white ears, glowing fierce fox eyes!)
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.68);
  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 1), paperMat(FUR, { flat: true }));
  skull.scale.set(0.95, 0.86, 1.15); skull.castShadow = true;
  const cheekL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), paperMat(CREAM, { flat: true }));
  cheekL.rotation.z = Math.PI * 0.55; cheekL.position.set(-0.22, -0.04, 0.02);
  const cheekR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), paperMat(CREAM, { flat: true }));
  cheekR.rotation.z = -Math.PI * 0.55; cheekR.position.set(0.22, -0.04, 0.02);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.44, 5), paperMat(FUR_L, { flat: true }));
  snout.rotation.x = Math.PI * 0.52; snout.position.set(0, -0.04, 0.32); snout.castShadow = true;
  const muzzleWhite = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), paperMat(CREAM, { flat: true }));
  muzzleWhite.rotation.x = Math.PI * 0.52; muzzleWhite.position.set(0, -0.09, 0.29);
  const nose = new THREE.Mesh(new THREE.DodecahedronGeometry(0.048, 0), paperMat(DARK));
  nose.position.set(0, -0.03, 0.53);
  head.add(skull, cheekL, cheekR, snout, muzzleWhite, nose);
  [-1, 1].forEach(s => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 4), paperMat(FUR, { flat: true }));
    ear.position.set(s * 0.16, 0.32, -0.04); ear.rotation.z = -s * 0.24; ear.rotation.x = -0.12; ear.castShadow = true; head.add(ear);
    const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), paperMat(DARK, { flat: true }));
    earTip.position.set(s * 0.19, 0.48, -0.06); earTip.rotation.z = -s * 0.24; head.add(earTip);
    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.30, 4), paperMat(CREAM, { flat: true }));
    earIn.position.set(s * 0.15, 0.28, 0.02); earIn.rotation.z = -s * 0.24; head.add(earIn);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.042, 0.05), paperMat(0xffdd55, { emissive: 0xff6a14, emissiveIntensity: 2.2 }));
    eye.position.set(s * 0.13, 0.05, 0.18); eye.rotation.y = s * 0.35; eye.rotation.z = s * 0.22; head.add(eye);
  });
  // Crimson mystic forehead flame mark
  const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), paperMat(0xffd24a, { emissive: 0xff5a18, emissiveIntensity: 2.0 }));
  mark.scale.set(0.7, 1.3, 0.4); mark.position.set(0, 0.14, 0.23); head.add(mark);
  body.add(head);

  // 4 Articulated Sleek Fox Legs with dark paws!
  const makeFoxLeg = (x, z) => {
    const lp = new THREE.Group(); lp.position.set(x, -0.06, z);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.16), paperMat(FUR, { flat: true })); upper.position.y = -0.18; upper.castShadow = true;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), paperMat(DARK, { flat: true })); lower.position.y = -0.48; lower.castShadow = true;
    lp.add(upper, lower); return lp;
  };
  const legFL = makeFoxLeg(-0.20, 0.38), legFR = makeFoxLeg(0.20, 0.38);
  const legBL = makeFoxLeg(-0.20, -0.46), legBR = makeFoxLeg(0.20, -0.46);
  body.add(legFL, legFR, legBL, legBR);

  // 9 HUGE LUMINOUS FLOWING FOX TAILS fanning majestically behind the fox!
  const tails = [];
  for (let i = 0; i < 9; i++) {
    const u = (i / 8) * 2 - 1;
    const tp = new THREE.Group();
    tp.position.set(u * 0.14, 0.14, -0.62);
    const seg1 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 6), paperMat(i % 2 === 0 ? FUR : FUR_L, { flat: true }));
    seg1.rotation.x = -Math.PI * 0.56; seg1.position.set(0, 0.24, -0.52); seg1.castShadow = true;
    const seg2 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.78, 6), paperMat(CREAM, { emissive: 0xffbb66, emissiveIntensity: 0.35, flat: true }));
    seg2.rotation.x = -Math.PI * 0.34; seg2.position.set(0, 0.54, -1.24);
    tp.add(seg1, seg2);
    tp.userData = { baseYaw: u * 1.12, basePitch: 0.20 + (1 - Math.abs(u)) * 0.46 };
    tp.rotation.set(tp.userData.basePitch, tp.userData.baseYaw, u * 0.32);
    body.add(tp); tails.push(tp);
  }

  root.add(body);
  root.scale.setScalar(scale);
  root.userData = { body, head, legFL, legFR, legBL, legBR, tails };
  return root;
}

// BESPOKE TRUE IMPERIAL RAVEN BIRD (Chim Quạ Đen Tuyền Đế Vương — Không Phải Người!)
export function makeImperialRavenLord(scale = 1.25) {
  const root = new THREE.Group();
  const JET = 0x100e16, SHEEN = 0x261d38, GOLD = 0xf0be48, CRIMSON = 0xa81c2c;

  const body = new THREE.Group();
  // Sleek aerodynamic jet-black raven torso facing +Z
  const fuselage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), paperMat(JET, { flat: true }));
  fuselage.scale.set(0.85, 0.72, 1.75); fuselage.castShadow = true;
  // Ornate golden imperial chest filigree armor plate + crimson royal crest
  const breastGold = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), paperMat(GOLD, { roughness: 0.38, metalness: 0.45, flat: true }));
  breastGold.scale.set(0.95, 0.55, 1.25); breastGold.position.set(0, -0.16, 0.36);
  const neckRuff = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.55, 8), paperMat(SHEEN, { flat: true }));
  neckRuff.rotation.x = Math.PI * 0.52; neckRuff.position.set(0, 0.08, 0.52);
  const royalRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 1.15), paperMat(GOLD, { emissive: 0xc88418, emissiveIntensity: 0.4 }));
  royalRibbon.position.set(0, 0.33, 0.05);
  body.add(fuselage, breastGold, neckRuff, royalRibbon);

  // Sculpted Raven Head + Curved Golden-Black Beak + Glowing Amber Eyes + Imperial 5-Spike Golden Crown!
  const head = new THREE.Group(); head.position.set(0, 0.24, 0.92);
  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 1), paperMat(JET, { flat: true }));
  skull.scale.set(0.88, 0.85, 1.18); skull.castShadow = true;
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.56, 4), paperMat(GOLD, { roughness: 0.32, metalness: 0.5, flat: true }));
  upperBeak.rotation.x = Math.PI * 0.54; upperBeak.position.set(0, -0.02, 0.46);
  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.40, 4), paperMat(0x282230, { flat: true }));
  lowerBeak.rotation.x = Math.PI * 0.48; lowerBeak.position.set(0, -0.09, 0.36);
  head.add(skull, upperBeak, lowerBeak);
  [-1, 1].forEach(s => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.06), paperMat(0xffe066, { emissive: 0xffa818, emissiveIntensity: 2.6 }));
    eye.position.set(s * 0.16, 0.06, 0.14); head.add(eye);
    // Crimson imperial cheek crest feathers
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 4), paperMat(CRIMSON, { flat: true }));
    crest.rotation.x = -Math.PI * 0.62; crest.rotation.z = -s * 0.28; crest.position.set(s * 0.20, 0.04, -0.14); head.add(crest);
  });
  // Ornate Imperial Golden Crown perched atop the raven's head!
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.19, 0.10, 8), paperMat(GOLD, { roughness: 0.32, metalness: 0.55 }));
  crownBand.position.set(0, 0.22, -0.02); head.add(crownBand);
  for (let i = 0; i < 5; i++) {
    const a = -0.95 + (i / 4) * 1.9;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.045, i === 2 ? 0.36 : 0.24, 4), paperMat(GOLD, { roughness: 0.32, metalness: 0.55, flat: true }));
    sp.position.set(Math.sin(a) * 0.17, 0.34 + (i === 2 ? 0.06 : 0), -0.02 + Math.cos(a) * 0.17); head.add(sp);
  }
  body.add(head);

  // Wide Fanned Jet-Black & Gold-Trimmed Raven Tail Feathers
  const tail = new THREE.Group(); tail.position.set(0, 0.02, -0.82);
  for (let i = -2; i <= 2; i++) {
    const tf = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 1.15 - Math.abs(i) * 0.12), paperMat(i === 0 ? SHEEN : JET, { flat: true }));
    tf.position.set(i * 0.16, 0, -0.45); tf.rotation.y = -i * 0.16; tail.add(tf);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.045, 0.16), paperMat(GOLD, { emissive: 0xb87c14, emissiveIntensity: 0.35 }));
    tip.position.set(i * 0.24, 0.005, -0.98 + Math.abs(i) * 0.08); tip.rotation.y = -i * 0.16; tail.add(tip);
  }
  body.add(tail);

  // Tucked Golden Bird Talons
  [-0.16, 0.16].forEach(tx => {
    const talon = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 4), paperMat(GOLD, { flat: true }));
    talon.rotation.x = -Math.PI * 0.65; talon.position.set(tx, -0.34, -0.22); body.add(talon);
  });

  // MASSIVE 2-TIER SWEEPING IMPERIAL RAVEN WINGS (Jet-black feathers + Royal Gold Filigree patterns!)
  const makeRavenWing = (side) => {
    const wp = new THREE.Group(); wp.position.set(side * 0.32, 0.14, 0.18);
    const wShape = new THREE.Shape();
    wShape.moveTo(0, 0.32); wShape.lineTo(1.25, 0.62); wShape.lineTo(2.75, 0.36);
    wShape.lineTo(3.15, -0.05); wShape.lineTo(2.55, -0.34); wShape.lineTo(2.25, -0.68);
    wShape.lineTo(1.55, -0.52); wShape.lineTo(1.15, -0.82); wShape.lineTo(0.45, -0.56);
    wShape.lineTo(0, -0.35); wShape.closePath();
    const wMain = new THREE.Mesh(new THREE.ExtrudeGeometry(wShape, { depth: 0.06, bevelEnabled: false }), paperMat(JET, { flat: true }));
    wMain.rotation.x = -Math.PI / 2;
    if (side < 0) wMain.scale.x = -1; wMain.castShadow = true; wp.add(wMain);

    // Gold imperial filigree leading-edge + royal chevron bars across the wings!
    const leadGold = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 0.12), paperMat(GOLD, { emissive: 0xc98a18, emissiveIntensity: 0.45 }));
    leadGold.position.set(side * 1.32, 0.04, 0.44); leadGold.rotation.y = side * 0.08; wp.add(leadGold);
    [0.85, 1.55, 2.2].forEach((wx, idx) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.72 - idx * 0.12), paperMat(idx === 1 ? CRIMSON : GOLD, { emissive: 0x8c5610, emissiveIntensity: 0.35 }));
      bar.position.set(side * wx, 0.04, 0.05 - idx * 0.05); bar.rotation.y = side * -0.22; wp.add(bar);
    });
    return wp;
  };
  const wingL = makeRavenWing(-1), wingR = makeRavenWing(1);
  body.add(wingL, wingR); root.add(body);
  root.scale.setScalar(scale);
  root.userData = { body, head, wingL, wingR, tail };
  return root;
}

// OPTIMIZED ARTICULATED PAPERCRAFT ORC & GOBLIN MONSTERS (Shared Geo/Mats -> Silky 60 FPS!)
const _mCache = {};
export function makePaperMonster(type = 'orc', scale = 1.0) {
  if (!_mCache.init) {
    _mCache.init = true;
    _mCache.orcTorso = new THREE.CylinderGeometry(0.38, 0.30, 0.82, 6);
    _mCache.gobTorso = new THREE.CylinderGeometry(0.25, 0.20, 0.56, 6);
    _mCache.orcLeg = new THREE.BoxGeometry(0.15, 0.46, 0.15);
    _mCache.gobLeg = new THREE.BoxGeometry(0.13, 0.34, 0.13);
    _mCache.orcSkull = new THREE.DodecahedronGeometry(0.26, 0);
    _mCache.gobSkull = new THREE.DodecahedronGeometry(0.21, 0);
    _mCache.orcEar = new THREE.ConeGeometry(0.06, 0.20, 4);
    _mCache.gobEar = new THREE.ConeGeometry(0.06, 0.36, 4);
    _mCache.eye = new THREE.BoxGeometry(0.065, 0.04, 0.05);
    _mCache.helm = new THREE.CylinderGeometry(0.27, 0.28, 0.18, 6);
    _mCache.horn = new THREE.ConeGeometry(0.05, 0.28, 4);
    _mCache.arm = new THREE.BoxGeometry(0.14, 0.48, 0.14);
    _mCache.orcWep = new THREE.ConeGeometry(0.11, 0.95, 5);
    _mCache.gobWep = new THREE.ConeGeometry(0.05, 0.62, 5);

    _mCache.mOrcSkin = paperMat(0x455936, { flat: true });
    _mCache.mGobSkin = paperMat(0x567038, { flat: true });
    _mCache.mOrcArm  = paperMat(0x2a2628, { flat: true });
    _mCache.mGobArm  = paperMat(0x4a382b, { flat: true });
    _mCache.mLeg     = paperMat(0x28221e);
    _mCache.mOrcEye  = paperMat(0xff4a2a, { emissive: 0xff2200, emissiveIntensity: 2.2 });
    _mCache.mGobEye  = paperMat(0xffe042, { emissive: 0xffb800, emissiveIntensity: 2.2 });
    _mCache.mHelm    = paperMat(0x30343c, { flat: true });
    _mCache.mHorn    = paperMat(0xd8d0c0, { flat: true });
    _mCache.mOrcWep  = paperMat(0x4b3528, { flat: true });
    _mCache.mGobWep  = paperMat(0x768090, { flat: true });
  }
  const g = new THREE.Group();
  const isOrc = type === 'orc';
  const skinMat = isOrc ? _mCache.mOrcSkin : _mCache.mGobSkin;
  const torso = new THREE.Mesh(isOrc ? _mCache.orcTorso : _mCache.gobTorso, isOrc ? _mCache.mOrcArm : _mCache.mGobArm);
  torso.position.y = isOrc ? 0.85 : 0.62; g.add(torso);
  [-0.16, 0.16].forEach(lx => {
    const leg = new THREE.Mesh(isOrc ? _mCache.orcLeg : _mCache.gobLeg, _mCache.mLeg);
    leg.position.set(lx, isOrc ? 0.23 : 0.17, 0); g.add(leg);
  });
  const head = new THREE.Group(); head.position.set(0, isOrc ? 1.42 : 1.05, 0.10);
  head.add(new THREE.Mesh(isOrc ? _mCache.orcSkull : _mCache.gobSkull, skinMat));
  [-1, 1].forEach(s => {
    const ear = new THREE.Mesh(isOrc ? _mCache.orcEar : _mCache.gobEar, skinMat);
    ear.rotation.z = -s * 1.25; ear.position.set(s * (isOrc ? 0.24 : 0.28), 0.04, 0); head.add(ear);
    const eye = new THREE.Mesh(_mCache.eye, isOrc ? _mCache.mOrcEye : _mCache.mGobEye);
    eye.position.set(s * 0.09, 0.04, 0.20); head.add(eye);
  });
  if (isOrc) {
    const helm = new THREE.Mesh(_mCache.helm, _mCache.mHelm); helm.position.y = 0.14; head.add(helm);
    [-1, 1].forEach(s => {
      const h = new THREE.Mesh(_mCache.horn, _mCache.mHorn);
      h.position.set(s * 0.24, 0.22, 0); h.rotation.z = -s * 0.7; head.add(h);
    });
  }
  const armR = new THREE.Group(); armR.position.set(isOrc ? 0.42 : 0.28, isOrc ? 1.10 : 0.80, 0);
  const aMesh = new THREE.Mesh(_mCache.arm, skinMat); aMesh.position.y = -0.18;
  const wep = new THREE.Mesh(isOrc ? _mCache.orcWep : _mCache.gobWep, isOrc ? _mCache.mOrcWep : _mCache.mGobWep);
  wep.position.set(0, 0.22, 0.28); wep.rotation.x = 0.8; armR.add(aMesh, wep);
  g.add(head, armR);
  g.scale.setScalar(scale);
  g.userData = { armR, head };
  return g;
}

// WHITE-BEARDED LONG-SILVER-HAIRED WIZARD (Elder for Scene 05)
export function makeElderWizard(scale = 1.12) {
  const g = makeArticulatedHero({ cloak: 0xc8c4bc, tunic: 0xe6e2d8, hat: 0x727884, staff: false, scale: 1.0 });
  // Long flowing white beard cascading down chest
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.72, 6), paperMat(0xf7f4ec, { flat: true }));
  beard.rotation.x = Math.PI; beard.position.set(0, -0.32, 0.16); beard.castShadow = true;
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.08), paperMat(0xfaf8f2));
  mustache.position.set(0, -0.06, 0.23);
  // Long silver-white hair cascading down shoulders & back
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.18), paperMat(0xe2e6ee, { flat: true }));
  hairBack.position.set(0, -0.22, -0.18); hairBack.castShadow = true;
  const hairL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.18), paperMat(0xe6eaf2, { flat: true }));
  hairL.position.set(-0.22, -0.18, -0.02);
  const hairR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.18), paperMat(0xe6eaf2, { flat: true }));
  hairR.position.set( 0.22, -0.18, -0.02);
  g.userData.head.add(beard, mustache, hairBack, hairL, hairR);

  // Glowing wooden wizard staff in LEFT hand so RIGHT hand is free to hold & drop the One Ring!
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 2.25, 6), paperMat(0x6e472b));
  staff.position.set(-0.04, 0.05, 0.18); staff.castShadow = true;
  const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), paperMat(0xfff4c2, { emissive: 0xffd058, emissiveIntensity: 1.8, flat: true }));
  tip.position.set(-0.04, 1.22, 0.18);
  g.userData.armL.add(staff, tip);
  g.scale.setScalar(scale);
  return g;
}

// AUTHENTIC 8-SIDED PAPERCRAFT DIE (D8 OCTAHEDRON) — FACE 8 STARTS BLACK, TURNS BLAZING RED ON CRITICAL LANDING!
export function makeD8Die(radius = 1.62) {
  const dieGroup = new THREE.Group();
  const V = [
    new THREE.Vector3( 0,  radius,  0), // 0 top
    new THREE.Vector3( 0, -radius,  0), // 1 bottom
    new THREE.Vector3( radius, 0,  0),  // 2 +X
    new THREE.Vector3(-radius, 0,  0),  // 3 -X
    new THREE.Vector3( 0,  0,  radius), // 4 +Z
    new THREE.Vector3( 0,  0, -radius), // 5 -Z
  ];
  const faces = [
    { idx: [0, 4, 2], num: 8 },
    { idx: [0, 2, 5], num: 3 },
    { idx: [0, 5, 3], num: 5 },
    { idx: [0, 3, 4], num: 2 },
    { idx: [1, 2, 4], num: 1 },
    { idx: [1, 5, 2], num: 6 },
    { idx: [1, 3, 5], num: 4 },
    { idx: [1, 4, 3], num: 7 },
  ];
  const makeFaceTex = (num, critRed = false) => {
    return makeCanvasTex(`d8_v7_face_${num}_${critRed ? 'red' : 'blk'}`, 256, 256, (ctx, w, h) => {
      ctx.fillStyle = critRed ? '#ffe48c' : '#f4e7cb';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = critRed ? '#d42010' : '#a8823c';
      ctx.lineWidth = critRed ? 13 : 9;
      ctx.beginPath(); ctx.moveTo(w * 0.5, 18); ctx.lineTo(w - 18, h - 18); ctx.lineTo(18, h - 18); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = critRed ? '#7a0e06' : '#362314'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(w * 0.5, 34); ctx.lineTo(w - 34, h - 28); ctx.lineTo(34, h - 28); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = critRed ? '#d9160a' : '#16110d';
      ctx.font = 'bold 106px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(num), w * 0.5, h * 0.64);
      addPaperFiber(ctx, w, h, 0.08, num * 31 + (critRed ? 99 : 0));
    });
  };
  const tex8Black = makeFaceTex(8, false);
  const tex8Red   = makeFaceTex(8, true);
  faces.forEach(f => {
    const [a, b, c] = f.idx.map(i => V[i]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      a.x, a.y, a.z,  b.x, b.y, b.z,  c.x, c.y, c.z
    ], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([
      0.5, 1.0,  0.0, 0.0,  1.0, 0.0
    ], 2));
    geo.computeVertexNormals();
    const mat = paperMat(0xffffff, {
      map: f.num === 8 ? tex8Black : makeFaceTex(f.num, false),
      emissive: 0x000000,
      emissiveIntensity: 0,
      flat: true
    });
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    if (f.num === 8) {
      dieGroup.userData.critMat = mat;
      dieGroup.userData.tex8Black = tex8Black;
      dieGroup.userData.tex8Red = tex8Red;
    }
    dieGroup.add(m);
  });
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(radius * 1.004, 0)),
    new THREE.LineBasicMaterial({ color: 0x2b1d12 })
  );
  dieGroup.add(edges);
  return dieGroup;
}

// TRUE FULL-VOLUME 3D SCULPTED PAPERCRAFT BẾ MÔN VƯƠNG (khớp boss gatelord của game)
export function makeAuthenticGateLord() {
  const root = new THREE.Group();
  const STONE = 0x4d4a56, STONE_D = 0x2e2b35, STONE_L = 0x6e6a78, DOOR = 0x2a2320,
        GOLD = 0xe0b245, GOLD_D = 0x9b7226, STEEL = 0x5a6170, STEEL_D = 0x2e333d,
        STEEL_L = 0x8a92a4, RED = 0xff4a3a, BR = 0x9c8a62, BR_D = 0x5e5238, BR_L = 0xcdb98e;

  // 1. MASSIVE 3D SCULPTED ARCHED STONE GATE MONOLITH WITH DEEP RECESSED GOLDEN PORTAL
  const gateCard = new THREE.Group(); gateCard.position.set(0, 0, -1.6);
  const pilGeo = new THREE.BoxGeometry(2.4, 7.6, 1.5);
  const pilL = new THREE.Mesh(pilGeo, paperMat(STONE, { flat: true })); pilL.position.set(-3.1, 3.8, 0); pilL.castShadow = true;
  const pilR = new THREE.Mesh(pilGeo, paperMat(STONE, { flat: true })); pilR.position.set( 3.1, 3.8, 0); pilR.castShadow = true;
  const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.6, 1.7), paperMat(STONE_D, { flat: true })); trimL.position.set(-4.0, 3.8, 0.05);
  const trimR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.6, 1.7), paperMat(STONE_D, { flat: true })); trimR.position.set( 4.0, 3.8, 0.05);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.65, 1.7), paperMat(STONE, { flat: true })); lintel.position.set(0, 7.35, 0);
  const crownBar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.55, 1.9), paperMat(STONE_L, { flat: true })); crownBar.position.set(0, 7.85, 0.05);
  // Gold arch trim framing the deep glowing golden portal
  const archTrim = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.24, 6, 14, Math.PI), paperMat(GOLD_D, { flat: true }));
  archTrim.position.set(0, 4.45, 0.65);
  const portalGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 6.2),
    paperMat(0xffe888, { emissive: GOLD, emissiveIntensity: 2.3 })
  );
  portalGlow.position.set(0, 3.1, -0.15);
  const portalArch = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 16, 0, Math.PI),
    paperMat(0xffe888, { emissive: GOLD, emissiveIntensity: 2.3 })
  );
  portalArch.position.set(0, 4.45, -0.14);
  const doorStep = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 1.8), paperMat(DOOR, { flat: true })); doorStep.position.set(0, 0.22, 0.15);
  gateCard.add(pilL, pilR, trimL, trimR, lintel, crownBar, archTrim, portalGlow, portalArch, doorStep);

  // 2. CHUNKY 3D TARNISHED BRONZE BARREL ARMOR BODY + GOLDEN KEYHOLE SEAL + STEEL GREAVES!
  const bodyCard = new THREE.Group(); bodyCard.position.set(0, 1.4, 0.2);
  // Armored 3D legs & steel greaves
  [-0.85, 0.85].forEach(lx => {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.45, 1.15), paperMat(STEEL_D, { flat: true }));
    boot.position.set(lx, -0.68, 0); boot.castShadow = true; bodyCard.add(boot);
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 1.25), paperMat(STEEL_L, { flat: true }));
    knee.position.set(lx, 0.05, 0.06); bodyCard.add(knee);
  });
  // Broad sculpted tarnished bronze barrel cuirass (#9c8a62 / #5e5238 / #cdb98e)
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.42, 1.0, 8), paperMat(BR_D, { flat: true }));
  waist.position.y = 0.65; waist.scale.set(1.15, 1, 0.78);
  const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.72, 2.75, 8), paperMat(BR, { flat: true }));
  cuirass.position.y = 2.35; cuirass.scale.set(1.12, 1, 0.72); cuirass.castShadow = true;
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.45, 0.55), paperMat(BR_L, { flat: true }));
  chestPlate.position.set(0, 3.05, 1.15);
  // Horizontal dark bronze belt bands
  [1.15, 1.8].forEach(by => {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.85, 0.16, 8), paperMat(BR_D, { flat: true }));
    band.position.y = by; band.scale.set(1.14, 1, 0.75); bodyCard.add(band);
  });
  // Iconic 3D Golden Circular Lock/Keyhole Seal protruding from center of chest!
  const lockOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.75, 0.24, 14), paperMat(BR_L, { flat: true }));
  lockOuter.rotation.x = Math.PI / 2; lockOuter.position.set(0, 2.45, 1.42);
  const lockGold = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.15, 8, 16), paperMat(GOLD, { emissive: 0xb87a14, emissiveIntensity: 0.45, roughness: 0.4, metalness: 0.45 }));
  lockGold.position.set(0, 2.45, 1.54);
  const lockHole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 10), paperMat(DOOR, { flat: true }));
  lockHole.rotation.x = Math.PI / 2; lockHole.position.set(0, 2.45, 1.54);
  bodyCard.add(waist, cuirass, chestPlate, lockOuter, lockGold, lockHole);

  // 3. SCULPTED 3D HORNED STEEL HELM + BLAZING RED VISOR SLITS + 4 SHARP 3D WHITE FANGS!
  const helmCard = new THREE.Group(); helmCard.position.set(0, 5.25, 0.55);
  const helmMain = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.75, 1.85), paperMat(STEEL, { flat: true }));
  helmMain.position.y = 0.62; helmMain.castShadow = true;
  const helmCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.45, 0.55, 6), paperMat(STEEL_L, { flat: true }));
  helmCrown.position.y = 1.65;
  const visorBand = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.44, 0.35), paperMat(STEEL_D, { flat: true }));
  visorBand.position.set(0, 0.78, 0.85);
  // Blazing crimson-red 3D eye slits!
  [-0.52, 0.52].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.17, 0.16), paperMat(RED, { emissive: 0xff1e0a, emissiveIntensity: 3.4 }));
    eye.position.set(ex, 0.78, 1.02); helmCard.add(eye);
    // Sweeping 3D horizontal curved steel horns flaring wide to both sides (exact bosses.js silhouette!)
    const s = Math.sign(ex);
    const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 5), paperMat(STEEL_L, { flat: true }));
    horn1.position.set(s * 1.65, 1.25, 0.05); horn1.rotation.z = -s * 1.18; horn1.castShadow = true; helmCard.add(horn1);
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 5), paperMat(STEEL_D, { flat: true }));
    hornTip.position.set(s * 2.38, 1.58, 0.08); hornTip.rotation.z = -s * 0.75; helmCard.add(hornTip);
  });
  // 4 Sharp 3D White Fangs hanging from the bottom jaw of the helm!
  for (let f = 0; f < 4; f++) {
    const fx = -0.66 + f * 0.44;
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.46, 4), paperMat(0xe8e4da, { flat: true }));
    fang.rotation.x = Math.PI; fang.position.set(fx, -0.34, 0.84); helmCard.add(fang);
  }
  helmCard.add(helmMain, helmCrown, visorBand);

  // 4. HEAVY 3D STEEL PAULDRONS, BENT ARMS & GAUNTLETS!
  const make3DArm = (s) => {
    const ag = new THREE.Group(); ag.position.set(s * 2.55, 4.6, 0.35);
    // Rounded steel shoulder pauldron + dark angled guard
    const pld = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), paperMat(STEEL_L, { flat: true }));
    pld.scale.set(1.15, 0.82, 1.05); pld.position.set(s * 0.15, 0.28, 0); pld.castShadow = true;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.48, 1.15), paperMat(STEEL_D, { flat: true }));
    guard.position.set(s * 0.25, 0.72, 0); guard.rotation.z = -s * 0.28;
    // Thick bent 3D steel upper & lower arm + heavy iron gauntlet
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.45, 6), paperMat(STEEL, { flat: true }));
    upper.position.set(s * 0.35, -0.75, 0.1); upper.rotation.z = s * 0.22; upper.castShadow = true;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.35, 6), paperMat(STEEL, { flat: true }));
    lower.position.set(s * 0.22, -1.85, 0.42); lower.rotation.x = -0.45; lower.castShadow = true;
    const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 0), paperMat(STEEL_D, { flat: true }));
    fist.position.set(s * 0.15, -2.55, 0.68); fist.castShadow = true;
    ag.add(pld, guard, upper, lower, fist);
    return ag;
  };
  const armL = make3DArm(-1), armR = make3DArm(1);

  // Real 3D rattling forged iron chain links bridging his gauntlets back to the towering golden gate!
  const chains = [];
  [-1, 1].forEach(s => {
    const chGroup = new THREE.Group();
    for (let k = 0; k < 11; k++) {
      const u = k / 10;
      const link = new THREE.Mesh(
        new THREE.TorusGeometry(0.20, 0.06, 6, 10),
        paperMat(0x4a505c, { roughness: 0.45, metalness: 0.55 })
      );
      link.position.set(s * lerp(2.7, 3.6, u), lerp(2.1, 4.6, u) - Math.sin(u * Math.PI) * 0.55, lerp(0.95, -1.1, u));
      link.rotation.y = k % 2 === 0 ? 0.3 : 1.8;
      chGroup.add(link);
    }
    root.add(chGroup); chains.push(chGroup);
  });

  const eyeGlowL = pointLight(0xff2814, 2.5, 9); eyeGlowL.position.set(-0.5, 6.0, 1.6);
  const eyeGlowR = pointLight(0xff2814, 2.5, 9); eyeGlowR.position.set( 0.5, 6.0, 1.6);
  const gateGlow = pointLight(0xffbe38, 6.5, 24); gateGlow.position.set(0, 3.8, -0.6);

  root.add(gateCard, bodyCard, helmCard, armL, armR, eyeGlowL, eyeGlowR, gateGlow);
  root.userData = { gateCard, bodyCard, helmCard, armL, armR, chains, gateGlow, eyeGlowL, eyeGlowR };
  return root;
}

export function setupEnvironment(opts) {
  resetScene();
  scene.background = srgb(opts.sky);
  scene.fog = new THREE.FogExp2(0xffffff, opts.fogDensity ?? 0.014); scene.fog.color.copy(srgb(opts.fog || opts.sky));

  const hemi = reg(new THREE.HemisphereLight(opts.hemiSky || 0xfff3de, opts.hemiGround || 0x4b5c3e, opts.hemiInt ?? 0.78));
  scene.add(hemi);

  const key = reg(new THREE.DirectionalLight(opts.keyCol || 0xfff0d4, opts.keyInt ?? 1.45));
  key.position.set(opts.keyPos?.[0] ?? 15, opts.keyPos?.[1] ?? 19, opts.keyPos?.[2] ?? 11);
  key.castShadow = Q.shadows;
  key.shadow.mapSize.set(Q.shadowMap, Q.shadowMap);
  key.shadow.camera.left = -24; key.shadow.camera.right = 24;
  key.shadow.camera.top = 24; key.shadow.camera.bottom = -24;
  key.shadow.camera.near = 2; key.shadow.camera.far = 70;
  key.shadow.bias = -0.0006;
  scene.add(key);

  const rim = reg(new THREE.DirectionalLight(opts.rimCol || 0x9fc4f0, opts.rimInt ?? 0.42));
  rim.position.set(-14, 10, -16); scene.add(rim);

  if (opts.groundStyle !== 'none') {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      paperMat(opts.groundTint || 0xffffff, { map: getGroundTexture(opts.groundStyle || 'hills') })
    );
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = Q.shadows; scene.add(ground);
  }

  camera.fov = opts.fov || 28; camera.userData.baseFov = camera.fov; camera.updateProjectionMatrix();
  return { key, hemi, rim };
}

const camTarget = new THREE.Vector3();
export function setCam(pos, look, kick = 0) {
    camera.position.set(pos[0], pos[1], pos[2]);
  camTarget.set(look[0], look[1], look[2]);
  if (kick > 0.001) {
    const k = CLOCK.t * 42;
    camera.position.x += Math.sin(k * 1.3) * kick;
    camera.position.y += Math.cos(k * 1.9) * kick * 0.8;
  }
  camera.lookAt(camTarget);
}

/** Texture của game (giấy của World) không được dispose: player.js đưa vào đây trước khi dựng. */
export const KEEP = new Set();

/** Dọn toàn bộ: geometry, vật liệu, texture trong cảnh và các bộ nhớ đệm; gọi sau mỗi phim. */
export function disposeKit() {
  const seen = new Set();
  const killTex = (t) => { if (t && t.isTexture && !seen.has(t) && !KEEP.has(t)) { seen.add(t); t.dispose(); } };
  scene.traverse((o) => {
    if (o.isLight && o.shadow && o.shadow.dispose) o.shadow.dispose();
    if (o.geometry) o.geometry.dispose();
    if (o.material) for (const m of [].concat(o.material)) { for (const k of Object.keys(m)) killTex(m[k]); m.dispose(); }
  });
  for (const t of texCache.values()) killTex(t);
  texCache.clear();
  for (const k of Object.keys(_mCache)) { const v = _mCache[k]; if (v && v.dispose) v.dispose(); delete _mCache[k]; }
  for (const o of EXTRA.splice(0)) { try { o.dispose(); } catch (e) { /* ok */ } }
  scene.clear(); LIGHTS.length = 0; _saved = null;
  ST.update = () => {};
}
/** Đối tượng tự tạo ngoài cây cảnh (texture sống...) cần dispose cuối phim. */
export const EXTRA = [];
