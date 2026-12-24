// Cửa Đá Cổ Ngữ (Lights Out) / Rune Stone Door
// Adapted from misohena/js_lightsout (MIT) — 100% self-contained papercraft ES module.

import { gridView } from '../spectate.js';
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

const STYLE_ID = 'mg-runelock-paper-css';
const CSS = `
.mgr-wrap {
  font-family: 'Noto Serif Paper', 'Noto Serif', Georgia, serif;
  color: #3a291c;
  background: #f6efe2;
  background-image: radial-gradient(rgba(180,83,47,0.05) 1px, transparent 0);
  background-size: 16px 16px;
  border: 2px solid #c9a97a;
  border-radius: 12px;
  padding: 14px;
  max-width: 420px;
  margin: 0 auto;
  box-shadow: 0 4px 0 #c9a97a, 0 10px 24px rgba(58,41,28,0.16);
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  box-sizing: border-box;
}
.mgr-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 8px;
  margin-bottom: 10px;
}
.mgr-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
}
.mgr-sub {
  font-size: 0.77rem;
  color: #6b523b;
  margin-top: 2px;
}
.mgr-stats {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.mgr-pill {
  background: #efe4cf;
  border: 1.5px solid #c9a97a;
  border-radius: 8px;
  padding: 4px 8px;
  font-size: 0.78rem;
  font-weight: 700;
  box-shadow: 0 2px 0 #d8be96;
  white-space: nowrap;
}
.mgr-pill strong {
  color: #b4532f;
}
.mgr-arch {
  background: #e6d7bd;
  border: 2px solid #8c6a43;
  border-radius: 14px 14px 8px 8px;
  padding: 10px;
  box-shadow: inset 0 3px 8px rgba(58,41,28,0.18), 0 3px 0 #c9a97a;
}
.mgr-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.mgr-tile {
  aspect-ratio: 1 / 1;
  border-radius: 9px;
  border: 2px solid #8c6a43;
  font-family: inherit;
  font-size: 1.55rem;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: transform 0.08s ease, background 0.16s ease, box-shadow 0.16s ease, color 0.16s ease;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  min-width: 44px;
  min-height: 44px;
}
.mgr-tile.is-dim {
  background: linear-gradient(145deg, #c9b595, #a9916d);
  color: #5c4530;
  border-color: #7c6040;
  box-shadow: 0 4px 0 #7c6040, inset 0 1px 2px rgba(255,245,230,0.3);
}
.mgr-tile.is-lit {
  background: linear-gradient(145deg, #fffdf7, #f4e4bc);
  color: #b4532f;
  border-color: #c4922c;
  box-shadow: 0 4px 0 #b88628, 0 0 12px rgba(226, 178, 72, 0.55), inset 0 0 8px rgba(255, 240, 190, 0.8);
}
.mgr-tile.is-hint {
  outline: 2.5px dashed #b4532f;
  outline-offset: -5px;
}
.mgr-tile:active {
  transform: translateY(2px);
}
.mgr-tile:focus-visible {
  outline: 2.5px solid #3a291c;
  outline-offset: 2px;
}
.mgr-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}
.mgr-btn {
  font-family: inherit;
  background: #fbf6ec;
  color: #3a291c;
  border: 1.5px solid #9c7a50;
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 2px 0 #b89463;
  min-height: 44px;
  min-width: 44px;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.mgr-btn:hover:not(:disabled) {
  background: #f1e3ca;
}
.mgr-btn:disabled {
  opacity: 0.5;
  cursor: default;
}
.mgr-status {
  margin-top: 8px;
  text-align: center;
  font-size: 0.82rem;
  color: #5b4430;
  min-height: 1.3em;
}
.mgr-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
.mgr-tile.is-flip { animation: mgrFlip 0.22s ease; }
@keyframes mgrFlip { 50% { transform: scale(0.88); } }
.mgr-lit { font-size: 13px; color: #6b523b; font-weight: 700; text-align: center; }
/* phone / short window: see fitPlay; square door as large as the free box */
html .mgr-wrap.mg-fit .mgr-head { border: 0; padding: 0; margin: 0; justify-content: center; }
html .mgr-wrap.mg-fit .mgr-stats { justify-content: center; }
html .mgr-wrap.mg-fit .mgr-arch { width: min(100cqw, 100cqh - 4px, 460px); box-sizing: border-box; padding: 7px; }
html .mgr-wrap.mg-fit .mgr-grid { gap: 6px; }
html .mgr-wrap.mg-fit .mgr-tile { min-width: 0; min-height: 0; font-size: clamp(20px, 9cqmin, 34px); }
html .mgr-wrap.mg-fit .mgr-actions { margin: 0; }
html .mgr-wrap.mg-fit .mgr-status { margin: 0; font-size: 13px; }
`;

const W = 4;
const H = 4;
const RUNES = ['ᛉ', 'ᛟ', 'ᚹ', 'ᛃ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚦ', 'ᚢ', 'ᚠ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ'];

const TEXT = {
  vi: {
    moves: 'Bước',
    time: 'Giờ',
    lit: 'Sáng',
    reset: 'Đặt lại',
    hintBtn: 'Gợi ý (+2 bước)',
    hintBtnShort: 'Gợi ý (+2)',
    par: 'chuẩn',
    prompt: (k) => `Thắp sáng cả 16 ô. Lời giải ngắn nhất: ${k} bước`,
    win: (m, t) => `Cửa mở. ${m} bước, còn ${t} s`,
    timeout: (l) => `Hết giờ: sáng ${l}/16 ô`,
    spectator: 'Đang xem Cửa Đá Cổ Ngữ',
  },
  en: {
    moves: 'Moves',
    time: 'Time',
    lit: 'Lit',
    reset: 'Reset',
    hintBtn: 'Hint (+2 moves)',
    hintBtnShort: 'Hint (+2)',
    par: 'par',
    prompt: (k) => `Light all 16 tiles. Shortest solution: ${k} moves`,
    win: (m, t) => `Door open. ${m} moves, ${t} s left`,
    timeout: (l) => `Time's up: ${l}/16 lit`,
    spectator: 'Watching the Rune Stone Door',
  },
};

export default {
  id: 'runelock',
  category: 'puzzle',
  roles: ['gate', 'trial', 'boon'],
  title: {
    vi: 'Cửa Đá Cổ Ngữ',
    en: 'Rune Stone Door',
  },
  subtitle: {
    vi: 'Thắp sáng cả 16 ô. Mỗi lần chạm sẽ đảo luôn các ô kề bên',
    en: 'Light all 16 tiles; a tap flips its neighbors too',
  },
  controls: {
    vi: 'Chạm ô để đổi sáng/tối (hoặc mũi tên + Enter)',
    en: 'Tap a tile to flip it (or Arrows + Enter)',
  },
  controlsTouch: {
    vi: 'Chạm ô để đổi ô đó và các ô kề',
    en: 'Tap a tile to flip it and its neighbors',
  },
  credit: 'Adapted from misohena/js_lightsout (MIT)',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];
    const diff = opts.difficulty || 'normal';

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgr-wrap';
      wrap.innerHTML = `
        <div class="mgr-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">🚪</div>
          <div>${T.spectator}</div>
        </div>
      `;
      container.appendChild(wrap);
      return () => {};
    }

    const coarse =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    const rand = mulberry32((opts.seed ?? 777) ^ 0x44555249);
    const k = diff === 'hard' ? 8 : diff === 'easy' ? 5 : 7; // scramble taps (the real par is the optimum, below)
    const minOpt = diff === 'hard' ? 6 : diff === 'easy' ? 3 : 5; // shortest possible solution, at least
    const TIME_LIMIT = diff === 'hard' ? 42 : diff === 'easy' ? 60 : 50;
    // [krillion, deep, rare] = extra taps allowed over the optimum; [min lit tiles for a timed-out 'schooler']
    const caps = diff === 'hard' ? [0, 2, 4] : diff === 'easy' ? [0, 4, 8] : [0, 2, 8];
    const litNeeded = diff === 'hard' ? 14 : diff === 'easy' ? 12 : 14;

    // Flip helper on a 4x4 boolean array (adapted from misohena/js_lightsout Board.flipOn)
    function flipOn(arr, x, y) {
      const idx = x + y * W;
      arr[idx] = !arr[idx];
      if (x > 0) arr[idx - 1] = !arr[idx - 1];
      if (x + 1 < W) arr[idx + 1] = !arr[idx + 1];
      if (y > 0) arr[idx - W] = !arr[idx - W];
      if (y + 1 < H) arr[idx + W] = !arr[idx + W];
    }

    // Taps (as a bitmask) that change nothing on a 4x4 board; adding one to a solution gives another solution.
    const tapMask = (i) => {
      const x = i % W;
      const y = Math.floor(i / W);
      let m = 1 << i;
      if (x > 0) m |= 1 << (i - 1);
      if (x + 1 < W) m |= 1 << (i + 1);
      if (y > 0) m |= 1 << (i - W);
      if (y + 1 < H) m |= 1 << (i + W);
      return m;
    };
    const popCount = (v) => {
      let c = 0;
      for (; v; v &= v - 1) c++;
      return c;
    };
    const nullTaps = [];
    for (let s = 0; s < 1 << (W * H); s++) {
      let e = 0;
      for (let i = 0; i < W * H; i++) if (s & (1 << i)) e ^= tapMask(i);
      if (e === 0) nullTaps.push(s);
    }

    // Generate a deterministic, always-solvable board by applying k distinct taps from all-lit,
    // then keep only boards whose shortest solution (par) is at least `minOpt` taps.
    let initialCells;
    let initialSolution;
    let par = 0;
    for (let attempt = 0; attempt < 400; attempt++) {
      initialCells = Array(W * H).fill(true);
      let scramble = 0;
      const pool = Array.from({ length: W * H }, (_, i) => i);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      for (let i = 0; i < k; i++) {
        const idx = pool[i];
        flipOn(initialCells, idx % W, Math.floor(idx / W));
        scramble |= 1 << idx;
      }
      let bestMask = scramble;
      for (const z of nullTaps) {
        if (popCount(scramble ^ z) < popCount(bestMask)) bestMask = scramble ^ z;
      }
      par = popCount(bestMask);
      initialSolution = Array.from({ length: W * H }, (_, i) => !!(bestMask & (1 << i)));
      if (!initialCells.every(Boolean) && par >= minOpt) break;
    }

    let cells = initialCells.slice();
    let solutionMask = initialSolution.slice();
    let moves = 0;
    let penaltyMoves = 0;
    let timeLeft = TIME_LIMIT;
    let hintIdx = -1;
    let focusIdx = 0;
    let finished = false;
    let disposed = false;

    const wrap = document.createElement('div');
    wrap.className = 'mgr-wrap';
    wrap.innerHTML = `
      <div class="mg-top">
      <div class="mgr-head">
        <div class="mgr-stats">
          <div class="mgr-pill">${T.moves}: <strong data-el="moves">0</strong> (${T.par} ${par})</div>
          <div class="mgr-pill">${T.time}: <strong data-el="time">${TIME_LIMIT}</strong> s</div>
        </div>
      </div>
      </div>
      <div class="mg-box"><div class="mgr-arch">
        <div class="mgr-grid"></div>
      </div></div>
      <div class="mg-bottom">
      <div class="mgr-actions">
        <button type="button" class="mgr-btn" data-act="reset">${T.reset}</button>
        <div class="mgr-lit">${T.lit}: <span data-el="lit">0</span>/16</div>
        <button type="button" class="mgr-btn" data-act="hint">${coarse ? T.hintBtnShort : T.hintBtn}</button>
      </div>
      <div class="mgr-status" data-el="status" role="status">${T.prompt(par)}</div>
      </div>
    `;
    container.appendChild(wrap);

    const gridEl = wrap.querySelector('.mgr-grid');
    const movesEl = wrap.querySelector('[data-el="moves"]');
    const timeEl = wrap.querySelector('[data-el="time"]');
    const litEl = wrap.querySelector('[data-el="lit"]');
    const statusEl = wrap.querySelector('[data-el="status"]');
    const resetBtn = wrap.querySelector('[data-act="reset"]');
    const hintBtn = wrap.querySelector('[data-act="hint"]');

    const tileEls = [];
    for (let i = 0; i < W * H; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mgr-tile';
      btn.textContent = RUNES[i];
      btn.dataset.idx = String(i);
      btn.dataset.cell = String(i);
      btn.addEventListener('click', () => handleTap(i));
      gridEl.appendChild(btn);
      tileEls.push(btn);
    }
    const disposeFit = fitPlay(wrap);

    function render() {
      let litCount = 0;
      for (let i = 0; i < W * H; i++) {
        if (cells[i]) litCount++;
        const el = tileEls[i];
        if (el.classList.contains(cells[i] ? 'is-dim' : 'is-lit')) {
          el.classList.remove('is-flip');
          void el.offsetWidth;
          el.classList.add('is-flip');
        }
        el.setAttribute('aria-pressed', String(cells[i]));
        el.classList.toggle('is-lit', cells[i]);
        el.classList.toggle('is-dim', !cells[i]);
        el.classList.toggle('is-hint', i === hintIdx);
      }
      litEl.textContent = String(litCount);
      movesEl.textContent = String(moves + penaltyMoves);
    }

    function finish(solved) {
      if (finished || disposed) return;
      finished = true;
      if (clockId) clearInterval(clockId);
      clockId = 0;
      hintIdx = -1;
      render();

      const effMoves = moves + penaltyMoves;
      const litCount = cells.filter(Boolean).length;
      let tier = 'miss';
      let score = 0;
      let summary = '';

      if (solved) {
        // Extra taps over the true optimum; resets and hints already count in effMoves.
        const extra = effMoves - par;
        if (extra <= caps[0]) tier = 'krillion';
        else if (extra <= caps[1]) tier = 'deep';
        else if (extra <= caps[2]) tier = 'rare';
        else tier = 'schooler';
        score = Math.max(120, 400 - extra * 22 + timeLeft * 3);
        summary = T.win(effMoves, timeLeft);
        opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      } else {
        tier = litCount >= litNeeded ? 'schooler' : 'miss';
        score = litCount * 6;
        summary = T.timeout(litCount);
        if (tier === 'miss') opts.music?.bad?.();
        else opts.music?.good?.(2);
      }

      statusEl.textContent = summary;
      opts.done?.({ tier, score, summary });
    }

    function handleTap(idx) {
      if (finished || disposed) return;
      flipOn(cells, idx % W, Math.floor(idx / W));
      solutionMask[idx] = !solutionMask[idx];
      moves++;
      if (hintIdx === idx) hintIdx = -1;
      opts.music?.dice?.();
      buzz(10);
      render();
      if (cells.every(Boolean)) {
        finish(true);
      }
    }

    resetBtn.addEventListener('click', () => {
      if (finished || disposed) return;
      cells = initialCells.slice();
      solutionMask = initialSolution.slice();
      penaltyMoves += moves; // taps before a reset still count
      moves = 0;
      hintIdx = -1;
      render();
    });

    hintBtn.addEventListener('click', () => {
      if (finished || disposed) return;
      const nextHint = solutionMask.findIndex(Boolean);
      if (nextHint >= 0) {
        hintIdx = nextHint;
        penaltyMoves += 2;
        render();
      }
    });

    function onKeyDown(e) {
      if (finished || disposed || typingInField(e)) return;
      const r = Math.floor(focusIdx / W);
      const c = focusIdx % W;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        focusIdx = ((r - 1 + H) % H) * W + c;
        tileEls[focusIdx].focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        focusIdx = ((r + 1) % H) * W + c;
        tileEls[focusIdx].focus();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        focusIdx = r * W + ((c - 1 + W) % W);
        tileEls[focusIdx].focus();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        focusIdx = r * W + ((c + 1) % W);
        tileEls[focusIdx].focus();
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (document.activeElement && tileEls.includes(document.activeElement)) {
          e.preventDefault();
          handleTap(Number(document.activeElement.dataset.idx));
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);

    render();

    let clockId = setInterval(() => {
      if (finished || disposed) return;
      timeLeft--;
      timeEl.textContent = String(Math.max(0, timeLeft));
      if (timeLeft <= 0) {
        finish(false);
      }
    }, 1000);

    // v12: what a watcher sees (spectate.js): the lit and dark tiles
    opts.watch?.(() => {
      const g = gridView(W, H);
      for (let i = 0; i < W * H; i++) g.k[i] = cells[i] ? 10 : 2;
      return { g: [g] };
    });

    return function cleanup() {
      disposed = true;
      if (clockId) clearInterval(clockId);
      window.removeEventListener('keydown', onKeyDown);
      disposeFit();
    };
  },
};
