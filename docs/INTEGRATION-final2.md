# Tích hợp cuối bản 8 (gameplay3) — kết quả thật

Ngày: 2026-12-18. Làm theo `<thư mục làm việc>/tmp/prompts/gameplay3.md` (bước 1–6). Ảnh, báo cáo JSON và script kiểm thử nằm ngoài repo, ở `<thư mục làm việc>/shots/gp3/`, `<thư mục làm việc>/tmp/gp3/` và log `<thư mục làm việc>/logs/gameplay3_progress.txt`. Máy chạy kiểm thử: Windows, 12 luồng CPU, 32 GB RAM, Chrome headless + SwiftShader (render bằng CPU), máy có nhiều Chrome headless của agent khác chạy song song.

## 1. Kết quả theo từng bước

### Bước 1 — 3 tộc mới (Tàn Vĩ Hồ Tộc, Ô Nha Tộc, Tịch Căn Mộc Nhân)

Đã có trong `src/races.js` (8 tộc) và được nối đầy đủ:

| khóa | vi / en | màu | hiệu ứng (`effect`) | tác dụng |
|---|---|---|---|---|
| `foxkin` | Tàn Vĩ Hồ Tộc / Brokentail Foxkin | cam đất | `trapImmune` | Trượt câu ở ô Bẫy không bị giữ lại (`trapped = 0`) |
| `ravenkin` | Ô Nha Tộc / Ravenkin | xanh đen | `riderImmune` | Kỵ sĩ đen không chặn đường, không bị chọn làm mục tiêu săn |
| `treefolk` | Tịch Căn Mộc Nhân / Hushroot Treefolk | xanh rêu | `gateBonus` | Ở lại giữ Cổng Hi Sinh: Bóng tối −3 thay vì −2 |

- Màn hình bắt đầu có 8 nút `.racechip` cho mỗi người chơi (role radio, màu `--race`, lớp `.on`, mô tả kỹ năng tộc đang chọn; mặc định mỗi người một tộc khác nhau).
- `createGame` trong `src/rules.js` đặt `effect` mặc định cho 3 tộc mới; **đã sửa lỗi** trong `gateSacrifice`: điều kiện cũ kiểm `q.race === 'gateBonus'` (sai) → nay `q.race === 'treefolk'`.
- Đã sửa `setSpeed` chưa được nạp trong `main.js` và thêm xử lý `?speed=N` / `?auto` (mặc định tốc độ 5 cho bot).
- Kiểm chứng: kịch bản trình duyệt (trong `tech.mjs`): foxkin trả lời sai ô Bẫy → `trapped = 0`; đối chứng treefolk trả lời sai → `trapped = 1`; Cổng Hi Sinh với treefolk: Bóng tối 5 → 2; `riderTarget` bỏ qua ravenkin (test luật). Kiểm thử Node: `tools/test_board.mjs` (seed mẫu: 336 node, 10 vùng, 30 ngã ba, 9 cổng), `tools/test_rules.mjs 300`: thắng 59, đầy Bóng tối 183, cả đội ngã 58, kẹt 0, lỗi 0.

### Bước 2 — Kiểm tra bằng ảnh (đọc ảnh thật) và sửa lỗi thấy được

Ảnh trong `<thư mục làm việc>/shots/gp3/` (`step2-*.png`):

| ảnh | nội dung đã kiểm |
|---|---|
| `step2-start-8races.png`, `step2-start-4p.png` | màn hình bắt đầu 1 người và 4 người, đủ 8 nút tộc, mô tả kỹ năng, nút Bắt đầu dính dưới danh sách |
| `step2-board-pawns.png` | quân giấy của người chơi trên bàn cờ (cao ~60–90 px, đọc được), 4 quân đứng ô đầu |
| `step2-fork.png` | trang chọn ngã ba, 2–3 nút nhánh có nhãn gợi ý (không lặp nhãn + thẻ) |
| `step2-trial-dive.png`, `step2-gate-boss.png` | quái giấy hiện trên sân khấu tròn khi `dive` (quái thường vùng và boss vùng), trang `say` tên + lời dẫn + hiệu ứng |
| `step2-gate-choice.png` | trang lựa chọn Cổng Hi Sinh (Ở lại / Liều) |
| `step2-region-desert.png`, `step2-region-snow.png`, `step2-region-volcano.png` | vùng Sa Mạc Thuỷ Tinh, Núi Tuyết, Núi Lửa: nhãn `Vùng 8/10`, `9/10`, `10/10`, cảnh vật và mặt đất riêng |
| `step2-phone-start.png`, `step2-phone-board.png` | điện thoại 390×844: không tràn ngang (`scrollW/clientW 390/390`), camera lùi theo tỉ lệ |
| `step2-gravestone.png` | bia mộ giấy thay quân khi người chơi ngã (`.fallen`) |
| `step2-chat-*.png` | chat online 2 tab `?net=local` (sảnh chờ và trong ván) |

Lỗi sửa được trong/ sau bước này:
- **`pickRing` (main.js)**: `R.applyMove` đặt `st.ring.holder = pid` trước khi `pickRing` chạy nên nhánh thoát sớm bỏ qua `syncRing()` → nhẫn 3D nằm lại trên ô. Nay `if (st.ring.holder === pid) { syncRing(); return; }` và đã kiểm lại trong `tech.mjs` (nhẫn nhảy lên quân).
- **Camera/quân giấy (world.js)**: `PAWN_H = 5.0`; `_resize()` tính `fitK = clamp(1.15 / aspect, 1, 2.1)`, `defaultDist = round(62 * fitK)`; `_followTarget` nhìn về trước theo `_laneAhead`; `focusFork(forkId)` lùi vừa đủ thấy cả ngã ba `clamp((40 + span*1.25)*fitK, 54, 260)`.
- **Nhãn ngã ba**: gợi ý của nhánh đã có thì không chèn thêm thẻ (hết lặp).
- **Tên khách online** để trống: tự thành "Khách"/"Guest".
- Chat online (`chat.mjs`): 8/8 PASS, 0 lỗi trang (sảnh chờ + trong ván, hai chiều).

### Bước 3 — Bot tự chơi (`?auto`, mỗi cấu hình ≥ 1 ván trọn, 0 lỗi trang)

Chạy bằng `<thư mục làm việc>/tmp/gp3/bots.mjs` (Playwright, Chrome headless SwiftShader, 960×600, `?lowfx&speed=20&tick=40`, skill 0.6, chờ `window.__metrics.done`), kết quả trong `<thư mục làm việc>/shots/gp3/bot_dev.json`:

| cấu hình | cách chạy | kết quả ván | lượt | thời gian ván (`ms`) | thời gian tường | thang điểm | nhánh `safe/boon/peril/deadly` | cổng `ở lại/liều` | trao nhẫn | lựa chọn | người ngã | tộc | lỗi trang |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| vi 2 người | `?auto&lang=vi&players=2&skill=0.6&lowfx&speed=20`, 960×600, tick 40 (`bot_dev.json`) | **thắng**, điểm [325, 410] | 36 | 615,7 s (615.742 ms) | 643,9 s | rare 6, krillion 2, schooler 3, miss 1 (13 câu) | 10 / 18 / 21 / 0 | 0 / 0 | 6 | 101 | 0 | hobbit, elf | **0** |
| vi 4 người | `?auto&lang=vi&players=4&skill=0.6&lowfx&speed=20`, 800×500, tick 30 (`bot_dev2vi4.json`) | **thắng**, điểm [695, 445, 415, 360] | 81 | 992,1 s (992.106 ms) | 1044,2 s | rare 14, krillion 4, schooler 6, deep 3, tooclever 2, plankton 2, miss 7 (41 câu) | 58 / 47 / 51 / 16 | 0 / 1 | 10 | 240 | 0 | hobbit, elf, dwarf, wizard | **0** |
| en 2 người (Krillion Daily Dive) | `?auto&lang=en&players=2&skill=0.6&lowfx&speed=20`, 800×500, tick 30 (`bot_dev2en2.json`) | **thắng**, điểm [435, 85] | 29 | 408,3 s (408.264 ms) | 470,7 s | deep 4, rare 2, schooler 1, miss 3 (11 câu) | 8 / 9 / 9 / 5 | 0 / 0 | 1 | 35 | 1 | hobbit, elf | **0** |

- Cả 3 cấu hình đều **thắng trọn ván**, `window.__metrics.errors` rỗng và 0 `pageerror`/`console.error`. Tổng số câu bot trả lời: 13 + 41 + 11 = 65; tổng lựa chọn UI: 101 + 240 + 35 = 376; bot có đi cả nhánh Tử địa (16 lần ở vi4, 5 lần ở en2, 0 ngã ở vi4/vi2, 1 ngã ở en2), Cổng Hi Sinh (vi4 liều 1 lần), trao nhẫn (6 + 10 + 1 = 17 lần). Số đếm thang điểm có thể ít hơn `answers` 1–3 câu vì câu cuối ở Núi Lửa/trang kết thúc không đi qua thẻ `.tier`.
- Đợt chạy đầu (cùng script, `--timeout 1000000`, 960×600, tick 40): `vi2` xong (số ở bảng trên); `vi4` và `en2` chạm trần 1000 s khi **vẫn đang tiến triển bình thường** (0 lỗi): `vi4` 81 lượt, 42 câu, 264 lựa chọn, đang ở vùng 6/11, vòng 21, Bóng tối 0; `en2` 56 lượt, 29 câu, 141 lựa chọn, đang ở **vùng 11/11 Núi Lửa** ("Fire Mountain"), vòng 28, Bóng tối 4, 18 lần nhánh Tử địa. Vì vậy đã chạy lại riêng `vi4` và `en2` với `--timeout 3000000` và cửa sổ 800×500 (nhanh hơn ~35%): cả hai xong trọn ván như bảng (ván `vi4` mới 81 lượt / 992 s; ván `en2` mới 29 lượt / 408 s — mỗi lần tải là bàn ngẫu nhiên mới nên số lượt khác lần trước).
- `bot_dev.json` lưu cả 3 lần chạy đầu; `bot_dev2vi4.json`, `bot_dev2en2.json` lưu lần chạy lại; `bot_single.json` lưu ván trên bản 1 file (mục Bước 5).

- Ghi chú: lần chạy đầu (`?auto&speed=5`, 1280×800, hậu kỳ bật, không `lowfx`) bị quá thời gian ở 36 lượt/682 s (ván chưa xong, 0 lỗi) vì SwiftShader render ~1,6 fps và máy đang bận; đây là giới hạn tốc độ render CPU chứ không phải bot kẹt (trang vẫn đang chạy tiếp: `panelKind: choice`, "Ngã ba: chọn đường đi"). Vì vậy các ván trọn được chạy với `?lowfx&speed=20`, tick 40, 960×600.
- Bot bấm UI thật: chọn nhánh ở ngã ba (đếm theo nhãn gợi ý, có cả nhãn tiếng Anh), Cổng Hi Sinh liều 80%, trao nhẫn giữ 80%, trả lời câu hỏi theo `skill`.
- Số `ms` trong bảng là thời gian ván do `window.__metrics` ghi (từ lúc bấm bắt đầu đến khi hết ván); "thời gian tường" là thời gian chạy thật của script. `bots.mjs` lúc đầu tính `seconds = elapsed / 10 / 10` (chia 100, in ra số lớn gấp 10 lần thực); đã sửa thành `/ 100 / 10` trước khi chạy lại `vi4`/`en2` và ván `dist`. Riêng `bot_dev.json` (3 lần chạy đầu) được vá lại: `seconds` = số thật, `secondsRaw` = số script in ra lúc đó, kèm trường `note`.
- Không phải lần nào bot cũng gặp Cổng Hi Sinh/nhánh Tử địa: `gates`/`lanes.deadly` có thể bằng 0 khi bot đi toàn nhánh an toàn.

### Bước 4 — Kiểm thử kỹ thuật, FPS và dọn vùng

**`tech.mjs` → `tech_report.json`: 21 PASS / 0 FAIL, 0 lỗi trang.** Gồm:
- màn hình bắt đầu 8 tộc áp `effect` đúng cho ghế (kể cả 3 tộc mới);
- foxkin `trapImmune` (`trapped 0`) và đối chứng treefolk (`trapped 1`);
- Cổng Hi Sinh: người ở lại thành bia mộ giấy `.fallen`; treefolk `gateBonus` Bóng tối 5 → 2; đồng đội chuyển tới ô gộp/kế tiếp (node 86, 87; join 86); nhẫn giao cho người sống còn lại (holder 2);
- nhẫn rơi: người giữ ngã ở Tử địa → nhẫn nằm tại ô (holder null, lưới nhẫn trong cảnh tại node); đi qua ô đó thì nhặt được (holder 1, node null); lưới nhẫn nhảy lên quân mới giữ;
- lưu/tải ván: `localStorage paperring.save` bản v4; tải lại dựng đúng bàn theo `seed` (1586471988); khôi phục vị trí quân, Bóng tối, lượt, vòng, điểm độ sâu, tộc, nhẫn đang rơi, quân đứng đúng ô; nhãn nút "Tiếp tục ván đang chơi (2 người, vùng 2/12)".

**FPS** đo bằng vòng `requestAnimationFrame` (5 s, trên bàn đã mở hết vùng, 1280×800, headless SwiftShader):

| cách đo / cấu hình | fps | vùng dựng | ô | geometry | texture | draw call | ghi chú |
|---|---|---|---|---|---|---|---|
| `fps.mjs` giữ tất cả vùng (`autoDispose=false`), hậu kỳ bật | 1,8 | 11/11 | 369 | 618 | 395 | — | trước khi dọn vùng |
| `fps.mjs` mặc định (dọn vùng), hậu kỳ bật | 1,5 | 3/7 | 102 | 151 | 134 | — | |
| `fps.mjs` mặc định + `?lowfx` | 7,5 | 3/9 | 102 | 124 | 124 | 214 | |
| `tech.mjs` giữ tất cả vùng, hậu kỳ bật (bàn 8 vùng) | 1,7 | 8/8 | 267 | 445 | 336 | — | |
| `tech.mjs` mặc định, hậu kỳ bật | 1,6 | 3 | 103 | 135 | 136 | — | |
| `tech.mjs` mặc định + `?lowfx` | 7,0 | 3 | 109 | 134 | 143 | 232 | |
| `tools/shot.mjs --jsfile fps_shot.js` `?lowfx` | 8,1 (median 117 ms, p95 168 ms) | 3/12 | 109 | 129 | 124 | 235 | `step4-fps-shot-lowfx.png`, 0 lỗi |
| `tools/shot.mjs --jsfile fps_shot.js` hậu kỳ bật | 1,1 (median 800 ms, p95 1250 ms) | 3/8 | 103 | 139 | 132 | 1 (lượt post) | `step4-fps-shot-post.png`, chạy lúc máy đang bận bot khác |

- **Dọn vùng (`src/world.js`)**: `_disposeTree(root, keepMats)` giải phóng geometry, material và texture canvas riêng (giữ texture giấy, material ô dùng chung trong `_tileMats` — mảng material); `disposeRegion(ri)` gỡ ô và cảnh vật của vùng, xoá khỏi `built`; `reveal()` tự gọi cho các vùng không còn dùng, **giữ vùng hiện tại, vùng trước và mọi vùng có quân đứng** khi `world.autoDispose !== false`; `resetBoard()` dọn bàn cũ. `world.autoDispose = false` để giữ tất cả vùng (đo gốc).
- **Kết luận FPS**: dọn vùng giảm ~4× geometry, ~3× texture, ~3,5× số ô dựng so với giữ tất cả; nhưng trên SwiftShader (CPU) FPS bị chi phối bởi hậu kỳ (bật ~1–1,8 fps, tắt `?lowfx` ~7–8 fps) chứ không bởi số vùng. Chưa đo trên GPU thật.

### Bước 5 — Dọn dẹp, gói 1 file HTML và bot trên `dist/paper-ring.html`

- Đã xoá: `test/` (các trang thử cũ, có `models.html` trỏ tới `src/models.js` đã bỏ), `tools/build_solver.mjs` (nguồn krillion-solver không giấy phép, đã bỏ từ bản 7/8), `.playwright-mcp/` (ảnh chụp tạm), `dist/paper-ring-no-solver.html` (bản cũ 17/12).
- `tools/build_single.mjs`: không còn tham chiếu `.glb`/model/solver (đã sửa chú thích đầu file; kiểm bằng script: `build_single` chứa 0 lần `.glb`, `model`, `solver`, `GLTF`, `assets3d`). Bản `dist` cũng vậy: 0 lần `.glb`, `GLTF`, `bank_en_solver`, `assets3d`, `krillion-solver`, `paper-ring-no-solver`, `paperring.ensrc`, `src/models.js`, không còn `importmap`/`src/main.js` rời. (Chỉ còn tên hàm xuất `fromSolverRows` và chuỗi id cũ `source:"solver"` trong `src/quiz.js` — là mã nhập JSON ngoài, không phải dữ liệu hay model.)
- `npm i --no-save esbuild` (không có `package.json`; npm chỉ tạo `node_modules/`, không tạo `package.json`/`package-lock.json`) → `node tools/build_single.mjs` → `dist/paper-ring.html` **2.154.897 byte (2,06 MiB)** (lúc 09:27), gồm toàn bộ JS game, CSS, font Noto Serif, PeerJS. Đã xoá `node_modules/` sau khi build (`node_modules`, `package-lock.json`, `package.json` đều không còn lúc 09:54).
- **Lưu ý làm việc song song**: trong lúc tôi làm, agent khác (`wire`) vẫn sửa cùng thư mục này: commit `fd50243` lúc 10:02 (gồm các thay đổi của tôi tới lúc đó), sau đó sửa thêm `src/main.js`, `i18n.js`, `rules.js`, `story.js`, `world.js`, `monsters3.js`, `bestiary.js`, `styles.css`, `tools/shot.mjs`, thêm `docs/INTEGRATION-wire.md`, cài lại esbuild và **build lại `dist/paper-ring.html` lúc 10:49 (2.211.079 byte)** từ mã mới hơn, tạo `node_modules/` (11,3 MB) lúc 10:48 và `.git/` lúc 10:02. Ván bot trên bản 1 file ở trên chạy trên bản build 09:27 của tôi (trang nạp lúc ~10:28, trước lần build lại 10:49). Tôi không xoá `node_modules/` của `wire` vì họ đang dùng; `dist/paper-ring.html` hiện tại (2,11 MB) là bản build của `wire` từ mã hiện hành. Các bản vá của `wire` (dừng lại ở Cổng Hi Sinh trên nhánh Tử địa trong `planRoll`, nhãn "Tiếp tục ván" đọc đúng tổng số vùng của bàn đã lưu, tên mặc định theo ngôn ngữ, dọn ghế khách rời phòng, CSS) không đụng tới các hiệu ứng tộc/dọn vùng/nhặt nhẫn đã kiểm ở trên; kiểm lại trên mã hiện hành lúc 10:51: `node --check` 31/31 file `src/**/*.js` đạt, `node tools/test_board.mjs` 322 bàn "all checks passed", `node tools/test_rules.mjs 300` "all checks passed". Chưa chạy lại ván bot trọn ván trên bản `dist` mới nhất của `wire`.
- Bot trên bản 1 file qua http (`http://127.0.0.1:8765/dist/paper-ring.html?...`):

`node <thư mục làm việc>/tmp/gp3/bots.mjs --base "http://127.0.0.1:8765/dist/paper-ring.html" --tag single --only vi2 --lowfx --speed 20 --w 800 --h 500 --tick 30 --timeout 2000000` → `bot_single.json`, ảnh `bot-single-vi2.png`.

| cấu hình | kết quả | lượt | thời gian ván (`ms`) | thời gian tường | thang điểm | nhánh `safe/boon/peril/deadly` | cổng `ở lại/liều` | trao nhẫn | lựa chọn | người ngã | tộc | lỗi trang |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `dist/paper-ring.html`, tiếng Việt 2 người | **thắng**, điểm [535, 720] | 61 | 1297,8 s (1.297.752 ms) | 1331,0 s | rare 13, schooler 4, deep 2, tooclever 2, plankton 1, miss 4 (29 câu) | 48 / 33 / 33 / 0 | 0 / 2 | 6 | 182 | 1 | hobbit, elf | **0** |

Bản 1 file nạp và chơi trọn ván bình thường qua http, không lỗi trang, không lỗi console; bot có đi Cổng Hi Sinh (liều 2 lần — cả 2 lần đều không làm ai ngã), 1 người ngã ở Tử địa.

### Bước 6 — Tài liệu

- `CLAUDE.md`: viết lại cho bản 8 (bàn cờ cây quyết định `board.js`, `rules.js`, 8 tộc + hiệu ứng, hình giấy heroes/monsters/monsters2/monsters3/bosses/rise/pieces, biomes, cinematic, chat/voice/net, music, lưu ván v4, bộ câu hỏi với tiếng Anh mặc định là Krillion Daily Dive Dataset, model chấm offline, cách kiểm thử, debug).
- `TODO.md`: bản 8 — bỏ các mục đã xong (krillion-solver, chat/voice, phim cắt cảnh, `test/`), giữ việc cần người thật (online 2 máy thật, voice thật, nghe nhạc, GPU/Safari/Firefox/điện thoại thật), TURN server, vào lại giữa ván, code thu thập Gemini/YouTube chưa chạy, độ hiếm VN còn ước lượng, giới hạn model chấm, FPS thấp khi render CPU, hàng đợi qwen4.
- `RULES.md`: luật bản 8 (bàn cây quyết định 5–12 vùng, bảng 8 tộc, trao nhẫn, ngã ba, các loại ô, 16 hiệu ứng quái, thang độ hiếm, nhẫn rơi, thắng/thua, màn hình bắt đầu, chat/voice online).
- `CREDITS.md`: papercraft (MIT), Krillion Daily Dive Dataset (CC BY 4.0) làm nguồn tiếng Anh mặc định, ý tưởng tham khảo từ lotr-monopoly của chủ dự án, PeerJS, dữ liệu Gemini tiếng Việt, kênh Cương Quàng, model chấm offline, hình giấy/lời dẫn tự làm; ghi rõ krillion-solver đã bị xoá.
- `README.md`: bản 8, cấu trúc thư mục mới, `?lowfx`, `?lang=en`, `?seed=`, ô số vùng.
- `licenses/krillion-solver-NOTICE.txt`: ghi chú lịch sử rằng dữ liệu krillion-solver không còn được dùng/phát hành.
- Tài liệu này: `docs/INTEGRATION-final2.md`.

## 2. Việc chưa làm / hạn chế / lỗi còn lại

- **FPS trên GPU thật chưa đo**; trên Chrome headless + SwiftShader hậu kỳ rất nặng (~1–1,8 fps), `?lowfx` ~7–8 fps, kể cả sau khi dọn vùng. Muốn mượt trên máy yếu cần bật `?lowfx` hoặc tối ưu thêm pipeline hậu kỳ.
- **Voice (`src/voice.js`) chưa thử giữa 2 máy thật** (chỉ có PeerJS thật + HTTPS/localhost + quyền micro mới chạy; `?net=local` khoá voice). Online thật qua PeerJS (2 máy khác mạng) cũng chưa thử trong bước này — chỉ thử 2 tab cùng trình duyệt `?net=local` (ván + chat 8/8 PASS).
- **Chỉ thử trên Chromium headless** (render CPU); chưa thử Safari, Firefox, điện thoại thật, GPU thật.
- **Chưa nghe thử nhạc/âm thanh bằng tai người** (WebAudio mới đo biên độ, không lỗi).
- **Bot chạy chậm** vì phải render từng khung bằng CPU (~10 phút/ván 2 người, lâu hơn với 4 người trên máy bận); đây là giới hạn môi trường đo, không phải lỗi game.
- **Đáp án đúng ngoài mọi bảng** vẫn cần nhóm bỏ phiếu (model offline chỉ so chuỗi với đáp án có sẵn); giới hạn cố hữu của bản 7.
- `?speed` và `?auto` được thêm để kiểm thử; người chơi thường không cần dùng.
- Trong `src/quiz.js` còn tên hàm xuất `fromSolverRows` và `source:"solver"` (mã nhập JSON ngoài, không dùng dữ liệu krillion-solver) — giữ lại để tương thích định dạng nhập cũ.
- `docs/` còn các tài liệu tích hợp cũ (lịch sử, có nhắc `test/`, `.glb`, solver) — không sửa vì là biên bản từng đợt; tài liệu này là bản tổng kết bản 8.
- `data-src/` (3,77 MB) giữ 2 file JSON gốc Gemini cho công cụ sinh bank; không phải file tạm.

## 3. Kích thước file (sau dọn dẹp, không kể `node_modules`)

Đo lúc 10:52, **không kể** `.git/` (2,05 MB, `wire` tạo lúc 10:02) và `node_modules/` (11,3 MB esbuild, `wire` cài lúc 10:48): tổng **10,27 MB, 105 file** (kể cả `dist/paper-ring.html` và `data-src/`). Vài file `docs/` và `styles.css` còn được agent khác thêm/sửa sau thời điểm này nên số đếm có thể lệch nhẹ.

| nhóm | kích thước | số file |
|---|---|---|
| `src/` (mã game + `src/data/`) | 1,55 MB | 31 |
| trong đó `src/data/` | 0,92 MB | 7 |
| `vendor/` (three.js, papercraft, PeerJS) | 2,32 MB | 7 |
| `assets/fonts/` (Noto Serif + OFL) | 0,06 MB | 7 |
| `docs/` | 0,23 MB | 27 |
| `tools/` | 0,11 MB | 15 |
| `licenses/` | 0,02 MB | 6 |
| `data-src/` | 3,77 MB | 2 |
| `dist/` | 2,11 MB | 1 |

Mã nguồn chính (`src/*.js`):

| file | KB | file | KB | file | KB |
|---|---|---|---|---|---|
| `main.js` | 62,0 | `biomes.js` | 56,7 | `bestiary.js` | 55,4 |
| `bosses.js` | 53,4 | `monsters3.js` | 48,5 | `world.js` | 46,5 |
| `monsters2.js` | 45,8 | `heroes.js` | 33,9 | `cinematic.js` | 29,0 |
| `monsters.js` | 28,4 | `story.js` | 28,3 | `voice.js` | 20,4 |
| `board.js` | 20,3 | `pieces.js` | 20,0 | `i18n.js` | 19,3 |
| `rules.js` | 18,0 | `net.js` | 16,1 | `quiz.js` | 14,0 |
| `music.js` | 7,9 | `chat.js` | 7,7 | `rise.js` | 6,7 |
| `judge.js` | 4,7 | `autoplay.js` | 4,5 | `races.js` | 3,7 |

`src/data/`: `bank_en_krillion.js` 534,0 KB · `bank_vi_gemini.js` 249,3 KB · `judge_model.js` 75,2 KB · `bank_vi_genz.js` 45,9 KB · `bank_vi.js` 23,3 KB · `bank_lotr.js` 5,6 KB · `bank_vi_youtube.js` 5,2 KB.

Gốc repo: `CLAUDE.md` 24,6 KB · `DATA-VI.md` 14,0 KB · `styles.css` 13,8 KB · `RULES.md` 11,3 KB · `TODO.md` 7,6 KB · `README.md` 6,1 KB · `CREDITS.md` 5,1 KB · `index.html` 1,6 KB · `.gitignore` 0,1 KB.

`dist/paper-ring.html`: bản tôi build lúc 09:27 là 2.154.897 byte (2,06 MiB); bản hiện tại lúc 10:52 (do `wire` build lại lúc 10:49) là 2.211.079 byte (2,11 MiB). `vendor/`: `three.core.js` 1440,2 KB, `three.module.js` 643,5 KB, `paperkit-3d.js` 88,2 KB, `peerjs.min.js` 84,9 KB, `paperkit-2d.js` 71,6 KB, `paper-sound.js` 28,2 KB, `paper-motion.js` 21,9 KB.

## 4. Chạy lại kiểm thử

```
python3 -m http.server 8765            # từ gốc repo
node tools/test_board.mjs              # cấu trúc bàn theo nhiều seed
node tools/test_rules.mjs 300          # mô phỏng 300 ván ngẫu nhiên
node tools/shot.mjs "http://127.0.0.1:8765/?speed=5&lowfx" out.png --jsfile <thư mục làm việc>/tmp/gp3/fps_shot.js
node <thư mục làm việc>/tmp/gp3/tech.mjs     # 21 kiểm tra kỹ thuật (cần Playwright ở <thư mục làm việc>/tmp/pw)
node <thư mục làm việc>/tmp/gp3/chat.mjs     # online 2 tab ?net=local + chat
node <thư mục làm việc>/tmp/gp3/fps.mjs      # đo FPS 3 cấu hình
node <thư mục làm việc>/tmp/gp3/bots.mjs --tag dev --only vi2,vi4,en2 --lowfx --speed 20 --w 960 --h 600 --tick 40 --timeout 1000000
npm i --no-save esbuild && node tools/build_single.mjs   # → dist/paper-ring.html; xoá node_modules sau
node <thư mục làm việc>/tmp/gp3/bots.mjs --base "http://127.0.0.1:8765/dist/" --tag single --only vi2 --lowfx --speed 20 --w 960 --h 600 --tick 40 --timeout 1200000
```

## 5. Kết luận ngắn

Bản 8 đã đủ 6 bước của `gameplay3.md`: 3 tộc mới có hiệu ứng thật và được kiểm chứng; ảnh kiểm tra đủ 10 hạng mục; bot chơi trọn ván tiếng Việt 2 người, 4 người và tiếng Anh (Krillion Daily Dive) không lỗi trang; kiểm thử kỹ thuật 21/21 PASS (tộc, Cổng Hi Sinh, nhẫn rơi/nhặt, lưu–tải v4); có dọn vùng và số đo FPS thật (kết luận: hậu kỳ chi phối FPS trên SwiftShader, `?lowfx` nhanh ~5×); dọn sạch `test/`, `tools/build_solver.mjs`, `.playwright-mcp/`; gói 1 file `dist/paper-ring.html` 2,06 MiB chạy được qua http; tài liệu bản 8 đã cập nhật. Còn lại là các việc cần người/máy thật: online + voice 2 máy, nghe nhạc, đo FPS trên GPU thật/Safari/Firefox/điện thoại.
