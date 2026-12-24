// Dò Mìn Hầm Mỏ / Cavern Minesweeper
// 100% self-contained papercraft ES module.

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

const STYLE_ID = 'mg-mines-paper-css';
const CSS = `
.mgm-wrap {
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
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  box-sizing: border-box;
}
.mgm-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 7px;
  margin-bottom: 9px;
}
.mgm-title {
  margin: 0;
  font-size: 1.03rem;
  font-weight: 700;
}
.mgm-sub {
  font-size: 0.74rem;
  color: #6b523b;
  margin-top: 2px;
}
.mgm-hud {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  margin-bottom: 9px;
}
.mgm-pill {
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
.mgm-pill strong {
  color: #b4532f;
}
.mgm-modes {
  display: flex;
  gap: 4px;
  padding: 3px;
  background: #e3d4b8;
  border: 1.5px solid #a9875c;
  border-radius: 12px;
  width: 100%;
  max-width: 318px;
  margin: 0 auto 8px;
  box-sizing: border-box;
}
.mgm-mode {
  flex: 1;
  font-family: inherit;
  border: 1.5px solid transparent;
  background: transparent;
  color: #3a291c;
  border-radius: 9px;
  padding: 6px 8px;
  min-height: 44px;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.mgm-mode[aria-pressed="true"] {
  background: #fbf6ec;
  border-color: #6b4a2a;
  box-shadow: 0 2px 0 #9c7a50;
}
.mgm-mode.is-flag[aria-pressed="true"] {
  background: #a8471f;
  border-color: #7d3217;
  color: #fffaf0;
  box-shadow: 0 2px 0 #6b2a10;
}
.mgm-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
  max-width: 318px;
  margin: 0 auto 9px;
  padding: 7px;
  background: #dfd0b4;
  border: 2px dashed #b68f5c;
  border-radius: 10px;
}
.mgm-cell {
  font-family: inherit;
  aspect-ratio: 1 / 1;
  border-radius: 6px;
  border: 1.5px solid #b68f5c;
  background: #fbf6ec;
  color: #3a291c;
  font-size: 0.95rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  box-shadow: 0 2px 0 #c9a97a;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
  user-select: none;
  -webkit-user-select: none;
  min-width: 0;
  transition: background 0.12s ease, transform 0.08s ease;
}
.mgm-cell:active:not(.is-open) {
  transform: translateY(1px);
}
.mgm-cell.is-open {
  background: #efe4cf;
  border-color: #d6bf9b;
  box-shadow: inset 0 1px 2px rgba(58,41,28,0.12);
  cursor: default;
}
.mgm-cell.is-flag {
  background: #f8e4cf;
  border-color: #b4532f;
}
.mgm-cell.is-mine {
  background: #e5b7a5;
  border-color: #9e3d20;
}
.mgm-cell.is-boom {
  background: #b4532f;
  border-color: #6b220d;
  color: #fffaf0;
}
.mgm-n1 { color: #2b5b84; }
.mgm-n2 { color: #3f6a4b; }
.mgm-n3 { color: #b4532f; }
.mgm-n4 { color: #6b3fa0; }
.mgm-n5 { color: #8b2635; }
.mgm-n6 { color: #2a7b76; }
.mgm-n7 { color: #3a291c; }
.mgm-n8 { color: #6b523b; }
.mgm-status {
  text-align: center;
  font-size: 0.8rem;
  font-weight: 700;
  color: #5b4430;
  min-height: 1.25em;
}
.mgm-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
.mgm-cell.is-flag.is-new { animation: mgmPop 0.22s ease; }
.mgm-cell.is-boom { animation: mgmShake 0.4s ease; }
@keyframes mgmPop { 50% { transform: scale(1.18); } }
@keyframes mgmShake { 20%, 60% { transform: translateX(-4px); } 40%, 80% { transform: translateX(4px); } }
/* phone / short window: see fitPlay; square board as large as the free box, mode switch under the thumb */
html .mgm-wrap.mg-fit .mgm-head { display: none; }
html .mgm-wrap.mg-fit .mgm-hud { margin: 0; gap: 4px; }
html .mgm-wrap.mg-fit .mgm-pill { padding: 4px; min-width: 0; font-size: 13px; }
html .mgm-wrap.mg-fit .mgm-grid { width: min(100cqw, 100cqh, 460px); height: min(100cqw, 100cqh, 460px); grid-template-rows: repeat(7, minmax(0, 1fr)); max-width: none; margin: 0; gap: 2px; padding: 3px; box-sizing: border-box; }
html .mgm-wrap.mg-fit .mgm-grid .mgm-cell { min-width: 0; min-height: 0; aspect-ratio: auto; font-size: clamp(14px, 6cqmin, 22px); }
html .mgm-wrap.mg-fit .mgm-modes { margin: 0; max-width: none; }
html .mgm-wrap.mg-fit .mgm-status { font-size: 13px; }
`;

const SIZE = 7;
const DURATION_MS = 55000;

const TEXT = {
  vi: {
    mines: 'Mìn',
    safe: 'An toàn',
    time: 'Giờ',
    modeOpen: '⛏️ Mở ô',
    modeFlag: '🚩 Cắm cờ',
    hint: 'Ô đầu tiên luôn an toàn',
    hintTouch: 'Ô đầu luôn an toàn. Nhấn giữ để cắm cờ',
    win: (t) => `Dọn sạch, còn ${t} giây`,
    boom: (ok, tot) => `Trúng mìn. Đã mở ${ok}/${tot} ô an toàn`,
    timeout: (ok, tot) => `Hết giờ. Đã mở ${ok}/${tot} ô an toàn`,
    spectator: 'Đang xem Dò Mìn Hầm Mỏ',
  },
  en: {
    mines: 'Mines',
    safe: 'Safe',
    time: 'Time',
    modeOpen: '⛏️ Dig',
    modeFlag: '🚩 Flag',
    hint: 'First click is always safe',
    hintTouch: 'First tap is safe. Hold to flag',
    win: (t) => `Cleared, ${t} s left`,
    boom: (ok, tot) => `Mine hit. Cleared ${ok}/${tot} safe tiles`,
    timeout: (ok, tot) => `Time's up. Cleared ${ok}/${tot} safe tiles`,
    spectator: 'Watching Cavern Minesweeper',
  },
};

export default {
  id: 'mines',
  category: 'logic',
  roles: ['trap', 'peril', 'trial'],
  title: {
    vi: 'Dò Mìn Hầm Mỏ',
    en: 'Cavern Minesweeper',
  },
  subtitle: {
    vi: 'Mở hết ô an toàn trong 55 giây',
    en: 'Clear all safe tiles in 55 s',
  },
  controls: {
    vi: 'Bấm/chạm để mở. Bấm phải, nhấn giữ hoặc nút 🚩 để cắm cờ',
    en: 'Click/tap to dig. Right-click, long-press or 🚩 to flag',
  },
  controlsTouch: {
    vi: 'Chạm để mở. Nhấn giữ hoặc chọn 🚩 để cắm cờ',
    en: 'Tap to dig. Long-press or pick 🚩 to flag',
  },
  credit: 'Classic Minesweeper — Papercraft original implementation',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgm-wrap';
      wrap.innerHTML = `
        <div class="mgm-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">💣</div>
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
    const LONG_MS = 350;
    const MOVE_TOL = 10;
    const rand = mulberry32((opts.seed ?? 777) ^ 0x4d494e45);
    const diff = opts.difficulty;
    // easy 8 / normal 9 / hard 10 mines on 7x7 (~16-20% density). With the
    // safe first click, ~40% of normal boards need no guess at all; more mines
    // means more forced guesses.
    const isEasy = diff === 'easy' || Number(diff) === 1;
    const isHard = diff === 'hard' || Number(diff) >= 3;
    const DIFF_LOOSE = isEasy ? 1.25 : isHard ? 0.8 : 1;
    const numMines = isHard ? 10 : isEasy ? 8 : 9;
    let guessClicks = 0; // reveals that were not logically forced (luck)
    const totalSafe = SIZE * SIZE - numMines;

    const cells = Array.from({ length: SIZE * SIZE }, () => ({
      mine: false,
      open: false,
      flag: false,
      adj: 0,
      boom: false,
    }));

    let minesPlaced = false;
    let flagMode = false;
    let openedSafe = 0;
    let flagCount = 0;
    let finished = false;
    let disposed = false;
    let timerId = null;
    const startTs = Date.now();

    function neighbors(idx) {
      const r = Math.floor(idx / SIZE);
      const c = idx % SIZE;
      const out = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
            out.push(nr * SIZE + nc);
          }
        }
      }
      return out;
    }

    // Cells provably safe from the open numbers alone (single-point + subset
    // rules, ignores the player's flags). Used to tell skill from a lucky guess.
    function provablySafe() {
      const known = new Array(SIZE * SIZE).fill(0); // 1 = mine, 2 = safe
      for (let pass = 0; pass < 12; pass++) {
        let changed = false;
        const cons = [];
        for (let i = 0; i < SIZE * SIZE; i++) {
          if (!cells[i].open || cells[i].mine || cells[i].adj === 0) continue;
          const un = neighbors(i).filter((n) => !cells[n].open && known[n] !== 2);
          const mc = un.filter((n) => known[n] === 1).length;
          cons.push({ u: un.filter((n) => known[n] !== 1), k: cells[i].adj - mc });
        }
        const mark = (list, v) => {
          for (const n of list) {
            if (known[n] !== v) {
              known[n] = v;
              changed = true;
            }
          }
        };
        for (const c of cons) {
          if (!c.u.length) continue;
          if (c.k === 0) mark(c.u, 2);
          else if (c.k === c.u.length) mark(c.u, 1);
        }
        for (const a of cons) {
          for (const b of cons) {
            if (a === b || !a.u.length || a.u.length >= b.u.length) continue;
            if (!a.u.every((x) => b.u.includes(x))) continue;
            const d = b.u.filter((x) => !a.u.includes(x));
            const dk = b.k - a.k;
            if (dk === 0) mark(d, 2);
            else if (dk === d.length) mark(d, 1);
          }
        }
        if (!changed) break;
      }
      const out = new Set();
      known.forEach((v, i) => {
        if (v === 2 && !cells[i].open) out.add(i);
      });
      return out;
    }

    function placeMines(safeIdx) {
      const forbidden = new Set([safeIdx, ...neighbors(safeIdx)]);
      const candidates = [];
      for (let i = 0; i < SIZE * SIZE; i++) {
        if (!forbidden.has(i)) candidates.push(i);
      }
      // Fisher-Yates shuffle
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      for (let k = 0; k < numMines; k++) {
        cells[candidates[k]].mine = true;
      }
      for (let i = 0; i < SIZE * SIZE; i++) {
        if (cells[i].mine) continue;
        cells[i].adj = neighbors(i).filter((n) => cells[n].mine).length;
      }
      minesPlaced = true;
    }

    const wrap = document.createElement('div');
    wrap.className = 'mgm-wrap';
    wrap.innerHTML = `
      <div class="mg-top">
      <div class="mgm-hud">
        <div class="mgm-pill">${T.mines}: <strong data-el="mines">${numMines}</strong></div>
        <div class="mgm-pill">${T.safe}: <strong data-el="safe">0/${totalSafe}</strong></div>
        <div class="mgm-pill">${T.time}: <strong data-el="time">55 s</strong></div>
      </div>
      </div>
      <div class="mg-box"><div class="mgm-grid" data-el="grid"></div></div>
      <div class="mg-bottom">
        <div class="mgm-status" data-el="status" role="status">${coarse ? T.hintTouch : T.hint}</div>
        <div class="mgm-modes" role="group">
          <button type="button" class="mgm-mode" data-mode="open" aria-pressed="true">${T.modeOpen}</button>
          <button type="button" class="mgm-mode is-flag" data-mode="flag" aria-pressed="false">${T.modeFlag}</button>
        </div>
      </div>
    `;
    container.appendChild(wrap);

    const modeBtns = [...wrap.querySelectorAll('[data-mode]')];
    const disposeFit = fitPlay(wrap);
    const minesEl = wrap.querySelector('[data-el="mines"]');
    const safeEl = wrap.querySelector('[data-el="safe"]');
    const timeEl = wrap.querySelector('[data-el="time"]');
    const gridEl = wrap.querySelector('[data-el="grid"]');
    const statusEl = wrap.querySelector('[data-el="status"]');

    const btnEls = [];
    const cellListeners = []; // [el, type, fn]
    let longTimer = 0;
    let longIdx = -1;
    const suppressClick = new Set(); // cells whose next click is the tail of a long press
    let lastFlag = -1;
    let pressX = 0;
    let pressY = 0;
    let lastPtrType = 'mouse';
    function clearLong() {
      if (longTimer) clearTimeout(longTimer);
      longTimer = 0;
    }
    function listen(el, type, fn) {
      el.addEventListener(type, fn);
      cellListeners.push([el, type, fn]);
    }
    for (let i = 0; i < SIZE * SIZE; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mgm-cell';
      btn.dataset.cell = '';
      listen(btn, 'pointerdown', (e) => {
        lastPtrType = e.pointerType || 'mouse';
        suppressClick.delete(i);
        if (lastPtrType === 'mouse') return;
        clearLong();
        longIdx = i;
        pressX = e.clientX;
        pressY = e.clientY;
        longTimer = setTimeout(() => {
          longTimer = 0;
          if (finished || disposed || longIdx !== i) return;
          suppressClick.add(i);
          if (cells[i].open) return;
          toggleFlag(i);
          buzz(25);
        }, LONG_MS);
      });
      listen(btn, 'pointermove', (e) => {
        if (!longTimer) return;
        if (Math.abs(e.clientX - pressX) > MOVE_TOL || Math.abs(e.clientY - pressY) > MOVE_TOL) clearLong();
      });
      listen(btn, 'pointerup', clearLong);
      listen(btn, 'pointercancel', clearLong);
      listen(btn, 'click', () => {
        if (suppressClick.delete(i)) return; // the long press already placed a flag
        if (flagMode) toggleFlag(i);
        else revealCell(i);
      });
      listen(btn, 'contextmenu', (e) => {
        e.preventDefault();
        // On touch the long-press timer already flagged; only a mouse right-click flags here.
        if (lastPtrType === 'mouse') toggleFlag(i);
      });
      gridEl.appendChild(btn);
      btnEls.push(btn);
    }

    function setMode(flag) {
      if (finished || disposed || flag === flagMode) return;
      flagMode = flag;
      for (const b of modeBtns) b.setAttribute('aria-pressed', String((b.dataset.mode === 'flag') === flag));
      opts.music?.dice?.();
    }
    for (const b of modeBtns) listen(b, 'click', () => setMode(b.dataset.mode === 'flag'));
    function onKeyDown(e) {
      if (typingInField(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'f' || e.key === 'F') setMode(!flagMode);
    }
    window.addEventListener('keydown', onKeyDown);
    function render() {
      for (let i = 0; i < SIZE * SIZE; i++) {
        const c = cells[i];
        const btn = btnEls[i];
        btn.className = 'mgm-cell';
        btn.dataset.cell = '';
        if (c.open) {
          btn.classList.add('is-open');
          if (c.mine) {
            btn.classList.add(c.boom ? 'is-boom' : 'is-mine');
            btn.textContent = c.boom ? '💥' : '💣';
          } else if (c.adj > 0) {
            btn.classList.add(`mgm-n${c.adj}`);
            btn.textContent = String(c.adj);
          } else {
            btn.textContent = '';
          }
        } else if (c.flag) {
          btn.classList.add('is-flag');
          if (i === lastFlag) btn.classList.add('is-new');
          btn.textContent = '🚩';
        } else {
          btn.textContent = '';
        }
      }
      minesEl.textContent = String(Math.max(0, numMines - flagCount));
      safeEl.textContent = `${openedSafe}/${totalSafe}`;
    }

    function toggleFlag(idx) {
      if (finished || disposed || cells[idx].open) return;
      cells[idx].flag = !cells[idx].flag;
      flagCount += cells[idx].flag ? 1 : -1;
      opts.music?.dice?.();
      lastFlag = idx;
      render();
      lastFlag = -1;
    }

    function finish(outcome) {
      if (finished || disposed) return;
      finished = true;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      // Reveal remaining mines on loss
      if (outcome !== 'win') {
        for (const c of cells) {
          if (c.mine) c.open = true;
        }
      }
      render();

      const timeLeft = Math.max(0, Math.ceil((DURATION_MS - (Date.now() - startTs)) / 1000));
      let tier = 'miss';
      let score = 0;
      let summary = '';

      if (outcome === 'win') {
        // A clean 7x7 takes ~18 reveals: ~25s for a fast, confident solver,
        // ~35-45s for an average one. Time limits (scaled by difficulty) set the
        // tier; luck is capped: krillion needs zero guessed reveals, deep at most 1,
        // rare at most 2.
        const elapsed = (DURATION_MS / 1000 - timeLeft) / DIFF_LOOSE;
        if (elapsed <= 24 && guessClicks === 0) tier = 'krillion';
        else if (elapsed <= 33 && guessClicks <= 1) tier = 'deep';
        else if (elapsed <= 43 && guessClicks <= 2) tier = 'rare';
        else tier = 'schooler';
        score = 260 + numMines * 20 + timeLeft * 6;
        summary = T.win(timeLeft);
        opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      } else if (outcome === 'timeout') {
        const ratio = openedSafe / totalSafe;
        tier = ratio >= 0.85 ? 'schooler' : 'miss';
        score = openedSafe * 4;
        summary = T.timeout(openedSafe, totalSafe);
        if (tier === 'miss') opts.music?.bad?.();
        else opts.music?.good?.(1);
      } else {
        tier = 'miss';
        score = openedSafe * 3;
        buzz([60, 40, 90]);
        summary = T.boom(openedSafe, totalSafe);
        opts.music?.bad?.();
      }

      statusEl.textContent = summary;
      opts.done?.({ tier, score, summary });
    }

    function revealCell(idx) {
      if (finished || disposed) return;
      const cell = cells[idx];
      if (cell.open || cell.flag) return;
      if (!minesPlaced) placeMines(idx);
      else if (!provablySafe().has(idx)) guessClicks++;

      if (cell.mine) {
        cell.open = true;
        cell.boom = true;
        finish('boom');
        return;
      }

      // BFS flood-fill for 0-adjacent cells
      const queue = [idx];
      let newlyOpened = 0;
      while (queue.length) {
        const cur = queue.shift();
        const c = cells[cur];
        if (c.open || c.flag || c.mine) continue;
        c.open = true;
        openedSafe++;
        newlyOpened++;
        if (c.adj === 0) {
          for (const nb of neighbors(cur)) {
            if (!cells[nb].open && !cells[nb].flag && !cells[nb].mine) {
              queue.push(nb);
            }
          }
        }
      }

      if (newlyOpened > 0) {
        opts.music?.good?.(newlyOpened >= 5 ? 2 : 1);
      }
      render();

      if (openedSafe >= totalSafe) {
        finish('win');
      }
    }

    timerId = setInterval(() => {
      if (finished || disposed) return;
      const left = Math.max(0, DURATION_MS - (Date.now() - startTs));
      timeEl.textContent = `${Math.ceil(left / 1000)} s`;
      if (left <= 0) finish('timeout');
    }, 150);

    render();

    // v12: what a watcher sees (spectate.js): the opened numbers, the flags and the mine that went off; never a closed mine
    opts.watch?.(() => {
      const g = gridView(SIZE, SIZE, 14);
      for (let i = 0; i < SIZE * SIZE; i++) {
        const c = cells[i];
        if (c.boom) { g.t[i] = '✹'; g.k[i] = 3; }
        else if (c.open) { g.k[i] = 1; g.t[i] = c.adj > 0 ? String(c.adj) : ''; }
        else if (c.flag) g.t[i] = '⚑';
      }
      return { g: [g] };
    });

    return function cleanup() {
      disposed = true;
      if (timerId) clearInterval(timerId);
      clearLong();
      window.removeEventListener('keydown', onKeyDown);
      disposeFit();
      for (const [el, type, fn] of cellListeners) el.removeEventListener(type, fn);
    };
  },
};
