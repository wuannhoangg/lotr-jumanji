# Luật chơi (bản 8)

Mục tiêu: đưa chiếc nhẫn giấy qua các vùng đất tới Núi Lửa. Người giữ nhẫn phải trả lời câu cuối và bấm nút hô "Hô to: Giấy không rách, bóng không thắng!" trước khi Lưới Bóng Tối đầy 10 ô. Cả đội thắng hoặc thua cùng nhau. Điểm "độ sâu" (mét) cho biết ai đi sâu nhất.

## Bàn cờ: các vùng và cây quyết định
- Mỗi ván có **5 đến 12 vùng** (mặc định ngẫu nhiên 5–12; chọn được ở màn hình bắt đầu), lấy từ 12 vùng đất (`src/biomes.js`): Đồi Xanh, Rừng Già, Đỉnh Gió, Hầm Mỏ, Sông Vàng, Đầm Lầy, Sa Mạc Thuỷ Tinh, Núi Tuyết, Bờ Biển, Rừng Già Nhiệt Đới, Trời Cao, Núi Lửa. Vùng đầu luôn là Đồi Xanh, vùng cuối luôn là Núi Lửa.
- Mỗi vùng là một **rừng nhánh** (`src/board.js`, `src/story.js`): từ ô đầu quạt ra nhiều nhánh ở hai bên, nhánh lại tách nhánh con (2 hoặc 3 hướng cùng lúc), hai nhánh kề có thể gộp với nhau giữa đường, và mọi nhánh cuối cùng gộp về **một ô gộp** (`join`) rồi đi 2 ô đuôi sang vùng sau.
- Hình dạng cây đổi theo **hạt giống ván** (mỗi đoạn dài ngắn hơn/kém 1 ô, nhãn và vị trí theo seed). Nhập lại hạt giống ở màn hình bắt đầu để chơi đúng bản đồ, vùng và quái cũ (`?seed=SỐ`).
- Mỗi người đi con đường riêng của mình nên không nhìn thấy người khác trên bàn; nhìn thấy nhau qua chat/voice (online) và bảng người chơi trên HUD.

## Chủng tộc
Mỗi người chơi chọn một trong 8 chủng tộc ở màn hình bắt đầu (mặc định mỗi người một tộc khác nhau). Kỹ năng là bị động, không cần bấm.

| Tộc | Kỹ năng |
|---|---|
| Hobbit | Bóng tối từ câu trả lời của chính bạn giảm 1 (không xuống dưới 0). Hobbit mang nhẫn lúc đầu; không có Hobbit thì người chơi 0 mang. |
| Elf | Trang trả lời hiện chữ cái đầu và số chữ của một đáp án Cá bầy hoặc Hiếm. |
| Lùn | Lần đầu thất bại ở ô Tử Địa thì không ngã, chỉ Bóng tối +1. |
| Pháp sư | Trả lời Hiếm trở lên thì Bóng tối giảm thêm 1. |
| Orc | Mỗi lần tung xúc xắc đi thêm 1 bước (trừ khi bước thêm sẽ vượt ô cuối). |
| Tàn Vĩ Hồ Tộc (foxkin) | Miễn nhiễm bẫy (`trapImmune`): trả lời trượt ở ô Bẫy không bị giữ lại lượt nào. |
| Ô Nha Tộc (ravenkin) | Bay qua kỵ sĩ (`riderImmune`): Kỵ sĩ đen không bao giờ chặn ô của bạn, và bị săn thì kỵ sĩ bỏ qua bạn. |
| Tịch Căn Mộc Nhân (treefolk) | Rễ sâu (`gateBonus`): khi ai đó hi sinh ở Cổng Hi Sinh, Bóng tối giảm thêm 1 cho cả đội (tổng −3). |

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
| Thử thách | Hiện thẻ nguy hiểm (1–3 ◆) và một câu hỏi; kết quả theo bảng độ hiếm bên dưới (số ô tiến/lùi nhân theo ◆ của thẻ). |
| Chỗ nghỉ | Bóng tối −1. |
| Ô thưởng | Hiện 2 trong 3 phần thưởng ngẫu nhiên (tiến 2 bước, Bóng tối −1, nhận 1 thánh vật). Chọn một. |
| Bẫy | Một câu hỏi: Cá bầy trở lên thì thoát. Trượt thì bị giữ lại: các lượt sau tung 5 hoặc 8 mới thoát, lần thứ 4 tự thoát (quá 3 lần thì tự ra). Tàn Vĩ Hồ Tộc không bao giờ bị giữ. |
| Kỵ sĩ đen | Một câu hỏi. Cá bầy trở lên: kỵ sĩ bay đi chặn người dẫn đầu khác (không ai thì thôi). Trượt: kỵ sĩ chặn bạn (ô ngay trước người đó), và Trượt thì thêm Bóng tối +1. Ô Nha Tộc không bao giờ bị chặn. |
| Hiểm cảnh | Cả nhóm cùng trả lời, lần lượt từ người đáp xuống; mỗi người một câu khác nhau. Ai đạt Cá bầy trở lên thì đóng góp 1; còn ai Trượt thì Bóng tối +1 mỗi người (Hobbit/Pháp sư giảm theo tộc). Nếu tất cả vượt qua, cả nhóm tiến 2 bước. |
| Tử Địa | Một câu khó, cần Hiếm trở lên. Trượt thì ngã xuống, trừ khi có thánh vật (dùng 1) hoặc là Lùn lần đầu. |
| Cổng Hi Sinh | Cuối nhánh Tử địa. Gặp boss của vùng. (a) Ở lại giữ cổng: bạn ngã, mọi người còn sống khác trong vùng chưa qua ô gộp được chuyển tới đoạn đuôi, Bóng tối −2 (−3 nếu trong đội có Tịch Căn Mộc Nhân). (b) Liều một câu: Hiếm trở lên thì qua cổng và nhận 1 thánh vật. Trượt thì Bóng tối +2 và lùi về ngã ba gần nhất của nhánh. |
| Núi Lửa (doom) | Ô cuối cùng. Chỉ người giữ nhẫn mới trả lời câu cuối; Hiếm trở lên thì thắng (bấm nút hô "Hô to: Giấy không rách, bóng không thắng!"), trượt thì lùi 3 bước và Bóng tối +1. Người không giữ nhẫn tới đây thì chờ. |

## Quái và boss (bestiary)
- Mỗi vùng có kho quái riêng (9–11 con, gồm quái giấy của `monsters.js`, `monsters2.js`, `monsters3.js` và boss của `bosses.js`). Trước mỗi sự kiện ở ô Thử thách / Hiểm cảnh / Bẫy / Tử Địa, một quái trong kho xuất hiện trên sân khấu tròn, kèm tên, lời dẫn và **hiệu ứng** của nó.
- Ô Cổng Hi Sinh gặp **boss** của vùng (chọn cố định theo hạt giống ván); Núi Lửa gặp boss cuối (Con Mắt Bóng Đêm).
- 16 hiệu ứng quái (`EFFECTS` trong `src/bestiary.js`): đẩy lùi, mất lượt, làm rơi nhẫn, đổi chỗ, kéo đồng đội, tăng Bóng tối, mục giấy (mỗi lượt +1 Bóng tối), tăng độ khó câu sau, bẫy dễ, đồng hồ cát, cá cược gấp đôi, câm gợi ý, phục kích thêm câu khó, đèn lồng (thưởng), dây buộc đội, khoá ngã rẽ. **Với hiệu ứng quái, mọi đáp án được chấp nhận (từ Sinh vật phù du trở lên) đều là "đúng"; chỉ Trượt mới là "sai".** Hiệu ứng đổi Bóng tối và bước tiến/lùi theo đúng/sai đó. Phần thưởng và độ khó câu vẫn theo hạng của đáp án. Phục kích (`ambush_chain`) hỏi thêm một câu khó (rút theo độ khó, không theo hạng) và chỉ Trượt câu đó mới cộng thêm Bóng tối.

## Độ hiếm của đáp án (kiểu Krillion)
| Hạng | Độ sâu | Hiệu ứng mặc định (hiệu ứng quái có thể thay) |
|---|---|---|
| Trượt | 0 m | Lùi n ô (n = số ◆ thẻ nguy hiểm), Bóng tối +1 |
| Sinh vật phù du (Plankton) | 10 m | Đứng yên, Bóng tối +1 |
| Quá lắt léo (Too Clever) | 15 m | Lùi 1, không Bóng tối |
| Cá bầy (Schooler) | 30 m | Đứng yên |
| Hiếm (Rare) | 60 m | Tiến 1 |
| Vực sâu (Deep Cut) | 85 m | Tiến 2, Bóng tối −1 |
| Một trong một tỷ (One in a Krillion) | 100 m | Tiến 3, Bóng tối −2, nhận 1 thánh vật |

Cứu bạn: khi một người Trượt ở ô Thử thách, những người còn sống được thử lần lượt một đáp án khác; ai đạt Cá bầy trở lên thì xoá hình phạt. Hoặc dùng 1 thánh vật để xoá hình phạt.

## Ngã, nhẫn, thánh vật
- Người ngã bỏ lượt, quân cờ thành bia mộ giấy nằm trên ô và không chặn ô.
- Nhẫn rơi khi người giữ nhẫn ngã: nhẫn nằm tại ô đó. Một người còn sống phải đi qua (hoặc đứng ngay trên) ô đó để nhặt. Nếu tất cả còn sống đều đứng ở Núi Lửa mà không ai giữ nhẫn, ván thua.
- Khi cả đội đã ngã: ván thua.
- Thánh vật (✦) dùng để xoá một lần Trượt (Thử thách/Hiểm cảnh) hoặc cứu khỏi ngã ở Tử Địa; nhận từ hạng Một trong một tỷ, ô thưởng, hoặc qua Cổng Hi Sinh.

## Thắng và thua
- Thắng: người giữ nhẫn trả lời đạt Hiếm trở lên ở Núi Lửa. Người khác tới Núi Lửa thì chờ.
- Thua: Bóng tối đầy 10 ô, hoặc cả đội đã ngã, hoặc không còn ai giữ nhẫn mà mọi người sống đều đứng ở Núi Lửa, hoặc hết giờ ván mà chưa tới Núi Lửa (cả đội thua).
- Đồng hồ ván (v9): thời gian cả ván chọn trên màn bắt đầu (Tự động, Không giới hạn, 15–90 phút). Tự động = số vùng × 7 / 5 / 4 phút (Dễ / Thường / Khó), làm tròn lên bội 5. Đồng hồ tạm dừng khi đang phim giấy hoặc khi màn bắt đầu hiện; các trang trả lời vẫn tính giờ. Bot `?auto` không bật đồng hồ trừ khi có `?timer=`.

## Màn hình bắt đầu
- Chọn 1–4 người chơi (chơi chung một máy), tên, và 8 tộc (nút màu theo tộc). Đặt trước số Bóng tối ban đầu (0–6), giới hạn thời gian mỗi câu (0–120 giây), độ khó (Dễ, Thường, Khó), thời gian cả ván (xem Thắng và thua), hạt giống ván, số vùng (5–12). Có nút "Tiếp tục ván" nếu có ván lưu, nút bật/tắt phim giấy, nút tải/nhập câu hỏi, nút tải số liệu câu trả lời.

## Chơi online
- Một máy tạo phòng (máy chủ phòng), tối đa 4 người tính cả người chơi trên máy chủ. Mỗi máy khách là một người. Người vào phòng được máy chủ gán chủng tộc còn trống.
- Ai đến lượt thì máy người đó mới bấm được xúc xắc và trả lời. Các máy khác xem cùng bàn cờ, cùng câu hỏi và kết quả.
- Đáp án không có trong bảng: máy chủ phòng quyết định đúng hay sai.
- Một máy khách rời phòng: ghế đó do máy chủ phòng chơi tiếp. Máy chủ phòng rời: ván dừng.
- **Chat** (ô nổi góc phải, nút "Chat"): gõ tin, Enter gửi; tối đa 200 ký tự, chậm nhất 400 ms một tin; hiện ở mọi máy trong phòng, có dòng hệ thống khi người vào/rời.
- **Voice** (cùng ô nổi, nút "Vào voice"): gọi thoại nhiều người qua WebRTC (PeerJS), tắt/bật mic, hiển thị ai đang nói. Cần HTTPS hoặc localhost và trình duyệt cho phép micro. `?net=local` (BroadcastChannel, 2 tab cùng máy) chỉ để thử chat/ván, không có voice.

## Khác với Jumanji gốc (1995)
Jumanji gốc dùng hai xúc xắc, thẻ giải mã, ô trống và lưới Doomsday. Bản này giữ tinh thần đó: một bàn cờ cây quyết định, thẻ nguy hiểm thành câu đố, lưới 10 ô, con tê giác thành Kỵ sĩ đen, thêm quái giấy và boss theo vùng đất. Luật cụ thể là luật nhà, có thể chỉnh trong `src/rules.js`, `src/races.js`, `src/bestiary.js` và `src/main.js`.
