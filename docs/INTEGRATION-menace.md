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

## Kiểm (bản cuối)
- `node --check src/menace.js src/world.js`: đạt.
- Ảnh GPU (d3d11, Playwright, `scratchpad/menace-shot.mjs`): bấm Bắt đầu, bỏ hộp thoại, `__world.dive(5, {kind, monster:{monster:key}})`, rồi `react(false)` (lao) và `react(true)` (co rúm). Ảnh: `<thư mục làm việc>\shots\menace\final\` (17 quái và boss, 6 khung mỗi con), `final2\` (lao đã chỉnh khoảng dừng), ghép để xem: `final\grid1..5.png`, `final2\check1..2.png`.
- Phủ: 13 quái thường (teapotbeast, bookbiter, lanternghost, yeti, skeleton, drake, balrog, dragon, nazgul, gollum, mimic, cavespider, ghost) và 4 boss (rootking, shadowmother, frosttitan, eyeofnight).
- Console và pageerror: 0 lỗi ở cả 17 lần chạy (`final\runs.jsonl`, trường `nerr`).
- Thời gian khung phía JS (`world._frame`, đo bằng cách bọc hàm, 160 khung, quái rồng): tắt menace ~0.53–0.60 ms, bật ~0.65–0.74 ms, tức +0.1 đến 0.15 ms. GPU không đo riêng. rAF ghim 60 Hz nên FPS không phản ánh được chênh lệch.
- Sửa đã làm: lao dừng theo nửa bề rộng của hình cộng 2 đơn vị (`D = dist − (halfW + 2)`), nên quái rộng không đè lên đầu quân nữa; kiểm trên `final2`.

## Còn tồn
- Lao vẫn sát đầu quân với bookbiter và balrog trong khung cao điểm (chỉ chạm mép chiếu, không đè); cần thêm cách lao lệch sang bên nếu muốn sạch hơn.
- Mắt là ước lượng từ hộp bao: drake có một chấm đỏ lơ lửng ngoài thân; boss eyeofnight đã có mắt sẵn nên mắt phụ gần như bị lấn.
- Bóng đổ là đốm phẳng, không theo hình quái.
- Âm thanh chỉ kiểm bằng mã, chưa nghe. Chỉ phát khi `world.sound` đã mở khoá.
- Harness gặp lỗi "không thấy #startBtn" ngẫu nhiên khi nhiều agent cùng dùng GPU; đã thêm thử lại 3 lần, các lần chạy cuối không lỗi.
- Chưa thử online (`?net=local`).
