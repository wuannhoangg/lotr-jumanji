# Thay đổi của agent modelfix (bản 8)

Chỉ sửa các file sở hữu: `src/heroes.js`, `src/bosses.js`, `src/monsters2.js`, `src/monsters3.js`, và `src/monsters.js` (chỉ `tube()`). Không đụng `world.js`, `main.js`. Chỉ có thêm và thay đổi bên trong các hàm dựng hình; khoá, API và hợp đồng (`makeHero`, `setFallen`, `hop`, `tick`, `buildMonster2/3`, `buildBoss`, `update`) giữ nguyên.

## src/heroes.js
- `foxkin`: một đuôi duy nhất (`tail`) to, cong, rơi xuống đất phía sau bên trái, chóp trắng (`TAIL`, `TAIL_W`); pivot `tails` ở z -0.34; bỏ `tailB`, `tailC`. Tay áo đổi sang cam (ROBE), quạt đổi sang kem với sườn cam; đung đuôi biên độ 0.03.
- `elf`: tai nhọn chĩa lên (`head` R 0.82, Y 3.0), áo kem nhạt + áo choàng xanh sẫm (`COAT`, `TUNIC`), vòng trán và chỉ vàng; cung lớn (bán kính 0.8) cầm ở cổ tay trái, dây cung là dải in (`KS`, không đổi đường cắt).
- `dwarf`: thân vuông cao (`torso`, thay `barrel`), đai sắt, dải màu người chơi chéo; mặt tròn lớn hơn (`head`, mũi, mày); râu khối + hai bím (`beard`); mũ sắt có vòm, vành, má và lông màu người chơi (`helmet`); rìu lớn (`armR`, R 1.8, Y 3.1).
- Chung: `dựng hộp` `drawnPiece` w = 2R + 0.8, h = Y + 0.8 (trước +0.3). Hàm mới `KS` (dải chi tiết in). Sửa tay áo gap ở `robe` của foxkin (0.98 -> 0.9), má mũ dwarf nối vành.
- Trong quá trình làm, file bị sửa song song bởi tiến trình khác làm hỏng tiêu đề mục ở `// ---- 2.`, `// ---- 4.`, `// ---- 6.`, đã khôi phục về `// ----`.

## src/bosses.js
- `tubeFill`: số đoạn theo chiều dài (xem chung).
- `buildBoss`: hộp rộng `half*2 + 2`, cao `h + 1.5`.
- `shadowmother`: mắt khép và nụ cười buồn thay các thanh (`CELL_D`); thêm mảnh `shawl` (z 0.7) với dải sen.
- `gatelord`: thân đồng cũ (`BR`, `BR_D`, `BR_L`) với vai, bụng, nẹp, đinh tán thay thân thép xám.
- `spiderqueen`: đầu to hơn; nụ cười nhếch có nanh; mảnh `legs` thêm ellipse nối hai bên.
- `frosttitan`: mảnh `shards` (gai sau, z -0.7) có lõi nối; mảnh `chest` (z 0.5); mày nhíu, miệng mím; sừng nối vào đầu; `legs` có dải nối.
- `idolcolossus`: vai rộng hơn (`robe`), đầu R 2.3, mày nặng.
- `magmaking`: `legs` có dải nối.

## src/monsters2.js
- `tube()`: số đoạn theo chiều dài.
- `eagle`: đầu R 0.8, mỏ lớn khoằm, mắt lớn hơn (mắt phát sáng dời theo).
- `mumak`: chân rộng 1.04 (trước 0.8).
- `skyjelly`: xúc tu mới uốn lượn (vòng lặp sin), đầu phình (thay 5 nét thẳng).
- Hộp vẽ: gollum (4.6 x 5.4), mumak (11.4 x 6.6), crystal crab (8.2 x 5.4), sandworm (7.4 x 7.9), balrog (9.4 x 9.2), minotaur (9.6 x 9.4); `piece()` +2 / +1.

## src/monsters3.js
- `tube()`: số đoạn theo chiều dài (sửa embroidspider 35 mảnh rời).
- `iceunicorn`: chân cao 2.4 (vào thân); sừng nối đầu; bờm đầu nối đầu.
- `sandscorpion`: ngòi và kìm nối với thân/càng.
- `seedgiant`: lá phụ dời vào lá chính.
- `kitedragon`: đuôi bắt đầu y 2.4 (trong thân).
- `piece()`: +2 / +1 (như monsters2).

## src/monsters.js
- `tube()`: số đoạn theo chiều dài (không đổi hình khác).

## Kiểm tra
- `node --check` cho mọi file sửa: đạt.
- `fromDrawing` warnings (trang thử, sau sửa): heroes chỉ còn tail foxkin (đáy); bosses còn tail brine (2 %), armL mirror (3 %), lotus/legs (đáy); monsters2 còn đáy (balrog, gollum, mumak, crystal crab, sandworm, minotaur); monsters3 còn kitedragon (1 %).
- Ảnh: `<thư mục làm việc>\shots\modelfix\` (`<tên>-before.png`/`-after.png` cho foxkin, elf, dwarf, idolcolossus, frosttitan, shadowmother/gatelord (ghép hai con), eagle/mumak/skyjelly (ghép), các hàng trước/sau).
