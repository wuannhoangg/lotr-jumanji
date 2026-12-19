// Cài đặt ván (độ khó, thời gian, Bóng Tối ban đầu, giây mỗi câu): chỉ chủ phòng (hoặc người chơi một máy) chỉnh, và chỉ trước khi vào ván.
// File thuần, không đụng DOM: main.js, netsession.js và lobby.js dùng chung; tools/test_settings.mjs kiểm bằng node.
//   game = { diff: 1|2|3, time: 'auto' | số phút 0..120 (0 = không giới hạn), shadow: 0..6, qsec: 0..120 }
// Cài đặt cá nhân (âm lượng, nhạc, hiệu ứng, tốc độ, chế độ nhẹ, ngôn ngữ, phim) KHÔNG nằm ở đây: máy nào cũng chỉnh được lúc nào cũng được.

/**
 * Ai được chỉnh cài đặt ván lúc này. role: 'host' | 'guest' | 'solo' (một máy). started: ván đã vào (phòng đã khóa hoặc đã start()).
 * Khách không bao giờ chỉnh được; ván đã vào thì không ai chỉnh được, chủ phòng cũng vậy.
 */
export function canEditGameSettings({ role, started } = {}) {
  if (started) return false;
  return role === 'host' || role === 'solo';
}

const int = (v, lo, hi, dflt) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : dflt; };

/** Gói cài đặt từ bất kỳ nguồn nào (mạng, ô nhập): chỉ giữ trường đã biết, trong khoảng cho phép. Không phải đối tượng thì null. */
export function normGame(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return {
    diff: int(raw.diff, 1, 3, 2),
    time: raw.time === 'auto' || raw.time == null ? 'auto' : int(raw.time, 0, 120, 0),
    shadow: int(raw.shadow, 0, 6, 0),
    qsec: int(raw.qsec, 0, 120, 0),
  };
}

export const sameGame = (a, b) => !!a && !!b && a.diff === b.diff && a.time === b.time && a.shadow === b.shadow && a.qsec === b.qsec;
