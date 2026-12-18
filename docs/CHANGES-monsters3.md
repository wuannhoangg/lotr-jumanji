# Thay đổi của monsters3 (đợt 8)
- Mới: `src/rise.js`, `src/monsters3.js`, `test/creatures3.html`, `docs/INTEGRATION-monsters3.md`, `docs/MODEL-REVIEW.md`.
- Sửa: `src/heroes.js` (hàm `foxkin`: đổi `tail(s)` và vị trí chóp đuôi, đuôi xuống sát đất thay vì hất lên như tay; `KQ` vết tro cũng dời theo).
- Không đổi API của `buildMonster`, `buildMonster2`, `buildBoss`, `buildHero`.
- Chưa đổi `world.js` (cần thay `a.set(1, 0.55)` bằng `applyRise(this, a, {delay: 0.55})`, xem INTEGRATION-monsters3.md).
