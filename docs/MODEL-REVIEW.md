# Rà soát mô hình giấy (monsters3, bản 8)

Nguồn ảnh: lưới `E:\paperring\shots\monsters\shot_full.png` (quái cũ), `E:\paperring\shots\creatures\grid_final.png` (quái đợt 2), `E:\paperring\shots\bosses\grid-final.png` (boss), `E:\paperring\shots\heroes\r1-row.png` (anh hùng), và ảnh cận cảnh chụp lại trong `E:\paperring\shots\monsters3\`.

Mức độ: tốt = đọc đúng con vật ở khoảng cách camera game; tạm = đọc được nhưng yếu; yếu = không đọc được hoặc giống con khác.
Phạm vi: các ảnh lưới chụp ở xa, nên đánh giá chi tiết chỉ là sơ bộ. Chưa chụp cận cảnh từng quái đợt 2 và boss.

## Quái đợt 1 (monsters.js), xem lưới shot_full
- tốt: yeti, skeleton (vẫn là con quái xương chuẩn), mimic, shroom, ghost, treant, drake.
- tạm: mudgolem (khối nặng như gấu gỗ), cavespider (đọc được là nhện nhưng chân mảnh), waterbeast (cuộn thân to), batswarm (nhỏ khi xa).
- yếu: wargrider (người cưỡi nhỏ so với sói). Bản 2 `wargrider2` đã thay trong monsters2.js.

## Quái đợt 2 (monsters2.js), xem grid_final (ảnh xa, chỉ sơ bộ)
- tạm (nhỏ, khó đọc khi xa): eagle, hawk, mumak, icewolf, crystalcrab, skyjelly.
- Chưa đánh giá: balrog, dragon, fellbeast, gollum, nazgul, sandworm, jungleserpent, talisman, scarecrow, minotaur, wargrider2.
- Chưa sửa con nào trong nhóm này. Cần chụp cận cảnh từng con rồi sửa.

## Boss (bosses.js), xem bosses/grid-final (ảnh xa)
- Đọc được hình chung: băng khổng lồ (ánh sáng lõi), tượng cổ, dung nham đen, cổng đá, mắt tím (eyeofnight), cây gỗ có mắt, tàu cá có cờ, người đội mũ mắt gương, nhện-nữ với ngọc xanh.
- tạm (theo yêu cầu chủ dự án, chưa sửa): shadowmother, idolcolossus, gatelord, spiderqueen, frosttitan. Chưa xác định chắc con nào trong lưới tương ứng khoá nào nên chưa ghi tên.
- Chưa sửa boss nào.

## Anh hùng (heroes.js), xem heroes/r1-row (ảnh rất xa)
- Chủng tộc đọc được ở khoảng cách này, nhưng chi tiết chưa xem được.
- elf, dwarf: đã nhắc là yếu (chưa chỉnh).
- foxkin (tộc hồ ly): đã đổi đuôi xuống sát đất (`src/heroes.js`, hàm `foxkin`). Ảnh `E:\paperring\shots\monsters3\foxkin2.png`: đuôi vẫn đọc như cánh/tay ở vai và hông, chưa đạt. Cần vòng sau: nối đuôi vào pivot `tails` đúng hông và bớt đường cong.

## Đã làm trong đợt này
- Đuôi foxkin (một phần, xem trên).
- Không sửa thêm mô hình cũ nào. Các mục yếu còn lại ghi ở trên để vòng sau.

## Sau sửa (agent modelfix, bản 8): đánh giá lại thật
Ảnh trước/sau: `E:\paperring\shots\modelfix\` (xem `docs/CHANGES-modelfix.md`). Đánh giá dưới đây đọc từ ảnh cận cảnh (góc 52 độ, dist 11 ở khung 700 px; dist 36 cho cả hàng). Chưa kiểm ở đúng cỡ 60 đến 90 px trong game; ở cỡ hàng (dist 36, 1280x800) các tộc cao khoảng 45 px và vẫn nhận ra chủng tộc.

### Anh hùng (heroes.js)
- foxkin: TẠM+ (trước: TẠM). Đuôi là một dải to, cong, rơi xuống đất phía sau bên trái, chóp trắng; tách khỏi tay (tay là tay áo cam, cổ tay kem). Còn thô: thân và đầu chưa có chi tiết mới.
- elf: TỐT (trước: TẠM+). Tai nhọn chĩa lên, vòng trán và tóc bạc đọc rõ; cung lớn và dây trắng nằm trước áo; áo kem và áo choàng xanh sẫm tương phản hơn. Mặt vẫn nhỏ.
- dwarf: TẠM+ (trước: TẠM). Thân đứng cao hơn, mặt tròn đọc được (mắt, mũi, mày), râu đỏ chia hai bím có dây buộc, mũ sắt có má và lông đỏ, rìu lớn. Thân còn bị tay và râu che một phần.
- wizard, hobbit, orc, ravenkin, treefolk: không đổi (vẫn TỐT theo ảnh cũ); chỉ được hưởng sửa khung cắt (hộp rộng hơn) và sửa lỗi nối ở phần áo.

### Boss (bosses.js)
- shadowmother: TẠM+ (trước: TẠM). Mặt nhắm mắt, nụ cười buồn; thêm lớp khăn đen có sọc sen trước thân (tách lớp). Thân vẫn là hình áo dài phẳng.
- gatelord: TẠM+ (trước: TẠM). Thân đổi sang đồng cũ và có vai, bụng tròn, nẹp ngực, đinh tán; không còn trùng màu với cổng đá tối phía sau. Còn các chân dạng gậy.
- spiderqueen: TẠM+ (trước: TẠM). Đầu to hơn, nụ cười nhếch có nanh; bụng nối hai bên chân (trước đó một bên chân bị rời khỏi thẻ, chỉ còn một nửa).
- frosttitan: TẠM+ (trước: TẠM). Thêm mảnh giáp băng trước ngực, lớp gai sau vai (độ sâu), mày nhíu và miệng mím; sừng và gai nối vào đầu/lõi (trước đó bị rời từng mảnh, mất tới 68 % diện tích gai).
- idolcolossus: TẠM (trước: TẠM). Đầu to hơn, có mày nặng, vai nhô; vẫn là khối đá đứng, cần thêm nếp áo và tay có khớp để hết cảm giác tượng bàn.
- magmaking, brineemperor, rootking, mirrorqueen, eyeofnight: không đổi; khung cắt được nới (không cắt nét), hai chân magmaking nối với nhau.

### Quái đợt 2 (monsters2.js)
- eagle: TỐT (trước: TẠM). Đầu lớn hơn, mỏ khoằm, mắt vàng lớn; đọc được là đại bàng ở cả khi nhìn xa.
- mumak: TẠM (không đổi về hình khối). Chân dày hơn; thân vẫn là hộp bầu dục. Hộp vẽ được nới rộng nên vòi và ngà không còn bị cắt ở mép (còn cảnh báo ở đáy do hai móng chạm y = 0).
- skyjelly: TẠM+ (trước: TẠM). Xúc tu uốn lượn như dải mềm, đầu phình nhẹ, không còn giống chân nhện thẳng.
- gollum: TẠM (không đổi). Khung cắt được nới.
- crystalcrab, hawk, icewolf, wargrider2: CHƯA SỬA (còn TẠM / yếu như đánh giá cũ). wargrider2 vẫn chìm vào nền sáng.

### Quái đợt 3 (monsters3.js)
- iceunicorn: TẠM+ (trước: TẠM). Chân kéo vào thân (trước đó 3 mảnh rời, mất 8 %); sừng và bờm nối đầu. Còn 2 mảnh nhỏ (1 %).
- sandscorpion: TẠM+ (trước: TẠM). Ngòi và kìm nối với thân (trước: 4 mảnh rời); còn 2 mảnh (2 %).
- seedgiant: TẠM+ (trước: TẠM). Lá phụ nối vào lá chính (trước: 3 mảnh rời).
- embroidspider: TẠM+ (trước: TẠM). Nguyên nhân 35 mảnh rời là hàm `tube()` lấy mẫu cố định 12 đoạn, nên ống mỏng và dài bị đứt thành chấm. Đã sửa ở mọi `tube()` (xem CHANGES). Hết cảnh báo.
- kitedragon: TẠM (trước: TẠM). Đuôi bắt đầu từ trong thân; còn 3 mảnh nhỏ (1 %).
- bellwalker, floatmask, coalsmith, scissorbird: CHƯA SỬA (còn TẠM). Chưa làm vòng sửa nào cho nhóm này trong đợt này.

### Lỗi chung đã sửa
- `tube()` trong bosses.js, monsters.js, monsters2.js, monsters3.js lấy mẫu cố định 12 đoạn. Ống mỏng dài bị đứt thành chấm và fromDrawing bỏ phần lớn. Nay số đoạn theo chiều dài (tối thiểu 12, mỗi 0.04 đơn vị).
- Hộp vẽ (`drawnPiece`) của heroes, bosses, monsters2, monsters3 rộng và cao hơn 1 đến 2 đơn vị (không đổi toạ độ hay tỉ lệ) để không cắt nét ở mép. Còn cảnh báo "runs off its box" ở đáy là do chân chạm y = 0 (vô hại, đã ghi trong INTEGRATION-creatures.md).
- Chi tiết nối không đủ, nên mảnh bị rời và bị bỏ: đã thêm mảnh nối (dải, ellipse, đa giác) ở các chỗ nối chân/gai/sừng/lá.

### Còn lại (ưu tiên cho vòng sau)
1. bellwalker, floatmask, coalsmith, scissorbird, crystalcrab, wargrider2 (chìm nền: đổi màu sói hoặc viền sáng).
2. idolcolossus: thêm nếp áo, tay có khớp, mặt đủ cao.
3. mumak: thân tròn hơn (hiện là hộp), đặc biệt khi nhìn nghiêng.
4. Kiểm lại ở cỡ 60 đến 90 px trong game (chưa làm).
