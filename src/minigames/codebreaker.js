// Mật Mã Sáp Đỏ (Mastermind) / Wax Seal Codebreaker
// Adapted from joeseesun/mastermind-3d (MIT) — 100% self-contained papercraft ES module.

import { gridView } from '../spectate.js';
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

const STYLE_ID = 'mg-codebreaker-paper-css';
const CSS = `
.mgk-wrap {
  font-family: 'Noto Serif Paper', 'Noto Serif', Georgia, serif;
  color: #3a291c;
  background: #f6efe2;
  background-image: radial-gradient(rgba(180,83,47,0.05) 1px, transparent 0);
  background-size: 16px 16px;
  border: 2px solid #c9a97a;
  border-radius: 12px;
  padding: 14px;
  max-width: 450px;
  margin: 0 auto;
  box-shadow: 0 4px 0 #c9a97a, 0 10px 24px rgba(58,41,28,0.16);
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
}
.mgk-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 8px;
  margin-bottom: 10px;
}
.mgk-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
}
.mgk-sub {
  font-size: 0.76rem;
  color: #6b523b;
  margin-top: 2px;
}
.mgk-pill {
  background: #efe4cf;
  border: 1.5px solid #c9a97a;
  border-radius: 8px;
  padding: 4px 9px;
  font-size: 0.78rem;
  font-weight: 700;
  box-shadow: 0 2px 0 #d8be96;
  white-space: nowrap;
}
.mgk-pill strong {
  color: #b4532f;
}
.mgk-secret-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: #efe4cf;
  border: 1.5px solid #b68f5c;
  border-radius: 9px;
  padding: 7px 10px;
  margin-bottom: 9px;
}
.mgk-secret-lbl {
  font-size: 0.76rem;
  font-weight: 700;
  color: #6b523b;
}
.mgk-secret-slots {
  display: flex;
  gap: 6px;
}
.mgk-rows {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 10px;
}
.mgk-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 8px;
  border-radius: 8px;
  background: #fbf6ec;
  border: 1.5px solid #dcc49e;
}
.mgk-row.is-active {
  background: #fffaf0;
  border-color: #b4532f;
  box-shadow: 0 2px 0 rgba(180, 83, 47, 0.25);
}
.mgk-row-num {
  font-size: 0.75rem;
  font-weight: 700;
  color: #8a6940;
  width: 18px;
  text-align: center;
}
.mgk-slots {
  display: flex;
  gap: 7px;
  flex: 1;
  justify-content: center;
}
.mgk-slot {
  width: 40px;
  height: 40px;
  touch-action: manipulation;
  border-radius: 50%;
  border: 2px dashed #c9a97a;
  background: #f3ead8;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.05rem;
  font-weight: 700;
  cursor: default;
  padding: 0;
  font-family: inherit;
  transition: transform 0.08s ease;
}
.mgk-slot.is-filled {
  border-style: solid;
  color: #f6efe2;
  box-shadow: 0 2px 0 rgba(58,41,28,0.32), inset 0 1px 2px rgba(255,255,255,0.35);
}
.mgk-slot.is-editable {
  cursor: pointer;
}
@media (hover: hover) {
  .mgk-slot.is-editable:hover {
    transform: scale(1.06);
  }
}
.mgk-pegs {
  display: grid;
  grid-template-columns: repeat(2, 12px);
  grid-template-rows: repeat(2, 12px);
  gap: 4px;
  padding: 3px;
  background: #efe4cf;
  border: 1px solid #c9a97a;
  border-radius: 6px;
}
.mgk-peg {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #e1d0b2;
  border: 1px solid #bfa276;
  box-sizing: border-box;
}
.mgk-peg.is-exact {
  background: radial-gradient(circle at 35% 30%, #e05344, #a32e26 75%);
  border-color: #6b1a14;
}
.mgk-peg.is-partial {
  background: radial-gradient(circle at 35% 30%, #f7d774, #c4922c 80%);
  border-color: #856017;
}
.mgk-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 14px;
  font-size: 0.74rem;
  color: #6b523b;
  margin-bottom: 8px;
}
.mgk-legend span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.mgk-palette {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
  margin-bottom: 8px;
}
.mgk-rune-btn {
  font-family: inherit;
  border: 1.5px solid #7d5b35;
  border-radius: 9px;
  padding: 6px 2px;
  min-height: 52px;
  justify-content: center;
  cursor: pointer;
  color: #f6efe2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  box-shadow: 0 3px 0 rgba(58,41,28,0.35);
  transition: transform 0.06s ease;
  touch-action: manipulation;
}
.mgk-rune-btn:active {
  transform: translateY(2px);
}
.mgk-rune-sym {
  font-size: 1.1rem;
  line-height: 1;
}
.mgk-rune-lbl {
  font-size: 0.62rem;
  opacity: 0.92;
  line-height: 1;
}
.mgk-actions {
  display: flex;
  gap: 8px;
}
.mgk-btn {
  flex: 1;
  font-family: inherit;
  background: #fbf6ec;
  color: #3a291c;
  border: 1.5px solid #9c7a50;
  border-radius: 8px;
  padding: 8px 10px;
  min-height: 46px;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 2px 0 #b89463;
  touch-action: manipulation;
}
@media (hover: hover) {
  .mgk-btn:hover:not(:disabled) {
    background: #f1e3ca;
  }
}
.mgk-btn-submit {
  flex: 2;
  background: #b4532f;
  color: #f6efe2;
  border-color: #7d361c;
  box-shadow: 0 2px 0 #7d361c;
}
@media (hover: hover) {
  .mgk-btn-submit:hover:not(:disabled) {
    background: #c55d37;
  }
}
@media (max-width: 420px) {
  .mgk-wrap { padding: 8px; }
  .mgk-slots { gap: 5px; }
}
@media (max-width: 360px) {
  .mgk-wrap { padding: 6px; }
  .mgk-palette { gap: 4px; }
  .mgk-rune-lbl { font-size: 0.6rem; }
}
.mgk-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.mgk-status {
  margin-top: 7px;
  text-align: center;
  font-size: 0.82rem;
  font-weight: 700;
  color: #5b4430;
  min-height: 1.2em;
}
.mgk-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
#panel .sheet:has(.mgk-wrap)::after { display: none; }
/* v9 phone fit: no card-in-card borders, shorter rows (30 px seals), and the seal palette + "Thử mã" row stick to the bottom of the sheet.
   Short landscape: attempts on the left, secret, seals and buttons on the right. */
@media (max-width: 700px), (orientation: landscape) and (max-height: 520px) {
  html .mg-stage:has(.mgk-wrap), html[data-device] .mg-stage:has(.mgk-wrap) { border: 0; background: none; padding: 0; min-height: 0; }
  .mgk-wrap { border: 0; box-shadow: none; background: transparent; padding: 0; border-radius: 0; max-width: none; }
  .mgk-head { border: 0; padding: 0; margin: 0 0 4px; }
  .mgk-sub { margin: 0; }
  .mgk-secret-bar { padding: 3px 8px; margin-bottom: 5px; }
  .mgk-rows { gap: 3px; margin-bottom: 5px; }
  .mgk-row { padding: 2px 6px; gap: 6px; }
  .mgk-slots { gap: 5px; }
  html[data-input] .mgk-rows .mgk-slot { width: 44px; height: 44px; min-width: 44px; min-height: 44px; font-size: 0.9rem; }
  .mgk-pegs { grid-template-columns: repeat(2, 10px); grid-template-rows: repeat(2, 10px); gap: 3px; padding: 2px; }
  .mgk-peg { width: 10px; height: 10px; }
  .mgk-legend { margin-bottom: 5px; font-size: 0.7rem; gap: 2px 10px; }
  .mgk-palette { gap: 4px; margin-bottom: 5px; }
  html[data-input] .mgk-rune-btn { min-height: 44px; padding: 3px 2px; }
  html[data-input] .mgk-btn { min-height: 44px; padding: 4px 10px; }
  .mgk-status { margin-top: 4px; font-size: 0.76rem; min-height: 1.1em; }
}
@media (max-width: 700px) {
  .mgk-dock {
    position: sticky;
    bottom: 0;
    z-index: 3;
    background: var(--paper, #f6efe2);
    padding: 5px 0 2px;
    border-top: 1px solid rgba(58,41,28,.18);
  }
}
@media (orientation: landscape) and (max-height: 520px) {
  .mgk-wrap { display: grid; grid-template-columns: minmax(0, 240px) minmax(0, 1fr); gap: 0 16px; align-items: start; }
  .mgk-rows { grid-column: 1; grid-row: 1 / span 4; margin: 0; }
  .mgk-head { grid-column: 2; grid-row: 1; }
  .mgk-secret-bar { grid-column: 2; grid-row: 2; }
  .mgk-legend { grid-column: 2; grid-row: 3; }
  .mgk-dock { grid-column: 2; grid-row: 4; position: static; border: 0; padding: 0; }
}
`;

const CODE_LEN = 4;
const MAX_TRIES = 7;

const RUNES = [
  { id: 0, sym: '◎', bg: '#c4922c', edge: '#856017', name: { vi: 'Trống', en: 'Drum' } },
  { id: 1, sym: '❧', bg: '#3f6a4b', edge: '#24422c', name: { vi: 'Lá', en: 'Leaf' } },
  { id: 2, sym: '♛', bg: '#b4532f', edge: '#753118', name: { vi: 'Mão', en: 'Crown' } },
  { id: 3, sym: '◉', bg: '#9b2c2c', edge: '#611818', name: { vi: 'Trăng', en: 'Moon' } },
  { id: 4, sym: '✦', bg: '#3d5a80', edge: '#23364f', name: { vi: 'Sao', en: 'Star' } },
  { id: 5, sym: '⚒', bg: '#7a5230', edge: '#4a301a', name: { vi: 'Búa', en: 'Hammer' } },
];

const TEXT = {
  vi: {
    tries: 'Lượt',
    secret: 'Mật mã kín',
    exact: 'Sáp đỏ: đúng chỗ',
    partial: 'Ghim vàng: sai chỗ',
    undo: 'Xóa',
    submit: 'Thử mã',
    distinctNote: '4 con dấu khác nhau',
    dupNote: 'Được trùng con dấu',
    prompt: 'Chọn 4 con dấu rồi bấm Thử mã',
    win: (n) => `Giải được sau ${n} lượt`,
    loss: 'Hết 7 lượt, mã đã lộ',
    spectator: 'Đang xem Mật Mã Sáp Đỏ',
  },
  en: {
    tries: 'Try',
    secret: 'Sealed Code',
    exact: 'Red Wax: right spot',
    partial: 'Gold Pin: wrong spot',
    undo: 'Undo',
    submit: 'Test Code',
    distinctNote: '4 different seals',
    dupNote: 'Repeats allowed',
    prompt: 'Pick 4 seals, then Test Code',
    win: (n) => `Cracked in ${n} tries`,
    loss: 'Out of 7 tries, code revealed',
    spectator: 'Watching Wax Seal Codebreaker',
  },
};

// Standard Mastermind two-pass evaluator (adapted from joeseesun/mastermind-3d)
function evaluateGuess(secret, guess) {
  let exact = 0;
  const sRem = [];
  const gRem = [];
  for (let i = 0; i < secret.length; i++) {
    if (guess[i] === secret[i]) exact++;
    else {
      sRem.push(secret[i]);
      gRem.push(guess[i]);
    }
  }
  const counts = {};
  for (const r of sRem) counts[r] = (counts[r] || 0) + 1;
  let partial = 0;
  for (const r of gRem) {
    if (counts[r] > 0) {
      partial++;
      counts[r]--;
    }
  }
  return { exact, partial };
}

export default {
  id: 'codebreaker',
  category: 'logic',
  roles: ['gate', 'trial', 'boon'],
  title: {
    vi: 'Mật Mã Sáp Đỏ',
    en: 'Wax Seal Codebreaker',
  },
  subtitle: {
    vi: 'Đoán mã 4 con dấu trong 7 lượt',
    en: 'Crack the 4-seal code in 7 tries',
  },
  controls: {
    vi: 'Bấm con dấu (hoặc phím 1–6), Enter để thử',
    en: 'Click seals (or keys 1–6), Enter to test',
  },
  credit: 'Adapted from joeseesun/mastermind-3d (MIT)',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];
    const diff = opts.difficulty || 'normal';
    // Repeats allowed (1296 codes) from normal up; only easy keeps 4 distinct seals (360 codes).
    const allowDups = diff !== 'easy';
    // Effective tries = tries + guesses that contradict earlier feedback.
    // [krillion, deep, rare, schooler] upper bounds; above the last = miss.
    const caps = diff === 'hard' ? [3, 4, 5, 7] : diff === 'easy' ? [3, 4, 6, 9] : [3, 4, 5, 8];

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgk-wrap';
      wrap.innerHTML = `
        <div class="mgk-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">🔐</div>
          <div>${T.spectator}</div>
        </div>
      `;
      container.appendChild(wrap);
      return () => {};
    }

    const rand = mulberry32((opts.seed ?? 4096) ^ 0x4d415354);

    // Generate secret code
    let secret = [];
    if (allowDups) {
      for (let i = 0; i < CODE_LEN; i++) {
        secret.push(Math.floor(rand() * RUNES.length));
      }
    } else {
      const pool = RUNES.map((r) => r.id);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      secret = pool.slice(0, CODE_LEN);
    }

    const history = [];
    let wasted = 0;
    let current = Array(CODE_LEN).fill(null);
    let finished = false;
    let disposed = false;

    const wrap = document.createElement('div');
    wrap.className = 'mgk-wrap';
    wrap.innerHTML = `
      <div class="mgk-head">
        <div>
          <div class="mgk-sub">${allowDups ? T.dupNote : T.distinctNote}</div>
        </div>
        <div class="mgk-pill">${T.tries}: <strong data-el="try">1</strong>/${MAX_TRIES}</div>
      </div>
      <div class="mgk-secret-bar">
        <span class="mgk-secret-lbl">${T.secret}</span>
        <div class="mgk-secret-slots" data-el="secret"></div>
      </div>
      <div class="mgk-rows" data-el="rows"></div>
      <div class="mgk-legend">
        <span><i class="mgk-peg is-exact"></i> ${T.exact}</span>
        <span><i class="mgk-peg is-partial"></i> ${T.partial}</span>
      </div>
      <div class="mgk-dock">
        <div class="mgk-palette" data-el="palette"></div>
        <div class="mgk-actions">
          <button type="button" class="mgk-btn" data-act="undo">${T.undo}</button>
          <button type="button" class="mgk-btn mgk-btn-submit" data-act="submit" disabled>${T.submit}</button>
        </div>
        <div class="mgk-status" data-el="status">${T.prompt}</div>
      </div>
    `;
    container.appendChild(wrap);

    // Narrow portrait and the content is taller than the sheet: slide the sheet so the game's own header sits at the top.
    const slideIn = () => {
      if (typeof window.matchMedia !== 'function' || !window.matchMedia('(max-width: 700px)').matches) return;
      const sc = wrap.closest('.sheet');
      if (!sc || sc.scrollHeight <= sc.clientHeight + 2) return;
      sc.scrollTop += wrap.getBoundingClientRect().top - sc.getBoundingClientRect().top - (parseFloat(getComputedStyle(sc).paddingTop) || 0);
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(slideIn));
    window.addEventListener('paperring:device', slideIn);

    const tryEl = wrap.querySelector('[data-el="try"]');
    const secretEl = wrap.querySelector('[data-el="secret"]');
    const rowsEl = wrap.querySelector('[data-el="rows"]');
    const paletteEl = wrap.querySelector('[data-el="palette"]');
    const undoBtn = wrap.querySelector('[data-act="undo"]');
    const submitBtn = wrap.querySelector('[data-act="submit"]');
    const statusEl = wrap.querySelector('[data-el="status"]');

    // Keep focus off the buttons so a physical Enter/Space cannot re-press them.
    wrap.addEventListener('mousedown', (e) => {
      if (e.target && e.target.closest && e.target.closest('button')) e.preventDefault();
    });

    // Palette buttons
    for (const r of RUNES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mgk-rune-btn';
      btn.style.background = r.bg;
      btn.style.borderColor = r.edge;
      btn.innerHTML = `<span class="mgk-rune-sym">${r.sym}</span><span class="mgk-rune-lbl">${r.name[lang]}</span>`;
      btn.addEventListener('click', () => pickRune(r.id));
      paletteEl.appendChild(btn);
    }

    function styleSlot(el, runeId) {
      if (runeId === null || runeId === undefined) {
        el.classList.remove('is-filled');
        el.style.background = '';
        el.style.borderColor = '';
        el.textContent = '';
      } else {
        const r = RUNES[runeId];
        el.classList.add('is-filled');
        el.style.background = r.bg;
        el.style.borderColor = r.edge;
        el.textContent = r.sym;
      }
    }

    function render() {
      // Secret bar
      secretEl.innerHTML = '';
      for (let i = 0; i < CODE_LEN; i++) {
        const s = document.createElement('div');
        s.className = 'mgk-slot';
        s.style.width = '30px';
        s.style.height = '30px';
        s.style.fontSize = '0.9rem';
        if (finished) {
          styleSlot(s, secret[i]);
        } else {
          s.textContent = '?';
          s.style.color = '#8a6940';
        }
        secretEl.appendChild(s);
      }

      // Rows
      rowsEl.innerHTML = '';
      const activeIdx = finished ? -1 : history.length;
      for (let r = 0; r < MAX_TRIES; r++) {
        const row = document.createElement('div');
        row.className = 'mgk-row' + (r === activeIdx ? ' is-active' : '');

        const num = document.createElement('div');
        num.className = 'mgk-row-num';
        num.textContent = String(r + 1);
        row.appendChild(num);

        const slots = document.createElement('div');
        slots.className = 'mgk-slots';
        const data = r < history.length ? history[r].guess : r === activeIdx ? current : [null, null, null, null];

        for (let c = 0; c < CODE_LEN; c++) {
          const slot = document.createElement('button');
          slot.type = 'button';
          slot.className = 'mgk-slot';
          styleSlot(slot, data[c]);
          if (r === activeIdx && data[c] !== null) {
            slot.classList.add('is-editable');
            slot.addEventListener('click', () => {
              if (finished || disposed) return;
              current[c] = null;
              render();
            });
          } else {
            slot.disabled = true;
          }
          slots.appendChild(slot);
        }
        row.appendChild(slots);

        const pegs = document.createElement('div');
        pegs.className = 'mgk-pegs';
        const fb = r < history.length ? history[r] : { exact: 0, partial: 0 };
        for (let p = 0; p < CODE_LEN; p++) {
          const peg = document.createElement('div');
          peg.className = 'mgk-peg';
          if (p < fb.exact) peg.classList.add('is-exact');
          else if (p < fb.exact + fb.partial) peg.classList.add('is-partial');
          pegs.appendChild(peg);
        }
        row.appendChild(pegs);
        rowsEl.appendChild(row);
      }

      tryEl.textContent = String(Math.min(MAX_TRIES, history.length + 1));
      const full = current.every((v) => v !== null);
      submitBtn.disabled = finished || !full;
      undoBtn.disabled = finished || current.every((v) => v === null);
    }

    function pickRune(id) {
      if (finished || disposed) return;
      const idx = current.indexOf(null);
      if (idx === -1) return;
      current[idx] = id;
      opts.music?.dice?.();
      render();
    }

    function undoLast() {
      if (finished || disposed) return;
      for (let i = CODE_LEN - 1; i >= 0; i--) {
        if (current[i] !== null) {
          current[i] = null;
          render();
          return;
        }
      }
    }

    function finish(won) {
      if (finished || disposed) return;
      finished = true;
      render();
      const tries = history.length;
      let tier = 'miss';
      let score = 0;
      let summary = '';
      if (won) {
        const eff = tries + wasted;
        if (eff <= caps[0]) tier = 'krillion';
        else if (eff <= caps[1]) tier = 'deep';
        else if (eff <= caps[2]) tier = 'rare';
        else if (eff <= caps[3]) tier = 'schooler';
        else tier = 'miss';
        score = Math.max(120, 440 - (tries - 1) * 48);
        summary = T.win(tries);
        opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      } else {
        const bestExact = history.reduce((m, h) => Math.max(m, h.exact), 0);
        score = bestExact * 15;
        summary = T.loss;
        opts.music?.bad?.();
      }
      statusEl.textContent = summary;
      opts.done?.({ tier, score, summary });
    }

    function submitGuess() {
      if (finished || disposed || !current.every((v) => v !== null)) return;
      const guess = current.slice();
      const { exact, partial } = evaluateGuess(secret, guess);
      // A guess that could not be the code given earlier feedback counts as a wasted try.
      const consistent = history.every((h) => {
        const e = evaluateGuess(guess, h.guess);
        return e.exact === h.exact && e.partial === h.partial;
      });
      if (!consistent) wasted++;
      history.push({ guess, exact, partial });
      current = Array(CODE_LEN).fill(null);

      if (exact === CODE_LEN) {
        finish(true);
      } else if (history.length >= MAX_TRIES) {
        finish(false);
      } else {
        if (exact > 0) opts.music?.good?.(2);
        else opts.music?.dice?.();
        render();
      }
    }

    undoBtn.addEventListener('click', undoLast);
    submitBtn.addEventListener('click', submitGuess);

    function onKeyDown(e) {
      if (finished || disposed) return;
      if (wrap.isConnected === false) return;
      const tg = e.target;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || ''))) return;
      if (e.key >= '1' && e.key <= '6') {
        e.preventDefault();
        pickRune(Number(e.key) - 1);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        undoLast();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submitGuess();
      }
    }
    window.addEventListener('keydown', onKeyDown);

    render();

    // v12: what a watcher sees (spectate.js): the guesses with their pegs and the row being filled; never the secret
    opts.watch?.(() => {
      const RK = [6, 4, 3, 7, 5, 8];
      const gs = gridView(CODE_LEN, MAX_TRIES), pg = gridView(CODE_LEN, MAX_TRIES, 0);
      for (let r = 0; r < MAX_TRIES; r++) {
        const row = r < history.length ? history[r].guess : r === history.length && !finished ? current : null;
        for (let c = 0; c < CODE_LEN; c++) {
          const id = row ? row[c] : null, i = r * CODE_LEN + c;
          if (id !== null && id !== undefined) { gs.t[i] = RUNES[id].sym; gs.k[i] = RK[id % RK.length]; }
          if (r < history.length) {
            const fb = history[r];
            if (c < fb.exact) { pg.t[i] = '●'; pg.k[i] = 7; } else if (c < fb.exact + fb.partial) { pg.t[i] = '○'; pg.k[i] = 14; }
          }
        }
      }
      return { g: [gs, pg] };
    });

    return function cleanup() {
      disposed = true;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paperring:device', slideIn);
    };
  },
};
