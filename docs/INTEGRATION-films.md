# Phim giấy 3D (films): tích hợp

Trạng thái: đã nối vào `main.js` (xem mục "Đã nối" ngay dưới). Các số dòng trong bảng gắn phía dưới là của đề xuất ban đầu và đã lệch; dùng mục "Đã nối". Không đụng `world.js`, `cinematic.js`, `i18n.js`, `styles.css`, `index.html`.

## Đã nối (main.js)

`showFilm(id, o)` (main.js:99) chạy chính sách `filmGate`, phát `{t:'film', id, short}` cho khách rồi phát phim trên máy mình; `queueFilm(id, o)` (116) xếp hàng vào `pendingCine`, chạy sau khi đóng bảng ở `landOn` (~676-684); `guestFilm(m)` (122) và `case 'film'` (1569) cho khách. Phim 1-6 thay các cảnh cũ của `cinematic.js` (còn dùng làm dự phòng khi phim không nạp được). Chỉ chiếu khi khóa `paperring.cine` bật và (không `?auto` hoặc có `&cine`); mỗi máy tự theo khóa của mình.

| Phim | Điểm gắn |
|---|---|
| 1 | `start()` ~363 (thay `cine('intro')`; có phim thì bỏ đoạn kể trong gác mái) |
| 2, 8, 10, 11, 12 | vào vùng lần đầu, `rollTurn` ~515 (`mine` -> 2, còn lại `filmForRegion`) |
| 3 | người giữ nhẫn ngã (`deadly` ~901) hoặc rơi nhẫn do `ring_drop` (`encounterFx` ~622) |
| 4 | Cổng Hi Sinh, ở lại (`gate` ~912) |
| 5, 6 | `gameOver` ~975; thắng sau trận boss cuối thì chiếu bản `short` |
| 13 | tung ra 8 (`rollTurn` ~496) |
| 14, 15, 16 | `encounterFx` ~623-625 |
| 17 | Pháp sư giảm Bóng tối (`ownShadow` ~470) |
| 18 | Tàn Vĩ Hồ miễn bẫy (`trap` ~847) |
| 19 | Ô Nha miễn kỵ sĩ (`nazgul` ~862) |
| 20 | gặp Bế Môn Vương ở ô cổng (`landOn` ~662); phim kể đúng boss này nên chỉ chiếu khi `enc.monster === 'gatelord'` |
| boss01..10 | thắng boss cổng (`gate` ~936) và boss cuối (`doom` ~962): xếp hàng, chiếu sau khi đóng bảng, trước phim 5. Thua thì không chiếu |
| 7, 9 | chưa nối: vùng đầu đã có phim 1; phim 9 (hầm pha lê) chưa có vùng khớp |

Online: khách nhận `{t:'film'}` trong `guestQueue` nên mọi lệnh World và `{t:'st'}` đến sau được giữ lại tới khi phim kết thúc (hoặc khách bỏ qua); `id` phải khớp đúng một phần tử của `FILMS`, `short` phải là boolean, chặn phim dồn dập (1,5 s) và tối đa 40 giây giữ hàng đợi. Host không đợi khách. Khách nối lại không được gửi lại phim.

## Tệp

- `src/films/index.js`: `FILMS` (30 phim: số 1..20 và `'boss01'..'boss10'`), `FILM_HOOKS` (sự kiện -> id phim), `filmDef(id)`, `filmForRegion(key)`, `bossWinFilm(bossKey)`, `filmGate(id, ctx)` (chính sách phát), `filmsEnabled()`. Nhẹ, không nạp three.
- `src/films/player.js`: `playFilm(world, id, opts) -> Promise<{id, skipped, playMs, buildMs, errors}|null>` và `startFilm` (trả điều khiển `{done, skip(), seek(t), getT()}`; `seek` chỉ khi `manual: true`, dùng để chụp khung). `FILM_TUNING` (tốc độ, thời gian mờ, góc nhìn màn dọc).
- `src/films/kit.js`: bộ dựng chung (texture canvas, nhân vật, quái, xúc xắc, môi trường) và `disposeKit()`.
- `src/films/scenes_story.js` (1-6), `scenes_biome.js` (7-12), `scenes_fx.js` (13-16), `scenes_race.js` (17-20), `bossfight.js` (10 trận boss). Nạp động theo nhóm khi phát.
- `tools/film-test.html?film=ID&lang=vi|en&speed=N&short=1&seek=GIÂY&lowfx=1&device=phone` (ID: 1..20 hoặc boss01..boss10). `tools/check_syntax.mjs` đã thêm thư mục `src/films`.

## API

```js
import { playFilm } from './films/player.js';
const res = await playFilm(world, 13, { lang, short: true, signal, speed: 1, skippable: true, caption: true });
```
Tùy chọn: `lang`, `short` (bản rút gọn theo `def.short`; boss chạy nhanh gấp đôi, ~8 giây), `range` ([từ, đến] giây nguồn), `speed` (nhân tốc độ, cộng thêm `?speed=N`), `skippable`, `signal` (AbortSignal, huỷ = bỏ qua), `caption` (tên phim ở đầu phim), `manual`. Phim gốc dài 10 giây (boss: 16 giây); hằng số chỉnh ở `FILMS[i].range/short/shortRate` và `FILM_TUNING`.

## Cách chạy (khác cinematic.js)

Cảnh của phim là một `THREE.Scene` riêng, vẽ bằng chính `world.renderer` (không tạo thêm WebGL context). Khi phát: `renderer.setAnimationLoop(null)` (World tạm dừng, không vẽ bàn cờ), phim tự vẽ bằng `renderer.render`, xong thì `dispose` toàn bộ geometry, vật liệu, texture (trừ texture giấy của World qua `KEEP`) rồi trả lại `renderer.setAnimationLoop(() => world._frame())`. Phim không thêm gì vào `world.scene`. Đặt `world.mode='cine'` và `body.cine-on` (styles.css đã ẩn HUD, bảng, lời dẫn). Bỏ qua: chạm/click, Space, Enter, Esc, nút Bỏ qua (cảm ứng). Hệ quả cần biết: lúc phim chạy `world._frame` không chạy nên các tween của World (`movePawn`, `dive`) và đồng hồ hoạt hình dừng; vì `main.js` luôn `await` phim trước khi làm tiếp, không sao. Đồng hồ ván: dùng `cineBusy` như `cine()`.

Khác biệt kỹ thuật so với tệp nguồn (three r128 -> three r187 của game): màu hex dùng như số tuyến tính thô (`withRaw`, giữ đúng diện mạo cũ), nền và sương theo sRGB (`srgb()`), mọi đèn nhân π lúc vẽ (thay `physicallyCorrectLights`), `PointLight` dùng `decay 0`, `texture.colorSpace`, texture và geometry dùng chung được dọn bằng `disposeKit()`. So sánh ảnh chụp với bản gốc cho thấy gần như trùng.

Điện thoại và `world.lowfx`: bóng đổ tắt, bản đồ bóng 512, pixelRatio tối đa 1.5, bớt viền cạnh và hạt (`Q.density`), góc nhìn tự mở thêm ở màn dọc. Bản rút gọn dành cho `filmGate()` trả `'short'`.

## Bảng gắn: FILM_HOOKS và điểm gắn đề xuất (file:dòng theo main.js hiện tại)

Mẫu gọi (một hàm trợ giúp trong main.js, làm một lần): `const film = async (id, o = {}) => { const m = filmGate(id, { cineOn: cineOn(), lowfx: world.lowfx, phone: window.__device?.device === 'phone', pid, round: st.round, memo: (st.film ??= {}) }); if (m) { cineBusy++; try { await playFilm(world, id, { lang, short: m === 'short', ...o }); } finally { cineBusy--; } } };`

| Phim | Sự kiện | Điểm gắn đề xuất | Ghi chú |
|---|---|---|---|
| 1 | bắt đầu ván | `main.js:312` (sau `await cine('intro')`; hoặc thay `cine('intro')`) | `film` ở dòng 311 đã dùng để bỏ đoạn kể; vùng đầu `hills` dùng phim 1 nên bỏ phim 7 ở vùng này |
| 2 | vào vùng `mine` lần đầu | `main.js:462` (cạnh `cine('moria')`: thay hoặc phát sau) | `st.cine.mine` đã chặn lặp |
| 3 | nhẫn rơi | `main.js:833` (đẩy vào `pendingCine`, chạy ở `main.js:617`); thêm `ring_drop` (`bestiary.js:454`, nhánh `st.ring.holder === pid`) qua `encounterFx` `main.js:563` | chỉ khi người giữ nhẫn ngã hoặc trượt `ring_drop` |
| 4 | Cổng Hi Sinh (ở lại giữ cổng) | `main.js:844` (`pendingCine.push(['sacrifice'...])`) | `R.gateSacrifice` ở `rules.js:317` |
| 5 | thắng ván | `main.js:904` (thay `cine('victory')`) | xem thứ tự với trận boss bên dưới |
| 6 | thua ván | `main.js:904` (thay `cine('defeat')`; `reason:'time'` cũng dùng) | |
| 7-12 | lần đầu vào vùng | `main.js:459-462` (`ci > st.chapterSeen`): `filmForRegion(REGIONS[ci].key)`; `hills`->7 (không phát nếu đã phát 1), `oldwood`->8, `mine`->2 (rồi tuỳ chọn 9), `fen`->10, `sky`->11, `volcano`->12 | vùng `windpeak, goldriver, glass, ice, coast, jungle` không có cảnh riêng; dùng `st.film.seen` để mỗi vùng một lần |
| 13 | tung xúc xắc ra 8 | `main.js:444` (sau `showDie(roll)`, `if (roll === 8)`) | hiệu ứng: `filmGate` giới hạn |
| 14 | `shadow_surge` | `main.js:563` (`encounterFx`, khi `enc.effect==='shadow_surge'` và `fx.shadow === 3`, tức trượt: `bestiary.js:480`) | |
| 15 | `lantern_boon` | `main.js:563` (khi `fx.moveAdd === 1`, tức đúng: `bestiary.js:490`) | |
| 16 | `sandglass_rush` | `main.js:563` (khi `fx.move === -1 && fx.shadow === 2`, tức trượt hoặc hết giờ: `bestiary.js:484`) | |
| 17 | Pháp sư trừ Bóng tối thêm | `main.js:419` (trong `ownShadow`, nhánh `p.race==='wizard' && RARE_UP.includes(tier)`); `ownShadow` là hàm thuần nên gọi phim ở nơi gọi (`main.js:736/753/781`) | `races.js:22` |
| 18 | Tàn Vĩ Hồ miễn bẫy | `main.js:778` (`fox` = `!good && p.effect==='trapImmune'`) | `rules.js:24` |
| 19 | Ô Nha miễn kỵ sĩ | `main.js:794` (`p.effect==='riderImmune'`); và `main.js:795` không chạy | `rules.js:147` |
| 20 | gặp boss | `main.js:599` (`type === 'gate' \|\| 'doom'`, ngay sau `world.vfxBoss`): dùng bản `short` và chỉ cho boss cuối (`doom`) | cũng là phim thay thế khi thua boss, xem dưới |

Chính sách (`filmGate` trong `index.js`): phim 1-12 phát đầy đủ khi `paperring.cine` bật; phim 13-20 chỉ bản rút gọn (4-5 giây), tối đa 1 phim hiệu ứng cho mỗi (người chơi, vòng), tối đa 8 phim hiệu ứng mỗi ván, lần lặp lại của cùng một phim chỉ phát với xác suất 34%, và không phát khi `world.lowfx` trên điện thoại. Phim hiệu ứng phát mỗi lần sẽ gây mệt, nên cần giữ các giới hạn này.

### 10 trận đánh boss (`boss01..boss10`)

Phát khi cả đoàn THẮNG boss. Khóa boss -> trận: `rootking`->boss01, `brineemperor`->02, `shadowmother`->03, `mirrorqueen`->04, `spiderqueen`->05, `frosttitan`->06, `idolcolossus`->07, `magmaking`->08, `gatelord`->09, `eyeofnight`->10. Dùng `bossWinFilm(enc.monster)` (`enc.monster` là khóa trong `bestiary.js`), nên đúng với mọi boss của mọi vùng.

- Boss cổng (ô `gate`): thắng = chọn liều và qua cổng: `main.js:866-870` (`if (pass) { p.relics++; ... await result(prompt, r, T.gatePass)`). Đặt `pendingCine`-kiểu sau khi đóng bảng (`main.js:617`): `pendingFilms.push(bossWinFilm(enc.monster))`, vì `enc` bị xoá ở `finally` (`main.js:616`), lấy id trước.
- Boss cuối (ô `doom`): thắng = `main.js:891-893` (`if (good) { ... await choice(T.title, [T.shout]) ... st.over = {win:true}`). Phát ngay sau câu hô, trước khi gán `st.over`.
- Thua: chọn ở lại giữ cổng (hi sinh) `main.js:841-846` chỉ phát phim 4; liều mà trượt `main.js:873` và thua ở núi lửa `main.js:897` KHÔNG phát cảnh kết liễu. Đề xuất: không phát gì khi trượt (phim 20 đã phát lúc gặp boss ở `main.js:599`, tránh lặp). Khóa `bosslose` trong `FILM_HOOKS` để `null` có chủ ý.
- Tránh trùng phim 5 (victory) và trận boss ở ô cuối: thứ tự `boss(doom)` đầy đủ 16 giây rồi `victory/5` bản rút gọn (`short`) ở `gameOver` (`main.js:904`); nếu muốn chỉ một phim thì bỏ phim 5 khi `st.film.bossDoom` đã đặt. Với phim 20 (gặp boss), chỉ phát ở `doom`, không phát ở `gate`, để một lần gặp boss không có hai phim.
- Điện thoại ở chế độ nhẹ: `filmGate` trả `'short'` cho trận boss (8 giây, chạy nhanh gấp đôi).

## Online (đề xuất, chưa làm)

Hiện `cineOn()` ở `main.js:69` có `!net`, nên khách không bao giờ thấy phim. Đề xuất: host quyết định, `room.broadcast({ t: 'film', id, short, lang })` ngay trước khi tự phát; khách xử lý ở `case 'film'` cạnh `case 'die'` (`main.js:1495`) bằng `playFilm(world, m.id, { short: !!m.short, lang })` (kiểm `id` thuộc `FILMS`, không `await`; khách có thể bỏ qua trên máy mình). Host chỉ chờ phim của mình, không chờ khách. Cần thêm tin mới `film` vào danh sách tin hợp lệ (nơi dựng tin host -> khách). Khi khách đang phát phim, các tin `{t:'w'}` vẫn áp dụng lên World (không vẽ), hoạt hình tiếp tục khi phim kết thúc. Phim không thay đổi trạng thái ván nên không cần `uiRes`. Đồng thời bỏ `!net` trong `cineOn` cho phim và giữ phim bật theo khóa `paperring.cine` của từng máy.

## Chưa làm / hạn chế

Nhân vật trong phim là hình chung (không tô màu theo tộc/màu người chơi); không có phụ đề ngoài tên phim ở đầu phim (chữ vi/en nằm trong `index.js`); không âm thanh; thời gian dựng phim boss 0.4-4 giây tùy máy (màn đen lúc đó), phim thường 0.03-1 giây.
