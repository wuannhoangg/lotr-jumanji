// Bàn Cờ Hội Đồng / Council Caro (Gomoku)
// Adapted from TranHuuDat2004/Caro-Board (MIT) — 100% self-contained papercraft ES module.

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

const STYLE_ID = 'mg-caro-paper-css';
const CSS = `
.mgc-wrap {
  font-family: 'Noto Serif Paper', 'Noto Serif', Georgia, serif;
  color: #3a291c;
  background: #f6efe2;
  background-image: radial-gradient(rgba(180,83,47,0.05) 1px, transparent 0);
  background-size: 16px 16px;
  border: 2px solid #c9a97a;
  border-radius: 12px;
  padding: 14px;
  max-width: 440px;
  margin: 0 auto;
  box-shadow: 0 4px 0 #c9a97a, 0 10px 24px rgba(58,41,28,0.16);
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  box-sizing: border-box;
}
.mgc-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 8px;
  margin-bottom: 10px;
}
.mgc-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
}
.mgc-sub {
  font-size: 0.77rem;
  color: #6b523b;
  margin-top: 2px;
}
.mgc-pill {
  background: #efe4cf;
  border: 1.5px solid #c9a97a;
  border-radius: 8px;
  padding: 4px 10px;
  font-size: 0.85rem;
  font-weight: 700;
  box-shadow: 0 2px 0 #d8be96;
  white-space: nowrap;
}
.mgc-pill strong {
  color: #b4532f;
}
.mgc-legend {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  color: #5b4430;
  margin-bottom: 8px;
  gap: 8px;
}
.mgc-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  background: #fbf6ec;
  border: 1px solid #c9a97a;
}
.mgc-grid {
  display: grid;
  grid-template-columns: repeat(9, minmax(0, 1fr));
  grid-template-rows: repeat(9, minmax(0, 1fr));
  min-width: 0;
  gap: 1px;
  background: #9c7a4a;
  border: 2px solid #8a6940;
  border-radius: 8px;
  padding: 3px;
  box-shadow: inset 0 2px 5px rgba(58,41,28,0.15), 0 3px 0 #c9a97a;
  aspect-ratio: 1 / 1;
}
.mgc-cell {
  background: #faf3e5;
  border: none;
  padding: 0;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  border-radius: 3px;
  transition: background 0.12s ease;
  font-family: inherit;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  min-width: 0;
  overflow: hidden;
}
.mgc-cell.mgc-pick {
  background: #f6dfae;
  box-shadow: inset 0 0 0 3px #b4532f;
  z-index: 1;
}
.mgc-ghost {
  position: absolute;
  inset: 12%;
  border-radius: 50%;
  border: 2px dashed #a32e26;
  color: #a32e26;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.78rem;
  font-weight: 700;
  opacity: 0.75;
  pointer-events: none;
}
.mgc-cell:hover:not(:disabled) {
  background: #efe1c6;
}
.mgc-cell:focus-visible {
  outline: 2px solid #b4532f;
  outline-offset: -2px;
  z-index: 2;
}
.mgc-cell:disabled {
  cursor: default;
}
.mgc-wax {
  width: 76%;
  height: 76%;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #d96443, #a32e26 70%, #741d17);
  border: 1.5px solid #6b1a14;
  box-shadow: 0 2px 3px rgba(58,41,28,0.35), inset 0 1px 2px rgba(255,235,215,0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #f6efe2;
  font-size: 0.78rem;
  font-weight: 700;
  animation: mgcPop 0.16s ease-out;
}
.mgc-eye {
  width: 76%;
  height: 76%;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 50%, #c96a2b 0%, #3a291c 42%, #1d140e 100%);
  border: 1.5px solid #1d140e;
  box-shadow: 0 2px 3px rgba(29,20,14,0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #f4c152;
  font-size: 0.76rem;
  font-weight: 700;
  animation: mgcPop 0.16s ease-out;
}
.mgc-cell.mgc-last {
  box-shadow: inset 0 0 0 2px rgba(180, 83, 47, 0.65);
}
.mgc-cell.mgc-win {
  background: #f3d999 !important;
  box-shadow: inset 0 0 0 2px #b4532f;
}
@keyframes mgcPop {
  from { transform: scale(0.55); opacity: 0.4; }
  to { transform: scale(1); opacity: 1; }
}
.mgc-status {
  margin-top: 9px;
  text-align: center;
  font-size: 0.84rem;
  font-weight: 700;
  color: #5b4430;
  min-height: 1.3em;
}
.mgc-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
.mgc-cell.mgc-cross:not(.mgc-pick) { background: #f3e6c9; }
.mgc-confirm {
  display: none;
  width: 100%;
  min-height: 48px;
  margin-top: 8px;
  font-family: inherit;
  font-size: 1.05rem;
  font-weight: 700;
  color: #fffaf0;
  background: #a8471f;
  border: 1.5px solid #7d3217;
  border-radius: 10px;
  box-shadow: 0 3px 0 #6b2a10;
  cursor: pointer;
  touch-action: manipulation;
}
.mgc-confirm:disabled { opacity: 0.4; cursor: default; box-shadow: none; }
.mgc-touch .mgc-confirm { display: block; }
.mgc-touch .mgc-grid { touch-action: none; }
/* phone / short window: see fitPlay; square board as large as the free box */
html .mgc-wrap.mg-fit .mg-top { flex-direction: row; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px; }
html .mgc-wrap.mg-fit .mgc-head { border: 0; padding: 0; margin: 0; }
html .mgc-wrap.mg-fit .mgc-legend { margin: 0; gap: 6px; font-size: 13px; }
html .mgc-wrap.mg-fit .mgc-grid { width: min(100cqw, 100cqh, 480px); height: min(100cqw, 100cqh, 480px); aspect-ratio: auto; margin: 0; padding: 2px; box-sizing: border-box; }
html .mgc-wrap.mg-fit .mgc-grid .mgc-cell { min-width: 0; min-height: 0; }
html .mgc-wrap.mg-fit .mgc-status { margin: 0; font-size: 13px; }
html .mgc-wrap.mg-fit .mgc-confirm { margin: 0; }
`;

const SIZE = 9;
const WIN_LEN = 4;
const DIRS = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

const TEXT = {
  vi: {
    moves: 'Nước',
    you: 'Bạn',
    ai: 'Bóng Tối',
    yourTurn: 'Lượt của bạn',
    pickTurn: 'Chạm ô để ngắm, chạm lại để đặt',
    pickConfirm: 'Chạm lại ô đó hoặc bấm Đặt',
    place: 'Đặt quân',
    aiTurn: 'Bóng Tối đang nghĩ…',
    win: (m) => `Thắng sau ${m} nước`,
    draw: 'Hòa',
    loss: 'Bóng Tối xếp đủ 4 quân trước',
    spectator: 'Đang xem Bàn Cờ Hội Đồng',
  },
  en: {
    moves: 'Moves',
    you: 'You',
    ai: 'Shadow',
    yourTurn: 'Your turn',
    pickTurn: 'Tap to aim, tap again to place',
    pickConfirm: 'Tap it again or press Place',
    place: 'Place',
    aiTurn: 'Shadow is thinking…',
    win: (m) => `Won in ${m} moves`,
    draw: 'Draw',
    loss: 'Shadow got 4 first',
    spectator: 'Watching Council Caro',
  },
};

export default {
  id: 'caro',
  category: 'logic',
  roles: ['trial', 'gate', 'peril'],
  title: {
    vi: 'Bàn Cờ Hội Đồng',
    en: 'Council Caro',
  },
  subtitle: {
    vi: 'Xếp 4 quân liên tiếp trước Bóng Tối',
    en: 'Get 4 in a row before the Shadow',
  },
  controls: {
    vi: 'Bấm ô trống để đặt (hoặc mũi tên + Enter)',
    en: 'Click an empty square (or Arrows + Enter)',
  },
  controlsTouch: {
    vi: 'Chạm ô để ngắm, chạm lại hoặc bấm Đặt quân',
    en: 'Tap to aim, tap again or press Place',
  },
  credit: 'Adapted from TranHuuDat2004/Caro-Board (MIT)',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];
    const diff = opts.difficulty || 'normal';

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgc-wrap';
      wrap.innerHTML = `
        <div class="mgc-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">♟️</div>
          <div>${T.spectator}</div>
        </div>
      `;
      container.appendChild(wrap);
      return () => {};
    }

    const rand = mulberry32((opts.seed ?? 2025) ^ 0x4341524f);
    const board = Array(SIZE * SIZE).fill(0); // 0 empty, 1 player, 2 AI
    let playerMoves = 0;
    let locked = false;
    let finished = false;
    let disposed = false;
    let aiTimer = 0;
    let lastIdx = -1;
    let focusIdx = Math.floor((SIZE * SIZE) / 2);
    // Touch: two-step placement (tap selects, tap the same square again confirms).
    const coarse =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    let lastPtrType = coarse ? 'touch' : 'mouse';
    let pickIdx = -1;

    const wrap = document.createElement('div');
    wrap.className = 'mgc-wrap' + (coarse ? ' mgc-touch' : '');
    wrap.innerHTML = `
      <div class="mg-top">
      <div class="mgc-head">
        <div class="mgc-pill">${T.moves}: <strong data-el="moves">0</strong></div>
      </div>
      <div class="mgc-legend">
        <span class="mgc-tag"><span style="color:#a32e26;">✦</span> ${T.you}</span>
        <span class="mgc-tag"><span style="color:#3a291c;">◉</span> ${T.ai}</span>
      </div>
      </div>
      <div class="mg-box"><div class="mgc-grid" role="grid"></div></div>
      <div class="mg-bottom">
        <div class="mgc-status" data-el="status" role="status">${coarse ? T.pickTurn : T.yourTurn}</div>
        <button type="button" class="mgc-confirm" data-el="confirm" disabled>${T.place}</button>
      </div>
    `;
    container.appendChild(wrap);

    const gridEl = wrap.querySelector('.mgc-grid');
    const movesEl = wrap.querySelector('[data-el="moves"]');
    const statusEl = wrap.querySelector('[data-el="status"]');
    const confirmBtn = wrap.querySelector('[data-el="confirm"]');
    const disposeFit = fitPlay(wrap);
    const cells = [];

    for (let i = 0; i < SIZE * SIZE; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mgc-cell';
      btn.dataset.idx = String(i);
      btn.setAttribute('aria-label', `Row ${Math.floor(i / SIZE) + 1} Col ${(i % SIZE) + 1}`);
      btn.dataset.cell = String(i);
      // Pointer taps on touch are handled by the grid (aim, drag, confirm); this covers mouse, keyboard and scripts.
      btn.addEventListener('click', (e) => {
        if (lastPtrType !== 'mouse' && e.detail > 0) return;
        onCellTap(i);
      });
      gridEl.appendChild(btn);
      cells.push(btn);
    }
    let aim = null; // { id, start: pick before this touch, moved }
    function cellAt(x, y) {
      const b = gridEl.getBoundingClientRect();
      const clamp = (v) => Math.max(0, Math.min(SIZE - 1, v));
      return clamp(Math.floor(((y - b.top) / b.height) * SIZE)) * SIZE + clamp(Math.floor(((x - b.left) / b.width) * SIZE));
    }
    const onGridPointerDown = (e) => {
      lastPtrType = e.pointerType || 'mouse';
      if (lastPtrType === 'mouse' || finished || disposed || locked) return;
      aim = { id: e.pointerId, start: pickIdx, first: cellAt(e.clientX, e.clientY) };
      try { gridEl.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      select(aim.first);
    };
    const onGridPointerMove = (e) => {
      if (aim && e.pointerId === aim.id) select(cellAt(e.clientX, e.clientY));
    };
    const onGridPointerUp = (e) => {
      if (!aim || e.pointerId !== aim.id) return;
      const idx = cellAt(e.clientX, e.clientY);
      const confirm = aim.start >= 0 && idx === aim.start && aim.first === idx;
      aim = null;
      if (confirm) handlePlayerClick(idx);
      else select(idx);
    };
    const onGridPointerCancel = () => { aim = null; };
    gridEl.addEventListener('pointerdown', onGridPointerDown);
    gridEl.addEventListener('pointermove', onGridPointerMove);
    gridEl.addEventListener('pointerup', onGridPointerUp);
    gridEl.addEventListener('pointercancel', onGridPointerCancel);
    confirmBtn.addEventListener('click', () => {
      if (pickIdx >= 0) handlePlayerClick(pickIdx);
    });

    function clearPick() {
      confirmBtn.disabled = true;
      for (const el of cells) el.classList.remove('mgc-cross');
      if (pickIdx < 0) return;
      const el = cells[pickIdx];
      el.classList.remove('mgc-pick');
      if (board[pickIdx] === 0) el.innerHTML = '';
      pickIdx = -1;
    }

    // Aim preview: the square with a ghost stone, its row and column lightly shaded.
    function select(idx) {
      if (finished || disposed || locked || idx === pickIdx || board[idx] !== 0) return;
      clearPick();
      pickIdx = idx;
      cells.forEach((el, i) => {
        if (Math.floor(i / SIZE) === Math.floor(idx / SIZE) || i % SIZE === idx % SIZE) el.classList.add('mgc-cross');
      });
      cells[idx].classList.add('mgc-pick');
      cells[idx].innerHTML = '<span class="mgc-ghost">✦</span>';
      confirmBtn.disabled = false;
      statusEl.textContent = T.pickConfirm;
      buzz(8);
    }

    function onCellTap(idx) {
      if (finished || disposed || locked || board[idx] !== 0) return;
      if (lastPtrType === 'mouse' || pickIdx === idx) handlePlayerClick(idx);
      else select(idx);
    }

    function inBounds(r, c) {
      return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
    }

    function getWinningLine(idx, who) {
      const r0 = Math.floor(idx / SIZE);
      const c0 = idx % SIZE;
      for (const [dx, dy] of DIRS) {
        const line = [idx];
        for (let step = 1; step < WIN_LEN; step++) {
          const r = r0 + dy * step;
          const c = c0 + dx * step;
          if (!inBounds(r, c) || board[r * SIZE + c] !== who) break;
          line.push(r * SIZE + c);
        }
        for (let step = 1; step < WIN_LEN; step++) {
          const r = r0 - dy * step;
          const c = c0 - dx * step;
          if (!inBounds(r, c) || board[r * SIZE + c] !== who) break;
          line.push(r * SIZE + c);
        }
        if (line.length >= WIN_LEN) return line;
      }
      return null;
    }

    // Score a candidate cell for `who` by examining all 4 directions
    function scoreLinePotential(idx, who) {
      const r0 = Math.floor(idx / SIZE);
      const c0 = idx % SIZE;
      let total = 0;
      let openThrees = 0;
      for (const [dx, dy] of DIRS) {
        let count = 1;
        let openEnds = 0;

        let step = 1;
        while (step < WIN_LEN) {
          const r = r0 + dy * step;
          const c = c0 + dx * step;
          if (!inBounds(r, c)) break;
          const v = board[r * SIZE + c];
          if (v === who) count++;
          else {
            if (v === 0) openEnds++;
            break;
          }
          step++;
        }

        step = 1;
        while (step < WIN_LEN) {
          const r = r0 - dy * step;
          const c = c0 - dx * step;
          if (!inBounds(r, c)) break;
          const v = board[r * SIZE + c];
          if (v === who) count++;
          else {
            if (v === 0) openEnds++;
            break;
          }
          step++;
        }

        if (count >= WIN_LEN) {
          total += 100000;
        } else if (count === 3) {
          if (openEnds === 2) {
            total += 4500;
            openThrees++;
          } else if (openEnds === 1) {
            total += 700;
          }
        } else if (count === 2) {
          if (openEnds === 2) total += 260;
          else if (openEnds === 1) total += 45;
        } else if (count === 1 && openEnds === 2) {
          total += 10;
        }
      }
      if (openThrees >= 2) total += 3500;
      return total;
    }

    // Shadow lookahead: with probability `deepRate` the Shadow searches 2 plies
    // (own move, then your best reply) instead of using the greedy score alone.
    const deepRate = diff === 'hard' ? 0.7 : diff === 'easy' ? 0.15 : 0.35;

    function nearStones(i) {
      const r = Math.floor(i / SIZE);
      const c = i % SIZE;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          if (inBounds(r + dr, c + dc) && board[(r + dr) * SIZE + c + dc] !== 0) return true;
        }
      }
      return false;
    }

    function staticEval() {
      let s = 0;
      for (let i = 0; i < board.length; i++) {
        if (board[i] !== 0) continue;
        s += Math.min(scoreLinePotential(i, 2), 9000) - Math.min(scoreLinePotential(i, 1), 9000);
      }
      return s;
    }

    // Value for the Shadow of placing at `idx`, assuming you answer with your best reply.
    function deepValue(idx) {
      board[idx] = 2;
      let worst = Infinity;
      const replies = [];
      for (let j = 0; j < board.length; j++) {
        if (board[j] === 0 && nearStones(j)) replies.push(j);
      }
      replies.sort((a, b) => scoreLinePotential(b, 1) - scoreLinePotential(a, 1));
      for (const j of replies.slice(0, 8)) {
        board[j] = 1;
        const v = getWinningLine(j, 1) ? -1e6 : staticEval();
        board[j] = 0;
        if (v < worst) worst = v;
      }
      board[idx] = 0;
      return worst === Infinity ? 0 : worst;
    }

    function pickDeepMove() {
      const cand = [];
      for (let i = 0; i < board.length; i++) {
        if (board[i] === 0 && nearStones(i)) {
          cand.push({ i, s: scoreLinePotential(i, 2) + scoreLinePotential(i, 1) * 1.05 });
        }
      }
      cand.sort((a, b) => b.s - a.s);
      let best = -1;
      let bv = -Infinity;
      for (const { i } of cand.slice(0, 10)) {
        const v = deepValue(i);
        if (v > bv) {
          bv = v;
          best = i;
        }
      }
      return best;
    }

    function pickAiMove() {
      // Priority 1: AI immediate win
      for (let i = 0; i < board.length; i++) {
        if (board[i] !== 0) continue;
        board[i] = 2;
        const w = getWinningLine(i, 2);
        board[i] = 0;
        if (w) return i;
      }
      // Priority 2: Block player immediate win
      for (let i = 0; i < board.length; i++) {
        if (board[i] !== 0) continue;
        board[i] = 1;
        const w = getWinningLine(i, 1);
        board[i] = 0;
        if (w) return i;
      }
      // Priority 2b: sometimes look one reply ahead
      if (rand() < deepRate) {
        const dm = pickDeepMove();
        if (dm >= 0) return dm;
      }
      // Priority 3: Tactical offense/defense threat scoring
      const scored = [];
      const center = (SIZE - 1) / 2;
      const defWeight = diff === 'hard' ? 1.18 : diff === 'easy' ? 0.92 : 1.08;
      for (let i = 0; i < board.length; i++) {
        if (board[i] !== 0) continue;
        const r = Math.floor(i / SIZE);
        const c = i % SIZE;
        const off = scoreLinePotential(i, 2);
        const def = scoreLinePotential(i, 1);
        const centerBonus = Math.max(0, 8 - (Math.abs(r - center) + Math.abs(c - center))) * 2;
        const jitter = rand() * 6;
        scored.push({ i, s: off + def * defWeight + centerBonus + jitter });
      }
      if (scored.length === 0) return -1;
      scored.sort((a, b) => b.s - a.s);
      if (diff === 'easy' && scored.length > 1 && rand() < 0.25) {
        return scored[1].i;
      }
      return scored[0].i;
    }

    function placePiece(idx, who) {
      board[idx] = who;
      if (lastIdx >= 0) cells[lastIdx].classList.remove('mgc-last');
      lastIdx = idx;
      const cell = cells[idx];
      cell.disabled = true;
      cell.classList.add('mgc-last');
      cell.innerHTML = who === 1
        ? '<span class="mgc-wax">✦</span>'
        : '<span class="mgc-eye">◉</span>';
    }

    function finish(outcome, winLine = null) {
      if (finished || disposed) return;
      finished = true;
      locked = true;
      if (aiTimer) clearTimeout(aiTimer);
      if (winLine) {
        for (const i of winLine) cells[i].classList.add('mgc-win');
      }
      let tier = 'miss';
      let score = 0;
      let summary = '';
      if (outcome === 'win') {
        // Move caps: krillion = win in the minimum 4-ish moves; slow wins are only 'schooler'.
        const cap = diff === 'hard' ? [4, 5, 6] : diff === 'easy' ? [4, 5, 8] : [4, 5, 7];
        if (playerMoves <= cap[0]) tier = 'krillion';
        else if (playerMoves <= cap[1]) tier = 'deep';
        else if (playerMoves <= cap[2]) tier = 'rare';
        else tier = 'schooler';
        score = Math.max(120, 420 - playerMoves * 18);
        summary = T.win(playerMoves);
        opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      } else if (outcome === 'draw') {
        tier = 'schooler';
        score = 100;
        summary = T.draw;
        opts.music?.good?.(2);
      } else {
        tier = 'miss';
        score = Math.min(60, playerMoves * 6);
        summary = T.loss;
        opts.music?.bad?.();
        buzz([60, 40, 90]);
      }
      statusEl.textContent = summary;
      opts.done?.({ tier, score, summary });
    }

    function handlePlayerClick(idx) {
      if (finished || disposed || locked || board[idx] !== 0) return;
      clearPick();
      playerMoves++;
      movesEl.textContent = String(playerMoves);
      placePiece(idx, 1);
      opts.music?.dice?.();

      const winLine = getWinningLine(idx, 1);
      if (winLine) {
        finish('win', winLine);
        return;
      }
      if (board.every((v) => v !== 0)) {
        finish('draw');
        return;
      }

      locked = true;
      statusEl.textContent = T.aiTurn;
      aiTimer = setTimeout(() => {
        if (finished || disposed) return;
        const aiIdx = pickAiMove();
        if (aiIdx >= 0) {
          placePiece(aiIdx, 2);
          const aiWin = getWinningLine(aiIdx, 2);
          if (aiWin) {
            finish('loss', aiWin);
            return;
          }
          if (board.every((v) => v !== 0)) {
            finish('draw');
            return;
          }
        }
        locked = false;
        statusEl.textContent = lastPtrType === 'mouse' ? T.yourTurn : T.pickTurn;
      }, 240);
    }

    function onKeyDown(e) {
      if (finished || disposed || typingInField(e)) return;
      const r = Math.floor(focusIdx / SIZE);
      const c = focusIdx % SIZE;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        focusIdx = ((r - 1 + SIZE) % SIZE) * SIZE + c;
        cells[focusIdx].focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        focusIdx = ((r + 1) % SIZE) * SIZE + c;
        cells[focusIdx].focus();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        focusIdx = r * SIZE + ((c - 1 + SIZE) % SIZE);
        cells[focusIdx].focus();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        focusIdx = r * SIZE + ((c + 1) % SIZE);
        cells[focusIdx].focus();
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (document.activeElement && cells.includes(document.activeElement)) {
          e.preventDefault();
          handlePlayerClick(Number(document.activeElement.dataset.idx));
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);

    // v12: what a watcher sees of this trial (spectate.js): the stones, the last one lit, the status line
    opts.watch?.(() => {
      const g = gridView(SIZE, SIZE);
      for (let i = 0; i < board.length; i++) {
        if (board[i] === 1) { g.t[i] = '✦'; g.k[i] = 3; } else if (board[i] === 2) { g.t[i] = '◉'; g.k[i] = 2; }
        if (i === lastIdx && board[i]) g.k[i] = board[i] === 1 ? 7 : 8;
      }
      return { g: [g], n: statusEl.textContent };
    });

    return function cleanup() {
      disposed = true;
      if (aiTimer) clearTimeout(aiTimer);
      window.removeEventListener('keydown', onKeyDown);
      gridEl.removeEventListener('pointerdown', onGridPointerDown);
      gridEl.removeEventListener('pointermove', onGridPointerMove);
      gridEl.removeEventListener('pointerup', onGridPointerUp);
      gridEl.removeEventListener('pointercancel', onGridPointerCancel);
      disposeFit();
    };
  },
};
