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
- Chụp khung hình (đầu, giữa, cuối) vào `<thư mục làm việc>\shots\cinematic\` (18 ảnh, tên `<id>-<giây>.png`, ví dụ `sacrifice-6_5.png`).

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

## v8 đợt 5 (agent cine2): nhân vật giấy thật thay hình nón

### Đã làm
- Mọi "người lữ hành" trong phim là `makeHero` (src/heroes.js), không còn `PC.wanderer`. Hoạt hình: `hop(t01)` khi bước/nhảy mừng, `setFallen` khi ngã và khi đứng dậy (intro), `tick` tự chạy mỗi khung qua `advance`.
- Quái và boss dùng module giấy mới, có `applyRise` (rise.js) nên nằm bẹp rồi dựng đứng:
  - moria: `buildMonster2('balrog')` trồi lên bên kia vực, thay `PC.flameDemon` (cao 9.4 đơn vị, đặt scale 0.6).
  - ringfall: `buildMonster2('wargrider2')` và `buildMonster2('nazgul')` trồi ở xa rồi tiến tới, thay `PC.rider`.
  - defeat: `buildBoss('eyeofnight')` trồi lên bệ đá, thay tháp mắt và nắp mắt cũ (tự mở, chớp mắt theo boss).
- API mới (tuỳ chọn, không đổi chữ phụ đề hay thời lượng):
  ```js
  playCutscene(world, 'intro', { lang, names: { who }, races: ['elf','dwarf','orc','wizard'], colors: ['#3d6fb4', ...], holder: 0 });
  ```
  - `races`: khoá tộc theo thứ tự người chơi (`HERO_KEYS`); thiếu thì dùng đội mặc định hobbit, elf, dwarf, wizard.
  - `colors`: mã màu hex cùng thứ tự (đế và dải áo).
  - `holder`: chỉ số (0-based) của người giữ nhẫn (ringfall) hoặc người hi sinh (sacrifice) trong `races`, mặc định 0.
  - intro và victory dùng 3 người đầu; sacrifice và ringfall dùng `holder` làm người ngã/ở lại và các người còn lại làm đoàn.
  - `ctl.getRoot()` trả về gốc cảnh (chỉ để kiểm tra khi dựng).
- Việc còn lại cho main.js (agent gameplay, chưa làm ở đây): truyền `races`, `colors`, `holder` vào `cine(...)` khi gọi `playCutscene`. Hiện `cine(id, names)` chỉ truyền `{lang, names}`, nên phim đang dùng đội mặc định.

### Sửa ngoài cinematic.js (nhỏ, ghi lại)
- `src/heroes.js`, tộc `dwarf`: chân dừng ở y 0.6 nhưng thân bắt đầu ở y 1.0, nên chân hở khỏi thân (thấy rõ ở khung phim). Đã đổi: pivot hông ở y 1.0, chân cao tới 1.04 (giày 0 đến 0.34, quần 0.3 đến 1.04). Ảnh hưởng cả quân cờ trên bàn (cùng `makeHero`); kiểm tra 2x: chân đã nối thân.

### Cách kiểm
- Trình chụp: `<thư mục làm việc>\shots\cine2\` (ảnh `a-`, `b-`, `c-`, `d-` là các lượt chụp; `zoom-ringfall-dwarf.png` là cận cảnh dwarf 2x). Chế độ manual: `startCutscene(world, id, {manual:true})` rồi `seek(t)`.
- Thời gian dựng: moria khoảng 220 ms (gồm hero và quái), chưa đo trên máy yếu.
- Console: không có lỗi trang. Cảnh báo "fromDrawing ... cut" của balrog (monsters2) là từ hình quái, đã có trong game.
- `node --check` qua (bản sao .mjs).

### Đánh giá từng phim (ảnh đọc được, camera của phim)
- intro: TỐT. Ba người lữ hành nằm trên bàn rồi đứng dậy lần lượt, đọc rõ là người giấy (hobbit, elf, dwarf). Nhẫn và cây vẫn ổn.
- moria: TỐT. Ba người đi qua cầu có nhún bước; quỷ lửa giấy đứng sau cổng và sáng đỏ. Quỷ hơi lớn; đã thu về 0.6.
- ringfall: TỐT ở cận cảnh, TẠM ở xa. Người giữ nhẫn ngã rõ; hai kỵ sĩ ở xa bị mờ hậu kỳ và nhỏ (chưa phải cận cảnh).
- sacrifice: TỐT. Người giữ cổng đứng trước, đoàn bước qua cổng, cửa khép.
- victory: TẠM. Núi lửa, nhẫn bay và ánh lửa đều tốt. Người chơi nhỏ ở đáy khung và nằm sát dòng phụ đề (đã lùi về z -2 và chỉnh camera).
- defeat: TỐT cho boss (con mắt trên bệ đá, mở ra, chớp). TẠM cho người ngã: bức tường bóng tối và mờ dần che gần hết nhân vật ở cuối đoạn.

### Hạn chế còn lại
- Chưa kiểm tiếng Anh trên màn hình (chỉ kiểm bố cục); chưa thử lowfx.
- Chưa đo khung hình trên máy yếu; boss và balrog có nhiều thẻ giấy (ở lowfx sẽ nhẹ hơn).
- Mọi cảnh chỉ có đội mặc định cho đến khi main.js truyền `races`/`colors`/`holder`.
