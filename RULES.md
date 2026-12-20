# Luật chơi (bản 9)

Mục tiêu: đưa chiếc nhẫn giấy qua các vùng đất tới Núi Lửa. Người giữ nhẫn phải trả lời câu cuối và bấm nút hô "Hô to: Giấy không rách, bóng không thắng!" trước khi Lưới Bóng Tối đầy 10 ô. Cả nhóm thắng hoặc thua cùng nhau. Điểm "độ sâu" (mét) cho biết ai đi sâu nhất.

## Bàn cờ: các vùng và cây quyết định
- Mỗi ván có **5 đến 12 vùng** (mặc định ngẫu nhiên 5–12; chọn được ở màn hình bắt đầu), lấy từ 12 vùng đất (tên trong `src/story.js`): Đồi Xanh, Rừng Già, Đỉnh Gió, Mỏ Hầm Sâu, Rừng Vàng, Đảo Trời, Đầm Lầy Sương, Sa Mạc Thủy Tinh, Núi Tuyết, Bờ Biển Tàn Tích, Rừng Rậm Đá Rêu, Núi Lửa. Vùng đầu luôn là Đồi Xanh, vùng cuối luôn là Núi Lửa.
- Mỗi vùng là một **rừng nhánh** (`src/board.js`, `src/story.js`): từ ô đầu quạt ra nhiều nhánh ở hai bên, nhánh lại tách nhánh con (2 hoặc 3 hướng cùng lúc), hai nhánh kề có thể gộp với nhau giữa đường, và mọi nhánh cuối cùng gộp về **một ô gộp** (`join`) rồi đi 2 ô đuôi sang vùng sau.
- Hình dạng cây đổi theo **hạt giống ván** (mỗi đoạn dài ngắn hơn/kém 1 ô, nhãn và vị trí theo seed). Nhập lại hạt giống ở màn hình bắt đầu để chơi đúng bản đồ, vùng và quái cũ (`?seed=SỐ`).
- Mỗi người đi con đường riêng của mình nên không nhìn thấy người khác trên bàn; nhìn thấy nhau qua chat/voice (online) và bảng người chơi trên HUD.

## Chủng tộc
Mỗi người chơi chọn một trong 8 chủng tộc ở màn hình bắt đầu (mặc định mỗi người một tộc khác nhau). Kỹ năng là bị động, không cần bấm.

| Tộc | Kỹ năng |
|---|---|
| Hobbit | Bóng Tối từ câu trả lời của chính bạn giảm 1 (không xuống dưới 0). Hobbit mang nhẫn lúc đầu; không có Hobbit thì người chơi 0 mang. |
| Elf | Trang trả lời hiện chữ cái đầu và số chữ của một đáp án Cá bầy hoặc Hiếm. Khi chơi online cả đoàn, Elf nhận thêm một mảnh gợi ý (xem "Cả đoàn cùng lặn"). |
| Lùn | Lần đầu thất bại ở ô Tử Địa thì không ngã, chỉ Bóng Tối +1. |
| Pháp sư | Trả lời Hiếm trở lên thì Bóng Tối giảm thêm 1. |
| Orc | Mỗi lần tung xúc xắc đi thêm 1 bước (trừ khi bước thêm sẽ vượt ô cuối). |
| Tàn Vĩ Hồ Tộc (foxkin) | Miễn nhiễm bẫy (`trapImmune`): trả lời trượt ở ô Bẫy không bị giữ lại lượt nào. |
| Ô Nha Tộc (ravenkin) | Bay qua kỵ sĩ (`riderImmune`): Kỵ sĩ đen không bao giờ chặn ô của bạn, và bị săn thì kỵ sĩ bỏ qua bạn. |
| Tịch Căn Mộc Nhân (treefolk) | Rễ sâu (`gateBonus`): khi ai đó hi sinh ở Cổng Hi Sinh, Bóng Tối giảm thêm 1 cho cả nhóm (tổng −3). |

## Ai đi trước
Khi vào ván có từ hai người trở lên, người đi đầu do bốc thăm, không mặc định là người ghế 0 (chủ phòng). Mỗi người tung một xúc xắc 8 mặt, số cao nhất đi đầu; những người bằng điểm cao nhất tung lại (tối đa 8 vòng, vẫn hòa thì lấy một người theo bộ số ngẫu nhiên). Bộ số này suy ra từ hạt giống bàn (`rngFrom(boardSeed, 31000)`), không lấy từ dãy xúc xắc của ván, nên `?seed=` cho cùng người đi đầu và các lần tung sau không lệch. Chủ phòng tính, mọi máy cùng thấy trang "Rút thăm" vài giây (không phải bấm gì). Sau đó thứ tự đi vòng theo số ghế như cũ; "vòng" mới bắt đầu mỗi khi lượt quay lại người đi đầu. Một người chơi thì bỏ qua.

## Lượt chơi
1. Đầu lượt, nếu bạn đang giữ nhẫn và có đồng đội còn sống cách ô cuối không quá 3 bước (`ringCandidates`), bạn chọn: giữ nhẫn hoặc trao cho đồng đội đó.
2. Tung xúc xắc 8 mặt, đi đúng số ô theo các lựa chọn đã ghi của bạn ở ngã ba. Hai quân không đứng chung một ô (trừ ô xuất phát và Núi Lửa). Gặp quân khác thì dừng ngay trước ô đó; nếu vượt quá Núi Lửa thì đứng yên.
3. Ngã ba: khi tới nơi cần chọn nhánh (kể cả giữa chừng một lần đi), bạn chọn một nhánh (tên, gợi ý, mức nguy hiểm). Camera lùi lại cho thấy cả ngã ba. Lựa chọn được ghi nhớ cho lần đi sau.
4. Chỉ ô mình dừng lại mới kích hoạt sự kiện. Người đã ngã bỏ lượt.
5. Vào vùng mới lần đầu: hiện tên và lời dẫn vùng; vùng Hầm Mỏ mở đoạn phim giấy "Moria".

## Các nhánh
| Nhánh | Đặc điểm |
|---|---|
| An toàn | Đường dài, ít thưởng, không có gì nguy hiểm đặc biệt. |
| Có lợi | Đường dài, có ô thưởng và chỗ nghỉ. |
| Có hại | Nhiều bẫy, Kỵ sĩ đen và thử thách. Cuối đường có thưởng. |
| Tử địa | Ngắn, thưởng lớn, có ô Tử Địa và kết thúc bằng Cổng Hi Sinh. |

Nhánh dài thường an toàn/có lợi; nhánh ngắn thường có hại/tử địa. Mỗi vùng có ít nhất một nhánh Có hại hoặc Tử địa, và một nhánh An toàn hoặc Có lợi.

## Đường quay ngược, cầu và độ khó
- **Đường quay ngược**: một nhánh dài trông như nhánh An toàn hoặc Có lợi (nhãn không nói gì) nhưng kết thúc ở ô `loop`. Bước vào ô đó, quân bị đặt về ngã ba đã đi qua trước đó (`loopTo`; nếu ô đó đang có người thì lùi dần tới ô trống), kèm lời kể. Mọi lựa chọn nhánh tại các ngã ba từ đó trở đi phải chọn lại. Lượt vẫn tính là đã đi; không mất Bóng Tối. Cạnh quay lại không nằm trong đồ thị tiến, nên đường ngắn nhất tới đích luôn còn.
- **Cầu**: hai đường chéo nhau mà không gộp (hai ô không chung); hiện ra trên bàn như một cây cầu giấy. Quân không đổi đường khi đi qua cầu.
- **Độ khó** (chọn ở màn hình bắt đầu, lưu trong `st.difficulty`): Dễ có ít tầng nhánh, ít ngã ba 3, 0–1 đường quay ngược cả ván, ít nhánh Tử địa, không cầu; Thường như bản trước thêm một chút; Khó có nhiều tầng, nhiều ngã ba 3, đường quay ngược gần mỗi vùng, nhiều nhánh Tử địa, nhiều ô bẫy/hiểm cảnh và nhiều cầu. Bảng tham số: docs/INTEGRATION-board3.md.

## Các loại ô
| Ô | Chuyện gì xảy ra |
|---|---|
| Xuất phát | Ô đầu vùng Đồi Xanh; mọi người cùng đứng đây lúc đầu. |
| Đường | Không có gì. |
| Thử thách | Hiện thẻ nguy hiểm (1–3 ◆) và một câu hỏi (hoặc một thử thách giấy, xem mục sau); kết quả theo bảng độ hiếm bên dưới (số ô lùi khi Trượt nhân theo ◆ của thẻ). |
| Chỗ nghỉ | Bóng Tối −1. |
| Ô thưởng | Chọn nhận thưởng ngay, hoặc chơi một thử thách giấy trước (Trượt thì mất thưởng; còn lại cộng điểm độ sâu theo hạng, Một trong một tỷ thêm 1 thánh vật). Rồi hiện 2 trong 3 phần thưởng ngẫu nhiên (tiến 2 bước, Bóng Tối −1, nhận 1 thánh vật), chọn một. |
| Bẫy | Một câu hỏi (hoặc thử thách giấy, qua khi không Trượt): Cá bầy trở lên thì thoát. Trượt thì bị giữ lại: các lượt sau tung 5 hoặc 8 mới thoát, lần thứ 4 tự thoát (quá 3 lần thì tự ra). Tàn Vĩ Hồ Tộc không bao giờ bị giữ. |
| Kỵ sĩ đen | Một câu hỏi. Cá bầy trở lên: kỵ sĩ bay đi chặn người dẫn đầu khác (không ai thì thôi). Trượt: kỵ sĩ chặn bạn (ô ngay trước người đó), và Trượt thì thêm Bóng Tối +1. Ô Nha Tộc không bao giờ bị chặn. |
| Hiểm cảnh | Cả nhóm cùng trả lời một câu, lần lượt từ người đang đứng ở ô xuống; đáp án đã có người nêu thì người sau không được trùng (online nhiều máy: mọi người nộp cùng lúc, đáp án nộp trùng thì bản sau tính Trượt). Ai Trượt thì Bóng Tối +1 mỗi người (Hobbit/Pháp sư giảm theo tộc). Nếu không ai Trượt, người đứng ở ô này tiến 2 bước. Nếu ô này rút ra thử thách giấy thì chỉ người đứng ở ô chơi: không Trượt thì tiến 2 bước, Trượt thì Bóng Tối +1. |
| Tử Địa | Một câu khó, cần Hiếm trở lên. Trượt thì ngã xuống, trừ khi có thánh vật (dùng 1) hoặc là Lùn lần đầu. |
| Cổng Hi Sinh | Cuối nhánh Tử địa. Gặp boss của vùng. (a) Ở lại giữ cổng: bạn ngã, mọi người còn sống khác trong vùng chưa qua ô gộp được chuyển tới đoạn đuôi, Bóng Tối −2 (−3 nếu trong nhóm có Tịch Căn Mộc Nhân). (b) Liều một câu: Hiếm trở lên thì qua cổng và nhận 1 thánh vật. Trượt thì Bóng Tối +2 và lùi về ngã ba gần nhất của nhánh. |
| Núi Lửa (doom) | Ô cuối cùng. Chỉ người giữ nhẫn mới trả lời câu cuối; Cá bầy trở lên thì thắng (bấm nút hô "Hô to: Giấy không rách, bóng không thắng!"), trượt thì lùi 3 bước và Bóng Tối +1. Người không giữ nhẫn tới đây thì chờ. |

## Thử thách giấy (minigame) và chế độ sự kiện
- 30 thử thách giấy (`src/minigames/`), mỗi cái trả về một hạng độ hiếm (Trượt đến Một trong một tỷ). Hạng đó dùng đúng bảng OUTCOME và điểm độ sâu như một câu trả lời cùng hạng; thử thách giấy chỉ trả các hạng Trượt, Cá bầy, Hiếm, Vực sâu, Một trong một tỷ. Ở ô Thưởng, người chơi có thể chơi một thử thách trước khi chọn thưởng.
- **Chế độ sự kiện** áp cho thẻ nguy hiểm (Thử thách), Hiểm cảnh, Bẫy và đoạn liều của Cổng Hi Sinh. Mỗi lần gặp, ván tự rút một trong ba chế độ: chỉ câu hỏi (30%), chỉ thử thách giấy (50%), hoặc cho người chơi chọn một trong hai (20%); tính cả lựa chọn tự do, tỉ lệ kỳ vọng xấp xỉ 4:6. Chế độ bị ép thì vào thẳng câu hỏi hoặc thử thách, không có nút chọn và không có dòng báo. Ô Thưởng luôn cho chọn giữa nhận thưởng ngay và thử thách giấy; Tử Địa, Kỵ sĩ đen và Núi Lửa luôn là câu hỏi. Thử thách giấy ở Cổng Hi Sinh (đoạn liều) chạy mức khó cao, riêng độ khó Dễ thì mức thường.
- Cách rút: dùng bộ số ngẫu nhiên riêng suy ra từ hạt giống bàn, người chơi, ô đang đứng, số vòng và số thử thách đã chơi; không lấy từ dãy xúc xắc. Chọn hay không chọn thử thách giấy không làm lệch các lần tung sau. Cùng ván, cùng lượt thì chế độ và trò được rút giống nhau (xem lại bằng `?seed=`). Chế độ không cần lưu trong file lưu vì rút lại cho kết quả như cũ. Thử thách giấy rút theo vai (`roles`) của trò, tránh 6 trò chơi gần nhất.
- Bot `?auto`: nếu trang thử thách giấy mở quá lâu (bot không chơi được) thì trang được trả lời là Trượt qua `__game.abortPages`.

## Quái và boss (bestiary)
- Mỗi vùng có kho quái riêng (9–11 con, gồm quái giấy của `monsters.js`, `monsters2.js`, `monsters3.js` và boss của `bosses.js`). Trước mỗi sự kiện ở ô Thử thách / Hiểm cảnh / Bẫy / Tử Địa, một quái trong kho xuất hiện trên sân khấu tròn, kèm tên, lời dẫn và **hiệu ứng** của nó.
- Ô Cổng Hi Sinh gặp **boss** của vùng (chọn cố định theo hạt giống ván); Núi Lửa gặp một trong hai boss cuối: Dung Nham Vương hoặc Bách Ảnh Mẫu.
- 16 hiệu ứng quái (`EFFECTS` trong `src/bestiary.js`): đẩy lùi, mất lượt, làm rơi nhẫn, đổi chỗ, kéo đồng đội, tăng Bóng Tối, mục giấy (mỗi lượt +1 Bóng Tối), tăng độ khó câu sau, bẫy dễ, đồng hồ cát, cá cược gấp đôi, câm gợi ý, phục kích thêm câu khó, đèn lồng (thưởng), dây buộc đội, khóa ngã rẽ. **Với hiệu ứng quái, mọi đáp án được chấp nhận (từ Sinh vật phù du trở lên) đều là "đúng"; chỉ Trượt mới là "sai".** Hiệu ứng đổi Bóng Tối và bước tiến/lùi theo đúng/sai đó. Phần thưởng và độ khó câu vẫn theo hạng của đáp án. Phục kích (`ambush_chain`) hỏi thêm một câu khó (rút theo độ khó, không theo hạng) và chỉ Trượt câu đó mới cộng thêm Bóng Tối.

## Độ hiếm của đáp án (kiểu Krillion)
| Hạng | Độ sâu | Hiệu ứng mặc định (hiệu ứng quái có thể thay) |
|---|---|---|
| Trượt | 0 m | Lùi n ô (n = số ◆ thẻ nguy hiểm), Bóng Tối +1 |
| Sinh vật phù du (Plankton) | 10 m | Đứng yên, Bóng Tối +1 |
| Quá lắt léo (Too Clever) | 15 m | Lùi 1, không Bóng Tối |
| Cá bầy (Schooler) | 30 m | Đứng yên |
| Hiếm (Rare) | 60 m | Tiến 1 |
| Vực sâu (Deep Cut) | 85 m | Tiến 2, Bóng Tối −1 |
| Một trong một tỷ (One in a Krillion) | 100 m | Tiến 3, Bóng Tối −2, nhận 1 thánh vật |

Cứu bạn: khi một người Trượt ở ô Thử thách, những người còn sống được thử lần lượt một đáp án khác; ai đạt Cá bầy trở lên thì xóa hình phạt. Hoặc dùng 1 thánh vật để xóa hình phạt. (Online nhiều máy thì cả đoàn đã trả lời cùng lúc nên không có bước Cứu bạn.)

## Cả đoàn cùng lặn (câu hỏi kiểu Krillion)
Không còn bỏ phiếu. Đáp án chỉ được nhận khi khớp bảng đáp án (gồm lỗi gõ, không dấu, Telex, vùng miền), hoặc model chấm offline đủ chắc, hoặc người gõ tự chọn một đáp án gần giống trong bảng ở trang "Ý bạn là". Không khớp gì thì Trượt.
- **Online, từ 2 máy có người còn sống**: mỗi câu hỏi (Thử thách, Bẫy, Kỵ sĩ đen, Tử Địa, Cổng Hi Sinh, Núi Lửa, câu phục kích, Hiểm cảnh) là một pha chung. Mọi máy cùng gõ, không ai phải chờ lượt.
  - **Mảnh gợi ý**: mỗi máy nhận gợi ý riêng, chỉ máy đó thấy. Hai máy ghép cặp giữ hai nửa của MỘT đáp án (nửa chữ cái đầu, nửa số chữ), phải nói chuyện (chat, voice) mới ghép được. Máy lẻ cuối nhận một gợi ý nhỏ về đáp án Cá bầy. Chưa bao giờ là đáp án hạng Một trong một tỷ, chưa bao giờ là cả đáp án. Độ khó Dễ: gợi ý đủ (chữ đầu cộng độ dài); Thường: nửa chữ cái đầu + nửa độ dài; Khó: chỉ chữ cái đầu của từ đầu cộng độ dài, máy lẻ không có gợi ý. Elf nhận thêm một mảnh. Quái làm mù gợi ý thì không ai có mảnh.
  - **Nộp một lần, giấu tới khi lộ**: ai cũng thấy dấu tích "đã nộp" của nhau, không thấy chữ. Hết giờ (giây mỗi câu của phòng, mặc định 90 giây) hoặc khi mọi máy còn kết nối đã nộp thì lộ cùng lúc, từ hạng thấp đến cao. Máy mất kết nối quá 8 giây không chặn pha (về kịp thì vẫn thấy lại trang và mảnh của mình).
  - **Hạng của đoàn** là hạng cao nhất trong các đáp án khác nhau. Cùng một đáp án (cùng mục trong bảng, hoặc cùng chữ sau khi bỏ dấu và từ chung) chỉ tính một lần, bản sau hiện "Trùng". Hiệu ứng thật (bước, Bóng Tối, quái) áp lên người có lượt như cũ theo hạng của đoàn.
  - **Thưởng ăn ý**: từ Cá bầy trở lên, có đủ số đáp án khác nhau (cả hai người trong đoàn hai, 3 người nếu đoàn từ 3) và phủ ít nhất hai hạng thì Bóng Tối −1. Đáp án Sinh vật phù du, Quá lắt léo, Trượt không tính. Trang lộ ghi tên người có đáp án hay nhất.
  - **Câu hỏi khó hơn theo số máy**: đoàn càng đông, câu được rút là câu khó nhất trong 2×số máy lần rút (tối đa 8), trừ khi quái buộc câu dễ (xem `tools/sim_team.mjs`).
  - **Hiểm cảnh**: mỗi người nộp đáp án cho chính mình; trùng thì người sau trong thứ tự (người ở ô trước) tính Trượt; Bóng Tối +1 cho mỗi người Trượt như cũ.
- **Một máy nhiều người (hot-seat)**: người có lượt vẫn là người gõ, nhưng mảnh gợi ý của mọi người trên máy hiện công khai ở khối "Hội ý" để cả bàn bàn nhau.
- **Một người**: như trước (Elf vẫn có gợi ý riêng), không có mảnh ghép, không bỏ phiếu.

## Ngã, nhẫn, thánh vật
- Người ngã bỏ lượt, quân cờ thành bia mộ giấy nằm trên ô và không chặn ô.
- Nhẫn rơi khi người giữ nhẫn ngã: nhẫn nằm tại ô đó. Một người còn sống phải đi qua (hoặc đứng ngay trên) ô đó để nhặt. Nếu tất cả còn sống đều đứng ở Núi Lửa mà không ai giữ nhẫn, ván thua.
- Khi cả nhóm đã ngã: ván thua.
- Thánh vật (✦) dùng để xóa một lần Trượt (Thử thách/Hiểm cảnh) hoặc cứu khỏi ngã ở Tử Địa; nhận từ hạng Một trong một tỷ, ô thưởng, hoặc qua Cổng Hi Sinh.

## Trang bị, cấp và vàng
Mỗi nhân vật bắt đầu với một vũ khí Phàm hợp tộc đã mặc, 40 vàng và một Dầu đèn. Qua thử thách, hiểm cảnh, bẫy, Tử Địa, Cổng Hi Sinh và Núi Lửa, người tham gia nhận EXP, vàng và có cơ hội nhặt đồ; hạng trả lời, vùng, độ khó và trang bị ảnh hưởng phần thưởng. EXP nhận thêm theo `1 + (Tâm + hiệu ứng EXP)/100`; vàng thêm theo `1 + min(1, ATK/250) + hiệu ứng vàng/100 + May/200`. Cấp kế tiếp cần `round(30 × cấp^1.5)` EXP; mỗi cấp cho 3 điểm tự do để cộng vào một trong sáu chỉ số, tối đa 99.

Trang bị tăng sức mạnh theo độ hiếm, cường hóa và chỉ số tương thích; thiếu cấp hoặc chỉ số yêu cầu làm sức mạnh còn 60%. ATK cộng sức mạnh vũ khí và `floor(cấp/2)`; DEF cộng giáp và `floor(Bền/3)`. Guard có thể giảm một Bóng Tối từ câu trả lời trượt; move có cơ hội thêm một bước khi tung xúc xắc. Túi chứa tối đa 24 món. Ở ô nghỉ chân hoặc START, có thể ghé cửa hàng; mua tại đây giá thường, ngoài đó giá tăng 25%, còn bán đồ chỉ được tại chốn nghỉ.

Mười món đang mặc cùng chất liệu tạo bộ theo `tier`; tier nhiều món nhất được chọn, nếu hòa thì chọn tier cao hơn. Từ 3/5/7 món, bộ tăng ATK và DEF của trang bị lần lượt 4%/10%/18%; mốc 5 thêm 3% Guard, mốc 7 thêm 5 May. Chất liệu Mộc chỉ có hai mốc đầu.

## Trận giấy
Mặc định ván mới bật giao đấu ở Thử thách, Tử Địa, nhánh liều của Cổng Hi Sinh và Núi Lửa. `?combat=0` dùng lại luật hỏi đáp cũ; save trước khi có cờ này được xem là tắt trận giấy. Thời gian ván tự động tăng 20% khi giao đấu bật. Hiểm cảnh, Bẫy và Chỗ nghỉ không đổi.

Trước trận, xem Lực chiến hai bên rồi chọn Chiến hoặc Rút lui (chỉ ở trận thường; rút lui lùi 2 bước, mất 10% vàng, không tăng Bóng Tối). Người giữ Nhẫn có Lực chiến giao đấu tăng 20% ở mọi vai; nếu thua, Bóng Tối tăng thêm 1. Ở vai Thử thách, quái có 18% cơ hội xuất hiện thành đầu đàn: Sức quái tăng 35%, và trước trận người chơi chọn Thách đấu hoặc Lẩn đi; lẩn đi không đánh, không thưởng, không phạt. Đầu đàn bị hạ thưởng gấp đôi EXP và vàng, đồ rơi tăng một bậc độ hiếm, tối đa Thần Bí. Trong giao đấu ở Bẫy, có thể né hậu quả bằng Né của nhân vật (tối đa 25%).

Thử thách giấy chiếm khoảng 60% sự kiện, câu hỏi khoảng 40% (30% chỉ câu hỏi, 50% chỉ trò chơi, 20% cho người chơi chọn). Trong kho 30 trò, trò hành động được chọn nhiều gấp đôi. Nhân vật có Lực chiến cao hơn mức kỳ vọng của giai đoạn ván thì có tới 15% cơ hội được nâng một hạng (Học Trò hoặc Hiếm lên một bậc; Krillion không bao giờ do may rủi); Sức, Né, Sinh Lực, Trí và May còn giúp trực tiếp bên trong từng trò mới (thêm mạng, đạn chậm hơn, vùng an toàn rộng hơn, điểm cao hơn, nhiều vật thưởng hơn), nhẹ để kỹ năng vẫn quyết định.

Mỗi hiệp chọn Công, Vững hoặc Thủ, rồi trả lời câu hỏi; một số sự kiện có thể thay câu hỏi đầu bằng thử thách giấy. Sức quái dựa trên tiến độ vùng, vai trò, độ khó và một độ lệch cố định theo hạt giống; Gan bằng 80% Sức quái. Công gây `round(Lực chiến × q × hệ số thế × hiệu ứng vũ khí)`, trong đó `q` lần lượt là 0 khi Trượt, 0,5–1,6 theo hạng còn lại. Chí mạng nhân đôi sát thương; Một trong một tỷ luôn chí mạng. Nếu quái còn Gan, nó đánh trả theo Sức quái, hạng đáp án, thế, DEF và khả năng né. Công đánh mạnh nhưng nhận đòn nặng; Thủ gây ít sát thương nhưng giảm đòn trả. Thắng khi Gan cạn; thua khi Giấy về 0 hoặc hết số hiệp.

Thắng dùng hạng tốt nhất trong trận để áp tiến/lùi và Bóng Tối; thua tính như Trượt, hồi Giấy về 30% tối đa. Tử Địa vẫn có thể làm người chơi ngã, trừ khi Lùn hoặc thánh vật cứu; Cổng Hi Sinh giữ nguyên lựa chọn ở lại; Núi Lửa vẫn cần người giữ nhẫn hô câu cuối. Hiệu ứng quái chỉ áp một lần khi trận khép lại; Phục kích thêm một hiệp. Thua chỉ nhận 25% EXP, không rơi đồ. HP hồi 10% tối đa đầu lượt, đầy lại ở Chỗ nghỉ; Keo dán giấy hồi 50%, Sương mai hồi 25% và xóa một lớp chống Trượt.

Đặc tính vũ khí: kiếm đỡ đòn khi Trượt; kiếm lớn tăng sát thương nhưng không làm nhẹ đòn trả khi đáp đúng; dao găm tăng chí mạng; rìu kết liễu quái yếu; rìu lớn tăng sát thương ở hạng Hiếm trở lên; búa có thể làm quái choáng; giáo giảm đòn trả; cung bắn mở đầu; nỏ mạnh ở hiệp chẵn; trượng cộng Trí vào sát thương; đũa phép tăng sát thương và né; sách phép hồi Giấy khi đáp đúng; chuông làm nhẹ đòn kế; roi trói quái và đánh mở đầu; quạt tăng né; vuốt làm đòn sau mạnh hơn. Khiên giảm sát thương theo DEF gốc; đèn lồng tăng sát thương và thêm một hiệp.

## Thắng và thua
- Thắng: người giữ nhẫn trả lời đạt Cá bầy trở lên ở Núi Lửa. Người khác tới Núi Lửa thì chờ.
- Thua: Bóng Tối đầy 10 ô, hoặc cả nhóm đã ngã, hoặc không còn ai giữ nhẫn mà mọi người sống đều đứng ở Núi Lửa, hoặc hết giờ ván mà chưa tới Núi Lửa (cả nhóm thua).
- Đồng hồ ván (v9): thời gian cả ván chọn trên màn bắt đầu (Tự động, Không giới hạn, 15–90 phút). Tự động = số vùng × 7 / 5 / 4 phút (Dễ / Thường / Khó), làm tròn lên bội 5. Đồng hồ tạm dừng khi đang phim giấy hoặc khi màn bắt đầu hiện; các trang trả lời vẫn tính giờ. Bot `?auto` không bật đồng hồ trừ khi có `?timer=`.

## Menu chính
- **Tiếp tục** (khi có ván lưu, ghi số vòng và số người), **Ván mới**, **Chơi online**, **Thử thách** (thử thách giấy), **Cài đặt**, **Hướng dẫn** (luật nhanh), **Thống kê**.
- **Cài đặt**: chỉ phần cá nhân của máy đang cầm: âm lượng, nhạc, hiệu ứng, hiệu ứng nhẹ, tốc độ, ngôn ngữ, phim (bật/tắt phim giấy), tải lại, mặc định. Độ khó và các cài đặt ván khác không nằm ở đây. Đang chơi chỉ có thêm một dòng chỉ đọc cho biết độ khó của ván.

## Màn hình ván mới
- Chọn 1–4 người chơi (chơi chung một máy), tên, và 8 tộc (nút màu theo tộc). Đặt trước số Bóng Tối ban đầu (0–6), giới hạn thời gian mỗi câu (0–120 giây), độ khó (Dễ, Thường, Khó), thời gian cả ván (xem Thắng và thua), hạt giống ván, số vùng (5–12). Có nút tải/nhập câu hỏi và nút tải số liệu câu trả lời. **Các cài đặt ván này chỉ người chơi một máy hoặc chủ phòng chỉnh được, và chỉ trước khi vào ván.** Online, khách thấy một dòng chỉ đọc các cài đặt của chủ phòng, đổi theo ngay khi chủ phòng đổi. Vào ván rồi thì không ai đổi được nữa, kể cả chủ phòng, và ván lưu giữ nguyên cài đặt cũ.

## Chơi online
- Chủ phòng tạo phòng bằng mã 5 ký tự (ví dụ ABCDE), tối đa 4 người tính cả người chơi trên máy của chủ phòng. Mỗi khách là một người. Mỗi khách tự đặt tên và chọn chủng tộc của mình ở sảnh (nút Nhân vật), chỉ trước khi ván bắt đầu; trong một phòng không hai người cùng tộc (kể cả người chơi trên máy chủ phòng). Khách chưa chọn thì khi bắt đầu nhận chủng tộc còn trống đầu tiên.
- **Sảnh**: khách vào bằng mã rồi bấm **Sẵn sàng** (sau đó là **Hủy sẵn sàng**). Chủ phòng bấm **Bắt đầu** khi có ít nhất một khách và mọi khách đã sẵn sàng; chủ phòng bấm **Đuổi** để đuổi một khách. Khách mất kết nối thì tự thử lại và giữ ghế 40 giây; hết giờ ghế thành Đã rời và AI chơi thay, nhưng khách quay lại vẫn lấy lại được ghế giữa ván. Khi chủ phòng tải lại trang, mọi ghế khách được giữ 180 giây.
- Ai đến lượt thì máy người đó mới bấm được xúc xắc và trả lời. Các máy khác xem cùng bàn cờ, cùng câu hỏi và kết quả.
- **Tự đi giùm khi một người im quá lâu** (chỉ khi có người chơi trên máy khác; một máy, hot-seat và một người chơi thì không bật). Đếm từ lúc nút hoặc trang chờ người đó hiện ra, mọi thao tác của họ (gõ, bấm, kéo) đặt lại đồng hồ. Sau 60 giây (`AFK_MS` trong `src/autopilot.js`) máy chủ phòng làm thay bằng đúng hàm mà một cú bấm sẽ gọi, chỉ với các lựa chọn dễ: Tung xúc xắc thì tung; trang chỉ có nút Tiếp thì bấm Tiếp; ngã ba thì chọn ngẫu nhiên một nhánh không phải Tử địa (bộ số riêng của ván); trao nhẫn thì giữ nhẫn; Ô Thưởng thì lấy thưởng ngay (không chơi thử thách) và chọn bớt Bóng Tối nếu có; Cổng Hi Sinh thì chọn đối mặt câu hỏi (không hi sinh); gần ngã ở Tử địa thì dùng thánh vật nếu có; "Ý bạn là" thì chọn "không". 15 giây cuối, người có lượt thấy dòng "Tự đi sau N s", các máy khác thấy một chấm và số giây. Ghế đang mất kết nối thì đồng hồ đứng yên (đã có luật giữ ghế 40 giây). **Không bao giờ trả lời câu hỏi hay chơi thử thách giùm**: câu hỏi và pha chung có đồng hồ riêng (giây mỗi câu), hết giờ thì Trượt. Riêng khi "giây mỗi câu" = 0 thì online câu hỏi có trần 120 giây, và thử thách giấy luôn có trần 180 giây (đồng hồ của trò chỉ chạy từ nước đi đầu); hết trần thì Trượt, có một dòng báo.
- Đáp án không có trong bảng: không còn chủ phòng bỏ phiếu. Chỉ "Ý bạn là" do chính người gõ chọn (xem "Cả đoàn cùng lặn"). Chủ phòng chấm mọi đáp án; khách chỉ gửi chữ đã gõ (tối đa 80 ký tự) và chỉ cho đúng các ô mình giữ, một lần mỗi pha.
- **Kiểm tra phía chủ phòng (chống gian lận)**: chủ phòng không tin gói tin của khách.
  - Kết quả thử thách giấy chạy trên máy của khách nên chủ phòng chỉ kiểm tính khả dĩ (`guardMinigameResult`, `MIN_SECONDS` trong `src/minigames/index.js`), không chơi lại ván. Chủ phòng ghi giờ gửi trang; nếu thời gian chờ ngắn hơn mức người thật cần cho hạng đó thì hạng bị hạ xuống hạng cao nhất còn khả dĩ, dưới 3 giây thì tính Trượt. Ghế của chủ phòng không bị kiểm. Một người chờ đủ lâu mà vẫn báo hạng cao thì kiểm tra này không bắt được; muốn chặn hẳn phải để chủ phòng chạy lại ván từ bản ghi thao tác (chưa làm).
  - Chữ tóm tắt và điểm do khách gửi không bao giờ được hiển thị hay cộng: chủ phòng tự viết dòng tóm tắt từ hạng và id trò, điểm kẹp trong [0, 1 000 000], khóa lạ bị bỏ.
  - Mỗi trang chỉ nhận một câu trả lời, và chỉ từ máy giữ ghế đó. Trả lời lặp, trả lời cho trang cũ, hoặc từ ghế khác bị bỏ. Gói `uiRes` phải có đúng khóa `t`, `id`, `value`, kích thước nhỏ, và mỗi khách bị giới hạn 10 gói liên tiếp rồi 5 gói mỗi giây.
  - Hạt giống của thử thách giấy do chủ phòng chọn. Bảng đáp án của câu hỏi và trạng thái xúc xắc (`st.seed`) không gửi cho khách.
- Khách bấm Rời phòng hoặc bị Đuổi: mã ghế (token) mất hiệu lực ngay, chủ phòng chơi thay phần ghế đó. Chủ phòng rời hẳn: ván dừng.
- **Chủ phòng tải lại trang**: ván và phòng được ghi trong trình duyệt của chủ phòng (mỗi đầu lượt, mỗi 20 giây, khi đóng trang; quá 10 phút thì bỏ). Mở lại trang sẽ hiện màn "Phòng cũ còn giữ" với nút Tiếp tục phòng và Bỏ. Khách nối lại đúng ghế cũ trong 3 phút; ai không về kịp thì chủ phòng chơi thay. Ván kết thúc hoặc chủ phòng Rời phòng thì xóa bản ghi.
- **Trò chuyện** (ô nổi góc phải, nút Chat): gõ tin, Enter gửi; tối đa 200 ký tự, chậm nhất 400 ms một tin; hiện ở mọi máy trong phòng, có dòng hệ thống khi người vào/rời.
- **Voice** (cùng ô nổi, nút "Vào voice"): gọi thoại nhiều người qua WebRTC (PeerJS), tắt/bật mic, hiển thị ai đang nói. Cần HTTPS hoặc localhost và trình duyệt cho phép micro. `?net=local` (BroadcastChannel, 2 tab cùng máy) chỉ để thử chat/ván, không có voice.

## Khác với Jumanji gốc (1995)
Jumanji gốc dùng hai xúc xắc, thẻ giải mã, ô trống và lưới Doomsday. Bản này giữ tinh thần đó: một bàn cờ cây quyết định, thẻ nguy hiểm thành câu đố, lưới 10 ô, con tê giác thành Kỵ sĩ đen, thêm quái giấy và boss theo vùng đất. Luật cụ thể là luật nhà, có thể chỉnh trong `src/rules.js`, `src/races.js`, `src/bestiary.js` và `src/main.js`.
