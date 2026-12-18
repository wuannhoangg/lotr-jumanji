# INTEGRATION — board3: "rừng nhánh" board (bản v8E, đợt 6)

Agent `board3`. Việc: viết lại bộ dựng bản đồ (`src/board.js`) thành rừng nhánh theo ảnh vẽ tay của chủ dự án,
thêm cầu vượt (đường cắt nhau không gộp), đường quay ngược (loop) và độ khó. Tài liệu này là API cho agent `world3`
(sương mù, vẽ cầu vượt/biển báo) và `main.js`/`timer`. Bản này được cập nhật khi API đổi (xem mục "Lịch sử" cuối trang).

## 0. Tóm tắt API mới (đọc phần này trước)

```js
import { NODES, REGIONS, FORKS, EDGES, BRIDGES, LOOPS, DIFFICULTY, LAST, TOTAL,
         forkAt, isLoopNode, loopTarget, bridgesOf, loopsOf } from './board.js';   // tất cả live-binding như NODES
buildBoard(regionKeys, seed, { difficulty = 2 })   // 1 Dễ, 2 Thường, 3 Khó
useBoard(regions, seed, difficulty = 2)            // cache theo (regions, seed, difficulty)
R.createGame({ ..., difficulty })                  // st.difficulty (1|2|3); rules.boardOf(st) dùng st.difficulty
```

### 0.1 Đồ thị
- Mỗi vùng là một **DAG** (không còn cây): thân chính (`trunk`) thẳng ở x = 0, nhánh cung (arc) rẽ ra hai bên rồi **gộp lại**
  ở một ô khác của thân (gộp giữa chừng) hoặc ở ô gộp cuối vùng `joinId`; nhánh con rẽ ra từ nhánh cung rồi gộp lại về nhánh đó;
  một nhánh "tử" ngắn kết thúc bằng `gate` rồi nối lại thân; nhánh "quay ngược" kết thúc bằng node `type:'loop'`.
  Mọi nhánh tiến về trước (z giảm dần theo cạnh tiến) và mọi thứ tụ về `joinId`, rồi 2 ô đuôi, rồi vùng kế; toàn bàn tụ ở `LAST`.
- Một ô có thể có **nhiều `prev`** (ô gộp). `joinId` không còn là ô gộp duy nhất: dùng `NODES[id].prev.length > 1` để nhận ô gộp.
- `REGIONS[ri].leaves` nay = các node có cạnh trực tiếp tới `joinId` (không còn nghĩa "lá của cây").
- `chain` của node = các lựa chọn bắt buộc (mọi đường tới node đều đi qua), là giao của chain các đường vào: tại ô gộp chain rỗng ở phần đã gộp.

### 0.2 Node mới/đổi
```js
NODES[id] = { id, type, region, regionKey, kind, lane, seg, idxInSeg, chain, branchOf, branchKey, leafEnd,
              forkId, next[], prev[], x, z, dist,
              loopTo: null | id,      // CHỈ có ở node type:'loop': id nút rẽ phía trước mà quân bị đưa về
              merge: bool,            // true nếu prev.length > 1
              layer: 0|1|2 }          // 0 thân chính, 1 nhánh cung, 2 nhánh con (hữu ích để vẽ)
type ∈ start path trial nazgul trap peril haven boon deadly gate doom  +  'loop'   // MỚI
```
- Node `loop` **không có `next`** (next = []). Nó không phải ô dừng: quân bước vào là bị đưa về `loopTo` ngay trong cùng lượt.
  Mọi test "không cạnh treo" bỏ qua node loop. `dist` của node loop = `dist[loopTo] + 1` (chỉ để cho đủ số, không dùng trong luật).
- Node `loop` có `kind` = `'safe'` hoặc `'boon'` (cố ý giống đường bình thường) và các node trước nó trên nhánh có `kind` cùng loại: ĐỪNG vẽ khác biệt gì cho đường này
  trước khi quân tới node loop (không tiết lộ). Chỉ node cuối (`type:'loop'`) mới được vẽ biển mũi tên quay ngược.

### 0.3 `BRIDGES` (cầu vượt: hai cạnh khác nhánh cắt nhau mà KHÔNG chung node)
```js
BRIDGES = [{ a:[from,to], b:[from,to],   // hai cạnh tiến (node id) cắt nhau trong toạ độ (x,z)
             x, z,                        // giao điểm
             region,                      // chỉ số vùng
             over: 'a' | 'b',             // cạnh nào đi trên (vẽ cầu cho cạnh này, đường kia đi dưới); chọn cạnh có id nhỏ hơn
             ax, az, bx, bz }             // hướng đơn vị của hai cạnh tại giao điểm (dx, dz đã chuẩn hoá), để quay cầu
```
- Mọi giao cắt hình học của các cạnh tiến đều được khai báo trong `BRIDGES` (bộ dựng từ chối bố cục có cắt tình cờ không sạch);
  giao điểm cách mọi node liên quan >= 2.4 đơn vị, nên không đè lên ô.
- `bridgesOf(regionIndex)` trả về các cầu của một vùng. Hai quân đi hai đường cắt nhau không gặp nhau (không chung ô).

### 0.4 `LOOPS` (đường quay ngược)
```js
LOOPS = [{ from: loopNodeId, to: loopToId, region, points: [[x,z], ...] /* đường trở về, cong, ~24 điểm */ }]
```
- `loopTarget(id)` -> `NODES[id].loopTo` hoặc null; `isLoopNode(id)`; `loopsOf(regionIndex)`.
- Hình học: nhánh loop rẽ ra từ một node `F` (thân hoặc nhánh cung), chạy dài và xa về phía trước (thường tới sát cuối vùng), node cuối cách thân >= 9 đơn vị.
  Đường về (`points`) KHÔNG nằm trong `EDGES` (đồ thị tiến); vẽ nó là việc của world (gợi ý: đường đứt nét mờ, chỉ hiện khi quân đứng ở node loop).

### 0.5 `EDGES`, `FORKS`
- `EDGES` chỉ có cạnh tiến: `{from,to,kind:'road'|'join', merge:bool, points}`; `kind:'join'` khi cạnh đi vào một ô gộp (`merge`).
  `points` là đường cong mượt (>= 7 điểm) nằm trong khoảng z của hai node (z giảm đơn điệu).
- `FORKS[i] = {id, region, gate(=id), join(=joinId của vùng), options:[{key, nextId, kind, segId, len, vi:{name,hint}, en:{name,hint}, trackX}], lanes}`.
  Tên khoá không đổi. `option.len` = số bước từ nút rẽ tới ô gặp lại (ô gộp chung) của các lối; riêng lối quay ngược dùng số bước tới ô cuối nhánh.
  `option.kind` ∈ `safe|boon|peril|deadly` (không bao giờ có `loop`): nhãn lựa chọn không lộ.
  Một nút rẽ có 2 hoặc 3 lối (2 lối nhiều hơn).
- Lý do `focusFork`: nó BFS từ nút rẽ tới `joinId`; với DAG nhiều ô gộp giữa chừng, tập `seen` có thể rất lớn. Gợi ý cho world: dùng `forkWindow(forkId, depth)` (xem dưới).

### 0.6 Hàm phụ trợ mới trong `board.js`
```js
forkWindow(forkId, depth = 6)    // mảng node id trong `depth` bước tiến từ nút rẽ (qua mọi lối), để căng camera
nodesWithin(id, steps)           // node id trong `steps` bước tiến từ id (mọi nhánh), gồm id; dùng cho sương mù 3 bước
```
Sương mù theo đồ thị: dùng `nodesWithin(pos, 3)` cho mọi quân (cạnh tiến); cũng nên tính cả node loop (nó nằm trong cạnh tiến như node thường).

## 1. Độ khó (bảng tham số, số liệu đo bởi `tools/test_board.mjs`)
v3: mỗi vùng là một **mạng nhánh dạng châu thổ** (`planFan`/`assembleFan` trong `src/board.js`): vùng cắt thành các hàng (mức z), mỗi hàng có vài ô gốc, giữa hai hàng một nhánh đi tiếp, tách 2-3 hoặc hai nhánh kề gộp; thứ tự trái-phải được giữ nên đường không cắt nhau, trừ khi hai nhánh kề đổi chỗ (cầu). Vị trí x của hàng được chỉnh bằng trung bình hàng xóm (isotonic), nhánh ngoài cùng đi xa tới ±88 rồi mới vòng về. Thân thẳng giữa không còn: `REGIONS[].trunk` là đường ngắn nhất từ ô đầu tới ô gộp, và đường đó thường có ô nguy hiểm (`mainPeril`).
Tham số `DIFFICULTY_TABLE` (1 dễ, 2 thường, 3 khó; `buildBoard(keys, seed, {difficulty})`, `createGame({difficulty})` lưu `st.difficulty`, `useBoard(keys, seed, difficulty)`).

| Tham số | Dễ | Thường | Khó |
|---|---|---|---|
| Số hàng mỗi vùng | 6–7 | 7–8 | 8–9 |
| Số nhánh song song tối đa (kmax) | 3–4 | 4–6 | 6–8 |
| Nửa bề rộng quạt (halfW) | 44 | 58 | 64 |
| Xác suất tách 3 nhánh | 0,10 | 0,22 | 0,35 |
| Hàng so le (một nhánh tách khi hai nhánh khác gộp) | 20% | 40% | 55% |
| Nhánh Tử địa (cổng) mỗi vùng | 45%, tối thiểu 2 mỗi ván | 75% | 100% + 40% thêm một |
| Cầu (hai nhánh kề đổi chỗ) | không | 45% / vùng | 90% + 40% thêm một |
| Đường quay ngược | 0–1 cả ván (50%) | 40% / vùng | 100% / vùng + 35% thêm một |
| Ô bẫy / hiểm cảnh thêm | 0 | 5% | 14% / 10% |
| Xác suất đường ngắn nhất là loại Có hại | 40% | 65% | 80% |

Số đo thật (`node tools/test_board.mjs 40`, 124 bàn, 5–12 vùng):

| | Dễ | Thường | Khó |
|---|---|---|---|
| Ô mỗi vùng | 40 | 69 | 113 |
| Nhánh (đoạn giữa hai ngã) mỗi vùng | 8,9 | 15,9 | 25,1 |
| Ngã rẽ mỗi vùng | 2,8 | 4,9 | 7,7 |
| Ngã ba 3 nhánh mỗi vùng | 0,04 | 0,36 | 0,97 |
| Nhánh chạy song song (trung bình / lớn nhất) | 3,8 / 7 | 5,9 / 9 | 8,5 / 12 |
| |x| lớn nhất (trung bình / cao nhất) | 31 / 69 | 53 / 87 | 76 / 88 |
| Nhánh Tử địa mỗi vùng | 0,46 | 0,70 | 1,24 |
| Đường quay ngược mỗi vùng | 0,07 | 0,34 | 1,21 |
| Cầu mỗi vùng | 0 | 0,39 | 1,15 |
| Tỉ lệ ô bẫy/hiểm cảnh | 13% | 22% | 27% |
| Lượt đi bộ tới LAST (1 quân, bỏ qua câu hỏi, 5 / 8 / 12 vùng) | 26 / 36 / 56 | 30 / 46 / 64 | 32 / 55 / 96 |

Dựng một bàn 8 vùng: dễ ~10 ms, thường ~120 ms, khó ~160 ms.

## 2. Lịch sử cập nhật
- v1: bản mô tả API đầu tiên (chưa cài đặt xong).
- v2: cài đặt xong. Thứ tự id node mỗi vùng: các ô gốc của hàng trước, rồi ô giữa đường, vây loop, rồi 2 ô đuôi (doom luôn là id cuối)..Tm (Tm = join), rồi các nút của cung, rồi 2 ô đuôi (nên doom luôn là id cuối). `EDGES` gồm cả cạnh nối vùng (đuôi vùng trước tới ô đầu vùng sau). Đường quay ngược: `rules.applyMove` đặt `pos = loopTo` (hoặc ô trống gần nhất phía sau), đặt `st._loop = {pid, from, to, wanted}`, tăng `st.loopHits`; `plan.loop` báo trước khi bước. main.js `landOn(pid, 'loop')` gọi `loopBack`.
- v3 (vòng hai): thay bản "thân + cánh hoa" bằng mạng châu thổ (xem mục 1). `region.trunk` = đường ngắn nhất (không còn ở x=0), `join` và 2 ô đuôi vẫn ở x=0, ô đầu vùng ở x=0. `EDGES` có thêm cạnh nối vùng. Khoảng cách tối thiểu: ô cách nhau 3 bước >= 4,0, 2 bước >= 3,2, đường không chạm >= 2,2, ô cách >= 4 bước >= 5,5; cầu cách mọi ô >= 1,4. Mỗi vùng ~40 / 69 / 113 ô (dễ / thường / khó), nên world.js cần dựng nhiều ô hơn và sương mù theo `nodesWithin(pos, 3)`.
