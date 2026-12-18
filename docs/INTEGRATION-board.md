# Tích hợp bàn cờ đồ thị (agent `board`)

Đã làm: `src/story.js`, `src/board.js` (mới), `src/rules.js`, `src/world.js`, `tools/test_board.mjs`, `tools/test_rules.mjs`, `test/board.html`. `main.js`, `autoplay.js`, `i18n.js` chưa đổi (của `gameplay`).

## Số liệu
- 8 chương, 8 ô chính mỗi chương (head 3 + một nhánh 3 + đuôi 2), 64 thứ tự chính (`ORDER_MAX` = 63, `LAST` = ô doom).
- 118 nút tổng (`TOTAL`). 8 ngã ba (`FORKS`): ch1 2 nhánh (safe, boon); ch2 3 (safe, boon, peril); ch3 3 (safe, peril, deadly); ch4 4 (có deadly); ch5 3; ch6 4 (có deadly); ch7 3; ch8 4 (có deadly, bắt buộc). 4 nhánh deadly, 4 ô `gate`.
- Mọi nhánh đúng 3 ô, cùng thứ tự với đường chính, nên nhánh tử không ngắn hơn. Chỗ "ngắn gọn" của nhánh tử thể hiện ở thưởng và rủi ro, không ở độ dài (hợp đồng yêu cầu đúng 3 ô).
- Lane đầu của mỗi ngã ba luôn là `safe` (mặc định khi không chọn).

## Kiểm thử đã chạy
- `node tools/test_board.mjs`: PASS (cạnh đối xứng, order tăng 1 mỗi bước, không ô mồ côi, mọi ô tới được LAST và từ START, nhánh đúng 3 ô và nối lại đúng join, có deadly ở ch8).
- `node tools/test_rules.mjs 300`: 300 ván, 0 lỗi, 0 treo. Kết thúc: thắng 84, Bóng Tối đầy 201, cả nhóm ngã 15. Số lượt trung bình 35.5 (min 5, max 75), số vòng trung bình 15. 1000 ván: 0 lỗi, trung bình 36.0 lượt.
- Trình duyệt `test/board.html` (Playwright, 0 lỗi console; cảnh báo papercraft "cut" là bình thường): 118 ô dựng xong, các nhánh hiện rõ, không chồng nhau đáng kể. Ảnh ở `<thư mục làm việc>\shots\board\`: `board-fork.png`, `board-chapters-1-3.png`, `board-deadly-lane.png`.
- Chưa kiểm: quái/ảnh của tombstone (`markFallen`) và biểu tượng `gate` chưa thấy rõ trên ảnh (ô gate nằm sau góc chụp), `setRing` chưa chụp.

## API `src/board.js`
```
NODES[id] = {id, type, chapter, order, lane:null|'safe'|'boon'|'peril'|'deadly', forkId:null|n, next[], prev[], x, z}
START=0, LAST, ORDER_MAX=63, TILE_COUNT_MAIN=64, TOTAL
FORKS[n] = {id, chapter, gate (ô rẽ), join (ô đầu đuôi), lanes:[{key, kind, nodes:[3 id], vi:{name,hint}, en:{...}}]}
typeAt(id), chapterAt(id), orderOf(id), nextOf(id), prevOf(id), laneOf(id)
forkAt(id)   // FORKS entry nếu id là ô rẽ, ngược lại null
pos2d(id)    // {x, z}
mainPos(order) // vị trí đường chính, order có thể lẻ (dùng cho chân trời/sương)
```
Ghi chú: `FORKS.gate` là ô rẽ (ô thường `path`/`trial`). Ô `gate` (Cổng Hi Sinh) là ô cuối của nhánh `deadly`.

## API `src/rules.js`
```
createGame({players:[{name,color,race}], challenge, seed})
  st.players[i] = {id,name,color,race,pos:START,via:{},trapped,relics,depth,answers,fallen:false}
  st.ring = {holder, node}     // holder = người Hobbit, không có thì người 0
  st.revealed = VIEW_AHEAD     // đơn vị là order
planRoll(st, pid, roll, laneKey) -> {from, to, path, note:'exact'|'rider'|null, freedRider, needChoice, pickedRing, lanes}
planShift(st, pid, k) -> {from, to, path}
applyMove(st, pid, to, lanes?) -> {path, pickedRing}   // lanes = plan.lanes (không còn là plan.laneKey)
fallPlayer(st, pid)
gateSacrifice(st, pid) -> {moves:[{pid, from, to, path}]}
passRing(st, from, to) -> bool; ringCandidates(st, pid) -> [pid]
nextTurn(st) (bỏ qua người đã ngã); occupied(st, node, except)
addShadow, placeRider(st, target) -> node, removeRider, riderTarget, riderFor, rollD8, rnd, stepsLeft(st,pid)
GOOD, OUTCOME, SHADOW_MAX, VIEW_AHEAD; re-export START, LAST, ORDER_MAX, orderOf, typeAt, chapterAt, forkAt, pos2d, laneOf
```
Cách gọi:
1. Chọn nhánh khi cuộn qua ngã ba: gọi `planRoll(st,pid,roll,picks)` với `picks = {}`. Nếu `plan.needChoice` thì chọn một lane trong `needChoice.options`, đặt `picks[needChoice.forkId] = key`, gọi lại `planRoll`. Lặp đến khi không còn `needChoice`. (Chuỗi `laneKey` cũng được, nhưng chỉ đúng khi lượt đi qua một ngã ba.)
2. `applyMove(st, pid, plan.to, plan.lanes)`, sau đó `world.movePawn(pid, plan.path)`.
3. `planShift` tiến theo lane đã chọn (`p.via`), mặc định là lane đầu. Gọi `applyMove(st, pid, sh.to)`.
4. Quy tắc `occupied`: không ai chung ô, trừ START và LAST. Người khác tới LAST được chờ ở đó (không chặn người giữ nhẫn). `applyMove` không kiểm tra chiếm chỗ, người gọi làm.
5. Ô `gate` (đang ở trong nhánh deadly): `gateSacrifice` cho một người ở lại; `moves` là các quân còn sống đi tới join. Nếu thử cổng thất bại: `addShadow(st,2)` và `applyMove(st,pid, FORKS[forkId].gate)` (đi ngược qua nhánh).
6. Thắng: người giữ nhẫn trả lời đúng ở LAST thì `st.over = {win:true}`. Thua: `addShadow` đầy (`st.over.lose`) hoặc `st.over.all` khi mọi người đã ngã.

## API `src/world.js`
```
tilePos(id) -> THREE.Vector3
reveal(order, instant)          // order = st.revealed; mọi ô có order <= n hiện cùng lúc (cả nhánh)
setPlayers([{id,color,pos}])    // dùng makePawn
makePawn({id,color,pos,n})      // mặc định hình người giấy cũ; đổi ở đây sau này
movePawn(k, path, n?)           // path là danh sách id ô
placeRider(target, tile), clearRider(target)
markFallen(pid)                 // quân thành bia mộ nằm ngang tại chỗ (chưa chụp ảnh)
setRing(pid|null, node|null)    // nhẫn trên người giữ (node=null) hoặc nằm tại ô rơi; (null,null) để ẩn
focusFork(forkId)               // camera nhìn cả gate, các nhánh, join
dive(node, {kind, sign, color}) // kind: trial|trap|peril|nazgul|doom|deadly|gate|boon|haven
celebrate() -> reveal(ORDER_MAX)
```
Ô được vẽ: nền màu theo nhánh (boon xanh lá, peril cam, deadly đỏ, safe giữ màu đường), ô rẽ có biển mũi tên màu từng nhánh, ký hiệu: sao (boon), đầu lâu (deadly), vòm (gate), các ký hiệu cũ cho các loại khác.

## Việc `gameplay` cần làm trong `main.js`
- `R.applyMove(st, pid, plan.to, plan.laneKey)` đổi thành `plan.lanes`; `pickRing` đọc `res.pickedRing`.
- `world.setPlayers` nhận `{id, color, pos}`, `pos` là id node (START = 0). Không dùng `world.reveal(47)` cũ, dùng `ORDER_MAX`.
- Vòng chọn nhánh: `needChoice.options` là lane key, nhãn lấy từ `FORKS[forkId].lanes` (`vi`/`en`). Bước "ngã" gọi `world.markFallen(pid)`; `gateSacrifice` gọi `world.movePawn` cho từng `moves`.
- Chương: `CHAPTERS[ci]` không còn `tiles`; dùng `chapterAt(id)`, `typeAt(id)`.
- `R.LAST` vẫn có (`LAST` là id node doom, không còn là chỉ số 47).
- `R.VIEW_AHEAD` vẫn là 6 nhưng đơn vị là order.

## Còn thiếu / lưu ý
- Chưa có xử lý chụp ảnh cho tombstone, ring và ô gate; chỉ kiểm tra đồ họa cơ bản.
- `main.js` và `autoplay.js` chưa cập nhật (vẫn gọi API cũ như `plan.laneKey`), nên trang chính chưa chạy cho đến khi `gameplay` xong.
- Nhánh tử và nhánh thường có cùng số ô; nếu muốn tử ngắn hơn thật, phải đổi hợp đồng "đúng 3 ô mỗi nhánh" trong `test_board.mjs`.
