# DESIGN-V8E — đợt 6: bản đồ rừng nhánh, đồng hồ ván, sương mù 3 bước, quái dữ hơn

Yêu cầu của chủ dự án (nguyên văn ý, đã đối chiếu với ảnh vẽ tay `map ref.png`):

1. **Sau khi trả lời chỉ hiện độ hiếm và độ sâu**, không hiện bảng đáp án. (Đã làm: `main.js` trang `result` bỏ khối "Bảng đáp án".)
2. **Bản đồ phân nhánh tùm lum, nhiều bẫy hơn, tuỳ độ khó.** Tối thiểu phải như ảnh vẽ:
   - Mọi đường **tụ về một điểm cuối**; các đường **tách nhau rất rõ và rất xa** (nhánh có thể dài gấp 3–4 lần thân chính, vòng ra rất xa hai bên).
   - Nút rẽ **so le, bất đối xứng**, nhánh con chia tiếp; 2 nhánh nhiều hơn 3 nhánh. Có chỗ các nhánh **gộp lại giữa đường** (như ảnh), không chỉ gộp ở cuối.
   - **Chỗ đỏ trong ảnh = hai đường cắt ngang nhau nhưng KHÔNG gộp** (đi xuyên qua nhau, như cầu vượt). Hai quân đi hai đường cắt nhau không gặp nhau và không dùng chung ô.
   - **Mũi tên đỏ trong ảnh = đường bẫy đưa người chơi quay ngược về nút rẽ trước đó.** Đường này dài, nhìn từ đầu đường không thấy điểm cuối nên người chơi không biết nó có quay ngược hay không và có thể lỡ chọn. Không được ghi "bẫy quay ngược" ở nhãn lựa chọn.
   - Độ khó (Dễ / Thường / Khó) điều khiển: số tầng chia nhánh, tỷ lệ 3 nhánh, độ dài chênh lệch của nhánh, số nhánh tử, số đường quay ngược, số chỗ cắt nhau, số ô bẫy/hiểm cảnh.
3. **Đồng hồ cho cả ván.** Hết giờ mà chưa tới đích thì **cả nhóm thua**. Có chỉnh được trên màn bắt đầu (kèm "không giới hạn"), mặc định theo độ khó và số vùng. Hiện đồng hồ trong HUD, cảnh báo khi còn ít, lưu ván giữ thời gian còn lại, online do host giữ (máy khách chỉ hiển thị).
4. **Sương mù gần hơn: chỉ thấy tối đa khoảng 3 bước đi** phía trước quân (theo đồ thị, trên mọi nhánh), thay vì mở cả vùng. Ô đã từng thấy vẫn hiện (đã khám phá), ô chưa thấy bị mây giấy che.
5. **Quái dữ hơn.** Nhìn đáng sợ hơn, lớn hơn, mắt sáng, răng nanh, vuốt, gai, tư thế đe doạ, lao vào người chơi khi trả lời sai, rung màn hình khi trồi lên, đèn sân khấu ám đỏ.

## Quy ước kỹ thuật chung

- Không build step, ES modules; giữ API cũ khi có thể. Thêm tuỳ chọn mới ở cuối danh sách tham số.
- `cfg.difficulty` ∈ `1|2|3` (Dễ, Thường, Khó; mặc định 2). `cfg.timeLimit` = số phút (0 = không giới hạn). `R.createGame({..., difficulty})`, `buildBoard(regionKeys, seed, {difficulty})`.
- Sửa file người khác đang giữ bằng `Edit` cục bộ nhỏ, đọc lại file ngay trước khi sửa, không ghi đè cả file.
- Lưu ván: nếu thêm trường, tăng `v` và giữ `readSave` an toàn với bản cũ (bỏ qua save cũ cũng được).
- Mọi chữ hiển thị đủ vi/en trong `src/i18n.js`. Văn phong ấm, kể chuyện, không khẩu hiệu. Dấu trừ `−` (U+2212), "Bóng Tối" viết hoa B, T.
- Kiểm thử bắt buộc trước khi báo xong: `node --check src/*.js`, `node tools/test_board.mjs 40`, `node tools/test_rules.mjs 500`, và xem ảnh chụp thật bằng GPU (`node tools/shot.mjs ...`, không dùng SwiftShader).
- Ghi biên bản vào `docs/INTEGRATION-<tên agent>.md`, báo cáo cuối dưới 20 dòng, nói thật cái gì chưa kiểm.
