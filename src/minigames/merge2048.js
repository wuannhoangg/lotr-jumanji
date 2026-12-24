// Gộp Số 2048 / Paper 2048
// Inspired by gabrielecirulli/2048 (MIT) — 100% self-contained papercraft ES module.

import { gridView, tileColour } from '../spectate.js';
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

const STYLE_ID = 'mg-merge2048-paper-css';
const CSS = `
.mg2-wrap {
  font-family: 'Noto Serif Paper', 'Noto Serif', Georgia, serif;
  color: #3a291c;
  background: #f6efe2;
  background-image: radial-gradient(rgba(180,83,47,0.05) 1px, transparent 0);
  background-size: 16px 16px;
  border: 2px solid #c9a97a;
  border-radius: 12px;
  padding: 13px;
  max-width: 440px;
  margin: 0 auto;
  box-shadow: 0 4px 0 #c9a97a, 0 10px 24px rgba(58,41,28,0.16);
  user-select: none;
  box-sizing: border-box;
}
.mg2-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 7px;
  margin-bottom: 9px;
}
.mg2-title {
  margin: 0;
  font-size: 1.03rem;
  font-weight: 700;
}
.mg2-sub {
  font-size: 0.74rem;
  color: #6b523b;
  margin-top: 2px;
}
.mg2-hud {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 9px;
}
.mg2-pill {
  flex: 1;
  text-align: center;
  background: #efe4cf;
  border: 1.5px solid #c9a97a;
  border-radius: 8px;
  padding: 4px 6px;
  font-size: 0.8rem;
  font-weight: 700;
  box-shadow: 0 2px 0 #d8be96;
  white-space: nowrap;
}
.mg2-pill strong {
  color: #b4532f;
}
.mg2-board {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
  background: #d9c39e;
  border: 2px solid #b68f5c;
  border-radius: 10px;
  padding: 8px;
  max-width: 316px;
  margin: 0 auto 10px;
  box-shadow: inset 0 2px 5px rgba(58,41,28,0.18);
  touch-action: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.mg2-tile {
  aspect-ratio: 1 / 1;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.35rem;
  font-weight: 700;
  border: 1.5px solid #c9a97a;
  background: #efe4cf;
  color: #3a291c;
  box-shadow: 0 2px 0 rgba(58,41,28,0.16);
  transition: transform 0.12s ease, background 0.14s ease;
}
.mg2-tile.is-pop {
  animation: mg2Pop 0.18s ease;
}
@keyframes mg2Pop {
  0% { transform: scale(0.84); }
  60% { transform: scale(1.08); }
  100% { transform: scale(1); }
}
.mg2-tile.v-0 { background: #e8dac0; border-color: #d2bc96; box-shadow: inset 0 1px 3px rgba(58,41,28,0.1); color: transparent; }
.mg2-tile.v-2 { background: #fbf6ec; border-color: #c9a97a; color: #3a291c; }
.mg2-tile.v-4 { background: #f4e6cc; border-color: #c09b68; color: #3a291c; }
.mg2-tile.v-8 { background: #e7be82; border-color: #b58547; color: #3a291c; }
.mg2-tile.v-16 { background: #de9b5c; border-color: #a96932; color: #fffaf0; }
.mg2-tile.v-32 { background: #cf7643; border-color: #964920; color: #fffaf0; }
.mg2-tile.v-64 { background: #b4532f; border-color: #7d3217; color: #fffaf0; }
.mg2-tile.v-128 { background: #d4a63f; border-color: #96701c; color: #fffaf0; font-size: 1.18rem; }
.mg2-tile.v-256 { background: #c4922c; border-color: #845e14; color: #fffaf0; font-size: 1.18rem; }
.mg2-tile.v-512 { background: #9c6f1c; border-color: #69470b; color: #fffaf0; font-size: 1.18rem; }
.mg2-tile.v-1024 { background: #3f6a4b; border-color: #24422c; color: #fffaf0; font-size: 1.02rem; }
.mg2-tile.v-2048 { background: #7b2d26; border-color: #4f1813; color: #ffebc2; font-size: 1.02rem; box-shadow: 0 0 0 2px #d4a63f, 0 3px 0 #4f1813; }
.mg2-dpad {
  display: grid;
  grid-template-columns: repeat(3, 46px);
  grid-template-rows: repeat(2, 36px);
  gap: 5px;
  justify-content: center;
  margin: 0 auto 8px;
}
.mg2-btn {
  font-family: inherit;
  border-radius: 7px;
  border: 1.5px solid #a9875c;
  background: #fbf6ec;
  color: #3a291c;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 2px 0 #c9a97a;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
@media (pointer: coarse) {
  .mg2-wrap { padding: 10px; }
  .mg2-dpad {
    grid-template-columns: repeat(3, 56px);
    grid-template-rows: repeat(2, 48px);
    gap: 6px;
  }
  .mg2-btn { font-size: 1.25rem; }
}
.mg2-btn:active {
  transform: translateY(1px);
  background: #efe4cf;
}
.mg2-status {
  text-align: center;
  font-size: 0.8rem;
  font-weight: 700;
  color: #5b4430;
  min-height: 1.25em;
}
.mg2-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
/* phone / short window: see fitPlay; square board as large as the free box, arrows under the thumb */
html .mg2-wrap.mg-fit .mg2-hud { margin: 0; gap: 4px; }
html .mg2-wrap.mg-fit .mg2-pill { padding: 4px; min-width: 0; font-size: 13px; }
html .mg2-wrap.mg-fit .mg2-board { width: min(100cqw, 100cqh - 4px, 440px); height: min(100cqw, 100cqh - 4px, 440px); grid-template-rows: repeat(4, minmax(0, 1fr)); max-width: none; margin: 0; box-sizing: border-box; container-type: size; }
html .mg2-wrap.mg-fit .mg2-tile { aspect-ratio: auto; min-height: 0; font-size: 10cqmin; }
html .mg2-wrap.mg-fit .mg2-tile.v-128, html .mg2-wrap.mg-fit .mg2-tile.v-256, html .mg2-wrap.mg-fit .mg2-tile.v-512 { font-size: 8.5cqmin; }
html .mg2-wrap.mg-fit .mg2-tile.v-1024, html .mg2-wrap.mg-fit .mg2-tile.v-2048 { font-size: 7cqmin; }
html .mg2-wrap.mg-fit .mg2-dpad { margin: 0 auto; width: min(100%, 300px); grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(2, 46px); gap: 5px; }
html .mg2-wrap.mg-fit .mg2-btn { min-height: 44px; font-size: 1.3rem; }
html .mg2-wrap.mg-fit .mg2-status { font-size: 13px; }
`;

const DURATION_MS = 55000;

const TEXT = {
  vi: {
    score: 'Điểm',
    best: 'Ô lớn nhất',
    time: 'Giờ',
    dirs: ['Lên', 'Trái', 'Xuống', 'Phải'],
    hint: 'Gộp ô giống nhau',
    win2048: (sc) => `Đã ghép ra ô 2048. Điểm: ${sc}`,
    ended: (maxT, sc, reason) =>
      `${reason === 'time' ? 'Hết giờ' : 'Hết nước đi'}. Ô lớn nhất: ${maxT}, điểm: ${sc}`,
    spectator: 'Đang xem Gộp Số 2048',
  },
  en: {
    score: 'Score',
    best: 'Best Tile',
    time: 'Time',
    dirs: ['Up', 'Left', 'Down', 'Right'],
    hint: 'Merge matching tiles',
    win2048: (sc) => `Made 2048. Score: ${sc}`,
    ended: (maxT, sc, reason) =>
      `${reason === 'time' ? 'Time\'s up' : 'No moves left'}. Best tile: ${maxT}, score: ${sc}`,
    spectator: 'Watching Paper 2048',
  },
};

export default {
  id: 'merge2048',
  category: 'puzzle',
  roles: ['trial', 'boon', 'gate'],
  title: {
    vi: 'Gộp Số 2048',
    en: 'Paper 2048',
  },
  subtitle: {
    vi: 'Gộp ô giống nhau trong 55 giây',
    en: 'Merge matching tiles in 55 s',
  },
  controls: {
    vi: 'Mũi tên, WASD hoặc vuốt',
    en: 'Arrows, WASD or swipe',
  },
  controlsTouch: {
    vi: 'Vuốt trên bàn hoặc bấm mũi tên',
    en: 'Swipe the board or tap the arrows',
  },
  credit: 'Inspired by gabrielecirulli/2048 (MIT)',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mg2-wrap';
      wrap.innerHTML = `
        <div class="mg2-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">🧩</div>
          <div>${T.spectator}</div>
        </div>
      `;
      container.appendChild(wrap);
      return () => {};
    }

    const dq = opts.difficulty;
    const DIFF_LOOSE = dq === 'easy' || Number(dq) === 1 ? 1.25 : dq === 'hard' || Number(dq) >= 3 ? 0.8 : 1;
    const rand = mulberry32((opts.seed ?? 2048) ^ 0x32303438);
    const grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    let score = 0;
    let finished = false;
    let disposed = false;
    let timerId = null;
    const startTs = Date.now();
    const popped = new Set();

    function spawnTile() {
      const empty = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] === 0) empty.push([r, c]);
        }
      }
      if (!empty.length) return false;
      const [r, c] = empty[Math.floor(rand() * empty.length)];
      grid[r][c] = rand() < 0.9 ? 2 : 4;
      popped.add(`${r},${c}`);
      return true;
    }

    function maxTile() {
      let m = 0;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] > m) m = grid[r][c];
        }
      }
      return m;
    }

    function hasMoves() {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const v = grid[r][c];
          if (v === 0) return true;
          if (r < 3 && grid[r + 1][c] === v) return true;
          if (c < 3 && grid[r][c + 1] === v) return true;
        }
      }
      return false;
    }

    spawnTile();
    spawnTile();

    const wrap = document.createElement('div');
    wrap.className = 'mg2-wrap';
    wrap.innerHTML = `
      <div class="mg-top">
      <div class="mg2-hud">
        <div class="mg2-pill">${T.score}: <strong data-el="score">0</strong></div>
        <div class="mg2-pill">${T.best}: <strong data-el="best">2</strong></div>
        <div class="mg2-pill">${T.time}: <strong data-el="time">55 s</strong></div>
      </div>
      </div>
      <div class="mg-box"><div class="mg2-board" data-el="board"></div></div>
      <div class="mg-bottom">
      <div class="mg2-dpad">
        <div></div>
        <button type="button" class="mg2-btn" data-dir="up" aria-label="${T.dirs[0]}">↑</button>
        <div></div>
        <button type="button" class="mg2-btn" data-dir="left" aria-label="${T.dirs[1]}">←</button>
        <button type="button" class="mg2-btn" data-dir="down" aria-label="${T.dirs[2]}">↓</button>
        <button type="button" class="mg2-btn" data-dir="right" aria-label="${T.dirs[3]}">→</button>
      </div>
      <div class="mg2-status" data-el="status" role="status">${T.hint}</div>
      </div>
    `;
    container.appendChild(wrap);

    const scoreEl = wrap.querySelector('[data-el="score"]');
    const bestEl = wrap.querySelector('[data-el="best"]');
    const timeEl = wrap.querySelector('[data-el="time"]');
    const boardEl = wrap.querySelector('[data-el="board"]');
    const statusEl = wrap.querySelector('[data-el="status"]');

    const tileEls = [];
    for (let r = 0; r < 4; r++) {
      const row = [];
      for (let c = 0; c < 4; c++) {
        const el = document.createElement('div');
        el.className = 'mg2-tile v-0';
        boardEl.appendChild(el);
        row.push(el);
      }
      tileEls.push(row);
    }

    const disposeFit = fitPlay(wrap);

    function render() {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const v = grid[r][c];
          const el = tileEls[r][c];
          const clsV = v <= 2048 ? v : 2048;
          el.className = `mg2-tile v-${clsV}`;
          el.textContent = v ? String(v) : '';
          if (popped.has(`${r},${c}`)) {
            void el.offsetWidth;
            el.classList.add('is-pop');
          }
        }
      }
      popped.clear();
      scoreEl.textContent = String(score);
      bestEl.textContent = String(maxTile());
    }

    function finish(reason) {
      if (finished || disposed) return;
      finished = true;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      const m = maxTile();
      // Balance: in 55s a normal player makes ~90-170 moves (score ~700-1700);
      // a 512 tile needs ~250+ moves, 1024 ~470+ (not reachable by hand), so
      // tiers use score (a smooth measure of moves made AND merged efficiently).
      // Thresholds are divided by DIFF_LOOSE: easy loosens ~25%, hard tightens ~20%.
      const sc = score / DIFF_LOOSE;
      let tier = 'miss';
      if (m >= 1024 || (m >= 256 && sc >= 2400)) tier = 'krillion';
      else if (m >= 512 || (m >= 256 && sc >= 1700)) tier = 'deep';
      else if (sc >= 1200) tier = 'rare';
      else if (sc >= 650) tier = 'schooler';

      const summary = reason === '2048' ? T.win2048(score) : T.ended(m, score, reason);
      statusEl.textContent = summary;
      if (tier === 'miss') opts.music?.bad?.();
      else opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      opts.done?.({ tier, score, summary });
    }

    function slideLine(line) {
      const vals = line.filter((v) => v !== 0);
      const out = [];
      const mergedIdx = [];
      let gained = 0;
      for (let i = 0; i < vals.length; i++) {
        if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
          const nv = vals[i] * 2;
          mergedIdx.push(out.length);
          out.push(nv);
          gained += nv;
          i++;
        } else {
          out.push(vals[i]);
        }
      }
      while (out.length < 4) out.push(0);
      return { out, gained, mergedIdx };
    }

    function move(dir) {
      if (finished || disposed) return;
      let moved = false;
      let totalGain = 0;
      popped.clear();

      if (dir === 'left' || dir === 'right') {
        for (let r = 0; r < 4; r++) {
          const orig = grid[r].slice();
          const input = dir === 'right' ? orig.slice().reverse() : orig;
          const { out, gained, mergedIdx } = slideLine(input);
          const finalRow = dir === 'right' ? out.slice().reverse() : out;
          for (let c = 0; c < 4; c++) {
            if (grid[r][c] !== finalRow[c]) moved = true;
            grid[r][c] = finalRow[c];
          }
          for (const idx of mergedIdx) {
            const c = dir === 'right' ? 3 - idx : idx;
            popped.add(`${r},${c}`);
          }
          totalGain += gained;
        }
      } else {
        for (let c = 0; c < 4; c++) {
          const orig = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
          const input = dir === 'down' ? orig.slice().reverse() : orig;
          const { out, gained, mergedIdx } = slideLine(input);
          const finalCol = dir === 'down' ? out.slice().reverse() : out;
          for (let r = 0; r < 4; r++) {
            if (grid[r][c] !== finalCol[r]) moved = true;
            grid[r][c] = finalCol[r];
          }
          for (const idx of mergedIdx) {
            const r = dir === 'down' ? 3 - idx : idx;
            popped.add(`${r},${c}`);
          }
          totalGain += gained;
        }
      }

      if (!moved) return;
      score += totalGain;
      if (totalGain >= 64) buzz(15);
      if (totalGain > 0) opts.music?.good?.(totalGain >= 128 ? 3 : 1);
      else opts.music?.dice?.();

      spawnTile();
      render();

      if (maxTile() >= 2048) {
        finish('2048');
      } else if (!hasMoves()) {
        finish('stuck');
      }
    }

    function onKeyDown(e) {
      if (finished || disposed || e.ctrlKey || e.metaKey || e.altKey || typingInField(e)) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        move('up');
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        move('down');
      } else if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        move('left');
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        move('right');
      }
    }

    // Swipe via Pointer Events (touch / pen / mouse drag). Threshold 24px.
    const SWIPE = 24;
    let swipeId = null;
    let swipeX = 0;
    let swipeY = 0;
    function onPointerDown(e) {
      if (finished || disposed) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      swipeId = e.pointerId;
      swipeX = e.clientX;
      swipeY = e.clientY;
      try { boardEl.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    }
    function onPointerMove(e) {
      if (swipeId === null || e.pointerId !== swipeId) return;
      if (e.cancelable) e.preventDefault();
    }
    function onPointerUp(e) {
      if (swipeId === null || e.pointerId !== swipeId) return;
      swipeId = null;
      if (finished || disposed) return;
      const dx = e.clientX - swipeX;
      const dy = e.clientY - swipeY;
      if (Math.abs(dx) < SWIPE && Math.abs(dy) < SWIPE) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
      else move(dy > 0 ? 'down' : 'up');
    }
    function onPointerCancel(e) {
      if (e.pointerId === swipeId) swipeId = null;
    }
    function onBoardTouchMove(e) {
      if (!finished && e.cancelable) e.preventDefault();
    }

    const dirBtns = [];
    wrap.querySelectorAll('[data-dir]').forEach((btn) => {
      const fn = () => move(btn.getAttribute('data-dir'));
      btn.addEventListener('click', fn);
      dirBtns.push([btn, fn]);
    });

    window.addEventListener('keydown', onKeyDown);
    boardEl.addEventListener('pointerdown', onPointerDown);
    boardEl.addEventListener('pointermove', onPointerMove);
    boardEl.addEventListener('pointerup', onPointerUp);
    boardEl.addEventListener('pointercancel', onPointerCancel);
    boardEl.addEventListener('touchmove', onBoardTouchMove, { passive: false });

    timerId = setInterval(() => {
      if (finished || disposed) return;
      const left = Math.max(0, DURATION_MS - (Date.now() - startTs));
      timeEl.textContent = `${Math.ceil(left / 1000)} s`;
      if (left <= 0) finish('time');
    }, 150);

    render();

    // v12: what a watcher sees (spectate.js): the tiles
    opts.watch?.(() => {
      const g = gridView(4, 4);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = grid[r][c], i = r * 4 + c; if (v) { g.t[i] = String(v); g.k[i] = tileColour(v); } }
      return { g: [g] };
    });

    return function cleanup() {
      disposed = true;
      if (timerId) clearInterval(timerId);
      window.removeEventListener('keydown', onKeyDown);
      boardEl.removeEventListener('pointerdown', onPointerDown);
      boardEl.removeEventListener('pointermove', onPointerMove);
      boardEl.removeEventListener('pointerup', onPointerUp);
      boardEl.removeEventListener('pointercancel', onPointerCancel);
      boardEl.removeEventListener('touchmove', onBoardTouchMove);
      for (const [btn, fn] of dirBtns) btn.removeEventListener('click', fn);
      disposeFit();
    };
  },
};
