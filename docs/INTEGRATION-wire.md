# Tích hợp đợt 4 (agent `wire`): ván theo hạt giống, quái theo vùng, nhân vật giấy

Trạng thái: gắn xong vào `src/main.js` và `src/world.js`. Ván bot hết ván trên bàn mới: 2 ván (2 người và 4 người, tiếng Việt). Chưa có ván hết trên 3 người và tiếng Anh (bị chậm vì máy tải nặng, xem mục 4).

## 1. Đã làm

- **Hạt giống và số vùng** (màn bắt đầu, `main.js` `setupScreen`): ô hạt giống (để trống = ngẫu nhiên; nhập số hoặc chữ đều được, chữ được băm thành số) và ô số vùng ít nhất/nhiều nhất (5..12). `cfg.seed` -> `pickRegions(seed, {min,max})` -> `R.createGame({regions, boardSeed: seed})`. Ghi hạt giống vào log đầu ván. `?seed=N` điền sẵn ô hạt giống, `?rmin=`/`?rmax=` điền số vùng. Cùng hạt giống cho cùng dãy vùng (đã kiểm: `seed=12345` luôn ra `hills, coast, goldriver, windpeak, jungle, sky, volcano`).
- **Bàn theo ván** (`world.js` `resetBoard()`): khi ván bắt đầu, world dựng lại mặt đất, ô và cảnh vật theo `currentBoard()`; bỏ `CH` hằng số lúc nạp module (giờ là `REGIONS.length`). Máy khách online nhận tin `{t:'board', regions, seed}` trước các tin `w`, rồi tự dựng bàn đó (`applyBoard`); `st` cũng kiểm tra bàn.
- **Lưu ván v4** (`saveGame`/`readSave`): `st` đã có `regions` và `boardSeed`. Ván v3 không đọc lại được (bàn cũ).
- **Quái và boss** (`main.js` `landOn`, `encounterOf`): trial/peril/trap/deadly lấy quái từ `pickMonster(st, ri, role)`; gate lấy boss cố định của vùng (`POOLS[biome].bosses`, chọn bằng `rngFrom(boardSeed, 900+ri)`); doom lấy `pickBoss(st)`. Trước trang sự kiện có một trang tên quái + lời dẫn + hiệu ứng (`say`, hai đoạn). Trên sân khấu, `#monTag` hiện tên và lời dẫn kèm hiệu ứng.
- **Dựng quái** (`world.js` `_stageMonster`): theo `MONSTER_SOURCE` (monsters / monsters2 / monsters3 / bosses). Mọi quái và boss gọi `riseUp(this, a, {delay: 0.55})` (nằm bẹp rồi dựng dậy). Boss thu về 0.6 lần (có sẵn do agent khác thêm, giữ nguyên).
- **Hiệu ứng quái** (`encounterFx` và các hàm sự kiện): mỗi câu trả lời gọi `resolveEffect(st, pid, effect, phase)` (`right` = Schooler trở lên, còn lại `wrong`). Ghi đè Bóng Tối và bước đi; đổi chỗ/kéo đồng đội được animate sau khi trang đóng (`pendingMoves`); đẩy đồng đội (`teamShifts`) xếp vào `_pendingShift`; Phục Kích (`extraQ`) hỏi thêm một câu khó sau sự kiện. Luật quiz (`quizMods`): câu dễ/khó (chọn trong 6 lượt rút), giới hạn 15 giây (`sandglass_rush`), tắt gợi ý và chữ đầu cho Elf (`mute_hints`). `Khóa Ngã Rẽ` (`fork_seal`) được `chooseLane` áp dụng bằng `R.sealedChoice`.
- **Đếm để kiểm thử**: `window.__game.encounters` ghi từng sự kiện có quái (loại, quái, hiệu ứng, vùng); `window.__game.seed` và `window.__game.regions`.
- **Nhân vật giấy**: `world.heroFigure` đã dùng `makeHero` từ `heroes.js` (8 tộc ở màn chọn tộc, 3 tộc mới có hiệu ứng `trapImmune`, `riderImmune`, `gateBonus`). Không đổi thêm.
- **CSS**: `styles.css` cuối file, hàng hạt giống và số vùng (`.seedrow`).

## 2. Kiểm thử và số liệu

Node (đầu ra thật): `node --check` mọi `src/*.js` đạt. `node tools/test_board.mjs`: `board: all checks passed`. `node tools/test_rules.mjs 1000`: xem dòng cuối (ghi ở mục 5).

Bot (`?auto&players=…&skill=0.6&tick=60`, tốc độ 5, Chrome headless qua `tools/shot.mjs` bản có timeout dài hơn; kết quả trong `<thư mục làm việc>\logs\wire_runs\*.json`):

| Ván | Người chơi | Ngôn ngữ | Vùng | Lượt | Trả lời | Kết quả | Lỗi trang | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| seed 12345 | 2 (Hobbit, Elf) | vi | 7 | 65 | 27 | thua (Bóng Tối) | 0 | 331 s, 0 người ngã, 2 lần chuyền nhẫn |
| seed 777 | 4 (Hobbit, Elf, Dwarf, Wizard) | vi | 11 | 201 | 74 | thắng | 0 | 754 s |
| seed 99 | 3 (Hobbit, Elf, Dwarf) | vi | 12 | 61 | 33 | CHƯA HẾT (hết 25 phút chờ) | 0 | máy đang tải 100% |
| seed 4242 | 2 | en | 9 | 46 | 28 | CHƯA HẾT (hết 25 phút chờ) | 0 | máy đang tải 100% |

Chưa có ván bot hết trên 3 người và tiếng Anh vì máy chạy chung nhiều agent (xem mục 4). Chưa đo số quái gặp trong ván bot (hook `encounters` được thêm sau ván 1; ván 2 không lưu số đó). Số quái và hiệu ứng theo mô phỏng luật: `test_rules` (mục 5).

Ảnh (`<thư mục làm việc>\shots\wire\`):
- `start-screen.png`: màn bắt đầu với ô hạt giống (777) và số vùng.
- `board-777-far-1.png`, `-2.png`, `-3.png`: ba vùng của cùng bàn 777 (vùng 0, 5 và 10): cây rẽ, các nhánh an toàn (xanh), có hại và tử địa (đỏ), ranh giới vùng.
- `rise-yeti-1.png` … `rise-yeti-12.png`: quái Người Tuyết, 12 khung cách 120 ms, màn hình đã ẩn. Đo bằng `window.__world.stageHinges[].p` thì p đi từ 0 lên 1 trong khi lên đứng (`rise` chạy thật).
- `boss-magmaking-2.png`: Vua Dung Nham (boss vùng núi lửa) trên sân khấu, có tên và hiệu ứng ở `#monTag`.
- `run-s12345-p2-vi.png`, `run-s777-p4-vi.png`: khung cuối các ván bot.

## 3. FPS (đo bằng rAF 4 giây, `--js`)

Môi trường: Chrome headless, WebGL phần mềm (SwiftShader), 12 nhân và đang ở 100% tải do các agent khác chạy. Số này không đại diện cho máy có GPU; cần đo lại trên máy thật.

| Cảnh | FPS |
|---|---|
| Trang khởi động, chất lượng mặc định (hậu kỳ) | 1.2 |
| Trang khởi động, `?lowfx` | 8.4 |
| Bàn 12 vùng, `?lowfx`, giải phóng vùng đã qua (2 vùng còn trên GPU) | 8.7 – 12.5 |
| Bàn 12 vùng, `?lowfx`, giữ mọi vùng (403 ô, 337 cảnh vật) | 3.4 – 6.0 |
| Bàn 12 vùng, mặc định (hậu kỳ), giải phóng vùng đã qua | 0.7 – 1.6 |

Kết luận tạm: bàn lớn không phải nút cổ chai chính; cổ chai là hậu kỳ (PaperPost) và phần mềm dựng hình. Giải phóng vùng đã qua (`disposeRegion`, do agent khác thêm vào `world.js`) cho gấp đôi FPS ở bàn đầy đủ. Mục tiêu 30 FPS chưa kiểm được trên phần cứng thật.

## 4. Chưa làm / lỗi còn lại

- Chưa có ván bot hết trên 3 người (vùng 12) và tiếng Anh (chậm do tải máy; đã chạy đến 46–61 lượt, không lỗi trang).
- Online (`?net=local`, hai tab, bàn theo tin `board`) chưa kiểm trong trình duyệt; mới kiểm bằng đọc mã. `netfix` đang sửa `net.js`/`chat.js`/`voice.js`.
- Lưu và chơi tiếp bản v4 chưa kiểm trong trình duyệt (ván bot không lưu).
- Đổi chỗ/kéo đồng đội (`swap_places`, `pull_ally`) có animate, nhưng chưa xem ảnh.
- Trang tên quái thêm một lượt bấm cho mỗi sự kiện có quái (cố ý, để người chơi thấy tên và hiệu ứng).
- `world.js` có agent khác sửa song song (`_disposeTree`, `disposeRegion`, `autoDispose`, boss scale 0.6). Giữ nguyên các chỗ đó; không đè.
- Server chính cổng 8765 hay rớt kết nối; mọi thử nghiệm chạy trên server riêng cổng 8791 (`<thư mục làm việc>\tmp\serve.mjs`).
- Không đẩy git: thư mục này không phải repo git; việc đẩy lên `wuannhoangg/lotr-jumanji` chưa làm.

## 5. Kiểm thử mô phỏng (`node tools/test_rules.mjs 1000`)

Kết quả 1000 ván mô phỏng (người chơi ngẫu nhiên, 2/3/4 người): `all checks passed`, 0 treo, 0 lỗi. Kết thúc: thắng 62, Bóng Tối 876, cả đội ngã 62. Lượt trung bình 34.9 (ít nhất 7, nhiều nhất 100). Các hiệu ứng đều được kích hoạt hàng trăm lần. Ghi chú cân bằng: 87.6% ván thua do Bóng Tối với người chơi ngẫu nhiên; số này chưa phải số người chơi thật, cần chỉnh sau khi có ván người thật.
