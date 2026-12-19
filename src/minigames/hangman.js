// Đố Vui Đoán Chữ / Riddle Hangman
// 100% self-contained papercraft ES module — everyday Vietnamese riddles & universal English riddles.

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

const STYLE_ID = 'mg-hangman-paper-css';
const CSS = `
.mgh-wrap {
  font-family: 'Noto Serif Paper', 'Noto Serif', Georgia, serif;
  color: #3a291c;
  background: #f6efe2;
  background-image: radial-gradient(rgba(180,83,47,0.05) 1px, transparent 0);
  background-size: 16px 16px;
  border: 2px solid #c9a97a;
  border-radius: 12px;
  padding: 13px;
  max-width: 480px;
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
.mgh-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  border-bottom: 1.5px dashed #c9a97a;
  padding-bottom: 7px;
  margin-bottom: 8px;
}
.mgh-title {
  margin: 0;
  font-size: 1.03rem;
  font-weight: 700;
}
.mgh-sub {
  font-size: 0.74rem;
  color: #6b523b;
  margin-top: 2px;
}
.mgh-pill {
  background: #efe4cf;
  border: 1.5px solid #c9a97a;
  border-radius: 8px;
  padding: 4px 9px;
  font-size: 0.76rem;
  font-weight: 700;
  box-shadow: 0 2px 0 #d8be96;
  white-space: nowrap;
}
.mgh-pill strong {
  color: #b4532f;
}
.mgh-stage {
  display: flex;
  align-items: center;
  gap: 11px;
  background: #fbf6ec;
  border: 1.5px dashed #b68f5c;
  border-radius: 9px;
  padding: 8px 10px;
  margin-bottom: 10px;
}
.mgh-lantern {
  flex: 0 0 68px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.mgh-lantern svg {
  width: 64px;
  height: 76px;
  display: block;
}
.mgh-riddle {
  flex: 1;
  font-size: 0.82rem;
  line-height: 1.38;
  color: #3a291c;
}
.mgh-cat {
  display: inline-block;
  background: #efe4cf;
  border: 1px solid #c9a97a;
  border-radius: 5px;
  padding: 1px 6px;
  font-size: 0.68rem;
  font-weight: 700;
  color: #b4532f;
  margin-bottom: 4px;
}
.mgh-word {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px 14px;
  margin: 0 auto 11px;
  padding: 4px 2px;
}
.mgh-token {
  display: inline-flex;
  gap: 4px;
}
.mgh-slot {
  width: 28px;
  height: 34px;
  border-radius: 6px;
  border: 1.5px solid #c9a97a;
  border-bottom: 3px solid #8a6940;
  background: #fdf9f1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.08rem;
  font-weight: 700;
  color: #3a291c;
}
.mgh-slot.is-hit {
  background: #e9f3ea;
  border-color: #3f6a4b;
  color: #274730;
}
.mgh-slot.is-miss {
  background: #f5ddd4;
  border-color: #b4532f;
  color: #9e3819;
}
.mgh-kb {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.mgh-kb-row {
  display: flex;
  justify-content: center;
  gap: 4px;
}
.mgh-key {
  font-family: inherit;
  min-width: 27px;
  flex: 1;
  max-width: 44px;
  height: 44px;
  border-radius: 6px;
  border: 1.5px solid #a9875c;
  background: #fbf6ec;
  color: #3a291c;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
  box-shadow: 0 2px 0 #c9a97a;
  touch-action: manipulation;
}
/* Phones: 26 letters in 7 columns (A-Z order) so every key is at least 40px wide. */
@media (max-width: 520px) {
  .mgh-wrap { padding: 8px; }
  .mgh-kb {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }
  .mgh-kb-row { display: contents; }
  .mgh-key {
    min-width: 0;
    max-width: none;
    order: var(--ab, 0);
  }
}
@media (max-width: 360px) {
  .mgh-wrap { padding: 6px; }
  .mgh-kb { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 3px; }
}
.mgh-key:active:not(:disabled) {
  transform: translateY(1px);
}
.mgh-key:disabled {
  cursor: default;
}
.mgh-key.is-good {
  background: #3f6a4b;
  border-color: #274730;
  color: #f6efe2;
  box-shadow: none;
}
.mgh-key.is-bad {
  background: #b5a38d;
  border-color: #887764;
  color: #f6efe2;
  opacity: 0.65;
  box-shadow: none;
}
.mgh-status {
  margin-top: 8px;
  text-align: center;
  font-size: 0.82rem;
  font-weight: 700;
  color: #5b4430;
  min-height: 1.25em;
}
.mgh-spec {
  text-align: center;
  padding: 18px 12px;
  background: #fbf6ec;
  border: 1.5px dashed #c9a97a;
  border-radius: 10px;
}
`;

// 45 Vietnamese riddles: dishes, landmarks, festivals & everyday objects (ZERO LOTR)
const RIDDLES_VI = [
  { ans: 'PHO BO', disp: 'Phở Bò', cat: 'Ẩm thực', clue: 'Món nước của Hà Nội: bánh trắng mềm, nước dùng hầm xương thơm quế hồi, thịt thái mỏng chần tái.' },
  { ans: 'BANH CHUNG', disp: 'Bánh Chưng', cat: 'Tết Việt', clue: 'Món hình vuông gói lá dong, nhân đậu xanh thịt mỡ, nồi luộc thâu đêm ngày cuối năm.' },
  { ans: 'DA LAT', disp: 'Đà Lạt', cat: 'Địa danh', clue: 'Thành phố ngàn hoa, se lạnh quanh năm, nằm trên cao nguyên Lâm Viên.' },
  { ans: 'SONG HONG', disp: 'Sông Hồng', cat: 'Địa danh', clue: 'Dòng nước nặng phù sa đỏ, chảy qua giữa Hà Nội.' },
  { ans: 'HA LONG', disp: 'Hạ Long', cat: 'Địa danh', clue: 'Vịnh ở Quảng Ninh có hàng nghìn đảo đá vôi, là di sản thiên nhiên thế giới.' },
  { ans: 'DUA HAU', disp: 'Dưa Hấu', cat: 'Đố vui', clue: 'Quả gì vỏ xanh, ruột đỏ, hạt đen, ăn giải nhiệt mùa hè và hay bày ngày Tết?' },
  { ans: 'BANH MI', disp: 'Bánh Mì', cat: 'Ẩm thực', clue: 'Ổ giòn rụm kẹp pate, thịt, đồ chua, ăn sáng tiện tay, nổi tiếng khắp thế giới.' },
  { ans: 'HOA PHUONG', disp: 'Hoa Phượng', cat: 'Học đường', clue: 'Hoa đỏ rực nở đầy sân trường, báo hiệu mùa thi và kỳ nghỉ hè sắp tới.' },
  { ans: 'HOA SEN', disp: 'Hoa Sen', cat: 'Văn hóa', clue: 'Hoa "gần bùn mà chẳng hôi tanh mùi bùn", biểu tượng thanh cao của Việt Nam.' },
  { ans: 'NON LA', disp: 'Nón Lá', cat: 'Văn hóa', clue: 'Đồ đội đầu để che nắng, hình chóp, đi liền với tà áo dài.' },
  { ans: 'AO DAI', disp: 'Áo Dài', cat: 'Văn hóa', clue: 'Trang phục truyền thống thướt tha, hai tà buông xuống, hay mặc ngày lễ Tết.' },
  { ans: 'HOI AN', disp: 'Hội An', cat: 'Địa danh', clue: 'Phố cổ miền Trung, tường vàng, đèn lồng rực rỡ bên sông Hoài.' },
  { ans: 'BUN CHA', disp: 'Bún Chả', cat: 'Ẩm thực', clue: 'Món Hà Nội: thịt nướng than hoa thơm lừng, ăn với bún và bát nước mắm chua ngọt.' },
  { ans: 'COM TAM', disp: 'Cơm Tấm', cat: 'Ẩm thực', clue: 'Món bình dân của Sài Gòn: sườn nướng, bì, chả trứng, mỡ hành, chan nước mắm.' },
  { ans: 'BANH XEO', disp: 'Bánh Xèo', cat: 'Ẩm thực', clue: 'Bánh vàng giòn nhân tôm thịt giá, đổ bột vào chảo nóng kêu rôm rả, cuốn rau sống chấm nước mắm.' },
  { ans: 'GOI CUON', disp: 'Gỏi Cuốn', cat: 'Ẩm thực', clue: 'Món khai vị mát lành: bánh tráng bọc tôm, thịt, bún, rau sống, chấm tương đậm đà.' },
  { ans: 'CA PHE SUA', disp: 'Cà Phê Sữa', cat: 'Ẩm thực', clue: 'Ly nâu pha bằng phin, đậm đặc mà ngọt béo, thêm đá là hết nóng.' },
  { ans: 'PHU QUOC', disp: 'Phú Quốc', cat: 'Địa danh', clue: 'Đảo lớn nhất Việt Nam, nổi tiếng nước mắm, hồ tiêu và biển xanh.' },
  { ans: 'NHA TRANG', disp: 'Nha Trang', cat: 'Địa danh', clue: 'Thành phố biển miền Trung có vịnh nước trong xanh và Tháp Bà Ponagar.' },
  { ans: 'SA PA', disp: 'Sa Pa', cat: 'Địa danh', clue: 'Vùng núi Tây Bắc mờ sương, nổi tiếng ruộng bậc thang, gần đỉnh Fansipan.' },
  { ans: 'HO GUOM', disp: 'Hồ Gươm', cat: 'Địa danh', clue: 'Mặt nước xanh giữa lòng Hà Nội, có Tháp Rùa và cầu Thê Húc sơn đỏ.' },
  { ans: 'BEN THANH', disp: 'Bến Thành', cat: 'Địa danh', clue: 'Khu chợ lâu đời ở trung tâm Sài Gòn, có tháp đồng hồ trên cổng chính.' },
  { ans: 'SONG HUONG', disp: 'Sông Hương', cat: 'Địa danh', clue: 'Dòng nước êm đềm chảy qua cố đô Huế, soi bóng cầu Trường Tiền.' },
  { ans: 'MI QUANG', disp: 'Mì Quảng', cat: 'Ẩm thực', clue: 'Đặc sản miền Trung: sợi vàng bản to, ít nước, ăn với đậu phộng và bánh tráng mè.' },
  { ans: 'BANH TET', disp: 'Bánh Tét', cat: 'Tết Việt', clue: 'Bánh nếp hình trụ gói lá chuối, quen thuộc ở miền Trung và miền Nam dịp đầu năm.' },
  { ans: 'TRUNG THU', disp: 'Trung Thu', cat: 'Lễ hội', clue: 'Đêm rằm tháng Tám của thiếu nhi, có rước đèn, phá cỗ và múa lân.' },
  { ans: 'LONG DEN', disp: 'Lồng Đèn', cat: 'Đố vui', clue: 'Đồ chơi giấy kiếng hình ngôi sao, con cá chép, thắp nến đi rước đêm rằm.' },
  { ans: 'MUA LAN', disp: 'Múa Lân', cat: 'Lễ hội', clue: 'Tiết mục trống chiêng rộn ràng, có ông Địa vui nhộn, hay xuất hiện dịp Tết và khai trương.' },
  { ans: 'CAY TRE', disp: 'Cây Tre', cat: 'Đố vui', clue: 'Thân nhiều đốt, xanh quanh năm, là biểu tượng kiên cường của làng quê Việt.' },
  { ans: 'CON TRAU', disp: 'Con Trâu', cat: 'Đố vui', clue: 'Bạn của nhà nông, "đầu cơ nghiệp", chăm chỉ kéo cày trên ruộng.' },
  { ans: 'CON VOI', disp: 'Con Voi', cat: 'Đố vui', clue: 'Con gì to nhất rừng, mũi dài như cái ống, ngà cong, nổi tiếng ở Buôn Đôn?' },
  { ans: 'QUAT GIAY', disp: 'Quạt Giấy', cat: 'Đố vui', clue: 'Gấp lại thì gọn, xòe ra như nửa vầng trăng, vẫy một cái là có gió mát ngày hè.' },
  { ans: 'CAI KIM', disp: 'Cái Kim', cat: 'Đố vui', clue: 'Vật nhỏ xíu, có "mắt" mà không nhìn được, dùng để khâu vá.' },
  { ans: 'DONG HO', disp: 'Đồng Hồ', cat: 'Đố vui', clue: 'Không có chân mà chạy suốt ngày đêm, cho ta biết mấy giờ rồi.' },
  { ans: 'CAI GUONG', disp: 'Cái Gương', cat: 'Đố vui', clue: 'Ta cười thì nó cười, ta khóc thì nó khóc, soi vào là thấy mặt mình.' },
  { ans: 'CAY NEN', disp: 'Cây Nến', cat: 'Đố vui', clue: 'Càng đứng lâu càng ngắn lại, nhưng cho ánh sáng ấm áp khi mất điện.' },
  { ans: 'BONG BAY', disp: 'Bóng Bay', cat: 'Đố vui', clue: 'Bên trong toàn khí, buộc sợi dây là lơ lửng trên cao, trẻ con nào cũng mê.' },
  { ans: 'CHUON CHUON', disp: 'Chuồn Chuồn', cat: 'Đố vui', clue: 'Con gì có bốn cánh mỏng, bay thấp thì mưa, bay cao thì nắng?' },
  { ans: 'TRAI DUA', disp: 'Trái Dừa', cat: 'Đố vui', clue: 'Quả treo tít ngọn cây cao, bên trong có nước ngọt thanh, nổi tiếng ở Bến Tre.' },
  { ans: 'HOA MAI', disp: 'Hoa Mai', cat: 'Tết Việt', clue: 'Hoa vàng năm cánh nở đúng dịp Tết, báo xuân ở miền Nam.' },
  { ans: 'HOA DAO', disp: 'Hoa Đào', cat: 'Tết Việt', clue: 'Hoa hồng thắm nở mỗi dịp Tết, nhà nào ở miền Bắc cũng chưng một cành.' },
  { ans: 'BANH CUON', disp: 'Bánh Cuốn', cat: 'Ẩm thực', clue: 'Món sáng tráng mỏng từ bột gạo, nhân thịt băm mộc nhĩ, rắc hành phi thơm nức.' },
  { ans: 'CHE BA MAU', disp: 'Chè Ba Màu', cat: 'Ẩm thực', clue: 'Món tráng miệng giải nhiệt: đậu đỏ, đậu xanh, thạch lá dứa, chan nước cốt dừa béo ngậy.' },
  { ans: 'CON RONG', disp: 'Con Rồng', cat: 'Văn hóa', clue: 'Linh vật trong câu "... cháu Tiên", kể về nguồn gốc người Việt.' },
  { ans: 'DAN BAU', disp: 'Đàn Bầu', cat: 'Văn hóa', clue: 'Nhạc cụ truyền thống chỉ có một dây mà tiếng ngân da diết.' },
];

// 32 universal everyday English riddles (ZERO LOTR)
const RIDDLES_EN = [
  { ans: 'RAINBOW', disp: 'Rainbow', cat: 'Nature', clue: 'Seven-colored arch that appears in the sky when sunshine meets rain.' },
  { ans: 'COMPASS', disp: 'Compass', cat: 'Travel', clue: 'Pocket tool with a magnetic needle that always points north.' },
  { ans: 'SUNFLOWER', disp: 'Sunflower', cat: 'Nature', clue: 'Tall golden blossom famous for turning its face toward the morning sun.' },
  { ans: 'UMBRELLA', disp: 'Umbrella', cat: 'Everyday', clue: 'Foldable canopy you open overhead as soon as raindrops start falling.' },
  { ans: 'LIGHTHOUSE', disp: 'Lighthouse', cat: 'Landmark', clue: 'Tall coastal tower beaming a rotating light to guide ships safely ashore.' },
  { ans: 'WATERFALL', disp: 'Waterfall', cat: 'Nature', clue: 'A river tumbling dramatically over a steep cliff in a misty curtain.' },
  { ans: 'BUTTERFLY', disp: 'Butterfly', cat: 'Nature', clue: 'Colorful winged insect that begins life as a hungry caterpillar.' },
  { ans: 'SANDWICH', disp: 'Sandwich', cat: 'Food', clue: 'Quick lunch made by tucking tasty fillings between two slices of bread.' },
  { ans: 'PINEAPPLE', disp: 'Pineapple', cat: 'Food', clue: 'Prickly tropical fruit wearing a spiky green crown on top.' },
  { ans: 'CROISSANT', disp: 'Croissant', cat: 'Food', clue: 'Flaky, buttery French pastry shaped like a crescent moon.' },
  { ans: 'CHOCOLATE', disp: 'Chocolate', cat: 'Food', clue: 'Sweet brown treat crafted from roasted cacao beans.' },
  { ans: 'BACKPACK', disp: 'Backpack', cat: 'Everyday', clue: 'Two-strapped canvas bag worn on your shoulders for school or hikes.' },
  { ans: 'TELESCOPE', disp: 'Telescope', cat: 'Science', clue: 'Long optical tube used to gaze closely at craters on the moon.' },
  { ans: 'SNOWFLAKE', disp: 'Snowflake', cat: 'Nature', clue: 'Delicate six-sided ice crystal drifting softly from winter clouds.' },
  { ans: 'VOLCANO', disp: 'Volcano', cat: 'Nature', clue: 'Mountain with a fiery vent that can erupt with molten lava.' },
  { ans: 'LIBRARY', disp: 'Library', cat: 'Culture', clue: 'Quiet building lined with shelves where anyone can borrow books.' },
  { ans: 'ORIGAMI', disp: 'Origami', cat: 'Craft', clue: 'Traditional art of folding a single flat sheet of paper into cranes or boats.' },
  { ans: 'GUITAR', disp: 'Guitar', cat: 'Music', clue: 'Six-stringed wooden instrument strummed around campfires and stages.' },
  { ans: 'VIOLIN', disp: 'Violin', cat: 'Music', clue: 'Compact four-stringed orchestral instrument played with a horsehair bow.' },
  { ans: 'BICYCLE', disp: 'Bicycle', cat: 'Travel', clue: 'Two-wheeled ride powered purely by pedaling with your feet.' },
  { ans: 'AIRPLANE', disp: 'Airplane', cat: 'Travel', clue: 'Winged aircraft that lifts passengers high above the clouds.' },
  { ans: 'PENGUIN', disp: 'Penguin', cat: 'Animals', clue: 'Tuxedo-patterned seabird that cannot fly but swims like a torpedo.' },
  { ans: 'DOLPHIN', disp: 'Dolphin', cat: 'Animals', clue: 'Playful, intelligent ocean mammal known for leaping out of waves.' },
  { ans: 'ELEPHANT', disp: 'Elephant', cat: 'Animals', clue: 'Largest land animal, famous for its long flexible trunk and big ears.' },
  { ans: 'HONEYBEE', disp: 'Honeybee', cat: 'Animals', clue: 'Striped pollinator that dances to share where sweet flowers bloom.' },
  { ans: 'CANDLE', disp: 'Candle', cat: 'Riddle', clue: 'I am tall when I am young and short when I am old, glowing in the dark.' },
  { ans: 'SHADOW', disp: 'Shadow', cat: 'Riddle', clue: 'I follow you everywhere on sunny days, yet vanish completely in pitch dark.' },
  { ans: 'MIRROR', disp: 'Mirror', cat: 'Riddle', clue: 'When you smile at me I smile right back, showing your own reflection.' },
  { ans: 'CLOCK', disp: 'Clock', cat: 'Riddle', clue: 'I have a round face and two moving hands, yet no arms or legs.' },
  { ans: 'SPONGE', disp: 'Sponge', cat: 'Riddle', clue: 'I am full of tiny holes, yet I can still hold plenty of water.' },
  { ans: 'KEYBOARD', disp: 'Keyboard', cat: 'Riddle', clue: 'I have dozens of keys, yet none of them can unlock a single door.' },
  { ans: 'FOOTSTEPS', disp: 'Footsteps', cat: 'Riddle', clue: 'The more of these you take along a sandy beach, the more you leave behind.' },
];

const KB_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

const MAX_WRONG = 6;

function lanternSvg(wrong) {
  const glow = Math.max(0, 1 - wrong / MAX_WRONG);
  const bodyFill = wrong >= MAX_WRONG ? '#9e8c78' : wrong >= 4 ? '#c97b54' : '#d65d3b';
  const ribFill = wrong >= MAX_WRONG ? '#b5a38d' : wrong >= 4 ? '#e0a96d' : '#f0b857';
  const flameOp = glow.toFixed(2);
  return `
    <svg viewBox="0 0 70 84" fill="none" aria-hidden="true">
      <circle cx="35" cy="40" r="28" fill="#f5c969" fill-opacity="${(glow * 0.28).toFixed(2)}"/>
      <line x1="35" y1="3" x2="35" y2="14" stroke="#5b4430" stroke-width="2.4"/>
      <rect x="24" y="13" width="22" height="5" rx="2" fill="#5b4430"/>
      <ellipse cx="35" cy="40" rx="20" ry="22" fill="${bodyFill}" stroke="#6b341a" stroke-width="2"/>
      <ellipse cx="35" cy="40" rx="10" ry="22" fill="${ribFill}" fill-opacity="${(0.35 + glow * 0.55).toFixed(2)}" stroke="#6b341a" stroke-width="1.5"/>
      <path d="M35 30 C39 36 39 43 35 47 C31 43 31 36 35 30Z" fill="#fff5cc" fill-opacity="${flameOp}"/>
      <rect x="26" y="61" width="18" height="5" rx="2" fill="#5b4430"/>
      <line x1="35" y1="66" x2="35" y2="79" stroke="#b4532f" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="31" y1="70" x2="29" y2="77" stroke="#c4922c" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="39" y1="70" x2="41" y2="77" stroke="#c4922c" stroke-width="1.6" stroke-linecap="round"/>
    </svg>
  `;
}

const TEXT = {
  vi: {
    wrong: 'Sai',
    prompt: 'Đoán từng chữ cái',
    win: (disp, w) => `Đúng: "${disp}", sai ${w} lần`,
    loss: (disp) => `Đèn tắt. Đáp án: "${disp}"`,
    spectator: 'Đang xem Đố Vui Đoán Chữ',
  },
  en: {
    wrong: 'Mistakes',
    prompt: 'Guess the letters',
    win: (disp, w) => `Solved: "${disp}" (${w} mistake${w === 1 ? '' : 's'})`,
    loss: (disp) => `Lantern out. Answer: "${disp}"`,
    spectator: 'Watching Riddle Hangman',
  },
};

export default {
  id: 'hangman',
  category: 'word',
  roles: ['trial', 'peril', 'boon'],
  title: {
    vi: 'Đố Vui Đoán Chữ',
    en: 'Riddle Hangman',
  },
  subtitle: {
    vi: 'Đoán chữ trước khi đèn lồng tắt',
    en: 'Guess the word before the lantern goes out',
  },
  controls: {
    vi: 'Bấm hoặc gõ chữ cái không dấu',
    en: 'Tap or type a letter',
  },
  credit: 'Papercraft Folk Riddle & Hangman — original implementation',

  mount(container, opts = {}) {
    ensureStyle(STYLE_ID, CSS);
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const T = TEXT[lang];

    container.innerHTML = '';

    if (!opts.live) {
      const wrap = document.createElement('div');
      wrap.className = 'mgh-wrap';
      wrap.innerHTML = `
        <div class="mgh-spec">
          <div style="font-size:1.9rem;margin-bottom:6px;">🏮</div>
          <div>${T.spectator}</div>
        </div>
      `;
      container.appendChild(wrap);
      return () => {};
    }

    const rand = mulberry32((opts.seed ?? 1357) ^ 0x48414e47);
    const bank = lang === 'en' ? RIDDLES_EN : RIDDLES_VI;
    const entry = bank[Math.floor(rand() * bank.length)];
    const target = entry.ans.toUpperCase();
    const targetLetters = new Set(target.replace(/[^A-Z]/g, '').split(''));

    const dq = opts.difficulty;
    const DIFF_LOOSE = dq === 'easy' || Number(dq) === 1 ? 1.25 : dq === 'hard' || Number(dq) >= 3 ? 0.8 : 1;
    const startTs = Date.now();
    const guessed = new Set();
    let wrong = 0;
    let finished = false;
    let disposed = false;

    const wrap = document.createElement('div');
    wrap.className = 'mgh-wrap';
    wrap.innerHTML = `
      <div class="mgh-head">
        <div class="mgh-pill">${T.wrong}: <strong data-el="wrong">0</strong>/${MAX_WRONG}</div>
      </div>
      <div class="mgh-stage">
        <div class="mgh-lantern" data-el="lantern"></div>
        <div class="mgh-riddle">
          <span class="mgh-cat">${entry.cat}</span>
          <div>${entry.clue}</div>
        </div>
      </div>
      <div class="mgh-word" data-el="word"></div>
      <div class="mgh-kb" data-el="kb"></div>
      <div class="mgh-status" data-el="status">${T.prompt}</div>
    `;
    container.appendChild(wrap);

    const wrongEl = wrap.querySelector('[data-el="wrong"]');
    const lanternEl = wrap.querySelector('[data-el="lantern"]');
    const wordEl = wrap.querySelector('[data-el="word"]');
    const kbEl = wrap.querySelector('[data-el="kb"]');
    const statusEl = wrap.querySelector('[data-el="status"]');

    // Keep focus off the keys so a physical Enter/Space cannot re-press the last one.
    kbEl.addEventListener('mousedown', (e) => e.preventDefault());

    // Build keyboard
    const keyBtns = {};
    for (const row of KB_ROWS) {
      const rEl = document.createElement('div');
      rEl.className = 'mgh-kb-row';
      for (const ch of row) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mgh-key';
        btn.textContent = ch;
        btn.style.setProperty('--ab', String(ch.charCodeAt(0) - 65));
        btn.addEventListener('click', () => guessLetter(ch));
        rEl.appendChild(btn);
        keyBtns[ch] = btn;
      }
      kbEl.appendChild(rEl);
    }

    function render() {
      wrongEl.textContent = String(wrong);
      lanternEl.innerHTML = lanternSvg(wrong);

      wordEl.innerHTML = '';
      const words = target.split(' ');
      for (const w of words) {
        const tok = document.createElement('div');
        tok.className = 'mgh-token';
        for (const ch of w) {
          const slot = document.createElement('div');
          slot.className = 'mgh-slot';
          if (guessed.has(ch)) {
            slot.textContent = ch;
            slot.classList.add('is-hit');
          } else if (finished) {
            slot.textContent = ch;
            slot.classList.add('is-miss');
          }
          tok.appendChild(slot);
        }
        wordEl.appendChild(tok);
      }

      for (const [ch, btn] of Object.entries(keyBtns)) {
        if (guessed.has(ch)) {
          btn.disabled = true;
          btn.classList.add(targetLetters.has(ch) ? 'is-good' : 'is-bad');
        } else if (finished) {
          btn.disabled = true;
        }
      }
    }

    function finish(won) {
      if (finished || disposed) return;
      finished = true;
      render();

      let tier = 'miss';
      let score = 0;
      let summary = '';
      if (won) {
        // The clue makes most words easy, so a clean solve alone is not rare.
        // Rank by speed against a per-word "par" (reading + ~0.9s per distinct
        // letter), with each mistake stretching the effective time by 70%.
        // Krillion = zero mistakes, par or faster, and a word with >=4 distinct
        // letters (short words can be hit by luck). Easy/hard scale the par.
        const par = (1.5 + 0.9 * targetLetters.size) * DIFF_LOOSE;
        const ratio = (Date.now() - startTs) / 1000 / par;
        const eff = ratio * (1 + 0.7 * wrong);
        if (wrong === 0 && targetLetters.size >= 4 && ratio <= 1.0) tier = 'krillion';
        else if (eff <= 1.3) tier = 'deep';
        else if (eff <= 2.3) tier = 'rare';
        else tier = 'schooler';
        score = Math.max(120, 420 - wrong * 50);
        summary = T.win(entry.disp, wrong);
        opts.music?.good?.(tier === 'krillion' ? 5 : 3);
      } else {
        const revealed = [...targetLetters].filter((ch) => guessed.has(ch)).length;
        score = revealed * 12;
        summary = T.loss(entry.disp);
        opts.music?.bad?.();
      }

      statusEl.textContent = summary;
      opts.done?.({ tier, score, summary });
    }

    function guessLetter(ch) {
      if (finished || disposed || guessed.has(ch) || !/^[A-Z]$/.test(ch)) return;
      guessed.add(ch);
      if (targetLetters.has(ch)) {
        opts.music?.good?.(1);
        const allFound = [...targetLetters].every((l) => guessed.has(l));
        if (allFound) {
          finish(true);
          return;
        }
      } else {
        wrong++;
        opts.music?.bad?.();
        if (wrong >= MAX_WRONG) {
          finish(false);
          return;
        }
      }
      render();
    }

    function onKeyDown(e) {
      if (finished || disposed || e.ctrlKey || e.metaKey || e.altKey) return;
      if (wrap.isConnected === false) return;
      const tg = e.target;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || ''))) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        guessLetter(e.key.toUpperCase());
      }
    }
    window.addEventListener('keydown', onKeyDown);

    render();

    // v12: what a watcher sees (spectate.js): the word with the letters found so far (blanks stay blank), the keys used, the riddle
    opts.watch?.(() => {
      const COLS = 14, rows = Math.max(1, Math.ceil(target.length / COLS));
      const w = gridView(Math.min(COLS, Math.max(1, target.length)), rows, 0);
      for (let i = 0; i < target.length; i++) {
        const ch = target[i]; if (ch === ' ') continue;
        w.k[i] = guessed.has(ch) ? 4 : 1; if (guessed.has(ch)) w.t[i] = ch;
      }
      const kb = gridView(13, 2, 14);
      for (let i = 0; i < 26; i++) {
        const ch = String.fromCharCode(65 + i); kb.t[i] = ch;
        if (guessed.has(ch)) kb.k[i] = targetLetters.has(ch) ? 4 : 7;
      }
      return { g: [w, kb], n: `${entry.cat}: ${entry.clue}` };
    });

    return function cleanup() {
      disposed = true;
      window.removeEventListener('keydown', onKeyDown);
    };
  },
};
