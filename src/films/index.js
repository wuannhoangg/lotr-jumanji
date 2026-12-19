// Sổ đăng ký 20 phim giấy 3D ("films") và bảng sự kiện -> phim (FILM_HOOKS).
// Nhẹ: không nạp three hay cảnh nào cho tới khi phát (player.js nạp động từng nhóm cảnh). Chưa nối vào main.js.
// Quan hệ với cinematic.js: cinematic.js là 6 phim giấy dựng bằng papercraft chạy trên scene của game; films là bộ khác (cảnh riêng,
// vẽ bằng renderer của game, dựng và dọn sạch mỗi lần). Xem docs/INTEGRATION-films.md.

/** group: story | biome | fx | race (tên module cảnh). range: [từ, đến] giây nguồn của bản đầy đủ (0..10); short: [từ, đến] của bản rút gọn. */
export const FILMS = [
  { id: 1, group: 'story', hook: 'start', title: { vi: 'Chuyến đi bắt đầu', en: 'The journey begins' }, range: [0, 10], short: [0, 5] },
  { id: 2, group: 'story', hook: 'enter:mine', title: { vi: 'Cổng đá Hầm Mỏ', en: 'The gate of the Deep Mine' }, range: [0, 10], short: [0, 6] },
  { id: 3, group: 'story', hook: 'ringfall', title: { vi: 'Nhẫn rơi xuống vực', en: 'The ring falls' }, range: [0, 10], short: [0, 6] },
  { id: 4, group: 'story', hook: 'sacrifice', title: { vi: 'Cổng Hi Sinh', en: 'The Sacrifice Gate' }, range: [0, 10], short: [0, 6] },
  { id: 5, group: 'story', hook: 'win', title: { vi: 'Nhẫn tan trong lửa', en: 'The ring melts in fire' }, range: [0, 10], short: [0, 6] },
  { id: 6, group: 'story', hook: 'lose', title: { vi: 'Con mắt bóng tối', en: 'The eye of shadow' }, range: [0, 10], short: [0, 6] },
  { id: 7, group: 'biome', hook: 'enter:hills', title: { vi: 'Đồi Xanh', en: 'The Green Hills' }, range: [0, 10], short: [0, 5] },
  { id: 8, group: 'biome', hook: 'enter:oldwood', title: { vi: 'Rừng Cổ Thụ', en: 'The Old Wood' }, range: [0, 10], short: [0, 5] },
  { id: 9, group: 'biome', hook: 'enter:mine2', title: { vi: 'Hầm Mỏ Pha Lê', en: 'The Crystal Mine' }, range: [0, 10], short: [0, 5] },
  { id: 10, group: 'biome', hook: 'enter:fen', title: { vi: 'Đầm Sương', en: 'The Misty Fen' }, range: [0, 10], short: [0, 5] },
  { id: 11, group: 'biome', hook: 'enter:sky', title: { vi: 'Đảo Trời', en: 'The Sky Isles' }, range: [0, 10], short: [0, 5] },
  { id: 12, group: 'biome', hook: 'enter:volcano', title: { vi: 'Núi Lửa', en: 'Fire Mountain' }, range: [0, 10], short: [0, 5] },
  { id: 13, group: 'fx', hook: 'die:max', title: { vi: 'Tám điểm!', en: 'An eight!' }, range: [0, 10], short: [0, 4] },
  { id: 14, group: 'fx', hook: 'fx:shadow_surge', title: { vi: 'Bóng tối dâng', en: 'Shadow surges' }, range: [0, 10], short: [0, 4] },
  { id: 15, group: 'fx', hook: 'fx:lantern_boon', title: { vi: 'Đèn lồng ban phước', en: 'Lantern blessing' }, range: [0, 10], short: [0, 4] },
  { id: 16, group: 'fx', hook: 'fx:sandglass_rush', title: { vi: 'Cát chảy nhanh', en: 'The sand runs fast' }, range: [0, 10], short: [0, 4] },
  { id: 17, group: 'race', hook: 'race:wizard', title: { vi: 'Pháp sư tỏa sáng', en: 'The Wizard shines' }, range: [0, 10], short: [0, 4] },
  { id: 18, group: 'race', hook: 'race:foxkin', title: { vi: 'Tàn Vĩ Hồ Tộc', en: 'Brokentail Foxkin' }, range: [0, 10], short: [0, 4] },
  { id: 19, group: 'race', hook: 'race:ravenkin', title: { vi: 'Ô Nha Tộc lướt gió', en: 'Ravenkin on the wind' }, range: [0, 10], short: [0, 4] },
  { id: 20, group: 'race', hook: 'boss', title: { vi: 'Bế Môn Vương xuất trận', en: 'The Gate Lord arrives' }, range: [0, 10], short: [0, 5] },

  // 10 trận đánh boss (16 giây; bản rút gọn ~8 giây = chạy nhanh gấp đôi). Boss là boss giấy của game (bestiary.NAMES giữ nguyên tên).
  { id: 'boss01', n: 1, group: 'boss', boss: 'rootking', hook: 'bosswin:rootking', title: { vi: 'Vô Danh Căn Vương', en: "The Nameless Rootking" }, range: [0, 16], short: [0, 16], shortRate: 2 },
  { id: 'boss02', n: 2, group: 'boss', boss: 'brineemperor', hook: 'bosswin:brineemperor', title: { vi: 'Uyên Hải Đế', en: "The Brine Emperor" }, range: [0, 16], short: [0, 16], shortRate: 2 },
  { id: 'boss03', n: 3, group: 'boss', boss: 'shadowmother', hook: 'bosswin:shadowmother', title: { vi: 'Bách Ảnh Mẫu', en: "The Mother of a Hundred Shadows" }, range: [0, 16], short: [0, 16], shortRate: 2 },
  { id: 'boss04', n: 4, group: 'boss', boss: 'mirrorqueen', hook: 'bosswin:mirrorqueen', title: { vi: 'Toái Kính Hậu', en: "The Shattered Mirror Queen" }, range: [0, 16], short: [0, 16], shortRate: 2 },
  { id: 'boss05', n: 5, group: 'boss', boss: 'spiderqueen', hook: 'bosswin:spiderqueen', title: { vi: 'Lâm Chu Hậu', en: "The Forest Spider Queen" }, range: [0, 16], short: [0, 16], shortRate: 2 },
  { id: 'boss06', n: 6, group: 'boss', boss: 'frosttitan', hook: 'bosswin:frosttitan', title: { vi: 'Cổ Băng Cự Nhân', en: "The Elder Frost Titan" }, range: [0, 16], short: [0, 16], shortRate: 2 },
  { id: 'boss07', n: 7, group: 'boss', boss: 'idolcolossus', hook: 'bosswin:idolcolossus', title: { vi: 'Liệt Thần Tượng', en: "The Cracked Colossus" }, range: [0, 16], short: [0, 16], shortRate: 2 },
  { id: 'boss08', n: 8, group: 'boss', boss: 'magmaking', hook: 'bosswin:magmaking', title: { vi: 'Dung Nham Vương', en: "The Magma King" }, range: [0, 16], short: [0, 16], shortRate: 2 },
  { id: 'boss09', n: 9, group: 'boss', boss: 'gatelord', hook: 'bosswin:gatelord', title: { vi: 'Bế Môn Vương', en: "The Gate Lord" }, range: [0, 16], short: [0, 16], shortRate: 2 },
  { id: 'boss10', n: 10, group: 'boss', boss: 'eyeofnight', hook: 'bosswin:eyeofnight', title: { vi: 'Nguyệt Nhãn', en: "The Eye at Night's End" }, range: [0, 16], short: [0, 16], shortRate: 2 },
];

const BY_ID = new Map(FILMS.map((f) => [f.id, f]));
/** Nhận 7, '7', 'f07', 'film7'. Trả về mô tả phim hoặc undefined. */
export function filmDef(id) {
  if (typeof id === 'string' && /^boss/i.test(id)) return BY_ID.get('boss' + String(parseInt(id.replace(/\D/g, ''), 10)).padStart(2, '0'));
  const n = typeof id === 'number' ? id : parseInt(String(id).replace(/\D/g, ''), 10);
  return BY_ID.get(n);
}

/**
 * Bảng sự kiện game -> id phim (xem docs/INTEGRATION-films.md để biết điểm gắn trong mã).
 * Khóa 'enter:<vùng>' dùng khóa vùng trong BOARD_KEYS. Hai vùng chưa có cảnh riêng (windpeak, goldriver, glass, ice, coast, jungle)
 * không có phim; vùng `mine` dùng phim 2 ở lần đầu (cổng) và có thể thêm phim 9 làm bản thứ hai.
 */
export const FILM_HOOKS = {
  start: 1,
  'enter:hills': 7,      // vùng đầu: phim 1 đã phát lúc bắt đầu ván; 7 chỉ dùng khi không có phim 1
  'enter:oldwood': 8,
  'enter:mine': 2,
  'enter:mine2': 9,      // tuỳ chọn: phát sau phim 2 hoặc thay thế
  'enter:fen': 10,
  'enter:sky': 11,
  'enter:volcano': 12,
  ringfall: 3,
  sacrifice: 4,
  win: 5,
  lose: 6,
  'die:max': 13,
  'fx:shadow_surge': 14,
  'fx:lantern_boon': 15,
  'fx:sandglass_rush': 16,
  'race:wizard': 17,
  'race:foxkin': 18,
  'race:ravenkin': 19,
  boss: 20,                // boss xuất hiện (ô gate/doom), cả khi sắp thua
  bosslose: null,          // thua boss (hi sinh, thua ở núi lửa): không phát cảnh kết liễu; dùng 20 (boss) hoặc không phát gì
  'bosswin:rootking': 'boss01',
  'bosswin:brineemperor': 'boss02',
  'bosswin:shadowmother': 'boss03',
  'bosswin:mirrorqueen': 'boss04',
  'bosswin:spiderqueen': 'boss05',
  'bosswin:frosttitan': 'boss06',
  'bosswin:idolcolossus': 'boss07',
  'bosswin:magmaking': 'boss08',
  'bosswin:gatelord': 'boss09',
  'bosswin:eyeofnight': 'boss10',
};

/** Vùng -> phim (hoặc null nếu vùng đó không có cảnh riêng). */
export const filmForRegion = (key) => FILM_HOOKS['enter:' + key] ?? null;

// ---- chính sách phát ------------------------------------------------------------------------------------------
// Phim cốt truyện (1-12): phát bản đầy đủ khi người dùng bật phim. Phim hiệu ứng (13-20) lặp nhiều lần trong một ván nên:
//  - chỉ phát bản rút gọn (short), tối đa 1 lần cho mỗi (người chơi, vòng) và tối đa MAX_FX_PER_GAME lần mỗi ván;
//  - không phát khi chế độ nhẹ trên điện thoại (lowfx) hoặc khi người dùng tắt phim;
//  - lần đầu của mỗi phim hiệu ứng trong ván được phép phát, các lần sau chỉ phát khi trúng cơ hội FX_REPEAT_CHANCE.
export const MAX_FX_PER_GAME = 8;
export const FX_REPEAT_CHANCE = 0.34;
export const isFx = (id) => ['fx', 'race'].includes(filmDef(id)?.group);
export const isBossFight = (id) => filmDef(id)?.group === 'boss';
/** Phim trận đánh boss khi cả đoàn THẮNG boss có khóa bossKey (bestiary): 'boss01'..'boss10' hoặc null. */
export const bossWinFilm = (bossKey) => FILM_HOOKS['bosswin:' + bossKey] ?? null;

/**
 * Quyết định có phát phim `id` lúc này không. ctx: { cineOn (người dùng bật phim), lowfx, phone, end (phim kết thúc ván: luôn đầy đủ), pid, round, memo, rand }.
 * memo là đối tượng bền theo ván do nơi gọi giữ (vd st.film = {}); hàm ghi dấu vào đó. Trả về 'full' | 'short' | false.
 */
export function filmGate(id, ctx = {}) {
  const def = filmDef(id);
  if (!def || !ctx.cineOn) return false;
  if (ctx.end) return 'full';     // phim kết thúc ván (thắng/thua, boss cuối): luôn đầy đủ, trên mọi máy
  if (isBossFight(id)) {          // chỉ phát khi thắng boss; điện thoại ở chế độ nhẹ: bản rút gọn 8 giây; ván online/bot do nơi gọi quyết
    return ctx.lowfx || ctx.phone ? 'short' : 'full';
  }
  if (!isFx(id)) return 'full';
  if (ctx.lowfx && ctx.phone) return false;
  const memo = ctx.memo || {};
  const key = `${ctx.pid ?? 0}:${ctx.round ?? 0}`;
  if ((memo.fxCount | 0) >= MAX_FX_PER_GAME) return false;
  if (memo.fxTurn === key) return false;                         // đã có một phim hiệu ứng trong lượt này của người chơi
  const seen = memo.seen || (memo.seen = {});
  const rand = ctx.rand || Math.random;
  if (seen[id] && rand() > FX_REPEAT_CHANCE) return false;
  seen[id] = (seen[id] | 0) + 1; memo.fxCount = (memo.fxCount | 0) + 1; memo.fxTurn = key;
  return 'short';
}

/** Thời lượng thật (mili giây, tốc độ 1) của phim ở bản đầy đủ hoặc rút gọn; dùng để đặt trần chờ của đoạn chung. */
export function filmLengthMs(id, short = false) {
  const def = filmDef(id); if (!def) return 0;
  const r = short ? def.short || def.range : def.range, rate = short && def.shortRate ? def.shortRate : 1;
  return Math.round(((r[1] - r[0]) / rate) * 1000);
}

/** Có nên bật phim theo cách main.js đang làm (khóa paperring.cine, ?auto, &cine) không. */
export function filmsEnabled() {
  try {
    const q = new URLSearchParams(location.search);
    const stored = JSON.parse(localStorage.getItem('paperring.cine'));
    const on = stored == null ? true : !!stored;
    return on && (!q.has('auto') || q.has('cine'));
  } catch { return true; }
}
