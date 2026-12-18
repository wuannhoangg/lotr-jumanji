# INTEGRATION — world3: sương mù 3 bước, mây giấy, cầu vượt, node loop

Agent `world3`. Mã mới nằm ở `src/fog.js` (class `Fog`); `src/world.js` chỉ có các móc nhỏ. Không đổi API cũ của `World`.

## 1. Sương mù 3 bước (xong, đã chụp ảnh GPU)

- `world.fogSteps = 3`, đổi bằng URL `?fog=N` (0 = chỉ ô đang đứng; 99 gần như tắt sương, tương đương bản cũ).
- Tầm nhìn = đi tiến `fogSteps` ô trên MỌI nhánh từ vị trí mỗi quân còn sống (BFS theo `NODES[].next`, kể cả qua ô gộp, node loop, sang vùng kế).
  Quân của mọi người đều mở vùng nhìn của nó. Ô đã thấy được nhớ trong `world.fog.seen` (Set id), cả đội dùng chung.
- Mở từng bước: `movePawn` gọi `fog.update()` sau MỖI bước nhảy; ô mới lật từng ô, lỗ sương mở dần (0,9 s). `reveal(n, instant)` giờ chỉ đồng bộ sương
  (n chỉ còn dùng để đặt màu trời khi chưa có quân). `setPlayers` dựng lại sương từ vị trí quân (+ đường đã đi theo `via` khi resume).
- Che: (1) một tấm sương giấy phủ mặt đất (một canvas alpha thấp phân giải, cắt lỗ quanh ô đã thấy và dọc đường nối hai ô đã thấy, lỗ nhỏ ở rìa tầm nhìn, lỗ lớn ở trong);
  (2) ô, cây/nhà, quân KHÔNG được dựng cho tới khi thấy (lười dựng: `_tileCard` và cảnh vật chỉ build khi ô lần đầu vào tầm nhìn; cảnh vật theo kế hoạch cố định mỗi vùng, seed `900+ri*17`);
  (3) mỗi ô ẩn nằm ngay phía trước ô đã thấy (2 bước tiến) có một đám mây giấy đứng; khi ô mở, mây bay lên, nở ra và mờ đi (0,9 s). Không đặt mây sát quân (< 9).
  Quân của người khác chỉ hiện khi nằm trong tầm nhìn tiến của quân đang tới lượt hoặc 3 ô phía sau nó (hai người ở hai đường xa nhau không thấy nhau; mặt đất đã mở của họ vẫn nhớ).
- `focusFork(forkId)` chỉ căng camera tới các nhánh ĐÃ THẤY (không lộ thêm ô chưa thấy). Zoom bằng cuộn chuột vẫn chỉ thấy sương.
- `disposeRegion` giữ nguyên: chỉ giữ vùng của quân, vùng trước và vùng nằm trong tầm nhìn; vùng khác bị giải phóng, ô đã thấy được dựng lại tức thì nếu quay lại (`autoDispose=false` giữ tất cả).
- Thắng: `celebrate()` -> `fog.revealAll()`: sương nhấc lên trong 1,6 s, dựng cả bàn như bản cũ.
- Mặt đất phủ theo bàn: `groundBox()` tính rộng = max|x| của node và cạnh + 34 (tối thiểu 196), dài tới vùng cuối; cảnh vật/lỗ sương dùng đúng khung này.

### Save (báo cho `timer`)
`saveGame` giờ ghi thêm `st.seen = world.fog.exportSeen()` (mảng số nguyên: `id*2 + (cấp-1)`), `start(saved)` gọi `world.fog.importSeen(saved.st.seen)` trước `setPlayers`.
Không đổi `v`; bản save không có `seen` vẫn chạy (sương dựng lại từ vị trí + `via`). Hai chỗ sửa trong `main.js` (hàm `saveGame` và dòng `world.setPlayers(st.players)` trong `start`) cùng `'loopBack'` trong `WORLD_METHODS`.

### Chưa gắn / lưu ý cho agent khác
- `chooseLane` trong main hiện in `l.len` ô trong gợi ý nhánh: lộ độ dài, nên bỏ nếu muốn đường bẫy dài không bị đoán ra.
- Mọi máy online tự suy sương từ các lời gọi `setPlayers`/`movePawn` của host nên khớp nhau; chưa chạy thử `?net=local` hai tab với sương.

## 2. Cầu vượt (BRIDGES) và node loop

- Cầu: mỗi mục `BRIDGES` của vùng thành một cầu giấy (sàn ván + hai dốc + lan can thấp) đặt tại giao điểm, quay theo hướng cạnh `over`, cỡ co theo khoảng cách tới ô gần nhất; đường dưới chạy thẳng qua dưới sàn.
  Cầu chỉ hiện khi có ô cấp 2 trong 14 đơn vị (cùng cơ chế với cảnh vật). Code: `Fog._buildBridge`. LƯU Ý: lúc viết, `board.js` chưa sinh `BRIDGES` nào (mảng rỗng) nên cầu mới được thử bằng dữ liệu giả, chưa thử trên cắt thật.
- Loop: ô `type:'loop'` vẽ như đường thường (không lộ). Khi quân bước vào, gọi `await world.loopBack(pid, loopNodeId, loopToId)`: mây giấy xoáy quanh quân, mũi tên cong, quân bay lên xoay, bay vòng theo `LOOPS[].points` về nút cũ, hạ xuống, vệt mực loang;
  `pw.tile = loopToId`. Hàm chỉ làm hoạt hình: PHẢI gọi `R.applyMove/relocate` về `loopTo` ở phía luật. Gợi ý trong `rollTurn` sau `world.movePawn` và `R.applyMove(... plan.to ...)`:
  `const lt = NODES[plan.to].loopTo; if (lt != null) { await world.loopBack(pid, plan.to, lt); R.relocate(st, pid, lt); }` (board3/main chưa nối; chưa nối nên chưa có lệnh gọi trong game).

## 3. Kiểm tra (GPU d3d11, Chrome headless, 1280x800) — ảnh trong `<thư mục làm việc>/shots/world3/`
- Đầu ván / sau vài lượt: `before-1.png` (bản cũ: cả vùng mở) so với `after-1.png`, `a01-start.png`, `a02-after3.png`, `a03-after8.png` (thấy ~3 ô, còn lại là mây/sương).
- Nút rẽ và 3 quân: `b01-fork-focus.png` (3 ô trên mỗi nhánh), `b03-p1-active.png`, `b04-p0-active.png` (hai quân hai nhánh: quân xa bị ẩn).
- Bot `?auto` nhiều vùng: `auto-3.png`, `auto-5.png`; bot 46 lượt trên bàn mới: 0 lỗi. Resume: `r01-resumed.png` (seen khớp 15/15). Thắng: `r03-celebrate-b.png`.
- Cầu: `c01-bridge.png`, `c02-bridge-close.png` (cầu thật từ `BRIDGES`, độ khó 3). Loop: `l02-swirl.png`, `l03-flight.png` (hoạt hình, chạy trên nút thay thế).
- Hiệu năng: FPS đo bằng rAF bị khoá 60 (cũ 60,3, mới 60,5). Không khoá vsync: sương 3 bước ~873 vòng/s, `?fog=99` (gần như bản cũ) ~861: CPU không khác đo được. Khác biệt thật nằm ở tài nguyên:
  sau 8 lượt: 36 ô / 23 cảnh vật / 103 geometry (sương) so với 268 ô / 116 cảnh vật / 155 geometry (`?fog=99`); đầu ván 6 ô, 1-2 cảnh vật, 30-43 geometry so với 24 ô, 28 cảnh vật, 82 geometry (bản cũ).

## 4. Cập nhật vòng hai (bàn đồ châu thổ của board3, Khó ~113 ô/vùng)
- Cầu vượt viết lại: `Fog._buildBridge` dựng một cầu vồng (8 đoạn ván nghiêng theo độ cong, lan can, 4 trụ đá) trên cạnh `over`; chiều dài tự co theo khoảng cách tới ô gần nhất (nhỏ nhất 1,4 vẫn vừa),
  cao 3,6 để quân đi đường dưới chui qua vòm. Quân đi trên cạnh đó được nâng theo đúng đường cong (`Fog.lift`, gọi trong hop của `movePawn`). Ảnh: `e01-bridge-both.png`, `f0.12-xtu.png` (quân Elf chui dưới, Hobbit ở đỉnh cầu).
- Loop: `main.js loopBack(pid)` nay gọi `world.loopBack(pid, L.from, L.to)` (mây xoáy + bay về) rồi mới hiện trang lời dẫn; thử đi thật vào ô loop (seed 3, `diff=3`): `st.players[0].pos` và `world.pawns[0].tile` đều về nút 47, ván tiếp tục (`g01..g05`).
- `chooseLane`: bỏ độ dài nhánh khỏi gợi ý (chỉ còn nhãn nguy hiểm + gợi ý riêng của nhánh).
- `boardSig` có thêm `TOTAL`: cùng seed khác độ khó là bàn khác (trước đây world không dựng lại).
- `disposeRegion` giải phóng cả bản in của ô rẽ và ô thường của chính vùng đó (trước đó mỗi ô rẽ giữ texture mãi).
- Online `?net=local` (host + khách, seed 3, Khó): sau khi host đi 5 bước cho 2 quân, cả hai trang có sương giống hệt (16 ô đã thấy, cùng vị trí quân), ảnh `n01-host.png`/`n02-guest.png`; chat hai chiều chạy. Không có lỗi console.
- Kiểm tra rò: đi 8x12 bước trên bàn Khó, số ô đang hiện nhưng chưa thấy = 0 ở mọi mốc; FPS 60,5; sau 65 lượt bot Khó 3 người: 0 lỗi, FPS 58,5.
