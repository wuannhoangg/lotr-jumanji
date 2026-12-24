// Ván Cược Gánh Hàng Bà Sáu (Kéo-Búa-Bao Chiến Thuật) / Auntie Sáu's Wager
// Original paper-world tactical duel — 100% self-contained papercraft ES module.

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

const STYLE_ID = 'mg-wager-paper-css';
const CSS = `
.mgv-wrap {
  font-family: 'Noto Serif Paper', 'Noto Serif', Georgia, serif;
  color: #3a291c;
  background: #f6efe2;
  background-image: radial-gradient(rgba(180,83,47,0.05) 1px, transparent 0);
  background-size: 16px 16px;
  border: 2px solid #c9a97a;
  border-radius: 12px;
  padding: 14px;
  max-width: 460px;
  margin: 0 auto;
  box-shadow: 0 4px 0 #c9a97a, 0 10px 24px rgba(58,41,28,0.16);
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  box-sizing: border-box;
}
.mgv-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 8px;
  margin-bottom: 10px;
}
.mgv-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
}
.mgv-sub {
  font-size: 0.76rem;
  color: #6b523b;
  margin-top: 2px;
}
.mgv-scorebar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  background: #efe4cf;
  border: 1.5px solid #c9a97a;
  border-radius: 10px;
  padding: 8px 12px;
  margin-bottom: 10px;
}
.mgv-side-score {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.mgv-side-lbl {
  font-size: 13px;
  font-weight: 700;
  color: #6b523b;
}
.mgv-pips {
  display: flex;
  gap: 3px;
}
.mgv-pip {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1.5px solid #8a6940;
  background: #faf3e5;
}
.mgv-pip.is-you {
  background: #3f6a4b;
  border-color: #24422c;
}
.mgv-pip.is-rival {
  background: #a32e26;
  border-color: #6b1a14;
}
.mgv-round-badge {
  font-size: 0.78rem;
  font-weight: 700;
  color: #b4532f;
  background: #fbf6ec;
  border: 1px dashed #c9a97a;
  border-radius: 999px;
  padding: 3px 10px;
}
.mgv-tell {
  background: #fbf6ec;
  border: 1.5px solid #b68f5c;
  border-left: 5px solid #b4532f;
  border-radius: 9px;
  padding: 10px 12px;
  margin-bottom: 10px;
  box-shadow: 0 2px 0 #d8be96;
}
.mgv-tell-head {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #6b4f2d;
  font-weight: 700;
  margin-bottom: 4px;
}
.mgv-tell-body {
  font-size: 0.88rem;
  font-style: italic;
  color: #3a291c;
  line-height: 1.4;
}
.mgv-clash {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  min-height: 76px;
}
.mgv-card-show {
  background: #fdf9f1;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
  padding: 8px 6px;
  text-align: center;
  min-height: 68px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
}
.mgv-card-show.is-win {
  border-style: solid;
  border-color: #3f6a4b;
  background: #eaf2eb;
}
.mgv-card-show.is-lose {
  border-style: solid;
  border-color: #a32e26;
  background: #f8e6e4;
}
.mgv-card-show.is-tie {
  border-style: solid;
  border-color: #c4922c;
  background: #f9f0d8;
}
.mgv-vs {
  font-size: 0.8rem;
  font-weight: 700;
  color: #8a6940;
}
.mgv-choices {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 8px;
}
.mgv-choice {
  font-family: inherit;
  background: #fbf6ec;
  color: #3a291c;
  border: 2px solid #9c7a50;
  border-radius: 10px;
  padding: 10px 6px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  box-shadow: 0 3px 0 #b89463;
  transition: transform 0.07s ease, background 0.12s ease, border-color 0.12s ease;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  min-height: 64px;
  min-width: 48px;
  justify-content: center;
}
@media (hover: hover) {
  .mgv-choice:hover:not(:disabled) {
    background: #f1e3ca;
    border-color: #b4532f;
  }
}
.mgv-choice:active:not(:disabled) {
  transform: translateY(2px);
  box-shadow: 0 1px 0 #b89463;
}
.mgv-choice:disabled {
  opacity: 0.55;
  cursor: default;
}
.mgv-choice-icon {
  font-size: 1.45rem;
  line-height: 1;
}
.mgv-choice-name {
  font-size: 0.86rem;
  font-weight: 700;
}
.mgv-choice-rule {
  font-size: 12px;
  color: #664c33;
}
.mgv-status {
  text-align: center;
  font-size: 0.82rem;
  font-weight: 700;
  color: #5b4430;
  min-height: 1.3em;
}
.mgv-history { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; margin-bottom: 8px; min-height: 26px; font-size: 13px; }
.mgv-hist { padding: 2px 8px; border-radius: 999px; border: 1.5px solid #c4922c; background: #f9f0d8; white-space: nowrap; }
.mgv-hist.is-win { border-color: #3f6a4b; background: #eaf2eb; }
.mgv-hist.is-lose { border-color: #a32e26; background: #f8e6e4; }
.mgv-card-show.is-win, .mgv-card-show.is-lose, .mgv-card-show.is-tie { animation: mgvFlip 0.24s ease; }
.mgv-card-show.is-lose.is-you-card { animation: mgvShake 0.3s ease; }
@keyframes mgvFlip { from { transform: scaleX(0.2); } to { transform: scaleX(1); } }
@keyframes mgvShake { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
/* phone / short window: see fitPlay; tell on top, cards in the middle, big choices under the thumb */
html .mgv-wrap.mg-fit .mg-top { gap: 6px; }
html .mgv-wrap.mg-fit .mgv-scorebar { margin: 0; padding: 4px 8px; flex-wrap: nowrap; }
html .mgv-wrap.mg-fit .mgv-pip { width: 9px; height: 9px; }
html .mgv-wrap.mg-fit .mgv-tell { margin: 0; padding: 6px 10px; }
html .mgv-wrap.mg-fit .mgv-tell-body { font-size: 14px; line-height: 1.35; }
html .mgv-wrap.mg-fit .mg-box { gap: 6px; }
html .mgv-wrap.mg-fit .mgv-clash { width: 100%; margin: 0; min-height: 0; flex: 0 1 130px; grid-template-rows: minmax(0, 1fr); }
html .mgv-wrap.mg-fit .mgv-card-show { min-height: 0; height: 100%; box-sizing: border-box; padding: 2px; }
html .mgv-wrap.mg-fit .mgv-history { margin: 0; flex: none; max-height: 56px; overflow: hidden; }
html .mgv-wrap.mg-fit .mgv-choices { margin: 0; }
html .mgv-wrap.mg-fit .mgv-choice { min-height: 92px; padding: 6px 4px; }
html .mgv-wrap.mg-fit .mgv-choice-icon { font-size: 2rem; }
html .mgv-wrap.mg-fit .mgv-choice-name { font-size: 15px; }
html .mgv-wrap.mg-fit .mgv-status { font-size: 13px; line-height: 1.3; min-height: 2.6em; }
html .mgv-wrap.mg-fit.mg-side { grid-template-areas: "top bottom" "box bottom"; }
.mgv-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
`;

// Blade (0) beats Spell (2), Spell (2) beats Shield (1), Shield (1) beats Blade (0)
const STANCES = [
  {
    id: 0,
    key: 'blade',
    icon: '⚔️',
    name: { vi: 'Gươm', en: 'Blade' },
    beats: 2,
    rule: { vi: 'Thắng Phép', en: 'Beats Spell' },
    tells: {
      vi: [
        'Bà Sáu lần tay xuống con dao rọc giấy giắt bên gánh, mắt không rời khỏi bạn…',
        'Bà chép miệng: "Con dao này bén ngót, cắt cái gì cũng ngọt xớt hà…"',
        'Bà liếc xuống lưỡi dao nhỏ lẫn trong mớ giấy gói, rồi làm như không có gì.',
      ],
      en: [
        'Auntie Sáu’s hand slides toward the paper knife tucked beside her basket, eyes fixed on you…',
        'She clicks her tongue: "Sharp little thing, this. Cuts anything clean…"',
        'Her gaze drops to a small blade hiding among the wrapping paper.',
      ],
    },
  },
  {
    id: 1,
    key: 'shield',
    icon: '🛡️',
    name: { vi: 'Khiên', en: 'Shield' },
    beats: 0,
    rule: { vi: 'Thắng Gươm', en: 'Beats Blade' },
    tells: {
      vi: [
        'Bà Sáu kéo sụp vành nón lá giấy, ôm khư khư gánh hàng vào lòng…',
        'Bà lẩm bẩm: "Dao kéo gì cũng vô ích thôi cháu, bà che kín hết rồi…"',
        'Bà dựng cái mẹt tre chắn ngang trước mặt, coi bộ đề phòng dữ lắm.',
      ],
      en: [
        'Auntie Sáu tugs her paper hat low and hugs the basket to her chest…',
        'She mutters: "Knives won’t get through, dear. I’m all covered up…"',
        'She props a bamboo tray up in front of her, watching you over the rim.',
      ],
    },
  },
  {
    id: 2,
    key: 'spell',
    icon: '✦',
    name: { vi: 'Phép', en: 'Spell' },
    beats: 1,
    rule: { vi: 'Thắng Khiên', en: 'Beats Shield' },
    tells: {
      vi: [
        'Bà Sáu lầm rầm mấy câu nghe lạ tai, hơi nước chè bốc lên xoắn quanh hai bàn tay…',
        'Bà cười khùng khục: "Khiên dày cỡ nào cũng tiêu, khói mà bay vô mắt là hết thấy đường…"',
        'Vài đốm sáng le lói giữa hai bàn tay nhăn nheo của bà.',
      ],
      en: [
        'Auntie Sáu whispers something odd as steam from her teapot curls around her hands…',
        'She cackles: "Thick shield or thin, it melts once the smoke gets in your eyes…"',
        'Tiny sparks flicker between her wrinkled, cupped hands.',
      ],
    },
  },
];

const TEXT = {
  vi: {
    you: 'Bạn',
    rival: 'Bà Sáu',
    round: (n) => `Hiệp ${n}`,
    tellTitle: (p) => `Bà Sáu thì thầm (${p}% thật)`,
    waiting: 'Chọn một thẻ (phím 1–3)',
    waitingTouch: 'Chạm một thẻ',
    clashWin: (p, g, bluff) =>
      `Bạn thắng hiệp: ${p} thắng ${g}${bluff ? ' (bà nói bịp)' : ''}`,
    clashLose: (p, g, bluff) =>
      `Bà Sáu thắng hiệp: ${g} thắng ${p}${bluff ? ' (bà nói bịp)' : ''}`,
    clashTie: (p) => `Hòa (${p} gặp ${p}), đấu lại`,
    endWin: (y, g) => `Thắng Bà Sáu ${y}–${g}`,
    endNarrow: (y, g) => `Thua sát nút ${y}–${g}, nhưng vẫn thoát được`,
    endLose: (y, g) => `Bà Sáu thắng ${g}–${y}`,
    spectator: 'Đang xem Ván Cược Gánh Hàng Bà Sáu',
    histWin: 'thắng',
    histLose: 'thua',
    histTie: 'hòa',
    bluff: 'bịp',
  },
  en: {
    you: 'You',
    rival: 'Auntie Sáu',
    round: (n) => `Round ${n}`,
    tellTitle: (p) => `Auntie Sáu mutters (${p}% true)`,
    waiting: 'Pick a card (keys 1–3)',
    waitingTouch: 'Tap a card',
    clashWin: (p, g, bluff) =>
      `Round won: ${p} beats ${g}${bluff ? ' (she bluffed)' : ''}`,
    clashLose: (p, g, bluff) =>
      `Auntie Sáu wins: ${g} beats ${p}${bluff ? ' (she bluffed)' : ''}`,
    clashTie: (p) => `Tie (${p} vs ${p}), replay`,
    endWin: (y, g) => `You beat Auntie Sáu ${y}–${g}`,
    endNarrow: (y, g) => `Close loss ${y}–${g}, you got away`,
    endLose: (y, g) => `Auntie Sáu wins ${g}–${y}`,
    spectator: 'Watching Auntie Sáu’s Basket Wager',
    histWin: 'won',
    histLose: 'lost',
    histTie: 'tie',
    bluff: 'bluff',
  },
};

export default {
  id: 'wager',
  category: 'duel',
  roles: ['peril', 'trap', 'boon'],
  title: {
    vi: 'Ván Cược Gánh Hàng Bà Sáu',
    en: 'Auntie Sáu’s Basket Wager',
  },
  subtitle: {
    vi: 'Thắng đủ 7 hiệp trước bà. Đoán xem bà nói thật hay nói bịp',
    en: 'First to 7 rounds. Guess if she is bluffing',
  },
  controls: {
    vi: 'Chọn Gươm / Khiên / Phép (hoặc phím 1–3)',
    en: 'Pick Blade / Shield / Spell (or keys 1–3)',
  },
  controlsTouch: {
    vi: 'Chạm Gươm, Khiên hoặc Phép',
    en: 'Tap Blade, Shield or Spell',
  },
  credit: 'Original tactical duel for Paper Ring (MIT)',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];
    const diff = opts.difficulty || 'normal';
    // Her tell is honest this often. Following it blindly wins ~2h/(1+h) of the decisive rounds
    // (0.71 at 0.55), so a clean 7-0 needs the whole match, not one lucky streak.
    const honestRate = diff === 'easy' ? 0.64 : diff === 'hard' ? 0.47 : 0.55;
    const honestPct = Math.round(honestRate * 100);
    const TARGET = 7; // rounds to win

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgv-wrap';
      wrap.innerHTML = `
        <div class="mgv-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">🃏</div>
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
    const waitMsg = coarse ? T.waitingTouch : T.waiting;
    const rand = mulberry32((opts.seed ?? 31415) ^ 0x474f4c4c);

    let youScore = 0;
    let rivalScore = 0;
    let roundNum = 1;
    let locked = false;
    let finished = false;
    let disposed = false;
    let nextTimer = 0;

    let rivalPlan = 0;
    let tellStance = 0;
    let isBluff = false;
    let tellLine = '';

    function prepareRound() {
      rivalPlan = Math.floor(rand() * 3);
      isBluff = rand() >= honestRate;
      if (isBluff) {
        const others = [0, 1, 2].filter((x) => x !== rivalPlan);
        tellStance = others[Math.floor(rand() * others.length)];
      } else {
        tellStance = rivalPlan;
      }
      const lines = STANCES[tellStance].tells[lang];
      tellLine = lines[Math.floor(rand() * lines.length)];
    }

    const wrap = document.createElement('div');
    wrap.className = 'mgv-wrap';
    wrap.innerHTML = `
      <div class="mg-top">
      <div class="mgv-scorebar">
        <div class="mgv-side-score">
          <div class="mgv-side-lbl">${T.you}</div>
          <div class="mgv-pips" data-el="youPips"></div>
        </div>
        <div class="mgv-round-badge" data-el="round">${T.round(1)}</div>
        <div class="mgv-side-score">
          <div class="mgv-side-lbl">${T.rival}</div>
          <div class="mgv-pips" data-el="golPips"></div>
        </div>
      </div>
      <div class="mgv-tell">
        <div class="mgv-tell-head">${T.tellTitle(honestPct)}</div>
        <div class="mgv-tell-body" data-el="tell"></div>
      </div>
      </div>
      <div class="mg-box">
      <div class="mgv-clash">
        <div class="mgv-card-show" data-el="youCard"><span style="color:#8a6940;font-size:0.8rem;">${T.you}</span></div>
        <div class="mgv-vs">VS</div>
        <div class="mgv-card-show" data-el="golCard"><span style="color:#8a6940;font-size:0.8rem;">${T.rival}</span></div>
      </div>
      <div class="mgv-history" data-el="history"></div>
      </div>
      <div class="mg-bottom">
      <div class="mgv-choices" data-el="choices"></div>
      <div class="mgv-status" data-el="status" role="status">${waitMsg}</div>
      </div>
    `;
    container.appendChild(wrap);

    const youPipsEl = wrap.querySelector('[data-el="youPips"]');
    const golPipsEl = wrap.querySelector('[data-el="golPips"]');
    const roundEl = wrap.querySelector('[data-el="round"]');
    const tellEl = wrap.querySelector('[data-el="tell"]');
    const youCardEl = wrap.querySelector('[data-el="youCard"]');
    const golCardEl = wrap.querySelector('[data-el="golCard"]');
    const choicesEl = wrap.querySelector('[data-el="choices"]');
    const statusEl = wrap.querySelector('[data-el="status"]');
    const historyEl = wrap.querySelector('[data-el="history"]');
    const disposeFit = fitPlay(wrap);

    // Newest first: your card › hers, how it went, and whether her words were a bluff.
    function addHistory(pSt, gSt, outcome, bluff) {
      const chip = document.createElement('span');
      chip.className = 'mgv-hist is-' + outcome;
      const word = outcome === 'win' ? T.histWin : outcome === 'lose' ? T.histLose : T.histTie;
      chip.textContent = `${pSt.icon} › ${gSt.icon} ${word}${bluff ? `, ${T.bluff}` : ''}`;
      chip.setAttribute('aria-label', `${pSt.name[lang]} / ${gSt.name[lang]}: ${word}${bluff ? `, ${T.bluff}` : ''}`);
      historyEl.prepend(chip);
      while (historyEl.children.length > 6) historyEl.lastChild.remove();
    }

    const choiceBtns = [];
    const choiceListeners = [];
    for (const st of STANCES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mgv-choice';
      btn.innerHTML = `
        <span class="mgv-choice-icon">${st.icon}</span>
        <span class="mgv-choice-name">${st.name[lang]}</span>
        <span class="mgv-choice-rule">${st.rule[lang]}</span>
      `;
      const onChoice = () => playChoice(st.id);
      btn.addEventListener('click', onChoice);
      choiceListeners.push([btn, onChoice]);
      choicesEl.appendChild(btn);
      choiceBtns.push(btn);
    }

    function renderPips() {
      youPipsEl.innerHTML = '';
      golPipsEl.innerHTML = '';
      for (let i = 0; i < TARGET; i++) {
        const yp = document.createElement('div');
        yp.className = 'mgv-pip' + (i < youScore ? ' is-you' : '');
        youPipsEl.appendChild(yp);

        const gp = document.createElement('div');
        gp.className = 'mgv-pip' + (i < rivalScore ? ' is-rival' : '');
        golPipsEl.appendChild(gp);
      }
      roundEl.textContent = T.round(roundNum);
    }

    function renderRoundStart() {
      renderPips();
      tellEl.textContent = `“${tellLine}”`;
      youCardEl.className = 'mgv-card-show';
      youCardEl.innerHTML = `<span style="color:#8a6940;font-size:0.8rem;">${T.you}</span>`;
      golCardEl.className = 'mgv-card-show';
      golCardEl.innerHTML = `<span style="color:#8a6940;font-size:0.8rem;">?</span>`;
      choiceBtns.forEach((b) => (b.disabled = false));
      statusEl.textContent = waitMsg;
    }

    function finishMatch() {
      if (finished || disposed) return;
      finished = true;
      locked = true;
      choiceBtns.forEach((b) => (b.disabled = true));
      renderPips();

      let tier = 'miss';
      let score = 0;
      let summary = '';

      // Tier by rounds lost on the way to 7 wins: 7-0 krillion, 7-1 deep, 7-2 rare, later wins schooler.
      if (youScore >= TARGET) {
        const lost = rivalScore;
        tier = lost === 0 ? 'krillion' : lost === 1 ? 'deep' : lost === 2 ? 'rare' : 'schooler';
        score = lost === 0 ? 420 : lost === 1 ? 320 : lost === 2 ? 230 : 140;
        summary = T.endWin(youScore, rivalScore);
      } else if (youScore === TARGET - 1) {
        tier = 'schooler';
        score = 120;
        summary = T.endNarrow(youScore, rivalScore);
      } else {
        tier = 'miss';
        score = youScore * 45;
        summary = T.endLose(youScore, rivalScore);
      }

      if (tier === 'miss') opts.music?.bad?.();
      else opts.music?.good?.(tier === 'krillion' ? 5 : 3);

      statusEl.textContent = summary;
      opts.done?.({ tier, score, summary });
    }

    function playChoice(playerId) {
      if (finished || disposed || locked) return;
      locked = true;
      choiceBtns.forEach((b) => (b.disabled = true));

      const pSt = STANCES[playerId];
      const gSt = STANCES[rivalPlan];

      youCardEl.innerHTML = `<div style="font-size:1.5rem;">${pSt.icon}</div><div style="font-size:0.82rem;font-weight:700;">${pSt.name[lang]}</div>`;
      golCardEl.innerHTML = `<div style="font-size:1.5rem;">${gSt.icon}</div><div style="font-size:0.82rem;font-weight:700;">${gSt.name[lang]}</div>`;

      if (playerId === rivalPlan) {
        youCardEl.className = 'mgv-card-show is-tie';
        golCardEl.className = 'mgv-card-show is-tie';
        statusEl.textContent = T.clashTie(pSt.name[lang]);
        addHistory(pSt, gSt, 'tie', isBluff);
        opts.music?.dice?.();
      } else if (pSt.beats === rivalPlan) {
        youScore++;
        roundNum++;
        youCardEl.className = 'mgv-card-show is-win';
        addHistory(pSt, gSt, 'win', isBluff);
        buzz(15);
        golCardEl.className = 'mgv-card-show is-lose';
        statusEl.textContent = T.clashWin(pSt.name[lang], gSt.name[lang], isBluff);
        opts.music?.good?.(2);
      } else {
        rivalScore++;
        roundNum++;
        youCardEl.className = 'mgv-card-show is-lose is-you-card';
        addHistory(pSt, gSt, 'lose', isBluff);
        buzz([30, 30, 30]);
        golCardEl.className = 'mgv-card-show is-win';
        statusEl.textContent = T.clashLose(pSt.name[lang], gSt.name[lang], isBluff);
        opts.music?.bad?.();
      }
      renderPips();

      if (youScore >= TARGET || rivalScore >= TARGET) {
        nextTimer = setTimeout(() => finishMatch(), 750);
      } else {
        nextTimer = setTimeout(() => {
          if (finished || disposed) return;
          prepareRound();
          locked = false;
          renderRoundStart();
        }, 950);
      }
    }

    function onKeyDown(e) {
      if (finished || disposed || locked || typingInField(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '1' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        playChoice(0);
      } else if (e.key === '2' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        playChoice(1);
      } else if (e.key === '3' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        playChoice(2);
      }
    }
    window.addEventListener('keydown', onKeyDown);

    prepareRound();
    renderRoundStart();

    // v12: what a watcher sees (spectate.js): the round points, the tell the player reads and the two cards after a clash
    opts.watch?.(() => {
      const g = gridView(TARGET, 2, 0);
      for (let i = 0; i < TARGET; i++) { g.k[i] = i < youScore ? 3 : 1; g.k[TARGET + i] = i < rivalScore ? 2 : 1; }
      const n = locked && golCardEl.textContent.length > 1 ? `${youCardEl.textContent} VS ${golCardEl.textContent} · ${statusEl.textContent}` : tellEl.textContent;
      return { g: [g], n };
    });

    return function cleanup() {
      disposed = true;
      if (nextTimer) clearTimeout(nextTimer);
      window.removeEventListener('keydown', onKeyDown);
      disposeFit();
      for (const [btn, fn] of choiceListeners) btn.removeEventListener('click', fn);
    };
  },
};
