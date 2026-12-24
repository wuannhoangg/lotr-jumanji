// Lật Thẻ Tìm Cặp / Memory Match
// 100% self-contained papercraft ES module.

import { gridView } from '../spectate.js';
import { fitPlay, buzz } from './keypad.js';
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

const STYLE_ID = 'mg-memory-paper-css';
const CSS = `
.mgmem-wrap {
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
.mgmem-hud {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 10px;
}
.mgmem-pill {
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
.mgmem-pill strong {
  color: #b4532f;
}
.mgmem-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  max-width: 332px;
  margin: 0 auto 9px;
  perspective: 800px;
}
.mgmem-card {
  position: relative;
  aspect-ratio: 1 / 1;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  min-width: 0;
  transform-style: preserve-3d;
  transition: transform 0.34s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.mgmem-card.is-flipped,
.mgmem-card.is-matched {
  transform: rotateY(180deg);
}
.mgmem-card.is-matched {
  cursor: default;
}
.mgmem-face {
  position: absolute;
  inset: 0;
  border-radius: 9px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.mgmem-back {
  background: #ead9bc;
  background-image: repeating-linear-gradient(
    45deg,
    rgba(180,83,47,0.06) 0,
    rgba(180,83,47,0.06) 4px,
    transparent 4px,
    transparent 10px
  );
  border: 2px solid #b68f5c;
  box-shadow: 0 3px 0 #c9a97a;
  color: #9e6d3d;
  font-size: 1.25rem;
}
.mgmem-back::after {
  content: '✦';
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1.5px dashed #b68f5c;
  border-radius: 50%;
  background: rgba(251, 246, 236, 0.55);
}
.mgmem-front {
  transform: rotateY(180deg);
  background: #fdf9f1;
  border: 2px solid #c9a97a;
  box-shadow: 0 3px 0 #d8be96;
  padding: 4px;
  gap: 2px;
}
.mgmem-card.is-matched .mgmem-front {
  background: #edf5ee;
  border-color: #3f6a4b;
  box-shadow: 0 3px 0 #2e5238;
}
.mgmem-svg {
  width: 36px;
  height: 36px;
  display: block;
}
.mgmem-lbl {
  font-size: 12px;
  font-weight: 700;
  color: #5b4430;
  line-height: 1.1;
  text-align: center;
  max-width: 100%;
  overflow: hidden;
}
.mgmem-status {
  text-align: center;
  font-size: 0.8rem;
  font-weight: 700;
  color: #5b4430;
  min-height: 1.25em;
}
.mgmem-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
.mgmem-card:focus-visible { outline: 3px solid #264c69; outline-offset: 2px; }
.mgmem-card.is-matched.is-new .mgmem-front .mgmem-svg { animation: mgmemPop 0.45s ease 0.2s; }
.mgmem-card.is-miss .mgmem-front { border-color: #a32e26; background: #f8e6e4; animation: mgmemShake 0.3s ease 0.3s; }
.mgmem-front { transition: background 0.15s ease; }
@keyframes mgmemPop { 50% { transform: scale(1.3); } }
@keyframes mgmemShake { 25% { transform: rotateY(180deg) translateX(-4px); } 75% { transform: rotateY(180deg) translateX(4px); } }
/* phone / short window: see fitPlay; 4x4 cards as large as the free box */
html .mgmem-wrap.mg-fit .mgmem-hud { margin: 0; gap: 4px; }
html .mgmem-wrap.mg-fit .mgmem-pill { padding: 4px; min-width: 0; font-size: 13px; }
html .mgmem-wrap.mg-fit .mgmem-grid { width: min(100cqw, 100cqh - 4px, 480px); max-width: none; margin: 0; gap: 6px; }
html .mgmem-wrap.mg-fit .mgmem-card { min-width: 0; min-height: 0; }
html .mgmem-wrap.mg-fit .mgmem-face { container-type: size; }
html .mgmem-wrap.mg-fit .mgmem-svg { width: 48cqmin; height: 48cqmin; }
html .mgmem-wrap.mg-fit .mgmem-lbl { white-space: normal; line-height: 1.05; }
html .mgmem-wrap.mg-fit .mgmem-back::after { width: 40cqmin; height: 40cqmin; }
html .mgmem-wrap.mg-fit .mgmem-front { padding: 2px; gap: 1px; }
html .mgmem-wrap.mg-fit .mgmem-status { font-size: 13px; }
`;

// 8 warm papercraft icons with crisp inline SVGs (labels in vi/en)
const SYMBOLS = [
  {
    key: 'lotus',
    vi: 'Hoa sen',
    en: 'Lotus',
    svg: `<svg class="mgmem-svg" viewBox="0 0 40 40" fill="none">
      <path d="M20 7 C24 14 25 22 20 28 C15 22 16 14 20 7Z" fill="#d97a7a" stroke="#7d2f2f" stroke-width="1.5"/>
      <path d="M20 28 C12 25 9 18 11 12 C16 14 19 20 20 28Z" fill="#ebb0a8" stroke="#7d2f2f" stroke-width="1.4"/>
      <path d="M20 28 C28 25 31 18 29 12 C24 14 21 20 20 28Z" fill="#ebb0a8" stroke="#7d2f2f" stroke-width="1.4"/>
      <path d="M8 29 Q20 35 32 29" stroke="#3f6a4b" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    key: 'lantern',
    vi: 'Lồng đèn',
    en: 'Lantern',
    svg: `<svg class="mgmem-svg" viewBox="0 0 40 40" fill="none">
      <line x1="20" y1="4" x2="20" y2="9" stroke="#5b4430" stroke-width="2"/>
      <rect x="15" y="8" width="10" height="3" rx="1" fill="#5b4430"/>
      <ellipse cx="20" cy="20" rx="10" ry="9" fill="#d65d3b" stroke="#7d2d17" stroke-width="1.5"/>
      <ellipse cx="20" cy="20" rx="4.5" ry="9" fill="#e99a4c" stroke="#7d2d17" stroke-width="1.2"/>
      <rect x="16" y="29" width="8" height="3" rx="1" fill="#5b4430"/>
      <line x1="20" y1="32" x2="20" y2="37" stroke="#c4922c" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    key: 'moon',
    vi: 'Trăng rằm',
    en: 'Full Moon',
    svg: `<svg class="mgmem-svg" viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="12" fill="#f0c85a" stroke="#9e741c" stroke-width="1.6"/>
      <circle cx="15" cy="16" r="2.2" fill="#dfa938"/>
      <circle cx="24" cy="23" r="3" fill="#dfa938"/>
      <circle cx="23" cy="14" r="1.4" fill="#dfa938"/>
    </svg>`,
  },
  {
    key: 'fan',
    vi: 'Quạt giấy',
    en: 'Paper Fan',
    svg: `<svg class="mgmem-svg" viewBox="0 0 40 40" fill="none">
      <path d="M20 31 L6 16 A19 19 0 0 1 34 16 Z" fill="#e6b87d" stroke="#7d5224" stroke-width="1.5"/>
      <line x1="20" y1="31" x2="12" y2="12" stroke="#9e6d3d" stroke-width="1.2"/>
      <line x1="20" y1="31" x2="20" y2="10" stroke="#9e6d3d" stroke-width="1.2"/>
      <line x1="20" y1="31" x2="28" y2="12" stroke="#9e6d3d" stroke-width="1.2"/>
      <circle cx="20" cy="31" r="2.3" fill="#b4532f"/>
    </svg>`,
  },
  {
    key: 'chime',
    vi: 'Chuông gió',
    en: 'Wind Chime',
    svg: `<svg class="mgmem-svg" viewBox="0 0 40 40" fill="none">
      <line x1="20" y1="4" x2="20" y2="9" stroke="#5b4430" stroke-width="1.8"/>
      <path d="M12 19 C12 12 28 12 28 19 L29 23 L11 23 Z" fill="#7aa6a1" stroke="#2d5450" stroke-width="1.5"/>
      <line x1="20" y1="23" x2="20" y2="28" stroke="#5b4430" stroke-width="1.5"/>
      <rect x="16" y="28" width="8" height="8" rx="1.5" fill="#e9cf9f" stroke="#9e6d3d" stroke-width="1.3"/>
    </svg>`,
  },
  {
    key: 'leaf',
    vi: 'Lá phong',
    en: 'Maple Leaf',
    svg: `<svg class="mgmem-svg" viewBox="0 0 40 40" fill="none">
      <path d="M20 6 L23 14 L31 12 L26 20 L33 24 L24 26 L25 30 L20 27 L15 30 L16 26 L7 24 L14 20 L9 12 L17 14 Z" fill="#c95b35" stroke="#752b13" stroke-width="1.4" stroke-linejoin="round"/>
      <line x1="20" y1="27" x2="20" y2="35" stroke="#752b13" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    key: 'boat',
    vi: 'Thuyền giấy',
    en: 'Paper Boat',
    svg: `<svg class="mgmem-svg" viewBox="0 0 40 40" fill="none">
      <polygon points="20,8 27,23 13,23" fill="#fdf9f1" stroke="#6b523b" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="6,23 34,23 28,31 12,31" fill="#d9be94" stroke="#6b523b" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M7 34 Q14 31 20 34 T33 34" stroke="#4a7d96" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  {
    key: 'kite',
    vi: 'Diều giấy',
    en: 'Paper Kite',
    svg: `<svg class="mgmem-svg" viewBox="0 0 40 40" fill="none">
      <polygon points="20,6 31,17 20,28 9,17" fill="#5e8c6a" stroke="#2a4a33" stroke-width="1.5" stroke-linejoin="round"/>
      <line x1="20" y1="6" x2="20" y2="28" stroke="#f6efe2" stroke-width="1.3"/>
      <line x1="9" y1="17" x2="31" y2="17" stroke="#f6efe2" stroke-width="1.3"/>
      <path d="M20 28 Q24 32 18 36" stroke="#b4532f" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
];

const DURATION_MS = 50000;

const TEXT = {
  vi: {
    pairs: 'Cặp',
    moves: 'Lượt',
    time: 'Giờ',
    hint: 'Càng ít lượt, hạng càng cao',
    hintTouch: 'Ít lượt hơn thì hạng cao hơn',
    win: (m, t) => `Đủ 8 cặp, ${m} lượt, còn ${t} giây`,
    timeout: (p, m) => `Hết giờ: ${p}/8 cặp, ${m} lượt`,
    spectator: 'Đang xem Lật Thẻ Tìm Cặp',
  },
  en: {
    pairs: 'Pairs',
    moves: 'Moves',
    time: 'Time',
    hint: 'Fewer moves, higher rank',
    hintTouch: 'Fewer moves, higher rank',
    win: (m, t) => `All 8 pairs, ${m} moves, ${t} s left`,
    timeout: (p, m) => `Time's up: ${p}/8 pairs, ${m} moves`,
    spectator: 'Watching Memory Match',
  },
};

export default {
  id: 'memory',
  category: 'puzzle',
  roles: ['boon', 'trial', 'trap'],
  title: {
    vi: 'Lật Thẻ Tìm Cặp',
    en: 'Memory Match',
  },
  subtitle: {
    vi: 'Tìm đủ 8 cặp trong 50 giây',
    en: 'Find all 8 pairs in 50 s',
  },
  controls: {
    vi: 'Bấm thẻ để lật',
    en: 'Click or tap a card to flip',
  },
  credit: 'Classic Concentration Memory — Papercraft original implementation',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgmem-wrap';
      wrap.innerHTML = `
        <div class="mgmem-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">🏮</div>
          <div>${T.spectator}</div>
        </div>
      `;
      container.appendChild(wrap);
      return () => {};
    }

    const dq = opts.difficulty;
    const DIFF_LOOSE = dq === 'easy' || Number(dq) === 1 ? 1.25 : dq === 'hard' || Number(dq) >= 3 ? 0.8 : 1;
    const coarse =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    const rand = mulberry32((opts.seed ?? 5050) ^ 0x4d454d4f);
    const deck = [];
    for (const sym of SYMBOLS) {
      deck.push({ sym, flipped: false, matched: false });
      deck.push({ sym, flipped: false, matched: false });
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    let firstIdx = -1;
    let locked = false;
    let moves = 0;
    let matchedPairs = 0;
    let finished = false;
    let disposed = false;
    let timerId = null;
    let flipBackId = null;
    const startTs = Date.now();

    const wrap = document.createElement('div');
    wrap.className = 'mgmem-wrap';
    wrap.innerHTML = `
      <div class="mg-top">
      <div class="mgmem-hud">
        <div class="mgmem-pill">${T.pairs}: <strong data-el="pairs">0/8</strong></div>
        <div class="mgmem-pill">${T.moves}: <strong data-el="moves">0</strong></div>
        <div class="mgmem-pill">${T.time}: <strong data-el="time">50 s</strong></div>
      </div>
      </div>
      <div class="mg-box"><div class="mgmem-grid" data-el="grid"></div></div>
      <div class="mg-bottom"><div class="mgmem-status" data-el="status" role="status">${coarse ? T.hintTouch : T.hint}</div></div>
    `;
    container.appendChild(wrap);

    const pairsEl = wrap.querySelector('[data-el="pairs"]');
    const movesEl = wrap.querySelector('[data-el="moves"]');
    const timeEl = wrap.querySelector('[data-el="time"]');
    const gridEl = wrap.querySelector('[data-el="grid"]');
    const statusEl = wrap.querySelector('[data-el="status"]');

    const cardEls = deck.map((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mgmem-card';
      btn.innerHTML = `
        <div class="mgmem-face mgmem-back"></div>
        <div class="mgmem-face mgmem-front">
          ${item.sym.svg}
          <span class="mgmem-lbl">${item.sym[lang]}</span>
        </div>
      `;
      btn.dataset.cell = String(idx);
      btn.setAttribute('aria-label', `${lang === 'en' ? 'Card' : 'Thẻ'} ${idx + 1}`);
      btn.addEventListener('click', () => onFlip(idx));
      gridEl.appendChild(btn);
      return btn;
    });
    const disposeFit = fitPlay(wrap);

    function render() {
      for (let i = 0; i < deck.length; i++) {
        cardEls[i].classList.toggle('is-flipped', deck[i].flipped);
        cardEls[i].classList.toggle('is-matched', deck[i].matched);
        if (!deck[i].flipped) cardEls[i].classList.remove('is-miss');
        if (deck[i].flipped || deck[i].matched) cardEls[i].setAttribute('aria-label', deck[i].sym[lang]);
        else cardEls[i].setAttribute('aria-label', `${lang === 'en' ? 'Card' : 'Thẻ'} ${i + 1}`);
      }
      pairsEl.textContent = `${matchedPairs}/8`;
      movesEl.textContent = String(moves);
    }

    function finish(won) {
      if (finished || disposed) return;
      finished = true;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (flipBackId) {
        clearTimeout(flipBackId);
        flipBackId = null;
      }
      const timeLeft = Math.max(0, Math.ceil((DURATION_MS - (Date.now() - startTs)) / 1000));
      let tier = 'miss';
      let score = matchedPairs * 40;
      let summary = '';

      if (won) {
        // 8 pairs: absolute minimum is 8 moves; a player with PERFECT memory
        // still needs 11-13 (the pair positions are random), so <=12 is
        // near-optimal play. Excess over 8 is scaled by difficulty.
        const lim = (base) => 8 + Math.round((base - 8) * DIFF_LOOSE);
        if (moves <= lim(12)) tier = 'krillion';
        else if (moves <= lim(13)) tier = 'deep';
        else if (moves <= lim(14)) tier = 'rare';
        else if (moves <= lim(16)) tier = 'schooler';
        score = 320 + Math.max(0, 260 - moves * 10) + timeLeft * 3;
        summary = T.win(moves, timeLeft);
        opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      } else {
        tier = matchedPairs >= 7 ? 'schooler' : 'miss';
        summary = T.timeout(matchedPairs, moves);
        if (tier === 'miss') opts.music?.bad?.();
        else opts.music?.good?.(1);
      }

      statusEl.textContent = summary;
      opts.done?.({ tier, score, summary });
    }

    function onFlip(idx) {
      if (finished || disposed || locked) return;
      const card = deck[idx];
      if (card.flipped || card.matched) return;

      card.flipped = true;
      opts.music?.dice?.();
      render();

      if (firstIdx === -1) {
        firstIdx = idx;
        return;
      }

      moves++;
      const a = deck[firstIdx];
      const b = card;
      if (a.sym.key === b.sym.key) {
        a.matched = true;
        b.matched = true;
        matchedPairs++;
        firstIdx = -1;
        opts.music?.good?.(2);
        buzz(15);
        cardEls[deck.indexOf(a)].classList.add('is-new');
        cardEls[idx].classList.add('is-new');
        render();
        if (matchedPairs >= SYMBOLS.length) {
          finish(true);
        }
      } else {
        locked = true;
        const prevIdx = firstIdx;
        firstIdx = -1;
        render();
        cardEls[prevIdx].classList.add('is-miss');
        cardEls[idx].classList.add('is-miss');
        flipBackId = setTimeout(() => {
          if (disposed || finished) return;
          deck[prevIdx].flipped = false;
          deck[idx].flipped = false;
          locked = false;
          render();
        }, 620);
      }
    }

    timerId = setInterval(() => {
      if (finished || disposed) return;
      const left = Math.max(0, DURATION_MS - (Date.now() - startTs));
      timeEl.textContent = `${Math.ceil(left / 1000)} s`;
      if (left <= 0) finish(false);
    }, 150);

    render();

    // v12: what a watcher sees (spectate.js): the cards that are face up and the pairs found; the others stay backs
    opts.watch?.(() => {
      const g = gridView(4, 4, 8);
      deck.forEach((d, i) => {
        if (d.matched || d.flipped) { g.t[i] = String(d.sym[lang] || d.sym.key).slice(0, 5); g.k[i] = d.matched ? 9 : 6; } else g.t[i] = '?';
      });
      return { g: [g] };
    });

    return function cleanup() {
      disposed = true;
      if (timerId) clearInterval(timerId);
      if (flipBackId) clearTimeout(flipBackId);
      disposeFit();
    };
  },
};
