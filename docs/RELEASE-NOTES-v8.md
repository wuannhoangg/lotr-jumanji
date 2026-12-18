# Ghi chú phát hành: Chronicles of the Paper Ring, bản 8

Trạng thái: bản dựng để chủ dự án xem và tự quyết định đẩy lên repo. Chưa commit, chưa push. Luật chi tiết ở `RULES.md`, việc còn lại ở `TODO.md`, cách làm việc với mã ở `CLAUDE.md`.

## Tính năng
- **Mỗi ván một khác.** Hạt giống ván quyết định số vùng (5–12, chọn ngẫu nhiên hoặc tự đặt), các vùng được rút từ 12 vùng đất, hình cây của từng vùng và kho quái đã bốc. Nhập lại hạt giống (`?seed=SỐ`) để chơi lại đúng ván.
- **Bàn cờ cây quyết định:** mỗi vùng chia 2–3 nhánh, nhánh con chia tiếp, rồi gộp về một ô; nhánh Tử địa kết thúc bằng Cổng Hi Sinh.
- **Kho quái theo vùng:** mỗi vùng 9–11 quái và 1–2 boss; mỗi ván bốc 3–6 quái cho vùng. Mỗi quái có một trong 16 hiệu ứng luật riêng (đẩy lùi, mất lượt, rơi nhẫn, đổi chỗ, kéo đồng đội, mực độc, phục kích thêm câu, đồng hồ cát, cá cược, khoá ngã rẽ…).
- **Quy tắc hiệu ứng (bản này):** mọi đáp án được chấp nhận (từ Sinh vật phù du trở lên) đều là đúng với hiệu ứng; chỉ Trượt là sai. Thưởng và độ khó vẫn theo hạng đáp án.
- **Quái và boss nằm bẹp rồi dựng đứng** khi xuất hiện (`src/rise.js`, dùng chung).
- **8 tộc** (5 tộc cũ và 3 tộc mới: Tàn Vĩ Hồ Tộc, Ô Nha Tộc, Tịch Căn Mộc Nhân), mỗi tộc một kỹ năng bị động.
- **Hình giấy vẽ bằng code:** 8 tộc, 41 quái, 10 boss, 12 vùng đất có cảnh sắc và mặt đất riêng.
- **Phim giấy ngắn** (6 đoạn: mở đầu, Moria, nhẫn rơi, hi sinh, thắng, thua), bỏ qua được.
- **Lưu ván v4** theo hạt giống bàn; nút "Tiếp tục ván".
- **Online:** host quyết định mọi thứ; chat chữ; voice WebRTC qua PeerJS (chưa thử giữa hai máy).
- **Chấm đáp án offline:** quy tắc, đáp án nhóm đã duyệt, model nhỏ (75 KB), trang "Ý bạn là", không gọi AI qua API.
- **Bản một file:** `dist/paper-ring.html`, mở thẳng bằng trình duyệt.
- **Văn phong:** rà soát chữ hiển thị (`docs/TEXT-REVIEW.md`), sửa lỗi thấy được (`docs/QA-qa-quiz.md`); câu hô cuối ván đổi thành "Hô to: Giấy không rách, bóng không thắng!".

## Kiểm thử đã chạy (số đo thật)
| Hạng mục | Kết quả |
|---|---|
| Cú pháp: `node --check` cho `src/**/*.js`, `src/data/*.js`, `tools/*.mjs` | 43 file, 0 lỗi |
| `node tools/test_board.mjs` | 322 bàn, "all checks passed" |
| `node tools/test_rules.mjs 1000` | 1000 ván, 0 lỗi, mọi ván kết thúc. Thắng 69, đầy Bóng tối 716, cả đội ngã 215. Lượt trung bình 32,9 (tối đa 108). "all checks passed" |
| QA quái (`docs/QA-qa-monsters.md`) | dựng 60 mã (50 quái và 10 boss), 0 lỗi trang; 16/16 hiệu ứng đúng luật khi kiểm trong Node |
| QA câu hỏi và online (`docs/QA-qa-quiz.md`) | online 2 tab `?net=local`: 23/23 PASS; ván bot EN 2 và 3 người, VI 4 người: hết ván, 0 lỗi |
| QA giao diện (`docs/QA-qa-ui.md`) | màn hình bắt đầu ở 4 cỡ, tiếp tục ván, phim giấy, 0 lỗi JS |
| Kỹ thuật (`docs/INTEGRATION-final2.md`) | 21/21 PASS (tộc, Cổng Hi Sinh, nhẫn rơi và nhặt, lưu và tải v4); bot 3 cấu hình thắng trọn ván, 0 lỗi trang |
| Bản một file (phiên này) | xem mục dưới |

FPS đo trên Chromium headless với SwiftShader (render bằng CPU): khoảng 1,5–1,8 fps với hậu kỳ bật, 7–8 fps với `?lowfx`. Dọn vùng giảm khoảng 4 lần geometry và texture. Chưa đo trên GPU thật.

## Bản một file (phiên phát hành)
- `node tools/build_single.mjs` (esbuild tạm cài bằng `npm i --no-save esbuild`) → `dist/paper-ring.html`, 2.211.456 byte (2,11 MiB), gồm JS, CSS, font Noto Serif và PeerJS.
- Build có cảnh báo khoá trùng `timeUp` trong `src/i18n.js`; đã xoá hai khoá trùng (giá trị dùng vẫn giữ nguyên).
- Bot trên bản một file (`?auto&players=2&skill=0.6&tick=60&seed=777`, 192,8 s, ván hết): 75 lượt, 35 câu (rare 13, schooler 8, miss 6, deep 4, plankton 3, krillion 1), 201 lựa chọn, 1 người ngã, 6 lần trao nhẫn, 0 lỗi trang và console, `done: true`. Kết thúc thua (Bóng tối đầy hoặc cả đội ngã; điểm 535 và 955). Ảnh: `<thư mục làm việc>/shots/release/single-bot.png`.

## Chưa kiểm (xem TODO.md)
- Online qua PeerJS giữa hai máy khác mạng; voice giữa hai máy.
- Nghe thử nhạc và âm thanh; mid-game resume; phim sacrifice.
- FPS trên GPU thật, Safari, Firefox, điện thoại.
- Cân bằng độ khó với người chơi thật (bot thắng thấp).
- Quy tắc phase của hiệu ứng (`phaseOf` trong `src/main.js`) chỉ kiểm bằng đọc mã: `test_rules.mjs` mô phỏng phase trực tiếp, không gọi `phaseOf`.

## Chạy game
```
cd chronicles-of-the-paper-ring-v7
python3 -m http.server 8000
```
Mở `http://localhost:8000/`. Hoặc mở thẳng `dist/paper-ring.html` (bản một file). Tham số: `?lang=en`, `?seed=SỐ`, `?lowfx`. Kiểm thử: `node tools/test_rules.mjs 1000`, `node tools/test_board.mjs`, và bot `?auto&players=2&skill=0.6&tick=60`.
