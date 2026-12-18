# Hướng dẫn văn phong tiếng Việt cho chữ hiển thị trong game

Dành cho người (và agent) sửa chữ hiển thị. Bổ sung cho `docs/TEXT-REVIEW.md` (7 tiêu chí đã có). Đây là biên bản làm việc đợt 9; khi cần đổi thì thêm mục mới, đừng xóa lịch sử.

## Giọng
- Người kể chuyện ấm, gần gũi, như đọc truyện cho người ngồi cạnh. Không hô khẩu hiệu, không giảng đạo lý.
- Người chơi là người lớn và thanh niên chơi cùng bạn bè. Nói thẳng, ngắn, hơi vui; đừng cổ trang nặng nề.
- Mỗi lời dẫn kể một chi tiết nhìn được (khói, tro, tuyết, tiếng động) rồi dừng. Không câu chốt "bài học".

## Lỗi hay gặp khi AI viết tiếng Việt (cần bỏ)
1. Dịch từng chữ từ tiếng Anh: "thực hiện một cuộc hành trình", "đưa ra một quyết định", "trong khi đó" mở câu liên tục.
2. Bị động thừa: "được", "bị" khi chủ động nghe tự nhiên hơn. "Bạn được yêu cầu trả lời" thành "Trả lời đi".
3. Từ sáo hoa mỹ: "hành trình", "khám phá", "bí ẩn", "huyền bí", "đầy thử thách", "hùng vĩ", "mãnh liệt", "ẩn chứa", "gợi lên", "len lỏi", "bao trùm", "tấm thảm".
4. Mẫu "không chỉ... mà còn", "không phải... mà là", "vừa... vừa..." chồng nhau, câu đôi đối xứng.
5. Bộ ba liệt kê: "A, B và C" chỉ để cho đủ nhịp. Câu một ý, hai ý đều được.
6. Câu chốt một dòng ("Và thế là...", "Mọi thứ chỉ mới bắt đầu.").
7. Trợ từ và đại từ lạ: "Hỡi", "ngươi", "thiên hạ" trừ khi nhân vật thật sự nói thế. Xưng hô nhất quán: người chơi là "bạn" (hoặc "các bạn").
8. Dấu: "Thủy" (không "Thuỷ"), "hòa" (không "hoà"), nhất quán theo kiểu mới. Không viết hoa tùy tiện giữa câu. Không thừa dấu gạch ngang dài, không thừa dấu chấm than.
9. Chữ Hán-Việt cứng khi có từ thuần Việt quen hơn: "tiến hành" thành "làm", "sử dụng" thành "dùng", "tuy nhiên" thành "nhưng".

## Việc phải giữ nguyên
- Khóa, id, tên hàm, placeholder (`{n}`, `${...}`, `{who}`), cấu trúc object, dấu backtick và nháy.
- Mọi con số luật (bước, Bóng tối, bậc hiếm). Không đổi nghĩa luật.
- Tên Tolkien đã có sẵn trong mã được giữ, không thêm mới (danh sách ở `docs/TEXT-REVIEW.md`).
- Chỉ sửa bằng Edit từng đoạn, không ghi đè cả file.

## Kiểm tra sau khi sửa
- `node --check <file>` phải qua.
- Câu sau khi sửa không dài hơn câu cũ quá 20% (khung giao diện nhỏ).
