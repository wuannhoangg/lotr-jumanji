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
(điền sau khi đo)

## 2. Lịch sử cập nhật
- v1: bản mô tả API đầu tiên (chưa cài đặt xong).
