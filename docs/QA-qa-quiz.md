# QA luồng câu hỏi và online (agent qa-quiz)

Môi trường: Chrome thật với GPU (`--use-angle=d3d11`, sau khi điều phối viên đổi từ SwiftShader). Máy chủ `http://127.0.0.1:8765/`. Script: `<thư mục làm việc>\tmp\qa-quiz\` (play.mjs, bot.mjs, net.mjs, offer.mjs). Log: `<thư mục làm việc>\logs\qa-quiz\`. Ảnh: `<thư mục làm việc>\shots\qa\qa-quiz\`.

## 1. Chơi tay bằng trình duyệt (DOM, không dùng ?auto)

| Ván | Câu | Ghi chú |
|---|---|---|
| EN 2 người, seed 4242 (`en-2p-manual`) | 15 | chưa hết ván trong 28 phút khi chạy bằng SwiftShader; xem mục 2 |
| EN 1 người, seed 2024 (`en-1p-manual2`) | 7 | ván kết thúc |
| EN 1 người, seed 555 (`en-1p-offer2`) | 9 | có trang "Ý bạn là" |
| VI 4 người, seed 777 (`vi-4p-manual`) | 12 | ván kết thúc |
| VI 2 người, seed 31 (`vi-2p-manual2`) | 5 | ván kết thúc (6 vùng) |

Các biến thể đã thử, đều có log trong `<thư mục làm việc>\logs\qa-quiz\*.json`:
- Đáp án đúng có dấu, không dấu, Telex (Phú Quốc gõ "Phus Quoocs" được nhận với "chấp nhận lỗi gõ nhỏ"), lỗi chính tả nhỏ (Armillar sphere, Coca-Cola, Frdo, Berea ollege), chữ thường, đáp án thứ hai cùng câu.
- Đáp án sai (zzqx vrm), đáp án lạ (Zorvath Quillbane) -> trang "Câu này không có trong bảng ... Cả nhóm thấy đúng / Không, tính là trượt". Trang vote hiển thị đúng.
- Bỏ cuộc, Enter trống, HTML `<b>chữ</b>` (hiện đúng dạng chữ, không thành phần tử).
- Trang "Ý bạn là": `Auba` -> "Not an exact match. Did you mean: I meant “Aubade”". Ảnh: `en-1p-offer2\pick-trang-cham-1.png`. Bố cục đúng, không tràn.
- Bậc độ hiếm (Plankton, Deep Cut, One in a Krillion, Rare, Miss), panel kết quả, bước tiến/lùi và Bóng Tối sau câu đều hiện đúng (ví dụ "Lùi 1 bước · Bóng tối +2 · Đồng Hồ Cát").
- Trang rẽ nhánh, trao nhẫn, lá bùa, bẫy: hiện đủ nút, không kẹt. Không thấy nút bị mất.
- Giới hạn thời gian: có thanh đếm ngược (ảnh `en-2p-manual\ask-unlisted-1.png`). Riêng bẫy Đồng Hồ Cát 15 giây chưa xác nhận bằng số liệu.
- Lỗi console: chỉ là cảnh báo của papercraft ("drawing runs off its box", "separate parts") và GPU stall. CLAUDE.md ghi đây là cảnh báo bình thường. Không có pageerror nào.
- Chưa kiểm tra bố cục ở màn hình nhỏ trong đợt này (chỉ 1280x800).

## 2. Ván bot (?auto, GPU)

- EN 2 người, seed 4242: hết ván, người chơi thắng, 67 lượt, 468 s, 0 lỗi.
- EN 3 người, seed 99: hết ván, 129 lượt, 626 s, 0 lỗi.
- VI 4 người, seed 777: hết ván, 93 lượt, 214 s, 0 lỗi.

## 3. Online không cần mạng (?net=local, 2 trang cùng context) — `net.mjs`

Lần chạy cuối (net3, sau khi sửa): 23/23 PASS, không lỗi trên hai máy.
- Host tạo phòng, khách vào, khách thấy đủ 8 tộc nhưng nút tộc đã khoá (host chia tộc).
- Hai máy cùng seed, cùng số vùng, cùng tên, cùng tộc, cùng HUD.
- Khách thấy nút xúc xắc đúng lượt, bấm tung. Host hiện "Đang chờ Lan…".
- Khách trả lời câu hỏi và chọn lối ở nút rẽ.
- Chat hai chiều: khách nhận tin host; tin khách có HTML hiện đúng dạng chữ trên host.
- Khách rời giữa ván: host tự tung xúc xắc cho ghế đó.
- Ảnh: `<thư mục làm việc>\shots\qa\qa-quiz\net\01..16*.png`.

## 4. Rà văn phong và lỗi chữ

15 chỗ còn lủng củng hoặc lệch:

| # | Vị trí | Vấn đề | Trạng thái |
|---|---|---|---|
| 1 | src/i18n.js (EN elfHint) | "1 words" | SỬA: số ít/số nhiều |
| 2 | src/bestiary.js:38 (minotaur VI+EN) | "lối rẽ êm đềm" / "gentle path" cho quái bậc deadly | SỬA: "an toàn" / "safe path" |
| 3 | src/bestiary.js:68 (hawk VI) | "Cắt gió lao qua..." và "cuốn bay thẻ bài vị trí" | SỬA: "Chim cắt ... tấm thẻ ghi chỗ đứng" |
| 4 | src/bestiary.js:141 (crystal tree VI) | "cành sắc cạnh... khóa chặt lối rẽ bằng bức tường" | SỬA |
| 5 | src/monsters3.js:468 (bookbiter VI) | "gáy sách làm răng" | SỬA: "lấy gáy sách làm răng" |
| 6 | src/monsters3.js:470 (umbrellawing EN) | "spread ... and follows" lệch thì | SỬA: "spreads" |
| 7 | src/monsters3.js:486 (hourglassbeast EN) | "A hourglass" | SỬA: "An hourglass" |
| 8 | src/story.js (32 lane an toàn, VI+EN) | Dòng nhánh lặp nhãn: "Đường dài, an toàn · 6 ô · An toàn, đường dài" | SỬA: bỏ ghi chú trùng (hint rỗng), các lane khác không đổi |
| 9 | src/i18n.js tierNote.miss (VI+EN) | Báo "không có trong bảng" kể cả khi không gõ gì | SỬA: thêm "hoặc chưa trả lời" |
| 10 | src/i18n.js EN shadow | Số âm in dấu gạch nối "-1" trong khi dòng boon dùng "−1" | Chưa sửa: nên thống nhất ký hiệu trừ |
| 11 | src/i18n.js và bestiary/CLAUDE | "Bóng tối" và "Bóng Tối" lẫn lộn | Chưa sửa: cần quyết định viết hoa |
| 12 | src/story.js (lane "Bờ Dương Xỉ", 2 ô) | Nhãn nhánh an toàn luôn là "Đường dài, an toàn", kể cả lane 2 ô | Chưa sửa: đổi nhãn theo độ dài hoặc bỏ "đường dài" |
| 13 | src/i18n.js (shout VI/EN) | "Hô to: JUMANJI!" là câu hô của phim; quy ước dự án cấm lời thoại từ phim | Chưa sửa: chủ dự án quyết định |
| 14 | src/data/bank_en_krillion.js (dữ liệu, không sửa) | Đáp án "_ODOR" trông như lỗi dữ liệu; "¡Con amor, carajo!" là câu chửi trong bảng | Báo cho người giữ dữ liệu |
| 15 | src/monsters3.js (piano, EN) | "its keys are its teeth" hơi gượng | Chưa sửa (nhẹ) |

Đã rà cinematic.js (phụ đề), monsters.js/monsters2.js/monsters3.js (blurb VI), bestiary.js (intro VI). Không thấy dấu sai hay không dấu trong các chuỗi đã rà.

## 5. Rò rỉ chữ

Không thấy "undefined", "NaN", "[object" hay khoá i18n trần trong các ván đã chơi. Chuỗi người chơi nhập (có HTML) hiện đúng dạng chữ.

## 6. Lỗi đã sửa thêm ngoài văn bản

- src/main.js `hostPeerLeft`: khách rời giữa ván vẫn còn trong `net.guests`. Giờ xoá khỏi danh sách cả khi ván đang chạy (nhãn tên trong chat, số khách).
- src/main.js setup: nút chọn tộc trên máy khách trông như bấm được nhưng không có tác dụng (host chia tộc). Giờ khoá sau khi vào phòng.

Đã kiểm `node --check` cho main.js, i18n.js, story.js, bestiary.js, monsters3.js.

## Chưa làm / ghi nhận

- Trang "Ý bạn là" đã thấy một lần. Các biến thể khác của trang chấm nhóm chỉ thử với đáp án sai.
- Lần chạy đầu thấy panel kết quả lệch phải (x > 1280) trong ảnh `net\16-host-takes-seat.png`. Đây có vẻ là lúc đang trượt vào, không tái hiện được khi đứng yên. Chưa kết luận là lỗi.
- Sau sửa, cả hai script online thi thoảng hụt thời gian chờ ghế (đã tăng giới hạn chờ, lần cuối pass).
