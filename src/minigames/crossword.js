// Ô Chữ Việt Nam / Mini Crossword
// 100% self-contained papercraft ES module — everyday Vietnamese & universal puzzles.

import { gridView } from '../spectate.js';
import { createKeypad, fitPlay, typingInField, buzz } from './keypad.js';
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

const STYLE_ID = 'mg-crossword-paper-css';
const CSS = `
.mgcw-wrap {
  font-family: 'Noto Serif Paper', 'Noto Serif', Georgia, serif;
  color: #3a291c;
  background: #f6efe2;
  background-image: radial-gradient(rgba(180,83,47,0.05) 1px, transparent 0);
  background-size: 16px 16px;
  border: 2px solid #c9a97a;
  border-radius: 12px;
  padding: 13px;
  max-width: 500px;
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
.mgcw-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 7px;
  margin-bottom: 8px;
}
.mgcw-title {
  margin: 0;
  font-size: 1.03rem;
  font-weight: 700;
}
.mgcw-sub {
  font-size: 0.74rem;
  color: #6b523b;
  margin-top: 2px;
}
.mgcw-pill {
  background: #efe4cf;
  border: 1.5px solid #c9a97a;
  border-radius: 8px;
  padding: 4px 9px;
  font-size: 0.76rem;
  font-weight: 700;
  box-shadow: 0 2px 0 #d8be96;
  white-space: nowrap;
}
.mgcw-pill strong {
  color: #b4532f;
}
.mgcw-active-clue {
  background: #fbf6ec;
  border: 1.5px solid #b4532f;
  border-radius: 8px;
  padding: 6px 9px;
  margin-bottom: 9px;
  font-size: 0.8rem;
  line-height: 1.35;
  color: #3a291c;
}
.mgcw-active-clue b {
  color: #b4532f;
}
.mgcw-grid {
  display: grid;
  gap: 4px;
  background: #d7c09c;
  border: 2px solid #b68f5c;
  border-radius: 9px;
  padding: 6px;
  width: 100%;
  box-sizing: border-box;
}
.mgcw-cell {
  position: relative;
  width: auto;
  min-width: 0;
  height: auto;
  aspect-ratio: 1 / 1;
  min-height: 36px;
  border-radius: 6px;
  border: 1.5px solid #b68f5c;
  background: #fdf9f1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
  font-weight: 700;
  color: #3a291c;
  cursor: pointer;
  box-shadow: 0 2px 0 #dec8a4;
  box-sizing: border-box;
  touch-action: manipulation;
  transition: background 0.12s ease, border-color 0.12s ease;
}
.mgcw-cell.is-block {
  background: #5a4330;
  border-color: #3a291c;
  box-shadow: none;
  cursor: default;
}
.mgcw-cell.is-word {
  background: #f5e6c8;
  border-color: #c4922c;
}
.mgcw-cell.is-cursor {
  background: #f2cf94;
  border-color: #b4532f;
  box-shadow: 0 0 0 2px rgba(180,83,47,0.3);
}
.mgcw-cell.is-hinted {
  color: #3f6a4b;
}
.mgcw-cell.is-wrong {
  background: #f4d3c8;
  border-color: #b4532f;
}
.mgcw-cell.is-solved {
  background: #e3f0e5;
  border-color: #3f6a4b;
  color: #274730;
}
.mgcw-num {
  position: absolute;
  top: 2px;
  left: 3px;
  font-size: 0.58rem;
  font-weight: 700;
  color: #8a6940;
  line-height: 1;
}
.mgcw-actions {
  display: flex;
  gap: 8px;
  justify-content: center;
  flex-wrap: wrap;
}
.mgcw-btn {
  font-family: inherit;
  border-radius: 8px;
  border: 1.5px solid #a9875c;
  background: #fbf6ec;
  color: #3a291c;
  padding: 5px 12px;
  min-height: 44px;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 2px 0 #c9a97a;
  touch-action: manipulation;
}
.mgcw-btn:active {
  transform: translateY(1px);
}
.mgcw-btn.is-primary {
  background: #b4532f;
  border-color: #7d3217;
  color: #fffaf0;
  box-shadow: 0 2px 0 #7d3217;
}
.mgcw-bottom { display: flex; flex-direction: column; align-items: center; gap: 9px; width: 100%; }
.mgcw-clues {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  max-height: 168px;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-y;
}
.mgcw-clue-box {
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 8px;
  padding: 6px 8px;
}
.mgcw-clue-hdr {
  font-size: 0.74rem;
  font-weight: 700;
  color: #b4532f;
  margin-bottom: 4px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.mgcw-clue-item {
  font-size: 0.78rem;
  line-height: 1.32;
  padding: 7px 6px;
  min-height: 36px;
  box-sizing: border-box;
  border-radius: 5px;
  cursor: pointer;
  color: #4d3724;
}
@media (hover: hover) {
  .mgcw-clue-item:hover {
    background: #f2e6cf;
  }
}
.mgcw-clue-item.is-active {
  background: #f0d9ad;
  color: #3a291c;
  font-weight: 700;
}
.mgcw-status {
  margin-top: 7px;
  text-align: center;
  font-size: 0.8rem;
  font-weight: 700;
  color: #5b4430;
  min-height: 1.25em;
}
.mgcw-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
.mgcw-cluebar { display: flex; align-items: stretch; gap: 4px; margin-bottom: 9px; }
.mgcw-cluebar .mgcw-active-clue { flex: 1; min-width: 0; margin: 0; display: flex; align-items: center; }
.mgcw-nav { flex: 0 0 44px; min-width: 44px; min-height: 44px; font-size: 1.4rem; padding: 0; }
.mgcw-cell.is-pop { animation: mgcwPop 0.2s ease; }
@keyframes mgcwPop { 50% { transform: scale(1.12); } }
.mgcw-cell.is-wrong { animation: mgcwShake 0.3s ease; }
@keyframes mgcwShake { 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }
/* phone / short window: see fitPlay; the grid takes the space left by the clue bar and the keys */
html .mgcw-wrap.mg-fit .mgcw-top { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 3px 6px; }
html .mgcw-wrap.mg-fit .mgcw-cluebar { grid-column: 1 / -1; margin: 0; }
html .mgcw-wrap.mg-fit .mgcw-active-clue { padding: 4px 8px; font-size: 13px; line-height: 1.25; }
html .mgcw-wrap.mg-fit .mgcw-status { grid-column: 1; align-self: center; margin: 0; text-align: left; font-size: 12px; line-height: 1.2; }
html .mgcw-wrap.mg-fit .mgcw-head { display: flex; grid-column: 2; margin: 0; padding: 0; border: 0; }
html .mgcw-wrap.mg-fit .mgcw-head > div:first-child { display: none; }
html .mgcw-wrap.mg-fit .mgcw-grid { width: min(100cqw, calc(100cqh * var(--cols) / var(--rows)), calc(var(--cols) * 56px)); aspect-ratio: var(--cols) / var(--rows); gap: 3px; padding: 4px; max-width: none !important; }
html .mgcw-wrap.mg-fit .mgcw-cell { min-height: 0; aspect-ratio: auto; font-size: clamp(14px, calc(60cqh / var(--rows)), 24px); }
html .mgcw-wrap.mg-fit .mgcw-bottom { gap: 5px; }
html .mgcw-wrap.mg-fit .mgcw-actions { flex-wrap: nowrap; }
html .mgcw-wrap.mg-fit.mg-side { row-gap: 4px; }
html .mgcw-wrap.mg-fit.mg-side .mgcw-status { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
html .mgcw-wrap.mg-fit.mg-side .mgcw-nav { min-height: 44px; }
html .mgcw-wrap.mg-fit.mg-side .mgcw-bottom { gap: 4px; }
html .mgcw-wrap.mg-fit.mg-side .mgcw-top { gap: 2px 6px; }
html .mgcw-wrap.mg-fit .mgcw-num { font-size: 9px; top: 1px; left: 2px; }
html .mgcw-wrap.mg-fit .mgcw-btn { min-height: 44px; }
html[data-device="phone"] .mgcw-wrap.mg-fit .mgcw-clues { display: none; }
html .mgcw-wrap.mg-fit.mg-side { grid-template-areas: "box top" "box bottom"; }
html .mgcw-wrap.mg-fit.mg-side .mgcw-bottom { justify-content: flex-start; align-self: stretch; }
html .mgcw-wrap.mg-fit.mg-side .mgcw-clues { flex: 1 1 0; min-height: 0; max-height: none; }
@media (max-width: 700px) { .mgcw-clues { display: none; } }
@media (orientation: landscape) and (min-width: 701px) { .mgcw-wrap { max-width: 720px; } }
`;

// 4 verified Vietnamese mini-crosswords (100% everyday Vietnam culture, food, landmarks — ZERO LOTR)
const PUZZLES_VI = [
  {
    name: 'Quen thuộc',
    rows: 5,
    cols: 5,
    across: [
      { num: 1, r: 0, c: 0, ans: 'TRANG', disp: 'Trăng', clue: 'Tròn vành vạnh trên trời đêm Trung Thu (5)' },
      { num: 3, r: 2, c: 2, ans: 'PHO', disp: 'Phở', clue: 'Món nước nổi tiếng của Hà Nội, ăn sáng rất hợp (3)' },
      { num: 5, r: 4, c: 1, ans: 'TRA', disp: 'Trà', clue: 'Thức uống nóng, hay rót mời khách đến chơi nhà (3)' },
    ],
    down: [
      { num: 1, r: 0, c: 0, ans: 'TET', disp: 'Tết', clue: 'Dịp cả nhà sum họp nhất trong năm (3)' },
      { num: 2, r: 0, c: 4, ans: 'GAO', disp: 'Gạo', clue: 'Nấu lên thành cơm trắng mỗi ngày (3)' },
      { num: 4, r: 2, c: 3, ans: 'HOA', disp: 'Hoa', clue: 'Mai vàng, đào hồng nở rộ mỗi dịp xuân về (3)' },
    ],
  },
  {
    name: 'Sông núi, đất trời',
    rows: 6,
    cols: 6,
    across: [
      { num: 1, r: 0, c: 0, ans: 'SAIGON', disp: 'Sài Gòn', clue: 'Cái tên quen thuộc của TP. Hồ Chí Minh (6)' },
      { num: 3, r: 3, c: 0, ans: 'GIENG', disp: 'Giếng', clue: 'Hố đào sâu xuống đất để lấy nước, hay có ở góc sân quê (5)' },
      { num: 5, r: 5, c: 2, ans: 'BAO', disp: 'Bão', clue: 'Gió giật mạnh, mưa to từ biển vào, nhà nào cũng phải chằng mái (3)' },
    ],
    down: [
      { num: 1, r: 0, c: 0, ans: 'SONG', disp: 'Sông', clue: 'Dòng nước lớn, như … Hồng, … Cửu Long (4)' },
      { num: 2, r: 0, c: 5, ans: 'NUI', disp: 'Núi', clue: 'Fansipan là ngọn … cao nhất Việt Nam (3)' },
      { num: 4, r: 3, c: 4, ans: 'GIO', disp: 'Gió', clue: 'Thổi vi vu qua lũy tre, đưa cánh diều bay cao (3)' },
    ],
  },
  {
    name: 'Bữa cơm Việt',
    rows: 6,
    cols: 6,
    across: [
      { num: 1, r: 0, c: 0, ans: 'BANHMI', disp: 'Bánh mì', clue: 'Ổ giòn rụm kẹp pate, thịt và đồ chua, nổi tiếng khắp thế giới (6)' },
      { num: 3, r: 2, c: 2, ans: 'CAM', disp: 'Cam', clue: 'Quả tròn, vắt lấy nước uống để bổ sung vitamin C (3)' },
      { num: 5, r: 5, c: 2, ans: 'XOI', disp: 'Xôi', clue: 'Món ăn sáng dẻo thơm, đồ từ gạo nếp (3)' },
    ],
    down: [
      { num: 1, r: 0, c: 0, ans: 'BUN', disp: 'Bún', clue: 'Sợi trắng mềm, ăn với chả, riêu cua hay giò heo (3)' },
      { num: 2, r: 0, c: 3, ans: 'HOA', disp: 'Hoa', clue: 'Nhiều cánh, nhiều màu, thơm ngát trong vườn nhà (3)' },
      { num: 4, r: 2, c: 4, ans: 'MUOI', disp: 'Muối', clue: 'Gia vị mặn, làm từ nước biển phơi nắng (4)' },
    ],
  },
  {
    name: 'Đà Lạt và quê nhà',
    rows: 5,
    cols: 5,
    across: [
      { num: 1, r: 0, c: 0, ans: 'DALAT', disp: 'Đà Lạt', clue: 'Thành phố ngàn hoa trên cao nguyên Lâm Viên (5)' },
      { num: 4, r: 2, c: 0, ans: 'NHA', disp: 'Nhà', clue: 'Nơi cả gia đình sum họp mỗi tối (3)' },
      { num: 5, r: 4, c: 1, ans: 'SONG', disp: 'Sông', clue: 'Dòng nước êm đềm chảy qua xứ Huế, như … Hương (4)' },
    ],
    down: [
      { num: 1, r: 0, c: 0, ans: 'DEN', disp: 'Đèn', clue: '… lồng lung linh trong đêm rước Trung Thu (3)' },
      { num: 2, r: 0, c: 2, ans: 'LUA', disp: 'Lúa', clue: 'Cây trĩu bông vàng trên cánh đồng, cho ta hạt gạo (3)' },
      { num: 3, r: 0, c: 4, ans: 'TRONG', disp: 'Trống', clue: 'Đánh "tùng tùng" báo hiệu ngày khai trường (5)' },
    ],
  },
];

// 4 verified everyday English mini-crosswords
const PUZZLES_EN = [
  {
    name: 'Nature & Sky',
    rows: 5,
    cols: 5,
    across: [
      { num: 1, r: 0, c: 0, ans: 'CLOUD', disp: 'Cloud', clue: 'Fluffy white vapor drifting across the sky (5)' },
      { num: 4, r: 2, c: 0, ans: 'TOE', disp: 'Toe', clue: 'One of five digits on your foot (3)' },
      { num: 5, r: 4, c: 0, ans: 'SUN', disp: 'Sun', clue: 'Bright star that warms Earth every morning (3)' },
    ],
    down: [
      { num: 1, r: 0, c: 0, ans: 'CAT', disp: 'Cat', clue: 'Purring pet that loves sunny window naps (3)' },
      { num: 2, r: 0, c: 2, ans: 'OCEAN', disp: 'Ocean', clue: 'Vast salty sea covering most of the globe (5)' },
      { num: 3, r: 0, c: 4, ans: 'DAY', disp: 'Day', clue: 'Bright opposite of night (3)' },
    ],
  },
  {
    name: 'Kitchen & Cafe',
    rows: 5,
    cols: 5,
    across: [
      { num: 1, r: 0, c: 0, ans: 'BREAD', disp: 'Bread', clue: 'Warm bakery loaf sliced for sandwiches (5)' },
      { num: 3, r: 2, c: 2, ans: 'EAT', disp: 'Eat', clue: 'Enjoy a meal at the dinner table (3)' },
      { num: 5, r: 4, c: 0, ans: 'MUG', disp: 'Mug', clue: 'Sturdy ceramic cup for hot coffee or tea (3)' },
    ],
    down: [
      { num: 1, r: 0, c: 0, ans: 'BEE', disp: 'Bee', clue: 'Busy buzzing insect that makes honey (3)' },
      { num: 2, r: 0, c: 4, ans: 'DATE', disp: 'Date', clue: 'Sweet palm fruit, or a day on the calendar (4)' },
      { num: 4, r: 2, c: 2, ans: 'EGG', disp: 'Egg', clue: 'Breakfast staple boiled, fried, or scrambled (3)' },
    ],
  },
  {
    name: 'Music & Travel',
    rows: 5,
    cols: 5,
    across: [
      { num: 1, r: 0, c: 0, ans: 'PIANO', disp: 'Piano', clue: 'Instrument with black and white keys (5)' },
      { num: 4, r: 2, c: 0, ans: 'NET', disp: 'Net', clue: 'Woven mesh used in tennis or fishing (3)' },
      { num: 5, r: 4, c: 0, ans: 'TRAIN', disp: 'Train', clue: 'Line of rail cars gliding down steel tracks (5)' },
    ],
    down: [
      { num: 1, r: 0, c: 0, ans: 'PAN', disp: 'Pan', clue: 'Flat metal cookware with a long handle, found on every stove (3)' },
      { num: 2, r: 0, c: 2, ans: 'ART', disp: 'Art', clue: 'Painting, sculpture, and creative craft (3)' },
      { num: 3, r: 0, c: 4, ans: 'OCEAN', disp: 'Ocean', clue: 'Deep blue waters crossed by cargo ships (5)' },
    ],
  },
  {
    name: 'Everyday Things',
    rows: 5,
    cols: 5,
    across: [
      { num: 1, r: 0, c: 0, ans: 'MUSIC', disp: 'Music', clue: 'Melody and rhythm played or sung aloud (5)' },
      { num: 3, r: 2, c: 0, ans: 'PEA', disp: 'Pea', clue: 'Small round green vegetable in a pod (3)' },
      { num: 5, r: 4, c: 0, ans: 'HAT', disp: 'Hat', clue: 'Worn on your head for shade or warmth (3)' },
    ],
    down: [
      { num: 1, r: 0, c: 0, ans: 'MAP', disp: 'Map', clue: 'Folded paper guide showing roads and cities (3)' },
      { num: 2, r: 0, c: 4, ans: 'CAKE', disp: 'Cake', clue: 'Sweet frosted treat topped with birthday candles (4)' },
      { num: 4, r: 2, c: 2, ans: 'ANT', disp: 'Ant', clue: 'Tiny hardworking insect marching in a line (3)' },
    ],
  },
];

const DURATION_MS = 75000;

const TEXT = {
  vi: {
    time: 'Giờ',
    across: 'Hàng ngang',
    down: 'Hàng dọc',
    hintBtn: '💡 Gợi ý (-25đ)',
    submitBtn: '✓ Nộp bài',
    dirA: 'Ngang',
    dirD: 'Dọc',
    prompt: 'Bấm ô rồi gõ A–Z; bấm lại để đổi hướng',
    promptTouch: 'Chạm ô hai lần để đổi hướng',
    prevClue: 'Từ trước',
    nextClue: 'Từ sau',
    notDone: 'Còn ô trống hoặc sai (ô đỏ)',
    win: (t, h) => `Xong, còn ${t} giây${h ? `, ${h} gợi ý` : ', không gợi ý'}`,
    ended: (ok, tot, reason) =>
      `${reason === 'time' ? 'Hết giờ' : 'Đã nộp'}: đúng ${ok}/${tot} ô`,
    spectator: 'Đang xem Ô Chữ Việt Nam',
    kbDel: 'Xóa lùi',
    kbDir: 'Đổi hướng',
  },
  en: {
    time: 'Time',
    across: 'Across',
    down: 'Down',
    hintBtn: '💡 Hint (−25)',
    submitBtn: '✓ Submit',
    dirA: 'Across',
    dirD: 'Down',
    prompt: 'Click a square, type A–Z; click again to turn',
    promptTouch: 'Tap a square twice to turn',
    prevClue: 'Previous word',
    nextClue: 'Next word',
    notDone: 'Some squares are empty or wrong (red)',
    win: (t, h) => `Solved, ${t} s left${h ? `, ${h} hint${h > 1 ? 's' : ''}` : ', no hints'}`,
    ended: (ok, tot, reason) =>
      `${reason === 'time' ? 'Time\'s up' : 'Submitted'}: ${ok}/${tot} correct`,
    spectator: 'Watching Mini Crossword',
    kbDel: 'Backspace',
    kbDir: 'Switch direction',
  },
};

export default {
  id: 'crossword',
  category: 'word',
  roles: ['trial', 'boon', 'gate'],
  title: {
    vi: 'Ô Chữ Việt Nam',
    en: 'Mini Crossword',
  },
  subtitle: {
    vi: 'Giải ô chữ trong 75 giây',
    en: 'Solve the crossword in 75 s',
  },
  controls: {
    vi: 'Bấm ô rồi gõ A–Z không dấu',
    en: 'Click a square, then type A–Z',
  },
  controlsTouch: {
    vi: 'Chạm ô rồi chạm chữ trên bàn phím',
    en: 'Tap a square, then the letters',
  },
  credit: 'Papercraft Mini Crossword — original implementation',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgcw-wrap';
      wrap.innerHTML = `
        <div class="mgcw-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">✍️</div>
          <div>${T.spectator}</div>
        </div>
      `;
      container.appendChild(wrap);
      return () => {};
    }

    const rand = mulberry32((opts.seed ?? 4242) ^ 0x43524f53);
    const bank = lang === 'en' ? PUZZLES_EN : PUZZLES_VI;
    const puzzle = bank[Math.floor(rand() * bank.length)];

    // Build solution matrix & metadata
    const sol = Array.from({ length: puzzle.rows }, () => Array(puzzle.cols).fill(null));
    const nums = Array.from({ length: puzzle.rows }, () => Array(puzzle.cols).fill(0));
    const user = Array.from({ length: puzzle.rows }, () => Array(puzzle.cols).fill(''));
    const hinted = Array.from({ length: puzzle.rows }, () => Array(puzzle.cols).fill(false));
    const wrongMark = Array.from({ length: puzzle.rows }, () => Array(puzzle.cols).fill(false));

    const wordMap = { across: [], down: [] };
    for (const w of puzzle.across) {
      nums[w.r][w.c] = w.num;
      const coords = [];
      for (let i = 0; i < w.ans.length; i++) {
        sol[w.r][w.c + i] = w.ans[i];
        coords.push([w.r, w.c + i]);
      }
      wordMap.across.push({ ...w, dir: 'across', coords });
    }
    for (const w of puzzle.down) {
      if (!nums[w.r][w.c]) nums[w.r][w.c] = w.num;
      const coords = [];
      for (let i = 0; i < w.ans.length; i++) {
        sol[w.r + i][w.c] = w.ans[i];
        coords.push([w.r + i, w.c]);
      }
      wordMap.down.push({ ...w, dir: 'down', coords });
    }

    let totalLetters = 0;
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (sol[r][c]) totalLetters++;
      }
    }

    let activeWord = wordMap.across[0];
    let curR = activeWord.r;
    let curC = activeWord.c;
    let hintsUsed = 0;
    let badChecks = 0; // "Check" presses that exposed a wrong typed letter (counts like a hint for ranking)
    const dq = opts.difficulty;
    const DIFF_LOOSE = dq === 'easy' || Number(dq) === 1 ? 1.25 : dq === 'hard' || Number(dq) >= 3 ? 0.8 : 1;
    let finished = false;
    let lastTyped = '';
    let disposed = false;
    let timerId = null;
    const startTs = Date.now();

    function findWordAt(r, c, dir) {
      return wordMap[dir].find((w) => w.coords.some(([wr, wc]) => wr === r && wc === c)) || null;
    }

    const coarse = !!window.matchMedia?.('(pointer: coarse)').matches;
    const wrap = document.createElement('div');
    wrap.className = 'mgcw-wrap';
    wrap.innerHTML = `
      <div class="mg-top mgcw-top">
        <div class="mgcw-head">
          <div>
            <h3 class="mgcw-title">${puzzle.name}</h3>
          </div>
          <div class="mgcw-pill">${T.time}: <strong data-el="time">75 s</strong></div>
        </div>
        <div class="mgcw-cluebar">
          <button type="button" class="mgcw-btn mgcw-nav" data-el="prevClue" aria-label="${T.prevClue}">‹</button>
          <div class="mgcw-active-clue" data-el="activeClue"></div>
          <button type="button" class="mgcw-btn mgcw-nav" data-el="nextClue" aria-label="${T.nextClue}">›</button>
        </div>
        <div class="mgcw-status" data-el="status" role="status">${coarse ? T.promptTouch : T.prompt}</div>
      </div>
      <div class="mg-box"><div class="mgcw-grid" data-el="grid" style="grid-template-columns: repeat(${puzzle.cols}, minmax(0, 1fr)); margin: 0 auto 9px; --cols: ${puzzle.cols}; --rows: ${puzzle.rows}; max-width: ${puzzle.cols * 48 + 16}px;"></div></div>
      <div class="mg-bottom mgcw-bottom">
          <div class="mgcw-actions" data-el="actions">
            <button type="button" class="mgcw-btn" data-el="hint">${T.hintBtn}</button>
            <button type="button" class="mgcw-btn is-primary" data-el="submit">${T.submitBtn}</button>
          </div>
        <div class="mgcw-clues">
          <div class="mgcw-clue-box" data-el="acrossBox"><div class="mgcw-clue-hdr">${T.across}</div></div>
          <div class="mgcw-clue-box" data-el="downBox"><div class="mgcw-clue-hdr">${T.down}</div></div>
        </div>
      </div>
    `;
    container.appendChild(wrap);

    const timeEl = wrap.querySelector('[data-el="time"]');
    const activeClueEl = wrap.querySelector('[data-el="activeClue"]');
    const gridEl = wrap.querySelector('[data-el="grid"]');
    gridEl.style.setProperty('--mgcw-cols', String(puzzle.cols));
    const hintBtn = wrap.querySelector('[data-el="hint"]');
    const submitBtn = wrap.querySelector('[data-el="submit"]');
    const acrossBox = wrap.querySelector('[data-el="acrossBox"]');
    const downBox = wrap.querySelector('[data-el="downBox"]');
    const statusEl = wrap.querySelector('[data-el="status"]');
    const actionsEl = wrap.querySelector('[data-el="actions"]');

    // Keep focus off the buttons so a later physical Enter/Space cannot re-press them.
    const keepFocus = (e) => e.preventDefault();
    actionsEl.addEventListener('mousedown', keepFocus);
    wrap.querySelector('.mgcw-cluebar').addEventListener('mousedown', keepFocus);

    // On-screen keyboard: A-Z (the answers are unaccented), direction switch, backspace.
    const pad = createKeypad({
      lang,
      onKey: (k) => (k === 'DIR' ? toggleDir() : k === 'BACKSPACE' ? backspace() : typeLetter(k)),
      left: { key: 'DIR', label: '↔', aria: T.kbDir },
      right: { key: 'BACKSPACE', label: '⌫', aria: T.kbDel },
    });
    const dirBtn = pad.keys.DIR;
    wrap.querySelector('.mgcw-bottom').prepend(pad.el);
    const allWords = [...wordMap.across, ...wordMap.down];
    const stepClue = (d) => selectWord(allWords[(allWords.indexOf(activeWord) + d + allWords.length) % allWords.length]);
    wrap.querySelector('[data-el="prevClue"]').addEventListener('click', () => stepClue(-1));
    wrap.querySelector('[data-el="nextClue"]').addEventListener('click', () => stepClue(1));
    const disposeFit = fitPlay(wrap);

    // Build grid cells
    const cellEls = Array.from({ length: puzzle.rows }, () => Array(puzzle.cols).fill(null));
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        const el = document.createElement('div');
        el.className = sol[r][c] ? 'mgcw-cell' : 'mgcw-cell is-block';
        if (sol[r][c]) {
          el.addEventListener('click', () => onCellClick(r, c));
          el.dataset.cell = `${r},${c}`;
        }
        gridEl.appendChild(el);
        cellEls[r][c] = el;
      }
    }

    // Build clue list items
    const clueEls = new Map();
    for (const w of wordMap.across) {
      const item = document.createElement('div');
      item.className = 'mgcw-clue-item';
      item.textContent = `${w.num}. ${w.clue}`;
      item.addEventListener('click', () => selectWord(w));
      acrossBox.appendChild(item);
      clueEls.set(w, item);
    }
    for (const w of wordMap.down) {
      const item = document.createElement('div');
      item.className = 'mgcw-clue-item';
      item.textContent = `${w.num}. ${w.clue}`;
      item.addEventListener('click', () => selectWord(w));
      downBox.appendChild(item);
      clueEls.set(w, item);
    }

    function selectWord(w) {
      if (finished || disposed) return;
      activeWord = w;
      const firstEmpty = w.coords.find(([r, c]) => !user[r][c]);
      [curR, curC] = firstEmpty || w.coords[0];
      render();
    }

    function onCellClick(r, c) {
      if (finished || disposed || !sol[r][c]) return;
      const inA = findWordAt(r, c, 'across');
      const inD = findWordAt(r, c, 'down');
      if (r === curR && c === curC && inA && inD) {
        activeWord = activeWord.dir === 'across' ? inD : inA;
      } else {
        const sameDir = findWordAt(r, c, activeWord.dir);
        activeWord = sameDir || inA || inD;
      }
      curR = r;
      curC = c;
      render();
    }

    function toggleDir() {
      if (finished || disposed) return;
      const other = findWordAt(curR, curC, activeWord.dir === 'across' ? 'down' : 'across');
      if (!other) return;
      activeWord = other;
      render();
    }

    function countCorrect() {
      let ok = 0;
      for (let r = 0; r < puzzle.rows; r++) {
        for (let c = 0; c < puzzle.cols; c++) {
          if (sol[r][c] && user[r][c] === sol[r][c]) ok++;
        }
      }
      return ok;
    }

    function render() {
      const activeSet = new Set(activeWord.coords.map(([r, c]) => `${r},${c}`));
      for (let r = 0; r < puzzle.rows; r++) {
        for (let c = 0; c < puzzle.cols; c++) {
          if (!sol[r][c]) continue;
          const el = cellEls[r][c];
          el.className = 'mgcw-cell';
          if (finished && user[r][c] === sol[r][c]) {
            el.classList.add('is-solved');
          } else {
            if (activeSet.has(`${r},${c}`)) el.classList.add('is-word');
            if (r === curR && c === curC && !finished) el.classList.add('is-cursor');
            if (wrongMark[r][c]) el.classList.add('is-wrong');
          }
          if (hinted[r][c]) el.classList.add('is-hinted');
          const numHtml = nums[r][c] ? `<span class="mgcw-num">${nums[r][c]}</span>` : '';
          el.innerHTML = `${numHtml}${user[r][c] || ''}`;
          if (lastTyped === `${r},${c}`) el.classList.add('is-pop');
        }
      }
      for (const [w, item] of clueEls.entries()) {
        item.classList.toggle('is-active', w === activeWord);
      }
      const dirLbl = activeWord.dir === 'across' ? T.dirA : T.dirD;
      activeClueEl.innerHTML = `<span><b>${activeWord.num} ${dirLbl}:</b> ${activeWord.clue}</span>`;
      dirBtn.textContent = activeWord.dir === 'across' ? '↔' : '↕';
      dirBtn.title = `${T.kbDir} (${dirLbl})`;
    }

    function finish(won, reason) {
      if (finished || disposed) return;
      finished = true;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      const ok = countCorrect();
      const timeLeft = Math.max(0, Math.ceil((DURATION_MS - (Date.now() - startTs)) / 1000));
      let tier = 'miss';
      let score = 0;
      let summary = '';

      if (won) {
        // Tiny 15-19 letter grid: a quick solver needs ~25s, an average one ~45s.
        // Rank by effective time per letter: elapsed + 12s per hint + 8s per
        // check that exposed a wrong letter. Krillion = no hints, no exposed
        // mistakes and <=1.5 s/letter. Easy/hard scale the limits.
        const elapsed = (DURATION_MS - timeLeft * 1000) / 1000;
        const perLetter = (elapsed + hintsUsed * 12 + badChecks * 8) / totalLetters / DIFF_LOOSE;
        if (hintsUsed === 0 && badChecks === 0 && perLetter <= 1.5) tier = 'krillion';
        else if (perLetter <= 1.95) tier = 'deep';
        else if (perLetter <= 2.4) tier = 'rare';
        else tier = 'schooler';
        score = Math.max(120, 380 + timeLeft * 3 - hintsUsed * 25);
        summary = T.win(timeLeft, hintsUsed);
        opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      } else {
        const ratio = ok / totalLetters;
        tier = ratio >= 0.85 ? 'schooler' : 'miss';
        score = Math.max(0, ok * 12 - hintsUsed * 15);
        summary = T.ended(ok, totalLetters, reason);
        // Reveal solution on timeout/submit loss
        for (let r = 0; r < puzzle.rows; r++) {
          for (let c = 0; c < puzzle.cols; c++) {
            if (sol[r][c]) user[r][c] = sol[r][c];
          }
        }
        if (tier === 'miss') opts.music?.bad?.();
        else opts.music?.good?.(1);
      }

      render();
      statusEl.textContent = summary;
      opts.done?.({ tier, score, summary });
    }

    function stepCursor(delta) {
      const idx = activeWord.coords.findIndex(([r, c]) => r === curR && c === curC);
      if (idx === -1) return;
      const next = idx + delta;
      if (next >= 0 && next < activeWord.coords.length) {
        [curR, curC] = activeWord.coords[next];
      }
    }

    function checkAutoWin() {
      if (countCorrect() === totalLetters) {
        finish(true, 'solved');
        return true;
      }
      return false;
    }

    hintBtn.addEventListener('click', () => {
      if (finished || disposed) return;
      // Prefer an unrevealed/wrong cell in activeWord, else anywhere
      let target = activeWord.coords.find(([r, c]) => user[r][c] !== sol[r][c]);
      if (!target) {
        for (let r = 0; r < puzzle.rows && !target; r++) {
          for (let c = 0; c < puzzle.cols && !target; c++) {
            if (sol[r][c] && user[r][c] !== sol[r][c]) target = [r, c];
          }
        }
      }
      if (!target) return;
      const [r, c] = target;
      user[r][c] = sol[r][c];
      hinted[r][c] = true;
      wrongMark[r][c] = false;
      hintsUsed++;
      opts.music?.good?.(1);
      render();
      checkAutoWin();
    });

    submitBtn.addEventListener('click', () => {
      if (finished || disposed) return;
      if (checkAutoWin()) return;
      // Mark wrong/empty cells; if player clicks submit again or has filled all, end
      let allFilled = true;
      let exposed = false;
      for (let r = 0; r < puzzle.rows; r++) {
        for (let c = 0; c < puzzle.cols; c++) {
          if (!sol[r][c]) continue;
          if (!user[r][c]) allFilled = false;
          else if (user[r][c] !== sol[r][c] && !wrongMark[r][c]) exposed = true;
          wrongMark[r][c] = user[r][c] !== sol[r][c];
        }
      }
      if (exposed) { badChecks++; buzz(40); }
      render();
      if (allFilled) {
        finish(false, 'submit');
      } else {
        opts.music?.bad?.();
        statusEl.textContent = T.notDone;
      }
    });

    function typeLetter(ch) {
      if (finished || disposed || !/^[A-Z]$/.test(ch)) return;
      user[curR][curC] = ch;
      wrongMark[curR][curC] = false;
      lastTyped = `${curR},${curC}`;
      opts.music?.dice?.();
      if (!checkAutoWin()) {
        const last = activeWord.coords[activeWord.coords.length - 1];
        const full = (w) => w.coords.every(([r, c]) => user[r][c]);
        // Word finished: move on to the next word that still has an empty square.
        if (curR === last[0] && curC === last[1] && full(activeWord)) {
          const from = allWords.indexOf(activeWord);
          const next = allWords.map((_, i) => allWords[(from + 1 + i) % allWords.length]).find((w) => !full(w));
          if (next) {
            activeWord = next;
            [curR, curC] = next.coords.find(([r, c]) => !user[r][c]);
          }
        } else stepCursor(1);
        render();
        lastTyped = '';
      }
    }

    function backspace() {
      if (finished || disposed) return;
      if (user[curR][curC]) {
        user[curR][curC] = '';
        wrongMark[curR][curC] = false;
      } else {
        stepCursor(-1);
        user[curR][curC] = '';
        wrongMark[curR][curC] = false;
      }
      render();
    }

    function onKeyDown(e) {
      if (finished || disposed || e.ctrlKey || e.metaKey || e.altKey) return;
      if (wrap.isConnected === false) return;
      // Leave real text fields (chat box etc.) alone.
      if (typingInField(e)) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        typeLetter(e.key.toUpperCase());
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const dr = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        const dc = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        let nr = curR + dr;
        let nc = curC + dc;
        while (nr >= 0 && nr < puzzle.rows && nc >= 0 && nc < puzzle.cols) {
          if (sol[nr][nc]) {
            curR = nr;
            curC = nc;
            const pref = dr !== 0 ? 'down' : 'across';
            activeWord = findWordAt(nr, nc, pref) || findWordAt(nr, nc, pref === 'down' ? 'across' : 'down') || activeWord;
            render();
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);

    timerId = setInterval(() => {
      if (finished || disposed) return;
      const left = Math.max(0, DURATION_MS - (Date.now() - startTs));
      timeEl.textContent = `${Math.ceil(left / 1000)} s`;
      if (left <= 0) finish(false, 'time');
    }, 150);

    render();

    // v12: what a watcher sees (spectate.js): the letters typed so far (never the solution), the clue being worked on
    opts.watch?.(() => {
      const g = gridView(puzzle.cols, puzzle.rows, 0);
      for (let r = 0; r < puzzle.rows; r++) {
        for (let c = 0; c < puzzle.cols; c++) {
          if (!sol[r][c]) continue;
          const i = r * puzzle.cols + c;
          g.t[i] = user[r][c] || ''; g.k[i] = wrongMark[r][c] ? 7 : hinted[r][c] ? 10 : r === curR && c === curC ? 6 : user[r][c] ? 14 : 1;
        }
      }
      return { g: [g], n: activeClueEl.textContent };
    });

    return function cleanup() {
      disposed = true;
      if (timerId) clearInterval(timerId);
      window.removeEventListener('keydown', onKeyDown);
      disposeFit();
    };
  },
};
