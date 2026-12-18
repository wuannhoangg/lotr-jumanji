# Thay đổi của agent humanizer (bản 8, đợt 4)

Chỉ sửa chữ hiển thị, không đổi khoá, id, logic hay tên hàm. Chi tiết tiêu chí và ví dụ xem `docs/TEXT-REVIEW.md`.

- `src/story.js`: lời dẫn 10 vùng (vi, en); 16 thẻ nguy hiểm (vi, en); lời mở, thắng, thua (vi, en). Sửa bằng Edit từng đoạn, không ghi đè file.
- `src/i18n.js`: phụ đề bậc đáp án (vi), ô nghỉ, Cổng Hi Sinh, lời người giữ nhẫn (vi).
- `src/races.js`, `src/heroes.js` (RACES_EXTRA): mô tả tộc (vi).
- `src/biomes.js`: mô tả 12 vùng (vi).
- `src/monsters2.js`: mô tả kỵ sói bản 2 (vi, en).
- `README.md`, `RULES.md`: giới thiệu, mục tiêu; số vùng trong bảng cấu trúc.

Kiểm tra: `node --check` cho mọi `src/*.js` qua; ảnh trang bắt đầu `<thư mục làm việc>\shots\humanizer\start.png` không lỗi giao diện.

## Lượt 2 (humanizer2)
- `src/bestiary.js`: 16 mô tả hiệu ứng (vi, en) viết lại cho khớp `resolveEffect`; khoảng 68 lời dẫn quái (vi và en) đổi các cụm sáo ("sẵn sàng", "chực", "thách", "mời", "hứa hẹn", "báo hiệu"). Không đổi khoá, id, luật.
- `src/biomes.js`, `src/story.js`, `src/monsters2.js`: "Thuỷ" thành "Thủy" (5 chuỗi hiển thị).
- Phụ đề phim, blurb quái, BOSS_INFO: rà và giữ.
- Chi tiết, ví dụ và danh sách tên Tolkien: `docs/TEXT-REVIEW.md` (lượt 2).
