# INTEGRATION-timer: độ khó, đồng hồ cả ván, lưu v5

Phạm vi: DESIGN-V8E mục 3 (màn bắt đầu, đồng hồ, lưu ván, màn kết thúc). Chỉ sửa `src/main.js` (cục bộ), `src/i18n.js`, `src/cinematic.js` (lời dẫn hết giờ), `index.html` (một dòng HUD), `styles.css` (lớp đồng hồ), `RULES.md`.

## Màn bắt đầu
- Hai hàng mới: `#diffSel` (Dễ/Thường/Khó, mặc định Thường) và `#tlSel` (Tự động, Không giới hạn, 15, 20, 30, 45, 60, 90 phút). Gợi ý `#timeHint` cập nhật theo số vùng `rmin..rmax`.
- `cfg.difficulty` ∈ 1|2|3 (mặc định 2), `cfg.timeLimit`: số phút, `0` = không giới hạn, `null` = tự động.
- Tự động: `autoMinutes(vùng, độ khó) = ceil(vùng × {1:7, 2:5, 3:4} / 5) × 5`. Ví dụ Thường 5 vùng = 25 phút, 12 vùng = 60 phút; Dễ 12 vùng = 85; Khó 5 vùng = 20.
- Lưu lựa chọn trong `store` (`diff`, `tlimit`) trừ khi `?auto`.
- URL: `?diff=1|2|3`, `?timer=PHÚT` (0 tắt). `?auto` không bật đồng hồ trừ khi có `?timer=`.
- Tham số khác: `?timerx=N` (chỉ để thử, nhân tốc độ đồng hồ).

## Đồng hồ (`st.clock`)
- `st.clock = {limit, left, used, warn}`, giây. `limit = 0` là không giới hạn (vẫn đếm `used` cho màn kết thúc). `warn` là bit: 1 đã báo 5 phút, 2 đã báo 1 phút.
- `clockTick()` chạy mỗi 250 ms, đo bằng `performance.now()`, mỗi bước tối đa 60 s. Tạm dừng khi `cineBusy > 0` (đang phim giấy), khi `#setup` còn hiện, khi `st.over`, và trên máy khách (`net.role === 'guest'`).
- Không tạm dừng khi tab ẩn (theo yêu cầu). Không tạm dừng khi có lời dẫn vùng (`story`): xem mục "Chưa làm".
- Cảnh báo: `msg(T.clock5)` khi còn 300 giây (không báo nếu ván dưới 5 phút), `msg(T.clock1)` khi còn 60 giây.
- HUD: `#clock` nằm trong khung vùng. Đỏ khi còn dưới 20% hoặc 5 phút. Nhấp nháy khi dưới 60 giây. Nhạc căng thẳng (`setShadow(max(shadow, 6))`) khi còn dưới 5 phút.
- Hết giờ: `timeUp()` đặt `st.over = {win: false, reason: 'time'}`, gọi `abortPages()` (mọi trang đang chờ nhận giá trị dự phòng: chọn nhánh mặc định, trả lời rỗng, bỏ qua), đóng panel, và gọi `gameOver()` nếu không có lượt nào đang chạy. Nếu đang chạy lượt, `endTurn()` sẽ gọi `gameOver()`. Mọi `ui()`, `story()` (trừ màn kết thúc) và `cine()` (trừ defeat/victory) đều bỏ qua khi `st.over`, nên ván không mở trang mới.
- Phim thua khi hết giờ: `cine('defeat', names, {reason: 'time'})` dùng `TIME_LINES` trong `cinematic.js`.
- Màn kết thúc: tiêu đề `T.timeOut` ("Hết giờ"), dòng thống kê `T.usedTime` / limit và `T.diffLabel`. `window.__game.over` có thêm `reason, used, limit, difficulty`.

## Online
- Host giữ `st.clock`, mỗi giây gửi `{t:'clk', left, used}`. Máy khách nhận trong `guestHandle` và cập nhật `st.clock` rồi `drawClock()`. Máy khách không tự trừ giờ.
- `board` và `st` có thêm `difficulty` (`applyBoard(regions, seed, difficulty)`). `story` gửi `end` cho máy khách (`{end: !!m.end}`) để màn kết thúc hiện khi ván đã over.
- Chưa kiểm được trên hai máy thật (không có mạng PeerJS). Chỉ kiểm trên code.

## Lưu ván
- `localStorage paperring.save` đổi lên `v: 5`. Có `cfg.difficulty`, `cfg.timeLimit` và `st.clock`, `st.difficulty`. `readSave` chỉ nhận v5, nên ván lưu v4 bị bỏ qua.
- `start(saved)`: nếu save không có `st.clock` thì gán `{limit:0,...}` (không giới hạn).
- Đã kiểm: lưu ở đầu lượt, tải lại trang, bấm "Tiếp tục" thì thời gian còn lại được khôi phục (ví dụ 19:55 rồi đếm tiếp 19:53).

## Kiểm thử đã chạy (GPU, Chrome)
- `node --check src/*.js`: qua.
- `node tools/test_rules.mjs 300`: qua (xem kết quả cuối ở báo cáo).
- Màn bắt đầu tiếng Việt (1280 px) và tiếng Anh (390 px): có hàng Độ khó, Thời gian ván, gợi ý. Ảnh: `<thư mục làm việc>\shots\timer\setup-vi.png`, `setup-en-390.png`.
- Hết giờ khi đang bot chơi (`?auto&timer=1&timerx=30`): ván kết thúc, màn "Hết giờ" hiện, dòng thống kê đúng (`01:00 / 01:00`). Ảnh: `timeout-vi.png`.
- Hết giờ khi đang mở trang trả lời (người chơi thật, không bot): không treo, panel đóng, ván kết thúc sau khoảng 10 s (gồm hoạt ảnh còn lại của lượt). Ảnh: `timeout-panel.png`.
- HUD dưới 60 giây (đỏ, nhấp nháy, cảnh báo): ảnh `hud-low-en.png`.
- `?auto` không có `&timer`: `st.clock.limit = 0`, không hiện đồng hồ.
- Lưu và khôi phục thời gian: xem mục Lưu ván.

## Chưa làm / cần chủ dự án quyết
- Lời dẫn vùng (`story`) không tạm dừng đồng hồ, vì yêu cầu chỉ liệt kê phim và màn bắt đầu/kết thúc. Đọc lời dẫn sẽ tốn giờ. Nếu muốn, thêm `cineBusy` cho `story`.
- Hết giờ mất khoảng 10 s mới hiện màn kết thúc (hoạt ảnh của lượt đang chạy vẫn đi hết). Chưa rút ngắn.
- Độ dài tự động (5/7/4 phút mỗi vùng) là ước lượng. Số lượt trung bình trong `test_rules` là 30–37 lượt mỗi ván, nhưng thời gian thật của người chơi chưa đo. Cần chơi thử để chỉnh.
- Online chưa thử trên hai máy thật.
- `R.boardOf(st)` và `useBoard` phải lấy `st.difficulty` (phần của board3). Phần này phụ thuộc vào `buildBoard(..., {difficulty})` đã có.
