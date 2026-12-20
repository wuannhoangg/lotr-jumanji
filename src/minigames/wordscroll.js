// Ô Chữ 5 Ký Tự (Wordle Song Ngữ) / Parchment Word Scroll
// Adapted from vanmars/wordle-clone (MIT) — 100% self-contained papercraft ES module.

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

const SEEN_MAX = 120;

function readSeen(lang) {
  try {
    const raw = JSON.parse(localStorage.getItem('paperring.wsSeen.' + lang) || '[]');
    return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string').slice(-SEEN_MAX) : [];
  } catch (e) { return []; }
}

function writeSeen(lang, list) {
  try { localStorage.setItem('paperring.wsSeen.' + lang, JSON.stringify(list.slice(-SEEN_MAX))); } catch (e) { /* storage unavailable */ }
}

/** Deterministic in (rand, history): empty history gives bank[floor(rand*n)]; a recently seen word moves on to the next unseen one. */
function pickEntry(bank, rand, lang) {
  const n = bank.length;
  let i = Math.floor(rand() * n);
  const seen = readSeen(lang);
  if (seen.length && seen.length < n) {
    const set = new Set(seen);
    for (let k = 0; k < n && set.has(bank[i].w); k++) i = (i + 1) % n;
  }
  const entry = bank[i];
  writeSeen(lang, seen.filter((x) => x !== entry.w).concat(entry.w));
  return entry;
}

function ensureStyle(id, css) {
  if (typeof document === 'undefined') return;
  if (document.getElementById(id)) return;
  const s = document.createElement('style');
  s.id = id;
  s.textContent = css;
  document.head.appendChild(s);
}

const STYLE_ID = 'mg-wordscroll-paper-css';
const CSS = `
.mgw-wrap {
  font-family: 'Noto Serif Paper', 'Noto Serif', Georgia, serif;
  color: #3a291c;
  background: #f6efe2;
  background-image: radial-gradient(rgba(180,83,47,0.05) 1px, transparent 0);
  background-size: 16px 16px;
  border: 2px solid #c9a97a;
  border-radius: 12px;
  padding: 13px;
  max-width: 470px;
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
.mgw-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 7px;
  margin-bottom: 8px;
}
.mgw-title {
  margin: 0;
  font-size: 1.03rem;
  font-weight: 700;
}
.mgw-sub {
  font-size: 0.75rem;
  color: #6b523b;
  margin-top: 2px;
}
.mgw-pill {
  background: #efe4cf;
  border: 1.5px solid #c9a97a;
  border-radius: 8px;
  padding: 4px 9px;
  font-size: 0.77rem;
  font-weight: 700;
  box-shadow: 0 2px 0 #d8be96;
  white-space: nowrap;
}
.mgw-pill strong {
  color: #b4532f;
}
.mgw-clue {
  background: #fbf6ec;
  border: 1.5px dashed #b68f5c;
  border-radius: 8px;
  padding: 7px 10px;
  margin-bottom: 9px;
  font-size: 0.82rem;
  color: #4d3724;
  line-height: 1.35;
}
.mgw-clue b {
  color: #b4532f;
}
.mgw-board {
  display: grid;
  grid-template-rows: repeat(6, 1fr);
  gap: 5px;
  max-width: 268px;
  margin: 0 auto 10px;
}
.mgw-row {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 5px;
}
.mgw-row.is-shake {
  animation: mgwShake 0.28s ease;
}
@keyframes mgwShake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}
.mgw-cell {
  height: 44px;
  border-radius: 7px;
  border: 2px solid #c9a97a;
  background: #fdf9f1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #3a291c;
  box-shadow: 0 2px 0 #dec8a4;
  transition: transform 0.14s ease, background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}
.mgw-cell.is-typed {
  border-color: #8a6940;
  transform: scale(1.03);
}
.mgw-cell.st-correct {
  background: #3f6a4b;
  border-color: #274730;
  color: #f6efe2;
  box-shadow: 0 2px 0 #274730;
}
.mgw-cell.st-present {
  background: #c4922c;
  border-color: #856017;
  color: #fffaf0;
  box-shadow: 0 2px 0 #856017;
}
.mgw-cell.st-absent {
  background: #a99781;
  border-color: #7d6d5a;
  color: #f6efe2;
  box-shadow: 0 2px 0 #7d6d5a;
}
.mgw-kb {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.mgw-kb-row {
  display: flex;
  justify-content: center;
  gap: 4px;
}
.mgw-key {
  font-family: inherit;
  min-width: 28px;
  flex: 1;
  max-width: 44px;
  height: 46px;
  border-radius: 6px;
  border: 1.5px solid #a9875c;
  background: #fbf6ec;
  color: #3a291c;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  padding: 0 3px;
  box-shadow: 0 2px 0 #c9a97a;
  touch-action: manipulation;
}
.mgw-key:active {
  transform: translateY(1px);
}
.mgw-key.is-wide {
  flex: 1.55;
  max-width: 64px;
  font-size: 0.8rem;
}
/* Phones: A-Z in 7 columns, Send and Delete fill the last row, all keys 40px+ wide. */
@media (max-width: 520px) {
  .mgw-wrap { padding: 8px; }
  .mgw-kb {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }
  .mgw-kb-row { display: contents; }
  .mgw-key,
  .mgw-key.is-wide {
    min-width: 0;
    max-width: none;
    height: 44px;
    padding: 0;
    order: var(--ab, 0);
  }
  .mgw-key.is-wide { font-size: 0.78rem; }
  .mgw-cell { height: 40px; }
}
@media (max-width: 360px) {
  .mgw-wrap { padding: 6px; }
  .mgw-kb { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 3px; }
}
.mgw-key.st-correct {
  background: #3f6a4b;
  border-color: #274730;
  color: #f6efe2;
}
.mgw-key.st-present {
  background: #c4922c;
  border-color: #856017;
  color: #fffaf0;
}
.mgw-key.st-absent {
  background: #b5a38d;
  border-color: #887764;
  color: #f6efe2;
  opacity: 0.78;
}
.mgw-status {
  margin-top: 8px;
  text-align: center;
  font-size: 0.82rem;
  font-weight: 700;
  color: #5b4430;
  min-height: 1.25em;
}
.mgw-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
#panel .sheet:has(.mgw-wrap)::after { display: none; }
/* v9 phone fit: no card-in-card borders, lower rows, 10-column key block (3 rows, Send/Delete span 2) stuck to the bottom of the sheet.
   Short landscape: board on the left, clue + keys on the right. */
@media (max-width: 700px), (orientation: landscape) and (max-height: 520px) {
  html .mg-stage:has(.mgw-wrap), html[data-device] .mg-stage:has(.mgw-wrap) { border: 0; background: none; padding: 0; min-height: 0; }
  .mgw-wrap { border: 0; box-shadow: none; background: transparent; padding: 0; border-radius: 0; max-width: none; }
  .mgw-head { border: 0; padding: 0; margin: 0 0 4px; justify-content: flex-end; }
  .mgw-clue { padding: 4px 8px; margin-bottom: 6px; font-size: 0.78rem; line-height: 1.3; }
  .mgw-board { gap: 4px; margin: 0 auto 6px; max-width: 260px; }
  .mgw-row { gap: 4px; }
  .mgw-cell { height: 34px; font-size: 1.1rem; border-width: 1.5px; }
  .mgw-kb { grid-template-columns: repeat(7, minmax(44px, 1fr)); gap: 3px; }
  html[data-input] .mgw-kb .mgw-key { min-width: 44px; min-height: 44px; height: 44px; font-size: 0.9rem; padding: 0; }
  html[data-input] .mgw-kb .mgw-key.is-wide { grid-column: span 2; font-size: 0.75rem; }
  .mgw-status { margin-top: 4px; font-size: 0.76rem; min-height: 1.1em; }
  @media (max-width: 360px) {
    .mgw-kb { grid-template-columns: repeat(6, minmax(44px, 1fr)); }
  }
}
@media (max-width: 700px) {
  .mgw-dock {
    position: sticky;
    bottom: 0;
    z-index: 3;
    background: var(--paper, #f6efe2);
    padding: 5px 0 2px;
    border-top: 1px solid rgba(58,41,28,.18);
  }
}
@media (orientation: landscape) and (max-height: 520px) {
  .mgw-wrap { display: grid; grid-template-columns: minmax(0, 250px) minmax(0, 1fr); gap: 0 16px; align-items: start; }
  .mgw-board { grid-column: 1; grid-row: 1 / span 3; margin: 0; max-width: none; width: 100%; }
  .mgw-cell { height: 30px; }
  .mgw-head { grid-column: 2; grid-row: 1; }
  .mgw-clue { grid-column: 2; grid-row: 2; }
  .mgw-dock { grid-column: 2; grid-row: 3; position: static; border: 0; padding: 0; }
}
`;

// Vietnamese everyday 5-letter words (strictly /^[A-Z]{5}$/, no duplicates); union of two curated sets
const WORDS_VI = [
  { w: 'TRANG', disp: 'Trăng', clue: 'Vầng sáng tròn vành vạnh trên bầu trời đêm rằm Trung Thu.' },
  { w: 'SUONG', disp: 'Sương', clue: 'Hạt nước nhỏ long lanh đọng trên ngọn cỏ lúc sáng sớm.' },
  { w: 'RUONG', disp: 'Ruộng', clue: 'Cánh đồng lúa xanh mướt nơi người nông dân cày cấy.' },
  { w: 'TRONG', disp: 'Trống', clue: 'Nhạc cụ bịt da trâu, đánh vang ngày khai trường và lễ hội.' },
  { w: 'CHUOI', disp: 'Chuối', clue: 'Loại quả cong vàng ươm, ăn ngọt thơm và hay bày mâm ngũ quả.' },
  { w: 'THUOC', disp: 'Thước', clue: 'Dụng cụ học tập quen mắt dùng để kẻ đường thẳng và đo độ dài.' },
  { w: 'NGUOI', disp: 'Người', clue: 'Thương ... như thể thương thân, câu tục ngữ về lòng nhân ái.' },
  { w: 'DUONG', disp: 'Đường', clue: 'Gia vị ngọt để nấu chè, cũng là lối xe cộ qua lại mỗi ngày.' },
  { w: 'PHONG', disp: 'Phòng', clue: 'Căn buồng trong nhà để nghỉ ngơi, học tập hoặc tiếp khách.' },
  { w: 'THANH', disp: 'Thành', clue: 'Phố xá đông đúc, hoặc tường lũy cổ như Kinh ... Huế.' },
  { w: 'CHIEN', disp: 'Chiên', clue: 'Làm giòn rụm trong chảo dầu nóng, như cơm ..., chả giò.' },
  { w: 'THIEN', disp: 'Thiện', clue: 'Tấm lòng hướng về điều tốt lành, nhân hậu trong cuộc sống.' },
  { w: 'HOANG', disp: 'Hoàng', clue: 'Màu vàng rực rỡ, hay thấy trong ánh chiều ... hôn.' },
  { w: 'QUYEN', disp: 'Quyển', clue: 'Đơn vị đếm cho sách, vở học sinh mang theo đến trường.' },
  { w: 'TRIEN', disp: 'Triền', clue: 'Dốc thoai thoải ven đê, ven đồi lộng gió mỗi buổi chiều quê.' },
  { w: 'CHUON', disp: 'Chuồn', clue: 'Côn trùng cánh mỏng bay sát mặt ao; ông bà bảo bay thấp là sắp mưa.' },
  { w: 'BUONG', disp: 'Buồng', clue: 'Chùm quả lớn mọc trên cây chuối hoặc cây cau sau vườn nhà.' },
  { w: 'VUONG', disp: 'Vuông', clue: 'Hình bốn cạnh bằng nhau, đúng dáng chiếc bánh chưng ngày Tết.' },
  { w: 'LUONG', disp: 'Lương', clue: 'Khoản tiền công người lao động nhận được sau mỗi tháng làm việc.' },
  { w: 'HUONG', disp: 'Hương', clue: 'Mùi thơm dịu của hoa sen, hoa bưởi hoặc tên dòng sông thơ mộng xứ Huế.' },
  { w: 'TUONG', disp: 'Tượng', clue: 'Công trình điêu khắc đá hay đồng đặt ở công viên, quảng trường.' },
  { w: 'MUONG', disp: 'Muỗng', clue: 'Dụng cụ cầm tay dùng để múc canh, ăn cháo hoặc khuấy cà phê.' },
  { w: 'XUONG', disp: 'Xương', clue: 'Bộ khung nâng đỡ cơ thể; cũng dùng hầm làm nước dùng phở ngọt thanh.' },
  { w: 'NUONG', disp: 'Nướng', clue: 'Cách làm chín thịt, bắp hay khoai trên bếp than hồng thơm lừng.' },
  { w: 'QUANG', disp: 'Quảng', clue: 'Vùng đất miền Trung nổi tiếng với tô mì ... đậm đà khó quên.' },
  { w: 'THANG', disp: 'Tháng', clue: 'Một năm dương lịch thường được chia thành mười hai ...' },
  { w: 'CHUNG', disp: 'Chưng', clue: 'Loại bánh gói lá dong nhân đậu xanh thịt mỡ không thể thiếu dịp Tết.' },
  { w: 'PHUOC', disp: 'Phước', clue: 'Điều lành, may mắn mà ông bà thường chúc con cháu mỗi độ xuân về.' },
  { w: 'TRUOC', disp: 'Trước', clue: 'Vị trí đứng đầu hàng, mang nghĩa đối lập với "sau".' },
  { w: 'NGUOC', disp: 'Ngược', clue: 'Đi trái chiều gió hoặc lội trái chiều dòng nước chảy.' },
  { w: 'TRUNG', disp: 'Trứng', clue: 'Nguyên liệu quen thuộc từ gà, vịt để làm món ốp la, chả hay bánh flan.' },
  { w: 'KHOAI', disp: 'Khoai', clue: 'Loại củ ngọt bùi, trời se lạnh nướng trên bếp than ăn rất ấm bụng.' },
  { w: 'NGOAI', disp: 'Ngoại', clue: 'Cách gọi ông bà, cô cậu thuộc bên gia đình của mẹ.' },
  { w: 'THOAI', disp: 'Thoại', clue: 'Lời đối đáp trong kịch, phim, cũng là chữ thứ hai của "điện ...".' },
  { w: 'CHIEM', disp: 'Chiêm', clue: 'Vụ lúa truyền thống thu hoạch vào đầu mùa hè ở đồng bằng Bắc Bộ.' },
  { w: 'NGHIA', disp: 'Nghĩa', clue: 'Tình cảm gắn bó thủy chung trong "tình ... vợ chồng, bạn bè".' },
  { w: 'CHINH', disp: 'Chính', clue: 'Phần quan trọng nhất, mang nghĩa đối lập với "phụ".' },
  { w: 'THINH', disp: 'Thính', clue: 'Bột gạo rang vàng giã mịn, thơm nức dùng trộn nem chua hay bì cuốn.' },
  { w: 'KHACH', disp: 'Khách', clue: 'Người từ xa ghé thăm nhà, được gia chủ mời chén trà nóng.' },
  { w: 'NGACH', disp: 'Ngách', clue: 'Lối rẽ nhỏ yên tĩnh nằm sâu bên trong một con ngõ phố Hà Nội.' },
  { w: 'THACH', disp: 'Thạch', clue: 'Món giải khát mát lạnh, dai giòn hay dùng kèm chè và trà sữa mùa hè.' },
  { w: 'TRANH', disp: 'Tranh', clue: 'Bức vẽ, như ... Đông Hồ hay ... sơn mài, treo trang trí trong nhà.' },
  { w: 'CHANH', disp: 'Chanh', clue: 'Quả vỏ xanh vị chua thanh, hay vắt vài giọt vào phở hoặc pha nước đá.' },
  { w: 'NHANH', disp: 'Nhanh', clue: 'Tốc độ di chuyển cao, mang nghĩa đối lập với "chậm".' },
  { w: 'NGANH', disp: 'Ngành', clue: 'Lĩnh vực nghề nghiệp hoặc chuyên môn đào tạo ở trường đại học.' },
  { w: 'QUANH', disp: 'Quanh', clue: 'Từ láy với "co", tả con đường đèo vòng vèo lên núi.' },
  { w: 'GIENG', disp: 'Giếng', clue: 'Nguồn nước ngầm đào sâu có thành đá quen thuộc ở sân làng quê xưa.' },
  { w: 'TIENG', disp: 'Tiếng', clue: 'Âm thanh vang lên hoặc ngôn ngữ giao tiếp hằng ngày như ... Việt.' },
  { w: 'CHIEU', disp: 'Chiều', clue: 'Khoảng thời gian nắng dịu dần trước khi hoàng hôn buông xuống.' },
  { w: 'TRIEU', disp: 'Triều', clue: 'Con nước lên xuống theo lực hút mặt trăng ở vùng cửa sông ven biển.' },
  { w: 'NHUNG', disp: 'Nhung', clue: 'Chất vải mềm mịn, ấm áp thường dùng may áo dài mùa lễ Tết.' },
  { w: 'NGUON', disp: 'Nguồn', clue: 'Nơi khởi đầu của dòng sông, gắn với câu tục ngữ "Uống nước nhớ ...".' },
  { w: 'DUYEN', disp: 'Duyên', clue: 'Nét dễ mến tự nhiên hoặc cơ hội gặp gỡ tốt đẹp giữa người với người.' },
  { w: 'LUYEN', disp: 'Luyện', clue: 'Rèn giũa kỹ năng đều đặn mỗi ngày để ngày càng giỏi giang hơn.' },
  { w: 'MIENG', disp: 'Miệng', clue: 'Bộ phận trên khuôn mặt dùng để thưởng thức món ngon và nở nụ cười.' },
  { w: 'HANOI', disp: 'Hà Nội', clue: 'Thủ đô có hồ Gươm, cốm làng Vòng và phở buổi sáng.' },
  { w: 'DALAT', disp: 'Đà Lạt', clue: 'Thành phố ngàn hoa, sương mù sớm và dâu tây.' },
  { w: 'HOIAN', disp: 'Hội An', clue: 'Phố cổ đèn lồng đủ màu bên dòng sông Hoài.' },
  { w: 'CAMAU', disp: 'Cà Mau', clue: 'Mũi đất tận cùng phía Nam, rừng đước xanh ngút.' },
  { w: 'CATBA', disp: 'Cát Bà', clue: 'Đảo lớn gần Hạ Long, có loài voọc quý nhất nước.' },
  { w: 'CAPHE', disp: 'Cà phê', clue: 'Ly đen đá hay nâu đá, sáng nào cũng có người nghiện.' },
  { w: 'TRADA', disp: 'Trà đá', clue: 'Ly nước vàng nhạt bên vỉa hè, vài nghìn là ngồi cả buổi.' },
  { w: 'BANHU', disp: 'Bánh ú', clue: 'Gói lá thành hình chóp, ăn vào dịp Tết Đoan Ngọ.' },
  { w: 'RAUMA', disp: 'Rau má', clue: 'Loại lá xanh xay lấy nước, uống giải nhiệt mùa hè.' },
  { w: 'BUNBO', disp: 'Bún bò', clue: 'Sợi to, nước dùng đỏ cay thơm sả, đặc sản xứ Huế.' },
  { w: 'XOIGA', disp: 'Xôi gà', clue: 'Nếp dẻo thơm ăn kèm thịt xé, hay bán trước cổng khu tập thể.' },
  { w: 'LEHOI', disp: 'Lễ hội', clue: 'Cả làng kéo nhau đi chơi xuân, có trống rộn ràng và trò dân gian.' },
  { w: 'GARAN', disp: 'Gà rán', clue: 'Món ăn nhanh vàng giòn, trẻ con nào cũng đòi.' },
  { w: 'CAMON', disp: 'Cảm ơn', clue: 'Hai tiếng lịch sự khi nhận quà hay được giúp.' },
  { w: 'NONLA', disp: 'Nón lá', clue: 'Đội đi nắng đi mưa, nghiêng nghiêng che nụ cười e thẹn.' },
  { w: 'AODAI', disp: 'Áo dài', clue: 'Tà thướt tha tung bay trong gió, nữ sinh nào cũng có.' },
  { w: 'XEMAY', disp: 'Xe máy', clue: 'Phương tiện của cả thành phố, tắc đường vẫn luồn lách được.' },
  { w: 'NAUAN', disp: 'Nấu ăn', clue: 'Vào bếp từ chiều, cả nhà ngồi chờ bữa cơm.' },
  { w: 'GHEDA', disp: 'Ghế đá', clue: 'Chỗ hẹn hò trong công viên, mùa đông ngồi lạnh buốt.' },
  { w: 'MUAHE', disp: 'Mùa hè', clue: 'Ve kêu, phượng nở, học sinh nghỉ dài ngày.' },
  { w: 'CAYDA', disp: 'Cây đa', clue: 'Bóng mát đầu làng, rễ buông lòng thòng, cạnh giếng và sân đình.' },
  { w: 'HOCBA', disp: 'Học bạ', clue: 'Sổ nhỏ ghi điểm và lời phê của cô giáo mỗi năm.' },
  { w: 'BANBE', disp: 'Bạn bè', clue: 'Rủ nhau đi cà phê, kể lại chuyện thời cấp ba.' },
  { w: 'DILAM', disp: 'Đi làm', clue: 'Sáng nào cũng dậy sớm, chen nhau trên đường tới công ty.' },
  { w: 'XETAI', disp: 'Xe tải', clue: 'Chở hàng chạy suốt đêm trên quốc lộ, kèm tiếng còi dài.' },
  { w: 'ANVAT', disp: 'Ăn vặt', clue: 'Giờ ra chơi mua bánh tráng trộn, trà tắc trước cổng trường.' },
  { w: 'PHOCO', disp: 'Phố cổ', clue: 'Khu cũ nhất Hà Nội, 36 con đường, mỗi đường một nghề.' },
  { w: 'MIGOI', disp: 'Mì gói', clue: 'Cuối tháng sinh viên sống nhờ món này, chỉ cần nước sôi.' },
  { w: 'KEOCO', disp: 'Kéo co', clue: 'Hai đội nắm hai đầu một sợi dây thừng, bên nào lôi qua vạch là thắng.' },
  { w: 'DACAU', disp: 'Đá cầu', clue: 'Trò chơi dùng chân tâng một chùm lông vũ có đế tròn.' },
  { w: 'XEDAP', disp: 'Xe đạp', clue: 'Hai bánh, không xăng, chạy bằng sức chân, hay dựng trước cổng trường.' },
  { w: 'LULUT', disp: 'Lũ lụt', clue: 'Mùa mưa bão nước dâng, miền Trung năm nào cũng lo.' },
  { w: 'HOASU', disp: 'Hoa sứ', clue: 'Cánh trắng tâm vàng, rụng đầy sân chùa.' },
  { w: 'CALOC', disp: 'Cá lóc', clue: 'Loài sống ở ruộng, nướng trui chấm mắm me.' },
  { w: 'AOMUA', disp: 'Áo mưa', clue: 'Nhựa mỏng khoác ngoài, trời sầm xuống là cả phố nhiều màu.' },
  { w: 'BIDAO', disp: 'Bí đao', clue: 'Quả to xanh phủ lớp phấn trắng, nấu canh hay ép nước.' },
  { w: 'NHANG', disp: 'Nhang', clue: 'Cắm trên bàn thờ, khói thơm lan khắp nhà ngày giỗ.' },
  { w: 'CHACA', disp: 'Chả cá', clue: 'Miếng phi lê chiên nghệ, ăn với thì là, bún và mắm tôm.' },
  { w: 'CAHOI', disp: 'Cá hồi', clue: 'Loài cá thịt màu cam, ngược dòng về nơi sinh ra để đẻ trứng.' },
  { w: 'PHOBO', disp: 'Phở bò', clue: 'Bát nước trong thơm quế hồi, bánh mềm, thịt tái và hành.' },
  { w: 'COMGA', disp: 'Cơm gà', clue: 'Dĩa gạo vàng nấu nước luộc, thịt xé phay ăn kèm rau răm.' },
  { w: 'BOKHO', disp: 'Bò kho', clue: 'Thịt hầm cà rốt, sả, nước màu đỏ, chấm bánh mì nóng giòn.' },
  { w: 'CAKHO', disp: 'Cá kho', clue: 'Nồi đất liu riu với nước hàng và tiêu, ăn với cơm nóng.' },
  { w: 'DAUHU', disp: 'Đậu hũ', clue: 'Khối trắng mềm làm từ sữa đậu nành, chiên giòn hay sốt cà.' },
  { w: 'CUABE', disp: 'Cua bể', clue: 'Hai càng to, gạch béo, hấp sả hay rang muối đều ngon.' },
  { w: 'CAROT', disp: 'Cà rốt', clue: 'Củ màu cam mà thỏ rất thích, hay ninh cùng xương.' },
  { w: 'CATIM', disp: 'Cà tím', clue: 'Quả dài màu tím, nướng mỡ hành thơm lừng.' },
  { w: 'TIATO', disp: 'Tía tô', clue: 'Lá tím viền răng cưa, ăn kèm cháo hoặc bún ốc.' },
  { w: 'RAUOM', disp: 'Rau om', clue: 'Thứ lá thơm thả vào canh chua cùng ngò gai.' },
  { w: 'CUCAI', disp: 'Củ cải', clue: 'Củ trắng dài, muối chua hoặc kho với thịt ngày se lạnh.' },
  { w: 'CUSEN', disp: 'Củ sen', clue: 'Phần phình trắng giòn dưới bùn ao, hay ninh với móng giò.' },
  { w: 'HATDE', disp: 'Hạt dẻ', clue: 'Hạt nâu nướng nóng hổi, mùa thu bán đầy vỉa hè.' },
  { w: 'XOIVO', disp: 'Xôi vò', clue: 'Nếp trộn đậu xanh vò tơi, rắc hành phi, bán sáng sớm.' },
  { w: 'KEOME', disp: 'Kẹo mè', clue: 'Miếng dẹt dính răng rắc đầy hạt vừng, kẹo của tuổi thơ.' },
  { w: 'BOTMI', disp: 'Bột mì', clue: 'Thứ bột trắng nhào làm bánh bao, sợi mì và bánh ngọt.' },
  { w: 'DAUAN', disp: 'Dầu ăn', clue: 'Chai vàng trong bếp, đổ vào chảo nóng là xèo xèo.' },
  { w: 'CHUOT', disp: 'Chuột', clue: 'Con vật nhỏ hay gặm nhấm, sợ mèo và chui rúc trong bếp.' },
  { w: 'NGONG', disp: 'Ngỗng', clue: 'Chim to cổ dài, kêu inh ỏi, hay nuôi ngoài sân để canh nhà.' },
  { w: 'NHIEU', disp: 'Nhiều', clue: 'Đông đảo, dồi dào, trái nghĩa với "ít".' },
  { w: 'NGHEO', disp: 'Nghèo', clue: 'Thiếu thốn tiền bạc, trái nghĩa với "giàu".' },
  { w: 'GUONG', disp: 'Gương', clue: 'Tấm kính soi mặt, sáng nào cũng đứng trước nó chải tóc.' },
  { w: 'KHUON', disp: 'Khuôn', clue: 'Vật để đổ bột thành hình, bánh trung thu nào cũng cần.' },
  { w: 'TUYET', disp: 'Tuyết', clue: 'Hạt trắng rơi từ trời lạnh, Sa Pa phải năm hiếm hoi mới có.' },
  { w: 'KHIEN', disp: 'Khiên', clue: 'Tấm chắn cầm tay của chiến binh thời xưa.' },
  { w: 'KHUYA', disp: 'Khuya', clue: 'Lúc đêm đã sâu, cả xóm im lìm, chỉ còn tiếng dế.' },
  { w: 'THIEP', disp: 'Thiệp', clue: 'Tấm giấy gập gửi lời mời cưới hoặc lời chúc năm mới.' },
  { w: 'CUONG', disp: 'Cuống', clue: 'Phần nhỏ nối quả hoặc lá với cành, ngắt ra là rụng.' },
  { w: 'NHUOM', disp: 'Nhuộm', clue: 'Đổi màu tóc hay vải bằng thuốc màu.' },
  { w: 'GHENH', disp: 'Ghềnh', clue: 'Đoạn sông nhiều đá, nước chảy xiết, thuyền qua phải khéo tay.' },
  { w: 'KHANH', disp: 'Khánh', clue: 'Buổi cắt băng mừng công trình mới, gọi là lễ ... thành.' },
  { w: 'NHONG', disp: 'Nhộng', clue: 'Giai đoạn nằm im trong kén của con tằm, xào sả ớt rất bùi.' },
  { w: 'NHIET', disp: 'Nhiệt', clue: 'Nóng hay lạnh; mẹ đo cho con mỗi sáng xem có sốt không.' },
  { w: 'PHANH', disp: 'Phanh', clue: 'Bóp tay lái là xe chậm lại, nhờ bộ phận này.' },
  { w: 'PHACH', disp: 'Phách', clue: 'Cặp tre nhỏ gõ nhịp trong ca trù, kêu lách cách.' },
  { w: 'PHIEN', disp: 'Phiên', clue: 'Buổi chợ họp theo ngày nhất định ở vùng cao, mặc đồ đẹp đi chơi.' },
  { w: 'PHUOT', disp: 'Phượt', clue: 'Rong ruổi qua đèo núi cùng đám bạn, ba lô sau lưng.' },
  { w: 'THIEU', disp: 'Thiếu', clue: 'Không đủ, trái nghĩa với "dư"; nấu cơm mà gạo ít thì bị vậy.' },
  { w: 'TUYEN', disp: 'Tuyển', clue: 'Chọn người giỏi vào đội, vào lớp hay vào công ty.' },
  { w: 'TRUOT', disp: 'Trượt', clue: 'Lướt trên băng hoặc ván; cũng là thi không đỗ.' },
  { w: 'KHOAC', disp: 'Khoác', clue: 'Choàng áo lên vai khi trời trở lạnh.' },
  { w: 'KHOAN', disp: 'Khoan', clue: 'Mũi sắt xoáy vào tường để treo tranh; cũng là lời bảo "đợi đã".' },
  { w: 'KHUNG', disp: 'Khung', clue: 'Viền gỗ bao quanh bức ảnh gia đình treo tường.' },
  { w: 'CHIEC', disp: 'Chiếc', clue: 'Từ đếm cho đồ vật lẻ như áo, xe, thuyền.' },
  { w: 'CHONG', disp: 'Chồng', clue: 'Người đàn ông sánh đôi cùng vợ, cùng gánh việc nhà.' },
  { w: 'GIONG', disp: 'Giống', clue: 'Hạt lúa để dành cho vụ sau, hoặc dòng chó mèo mình nuôi.' },
  { w: 'HUYEN', disp: 'Huyền', clue: 'Dấu thanh chếch sang trái trên chữ, như ở chữ "bà".' },
  { w: 'QUYNH', disp: 'Quỳnh', clue: 'Hoa trắng chỉ nở về đêm, cả nhà thức đợi xem.' },
  { w: 'THICH', disp: 'Thích', clue: 'Cảm giác mến một thứ gì đó, ngược lại với ghét.' },
  { w: 'THUAN', disp: 'Thuận', clue: 'Êm xuôi, hợp ý, như trong câu "mưa ... gió hòa".' },
  { w: 'THUNG', disp: 'Thùng', clue: 'Đồ đựng nước, gạo hay rác, to hơn cái xô.' },
  { w: 'SONLA', disp: 'Sơn La', clue: 'Tỉnh Tây Bắc có cao nguyên Mộc Châu, sữa bò và mận hậu.' },
  { w: 'HANAM', disp: 'Hà Nam', clue: 'Tỉnh đồng bằng phía nam thủ đô, có chùa Tam Chúc rộng lớn.' },
  { w: 'MYTHO', disp: 'Mỹ Tho', clue: 'Thành phố ven sông Tiền, đi thuyền thăm cù lao và ăn hủ tiếu.' },
  { w: 'SADEC', disp: 'Sa Đéc', clue: 'Thành phố hoa Đồng Tháp, quanh năm kiểng và hoa rực rỡ.' },
  { w: 'CAIBE', disp: 'Cái Bè', clue: 'Chợ nổi trên sông Tiền, ghe chất đầy trái cây miệt vườn.' },
  { w: 'MUINE', disp: 'Mũi Né', clue: 'Bãi biển có đồi cát vàng đỏ, hợp lướt ván diều.' },
  { w: 'CUALO', disp: 'Cửa Lò', clue: 'Bãi tắm xứ Nghệ, mỗi mùa hè đông nghẹt khách.' },
  { w: 'DOSON', disp: 'Đồ Sơn', clue: 'Bán đảo ven biển Hải Phòng, hè đến người ta kéo nhau đi tắm.' },
  { w: 'LYSON', disp: 'Lý Sơn', clue: 'Đảo tỏi Quảng Ngãi, có núi lửa cổ và cổng đá Tò Vò.' },
  { w: 'HOTAY', disp: 'Hồ Tây', clue: 'Mặt nước rộng nhất thủ đô, quanh hồ có bánh tôm và hoàng hôn.' },
  { w: 'NHABE', disp: 'Nhà Bè', clue: 'Ca dao: "... nước chảy chia hai, ai về Gia Định, Đồng Nai thì về".' },
  { w: 'CUCHI', disp: 'Củ Chi', clue: 'Có địa đạo dài dưới lòng đất, du khách đến chui thử.' },
  { w: 'MYSON', disp: 'Mỹ Sơn', clue: 'Quần thể tháp Chăm gạch đỏ giữa thung lũng, gần Hội An.' },
  { w: 'MYKHE', disp: 'Mỹ Khê', clue: 'Bãi cát trắng mịn bên biển Đà Nẵng, sáng sớm ai cũng ra chạy bộ.' },
  { w: 'DEOCA', disp: 'Đèo Cả', clue: 'Con đèo ven biển miền Trung, nay xe chui qua hầm xuyên núi.' },
  { w: 'NAMBO', disp: 'Nam Bộ', clue: 'Miền sông nước, giọng nói kéo dài, ăn ngọt và hay gọi "má".' },
  { w: 'BACBO', disp: 'Bắc Bộ', clue: 'Vùng đồng bằng sông Hồng, có làng quê, chùa và đê điều.' },
  { w: 'YENTU', disp: 'Yên Tử', clue: 'Ngọn núi thiêng Quảng Ninh, người ta đi cáp treo lên chùa Đồng.' },
  { w: 'CULAO', disp: 'Cù lao', clue: 'Cồn đất giữa sông lớn, xanh vườn cây trái, đi bằng phà.' },
  { w: 'MUADA', disp: 'Mưa đá', clue: 'Hạt băng rơi lộp bộp xuống mái tôn, ai cũng lo vỡ kính.' },
  { w: 'BAOLU', disp: 'Bão lũ', clue: 'Gió giật nước dâng, làng ven biển phải dọn đồ lên gác.' },
  { w: 'AOSEN', disp: 'Ao sen', clue: 'Mặt nước phủ lá xanh to, hương thơm tỏa quanh làng lúc sớm mai.' },
  { w: 'CAYSI', disp: 'Cây si', clue: 'Rễ phụ rủ xuống như râu, hay mọc đầu đình, cạnh chùa.' },
  { w: 'CAYOI', disp: 'Cây ổi', clue: 'Quả xanh giòn chấm muối ớt, trẻ con leo hái sau giờ học.' },
  { w: 'CAYME', disp: 'Cây me', clue: 'Lá li ti xếp hai hàng, quả chua dùng nấu canh cá hoặc ngâm đường.' },
  { w: 'CONCO', disp: 'Con cò', clue: 'Chim cổ dài trắng muốt, trong lời ru "... bay lả bay la".' },
  { w: 'CONOC', disp: 'Con ốc', clue: 'Vỏ xoắn tròn, bò chậm trên rêu, luộc chấm nước mắm gừng.' },
  { w: 'CONSO', disp: 'Con sò', clue: 'Hai mảnh vỏ khép kín, nướng mỡ hành ăn cùng đậu phộng.' },
  { w: 'CATRE', disp: 'Cá trê', clue: 'Da trơn nhớt, râu dài, hay kho tiêu hoặc nấu lẩu mẻ.' },
  { w: 'CATHU', disp: 'Cá thu', clue: 'Cá biển thân thon, chiên giòn hay kho với dưa cải.' },
  { w: 'CANUC', disp: 'Cá nục', clue: 'Cá nhỏ biển miền Trung, kho cà chua ăn rất đưa cơm.' },
  { w: 'CACOM', disp: 'Cá cơm', clue: 'Cá bé xíu phơi khô, làm nước mắm hoặc chiên giòn ăn cả xương.' },
  { w: 'CASAU', disp: 'Cá sấu', clue: 'Hàm nhiều răng nhọn, nằm im dưới sông, da sần sùi như đá.' },
  { w: 'CAVOI', disp: 'Cá voi', clue: 'Thú biển khổng lồ, phun nước thành vòi từ lỗ trên đầu.' },
  { w: 'CAHEO', disp: 'Cá heo', clue: 'Bạn của người đi biển, thông minh và hay nhảy theo thuyền.' },
  { w: 'CAMAP', disp: 'Cá mập', clue: 'Vây lưng nhô trên mặt nước là cả bãi tắm hốt hoảng.' },
  { w: 'CANGU', disp: 'Cá ngừ', clue: 'Cá biển thân tròn, thịt đỏ, hay làm sashimi hoặc đóng hộp.' },
  { w: 'CATRA', disp: 'Cá tra', clue: 'Nuôi bè dọc sông Hậu, phi lê xuất đi khắp thế giới.' },
  { w: 'GAMAI', disp: 'Gà mái', clue: 'Con cái đẻ trứng, xòe cánh che chở lũ chíp trong sân.' },
  { w: 'GACON', disp: 'Gà con', clue: 'Cục bông vàng kêu chiếp chiếp theo mẹ trong sân.' },
  { w: 'BOSUA', disp: 'Bò sữa', clue: 'Con đốm đen trắng ở Mộc Châu, sáng nào cũng được vắt sữa.' },
  { w: 'DENUI', disp: 'Dê núi', clue: 'Leo vách đá thoăn thoắt, thịt nướng là đặc sản Ninh Bình.' },
  { w: 'TACKE', disp: 'Tắc kè', clue: 'Con thằn lằn lớn bám tường, đêm kêu vang từng hồi rất lạ.' },
  { w: 'VESAU', disp: 'Ve sầu', clue: 'Mùa hè kêu ra rả trên cây phượng, báo hiệu kỳ thi sắp tới.' },
  { w: 'DEMEN', disp: 'Dế mèn', clue: 'Nhân vật chính truyện thiếu nhi của Tô Hoài, hay đi phiêu lưu.' },
  { w: 'OCSEN', disp: 'Ốc sên', clue: 'Cõng nhà trên lưng, bò để lại vệt nhớt sau cơn mưa.' },
  { w: 'HAIAU', disp: 'Hải âu', clue: 'Chim sải cánh dài bay quanh tàu, kêu vang bên bờ biển.' },
  { w: 'CUMEO', disp: 'Cú mèo', clue: 'Mắt tròn to, thức dậy khi cả xóm đi ngủ, tiếng kêu hu hu.' },
  { w: 'BOCAU', disp: 'Bồ câu', clue: 'Chim biểu tượng của hòa bình, từng được dùng đưa thư.' },
  { w: 'GATAY', disp: 'Gà tây', clue: 'Món chính bữa tiệc cuối năm bên Mỹ, to hơn gà ta nhiều.' },
  { w: 'CUASO', disp: 'Cửa sổ', clue: 'Khung kính nhìn ra sân, mở ra là gió vào, đóng lại là tránh mưa.' },
  { w: 'BEPGA', disp: 'Bếp ga', clue: 'Vặn một cái là lửa xanh bùng lên, tiện hơn nhóm củi rơm.' },
  { w: 'OKHOA', disp: 'Ổ khóa', clue: 'Vật nhỏ treo cổng, không có chìa là chịu thua.' },
  { w: 'GOIOM', disp: 'Gối ôm', clue: 'Chiếc dài mềm kẹp giữa hai tay khi ngủ, trẻ con nào cũng có.' },
  { w: 'PHICH', disp: 'Phích', clue: 'Bình ruột thủy tinh giữ nước sôi cả ngày, nhà nào cũng có.' },
  { w: 'AMTRA', disp: 'Ấm trà', clue: 'Đồ sứ có vòi và quai, pha nước chè mời khách.' },
  { w: 'COIDA', disp: 'Cối đá', clue: 'Hai phiến đá tròn chồng lên nhau, quay tay để xay bột hay đậu.' },
  { w: 'LOHOA', disp: 'Lọ hoa', clue: 'Thứ để cắm cành đào, cành mai ngày Tết đặt giữa bàn.' },
  { w: 'BUTBI', disp: 'Bút bi', clue: 'Cây viết đầu tròn, mực xanh hay đỏ, viết mãi mới hết ống.' },
  { w: 'DETHI', disp: 'Đề thi', clue: 'Tờ giấy phát đầu buổi kiểm tra, mở ra là tim đập nhanh.' },
  { w: 'KYTHI', disp: 'Kỳ thi', clue: 'Đợt kiểm tra lớn cuối năm, thí sinh đeo thẻ đứng chờ ngoài cổng.' },
  { w: 'THICU', disp: 'Thi cử', clue: 'Chuyện học hành, điểm số và đỗ trượt của học sinh.' },
  { w: 'HOCKY', disp: 'Học kỳ', clue: 'Nửa năm học, hết là có bảng điểm mang về.' },
  { w: 'COMPA', disp: 'Compa', clue: 'Hai chân, một đầu nhọn, một đầu gắn bút để vẽ đường tròn.' },
  { w: 'XELAM', disp: 'Xe lam', clue: 'Xe ba bánh chở khách, chạy ì ạch kêu inh tai, nay còn rất ít.' },
  { w: 'GATAU', disp: 'Ga tàu', clue: 'Nơi hành khách chờ nghe còi, chen vào sân để đón người thân.' },
  { w: 'BENXE', disp: 'Bến xe', clue: 'Nơi hành khách xếp hàng mua vé về quê dịp lễ.' },
  { w: 'XEBEN', disp: 'Xe ben', clue: 'Xe tải đổ hàng bằng cách ngóc thùng lên, chở cát đá công trình.' },
  { w: 'XETHO', disp: 'Xe thồ', clue: 'Xe đạp chở hàng nặng gấp mấy lần người, hay thấy ở vùng núi.' },
  { w: 'XEKEO', disp: 'Xe kéo', clue: 'Phương tiện thời xưa, người phu chạy bộ kéo khách ngồi sau.' },
  { w: 'XERUA', disp: 'Xe rùa', clue: 'Một bánh hai tay cầm, thợ xây đẩy vữa khắp công trường.' },
  { w: 'NGATU', disp: 'Ngã tư', clue: 'Nơi hai đường cắt nhau, đèn xanh đèn đỏ luân phiên.' },
  { w: 'NGABA', disp: 'Ngã ba', clue: 'Chỗ đường chia hai nhánh, đứng giữa phải chọn đi hướng nào.' },
  { w: 'VIAHE', disp: 'Vỉa hè', clue: 'Lối cho người đi bộ, nhưng quán xá và xe máy hay lấn chiếm.' },
  { w: 'DENDO', disp: 'Đèn đỏ', clue: 'Tín hiệu báo dừng, ai vượt là bị thổi phạt.' },
  { w: 'TAIXE', disp: 'Tài xế', clue: 'Người cầm lái xe khách, đưa cả nhà về quê dịp Tết.' },
  { w: 'PHUXE', disp: 'Phụ xe', clue: 'Người đứng ở cửa, gõ thành xe, hô tên bến cho khách.' },
  { w: 'XEHOI', disp: 'Xe hơi', clue: 'Bốn bánh có mái che, gia đình khá giả hay mua để đi xa.' },
  { w: 'AOLEN', disp: 'Áo len', clue: 'Mùa lạnh mẹ đan thật dày, mặc vào là ấm tận cổ.' },
  { w: 'AOTAM', disp: 'Áo tắm', clue: 'Đồ mặc khi xuống bơi, mang theo mỗi lần đi biển.' },
  { w: 'CAVAT', disp: 'Cà vạt', clue: 'Dải vải thắt trước cổ áo sơ mi của các chú đi họp.' },
  { w: 'DEPLE', disp: 'Dép lê', clue: 'Loại xỏ ngón kêu lẹp xẹp, đi dạo ngoài ngõ rất tiện.' },
  { w: 'AOGIO', disp: 'Áo gió', clue: 'Lớp mỏng khoác ngoài, che mưa phùn và chắn gió đầu mùa.' },
  { w: 'AOLUA', disp: 'Áo lụa', clue: 'Chất mềm mịn mát tay, hay may cho bà, cho mẹ.' },
  { w: 'MULEN', disp: 'Mũ len', clue: 'Đội trên đầu mùa đông, mẹ đan có cả quả bông trên chóp.' },
  { w: 'MUROM', disp: 'Mũ rơm', clue: 'Đội ra đồng che nắng, đan từ thân lúa khô.' },
  { w: 'DONGU', disp: 'Đồ ngủ', clue: 'Bộ rộng thoải mái mặc ở nhà, thường in hình thú nhỏ hoặc hoa.' },
  { w: 'DOBOI', disp: 'Đồ bơi', clue: 'Bộ co giãn mặc xuống nước, đi cùng kính và mũ.' },
  { w: 'COTAY', disp: 'Cổ tay', clue: 'Nơi đeo đồng hồ, bắt mạch và hay buộc dây chuyền.' },
  { w: 'MATCA', disp: 'Mắt cá', clue: 'Chỗ nhô lên hai bên cổ chân, hay bị trẹo khi bước hụt.' },
  { w: 'MOHOI', disp: 'Mồ hôi', clue: 'Giọt mặn lăn trên trán sau buổi đá bóng giữa trưa.' },
  { w: 'COBAP', disp: 'Cơ bắp', clue: 'Phần thịt săn chắc ở cánh tay mà người tập gym khoe.' },
  { w: 'MIMAT', disp: 'Mí mắt', clue: 'Nếp da khép lại khi chớp, nhắm vào là ngủ.' },
  { w: 'MALUM', disp: 'Má lúm', clue: 'Hai chỗ trũng nhỏ xinh hiện lên khi ai đó cười.' },
  { w: 'XAUHO', disp: 'Xấu hổ', clue: 'Mặt đỏ bừng khi bị nhắc chuyện ngượng giữa đám đông.' },
  { w: 'TUHAO', disp: 'Tự hào', clue: 'Ngẩng cao đầu khi con được nhận bằng khen.' },
  { w: 'CODON', disp: 'Cô đơn', clue: 'Một mình giữa phòng trọ vắng, đêm lặng nghe tiếng đồng hồ.' },
  { w: 'SIENG', disp: 'Siêng', clue: 'Chăm chỉ, dậy sớm làm việc, không để việc dồn lại.' },
  { w: 'RUTRE', disp: 'Rụt rè', clue: 'Đứng nép sau lưng mẹ, chào khách mà giọng nhỏ xíu.' },
  { w: 'NETNA', disp: 'Nết na', clue: 'Cô bé hiền lành, ăn nói lễ phép, được cả xóm khen.' },
  { w: 'ANCOM', disp: 'Ăn cơm', clue: 'Cả nhà quây quần bên mâm trưa, mẹ gọi vọng từ bếp.' },
  { w: 'ANTOI', disp: 'Ăn tối', clue: 'Bữa cuối ngày, ti vi mở nhỏ, cả nhà ngồi cùng.' },
  { w: 'DICHO', disp: 'Đi chợ', clue: 'Sáng sớm mẹ xách giỏ ra phố, mua rau cá cho cả ngày.' },
  { w: 'DIHOC', disp: 'Đi học', clue: 'Cặp trên vai, áo trắng, buổi sáng nào cũng vậy.' },
  { w: 'DINGU', disp: 'Đi ngủ', clue: 'Tắt đèn, kéo chăn, kết thúc một ngày dài.' },
  { w: 'DITAM', disp: 'Đi tắm', clue: 'Mệt nhoài về nhà, việc đầu tiên là xả nước ấm.' },
  { w: 'DIDAO', disp: 'Đi dạo', clue: 'Thong thả quanh hồ sau bữa tối, vừa bước vừa chuyện trò.' },
  { w: 'DILAC', disp: 'Đi lạc', clue: 'Mải ngắm phố xá đông người, quay lại không thấy ba mẹ đâu.' },
  { w: 'DITHI', disp: 'Đi thi', clue: 'Đêm trước ôn bài, sáng mai mang thẻ và hộp bút.' },
  { w: 'VEQUE', disp: 'Về quê', clue: 'Chuyến xe ngày cuối năm, ai cũng xách theo đủ thứ quà.' },
  { w: 'VENHA', disp: 'Về nhà', clue: 'Mở cổng, gọi một tiếng, mùi cơm đã thơm ngoài ngõ.' },
  { w: 'VEHUU', disp: 'Về hưu', clue: 'Nghỉ việc sau mấy chục năm, sáng nào cũng đi dưỡng sinh.' },
  { w: 'RADOI', disp: 'Ra đời', clue: 'Em bé cất tiếng khóc chào thế giới lần đầu tiên.' },
  { w: 'RAMAT', disp: 'Ra mắt', clue: 'Dẫn người yêu về nhà gặp bố mẹ, hồi hộp từng bước.' },
  { w: 'LENXE', disp: 'Lên xe', clue: 'Cửa mở, nhanh chân bước vào trước khi tài xế đóng.' },
  { w: 'LAMON', disp: 'Làm ơn', clue: 'Hai tiếng lịch sự thêm vào đầu câu khi nhờ giúp đỡ.' },
  { w: 'CAUCA', disp: 'Câu cá', clue: 'Ngồi bờ ao cả buổi chiều, mắt nhìn chằm chằm cái phao.' },
  { w: 'BATCA', disp: 'Bắt cá', clue: 'Lội xuống ruộng cạn nước, xách rổ vớt cá sau mùa gặt.' },
  { w: 'BACSI', disp: 'Bác sĩ', clue: 'Người mặc áo trắng, cầm ống nghe, khám bệnh rồi kê đơn thuốc.' },
  { w: 'THOHO', disp: 'Thợ hồ', clue: 'Người trộn vữa, xây tường, nắng trưa vẫn leo giàn giáo.' },
  { w: 'BODOI', disp: 'Bộ đội', clue: 'Người mặc quân phục xanh, giữ biên cương, về quê dịp phép.' },
  { w: 'HOASI', disp: 'Họa sĩ', clue: 'Cầm cọ phết màu lên toan, vẽ cả phố cổ Hà Nội.' },
  { w: 'THISI', disp: 'Thi sĩ', clue: 'Người làm thơ, ngồi bên cửa sổ đợi đúng vần.' },
  { w: 'NHASI', disp: 'Nha sĩ', clue: 'Khám răng, nhổ răng, hay dặn bạn nhớ đánh răng trước khi ngủ.' },
  { w: 'BAOVE', disp: 'Bảo vệ', clue: 'Ngồi gác cổng tòa nhà, giữ xe và chào mọi người ra vào.' },
  { w: 'LAIXE', disp: 'Lái xe', clue: 'Ngồi sau vô lăng, đưa hàng hóa và hành khách đi khắp nơi.' },
  { w: 'LAIDO', disp: 'Lái đò', clue: 'Người chèo đưa khách qua sông, cả đời gắn với bến nước.' },
  { w: 'ONGDO', disp: 'Ông đồ', clue: 'Ngồi bên phố ngày Tết, mài mực viết chữ thư pháp cho người xin.' },
  { w: 'COVUA', disp: 'Cờ vua', clue: 'Bàn đen trắng sáu mươi bốn ô, có hậu, mã, tượng, xe, chiếu nhau.' },
  { w: 'SANCO', disp: 'Sân cỏ', clue: 'Nơi hai đội đuổi theo quả bóng suốt chín mươi phút.' },
  { w: 'AQUAN', disp: 'Á quân', clue: 'Về nhì trong giải đấu, đứng sau nhà vô địch.' },
  { w: 'DOVAT', disp: 'Đô vật', clue: 'Người to khỏe quần nhau trên thảm, ôm ghì để hạ đối thủ.' },
  { w: 'THEDO', disp: 'Thẻ đỏ', clue: 'Trọng tài rút ra là cầu thủ phải rời sân ngay.' },
  { w: 'DUAXE', disp: 'Đua xe', clue: 'Rú ga lao vun vút trên đường đua, bánh bám sát khúc cua.' },
  { w: 'HATRU', disp: 'Hát ru', clue: 'Mẹ ngân nga ầu ơ bên võng, cho con say giấc.' },
  { w: 'CATRU', disp: 'Ca trù', clue: 'Lối hát cổ có đàn đáy và chầu trống, ngồi chiếu nghe êm.' },
  { w: 'VIDAM', disp: 'Ví dặm', clue: 'Điệu dân ca xứ Nghệ, giọng ngọt ngào bên bờ sông Lam.' },
  { w: 'DANCA', disp: 'Dân ca', clue: 'Điệu hát mộc mạc truyền miệng qua nhiều thế hệ.' },
  { w: 'LOICA', disp: 'Lời ca', clue: 'Phần chữ của bài hát, hiện từng dòng trên màn hình karaoke.' },
  { w: 'HOPCA', disp: 'Hợp ca', clue: 'Cả nhóm cùng hát bè, giọng hòa vào nhau.' },
  { w: 'DONCA', disp: 'Đơn ca', clue: 'Một giọng cất lên giữa sân khấu, không ai hát phụ.' },
  { w: 'MICRO', disp: 'Micro', clue: 'Cầm trên tay khi hát, rít lên nếu đưa gần loa.' },
  { w: 'GHITA', disp: 'Ghi ta', clue: 'Cây đàn sáu dây, gảy bên gốc phượng buổi liên hoan lớp.' },
  { w: 'MAMCO', disp: 'Mâm cỗ', clue: 'Khay tròn bày đủ món ngày giỗ, cả họ ngồi quanh.' },
  { w: 'PHACO', disp: 'Phá cỗ', clue: 'Mâm bánh, quả bày sẵn đêm Trung Thu, trẻ con chờ trăng lên mới được ăn.' },
  { w: 'SODUA', disp: 'Sọ Dừa', clue: 'Chàng trai trong truyện cổ, vẻ ngoài lạ nhưng cưới được cô út.' },
  { w: 'COTAM', disp: 'Cô Tấm', clue: 'Cô gái hiền trong truyện cổ, nhờ Bụt giúp mà đi dự hội.' },
  { w: 'GIOTO', disp: 'Giỗ Tổ', clue: 'Mùng mười tháng ba âm lịch, cả nước nhớ về các vua Hùng.' },
  { w: 'ONGBA', disp: 'Ông bà', clue: 'Thế hệ lớn tuổi trong nhà, hay cho cháu kẹo và kể chuyện xưa.' },
  { w: 'CHAME', disp: 'Cha mẹ', clue: 'Hai người sinh thành, dặn dò con mỗi sáng trước lúc đi.' },
  { w: 'ANHEM', disp: 'Anh em', clue: 'Cùng một nhà, tranh nhau chiếc ti vi rồi lại chia nhau cái bánh.' },
  { w: 'CAUMO', disp: 'Cậu mợ', clue: 'Cách gọi em trai của mẹ cùng vợ của người ấy.' },
  { w: 'BACON', disp: 'Bà con', clue: 'Họ hàng xa gần, đông đủ vào ngày giỗ.' },
  { w: 'LEVAT', disp: 'Lễ vật', clue: 'Hoa quả, xôi gà bày lên bàn thờ khi cúng.' },
  { w: 'MITOM', disp: 'Mì tôm', clue: 'Gói sợi vàng xoăn, đổ nước sôi chờ ba phút là xong bữa.' },
  { w: 'MIXAO', disp: 'Mì xào', clue: 'Sợi mì áp chảo cùng rau, thịt, trứng, bán ở quán ăn đêm.' },
  { w: 'BUNOC', disp: 'Bún ốc', clue: 'Nước chua nhẹ có cà chua, đậu rán và rau sống, hợp bữa chiều Hà Nội.' },
  { w: 'BUNCA', disp: 'Bún cá', clue: 'Nước dùng ngọt từ cá, hành ngò rắc đầy, nhiều tỉnh miền Bắc đều có.' },
  { w: 'PHOGA', disp: 'Phở gà', clue: 'Bát nước trong thơm gừng, thịt vàng, lá chanh thái sợi.' },
  { w: 'BOBIA', disp: 'Bò bía', clue: 'Cuốn mỏng nhân củ sắn, lạp xưởng, rau sống, chấm tương ngọt.' },
  { w: 'KHOBO', disp: 'Khô bò', clue: 'Sợi thịt tẩm gia vị phơi khô, nhai dai cay thơm với đu đủ.' },
  { w: 'TOIOT', disp: 'Tỏi ớt', clue: 'Hỗn hợp cay nồng giã nhuyễn, chấm món nào cũng ngon.' },
  { w: 'SUHAO', disp: 'Su hào', clue: 'Củ tròn xanh, bóp muối làm nộm hoặc nấu canh xương.' },
  { w: 'DAUDO', disp: 'Đậu đỏ', clue: 'Hạt nâu sẫm nấu chè, làm nhân bánh, ăn nóng mùa lạnh.' },
  { w: 'CUDAU', disp: 'Củ đậu', clue: 'Củ giòn mọng nước, gọt vỏ chấm muối tôm ăn rất mát.' },
  { w: 'CUSAN', disp: 'Củ sắn', clue: 'Củ dài vỏ nâu ruột trắng, nấu chè, luộc hay làm bột.' },
  { w: 'CUTOI', disp: 'Củ tỏi', clue: 'Củ tròn gồm nhiều tép, đập dập phi thơm khi xào rau.' },
  { w: 'NGHEU', disp: 'Nghêu', clue: 'Loài sò vỏ cứng sống ở bãi biển, hấp sả ăn nóng.' },
  { w: 'NGHEN', disp: 'Nghẹn', clue: 'Cổ như bị chặn lại vì xúc động, nói không thành tiếng.' },
  { w: 'NGHIN', disp: 'Nghìn', clue: 'Con số lớn gấp mười lần một trăm.' },
  { w: 'NHIEM', disp: 'Nhiễm', clue: 'Bị bệnh lây vào người, như dính phải vi khuẩn.' },
  { w: 'NHUAN', disp: 'Nhuận', clue: 'Năm có thêm một ngày hoặc một tháng, bốn năm mới có một lần.' },
  { w: 'QUYET', disp: 'Quyết', clue: 'Dứt khoát chọn một đường, không đổi ý nữa.' },
  { w: 'THOAN', disp: 'Thoăn', clue: 'Chữ đi cùng "thoắt", tả động tác nhanh nhẹn của đôi tay khéo.' },
  { w: 'TRACH', disp: 'Trách', clue: 'Nói lời nặng với ai vì họ làm sai, như mẹ với đứa con lười.' },
  { w: 'TRINH', disp: 'Trình', clue: 'Báo cáo, đưa ra cho người trên xem xét.' },
  { w: 'CHANG', disp: 'Chàng', clue: 'Cách gọi trai trẻ trong thơ truyện, đi đôi với "nàng".' },
  { w: 'CHENH', disp: 'Chênh', clue: 'Hơn kém nhau, như hai độ cao không bằng nhau.' },
  { w: 'CHICH', disp: 'Chích', clue: 'Mũi tiêm vào tay, trẻ con sợ phát khóc ở trạm y tế.' },
  { w: 'CHUAN', disp: 'Chuẩn', clue: 'Đúng mẫu, đúng mực, như "tiêu ..." của sản phẩm.' },
  { w: 'GIANH', disp: 'Giành', clue: 'Tranh cho được về mình, như đua nhau lấy giải nhất.' },
  { w: 'GIANG', disp: 'Giảng', clue: 'Thầy cô trình bày bài mới cho cả lớp hiểu.' },
  { w: 'KHUAT', disp: 'Khuất', clue: 'Bị che mất, không nhìn thấy, như bóng ai sau góc phố.' },
  { w: 'LALOT', disp: 'Lá lốt', clue: 'Cuốn thịt bò nướng thơm nức, ngon nhất khi chấm mắm nêm.' },
  { w: 'LATHU', disp: 'Lá thư', clue: 'Mảnh giấy gấp nhỏ gửi qua bưu điện, chờ mãi mới tới.' },
  { w: 'LABAI', disp: 'Lá bài', clue: 'Mảnh giấy cứng in số và hình, mỗi ván chia cho người chơi.' },
  { w: 'PHUSA', disp: 'Phù sa', clue: 'Lớp đất màu mỡ sông Hồng, sông Cửu Long bồi đắp mỗi mùa lũ.' },
  { w: 'DAONG', disp: 'Đá ong', clue: 'Loại đá xốp nâu đỏ lỗ chỗ, xây tường ở vùng trung du.' },
  { w: 'DAVOI', disp: 'Đá vôi', clue: 'Nung lên thành bột quét tường, núi loại này nhiều hang động đẹp.' },
  { w: 'DATDO', disp: 'Đất đỏ', clue: 'Màu của cao nguyên trồng cà phê, cao su, hồ tiêu.' },
  { w: 'MATHO', disp: 'Mặt hồ', clue: 'Phẳng lặng phản chiếu mây trời, sớm mai sương phủ.' },
  { w: 'RECAY', disp: 'Rễ cây', clue: 'Phần cắm sâu trong đất, hút nước nuôi cả tán lá.' },
  { w: 'VOCAY', disp: 'Vỏ cây', clue: 'Lớp ngoài sần sùi của thân gỗ, người ta hay khắc tên lên.' },
  { w: 'NUHOA', disp: 'Nụ hoa', clue: 'Búp nhỏ khép kín, chờ vài ngày nữa là nở rộ.' },
  { w: 'CAYCO', disp: 'Cây cỏ', clue: 'Thảm xanh quanh nhà, mưa xuống thì tươi, nắng gắt thì héo.' },
  { w: 'HOALA', disp: 'Hoa lá', clue: 'Màu xanh đỏ rực rỡ trong vườn, bày đầy góc ban công.' },
  { w: 'MUALU', disp: 'Mùa lũ', clue: 'Nước sông dâng cao, miền Tây sống theo con nước và bắt cá linh.' },
  { w: 'COTCO', disp: 'Cột cờ', clue: 'Nơi kéo lá quốc kỳ lên mỗi sáng thứ Hai chào đầu tuần.' },
  { w: 'OCVIT', disp: 'Ốc vít', clue: 'Đinh có ren xoắn, vặn chặt hai tấm ván lại với nhau.' },
  { w: 'TAUCA', disp: 'Tàu cá', clue: 'Ra khơi giữa đêm, trở về bến lúc rạng sáng, khoang đầy ắp.' },
  { w: 'EMAIL', disp: 'Email', clue: 'Thư gửi qua mạng, tới hộp thư trong vài giây.' },
  { w: 'ROBOT', disp: 'Robot', clue: 'Máy móc có tay có chân, làm theo lệnh, hay thấy trong phim.' },
  { w: 'RADIO', disp: 'Radio', clue: 'Hộp phát tiếng người nói từ xa, ông nội mở mỗi sáng nghe tin.' },
  { w: 'VIDEO', disp: 'Video', clue: 'Đoạn phim ngắn quay bằng điện thoại, đăng lên mạng cho mọi người xem.' },
  { w: 'MODEM', disp: 'Modem', clue: 'Hộp có đèn nhấp nháy ở góc nhà, hễ tắt là cả nhà mất mạng.' },
  { w: 'SALAD', disp: 'Salad', clue: 'Đĩa rau tươi trộn dầu giấm, món khai vị nhẹ nhàng.' },
  { w: 'SUSHI', disp: 'Sushi', clue: 'Cơm nắm giấm cuốn cá sống, đặc sản xứ Nhật.' },
  { w: 'DONUT', disp: 'Donut', clue: 'Bánh tròn có lỗ ở giữa, phủ đường hay sô cô la.' },
  { w: 'SNACK', disp: 'Snack', clue: 'Gói đồ ăn vặt giòn tan mang theo xem phim.' },
  { w: 'PANDA', disp: 'Panda', clue: 'Gấu đen trắng ăn tre, ôm tròn đáng yêu.' },
  { w: 'KOALA', disp: 'Koala', clue: 'Con thú xứ Úc ôm cây bạch đàn ngủ gần cả ngày.' },
  { w: 'ZEBRA', disp: 'Zebra', clue: 'Con ngựa vằn đen trắng ở thảo nguyên châu Phi.' },
  { w: 'DISCO', disp: 'Disco', clue: 'Nhạc dập mạnh, đèn quay lấp lánh, nhảy cùng cả nhóm cuối tuần.' },
  { w: 'OPERA', disp: 'Opera', clue: 'Vở diễn hát trọn vẹn không nói, hay diễn ở Nhà hát Lớn Hà Nội.' },
  { w: 'PIANO', disp: 'Piano', clue: 'Cây đàn có phím đen trắng, cô bé ngồi tập mỗi chiều.' },
  { w: 'COMBO', disp: 'Combo', clue: 'Gói vài món bán chung với giá rẻ hơn, như nước kèm bánh.' },
  { w: 'ALBUM', disp: 'Album', clue: 'Quyển đựng ảnh gia đình, lật từng trang thấy tuổi thơ.' },
  { w: 'CACAO', disp: 'Cacao', clue: 'Hạt đắng xay thành bột làm sô cô la.' },
  { w: 'LATTE', disp: 'Latte', clue: 'Cà phê pha nhiều sữa nóng có lớp bọt mịn, quán nào cũng bán.' },
  { w: 'PIZZA', disp: 'Pizza', clue: 'Đế bột tròn phủ phô mai kéo sợi, cắt thành từng miếng tam giác.' },
  { w: 'PASTA', disp: 'Pasta', clue: 'Sợi bột nhập từ Ý, trộn sốt cà chua ăn với phô mai bào.' },
  { w: 'RAICA', disp: 'Rái cá', clue: 'Thú bơi lội giỏi, thích chơi trượt dốc bùn, ăn cá.' },
  { w: 'SANHO', disp: 'San hô', clue: 'Dưới đáy biển, kết thành rạn nhiều màu, là nhà của bầy cá nhỏ.' },
  { w: 'BOCAP', disp: 'Bọ cạp', clue: 'Có đôi càng và chiếc đuôi cong mang nọc độc, sống ở sa mạc.' },
  { w: 'BORUA', disp: 'Bọ rùa', clue: 'Côn trùng tròn vỏ đỏ chấm đen, đậu trên lá, người ta bảo mang lại may mắn.' },
  { w: 'TAOTA', disp: 'Táo ta', clue: 'Quả nhỏ vỏ xanh giòn, chấm muối ớt, cắn giòn tan.' },
  { w: 'QUANA', disp: 'Quả na', clue: 'Vỏ xanh nhiều mắt, thịt trắng ngọt dẻo, nhiều hạt đen.' },
  { w: 'QUABO', disp: 'Quả bơ', clue: 'Vỏ sần thịt béo xanh, xay sinh tố hoặc ăn với sữa đặc.' },
  { w: 'CADAO', disp: 'Ca dao', clue: 'Lời thơ mộc mạc truyền miệng, như "Công cha như núi Thái Sơn".' },
  { w: 'CABON', disp: 'Cá bơn', clue: 'Cá dẹt nằm sát đáy biển, hai mắt cùng nằm về một bên.' },
  { w: 'CANOC', disp: 'Cá nóc', clue: 'Phồng bụng tròn khi sợ, thịt có độc, đầu bếp phải được cấp phép.' },
  { w: 'GANOI', disp: 'Gà nòi', clue: 'Giống chọi chân cao mỏ cứng, hay nuôi ở các làng quê.' },
  { w: 'VITCO', disp: 'Vịt cỏ', clue: 'Đàn chạy đồng ăn lúa rơi và tép, thịt thơm, trứng nhiều.' },
  { w: 'CHOTA', disp: 'Chó ta', clue: 'Giống lông vàng nuôi giữ nhà ở quê, thông minh, trung thành.' },
  { w: 'AOYEM', disp: 'Áo yếm', clue: 'Mảnh vải che ngực quen thuộc của bà, của cô gái ngày xưa.' },
  { w: 'AOTOI', disp: 'Áo tơi', clue: 'Đan bằng lá, nông dân mặc ra đồng khi mưa.' },
  { w: 'AONAU', disp: 'Áo nâu', clue: 'Màu áo thường thấy của người nông dân ngày xưa.' },
  { w: 'CAYMO', disp: 'Cây mơ', clue: 'Hoa trắng nở đón xuân, quả chua ngâm đường mùa hè.' },
  { w: 'CAYOT', disp: 'Cây ớt', clue: 'Bụi nhỏ ở góc vườn, quả đỏ chín cay xé lưỡi.' },
  { w: 'CONMA', disp: 'Con ma', clue: 'Thứ khiến bọn trẻ sợ khi kể chuyện đêm khuya.' },
  { w: 'CONDE', disp: 'Con dê', clue: 'Có râu cằm, kêu be be, hay gặm cỏ ven đê.' },
  { w: 'CONGA', disp: 'Con gà', clue: 'Gáy ò ó o mỗi sáng đánh thức cả xóm.' },
  { w: 'CONCA', disp: 'Con cá', clue: 'Sống dưới nước, thở bằng mang, vẫy đuôi bơi lội.' },
  { w: 'HOALY', disp: 'Hoa ly', clue: 'Bông trắng thơm ngát, bán nhiều dịp Tết, nở từng cánh lớn.' },
  { w: 'NHALA', disp: 'Nhà lá', clue: 'Mái lợp rạ ở quê nghèo ngày xưa, mùa mưa dột.' },
  { w: 'NHAXE', disp: 'Nhà xe', clue: 'Chỗ che mái để dựng xe máy ở khu tập thể.' },
  { w: 'LUAMI', disp: 'Lúa mì', clue: 'Hạt vàng nghiền thành bột nướng bánh, mọc ở xứ lạnh.' },
  { w: 'THOMO', disp: 'Thợ mỏ', clue: 'Người xuống hầm sâu lấy than, đội đèn trên mũ.' },
  { w: 'BANOI', disp: 'Bà nội', clue: 'Mẹ của bố, tay gầy nấu cơm cho cháu.' },
  { w: 'COCHU', disp: 'Cô chú', clue: 'Cách gọi chung em của bố, cả gái lẫn trai.' },
  { w: 'ANHRE', disp: 'Anh rể', clue: 'Chồng của chị gái, hay ngồi cạnh bố nhâm nhi trà ngày Tết.' },
  { w: 'EMGAI', disp: 'Em gái', clue: 'Cô bé sinh sau mình, cùng cha cùng mẹ, đi đâu cũng đòi theo.' },
  { w: 'MECON', disp: 'Mẹ con', clue: 'Hai người nối nhau bằng sợi dây máu thịt, người lớn bế người nhỏ.' },
  { w: 'BANLA', disp: 'Bàn là', clue: 'Dụng cụ nóng, làm phẳng nếp nhăn áo sơ mi.' },
  { w: 'BANAN', disp: 'Bàn ăn', clue: 'Mặt phẳng chung cả nhà quây quần mỗi bữa cơm.' },
  { w: 'BANCO', disp: 'Bàn cờ', clue: 'Mặt kẻ ô, hai bên di chuyển quân xe, mã, tốt.' },
  { w: 'XOIDO', disp: 'Xôi đỗ', clue: 'Nếp trộn đỗ xanh nấu chín, đóng gói nóng hổi bán sớm.' },
  { w: 'TOMSU', disp: 'Tôm sú', clue: 'Loài tôm biển vỏ sọc đen, luộc hay nướng, nuôi nhiều ở Cà Mau.' },
  { w: 'CHEME', disp: 'Chè mè', clue: 'Món ngọt đen sền sệt từ hạt vừng, nấu nóng ăn mùa lạnh.' },
  { w: 'LAUCA', disp: 'Lẩu cá', clue: 'Nồi nước nóng sôi giữa bàn, cả nhóm nhúng cá, rau và bún.' },
  { w: 'LAUME', disp: 'Lẩu mẻ', clue: 'Nồi nước chua từ cơm lên men, nhúng cá lăng với rau tươi.' },
  { w: 'DUALE', disp: 'Dưa lê', clue: 'Quả vàng thơm ngọt, cắt lát bày đĩa tráng miệng.' },
  { w: 'DUACA', disp: 'Dưa cà', clue: 'Món muối chua giòn, ăn kèm cháo và thịt kho ngày Tết.' },
  { w: 'GOIGA', disp: 'Gỏi gà', clue: 'Thịt xé trộn bắp cải, hành tây và rau răm, chua ngọt.' },
  { w: 'BATSU', disp: 'Bát sứ', clue: 'Đồ đựng cơm màu trắng xanh, hay đặt trên mâm cỗ.' },
  { w: 'MAIAM', disp: 'Mái ấm', clue: 'Chốn trú mưa nắng, nơi ai cũng mong trở về mỗi tối.' },
  { w: 'SANGA', disp: 'Sân ga', clue: 'Khoảng bê tông dọc đường ray, nơi người chờ tàu đứng.' },
  { w: 'NUIDA', disp: 'Núi đá', clue: 'Khối đá lớn nhô cao, leo lên phải bám chắc từng khe.' },
  { w: 'MAYMU', disp: 'Mây mù', clue: 'Lớp trắng phủ đỉnh núi buổi sáng, đi trong đó thấy ẩm.' },
  { w: 'MUATO', disp: 'Mưa to', clue: 'Trời đổ nước ào ào, phố ngập, chạy vội vào quán trú.' },
  { w: 'KHIEU', disp: 'Khiếu', clue: 'Tài năng bẩm sinh về hát, vẽ hay thể thao, như "năng ...".' },
  { w: 'HOANH', disp: 'Hoành', clue: 'Chữ đi trước "tráng", nghĩa là rất lớn, rất đẹp mắt.' },
  { w: 'LOANG', disp: 'Loạng', clue: 'Đi không vững, nghiêng bên này bên kia như người say.' },
  { w: 'NGOAN', disp: 'Ngoan', clue: 'Biết nghe lời bố mẹ, được cô giáo khen, bé nào cũng được dặn thế.' },
  { w: 'XUYEN', disp: 'Xuyên', clue: 'Chui qua từ bên này sang bên kia, như đường hầm ... núi.' },
  { w: 'PHIEU', disp: 'Phiếu', clue: 'Mảnh giấy nhỏ ghi quyền lợi, như "... bầu" hay "... giảm giá".' },
  { w: 'PHANG', disp: 'Phẳng', clue: 'Không gồ ghề, như mặt bàn hay tờ giấy trải ra.' },
  { w: 'BIENG', disp: 'Biếng', clue: 'Hay đi đôi với "lười", chỉ người không muốn làm gì.' },
  { w: 'DUYET', disp: 'Duyệt', clue: 'Cấp trên xem xét rồi đồng ý, như đơn xin nghỉ phép được ...' },
  { w: 'DIMUA', disp: 'Đi mưa', clue: 'Không áo che, không ô, cứ thế bước giữa trời ào ào.' },
  { w: 'DINHO', disp: 'Đi nhờ', clue: 'Xin ngồi ké xe người quen, đỡ phải tự lái.' },
  { w: 'RASAN', disp: 'Ra sân', clue: 'Bước ra khoảng đất trước nhà, đá bóng hay phơi nắng.' },
  { w: 'RAPHO', disp: 'Ra phố', clue: 'Mặc áo đẹp rời xóm nhỏ, đi dạo giữa chốn đông người.' },
  { w: 'ANTET', disp: 'Ăn Tết', clue: 'Đón năm mới bằng bánh chưng, dưa hành, mâm cỗ.' },
  { w: 'ANKEM', disp: 'Ăn kem', clue: 'Mùa hè trẻ con tụ ở cổng, liếm cây mát lạnh tan chảy.' },
  { w: 'ANHOI', disp: 'Ăn hỏi', clue: 'Lễ nhà trai mang trầu cau, quả cưới sang nhà gái.' },
  { w: 'MUAVE', disp: 'Mua vé', clue: 'Xếp hàng trước quầy để lấy tấm giấy lên tàu hay vào rạp.' },
  { w: 'HOCVE', disp: 'Học vẽ', clue: 'Cầm bút chì phác nét đầu tiên trong lớp mỹ thuật.' },
  { w: 'HOCHE', disp: 'Học hè', clue: 'Lớp thêm trong dịp nghỉ, học sinh vẫn đi dù ve kêu.' },
  { w: 'DANGA', disp: 'Đàn gà', clue: 'Mẹ dẫn bầy con kêu chiếp chiếp đi kiếm mồi quanh sân.' },
  { w: 'BAIDA', disp: 'Bãi đá', clue: 'Dải đá lởm chởm ven biển, sóng đập tung bọt trắng.' },
  { w: 'BAICO', disp: 'Bãi cỏ', clue: 'Mảng xanh trải rộng trong công viên, trẻ con lăn lộn thả diều.' },
  { w: 'BAIXE', disp: 'Bãi xe', clue: 'Khu có người trông, mua vé gửi xe máy ở khu chợ.' },
  { w: 'CHOCA', disp: 'Chợ cá', clue: 'Sớm tinh mơ ồn ào, cá tươi nằm trong chậu nước ven bến.' },
  { w: 'CAUGO', disp: 'Cầu gỗ', clue: 'Lối bắc qua con suối, bước lên kêu cọt kẹt từng tấm ván.' },
  { w: 'HOBOI', disp: 'Hồ bơi', clue: 'Bể nước xây cho người tập lội, thành xanh, đáy lát gạch.' },
  { w: 'NHAAN', disp: 'Nhà ăn', clue: 'Căn phòng lớn của trường hay công ty, giờ trưa người cầm khay xếp hàng đông nghịt.' },
  { w: 'NHAIN', disp: 'Nhà in', clue: 'Nơi máy chạy rì rầm, biến bản thảo thành quyển sách giấy.' },
  { w: 'LOREN', disp: 'Lò rèn', clue: 'Nơi than hồng cháy rực, người thợ đập búa làm ra lưỡi dao.' },
  { w: 'TOROI', disp: 'Tờ rơi', clue: 'Mảnh giấy quảng cáo ai đó nhét vào tay khi bạn qua ngã tư.' },
  { w: 'TOBAO', disp: 'Tờ báo', clue: 'Giấy in tin tức hằng ngày, ông cụ đọc bên tách trà sáng.' },
  { w: 'SOTAY', disp: 'Sổ tay', clue: 'Quyển nhỏ bỏ túi ghi lịch hẹn, số điện thoại, việc cần nhớ.' },
  { w: 'SOGAO', disp: 'Sổ gạo', clue: 'Quyển bìa nhỏ thời bao cấp, mang đi mua lương thực.' },
  { w: 'GIOXE', disp: 'Giỏ xe', clue: 'Cái rổ gắn trước đầu xe đạp để bỏ cặp hoặc rau.' },
  { w: 'ROTRE', disp: 'Rổ tre', clue: 'Đồ đan thưa, rửa rau xong úp lên cho ráo nước.' },
  { w: 'GOIBO', disp: 'Gỏi bò', clue: 'Thịt bò thái mỏng trộn rau răm, chua ngọt, ăn cùng bánh phồng.' },
  { w: 'LAUGA', disp: 'Lẩu gà', clue: 'Nồi nước thơm lá é, nhúng thịt và nấm, nóng hổi ngày se lạnh.' },
  { w: 'BUPBE', disp: 'Búp bê', clue: 'Món đồ chơi hình em bé, bé gái bế ru và thay áo mỗi tối.' },
  { w: 'BANBI', disp: 'Bắn bi', clue: 'Búng viên tròn thủy tinh trúng viên khác, trò chơi vỉa hè.' },
  { w: 'MATNA', disp: 'Mặt nạ', clue: 'Thứ đeo che mặt trong hội hóa trang và đêm Trung Thu.' },
  { w: 'LYTRA', disp: 'Ly trà', clue: 'Đồ thủy tinh nhỏ đựng nước hãm từ lá búp, mời khách bên bàn cờ.' },
];

// Everyday 5-letter English words (some Vietnam-flavoured); union of two curated sets
const WORDS_EN = [
  { w: 'APPLE', disp: 'Apple', clue: 'Crisp orchard fruit often baked into pies or pressed into cider.' },
  { w: 'BREAD', disp: 'Bread', clue: 'Warm bakery staple sliced for toast and sandwiches.' },
  { w: 'CLOUD', disp: 'Cloud', clue: 'Soft white vapor drifting slowly across a bright blue sky.' },
  { w: 'RIVER', disp: 'River', clue: 'Flowing ribbon of fresh water winding from hills to the sea.' },
  { w: 'MUSIC', disp: 'Music', clue: 'Harmony of melody and rhythm played on instruments or sung.' },
  { w: 'PIANO', disp: 'Piano', clue: 'Classic wooden instrument with eighty-eight black and white keys.' },
  { w: 'TRAIN', disp: 'Train', clue: 'Long line of rail cars gliding smoothly along steel tracks.' },
  { w: 'BEACH', disp: 'Beach', clue: 'Sandy shoreline where ocean waves roll in under the sun.' },
  { w: 'OCEAN', disp: 'Ocean', clue: 'Vast salty expanse covering more than two-thirds of Earth.' },
  { w: 'CHAIR', disp: 'Chair', clue: 'Four-legged seat pulled up to a desk or dining table.' },
  { w: 'TABLE', disp: 'Table', clue: 'Flat wooden surface where family gathers to share a meal.' },
  { w: 'PLANT', disp: 'Plant', clue: 'Green leafy companion potted by a sunny window.' },
  { w: 'LIGHT', disp: 'Light', clue: 'Warm glow from a morning window or a cozy reading lamp.' },
  { w: 'SMILE', disp: 'Smile', clue: 'Warm expression shared with friends when you are happy.' },
  { w: 'HEART', disp: 'Heart', clue: 'Steady beating center of life and universal symbol of care.' },
  { w: 'DREAM', disp: 'Dream', clue: 'Imaginative story that unfolds while you are fast asleep.' },
  { w: 'STORM', disp: 'Storm', clue: 'Rolling thunder, gusty wind, and heavy summer rain.' },
  { w: 'STONE', disp: 'Stone', clue: 'Smooth river pebble or sturdy rock used for garden paths.' },
  { w: 'FLAME', disp: 'Flame', clue: 'Flickering orange tongue of warmth atop a birthday candle.' },
  { w: 'SPICE', disp: 'Spice', clue: 'Fragrant cinnamon, pepper, or clove that wakes up a recipe.' },
  { w: 'HONEY', disp: 'Honey', clue: 'Golden sweet nectar gathered from blossoms by busy bees.' },
  { w: 'LEMON', disp: 'Lemon', clue: 'Bright yellow citrus fruit squeezed into iced tea.' },
  { w: 'MANGO', disp: 'Mango', clue: 'Juicy tropical fruit with sunny orange flesh and a flat pit.' },
  { w: 'PEACH', disp: 'Peach', clue: 'Velvety summer stone fruit with sweet fragrant juice.' },
  { w: 'GRAPE', disp: 'Grape', clue: 'Small round fruit growing in clusters on sunny vines.' },
  { w: 'OLIVE', disp: 'Olive', clue: 'Savory Mediterranean fruit pressed into rich cooking oil.' },
  { w: 'PASTA', disp: 'Pasta', clue: 'Italian comfort dish boiled and tossed with tomato or herb sauce.' },
  { w: 'PIZZA', disp: 'Pizza', clue: 'Crisp baked flatbread topped with melted cheese and sauce.' },
  { w: 'SUGAR', disp: 'Sugar', clue: 'Sweet crystalline pantry staple stirred into coffee and cakes.' },
  { w: 'CREAM', disp: 'Cream', clue: 'Rich dairy topping whipped fluffy for desserts and berries.' },
  { w: 'PAPER', disp: 'Paper', clue: 'Crisp folded sheet used for letters, notebooks, and origami.' },
  { w: 'CLOCK', disp: 'Clock', clue: 'Ticking timepiece with hands that mark each passing hour.' },
  { w: 'WHEEL', disp: 'Wheel', clue: 'Round spoked invention that keeps bicycles and carts rolling.' },
  { w: 'HOUSE', disp: 'House', clue: 'Cozy roofed shelter with rooms, windows, and a front door.' },
  { w: 'WATER', disp: 'Water', clue: 'Clear refreshing drink essential for every living thing.' },
  { w: 'EARTH', disp: 'Earth', clue: 'Our blue-and-green home planet orbiting the sun.' },
  { w: 'TIGER', disp: 'Tiger', clue: 'Striped orange big cat roaming silently through Asian forests.' },
  { w: 'WHALE', disp: 'Whale', clue: 'Gentle giant of the deep sea known for haunting songs.' },
  { w: 'EAGLE', disp: 'Eagle', clue: 'Sharp-eyed bird of prey soaring high on wide wings.' },
  { w: 'PANDA', disp: 'Panda', clue: 'Black-and-white bear that happily munches on bamboo shoots.' },
  { w: 'ZEBRA', disp: 'Zebra', clue: 'African savanna grazer wearing bold black-and-white stripes.' },
  { w: 'LOTUS', disp: 'Lotus', clue: 'Serene pink-and-white blossom rising cleanly from still pond water.' },
  { w: 'TULIP', disp: 'Tulip', clue: 'Cup-shaped spring flower blooming in bright Dutch fields.' },
  { w: 'MAPLE', disp: 'Maple', clue: 'Autumn tree prized for fiery red leaves and sweet syrup.' },
  { w: 'CEDAR', disp: 'Cedar', clue: 'Fragrant evergreen timber used for chests and mountain cabins.' },
  { w: 'PEARL', disp: 'Pearl', clue: 'Lustrous white gem formed gently inside an ocean oyster.' },
  { w: 'AMBER', disp: 'Amber', clue: 'Warm honey-gold fossilized tree resin polished into beads.' },
  { w: 'CORAL', disp: 'Coral', clue: 'Colorful reef-building marine life sheltering tropical fish.' },
  { w: 'PADDY', disp: 'Paddy', clue: 'A flooded field where rice grows.' },
  { w: 'BASIL', disp: 'Basil', clue: 'Green herb that tops a hot bowl of pho.' },
  { w: 'CHILI', disp: 'Chili', clue: 'Small red pepper that sets your mouth on fire.' },
  { w: 'TOAST', disp: 'Toast', clue: 'Bread browned until crisp and golden, served with butter.' },
  { w: 'SALAD', disp: 'Salad', clue: 'Cold bowl of mixed greens and vegetables.' },
  { w: 'LUNCH', disp: 'Lunch', clue: 'Midday meal, eaten between breakfast and dinner.' },
  { w: 'DANCE', disp: 'Dance', clue: 'Move to the beat, alone or with a partner.' },
  { w: 'PARTY', disp: 'Party', clue: 'Birthday gathering with cake and friends.' },
  { w: 'GREEN', disp: 'Green', clue: 'The color of fresh leaves and grass.' },
  { w: 'HORSE', disp: 'Horse', clue: 'Animal you ride that gallops and neighs.' },
  { w: 'SNAKE', disp: 'Snake', clue: 'Long slithering reptile with no legs.' },
  { w: 'MOUSE', disp: 'Mouse', clue: 'Tiny rodent that squeaks and loves cheese.' },
  { w: 'PLANE', disp: 'Plane', clue: 'Machine with wings that flies you across the world.' },
  { w: 'PHONE', disp: 'Phone', clue: 'Pocket device for calls, texts and photos.' },
  { w: 'BOOKS', disp: 'Books', clue: 'Bound pages on a library shelf.' },
  { w: 'FRUIT', disp: 'Fruit', clue: 'Sweet, juicy snack that grows on trees.' },
  { w: 'SWEET', disp: 'Sweet', clue: 'The taste of candy, ice cream and cake.' },
  { w: 'NIGHT', disp: 'Night', clue: 'When the moon rises and people go to sleep.' },
  { w: 'SHELL', disp: 'Shell', clue: 'Hard coat of a snail, crab or egg.' },
  { w: 'SHEEP', disp: 'Sheep', clue: 'Woolly farm animal that says baa and gets sheared in spring.' },
  { w: 'GOOSE', disp: 'Goose', clue: 'Large white bird that honks and flies south in a V.' },
  { w: 'ROBIN', disp: 'Robin', clue: 'Small red-breasted songbird that hops across spring lawns.' },
  { w: 'OTTER', disp: 'Otter', clue: 'Playful river swimmer that cracks shells on its belly.' },
  { w: 'KOALA', disp: 'Koala', clue: 'Sleepy eucalyptus muncher from Australia, not a true bear.' },
  { w: 'LLAMA', disp: 'Llama', clue: 'Fluffy Andean pack animal known for spitting when annoyed.' },
  { w: 'MOOSE', disp: 'Moose', clue: 'Giant antlered deer of northern forests and lakes.' },
  { w: 'CAMEL', disp: 'Camel', clue: 'Desert traveler that stores fat in one or two humps.' },
  { w: 'HIPPO', disp: 'Hippo', clue: 'Huge river grazer that spends the day half-submerged.' },
  { w: 'RHINO', disp: 'Rhino', clue: 'Thick-skinned giant with a horn on its nose.' },
  { w: 'LEMUR', disp: 'Lemur', clue: 'Ring-tailed primate that lives only on Madagascar.' },
  { w: 'GECKO', disp: 'Gecko', clue: 'Little lizard that sticks to walls and chirps at night.' },
  { w: 'COBRA', disp: 'Cobra', clue: 'Snake that spreads a hood and sways to a charmer.' },
  { w: 'VIPER', disp: 'Viper', clue: 'Venomous snake with long fangs and a triangular head.' },
  { w: 'TROUT', disp: 'Trout', clue: 'Speckled freshwater fish that leaps up mountain streams.' },
  { w: 'SHARK', disp: 'Shark', clue: 'Sea predator whose fin cuts the surface like a blade.' },
  { w: 'SQUID', disp: 'Squid', clue: 'Ten-armed sea creature that squirts dark ink.' },
  { w: 'PRAWN', disp: 'Prawn', clue: 'Large shrimp grilled with garlic at beach restaurants.' },
  { w: 'SNAIL', disp: 'Snail', clue: 'Slow garden crawler carrying a spiral home on its back.' },
  { w: 'HYENA', disp: 'Hyena', clue: 'Spotted African scavenger famous for a cackling laugh.' },
  { w: 'BISON', disp: 'Bison', clue: 'Shaggy beast of the prairie, once roaming in vast herds.' },
  { w: 'CHICK', disp: 'Chick', clue: 'Fluffy yellow baby bird fresh out of the egg.' },
  { w: 'QUAIL', disp: 'Quail', clue: 'Plump little game bird whose tiny speckled eggs are boiled.' },
  { w: 'STORK', disp: 'Stork', clue: 'Long-legged white bird said to deliver babies.' },
  { w: 'HERON', disp: 'Heron', clue: 'Tall gray wader standing perfectly still in shallow water.' },
  { w: 'EGRET', disp: 'Egret', clue: 'Slim white wading bird often seen in rice fields.' },
  { w: 'CRANE', disp: 'Crane', clue: 'Elegant long-necked bird, or a machine lifting steel beams.' },
  { w: 'FINCH', disp: 'Finch', clue: 'Tiny seed-eating songbird with a short sturdy beak.' },
  { w: 'RAVEN', disp: 'Raven', clue: 'Large black bird with a deep croak and a clever mind.' },
  { w: 'MACAW', disp: 'Macaw', clue: 'Bright long-tailed parrot from tropical rainforests.' },
  { w: 'PUPPY', disp: 'Puppy', clue: 'Playful young dog that chews slippers and wags its tail.' },
  { w: 'DAISY', disp: 'Daisy', clue: 'White-petaled lawn flower with a sunny yellow center.' },
  { w: 'LILAC', disp: 'Lilac', clue: 'Fragrant purple spring blossom in clustered sprays.' },
  { w: 'GRASS', disp: 'Grass', clue: 'Green blades covering lawns, fields, and cow pastures.' },
  { w: 'BLOOM', disp: 'Bloom', clue: 'To burst open into flower when spring arrives.' },
  { w: 'PETAL', disp: 'Petal', clue: 'Soft colorful leaf of a flower that drifts to the ground.' },
  { w: 'ROOTS', disp: 'Roots', clue: 'Underground parts that anchor a tree and drink water.' },
  { w: 'SEEDS', disp: 'Seeds', clue: 'Tiny beginnings planted in soil to grow into crops.' },
  { w: 'FIELD', disp: 'Field', clue: 'Open land of crops or grass where farmers work.' },
  { w: 'CLIFF', disp: 'Cliff', clue: 'Steep rock face dropping to the sea.' },
  { w: 'RIDGE', disp: 'Ridge', clue: 'Long narrow crest connecting mountain peaks.' },
  { w: 'SLOPE', disp: 'Slope', clue: 'Hillside you can ski down or climb up.' },
  { w: 'FROST', disp: 'Frost', clue: 'Thin white ice crystals coating windows on cold mornings.' },
  { w: 'SNOWY', disp: 'Snowy', clue: 'Covered in white flakes, like a rooftop in January.' },
  { w: 'MISTY', disp: 'Misty', clue: 'Veiled in light fog, like hills at dawn.' },
  { w: 'FOGGY', disp: 'Foggy', clue: 'So thick with low cloud that you cannot see the road.' },
  { w: 'FLOOD', disp: 'Flood', clue: 'Rising water that spills over riverbanks into streets.' },
  { w: 'DELTA', disp: 'Delta', clue: 'Fan-shaped land where a great river meets the sea.' },
  { w: 'CREEK', disp: 'Creek', clue: 'Small stream where kids hunt for tadpoles.' },
  { w: 'BROOK', disp: 'Brook', clue: 'Gentle little stream babbling over smooth stones.' },
  { w: 'SUNNY', disp: 'Sunny', clue: 'Bright with warm rays and not a cloud in sight.' },
  { w: 'RAINY', disp: 'Rainy', clue: 'Gray and wet, perfect for umbrellas and puddles.' },
  { w: 'WINDY', disp: 'Windy', clue: 'Blowing hard enough to fly a kite or lose a hat.' },
  { w: 'CYCLO', disp: 'Cyclo', clue: 'Three-wheeled pedicab pedaled slowly through old Hanoi streets.' },
  { w: 'FERRY', disp: 'Ferry', clue: 'Boat carrying people and motorbikes across the Mekong.' },
  { w: 'KARST', disp: 'Karst', clue: 'Limestone landscape of towers and caves, like Ha Long Bay.' },
  { w: 'CANDY', disp: 'Candy', clue: 'Sweet wrapped treat kids beg for at the store.' },
  { w: 'BAGEL', disp: 'Bagel', clue: 'Chewy ring-shaped bread often topped with cream cheese.' },
  { w: 'SALSA', disp: 'Salsa', clue: 'Chunky tomato dip served with crisp tortilla chips.' },
  { w: 'CURRY', disp: 'Curry', clue: 'Spicy stew of coconut milk and spices poured over rice.' },
  { w: 'SUSHI', disp: 'Sushi', clue: 'Vinegared rice rolled with raw fish and seaweed.' },
  { w: 'BEANS', disp: 'Beans', clue: 'Small protein-rich seeds simmered in soups and stews.' },
  { w: 'PEARS', disp: 'Pears', clue: 'Sweet bell-shaped fruits with soft green skin.' },
  { w: 'BERRY', disp: 'Berry', clue: 'Tiny juicy fruit like a strawberry or blueberry.' },
  { w: 'MELON', disp: 'Melon', clue: 'Large juicy summer fruit cut into green or orange wedges.' },
  { w: 'GUAVA', disp: 'Guava', clue: 'Tropical fruit with pink flesh and a strong sweet scent.' },
  { w: 'LIMES', disp: 'Limes', clue: 'Small green citrus squeezed over tacos and noodle soup.' },
  { w: 'ONION', disp: 'Onion', clue: 'Layered bulb that makes your eyes water when chopped.' },
  { w: 'STEAK', disp: 'Steak', clue: 'Thick slab of beef seared on a hot grill.' },
  { w: 'BACON', disp: 'Bacon', clue: 'Crispy salty strips sizzling beside morning eggs.' },
  { w: 'SAUCE', disp: 'Sauce', clue: 'Thick liquid poured over pasta or dipped with fries.' },
  { w: 'BROTH', disp: 'Broth', clue: 'Clear savory liquid simmered from bones and herbs.' },
  { w: 'FRIES', disp: 'Fries', clue: 'Golden potato sticks served hot with ketchup.' },
  { w: 'JUICE', disp: 'Juice', clue: 'Fresh drink squeezed from oranges or apples.' },
  { w: 'COCOA', disp: 'Cocoa', clue: 'Hot chocolate drink that warms cold hands in winter.' },
  { w: 'PUNCH', disp: 'Punch', clue: 'Fruity party drink served from a big bowl.' },
  { w: 'THYME', disp: 'Thyme', clue: 'Tiny-leafed herb that flavors roast chicken and soups.' },
  { w: 'SYRUP', disp: 'Syrup', clue: 'Thick sweet liquid poured over pancakes.' },
  { w: 'JELLY', disp: 'Jelly', clue: 'Wobbly fruit-flavored dessert, or a spread for toast.' },
  { w: 'SCONE', disp: 'Scone', clue: 'Crumbly baked treat served with cream and jam.' },
  { w: 'DONUT', disp: 'Donut', clue: 'Ring-shaped fried pastry glazed with sugar.' },
  { w: 'GRAVY', disp: 'Gravy', clue: 'Savory sauce poured over roast and mashed potatoes.' },
  { w: 'CREPE', disp: 'Crepe', clue: 'Paper-thin French pancake folded around sweet fillings.' },
  { w: 'LATTE', disp: 'Latte', clue: 'Espresso topped with plenty of steamed milk.' },
  { w: 'MOCHA', disp: 'Mocha', clue: 'Coffee blended with chocolate and milk.' },
  { w: 'BRUSH', disp: 'Brush', clue: 'Tool with bristles for painting, sweeping, or untangling hair.' },
  { w: 'BROOM', disp: 'Broom', clue: 'Long-handled tool for sweeping floors.' },
  { w: 'SPOON', disp: 'Spoon', clue: 'Utensil with a shallow bowl for soup and cereal.' },
  { w: 'KNIFE', disp: 'Knife', clue: 'Sharp blade used to slice vegetables and bread.' },
  { w: 'PLATE', disp: 'Plate', clue: 'Flat round dish where your dinner is served.' },
  { w: 'GLASS', disp: 'Glass', clue: 'Clear container for water, or what a window is made of.' },
  { w: 'STOVE', disp: 'Stove', clue: 'Kitchen appliance with burners for cooking pots.' },
  { w: 'SHELF', disp: 'Shelf', clue: 'Flat board on the wall that holds books.' },
  { w: 'COUCH', disp: 'Couch', clue: 'Cushioned seat where the family watches TV.' },
  { w: 'BENCH', disp: 'Bench', clue: 'Long wooden seat in a park or a station.' },
  { w: 'TORCH', disp: 'Torch', clue: 'Handheld light, or a flaming stick carried at night.' },
  { w: 'MATCH', disp: 'Match', clue: 'Small wooden stick that strikes into flame, or a game between teams.' },
  { w: 'DRILL', disp: 'Drill', clue: 'Power tool that bores holes into walls.' },
  { w: 'PURSE', disp: 'Purse', clue: 'Small bag where coins and cards are kept.' },
  { w: 'MONEY', disp: 'Money', clue: 'Notes and coins used to pay for things.' },
  { w: 'STAMP', disp: 'Stamp', clue: 'Sticky square on an envelope, or an ink pad press.' },
  { w: 'RULER', disp: 'Ruler', clue: 'Straight tool for drawing lines and measuring length.' },
  { w: 'CHALK', disp: 'Chalk', clue: 'White stick that squeaks across a blackboard.' },
  { w: 'BOARD', disp: 'Board', clue: 'Flat panel for games, notices, or a teacher writing.' },
  { w: 'CLASS', disp: 'Class', clue: 'Group of students learning together in one room.' },
  { w: 'STUDY', disp: 'Study', clue: 'To read and review notes before a test.' },
  { w: 'LEARN', disp: 'Learn', clue: 'To gain new knowledge or skill by practice.' },
  { w: 'GRADE', disp: 'Grade', clue: 'Mark a teacher writes on your test paper.' },
  { w: 'SCORE', disp: 'Score', clue: 'Points you win in a game or on an exam.' },
  { w: 'SKILL', disp: 'Skill', clue: 'Ability gained through practice, like cooking or drawing.' },
  { w: 'ESSAY', disp: 'Essay', clue: 'Short school writing on one topic, with an intro and a close.' },
  { w: 'STORY', disp: 'Story', clue: 'Tale told aloud at bedtime or printed in a book.' },
  { w: 'NOVEL', disp: 'Novel', clue: 'Long book of made-up tales told over many chapters.' },
  { w: 'VERSE', disp: 'Verse', clue: 'Line or stanza of a poem or a song.' },
  { w: 'PAINT', disp: 'Paint', clue: 'Colored liquid brushed onto walls and canvases.' },
  { w: 'COLOR', disp: 'Color', clue: 'Red, blue, or yellow, as seen in a rainbow.' },
  { w: 'PHOTO', disp: 'Photo', clue: 'Picture snapped with a camera and kept in an album.' },
  { w: 'VIDEO', disp: 'Video', clue: 'Moving pictures recorded on a phone and shared online.' },
  { w: 'RADIO', disp: 'Radio', clue: 'Device that plays music and news through the air.' },
  { w: 'ROBOT', disp: 'Robot', clue: 'Machine built to move and work on its own.' },
  { w: 'EMAIL', disp: 'Email', clue: 'Message sent over the internet to an inbox.' },
  { w: 'LASER', disp: 'Laser', clue: 'Narrow beam of focused light, like a presentation pointer.' },
  { w: 'PIXEL', disp: 'Pixel', clue: 'Tiny colored dot that makes up a screen image.' },
  { w: 'MEDIA', disp: 'Media', clue: 'News, television, and websites that spread information.' },
  { w: 'ALBUM', disp: 'Album', clue: 'Book for holding photos, or a collection of songs.' },
  { w: 'TRAIL', disp: 'Trail', clue: 'Narrow path winding through woods for hikers.' },
  { w: 'ROUTE', disp: 'Route', clue: 'Chosen way from one town to another.' },
  { w: 'TOWER', disp: 'Tower', clue: 'Tall narrow building that rises above the skyline.' },
  { w: 'HOTEL', disp: 'Hotel', clue: 'Building where travelers rent rooms for the night.' },
  { w: 'VILLA', disp: 'Villa', clue: 'Spacious country house with a garden and a pool.' },
  { w: 'FENCE', disp: 'Fence', clue: 'Barrier of wood or wire around a yard.' },
  { w: 'PORCH', disp: 'Porch', clue: 'Covered entrance where people sit on warm evenings.' },
  { w: 'FLOOR', disp: 'Floor', clue: 'Surface you walk on inside a room.' },
  { w: 'CABIN', disp: 'Cabin', clue: 'Small wooden hut in the woods or on a ship.' },
  { w: 'HAPPY', disp: 'Happy', clue: 'Feeling joy, like a child on the last day of school.' },
  { w: 'ANGRY', disp: 'Angry', clue: 'Burning with rage, with a red face and clenched fists.' },
  { w: 'LAUGH', disp: 'Laugh', clue: 'Burst out in giggles at a funny joke.' },
  { w: 'CHEER', disp: 'Cheer', clue: 'Shout joyfully to support your team.' },
  { w: 'PROUD', disp: 'Proud', clue: 'Feeling great satisfaction when your child graduates.' },
  { w: 'BRAVE', disp: 'Brave', clue: 'Willing to face danger without running away.' },
  { w: 'QUIET', disp: 'Quiet', clue: 'Making almost no sound, like a library at night.' },
  { w: 'NOISY', disp: 'Noisy', clue: 'Full of loud sounds, like a busy market.' },
  { w: 'CLEAN', disp: 'Clean', clue: 'Free from dirt, like freshly washed laundry.' },
  { w: 'FRESH', disp: 'Fresh', clue: 'Newly picked or baked, not stale.' },
  { w: 'SHARP', disp: 'Sharp', clue: 'Able to cut easily, like a well-honed blade.' },
  { w: 'ROUGH', disp: 'Rough', clue: 'Not smooth; bumpy like an unpaved road.' },
  { w: 'TRUST', disp: 'Trust', clue: 'Belief that a friend will keep a secret.' },
  { w: 'PEACE', disp: 'Peace', clue: 'Calm without war or fighting, symbolized by a dove.' },
  { w: 'HONOR', disp: 'Honor', clue: 'Great respect earned by acting with integrity.' },
  { w: 'GRACE', disp: 'Grace', clue: 'Smooth elegant movement, like a dancer turning.' },
  { w: 'YOUTH', disp: 'Youth', clue: 'The early years between childhood and adulthood.' },
  { w: 'CHILD', disp: 'Child', clue: 'A young boy or girl, not yet grown.' },
  { w: 'GUEST', disp: 'Guest', clue: 'Visitor invited to stay or dine at your home.' },
  { w: 'NURSE', disp: 'Nurse', clue: 'Caregiver in a hospital who checks your temperature.' },
  { w: 'PILOT', disp: 'Pilot', clue: 'Person who flies an airplane.' },
  { w: 'MAYOR', disp: 'Mayor', clue: 'Elected head of a city or town.' },
  { w: 'JUDGE', disp: 'Judge', clue: 'Official who decides cases in a courtroom.' },
  { w: 'ACTOR', disp: 'Actor', clue: 'Performer who plays a role on stage or screen.' },
  { w: 'BAKER', disp: 'Baker', clue: 'Person who rises early to make bread and cakes.' },
  { w: 'MINER', disp: 'Miner', clue: 'Worker who digs coal or gems deep underground.' },
  { w: 'GUIDE', disp: 'Guide', clue: 'Person who leads tourists and explains the sights.' },
  { w: 'SCOUT', disp: 'Scout', clue: 'Young camper earning badges outdoors.' },
  { w: 'SPORT', disp: 'Sport', clue: 'Game like soccer or tennis played for fun and fitness.' },
  { w: 'SKATE', disp: 'Skate', clue: 'Glide on ice or pavement wearing wheeled shoes.' },
  { w: 'SWING', disp: 'Swing', clue: 'Seat hanging from chains in a playground.' },
  { w: 'CLIMB', disp: 'Climb', clue: 'Go up a tree or a mountain using hands and feet.' },
  { w: 'SLEEP', disp: 'Sleep', clue: 'Rest your body overnight with closed eyes.' },
  { w: 'DRIVE', disp: 'Drive', clue: 'Steer a car along the road.' },
  { w: 'THROW', disp: 'Throw', clue: 'Send a ball through the air with your arm.' },
  { w: 'CATCH', disp: 'Catch', clue: 'Grab a ball before it hits the ground.' },
  { w: 'WRITE', disp: 'Write', clue: 'Put words on paper with a pen.' },
  { w: 'SPEAK', disp: 'Speak', clue: 'Say words aloud to someone.' },
  { w: 'GREET', disp: 'Greet', clue: 'Say hello to someone you meet.' },
  { w: 'THANK', disp: 'Thank', clue: 'Show gratitude to someone who helped.' },
  { w: 'SHARE', disp: 'Share', clue: 'Give part of what you have to others.' },
  { w: 'TASTE', disp: 'Taste', clue: 'Sense that tells you something is sweet or sour.' },
  { w: 'SMELL', disp: 'Smell', clue: 'Sense that notices flowers and baking bread.' },
  { w: 'TOUCH', disp: 'Touch', clue: 'Feel something with your fingertips.' },
  { w: 'WATCH', disp: 'Watch', clue: 'Look at a movie, or a timepiece worn on the wrist.' },
  { w: 'SHINE', disp: 'Shine', clue: 'Give off bright light, like the sun after rain.' },
  { w: 'SPARK', disp: 'Spark', clue: 'Tiny flash of fire leaping from a campfire.' },
  { w: 'SOLVE', disp: 'Solve', clue: 'Find the answer to a puzzle or problem.' },
  { w: 'BUILD', disp: 'Build', clue: 'Put bricks together to make a house.' },
  { w: 'CRAFT', disp: 'Craft', clue: 'Make something by hand, like origami or pottery.' },
  { w: 'CHORD', disp: 'Chord', clue: 'Several notes played together on a guitar.' },
  { w: 'LYRIC', disp: 'Lyric', clue: 'Words of a song that fans sing along to.' },
  { w: 'FLUTE', disp: 'Flute', clue: 'Slim wind instrument played by blowing across a hole.' },
  { w: 'CELLO', disp: 'Cello', clue: 'Large string instrument held between the knees.' },
  { w: 'BANJO', disp: 'Banjo', clue: 'Twangy string instrument with a round drum-like body.' },
  { w: 'TENOR', disp: 'Tenor', clue: 'High male singing voice in an opera.' },
  { w: 'RHYME', disp: 'Rhyme', clue: 'Matching end sounds, like cat and hat.' },
  { w: 'CHOIR', disp: 'Choir', clue: 'Group of singers performing together in church or school.' },
  { w: 'STAGE', disp: 'Stage', clue: 'Raised platform where actors perform.' },
  { w: 'DRAMA', disp: 'Drama', clue: 'Serious play or TV series full of tension.' },
  { w: 'MOVIE', disp: 'Movie', clue: 'Film you watch in a theater with popcorn.' },
  { w: 'SCENE', disp: 'Scene', clue: 'One part of a play set in a single place.' },
  { w: 'SKIRT', disp: 'Skirt', clue: 'Garment hanging from the waist, part of many school uniforms.' },
  { w: 'SHIRT', disp: 'Shirt', clue: 'Top with sleeves and buttons worn to the office.' },
  { w: 'SCARF', disp: 'Scarf', clue: 'Long cloth wrapped around the neck in winter.' },
  { w: 'GLOVE', disp: 'Glove', clue: 'Covering for your hand, lined for cold weather.' },
  { w: 'DRESS', disp: 'Dress', clue: 'One-piece garment worn to a wedding.' },
  { w: 'APRON', disp: 'Apron', clue: 'Cloth worn over clothes while cooking.' },
  { w: 'BRAID', disp: 'Braid', clue: 'Hair woven into three strands.' },
  { w: 'TEETH', disp: 'Teeth', clue: 'White chewers in your mouth that you brush twice a day.' },
  { w: 'ELBOW', disp: 'Elbow', clue: 'Joint in the middle of your arm.' },
  { w: 'ANKLE', disp: 'Ankle', clue: 'Joint connecting the foot to the leg.' },
  { w: 'CHEST', disp: 'Chest', clue: 'Upper front of your body, or a wooden box for treasure.' },
  { w: 'THUMB', disp: 'Thumb', clue: 'Short wide finger that helps you grip.' },
  { w: 'PALMS', disp: 'Palms', clue: 'Inner surfaces of your hands, or tall tropical trees.' },
  { w: 'BRAIN', disp: 'Brain', clue: 'Organ inside the skull that controls thought.' },
  { w: 'BLOOD', disp: 'Blood', clue: 'Red liquid pumped by the heart through the body.' },
  { w: 'BEARD', disp: 'Beard', clue: 'Facial hair that grows on the chin and cheeks.' },
  { w: 'WAIST', disp: 'Waist', clue: 'Narrow part of the body above the hips, where a belt sits.' },
  { w: 'SKULL', disp: 'Skull', clue: 'Bony case that protects the brain.' },
];

const KB_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
];

const MAX_ROWS = 6;
const WORD_LEN = 5;

const TEXT = {
  vi: {
    tries: 'Lượt',
    clueLbl: 'Gợi ý',
    clueLocked: (n) => `Hiện sau lượt đoán ${n}`,
    enter: 'Gửi',
    del: '⌫',
    need5: 'Nhập đủ 5 chữ cái (A–Z)',
    prompt: 'Gõ từ 5 chữ cái không dấu',
    win: (disp, n) => `Đúng: "${disp}" sau ${n} lượt`,
    loss: (disp, w) => `Hết 6 lượt. Đáp án: "${disp}" (${w})`,
    spectator: 'Đang xem Ô Chữ 5 Ký Tự',
  },
  en: {
    tries: 'Try',
    clueLbl: 'Clue',
    clueLocked: (n) => `Shows after guess ${n}`,
    enter: 'Send',
    del: '⌫',
    need5: 'Enter 5 letters (A–Z)',
    prompt: 'Type a 5-letter word',
    win: (disp, n) => `Solved "${disp}" in ${n} guesses`,
    loss: (disp, w) => `Out of 6 tries. Word: "${disp}" (${w})`,
    spectator: 'Watching Parchment Word Scroll',
  },
};

// Two-pass Wordle scoring (exact first, then remaining letter frequency)
function scoreWord(target, guess) {
  const res = Array(WORD_LEN).fill('absent');
  const counts = {};
  for (let i = 0; i < WORD_LEN; i++) {
    if (guess[i] === target[i]) {
      res[i] = 'correct';
    } else {
      counts[target[i]] = (counts[target[i]] || 0) + 1;
    }
  }
  for (let i = 0; i < WORD_LEN; i++) {
    if (res[i] === 'correct') continue;
    const ch = guess[i];
    if (counts[ch] > 0) {
      res[i] = 'present';
      counts[ch]--;
    }
  }
  return res;
}

const RANK = { absent: 1, present: 2, correct: 3 };

export default {
  id: 'wordscroll',
  category: 'word',
  roles: ['trial', 'boon', 'gate'],
  title: {
    vi: 'Ô Chữ 5 Ký Tự',
    en: 'Parchment Word Scroll',
  },
  subtitle: {
    vi: 'Đoán từ 5 chữ cái trong 6 lượt',
    en: 'Guess the 5-letter word in 6 tries',
  },
  controls: {
    vi: 'Gõ A–Z không dấu, Enter để gửi',
    en: 'Type A–Z, Enter to send',
  },
  credit: 'Adapted from vanmars/wordle-clone (MIT)',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];
    const diff = opts.difficulty || 'normal';
    // The clue stays hidden for the first guesses, so a fast answer needs real letter-reading.
    const clueAfter = diff === 'hard' ? 5 : diff === 'easy' ? 3 : 4;
    // Upper bounds on guesses: [krillion, deep, rare, schooler]; above that = miss.
    const caps = diff === 'hard' ? [2, 3, 4, 5] : diff === 'easy' ? [2, 3, 5, 6] : [2, 3, 4, 6];

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgw-wrap';
      wrap.innerHTML = `
        <div class="mgw-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">📜</div>
          <div>${T.spectator}</div>
        </div>
      `;
      container.appendChild(wrap);
      return () => {};
    }

    const rand = mulberry32((opts.seed ?? 9001) ^ 0x574f5244);
    const bank = lang === 'en' ? WORDS_EN : WORDS_VI;
    // Only the live (playing) machine picks a word; spectators never see it, so the local history cannot desync online.
    // With an empty history the pick is exactly bank[floor(rand * n)] as before; otherwise step forward past recent words.
    const entry = pickEntry(bank, rand, lang);
    const target = entry.w.toUpperCase();

    const guesses = []; // { word, states }
    let current = '';
    const keyStates = {};
    let finished = false;
    let disposed = false;

    const wrap = document.createElement('div');
    wrap.className = 'mgw-wrap';
    wrap.innerHTML = `
      <div class="mgw-head">
        <div class="mgw-pill">${T.tries}: <strong data-el="try">1</strong>/${MAX_ROWS}</div>
      </div>
      <div class="mgw-clue"><b>${T.clueLbl}:</b> <span data-el="clue">${T.clueLocked(clueAfter)}</span></div>
      <div class="mgw-board" data-el="board"></div>
      <div class="mgw-dock">
        <div class="mgw-kb" data-el="kb"></div>
        <div class="mgw-status" data-el="status">${T.prompt}</div>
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
    const boardEl = wrap.querySelector('[data-el="board"]');
    const kbEl = wrap.querySelector('[data-el="kb"]');
    const statusEl = wrap.querySelector('[data-el="status"]');
    const clueEl = wrap.querySelector('[data-el="clue"]');

    // Build 6x5 grid
    const rowEls = [];
    const cellGrid = [];
    for (let r = 0; r < MAX_ROWS; r++) {
      const row = document.createElement('div');
      row.className = 'mgw-row';
      const cells = [];
      for (let c = 0; c < WORD_LEN; c++) {
        const cell = document.createElement('div');
        cell.className = 'mgw-cell';
        row.appendChild(cell);
        cells.push(cell);
      }
      boardEl.appendChild(row);
      rowEls.push(row);
      cellGrid.push(cells);
    }

    // Keep focus off the keys so a physical Enter/Space cannot re-press the last one.
    kbEl.addEventListener('mousedown', (e) => e.preventDefault());

    // Build keyboard
    const keyBtns = {};
    for (const rowKeys of KB_ROWS) {
      const rEl = document.createElement('div');
      rEl.className = 'mgw-kb-row';
      for (const k of rowKeys) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mgw-key' + (k.length > 1 ? ' is-wide' : '');
        btn.textContent = k === 'ENTER' ? T.enter : k === 'DEL' ? T.del : k;
        btn.style.setProperty('--ab', String(k === 'DEL' ? 26 : k === 'ENTER' ? 27 : k.charCodeAt(0) - 65));
        btn.addEventListener('click', () => handleInput(k));
        rEl.appendChild(btn);
        keyBtns[k] = btn;
      }
      kbEl.appendChild(rEl);
    }

    function render() {
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < WORD_LEN; c++) {
          const cell = cellGrid[r][c];
          cell.className = 'mgw-cell';
          if (r < guesses.length) {
            cell.textContent = guesses[r].word[c];
            cell.classList.add(`st-${guesses[r].states[c]}`);
          } else if (r === guesses.length && !finished) {
            const ch = current[c] || '';
            cell.textContent = ch;
            if (ch) cell.classList.add('is-typed');
          } else {
            cell.textContent = '';
          }
        }
      }
      for (const [k, st] of Object.entries(keyStates)) {
        if (keyBtns[k]) {
          keyBtns[k].classList.remove('st-absent', 'st-present', 'st-correct');
          keyBtns[k].classList.add(`st-${st}`);
        }
      }
      tryEl.textContent = String(Math.min(MAX_ROWS, guesses.length + 1));
      clueEl.textContent = finished || guesses.length >= clueAfter ? entry.clue : T.clueLocked(clueAfter);
    }

    function shakeActiveRow() {
      const r = rowEls[guesses.length];
      if (!r) return;
      r.classList.remove('is-shake');
      void r.offsetWidth;
      r.classList.add('is-shake');
    }

    function finish(won) {
      if (finished || disposed) return;
      finished = true;
      render();
      const n = guesses.length;
      let tier = 'miss';
      let score = 0;
      let summary = '';
      if (won) {
        if (n <= caps[0]) tier = 'krillion';
        else if (n <= caps[1]) tier = 'deep';
        else if (n <= caps[2]) tier = 'rare';
        else if (n <= caps[3]) tier = 'schooler';
        else tier = 'miss';
        score = Math.max(120, 440 - (n - 1) * 55);
        summary = T.win(entry.disp, n);
        opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      } else {
        const greens = guesses.reduce(
          (best, g) => Math.max(best, g.states.filter((s) => s === 'correct').length),
          0
        );
        score = greens * 15;
        summary = T.loss(entry.disp, target);
        opts.music?.bad?.();
      }
      statusEl.textContent = summary;
      opts.done?.({ tier, score, summary });
    }

    function handleInput(key) {
      if (finished || disposed) return;
      if (key === 'DEL' || key === 'BACKSPACE') {
        if (current.length > 0) {
          current = current.slice(0, -1);
          render();
        }
        return;
      }
      if (key === 'ENTER') {
        if (current.length < WORD_LEN) {
          statusEl.textContent = T.need5;
          shakeActiveRow();
          return;
        }
        const states = scoreWord(target, current);
        guesses.push({ word: current, states });
        for (let i = 0; i < WORD_LEN; i++) {
          const ch = current[i];
          const st = states[i];
          if (!keyStates[ch] || RANK[st] > RANK[keyStates[ch]]) {
            keyStates[ch] = st;
          }
        }
        const won = current === target;
        current = '';
        if (won) {
          finish(true);
        } else if (guesses.length >= MAX_ROWS) {
          finish(false);
        } else {
          if (states.includes('correct')) opts.music?.good?.(2);
          else opts.music?.dice?.();
          statusEl.textContent = T.prompt;
          render();
        }
        return;
      }
      if (/^[A-Z]$/.test(key) && current.length < WORD_LEN) {
        current += key;
        opts.music?.dice?.();
        render();
      }
    }

    function onKeyDown(e) {
      if (finished || disposed || e.ctrlKey || e.metaKey || e.altKey) return;
      if (wrap.isConnected === false) return;
      const tg = e.target;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || ''))) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleInput('ENTER');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleInput('DEL');
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleInput(e.key.toUpperCase());
      }
    }
    window.addEventListener('keydown', onKeyDown);

    render();

    // v12: what a watcher sees (spectate.js): the guesses with their colours, the row being typed and the clue once it is shown
    opts.watch?.(() => {
      const g = gridView(WORD_LEN, MAX_ROWS);
      const KC = { correct: 4, present: 6, absent: 9 };
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < WORD_LEN; c++) {
          const i = r * WORD_LEN + c;
          if (r < guesses.length) { g.t[i] = guesses[r].word[c]; g.k[i] = KC[guesses[r].states[c]] || 1; }
          else if (r === guesses.length && !finished && current[c]) g.t[i] = current[c];
        }
      }
      return { g: [g], n: clueEl.textContent };
    });

    return function cleanup() {
      disposed = true;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paperring:device', slideIn);
    };
  },
};
