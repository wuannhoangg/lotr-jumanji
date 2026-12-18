# Tích hợp phim giấy 3D (agent cinematic)

## Có gì
- `src/cinematic.js` (mới, chỉ file này). Sáu đoạn: `intro`, `moria`, `ringfall`, `sacrifice`, `victory`, `defeat`, mỗi đoạn 8.5 đến 11 giây.
- `test/cinematic.html`: trang thử. Nút cho từng đoạn, `?auto=1` chạy lần lượt cả sáu và ghi `window.__cine` (`list`: id, ms, playMs, buildMs, skipped, errors; `camStart`, `camAfter`), `?id=moria&t=6` dựng một khung hình.
- Không sửa `world.js`, `main.js`, `pieces.js`. Chưa có `src/models.js` nên chưa nạp mô hình 3D (xem "Chưa làm").

## API
```js
import { playCutscene, startCutscene, CUTSCENES } from './cinematic.js';
await playCutscene(world, 'moria', { lang: 'vi', names: { who: 'Lan' } });   // trả về {id, skipped, playMs, buildMs, errors} khi xong hoặc bị bỏ qua
const ctl = startCutscene(world, 'victory', { lang: 'en' });                   // ctl.skip(), ctl.done (Promise), ctl.errors
```
- `lang`: `'vi'` (mặc định) hoặc `'en'`. Phụ đề luôn song ngữ: dòng chính theo `lang`, dòng phụ bên dưới.
- `names.who`: tên người giữ nhẫn (ringfall) hoặc người ở lại giữ cổng (sacrifice). Mặc định: "người giữ nhẫn" / "the ring-bearer".
- Chỉ một đoạn chạy cùng lúc: gọi khi đang chạy thì trả về đoạn đang chạy.
- Bỏ qua: bấm vào màn hình, hoặc Space / Enter / Esc (chặn ở pha capture, không lọt xuống nút HUD).

## Cách hoạt động (để main.js không phải biết chi tiết)
- Cảnh dựng ở `x = -420` (gốc `root`). Khi bắt đầu: `world.mode = 'cine'`, lưu `world.cam` (target, want, dist, pitch, yaw), `world.camLock`. Camera được điều khiển qua `world.cam` mỗi khung. Khi xong hoặc bỏ qua: khôi phục đúng các giá trị đó, `world.mode` về cũ, dọn cảnh (dispose hình học, vật liệu, texture riêng; không đụng texture giấy của world), xoá lớp DOM sau 0.5 s.
- Đã kiểm tra: `camRestored: true` sau cả 6 đoạn chạy tự động; bỏ qua bằng Space cho `skipped=true`, overlay được xoá, `world.mode === 'board'`, target trở về `(0,0,-6)`.
- DOM tự chèn: `#cine` (thanh đen, màn mờ, phụ đề, gợi ý) và `<style>` một lần.
- Dùng `world.lights` (`fitShadow` mỗi khung trong lúc phim), `world.cross`, `world.card`, `world.paper` và `world.sound?.flap` (lỗi âm thanh bị nuốt). Không gọi `world.reveal` hay `world.dive`.

## Điểm kích hoạt gợi ý trong main.js (chưa gắn)
```js
// 1) đầu ván mới, trước khi reveal chương 1
await playCutscene(world, 'intro', { lang });

// 2) lần đầu người chơi tới ô đầu chương 4 (Moria), một lần mỗi ván
if (!st.seen.moria && p.chapter === 3) { st.seen.moria = 1; await playCutscene(world, 'moria', { lang }); }

// 3) người giữ nhẫn ngã (sau fallPlayer, trước nhẫn lăn)
await playCutscene(world, 'ringfall', { lang, names: { who: holder.name } });

// 4) sau gateSacrifice(st, pid), người hi sinh là pid
await playCutscene(world, 'sacrifice', { lang, names: { who: pl.name } });

// 5) thắng ở doom (trước panel kết thúc) / thua (over.lose)
await playCutscene(world, st.over.lose ? 'defeat' : 'victory', { lang });
```
Gọi `await` trước khi tiếp tục lượt (`rollTurn`), không gọi song song với `dive`. Online: chỉ máy host nên phát phim theo trạng thái (hoặc phát trên mọi máy từ cùng một thông điệp `story`); đây là quyết định của `gameplay`.

## Kiểm tra đã chạy (Chromium headless, Playwright, một trình duyệt)
- `?auto=1`, không lỗi trang. Thời gian đo được (build / phát):
  - intro: 43 ms / 10.9 s
  - moria: 55 ms / 11.2 s
  - ringfall: 33 ms / 8.5 s
  - sacrifice: 50 ms / 11.1 s
  - victory: 28 ms / 9.0 s
  - defeat: 42 ms / 8.6 s
- Chụp khung hình (đầu, giữa, cuối) vào `E:\paperring\shots\cinematic\` (18 ảnh, tên `<id>-<giây>.png`, ví dụ `sacrifice-6_5.png`).

## Đánh giá từng đoạn
- `ringfall`: tốt. Người ngã, nhẫn rơi và lăn có đúng quay, bóng đen tiến tới.
- `sacrifice`: tốt. Cổng đá, cửa hai bên mở, cả nhóm đi qua. Cửa chưa khép hẳn trong khung đã kiểm tra (kết thúc đóng lại theo kịch bản).
- `moria`: tạm đến tốt. Cổng, cầu, ngọn lửa từ vực và ánh sáng nhấp nháy đều có. Ngọn lửa hơi che nhóm khi tới gần; chưa có hiệu ứng khói.
- `intro`: tạm. Bàn gập đứng dậy, nhẫn lơ lửng, ba người xuất hiện. Phông nền còn đơn giản.
- `victory`: tạm. Núi lửa, nhẫn bay vào miệng, ánh sáng và tia lửa đều chạy. Khung cuối hơi mờ, nhẫn khuất trong ánh sáng.
- `defeat`: tạm. Tháp mắt, mắt mở ra và bức tường bóng đen quét qua chạy đúng. Mắt chưa đủ rõ nét, nắp mắt chưa đọc được.

## Chưa làm / cần làm tiếp
- Chưa nạp `src/models.js` (không có file). Khi có, thêm `import()` động trong `build()` và dùng `makeHero`/`makeCreature` thay cho `PC.wanderer`/`PC.flameDemon`.
- Nhạc chưa gắn (theo yêu cầu), `world.music` không được gọi.
- Phụ đề: bản nháp qwen4 chỉ dùng làm khung; các dòng đã được viết lại. Cần đọc lại tiếng Việt trước khi phát hành.
- Chưa có kiểm tra tiếng Anh (`lang: 'en'`) trên màn hình: chỉ đọc mã, dòng phụ đã kiểm tra logic chọn `main/alt`.
- Chưa thử trên lowfx và chưa đo khung hình/giây trên máy yếu. `PaperPost` (hậu kỳ) đang bật như cảnh chơi bình thường.
- Dòng cảnh báo "fromDrawing ... cut" trong console là bình thường (từ `hill door` và `marsh` của pieces.js).
