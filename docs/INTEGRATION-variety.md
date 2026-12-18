# Tích hợp đợt 4 (agent `variety`): mỗi ván một khác

Trạng thái: phần dữ liệu và luật (board, bestiary, rules, kiểm thử mô phỏng) đã xong và chạy được. Phần gắn vào `src/main.js` và `src/world.js` đang chờ `gameplay3` (xem `<thư mục làm việc>\logs\gameplay3_progress.txt`). Số liệu bot sẽ được dán sau khi gắn xong.

## 1. Bàn cờ theo ván (`src/board.js`)

```js
buildBoard(regionKeys, seed) -> { NODES, REGIONS, FORKS, EDGES, LAST, TOTAL, FORK_BY_NODE, seed, keys }   // thuần, không đổi bàn hiện hành
setBoard(b)                  // đặt bàn hiện hành; NODES, REGIONS, FORKS, EDGES, LAST, TOTAL là live binding
useBoard(keys, seed)         // dựng + đặt bàn, có nhớ khoá (keys, seed) để không dựng lại
currentBoard()               // bàn hiện hành
mixSeed(seed, salt), mutateTree(tree, rng), leafPathLens(tree)
```

- `BOARD_KEYS`: 12 vùng theo biome (hills, oldwood, windpeak, mine, goldriver, fen, glass, ice, coast, jungle, sky, volcano).
- Mỗi vùng có một cây trong `src/story.js` (`CHAPTER_BY_KEY`). Vùng `coast` và `jungle` là hai vùng mới. Các khoá cũ đổi theo biome: forest→oldwood, peaks→windpeak, goldwood→goldriver, highland→sky, marsh→fen, snow→ice.
- Theo seed, mỗi cây đổi độ dài từng đoạn đi 1 ô (`mutateTree`). Mỗi lần đổi đều kiểm lại: hai nhánh anh em lệch ít nhất 2 ô (tính theo độ dài nhánh), đường ngắn nhất 8..10 ô và dài nhất 14..18 ô. Vùng đầu `hills` giữ nguyên cây gốc.
- Vùng cuối luôn là `volcano` (đuôi `peril doom`). Số đỉnh rẽ 3 nhánh tối đa một cái mỗi vùng.
- Mọi lá vẫn nối vào một ô gộp (`join`), kèm đuôi 2 ô. Quy tắc bất đối xứng và bố cục x do seed quyết định (`mixSeed(seed, ...)`).

## 2. Chọn vùng và kho quái (`src/bestiary.js`)

```js
pickRegions(seed, {min=5, max=12}) -> [keys]     // 'hills' đầu, 'volcano' cuối, giữa là ngẫu nhiên; số vùng uniform trong [min,max]
drawMonsters(seed, regionKey, count?) -> [entry] // 3..6 quái bốc từ kho của vùng (không lặp)
roster(st, ri)                                   // quái đang hoạt động của vùng ri trong ván st (cache)
pickMonster(st, ri, role)                        // quái gặp ở ô trial/peril/trap/deadly; không lặp con vừa gặp; dùng st RNG
pickBoss(st)                                     // boss ở ô đích (vùng cuối)
rngFrom(seed, salt)                              // mulberry32
POOLS[regionKey] = { normal: [{monster, role, effect, introVi, introEn}], bosses: [...] }
EFFECTS[id] = { vi, en, descVi, descEn, arg }    // 16 hiệu ứng
NAMES[key] = { vi, en }                          // tên 60 quái và boss
MONSTER_SOURCE[key] = 'monsters' | 'monsters2' | 'monsters3' | 'bosses'   // hàm dựng: buildMonster / buildMonster2 / buildMonster3 / buildBoss
```

- Kho mỗi vùng có 9 đến 11 quái (8 từ agy, cộng quái từ `monsters3`). Trong một vùng, mỗi quái có một hiệu ứng riêng.
- Khối DATA trong `bestiary.js` được sinh từ `<thư mục làm việc>\out\bestiary_design.raw.txt` (agy) và các bảng tên. Phần lời dẫn đã được humanizer chỉnh sau đó.
- `monsters3` có 21 quái. Trong bản này 21 quái được gắn vào kho các vùng (một quái đôi khi nhận hiệu ứng dự phòng vì vùng đã dùng hết hiệu ứng gợi ý, xem `gen_bestiary.cjs` trong scratchpad).

## 3. Luật hiệu ứng (`resolveEffect` trong `bestiary.js`, `rules.js`)

```js
resolveEffect(st, pid, effectId, phase)  // phase: 'right' | 'wrong' | 'timeout'
  -> { shadow, move, moves, teamShifts, extraQ, extraTier }
quizMods(st, effectId) -> { difficulty, timeLimit, muteHints }   // đổi câu hỏi (easy, hard, giới hạn giây, tắt gợi ý)
```

- `shadow` và `move` là tổng cho lượt trả lời đó, thay thế kết quả thường (`OUTCOME`) khi khác `null`. `moves` là các lần đổi chỗ đã áp dụng trong state (main cần chạy hoạt hình). `teamShifts` là các bước đẩy đồng đội cần xếp hàng.
- Trạng thái thêm vào: `p.skip` (mất lượt, xử lý trong `nextTurn`), `p.rot` (mực độc, +1 Bóng Tối đầu mỗi lượt), `st.escalate` (câu kế khó hơn), `st.forkSeal` (ngã ba bị khoá: `sealedChoice` chọn lối có hại dài nhất), `st.lastMonster`.
- 16 hiệu ứng: push_back, skip_turn, ring_drop, swap_places, pull_ally, shadow_surge, paper_rot, tier_escalate, easy_trap, sandglass_rush, double_wager, mute_hints, ambush_chain, lantern_boon, team_tether, fork_seal.

## 4. Ván có hạt giống

- `createGame({ ..., seed, regions, boardSeed })`: `st.regions` (danh sách vùng), `st.boardSeed` (hạt giống bàn), `st.seed` vẫn là trạng thái RNG của luật (`rnd`). Lưu ván và online đều đọc lại từ `st` qua `boardOf(st)` (`useBoard`).
- Hạt giống nhập ở màn hình bắt đầu: để trống là ngẫu nhiên, nhập số là chơi lại cùng bản đồ, cùng vùng, cùng quái.

## 5. Kiểm thử (đã chạy)

- `node tools/test_board.mjs 40`: 322 bàn (12 số vùng, 40 seed mỗi số vùng cộng bàn mặc định): mọi kiểm tra cấu trúc đều đạt (kết nối, không mồ côi, bất đối xứng, lá nối join, nhánh tử có cổng). Kết quả: `board: all checks passed`.
- `node tools/test_rules.mjs 1000`: 1000 ván, số vùng 5..12, 0 treo, 0 lỗi. Mỗi hiệu ứng được kích hoạt hàng trăm lần (xem dòng "monster encounters" trong output). Đo độ dài đường đi (một quân, không đố, rút xúc xắc d8): 5 vùng ≈ 20 lượt, 6 ≈ 25, 7 ≈ 28, 8 ≈ 33, 9 ≈ 37, 10 ≈ 36, 11 ≈ 39, 12 ≈ 45 lượt. Với nhiều người chơi, mỗi người đi lượt riêng nên số lượt cả bàn chia cho số người.

## 6. Chưa làm / cần lưu ý

- Gắn vào `main.js` và `world.js`: đang chờ `gameplay3`. Các việc còn lại: ô chọn seed và số vùng ở màn hình bắt đầu, dựng quái theo `MONSTER_SOURCE`, hiển thị tên và hiệu ứng trên thẻ sự kiện, áp dụng `resolveEffect` vào kết quả trả lời, gọi `riseUp` cho mọi quái (kể cả boss), tăng phiên bản lưu lên v4, và khi online thì client gọi `boardOf(st)` khi nhận `st`.
- `world.js` dựng bàn một lần lúc khởi động, và `CH = REGIONS.length` là hằng số lúc nạp module. Đổi bàn theo ván cần dựng lại vùng hiển thị.
- Boss của 11 vùng còn lại đã có trong `POOLS` nhưng chưa được gắn vào bàn (chỉ boss vùng cuối gặp ở ô đích).
- Số lượt trong mô phỏng dùng người chơi ngẫu nhiên, không phải số liệu người chơi thật.
