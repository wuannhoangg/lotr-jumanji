# QA quái, boss, hiệu ứng (agent qa-monsters)

Ảnh: `<thư mục làm việc>\shots\qa\qa-monsters\` (thư mục con `mon\`, `rise\`, `rise-diag\`). Script kiểm thử nằm ở `<thư mục làm việc>\tmp\qa-monsters\` (không thuộc repo).

## 1. Quái và boss trên sân khấu (game thật)

Cách làm: `window.__world.dive(tile, {kind, monster, info})` với mục từ `POOLS`, chụp ở camera sân khấu. Đã dựng đủ 60 mã (50 quái + 10 boss), 0 lỗi trang.

- Mọi quái nhận ra được (xem `mon\sheet-01.png` … `sheet-09.png`, mỗi ảnh 6 quái). Không thấy mảnh rời hay lật ngược.
- 12 quái có đáy bounding box thấp hơn mặt sân 0.05–0.68 (iceunicorn, drake, sandscorpion, wargrider, waterbeast, lampeel, rootking, frosttitan, shadowmother, balrog, mumak, minotaur). Mắt thường không thấy bị chìm rõ. Chưa sửa (mức thấp).
- Boss (lỗi, đã sửa): cao khoảng 12–13 đơn vị (gấp ~4 người chơi), đầu bị cắt khỏi khung hình và bị thẻ sự kiện che. Đã sửa trong `src\world.js` (`_stageMonster`): boss thu 0.5 và đặt cùng vị trí với quái thường. Sau sửa, 10 boss cao 5.9–7.0 đơn vị, nằm trọn trong khung (`mon\bosses-sheet.png`).

## 2. Hiệu ứng nằm bẹp rồi dựng đứng (`src\rise.js`)

Đã chụp chuỗi khung (`rise\<tên>\s*.png`, mỗi khung 1/30 s, đồng hồ được điều khiển để tái lập đúng) cho 6 quái: skeleton, drake, balrog, scissorbird, kitedragon, whalecity, và 2 boss: magmaking, frosttitan.

- Khung đầu: góc trục `pivot.rotation.x` = -1.56 rad (nằm bẹp, đáy bounding box 0.14 đơn vị). Khi nằm nhìn từ trên xuống, hình trông giống đứng thẳng; đó là phối cảnh camera, không phải lỗi.
- Chuỗi p: 0 (8 khung chờ) → 0.11 → 0.37 → 0.72 → 1.07 → 1.13 (vọt) → 1.08 → 0.99 rồi ổn định. Thời gian từ lúc nhấc đến lúc đứng khoảng 0.3–0.5 s. Nhanh hơn cảm giác "dựng dậy" chậm; đây là lò xo `FlapSpring` của papercraft dùng chung cho mọi hinge. Không thấy giật hay kẹt ở bẹp.
- Bụi: số phần tử trong `stageItems` tăng 7 → 12 → 20 khi nhấc và chạm đất (bụi được thêm vào).
- Âm thanh: `flap` khi nhấc, `step` khi chạm.
- Kết luận: 8/8 mẫu có hiệu ứng đủ, không kẹt. Ghi chú thiết kế (không sửa): nếu muốn chậm và đẹp hơn thì tăng thời lượng spring cho riêng quái.

## 3. Thẻ sự kiện (`#monTag`)

- Kiểm 132 cặp quái-hiệu ứng, mỗi cặp cả vi và en (264 mục): không tràn chiều ngang và chiều dọc, cao tối đa 154 px.
- Lỗi đã sửa: tên tiếng Anh của hai boss còn là tiếng Việt (`mirrorqueen`, `spiderqueen`) trong `src\bestiary.js` NAMES. Đổi thành "The Broken-Mirror Queen" và "The Forest Spider Queen".
- Sửa mô tả cho khớp luật (xem mục 4): ring_drop, pull_ally, ambush_chain.

## 4. 16 hiệu ứng luật

Kiểm trong Node bằng đúng module `rules.js` và `bestiary.js` của game (`<thư mục làm việc>\tmp\qa-monsters\effects_test.mjs`, 16/16 đạt sau khi sửa). Hai bài mô phỏng có sẵn (`tools\test_rules.mjs 200`, `tools\test_board.mjs 5`) đều đạt, và cả 16 hiệu ứng đều được kích hoạt trong mô phỏng.

| # | Hiệu ứng | Kết quả | Ghi chú |
|---|---|---|---|
| 1 | push_back | Đạt | sai: move -3 |
| 2 | skip_turn | Đạt | p.skip được `nextTurn` tiêu thụ |
| 3 | ring_drop | Lỗi mô tả, đã sửa | Mô tả thiếu +1 Bóng Tối khi người giữ nhẫn sai và +2 khi người khác sai |
| 4 | swap_places | Đạt | đổi chỗ với đồng đội đi sau cùng, đường đi được animate |
| 5 | pull_ally | Lỗi mô tả, đã sửa | Code kéo về ô ngay sau người chơi, mô tả ghi "cùng ô này" |
| 6 | shadow_surge | Đạt | +3 |
| 7 | paper_rot | Đạt | 2 lượt, +1 mỗi lượt đầu lượt |
| 8 | tier_escalate | Đạt | câu kế tiếp hard một lần |
| 9 | easy_trap | Lỗi luật, đã sửa | Trả lời đúng ở bậc khó vẫn giảm Bóng Tối (-1). Mô tả là "không giảm". Sửa: `out.shadow = won ? 0 : 2` |
| 10 | sandglass_rush | Đạt | timeLimit 15; hết giờ tính là sai (`gaveUp`) |
| 11 | double_wager | Đạt | đúng +2 ô, -2 BT; sai -2 ô, +3 BT |
| 12 | mute_hints | Đạt | tắt gợi ý và gợi ý của elf |
| 13 | ambush_chain | Lỗi mô tả, đã sửa | Mô tả ghi "cấp trung bình"; code hỏi câu khó. Đã đổi mô tả thành "câu hỏi khó" |
| 14 | lantern_boon | Lỗi luật, đã sửa | Đúng cộng +1 ô phải THÊM vào bước bình thường, nhưng code thay thế bước. Thêm `out.moveAdd` trong `bestiary.js` và cộng vào `applyOutcome` (`main.js`) |
| 15 | team_tether | Đạt | đồng đội gần (≤3) +1 khi đúng; sai cả nhóm -1 và +2 BT |
| 16 | fork_seal | Đạt | `sealedChoice` chọn nhánh nguy hiểm dài nhất ở ngã rẽ kế |

Chưa xác nhận trong trình duyệt (chỉ kiểm bằng Node và đọc code `main.js`): các bước tiêu thụ (`encounterFx`, `applyOutcome`, `ask` với timer/muted, `nextTurn`, `chooseLane`). Mọi hiệu ứng đều có nhánh đúng trong code.

## 5. Cùng seed, cùng quái (Node, `seed_test.mjs`)

- Cùng seed 777: cùng danh sách vùng và cùng 40 lượt gặp quái (đạt).
- Seed 778: khác vùng và khác kho quái (đạt). 198/200 seed cho kho `hills` khác nhau.
- Số vùng 5–12 trên 400 seed (đạt). Kho mỗi vùng 9–11 quái, mỗi ván rút 3–6 quái (đạt).
- Chưa kiểm hai lần tải trình duyệt cùng `?seed=`.

## 6. Boss

- Mỗi vùng đều có boss trong `POOLS`. Ô `gate` (mỗi vùng có ít nhất một) lấy boss của vùng đó theo `rngFrom(boardSeed, 900+ri)`. Ô đích (`doom`) lấy boss vùng cuối bằng `pickBoss`. Đã kiểm trong code và Node.
- Boss được dựng đúng bộ dựng `buildBoss` (xem mục 1).

## Đã sửa (file)

- `src\bestiary.js`: EFFECTS ring_drop, pull_ally, ambush_chain (mô tả); easy_trap (resolveEffect); lantern_boon + `moveAdd` (resolveEffect); NAMES mirrorqueen, spiderqueen (en).
- `src\main.js` (`applyOutcome`, dòng 439): cộng `fx.moveAdd`.
- `src\world.js` (`_stageMonster`, dòng 543–550): boss đặt cùng vị trí quái thường và scale 0.5.

Kiểm lại: `node --check` cho 3 file; `tools\test_rules.mjs 200` và `tools\test_board.mjs 5` đạt.

## Chưa làm / ghi chú

- Hai bài kiểm trong trình duyệt cho hiệu ứng luật chưa chạy (đề nghị 4–5 hiệu ứng).
- Tốc độ dựng đứng nhanh (0.3–0.5 s), có thể muốn chậm hơn.
- 12 quái chìm nhẹ dưới mặt sân (tối đa 0.68).
- Trường `extraTier` ('rare') của ambush_chain không còn được dùng (không gây lỗi).
- Ảnh dùng Chrome GPU (d3d11) từ khi có chỉ đạo; các ảnh trước đó dùng SwiftShader.
