# QA giao diện và luồng đầu-cuối (agent qa-ui)

Ảnh: `<thư mục làm việc>\shots\qa\qa-ui\` (tiền tố: `A*` màn hình bắt đầu, `B-*` phim giấy, `desk-vi-*`, `phone-vi-*`, `tab-en-*`, `small-en-*`, `S-setup-*`, `E*`, `V01-*`).
Script: `<thư mục làm việc>\tmp\qa-ui\` (lib.mjs, stageA/B, crawl.mjs, resume.mjs, verify.mjs, setupsizes.mjs). Khoá MCP Playwright không dùng; mọi lần chạy bằng playwright-core riêng.

## Đã kiểm (checklist)
- [x] Màn hình bắt đầu, VI và EN: không có khoá i18n trần, không `undefined`/`NaN`/`[object`. 8 tộc: tên, mô tả và kỹ năng bị động khớp RULES.md (Hobbit, Elf, Lùn, Pháp sư, Orc, Tàn Vĩ, Ô Nha, Tịch Căn).
- [x] 1 đến 4 người chơi: thêm đến 4 thì nút "+ Thêm người" ẩn; mỗi ghế có tộc mặc định khác nhau.
- [x] Seed: seed 4242 chạy hai lần cho cùng `boardSeed` và cùng danh sách vùng; seed 4243 cho vùng khác. Số vùng 6 đến 8 cho 6 vùng (trong khoảng).
- [x] Tiếp tục ván đã lưu: lưu xuất hiện sau khi qua hộp thoại đầu ván, tải lại trang thấy nút "Tiếp tục ván đang chơi", bấm thì vào lại đúng seed và vị trí. Chỉ thử ở trạng thái đầu ván (chưa đi lượt nào).
- [x] Phim giấy: intro, moria, ringfall, victory, defeat phát đến hết (ringfall và victory có phụ đề VI + EN đọc được); sacrifice chạy nhưng chưa xem được phụ đề; bỏ qua bằng phím Space và bằng click đều được (defeat kết thúc với skipped=true, lớp `cine-on` được gỡ). Không lỗi âm thanh/console.
- [x] Trong ván: HUD, lưới Bóng Tối, danh sách người chơi, nhật ký, nút xúc xắc, panel ngã ba, panel câu hỏi, thẻ nguy hiểm, kết quả Trượt (bảng đáp án một phần, "Lùi n bước"), Kỵ sĩ, Mắt Cuối Đêm (tên quái trong #monTag).
- [x] Bố cục: desktop 1280x800, điện thoại 390x844, máy tính bảng 820x1180 (EN), cửa sổ nhỏ 800x500 (EN). Màn hình bắt đầu ở cả 4 cỡ.
- [x] Lỗi console: không có lỗi JS. Chỉ có cảnh báo của papercraft ("fromDrawing ... cut", đã biết), cảnh báo Canvas2D willReadFrequently, và một cảnh báo WebGL "Blit feedback loop" (không phải lỗi game).
- [ ] Âm thanh (nút ♪): chưa thử bật/tắt.
- [ ] Mid-game resume (sau nhiều lượt): chưa thử.

## Lỗi đã sửa
1. `src/i18n.js` (VI và EN): bỏ "(xem DATA-VI.md)" khỏi 4 chuỗi hiển thị cho người chơi (viRarity, geminiRarity, youtubeRarity, và bản EN). Tên file dev không có ý nghĩa với người chơi.
2. `src/world.js`: `_monsterTag` hiện khoá thô `nazgul` và `eyeofnight` khi sự kiện không truyền thông tin quái. Thêm `fallbackInfo(mon)` (tra `MONSTER2_INFO`, `MONSTER_INFO`, `NAMES` của bestiary.js). Đã kiểm: "Nazgul" và "Eye at the End of Night" (EN), VI tương ứng.
3. `src/main.js` (`setupScreen`): tên mặc định "Người chơi N" lưu từ tiếng Việt vẫn hiện nguyên khi chuyển sang English (HUD, nhật ký: "Người chơi 1's turn"). Thêm `langName()` đổi "Người chơi N"/"Player N" theo ngôn ngữ hiện tại. Đã kiểm: EN hiện "Player 1".
4. `styles.css`: trên màn hình hẹp (≤560px) hàng seed và số vùng chồng dọc. Trước đó ô seed bị ép còn vài pixel (nhãn "Hạt giống ván" xuống thành 4 dòng). Đã chụp lại `S-setup-phone.png`.
(Lỗi căn nhãn "Số vùng" trên desktop đã được người khác sửa: nhãn có class `rg` trong main.js.)

## Lỗi còn lại (chưa sửa, mức thấp)
- Phim: `fade`/nhịp phim tính theo `dt` tối đa 1/20 s mỗi khung, nên máy chậm sẽ kéo dài phim (trong môi trường thử, ringfall mất ~3 phút). Trên máy bình thường không ảnh hưởng, nhưng đáng ghi chú.
- Phụ đề EN dòng nghiêng (`.alt`) đọc kém trên nền cam sáng (ringfall).
- Gợi ý "Bấm hoặc Space để bỏ qua · Click or Space to skip" luôn song ngữ, kể cả khi chọn English.
- Màn hình bắt đầu: nhãn chủng tộc không đồng nhất ("Người Hobbit" nhưng "Tàn Vĩ Hồ Tộc"). Chỉ là thẩm mỹ.
- Điện thoại: panel ngã ba che một phần thẻ xúc xắc ở đáy (vẫn bấm được "Tung xúc xắc").

## Tóm tắt
Tốt: không có khoá trần hay lỗi JS trong suốt các luồng đã kiểm; seed và lưu ván hoạt động; các tộc khớp luật.
Tạm: phim sacrifice và phụ đề moria/sacrifice chưa xem; âm thanh chưa thử; mid-game resume chưa thử.
Đã sửa 4 lỗi (2 văn bản/khoá lộ ra, 1 tên hiển thị sai ngôn ngữ, 1 bố cục điện thoại).
