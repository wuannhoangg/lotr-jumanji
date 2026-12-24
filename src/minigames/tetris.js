// Thợ Đá Hầm Sâu / Deep Hall Masonry
// Adapted from parzibyte/tetris-javascript (MIT) — 100% self-contained papercraft ES module.

import { fitPlay, typingInField, buzz } from './keypad.js';

function mulberry32(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ensureStyle(id, css) {
  if (typeof document === 'undefined') return;
  if (document.getElementById(id)) return;
  const s = document.createElement('style');
  s.id = id;
  s.textContent = css;
  document.head.appendChild(s);
}

const STYLE_ID = 'mg-tetris-paper-css';
const CSS = `
.mgt-wrap {
  font-family: 'Noto Serif Paper', 'Noto Serif', Georgia, serif;
  color: #3a291c;
  background: #f6efe2;
  background-image: radial-gradient(rgba(180,83,47,0.06) 1px, transparent 0),
                    radial-gradient(rgba(58,41,28,0.04) 1px, transparent 0);
  background-size: 18px 18px;
  background-position: 0 0, 9px 9px;
  border: 2px solid #c9a97a;
  border-radius: 12px;
  padding: 14px;
  max-width: 470px;
  margin: 0 auto;
  box-shadow: 0 4px 0 #c9a97a, 0 10px 24px rgba(58,41,28,0.16);
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  box-sizing: border-box;
}
.mgt-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 8px;
  margin-bottom: 10px;
}
.mgt-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: #3a291c;
  letter-spacing: 0.01em;
}
.mgt-sub {
  font-size: 0.78rem;
  color: #6b523b;
  margin-top: 2px;
}
.mgt-stats {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.mgt-pill {
  background: #efe4cf;
  border: 1.5px solid #c9a97a;
  border-radius: 8px;
  padding: 4px 9px;
  font-size: 0.8rem;
  font-weight: 700;
  box-shadow: 0 2px 0 #d8be96;
  white-space: nowrap;
}
.mgt-pill strong {
  color: #b4532f;
}
.mgt-body {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: center;
}
.mgt-board-frame {
  flex: 0 1 auto;
  min-width: 0;
  touch-action: none;
  background: #e9dcc4;
  border: 2px solid #8c6a43;
  border-radius: 8px;
  padding: 5px;
  box-shadow: inset 0 2px 6px rgba(58,41,28,0.18), 0 3px 0 #c9a97a;
}
.mgt-canvas {
  display: block;
  /* v9 ui-sweep: the board follows the free height (head, padding and controls taken off), never taller than 352px, so on a short
     window the whole board and the buttons stay in view without scrolling. Width follows from the 220:352 ratio. */
  --mgt-h: clamp(150px, calc(100dvh - 232px), 352px);
  width: min(220px, calc(var(--mgt-h) * 0.625));
  max-width: 100%;
  height: auto;
  aspect-ratio: 220 / 352;
  touch-action: none;
  border-radius: 4px;
  background: #f9f3e7;
}
.mgt-side {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1 1 0;
  min-width: 86px;
  max-width: 132px;
}
.mgt-card {
  background: #fbf6ec;
  border: 1.5px solid #c9a97a;
  border-radius: 8px;
  padding: 8px;
  text-align: center;
  box-shadow: 0 2px 0 #d8be96;
}
.mgt-card-lbl {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #7c5f43;
  margin-bottom: 6px;
  font-weight: 700;
}
.mgt-next-canvas {
  display: block;
  width: 88px;
  max-width: 100%;
  height: auto;
  aspect-ratio: 88 / 68;
  margin: 0 auto;
  background: #f3e9d6;
  border: 1px dashed #c9a97a;
  border-radius: 4px;
}
.mgt-tiers {
  font-size: 12px;
  line-height: 1.45;
  text-align: left;
  color: #5a422d;
}
.mgt-tiers div {
  display: flex;
  justify-content: space-between;
  gap: 6px;
}
.mgt-tiers .mgt-hit {
  color: #b4532f;
  font-weight: 700;
}
.mgt-controls {
  display: none;
  grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(0, 1.25fr);
  gap: 6px;
  margin-top: 10px;
}
/* Virtual buttons only on touch devices */
@media (pointer: coarse), (any-pointer: coarse) {
  .mgt-controls { display: grid; }
  .mgt-canvas { --mgt-h: clamp(150px, calc(100dvh - 290px), 352px); }
}
/* Short windows: tighter box, so the board gets the room */
@media (max-height: 720px) {
  .mgt-wrap { padding: 8px 10px; }
  .mgt-header { padding-bottom: 5px; margin-bottom: 6px; }
  .mgt-body { gap: 8px; }
  .mgt-side { gap: 6px; }
  .mgt-card { padding: 5px 6px; }
  .mgt-card-lbl { margin-bottom: 3px; }
  .mgt-controls { margin-top: 6px; gap: 5px; }
  .mgt-btn { min-height: 44px; padding: 4px; }
  .mgt-banner { margin-top: 4px; min-height: 0; }
}
.mgt-btn {
  font-family: inherit;
  background: #fbf6ec;
  color: #3a291c;
  border: 1.5px solid #9c7a50;
  border-radius: 8px;
  padding: 9px 4px;
  font-size: 0.92rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 3px 0 #b89463;
  transition: transform 0.06s ease, box-shadow 0.06s ease, background 0.1s;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  min-height: 56px;
  min-width: 48px;
  font-size: 1.25rem;
}
@media (hover: hover) {
  .mgt-btn:hover {
    background: #f2e5ce;
  }
}
.mgt-btn:active {
  transform: translateY(2px);
  box-shadow: 0 1px 0 #b89463;
}
.mgt-btn-drop {
  background: #b4532f;
  color: #f6efe2;
  border-color: #7d361c;
  box-shadow: 0 3px 0 #7d361c;
}
.mgt-btn-drop {
  font-size: 0.95rem;
}
@media (hover: hover) {
  .mgt-btn-drop:hover {
    background: #c45e38;
  }
}
.mgt-banner {
  margin-top: 8px;
  text-align: center;
  font-size: 0.82rem;
  color: #6b523b;
  min-height: 1.2em;
}
/* phone / short window: see fitPlay; the board takes the free height, buttons sit at the thumbs */
html .mgt-wrap.mg-fit { position: relative; }
html .mgt-wrap.mg-fit .mgt-header { border: 0; padding: 0; margin: 0; justify-content: center; }
html .mgt-wrap.mg-fit .mgt-pill { padding: 4px 10px; font-size: 14px; }
html .mgt-wrap.mg-fit .mgt-body.mg-box { flex-direction: row; gap: 8px; align-items: flex-start; justify-content: center; }
html .mgt-wrap.mg-fit .mgt-side { flex: 0 0 100px; min-width: 0; gap: 6px; }
html .mgt-wrap.mg-fit .mgt-card { padding: 5px; }
html .mgt-wrap.mg-fit .mgt-card-lbl { margin-bottom: 3px; letter-spacing: 0; }
html .mgt-wrap.mg-fit .mgt-tiers div { flex-wrap: wrap; justify-content: flex-start; column-gap: 4px; line-height: 1.3; }
html .mgt-wrap.mg-fit .mgt-board-frame { flex: none; padding: 3px; }
html .mgt-wrap.mg-fit .mgt-canvas { width: auto; max-width: none; height: min(100cqh - 10px, (100cqw - 118px) * 1.6); }
html .mgt-wrap.mg-fit .mgt-controls { display: grid; margin: 0; gap: 6px; }
html .mgt-wrap.mg-fit .mgt-btn { min-width: 0; min-height: 64px; padding: 4px; }
html .mgt-wrap.mg-fit .mgt-banner { margin: 0; min-height: 0; font-size: 13px; }
html .mgt-wrap.mg-fit .mgt-banner:empty { display: none; }
html .mgt-wrap.mg-fit.mg-side { display: block; }
html .mgt-wrap.mg-fit.mg-side > .mg-box { position: absolute; inset: 0 0 0 0; align-items: center; }
html .mgt-wrap.mg-fit.mg-side .mgt-canvas { height: min(100cqh - 10px, (100cqw - 340px) * 1.6); }
html .mgt-wrap.mg-fit.mg-side .mgt-side { display: contents; }
html .mgt-wrap.mg-fit.mg-side .mgt-card { position: absolute; top: 0; width: 158px; box-sizing: border-box; }
html .mgt-wrap.mg-fit.mg-side .mgt-card:first-child { left: 0; top: 38px; }
html .mgt-wrap.mg-fit.mg-side .mgt-card:last-child { right: 0; }
html .mgt-wrap.mg-fit.mg-side .mgt-next-canvas { width: 66px; }
html .mgt-wrap.mg-fit.mg-side > .mg-top { position: absolute; top: 0; left: 0; width: 158px; z-index: 2; }
html .mgt-wrap.mg-fit.mg-side .mgt-stats { justify-content: center; flex-wrap: nowrap; gap: 4px; }
html .mgt-wrap.mg-fit.mg-side .mgt-pill { padding: 3px 6px; font-size: 13px; }
html .mgt-wrap.mg-fit.mg-side > .mg-bottom { position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; pointer-events: none; }
html .mgt-wrap.mg-fit.mg-side .mgt-controls { grid-template-columns: 76px 76px 1fr 76px 76px; grid-template-rows: 62px 62px; }
html .mgt-wrap.mg-fit.mg-side .mgt-btn { min-height: 0; pointer-events: auto; }
html .mgt-wrap.mg-fit.mg-side [data-act="left"] { grid-area: 2 / 1; }
html .mgt-wrap.mg-fit.mg-side [data-act="right"] { grid-area: 2 / 2; }
html .mgt-wrap.mg-fit.mg-side [data-act="down"] { grid-area: 1 / 1 / 2 / 3; }
html .mgt-wrap.mg-fit.mg-side [data-act="rot"] { grid-area: 1 / 4 / 2 / 6; }
html .mgt-wrap.mg-fit.mg-side [data-act="drop"] { grid-area: 2 / 4 / 3 / 6; }
.mgt-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
.mgt-spec-icon {
  font-size: 2rem;
  margin-bottom: 6px;
}
`;

const COLS = 10;
const ROWS = 16;
const CELL = 22; // 220 x 352 logical px

const PIECES = [
  { name: 'I', rune: 'ᛁ', color: '#4c7380', edge: '#2f4b54', cells: [[0,1],[1,1],[2,1],[3,1]] },
  { name: 'O', rune: 'ᛟ', color: '#c4922c', edge: '#856017', cells: [[1,0],[2,0],[1,1],[2,1]] },
  { name: 'T', rune: 'ᛏ', color: '#8f4f6b', edge: '#5c2e42', cells: [[1,0],[0,1],[1,1],[2,1]] },
  { name: 'S', rune: 'ᛊ', color: '#4e7a56', edge: '#2e4f34', cells: [[1,0],[2,0],[0,1],[1,1]] },
  { name: 'Z', rune: 'ᛉ', color: '#b4532f', edge: '#753118', cells: [[0,0],[1,0],[1,1],[2,1]] },
  { name: 'J', rune: 'ᛃ', color: '#586994', edge: '#334061', cells: [[0,0],[0,1],[1,1],[2,1]] },
  { name: 'L', rune: 'ᛚ', color: '#b87638', edge: '#7a4a1c', cells: [[2,0],[0,1],[1,1],[2,1]] },
];

const TEXT = {
  vi: {
    lines: 'Hàng',
    time: 'Giờ',
    next: 'Khối kế',
    goal: 'Mốc thưởng',
    drop: 'Thả',
    rot: 'Xoay',
    hint: '',
    hintTouch: '',
    spectator: 'Đang xem xếp đá khắc chữ.',
    tiers: ['Cá bầy', 'Hiếm', 'Vực sâu', 'Một trong một tỷ'],
    doneWin: (l, s) => `Xếp kín ${l} hàng (${s} điểm).`,
    doneTop: (l, s) => `Đá chạm đỉnh sau ${l} hàng (${s} điểm).`,
  },
  en: {
    lines: 'Lines',
    time: 'Time',
    next: 'Next',
    goal: 'Rewards',
    drop: 'Drop',
    rot: 'Rotate',
    hint: '',
    hintTouch: '',
    spectator: 'Watching Deep Hall Masonry.',
    tiers: ['Schooler', 'Rare', 'Deep Cut', 'One in a Krillion'],
    doneWin: (l, s) => `Cleared ${l} lines (${s} pts).`,
    doneTop: (l, s) => `Stack full at ${l} lines (${s} pts).`,
  },
};

// Line targets for [schooler, rare, deep, krillion] (60 s). Calibrated with a
// heuristic stacking bot at 1.9 s/piece: ~5% of normal players reach krillion.
function lineTargets(diff) {
  if (diff === 'hard') return [6, 10, 14, 18];
  if (diff === 'easy') return [4, 6, 8, 11];
  return [5, 8, 11, 14];
}

function tierForLines(lines, diff) {
  const [s, r, d, k] = lineTargets(diff);
  if (lines >= k) return 'krillion';
  if (lines >= d) return 'deep';
  if (lines >= r) return 'rare';
  if (lines >= s) return 'schooler';
  return 'miss';
}

export default {
  id: 'tetris',
  category: 'puzzle',
  roles: ['trial', 'trap', 'gate'],
  title: {
    vi: 'Thợ Đá Hầm Sâu',
    en: 'Deep Hall Masonry',
  },
  subtitle: {
    vi: 'Xếp kín hàng đá trong 60 giây',
    en: 'Fill full rows in 60 s',
  },
  controls: {
    vi: '← → di chuyển · ↑ xoay · ↓ hạ · Space thả nhanh',
    en: '← → move · ↑ rotate · ↓ soft drop · Space hard drop',
  },
  controlsTouch: {
    vi: 'Vuốt ngang để dời, chạm để xoay, vuốt xuống để thả',
    en: 'Swipe to move, tap to turn, swipe down to drop',
  },
  credit: 'Adapted from parzibyte/tetris-javascript (MIT)',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];
    const diff = opts.difficulty || 'normal';

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgt-wrap';
      wrap.innerHTML = `
        <div class="mgt-spec">
          <div class="mgt-spec-icon">⚒️</div>
          <div>${T.spectator}</div>
        </div>
      `;
      container.appendChild(wrap);
      return () => {};
    }

    const coarse =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(any-pointer: coarse)').matches);
    const targets = lineTargets(diff);
    const rand = mulberry32((opts.seed ?? 1337) ^ 0x54455452);
    const baseDropMs = diff === 'hard' ? 350 : diff === 'easy' ? 560 : 450;

    // 7-bag generator for fair distribution
    let bag = [];
    function nextPieceTemplate() {
      if (bag.length === 0) {
        bag = PIECES.map((_, i) => i);
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      return PIECES[bag.pop()];
    }

    // Build DOM
    const wrap = document.createElement('div');
    wrap.className = 'mgt-wrap';
    wrap.innerHTML = `
      <div class="mg-top">
      <div class="mgt-header">
        <div class="mgt-stats">
          <div class="mgt-pill">${T.lines}: <strong data-el="lines">0</strong></div>
          <div class="mgt-pill">${T.time}: <strong data-el="time">60</strong> s</div>
        </div>
      </div>
      </div>
      <div class="mgt-body mg-box">
        <div class="mgt-board-frame">
          <canvas class="mgt-canvas" width="${COLS * CELL}" height="${ROWS * CELL}"></canvas>
        </div>
        <div class="mgt-side">
          <div class="mgt-card">
            <div class="mgt-card-lbl">${T.next}</div>
            <canvas class="mgt-next-canvas" width="88" height="68"></canvas>
          </div>
          <div class="mgt-card">
            <div class="mgt-card-lbl">${T.goal}</div>
            <div class="mgt-tiers" data-el="tiers">
              <div data-t="${targets[0]}"><span>${targets[0]}+</span><span>${T.tiers[0]}</span></div>
              <div data-t="${targets[1]}"><span>${targets[1]}+</span><span>${T.tiers[1]}</span></div>
              <div data-t="${targets[2]}"><span>${targets[2]}+</span><span>${T.tiers[2]}</span></div>
              <div data-t="${targets[3]}"><span>${targets[3]}+</span><span>${T.tiers[3]}</span></div>
            </div>
          </div>
        </div>
      </div>
      <div class="mg-bottom">
      <div class="mgt-controls">
        <button type="button" class="mgt-btn" data-act="left" aria-label="${lang === 'vi' ? 'Trái' : 'Left'}">◀</button>
        <button type="button" class="mgt-btn" data-act="right" aria-label="${lang === 'vi' ? 'Phải' : 'Right'}">▶</button>
        <button type="button" class="mgt-btn" data-act="down" aria-label="${lang === 'vi' ? 'Xuống' : 'Down'}">▼</button>
        <button type="button" class="mgt-btn" data-act="rot" aria-label="${lang === 'vi' ? 'Xoay' : 'Rotate'}">⟳</button>
        <button type="button" class="mgt-btn mgt-btn-drop" data-act="drop">${T.drop}</button>
      </div>
      <div class="mgt-banner" data-el="banner" role="status">${coarse ? T.hintTouch : T.hint}</div>
      </div>
    `;
    container.appendChild(wrap);

    const canvas = wrap.querySelector('.mgt-canvas');
    const ctx = canvas.getContext('2d');
    const nextCanvas = wrap.querySelector('.mgt-next-canvas');
    const nctx = nextCanvas.getContext('2d');
    const linesEl = wrap.querySelector('[data-el="lines"]');
    const timeEl = wrap.querySelector('[data-el="time"]');
    const bannerEl = wrap.querySelector('[data-el="banner"]');
    const tierRows = Array.from(wrap.querySelectorAll('[data-t]'));
    const disposeFit = fitPlay(wrap);

    // HiDPI scaling
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = COLS * CELL * dpr;
    canvas.height = ROWS * CELL * dpr;
    ctx.scale(dpr, dpr);

    nextCanvas.width = 88 * dpr;
    nextCanvas.height = 68 * dpr;
    nctx.scale(dpr, dpr);

    // Game state
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    let lines = 0;
    let score = 0;
    let timeLeft = 60;
    let finished = false;
    let disposed = false;
    let flashRows = [];
    let flashUntil = 0;

    let current = null;
    let gId = null; // board gesture pointer
    let upcoming = nextPieceTemplate();

    function spawnPiece() {
      const tpl = upcoming;
      upcoming = nextPieceTemplate();
      current = {
        tpl,
        cells: tpl.cells.map(([x, y]) => [x, y]),
        x: 3,
        y: 0,
      };
      drawNext();
      if (!canPlace(current.cells, current.x, current.y)) {
        endGame(true);
      }
    }

    function canPlace(cells, ox, oy) {
      for (const [cx, cy] of cells) {
        const nx = ox + cx;
        const ny = oy + cy;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
        if (ny >= 0 && grid[ny][nx]) return false;
      }
      return true;
    }

    function rotateCurrent() {
      if (!current || finished) return;
      if (current.tpl.name === 'O') return;
      // Rotate around bounding box center (matrix transpose + reverse)
      const size = current.tpl.name === 'I' ? 4 : 3;
      const rotated = current.cells.map(([cx, cy]) => [size - 1 - cy, cx]);
      const kicks = [0, -1, 1, -2, 2];
      for (const dx of kicks) {
        if (canPlace(rotated, current.x + dx, current.y)) {
          current.cells = rotated;
          current.x += dx;
          draw();
          return;
        }
      }
    }

    function moveHorizontal(dx) {
      if (!current || finished) return;
      if (canPlace(current.cells, current.x + dx, current.y)) {
        current.x += dx;
        draw();
      }
    }

    function softDrop() {
      if (!current || finished) return false;
      if (canPlace(current.cells, current.x, current.y + 1)) {
        current.y += 1;
        score += 1;
        draw();
        return true;
      }
      lockPiece();
      return false;
    }

    function hardDrop() {
      if (!current || finished) return;
      let dropped = 0;
      while (canPlace(current.cells, current.x, current.y + 1)) {
        current.y += 1;
        dropped++;
      }
      score += dropped * 2;
      opts.music?.dice?.();
      buzz(15);
      lockPiece();
    }

    function lockPiece() {
      if (!current || finished) return;
      for (const [cx, cy] of current.cells) {
        const nx = current.x + cx;
        const ny = current.y + cy;
        if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
          grid[ny][nx] = { color: current.tpl.color, edge: current.tpl.edge, rune: current.tpl.rune };
        }
      }
      gId = null; // a drag in progress must not carry over to the next piece
      clearFullRows();
      if (!finished) {
        spawnPiece();
        draw();
      }
    }

    function clearFullRows() {
      const full = [];
      for (let r = 0; r < ROWS; r++) {
        if (grid[r].every((cell) => cell !== null)) full.push(r);
      }
      if (full.length === 0) return;

      flashRows = full.slice();
      flashUntil = performance.now() + 180;

      // Remove full rows from bottom to top
      for (let i = full.length - 1; i >= 0; i--) {
        grid.splice(full[i], 1);
      }
      while (grid.length < ROWS) {
        grid.unshift(Array(COLS).fill(null));
      }

      const bonus = [0, 100, 260, 480, 800][full.length] || full.length * 250;
      lines += full.length;
      buzz([20, 30, 20]);
      score += bonus;
      linesEl.textContent = String(lines);
      for (const row of tierRows) {
        const req = Number(row.dataset.t);
        row.classList.toggle('mgt-hit', lines >= req);
      }
      opts.music?.good?.(Math.min(5, 2 + full.length));
    }

    function ghostY() {
      if (!current) return 0;
      let gy = current.y;
      while (canPlace(current.cells, current.x, gy + 1)) gy++;
      return gy;
    }

    function drawBlock(c, x, y, size, color, edge, rune, alpha = 1) {
      c.save();
      c.globalAlpha = alpha;
      const px = x * size + 1;
      const py = y * size + 1;
      const s = size - 2;

      // Stone base
      c.fillStyle = color;
      c.fillRect(px, py, s, s);

      // Paper bevel highlight
      c.fillStyle = 'rgba(246, 239, 226, 0.28)';
      c.fillRect(px, py, s, 3);
      c.fillRect(px, py, 3, s);

      // Shadow bottom-right
      c.fillStyle = 'rgba(58, 41, 28, 0.26)';
      c.fillRect(px, py + s - 3, s, 3);
      c.fillRect(px + s - 3, py, 3, s);

      // Ink border
      c.strokeStyle = edge;
      c.lineWidth = 1.2;
      c.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);

      // Carved rune
      if (rune && size >= 16) {
        c.fillStyle = 'rgba(246, 239, 226, 0.85)';
        c.font = `bold ${Math.round(size * 0.54)}px "Noto Serif", Georgia, serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(rune, px + s / 2, py + s / 2 + 1);
      }
      c.restore();
    }

    function drawNext() {
      nctx.clearRect(0, 0, 88, 68);
      if (!upcoming) return;
      const sz = 16;
      let minX = 9, maxX = 0, minY = 9, maxY = 0;
      for (const [cx, cy] of upcoming.cells) {
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
      }
      const w = (maxX - minX + 1) * sz;
      const h = (maxY - minY + 1) * sz;
      const ox = (88 - w) / 2 - minX * sz;
      const oy = (68 - h) / 2 - minY * sz;
      for (const [cx, cy] of upcoming.cells) {
        drawBlock(nctx, (ox + cx * sz) / sz, (oy + cy * sz) / sz, sz, upcoming.color, upcoming.edge, upcoming.rune);
      }
    }

    function draw() {
      ctx.fillStyle = '#f9f3e7';
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

      // Subtle parchment ruling
      ctx.strokeStyle = 'rgba(180, 146, 102, 0.28)';
      ctx.lineWidth = 1;
      for (let x = 1; x < COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL + 0.5, 0);
        ctx.lineTo(x * CELL + 0.5, ROWS * CELL);
        ctx.stroke();
      }
      for (let y = 1; y < ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL + 0.5);
        ctx.lineTo(COLS * CELL, y * CELL + 0.5);
        ctx.stroke();
      }

      // Locked blocks
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = grid[r][c];
          if (cell) drawBlock(ctx, c, r, CELL, cell.color, cell.edge, cell.rune);
        }
      }

      // Flash highlight
      if (flashRows.length && performance.now() < flashUntil) {
        ctx.fillStyle = 'rgba(196, 146, 44, 0.35)';
        for (const r of flashRows) {
          ctx.fillRect(0, r * CELL, COLS * CELL, CELL);
        }
      } else {
        flashRows = [];
      }

      // Ghost preview + active piece
      if (current && !finished) {
        const gy = ghostY();
        ctx.save();
        ctx.strokeStyle = current.tpl.edge;
        ctx.fillStyle = current.tpl.color;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.8;
        for (const [cx, cy] of current.cells) {
          const px = (current.x + cx) * CELL + 2;
          const py = (gy + cy) * CELL + 2;
          ctx.globalAlpha = 0.2;
          ctx.fillRect(px, py, CELL - 4, CELL - 4);
          ctx.globalAlpha = 0.85;
          ctx.strokeRect(px, py, CELL - 4, CELL - 4);
        }
        ctx.restore();

        for (const [cx, cy] of current.cells) {
          drawBlock(ctx, current.x + cx, current.y + cy, CELL, current.tpl.color, current.tpl.edge, current.tpl.rune);
        }
      }
    }

    function stopTimers() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      if (clockId) clearInterval(clockId);
      clockId = 0;
    }

    function endGame(toppedOut = false) {
      if (finished || disposed) return;
      finished = true;
      stopTimers();
      draw();
      const tier = tierForLines(lines, diff);
      const summary = toppedOut ? T.doneTop(lines, score) : T.doneWin(lines, score);
      bannerEl.textContent = summary;
      if (tier === 'miss') opts.music?.bad?.();
      else opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      opts.done?.({ tier, score, summary });
    }

    // Keyboard handler
    function onKeyDown(e) {
      if (finished || disposed || typingInField(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') moveHorizontal(-1);
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') moveHorizontal(1);
      else if (k === 'ArrowDown' || k === 's' || k === 'S') softDrop();
      else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'r' || k === 'R') rotateCurrent();
      else if (k === ' ') hardDrop();
    }
    window.addEventListener('keydown', onKeyDown, { passive: false });

    // Virtual buttons (Pointer Events; left/right/down repeat while held)
    const btnListeners = []; // [el, type, fn]
    const listen = (el, type, fn, o) => {
      el.addEventListener(type, fn, o);
      btnListeners.push([el, type, fn, o]);
    };
    let holdDelay = 0;
    let holdRepeat = 0;
    function stopHold() {
      if (holdDelay) clearTimeout(holdDelay);
      if (holdRepeat) clearInterval(holdRepeat);
      holdDelay = 0;
      holdRepeat = 0;
    }
    function doAct(act) {
      if (finished || disposed) return;
      if (act === 'left') moveHorizontal(-1);
      else if (act === 'right') moveHorizontal(1);
      else if (act === 'down') softDrop();
      else if (act === 'rot') rotateCurrent();
      else if (act === 'drop') hardDrop();
    }
    wrap.querySelectorAll('[data-act]').forEach((btn) => {
      const act = btn.dataset.act;
      const repeats = act === 'left' || act === 'right' || act === 'down';
      listen(btn, 'pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        stopHold();
        doAct(act);
        if (repeats) {
          holdDelay = setTimeout(() => {
            holdRepeat = setInterval(() => doAct(act), act === 'down' ? 60 : 85);
          }, 220);
        }
      });
      listen(btn, 'pointerup', stopHold);
      listen(btn, 'pointercancel', stopHold);
      listen(btn, 'pointerleave', stopHold);
      listen(btn, 'contextmenu', (e) => e.preventDefault());
      // keyboard activation (Enter on a focused button) has detail === 0
      listen(btn, 'click', (e) => {
        e.preventDefault();
        if (e.detail === 0) doAct(act);
      });
    });

    // Board gestures: swipe sideways = move, tap = rotate, flick down = hard drop,
    // slow drag down = soft drop. Active for touch/pen (and for mouse on coarse devices).
    let gStartX = 0;
    let gStartY = 0;
    let gStartT = 0;
    let gStepX = 0; // x at last horizontal step
    let gStepY = 0;
    let gMoved = false;
    function gCell() {
      const r = canvas.getBoundingClientRect();
      return r.width > 0 ? r.width / COLS : CELL;
    }
    listen(canvas, 'pointerdown', (e) => {
      if (finished || disposed) return;
      if (e.pointerType === 'mouse' && !coarse) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      gId = e.pointerId;
      gStartX = gStepX = e.clientX;
      gStartY = gStepY = e.clientY;
      gStartT = performance.now();
      gMoved = false;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      e.preventDefault();
    });
    listen(canvas, 'pointermove', (e) => {
      if (gId === null || e.pointerId !== gId || finished || disposed) return;
      if (e.cancelable) e.preventDefault();
      const cw = gCell();
      const dxAll = e.clientX - gStartX;
      const dyAll = e.clientY - gStartY;
      if (!gMoved && Math.hypot(dxAll, dyAll) > 10) gMoved = true;
      while (e.clientX - gStepX >= cw) {
        moveHorizontal(1);
        gStepX += cw;
      }
      while (e.clientX - gStepX <= -cw) {
        moveHorizontal(-1);
        gStepX -= cw;
      }
      // slow drag down: soft drop one row per cell travelled, only if mostly vertical
      if (Math.abs(dyAll) > Math.abs(dxAll)) {
        while (e.clientY - gStepY >= cw * 1.2) {
          softDrop();
          gStepY += cw * 1.2;
        }
      }
    });
    listen(canvas, 'pointerup', (e) => {
      if (gId === null || e.pointerId !== gId) return;
      gId = null;
      if (finished || disposed) return;
      const dx = e.clientX - gStartX;
      const dy = e.clientY - gStartY;
      const dt = performance.now() - gStartT;
      if (!gMoved && dt < 350) {
        rotateCurrent();
      } else if (dt < 280 && dy > 40 && dy > Math.abs(dx) * 1.5) {
        hardDrop();
      }
    });
    listen(canvas, 'pointercancel', (e) => {
      if (e.pointerId === gId) gId = null;
    });
    listen(canvas, 'touchmove', (e) => {
      if (!finished && e.cancelable) e.preventDefault();
    }, { passive: false });
    listen(canvas, 'contextmenu', (e) => e.preventDefault());

    // Loops
    spawnPiece();
    draw();

    let lastFall = performance.now();
    let rafId = 0;
    function tick(now) {
      if (finished || disposed) return;
      const speed = Math.max(180, baseDropMs - lines * 20);
      if (now - lastFall >= speed) {
        lastFall = now;
        softDrop();
      } else if (flashRows.length) {
        draw();
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    let clockId = setInterval(() => {
      if (finished || disposed) return;
      timeLeft -= 1;
      timeEl.textContent = String(Math.max(0, timeLeft));
      if (timeLeft <= 0) {
        endGame(false);
      }
    }, 1000);

    return function cleanup() {
      disposed = true;
      stopTimers();
      window.removeEventListener('keydown', onKeyDown);
      stopHold();
      disposeFit();
      for (const [el, type, fn, o] of btnListeners) el.removeEventListener(type, fn, o);
    };
  },
};
