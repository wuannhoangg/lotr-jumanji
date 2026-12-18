# INTEGRATION-menace: lớp đe doạ cho quái và boss trên sân khấu

Agent `menace`, đợt 6 (DESIGN-V8E mục 5). Không sửa hình quái (`monsters*.js`, `bosses.js` do agent `faces` giữ).

## Thay đổi
- `src/menace.js` (mới): `applyMenace(world, hinge, info, opts)` trả controller gắn vào `hinge.menace`.
  - `info = {key, boss, kind}`: `key` chọn kiểu tấn công (lao / nhổ / giáng) và màu mắt; `kind` = `doom|gate` dùng kiểu giáng xuống; `boss` là cỡ boss.
  - Controller: `attack(heroGroup)` (trả lời sai), `cower()` (trả lời đúng), `level` 0..1 (sai +0.35, đúng −0.5).
  - Cỡ: quái thường ×1.4 (cao < 4 đơn vị), ×1.33 (< 6.5), ×1.25 (lớn hơn); boss ×1.15 trên nền 0.5 đã có.
  - Mắt: hai sprite cộng sáng + hạt cầu, đặt theo hộp bao khi đứng thẳng ở 80% chiều cao; đỏ, một số quái vàng; chớp mắt, nhấp nháy.
  - Bóng đổ: đốm mờ kéo dài về phía quân. Đèn đỏ: một `PointLight` thêm vào `world.stage` một lần (số đèn cố định), cường độ theo `vis`. Nền sân khấu ngả đỏ rượu.
  - Tàn lửa và khói: pool sprite quanh chân. Hạt bụi: pool hộp giấy (`chip`) khi đập và khi hất quân.
  - Nghỉ: thở, đung đưa, run nhẹ khi giận, gầm lao nửa bước mỗi 4–8 s khi `level > 0.45`.
  - Tấn công sai: thu mình, lao tới (`lunge`), giật rồi cắn (`snap`) hoặc rướn rồi giáng (`slam`, dùng cho boss). Khi chạm, quân bị hất lùi và nghiêng, rồi đứng dậy (1.1 s).
  - Đúng: co rúm, lùi, lảo đảo. Quái không biến mất; `surface()` hạ nó như trước.
  - Âm thanh: `voice()` tổng hợp WebAudio (dao động + vibrato + tiếng thở nhiễu lọc), nối vào `world.sound.chain.master`. Gầm trầm cho boss (52→34 Hz, 1.5 s), gầm thường (110→72 Hz, 0.8 s). Tiếng đập: sine trượt tần số.
  - Rung camera: `world.camShake = {amp, dur, until}`. Khi trồi lên (p vượt 0.97) nhẹ, khi lao sai mạnh hơn, boss mạnh nhất.
- `src/world.js` (sửa nhỏ, 5 chỗ):
  - `import { applyMenace }`.
  - `_stageMonster(key, src, tile, kind)`: gọi `applyMenace` cuối hàm. `dive()` truyền `kind`.
  - `react(good)`: nếu có `creature.menace` thì `cower()` hoặc `attack(hero.group)`; không có thì giữ đường cũ.
  - `_placeCam()`: cộng rung khi `world.t < camShake.until`.
- `world.menace`: mặc định bật. `world.menace = false` tắt hẳn (quay về hoạt ảnh cũ). `?lowfx` (`world.lowfx`): bỏ tàn lửa, khói, đèn đỏ và nền ngả đỏ; giữ mắt, bóng, rung, lao và âm thanh.

## Kiểm
- `node --check src/menace.js src/world.js`: đạt.
- Ảnh GPU (d3d11) qua `scratchpad/menace-shot.mjs` (Playwright, bấm Bắt đầu, bỏ qua hộp thoại, `__world.dive(5, {kind, monster:{monster:key}})`, rồi `react(false)` và `react(true)`). Thư mục ảnh: `E:\paperring\shots\menace\` (`sweep/` và `t2/`).
- Lỗi console và pageerror: xem `sweep.json` (trường `errors`, `nerr`).
- FPS (rAF, 3 s, GPU, vsync 60): xem `sweep.json` (`fps`). Phần thêm là ~20 sprite, ~28 hộp, một đèn điểm; không có hạt lớn.

## Chưa làm / hạn chế
- Âm thanh chỉ kiểm bằng mã, chưa nghe. Chỉ phát khi `world.sound` đã mở khoá (sau cú bấm đầu tiên).
- Bóng đổ là đốm phẳng, không phải bóng đổ thật; khớp với hướng quân nhưng không theo hình quái.
- Vị trí mắt là ước lượng từ hộp bao; quái có đầu lệch giữa có thể cần chỉnh `cx`, `sep`, `eyeY` trong `applyMenace`.
- Chưa thử online (`?net=local`), không ảnh hưởng vì host vẫn quyết định và `react` chạy trên mọi máy.
