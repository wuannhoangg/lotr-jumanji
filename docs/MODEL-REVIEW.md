# Rà soát mô hình giấy (monsters3, bản 8)

Nguồn ảnh: lưới `<thư mục làm việc>\shots\monsters\shot_full.png` (quái cũ), `<thư mục làm việc>\shots\creatures\grid_final.png` (quái đợt 2), `<thư mục làm việc>\shots\bosses\grid-final.png` (boss), `<thư mục làm việc>\shots\heroes\r1-row.png` (anh hùng), và ảnh cận cảnh chụp lại trong `<thư mục làm việc>\shots\monsters3\`.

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
- foxkin (tộc hồ ly): đã đổi đuôi xuống sát đất (`src/heroes.js`, hàm `foxkin`). Ảnh `<thư mục làm việc>\shots\monsters3\foxkin2.png`: đuôi vẫn đọc như cánh/tay ở vai và hông, chưa đạt. Cần vòng sau: nối đuôi vào pivot `tails` đúng hông và bớt đường cong.

## Đã làm trong đợt này
- Đuôi foxkin (một phần, xem trên).
- Không sửa thêm mô hình cũ nào. Các mục yếu còn lại ghi ở trên để vòng sau.

## Sau sửa (agent modelfix, bản 8): đánh giá lại thật
Ảnh trước/sau: `<thư mục làm việc>\shots\modelfix\` (xem `docs/CHANGES-modelfix.md`). Đánh giá dưới đây đọc từ ảnh cận cảnh (góc 52 độ, dist 11 ở khung 700 px; dist 36 cho cả hàng). Chưa kiểm ở đúng cỡ 60 đến 90 px trong game; ở cỡ hàng (dist 36, 1280x800) các tộc cao khoảng 45 px và vẫn nhận ra chủng tộc.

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

## Đợt 6 (agent faces): làm quái dữ hơn

Yêu cầu chủ dự án: quái "hơi hiền", cần nhìn dữ hơn. Mọi quái và boss được sửa mặt (lông mày giận, mắt hẹp đồng tử khe, hàng nanh), thêm gai, vết nứt, và đổi màu sang tông tối có điểm nóng. Tên hàm, khoá, API hinge và kích thước hộp giữ nguyên. Helper dùng chung: `src/faces.js`.

Cách chấm: nhìn lưới `<thư mục làm việc>\shots\faces\` (mỗi ô là một quái, camera vừa khung, không phải ảnh trong game). DỮ = đọc được là quái hung ác ngay. TẠM+ = có chi tiết dữ nhưng dáng vẫn hiền. TẠM = chưa đủ dữ hoặc khó đọc ở khoảng cách xa. CHƯA = chưa sửa (không còn mục nào ở mức này). Chưa kiểm ở cỡ 60 đến 90 px trong game.

Lưới: `m1-after.png` (monsters.js), `m2-final.png` (monsters2.js), `m3-final.png` (monsters3.js), `boss-after.png` (boss; trước: `boss-before.png`), `m1-before.png`, `m2-before.png`, `m3-before.png`.

### monsters.js (12)
- yeti: DỮ (lông mày giận, mắt đỏ khe, nanh, móng).
- skeleton: DỮ (hốc mắt đỏ khe, kiếm gỉ, sừng xương).
- mudgolem: DỮ (mắt lửa khe, gai đá, vết nứt phát sáng).
- mimic: DỮ (miệng nanh, mắt đỏ khe, gai góc rương).
- batswarm: TẠM (ba con nhỏ, mắt đỏ, khó đọc ở xa).
- shroom: TẠM+ (mũ nấm còn dáng dễ thương; mắt và nanh đã dữ hơn).
- cavespider: TẠM+ (mắt đỏ, gai khớp chân; thân vẫn tròn).
- waterbeast: TẠM+ (mào gai, mắt đỏ khe, nanh; cổ còn mềm).
- ghost: TẠM+ (mắt xanh khe, lông mày giận, vuốt; áo còn trắng).
- treant: DỮ (mắt vàng khe, miệng răng, cành gai).
- wargrider: TẠM+ (mắt đỏ, giáo sáng; người cưỡi còn nhỏ).
- drake: DỮ (đầu hai sừng, mắt vàng khe, cánh rách, gai lưng).

### monsters2.js (17)
- balrog: DỮ (lửa, lông mày giận, vết nứt cam).
- dragon: TẠM+ (gai lưng, mắt nhỏ; đầu vẫn dài và hiền).
- eagle: DỮ (mày giận, mắt vàng, cánh gai).
- fellbeast: DỮ (mắt đỏ, nanh dày, cánh đỏ sẫm).
- gollum: DỮ (mắt vàng khe, nanh, móng).
- hawk: TẠM+ (mắt vàng, cánh gai; đầu vẫn nhỏ).
- mumak: TẠM (còn là khối bầu dục; gai và ngà dữ hơn nhưng thân vẫn hộp).
- nazgul: DỮ (mắt xanh, vương miện gai, áo rách).
- crystalcrab: DỮ (mắt đỏ trên cuống, càng pha lê, nanh).
- sandworm: DỮ (miệng bánh răng, thân vằn).
- icewolf: TẠM+ (gai băng, mắt xanh; màu xám còn nhạt).
- jungleserpent: DỮ (mày giận, mắt đỏ, miệng hình khiên).
- talisman: TẠM (bùa giấy, mắt nhỏ; vẫn là tấm giấy).
- scarecrow: TẠM+ (mắt X, nanh; vẫn là bù nhìn).
- minotaur: DỮ (sừng, mắt cam, rìu).
- skyjelly: DỮ (mắt đỏ, mày giận, nanh; xúc tu dài).
- wargrider2: TẠM+ (mắt đỏ, giáo; nền xám còn chìm).

### monsters3.js (21, đồ vật)
- lanternghost: DỮ (đèn vàng khe, răng nhọn).
- bookbiter: DỮ (miệng sách răng nhọn, mày giận).
- bellwalker: TẠM+ (mày giận, mắt đỏ; dáng chuông vẫn hiền).
- umbrellawing: TẠM (mắt nhỏ; cánh gai đọc được là dơi dù).
- windmillrage: TẠM+ (mày, răng; cánh cối đọc rõ).
- crystaleye: DỮ (mắt đỏ khổng lồ, gai pha lê).
- floatmask: DỮ (mày giận, mắt đỏ, nanh, sừng).
- iceunicorn: TẠM+ (sừng băng, bờm gai; mắt nhỏ).
- sandscorpion: TẠM+ (đuôi gai, mắt nhỏ).
- pianoplayer: DỮ (miệng phím đàn răng nhọn, mắt đỏ).
- snowtri: TẠM+ (mắt đỏ, mày; vẫn là người tuyết).
- seedgiant: DỮ (mắt đỏ, gai quanh, mày giận).
- coalsmith: TẠM+ (mắt cam, cánh tay búa; thân đen còn trơn).
- firejelly: DỮ (mắt khe, gai đỏ, xúc tu lửa).
- embroidspider: TẠM (mặt thêu nhỏ, mày; đốm đỏ dễ thương).
- whalecity: TẠM+ (mắt đỏ, nanh; thành phố trên lưng còn nổi).
- kitedragon: DỮ (mày giận, mắt vàng khe, nanh).
- teapotbeast: DỮ (mày giận, mắt đỏ, nanh, vương miện).
- scissorbird: TẠM (mắt to, đồng tử đỏ nhỏ; còn khá dễ thương).
- hourglassbeast: TẠM+ (nanh, mắt nhỏ; đồng hồ cát đọc rõ).
- lampeel: TẠM (mắt đỏ nhỏ, đèn vàng; thân lươn còn mảnh).

### Boss (bosses.js, 10)
- rootking: TẠM+ (mày giận, mắt hổ phách khe, nanh).
- brineemperor: TẠM+ (mắt đỏ khe, mày, gai mai).
- shadowmother: TẠM+ (mắt mở khe, mày giận, miệng gầm có nanh; vẫn là bóng mẹ).
- mirrorqueen: TẠM+ (mắt đỏ khe, mày, nanh).
- spiderqueen: TẠM+ (mắt đỏ, gai bụng; mặt còn đẹp).
- frosttitan: TẠM+ (mắt băng khe, gai khuỷu tay, vết nứt).
- idolcolossus: TẠM+ (mắt hổ phách khe, nanh đá, vết nứt; vẫn là tượng).
- magmaking: TẠM+ (mắt lửa khe, mày, gai vai).
- gatelord: TẠM+ (mày giận trên khe mắt đỏ; nanh mặt nạ đọc chưa rõ ở xa).
- eyeofnight: DỮ (mi gai, mống đỏ, mạch máu đỏ).

### Hạn chế
- Đánh giá trên lưới, chưa chụp trong game ở cỡ 60 đến 90 px; quái nhỏ (batswarm, scissorbird, lampeel) có thể đọc khác.
- Cảnh báo "runs off its box" còn ở balrog, gollum, mumak, crystalcrab, sandworm, minotaur (monsters2) và boss lotus, legs. Cảnh báo "separate parts" còn ở kitedragon, skyjelly, tail, armL, plinth. Boss là nhóm cảnh báo cũ (không thêm mới). Balrog, gollum, crystalcrab, sandworm, minotaur có thể mới do đợt này. Chưa sửa hết.
- Gatelord: nanh mặt nạ gần như không thấy ở góc nhìn lưới.
- Mumak và idolcolossus: vẫn là khối (mumak) và tượng đứng (idolcolossus), chưa đổi về silhouette.
