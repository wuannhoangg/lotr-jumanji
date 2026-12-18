# Rà soát văn phong chữ hiển thị (agent humanizer, bản 8)

## Phạm vi
- Đã rà: `src/story.js` (lời dẫn 10 vùng, 16 thẻ nguy hiểm, lời mở, thắng, thua), `src/i18n.js` (câu giao diện), `src/races.js`, `src/heroes.js` (RACES_EXTRA), `src/biomes.js` (mô tả 12 vùng), `src/monsters2.js` (mô tả quái đợt 2), `RULES.md`, `README.md`.
- Đã rà nhưng giữ nguyên: phụ đề `src/cinematic.js`, mô tả quái/boss trong `src/monsters.js`, `src/monsters2.js` (phần còn lại), `src/bosses.js` (BOSS_INFO).
- Chưa có để rà: `src/bestiary.js`, `src/monsters3.js`, `<thư mục làm việc>\out\bestiary_design.json` (thời điểm viết báo cáo chưa có file JSON, chỉ có `bestiary_design.raw.txt`). Cần chạy lại humanizer sau khi các file này có.
- Không đụng: khoá, id, tên hàm, placeholder (`{n}`, `${...}`, `{who}`), logic, `src/data/*`.

## Tiêu chí
1. Mở bằng việc kể, không mở bằng khẩu hiệu hay câu tổng kết đạo lý. Mỗi câu thêm một chi tiết cụ thể (đồi, cửa tròn, khói bếp, tro, tuyết).
2. Bỏ kiểu "không chỉ... mà còn", "không phải... mà là", và câu đôi đối lập chỉ để nhấn.
3. Bỏ bộ ba liệt kê nhồi nhét; chỉ giữ khi nội dung đúng là ba ý.
4. Mỗi câu một ý; câu ngắn và câu dài xen nhau, không đều tăm tắp.
5. Tiếng Việt viết tự nhiên, đúng dấu, không dịch máy từ tiếng Anh. Tiếng Anh giữ cùng nội dung nhưng viết lại theo nhịp của chính nó.
6. Không thêm tên riêng, sự kiện hay lời thoại từ phim hay sách. Các tên Tolkien có sẵn trong mã (xem phần chưa sửa) được giữ, không thêm mới.
7. Giữ mọi quy tắc và con số của luật: 16 thẻ, 10 vùng, mức hiếm, số bước, mức tăng giảm Bóng Tối. Không đổi nghĩa.

## Ví dụ trước và sau (10 ví dụ tiêu biểu)
1. Đồi Xanh (story.js), trước: "Những ngọn đồi giấy mềm mại mở ra dưới nắng sớm, cửa tròn và khói bếp phía xa. Một con đường đá dẫn vào rừng, còn lối tắt ven suối thì tối và ẩm hơn."
   sau: "Đồi giấy nối nhau dưới nắng sớm. Xa xa có vài cửa tròn và khói bếp. Đường đá đi thẳng vào rừng; lối tắt ven suối thì tối và ẩm hơn."
2. Thẻ nguy hiểm (story.js), trước: "Sợi tơ dính như hồ dán, càng giãy càng chặt."
   sau: "Sợi tơ dính như hồ. Càng giãy thì càng siết."
3. Thẻ nguy hiểm (story.js), trước: "Mí mắt trên tháp khẽ hé ra, tìm kẻ nào còn chần chừ."
   sau: "Mí mắt trên tháp hé ra một khe. Nó đang tìm ai còn chần chừ."
4. Lời tiếng Việt khi trả lời (i18n.js, bậc Sinh vật phù du), trước: "Đúng, nhưng ai cũng nghĩ ra. Bạn qua ải, Con Mắt để ý."
   sau: "Đúng, nhưng ai cũng nghĩ ra được. Qua ải, nhưng Con Mắt đã để ý."
5. Bậc Một trong một tỷ (i18n.js), trước: "Gần như không ai nghĩ ra! Tiến ba bước và nhận một di vật."
   sau: "Hầu như không ai nghĩ ra câu này! Tiến ba bước và nhận một di vật."
6. Cổng Hi Sinh (i18n.js, gateQ), trước: "...Hoặc liều một câu khó: Hiếm trở lên thì cả bạn qua cổng và nhận 1 thánh vật..." (câu này không rõ ai qua cổng)
   sau: "...Hoặc liều một câu khó: từ Hiếm trở lên thì người liều qua cổng, nhận 1 thánh vật..." (sửa cả nghĩa)
7. Đợt chờ người giữ nhẫn (i18n.js), trước: "{n} tới Núi Lửa nhưng nhẫn không ở đây. Cần người giữ nhẫn trả lời."
   sau: "{n} đã tới Núi Lửa, nhưng nhẫn đang ở tay người khác. Người giữ nhẫn phải trả lời."
8. Bờ Biển (biomes.js), trước: "Cát vàng bị sóng liếm mỗi buổi triều lên, và phía xa là cổng đá đã nửa chìm trong nước. Có tàu đắm nằm nghiêng, còn san hô đỏ mọc trên những cột đổ."
   sau: "Thuỷ triều lên mỗi sáng liếm qua bãi cát vàng. Phía xa, một cổng đá đã nửa chìm. Con tàu đắm nằm nghiêng, san hô đỏ bám trên các cột đổ."
9. Kỵ sĩ sói bản 2 (monsters2.js), trước: "...khiên đỏ và thương có cờ, lao như bão qua đồng cỏ." (cụm "lao như bão qua đồng cỏ" trùng với kỵ sói bản 1)
   sau: "...khiên đỏ, ngọn thương treo cờ. Đi đâu, khói cũng bốc lên theo vó." (đổi hình ảnh, không lặp)
10. Lời mở (story.js), trước: "Một chiếc hộp gỗ cũ trên gác mái. Bên trong là một bàn cờ bằng giấy..."
    sau: "Trên gác mái có một chiếc hộp gỗ cũ. Bên trong là bàn cờ giấy, một hạt xúc xắc tám mặt và mẩu giấy viết tay..."

## Số liệu
- Chuỗi đã sửa: khoảng 90 chuỗi.
  - `story.js`: 20 chuỗi lời dẫn vùng (vi và en), 32 chuỗi thẻ nguy hiểm (vi và en), 6 chuỗi lời mở, thắng, thua (vi và en). Tổng 58.
  - `i18n.js`: 9 chuỗi (phụ đề, 5 mô tả bậc đáp án, ô nghỉ, Cổng Hi Sinh, người giữ nhẫn).
  - `races.js`: 5 mô tả tộc (vi). `heroes.js` RACES_EXTRA: 3 mô tả (vi).
  - `biomes.js`: 12 mô tả vùng (vi).
  - `monsters2.js`: 2 chuỗi (kỵ sói bản 2, vi và en).
  - `README.md`: 2 đoạn (giới thiệu, bảng cấu trúc). `RULES.md`: 1 đoạn (mục tiêu).
- Kiểm tra: `node --check` cho mọi `src/*.js` đều qua. Chụp trang bắt đầu (`<thư mục làm việc>\shots\humanizer\start.png`): chữ không tràn, dấu đúng, mô tả tộc xuống dòng gọn trong ô.

## Chưa sửa và lý do
- Tên riêng từ Tolkien đã có trong mã: "Thung Lũng Rivendell", "Quán Trọ Bree", "Cầu Khazad-dûm", "Nazgûl", "Balrog", "Gollum", "Mumak", v.v. Không thêm tên mới và không đổi tên có sẵn, vì tên thuộc khoá/nhận diện và nằm ngoài phạm vi được giao. Nên hỏi chủ dự án có muốn đổi sang tên tự đặt (vd. "Thung Lũng Yên Tĩnh") để tránh rủi ro bản quyền và đúng quy ước CLAUDE.md không.
- Mô tả quái và boss (`monsters.js`, `monsters2.js`, `bosses.js`): đa số đã cụ thể, không có khẩu hiệu hay bộ ba nhồi nhét; giữ nguyên để tránh đổi nhiều chuỗi không cần thiết. Trùng ý ở một số câu ("...như lưỡi liềm", "...bằng bìa cứng") là chủ ý tạo hình, không phải lỗi giọng.
- Nhãn nút và nhãn ô ("Có lợi: nghỉ ngơi, được thưởng", "Có hại: bẫy và kẻ đuổi"): là từ vựng giao diện theo nhóm, cần giữ đồng nhất để người chơi nhận ra loại ô. Không coi là mẫu câu lặp.
- Phụ đề phim giấy (`cinematic.js`): ngắn và đã tự nhiên, giữ nguyên.
- Tiếng Anh giao diện (`i18n.js` phần `en`): chỉ sửa phần liên quan đến chuỗi vừa đổi; phần còn lại dùng được và nằm ngoài đợt này.
- Đoạn `RULES.md` và `README.md` là tài liệu tham chiếu, nên giữ giọng trung tính. Đã bỏ đếm "8 chương" (mã hiện có 10 vùng).
- Trùng lặp: `RACES_EXTRA` trong `heroes.js` trùng dữ liệu của `races.js`. Đã đồng bộ mô tả, chưa gộp (không phải việc của đợt này).

## Lỗi phát hiện ngoài phạm vi chữ
- `RULES.md` ghi "8 chương", `story.js` có 10 vùng. Đã đổi chữ trong tài liệu, mã không đổi.
- Đếm 16 thẻ, 10 vùng vẫn đúng với `story.js` hiện tại.

---

# Lượt 2 (agent humanizer2, bản 8 đợt 4)

## Phạm vi lượt 2
- `src/bestiary.js`: 16 mô tả hiệu ứng (vi, en) kiểm đúng với `resolveEffect`; 42 lời dẫn quái tiếng Việt và 26 tiếng Anh (132 cặp quái-hiệu ứng, phần còn lại giữ nguyên). Không có `hintVi/hintEn` trong file, nên không có gợi ý để sửa.
- `src/monsters.js`, `src/monsters2.js`, `src/monsters3.js`: mô tả (blurb) của các quái trong ba file (khoảng 50 quái); đã rà, giữ.
- `src/bosses.js` (BOSS_INFO, 10 boss có blurb): đã rà, giữ.
- `src/cinematic.js`: 6 phim, 18 dòng phụ đề vi và en: đã rà, giữ (xem mục chưa sửa).
- `src/story.js`, `src/biomes.js`: tên vùng và lối đi, chỉ đổi chính tả thống nhất "thủy".
- `<thư mục làm việc>\out\text_v8.json` (bản nháp qwen4): chưa dùng làm nguồn. Phần gợi ý có chữ Anh lẫn vào tiếng Việt ("Cầu cũ vững, traversing an era") và một số câu không khớp luật.

## Số liệu lượt 2
- Chuỗi đã sửa: khoảng 105.
  - `bestiary.js`: 16 mô tả hiệu ứng (32 chuỗi vi và en); 42 lời dẫn vi; 26 lời dẫn en.
  - `biomes.js`, `story.js`, `monsters2.js`: 5 chuỗi "Thuỷ" thành "Thủy" (tên Sa Mạc Thủy Tinh, Bờ Biển, mô tả giun cát).
- Đã sửa mô tả hiệu ứng cho khớp luật thật (không đổi luật):
  - Khó Tăng Dần: câu kế tiếp được chọn từ nhóm khó nhất (`quizMods`), không phải "tăng 1 bậc".
  - Kéo Đồng Đội: nếu không có ai đi trước thì không kéo ai; bạn đứng yên.
  - Dây Nối Giấy: "gần" nghĩa là trong 3 ô.
  - Nhiễm mực: 2 lượt tới của chính người đó, Bóng Tối +1 ở đầu mỗi lượt.
  - Phục Kích Kép: câu thêm là câu khó, trượt câu đó thì +1 Bóng Tối.
  - Ngã ba bị khoá: đi nhánh có hại và dài nhất.
- Kiểm tra: `node --check` cho `bestiary.js`, `biomes.js`, `story.js`, `monsters2.js`, `bosses.js`, `cinematic.js`, `monsters.js`, `monsters3.js` đều qua. `bestiary.js` nạp được: 16 hiệu ứng, 117 cặp thường và 15 boss. Ảnh trang bắt đầu `<thư mục làm việc>\shots\humanizer\pass2-start.png`: không lỗi giao diện, không lỗi console.

## 10 ví dụ trước và sau (lượt 2)
1. Khó Tăng Dần (vi), trước: "Trả lời sai khiến câu hỏi kế tiếp của cả nhóm tăng thêm 1 bậc độ khó." sau: "Trả lời sai: câu hỏi kế tiếp của cả nhóm được chọn từ những câu khó nhất (một lần)."
2. Mồi Nhử Dễ (vi), trước: "Câu hỏi dễ hơn bình thường nhưng trả lời đúng không giảm Bóng Tối, sai tăng 2." sau: "Câu hỏi dễ hơn thường lệ. Trả lời đúng không giảm Bóng Tối; trả lời sai tăng 2."
3. Dây Nối Giấy (vi), trước: "Đúng giúp đồng đội ở gần cùng tiến 1 ô; sai khiến cả nhóm lùi 1 ô và tăng 2 Bóng Tối." sau: "Đúng: đồng đội trong 3 ô quanh bạn cùng tiến 1 ô. Sai: cả nhóm lùi 1 ô và tăng 2 Bóng Tối."
4. Kéo Đồng Đội (vi), trước: "Trả lời sai sẽ kéo người đồng đội đi đầu tiên lùi về ngay sau bạn." sau: "Trả lời sai: kéo đồng đội đang đi trước bạn lùi về ô ngay sau bạn. Bạn đứng yên và tăng 1 Bóng Tối."
5. Chim ưng đồi (vi), trước: "...thả xuống chiếc lông vũ đếm ngược thời gian." sau: "...thả xuống một chiếc lông vũ, và đồng hồ bắt đầu đếm."
6. Bù nhìn đồi (vi), trước: "...vẫy tay mời bạn giải một câu đố tưởng chừng đơn giản." sau: "...vẫy tay gọi và đưa ra một câu đố nghe dễ quá."
7. Chúa Cổng Đồi (vi), trước: "...đòi hỏi cả đội chứng minh trí tuệ mới mở lối." sau: "...Muốn qua, cả đội phải chứng minh mình đủ khôn."
8. Mẹ Bóng Tối đầm lầy (vi), trước: "...thử thách lòng quả cảm của cả đội." sau: "...Ai đi qua phải đủ gan."
9. Cua pha lê hầm mỏ (vi), trước: "...sẵn lòng soi sáng hầm sâu nếu bạn đáp chuẩn." sau: "...Đáp chuẩn thì nó soi sáng cả hầm sâu."
10. Ba đỉnh tuyết (vi), trước: "...chặn đường bằng ba câu hỏi." (không có luật ba câu hỏi) sau: "...lảo đảo mà không đổ. Người giữ nhẫn mà sai thì nhẫn trượt khỏi tay."

## Tên Tolkien (chỉ liệt kê, không đổi; chủ dự án quyết định)
- Quỷ lửa "Balrog", Gollum, "Mumak", "Nazgul": `src/bestiary.js:250, :254, :256, :257` (tên hiển thị); `src/monsters2.js:505, :509, :511, :512` (en, và blurb trong cùng dòng).
- Nazgûl trong mô tả tộc Ô Nha Tộc: `src/races.js:37-38`, `src/heroes.js:420-421`. Ô Nha Tộc có tên tiếng Anh "Ravenkin" (không thuộc Tolkien).
- Hobbit (tên tộc, lời trợ giúp, "(Hobbit)"): `src/races.js:7-8`; `src/i18n.js:51-52, 99-100`.
- Elf ("Người Elf", "Mắt Elf", "Elven eyes"): `src/races.js:12-13`; `src/i18n.js:51, 99`.
- Quán Trọ Bree / Bree Inn: `src/story.js:48`. Thung Lũng Rivendell / Restful Valley: `src/story.js:76`. Cầu Khazad-dûm / Bridge of Kazad...: `src/story.js:112`.
- Khoá (không hiện chữ, không đổi): `src/rules.js:271` (chú thích Nazgûl); `src/cinematic.js:10, :29, :128` và `src/main.js:284` (khoá cảnh 'moria'); `src/music.js:8, 11, 13, 14, 15` (khoá nhạc 'shire', 'moria', 'rohan', 'gondor', 'mordor').

## Chưa sửa và lý do (lượt 2)
- Blurb các quái (`monsters.js`, `monsters2.js`, `monsters3.js`) và BOSS_INFO (`bosses.js`): đã có hình ảnh cụ thể, 1 đến 2 câu, không khẩu hiệu. Giữ để tránh đổi thêm chuỗi không cần thiết.
- Phụ đề `cinematic.js`: ngắn, hợp nhịp phim, đã đồng nhất vi và en. Giữ.
- Lời dẫn `bellwalker`, `skeleton`, `ghost`, `mimic` và một số quái khác: đã tự nhiên, không đổi.
- Hai tên lối "Lối Mòn Rừng Già" và "Lối Mòn Trong Rừng" (`story.js`) có cùng mẫu: giữ, vì chỉ là tên lối, không sai.
- Nhãn ô "Có lợi / Có hại" và nhãn nút: từ vựng giao diện, cần đồng nhất (lượt 1 đã nêu).
- **Vấn đề luật, cần chủ dự án quyết:** `resolveEffect` coi "đúng" là bậc Cá bầy trở lên (`phaseOf`: index >= 3). Bậc Sinh vật phù du và Quá lắt léo được gọi là "Đúng" trong `tierNote` (`i18n.js`) nhưng với hiệu ứng thì tính là sai. Mô tả hiệu ứng viết "đúng" và "sai" theo luật hiện tại. Nếu muốn người chơi không bối rối, nên đổi bản ghi chú hiệu ứng hoặc đổi luật (chưa làm, vì đổi luật ngoài phạm vi chữ).
- `ambush_chain` trả về `extraTier: 'rare'` nhưng `main.js` (`extraQuestion`) luôn rút câu "khó" (`drawQ('hard')`). Mô tả khớp với code đang chạy. Giá trị `extraTier` không được dùng, nên có thể bỏ hoặc đồng bộ (việc của chủ mã).
- Hai bản nháp qwen4 không được dùng vì có chữ Anh lẫn và câu không khớp luật.
