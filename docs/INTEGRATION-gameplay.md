# Tích hợp: gameplay (chủng tộc, nhánh, ngã, nhẫn)

Trạng thái: `src/races.js`, `src/main.js`, `src/i18n.js`, `src/autoplay.js`, `styles.css`, `RULES.md` đã viết theo hợp đồng trong `docs/DESIGN-V8.md`. Chưa chạy toàn ván: `src/board.js` và phần mới của `src/rules.js`, `src/world.js` chưa có khi viết. `node --check` đạt cho mọi file đã sửa.

## Dùng từ board
- `board.js`: `FORKS`, `LAST`, `typeAt`, `chapterAt`, `nextOf`.
- `rules.js`: `createGame` (players có `race`), `rollD8`, `rnd`, `planRoll(st,pid,roll,laneKey)`, `planShift`, `applyMove(st,pid,to,laneKey?)`, `addShadow`, `nextTurn`, `riderFor`, `removeRider`, `placeRider`, `riderTarget`, `OUTCOME`, `SHADOW_MAX`, `VIEW_AHEAD`, `fallPlayer`, `gateSacrifice`, `passRing`, `ringCandidates`.
- `world.js`: `setPlayers`, `setActive`, `reveal`, `movePawn(k,path,n)`, `placeRider`, `clearRider`, `dive(id,{kind,sign,color})`, `react`, `surface`, `celebrate`, `focusFork(forkId)`, `markFallen(pid)`, `setRing(pid|null,node)`. `WORLD_METHODS` (đồng bộ máy khách) gồm cả ba hàm sau.
- `story.js`: `CHAPTERS[ci][lang].name/.text`, `DANGER`, `TEXT`.
- `races.js` (mới): `RACES`, `RACE_KEYS`, `defaultRace(i)`, `raceOf(key)`. `model` trỏ tới `assets/models/hero_*.glb` (có sẵn trong repo lotr-monopoly).

## Đã làm trong main.js
- Màn hình bắt đầu: mỗi người chơi có `<select>` chủng tộc và dòng mô tả kỹ năng; mặc định khác nhau; ghế khách online (máy khách) nhận tộc còn trống.
- `save` đổi sang `v:2` (không đọc bản v1 vì `pos` khác nghĩa). Nhãn "Tiếp tục ván" hiện chương.
- Đầu lượt: `askRingPass` (chỉ khi có `ringCandidates` và mình giữ nhẫn; mặc định "Giữ nhẫn").
- `rollTurn`: bỏ qua người đã ngã; Orc cộng 1 bước (thử `planRoll(roll+1)`, nếu thành `exact` thì bỏ); `planMove` hỏi `chooseLane` khi có `needChoice` (`focusFork`, `choice` có `hints`).
- `landOn`: `boon`, `deadly`, `gate`, `doom` (người không giữ nhẫn chỉ thấy ghi chú chờ).
- Kỹ năng: Hobbit và Pháp sư qua `ownShadow(pid, tier, k)` (dùng ở mọi chỗ cộng Bóng Tối từ câu trả lời); Elf qua `elfHintFor` (chỉ hiện trên máy có ô `ask` của Elf); Lùn qua `p.stone` (lần đầu).
- Nhẫn: `syncRing()` gọi `world.setRing`; `pickRing(pid, path)` nhặt khi đi qua hoặc đứng trên nút nhẫn (phòng khi `applyMove` của board không làm).
- Thua: nếu không ai giữ nhẫn và mọi người sống đều ở `LAST` thì `st.over = {lose:true}` (tránh kẹt).
- HUD: tên chủng tộc, `◎` khi giữ nhẫn, `†` và nền xám khi ngã, chương hiện tại thay vì số ô.

## Cần board xác nhận (hoặc sửa trong board)
1. `createGame`: nhận `race` trong `players`, đặt `st.ring` (main ghi đè `st.ring = {holder: hobbit ?? 0, node:null}` khi ván mới).
2. `applyMove(st,pid,to,laneKey)`: ghi `p.via[forkId]` khi có `laneKey`. Nhặt nhẫn nếu có; main cũng tự nhặt khi `path` đi qua `st.ring.node`, nên hai bên không xung đột.
3. `fallPlayer(st,pid)`: đặt `fallen=true`, nhẫn rơi tại `pos` nếu đang giữ, và `over={lose:true, all:true}` khi cả đội đã ngã.
4. `gateSacrifice(st,pid)`: main gọi `fallPlayer` chỉ khi `fallen` còn `false`. Board nên tự đặt `pos` của người được chuyển (main áp `applyMove` nếu chưa khớp), tự trừ Bóng Tối −2 và chuyển nhẫn. Trả về `{moves:[{pid,from,to,path}]}`.
5. `FORKS[i]`: có `gate` (ô rẽ, nơi lùi về khi liều trượt), `join` (đầu đuôi), `lanes[j]` có `key`, `kind`, `nodes` (3 ô; ô cuối là `gate` cho lane `deadly`), `vi/en {name,hint}`. Main dùng `nodes.indexOf(pos)` để tính đường lùi và `nextOf(pos)[0]` để tiến qua cổng.
6. `dive(id,{kind})`: `kind` có thể là `boon`, `deadly`, `gate` (world cần hình giấy hoặc bỏ qua kind lạ).
7. `world.focusFork`, `markFallen`, `setRing`: có thể thiếu lúc đầu. `wrapWorldForHost` bỏ qua hàm không tồn tại, nhưng gọi `world.focusFork?.()` chỉ trong `chooseLane`. Các hàm khác phải có.
8. `story.js` `CHAPTERS` giữ `name`/`text` theo `lang`; `main` đọc `CHAPTERS[7]` cho doom.

## Rủi ro chưa kiểm
- Quiz `shift` (`planShift`) có thể đẩy người chơi lùi qua ngã ba: board cần giữ đường lùi theo `p.via`.
- Ô Tử Địa dùng `deck.draw()` (không chọn độ khó). Nếu muốn "câu khó" thực sự, cần lọc theo `counts` trong quiz.js.
- `planRoll` với Orc: nếu board trả `needChoice` trước khi biết `exact`, người chơi có thể phải chọn nhánh rồi mới bị đứng yên. Hiện chấp nhận.

## Chưa làm
- Chưa chạy ván bot trên trình duyệt (phụ thuộc `board`). Lệnh dự kiến: `http://127.0.0.1:8765/?auto&players=3&skill=0.6&tick=100`.
- Chưa dùng qwen4 để soạn câu chữ: câu chữ mới viết tay trong `i18n.js` và đọc lại.
- Mô hình 3D chủng tộc: `races.js` chỉ khai báo tên file; `makeHero` của `assets3d` chưa gọi từ main.

## Bot (`src/autoplay.js`)
- Chọn ngẫu nhiên trong các nút của trang `choice` (`.choice`), không luôn nút đầu.
- Cổng Hi Sinh: "Liều" 80%. Trao nhẫn: "Giữ nhẫn" 80%.
- Số liệu trong `window.__metrics`: `lanes` (safe/boon/peril/deadly), `gates` (stay/dare), `ringPasses`, `choices`, `fallen` (số người ngã lớn nhất), `races`, `win`, `over`.

## Kết quả chạy thử (sau khi board xong)
- `?auto&players=3&skill=0.6&tick=100` trên 127.0.0.1:8765: ván thắng sau 56 lượt, 28 câu trả lời, 0 lỗi trang. Điểm 470/465/395. Chủng tộc: Hobbit, Elf, Lùn, Pháp sư (một người ngã).
- Lựa chọn nhánh: safe 34, boon 28, peril 31, deadly 23; trao nhẫn 14 lần.
- Chưa kiểm: Cổng Hi Sinh (không ai tới ô gate trong ván này), Orc, Lùn kích hoạt Da đá, thánh vật cứu Tử Địa, nhẫn rơi và được nhặt lại.
- Khoá Playwright `<thư mục làm việc>\locks\pw` đã trả lại.
