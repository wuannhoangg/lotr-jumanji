# Biên Niên Sử Chiếc Nhẫn Giấy · Chronicles of the Paper Ring (bản 9)

Trò chơi bàn cờ giấy 3D, chạy trong trình duyệt. Luật theo kiểu Jumanji: xúc xắc 8 mặt, thẻ nguy hiểm, Lưới Bóng Tối, kỵ sĩ chặn đường, bẫy chờ số 5 hoặc 8, và một câu hô to ở ô cuối. Câu đố theo kiểu Krillion: đáp án càng hiếm càng được thưởng, còn đáp án quá phổ biến vẫn qua nhưng bị phạt.

Bản 8: bàn cờ **cây quyết định** (5–12 vùng chọn theo hạt giống, mỗi vùng chia nhánh 2–3 lối rồi gộp lại), **8 tộc** (thêm Tàn Vĩ Hồ Tộc, Ô Nha Tộc, Tịch Căn Mộc Nhân), nhân vật và quái đều là **hình giấy vẽ bằng code** (8 tộc, 50 quái, 10 boss), 12 vùng đất có cảnh sắc riêng, hiệu ứng quái, 6 đoạn phim giấy ngắn, chat và voice khi chơi online.

Bản 9: thêm **20 thử thách giấy** (chơi ngay trong ô Thử thách trên bàn cờ, hoặc mở từ mục Thử thách ở menu chính) và lớp hiệu ứng 3D `PaperVfx` (`src/vfx.js`: hoa giấy 3D, ấn rune mặt đất, vòng xoáy boss, vòm sáng ăn mừng).

## Chạy game
Trình duyệt không cho mở module JS trực tiếp từ file, nên cần một web server tĩnh bất kỳ. Trong thư mục gốc của repo:

```
python3 -m http.server 8000
```
Mở http://localhost:8000 . Không cần internet để chơi một máy: three.js, papercraft, font và mọi hình giấy đều nằm sẵn trong repo.

- Mở trang không tham số là vào menu chính. Thêm `?menu` để ép hiện menu; các tham số `auto, seed, noautostart, net, join, lang, lowfx, speed, diff, timer, fog, players, cine, rmin, rmax` vào thẳng màn Ván mới.
- `?lowfx` (hoặc nút ◎ góc phải): tắt hiệu ứng hậu kỳ (DOF, AO), dùng cho máy yếu; điện thoại tự bật nhẹ.
- `?lang=en` để chơi tiếng Anh; `?seed=SỐ` để chơi lại đúng bản đồ, vùng, quái; hạt giống và số vùng (5–12) cũng chọn được ở màn Ván mới.
- Chuột cuộn: zoom bàn cờ. Phím Space: tung xúc xắc. Điện thoại và máy tính bảng có giao diện riêng (tự nhận thiết bị, hướng màn hình, chạm hay chuột).
- Chơi 1 đến 4 người trên cùng một máy, hoặc **online nhiều máy**: chọn **Chơi online** ở menu chính. Chủ phòng tạo phòng rồi gửi mã 5 ký tự hoặc link; khách nhập mã, vào sảnh, bấm **Sẵn sàng**; chủ phòng bấm **Bắt đầu** khi mọi khách đã sẵn sàng. Khách mất kết nối thì tự thử lại và được giữ ghế 40 giây. Chủ phòng tải lại trang thì mở lại được phòng trong khoảng 3 phút (khách chờ và nối lại). Cần internet (PeerJS, kết nối trực tiếp giữa các máy). Chủ phòng làm trọng tài đáp án ngoài bảng và kiểm kết quả thử thách giấy của khách. Trong phòng có **Trò chuyện** và **voice** (voice cần HTTPS hoặc localhost và quyền micro).
- Ván một máy được lưu mỗi lượt; mở lại trang rồi chọn **Tiếp tục** ở menu chính.
- Không có server? `dist/paper-ring.html` là bản 1 file (`node tools/build_single.mjs`, cần esbuild), mở thẳng bằng trình duyệt.
- Kiểm thử không cần trình duyệt: `node tools/test_board.mjs`, `node tools/test_rules.mjs 40`, `node tools/test_lobby.mjs`, `node tools/test_minigame_guard.mjs`.

## Ngôn ngữ và bộ câu hỏi
- **Tiếng Việt**: 68 chủ đề gen Y/Z (`bank_vi_genz.js`) + 144 chủ đề từ dữ liệu Gemini tổng hợp (bản 5.0.0, `bank_vi_gemini.js`, còn thêm 1.080 đáp án vào câu có sẵn) + 5 chủ đề lấy ý từ kênh YouTube Cương Quàng (`bank_vi_youtube.js`, còn thêm 6 đáp án vào câu nước giải khát) + 34 chủ đề Việt Nam truyền thống (`bank_vi.js`). Tổng 251 chủ đề, 10.229 đáp án (đo bằng node, cách đo ở DATA-VI.md). Tự soạn, độ hiếm là ước lượng. Không còn câu hỏi về Trung Địa.
- **English**: Krillion Daily Dive Dataset (CC BY 4.0, `src/data/bank_en_krillion.js`, 944 câu) làm nguồn tiếng Anh mặc định.
- Game ghi lại câu trả lời để tính lại độ hiếm: nút "Tải số liệu câu trả lời", rồi `node tools/recalibrate.mjs`.
- Nhập thêm bộ câu hỏi JSON ở màn hình bắt đầu (định dạng của dataset Krillion, hoặc `{prompt, tiers}` của bản v2).
- Chấm đáp án **hoàn toàn offline, không gọi AI qua API**, theo thứ tự:
  1. Quy tắc trong `src/quiz.js`: có dấu, không dấu, bỏ từ chung ở đầu ("sông", "bún"…), gõ Telex/VNI khi quên bật bộ gõ ("Haf Nooij"), lỗi chính tả vùng miền (s/x, tr/ch, d/gi/r, l/n, n/ng, c/t, i/y), phần cuối hoặc đầu của đúng một tên ("Hưng Đạo"), lỗi gõ nhỏ.
  2. Đáp án nhóm đã duyệt ở ván trước (lưu trong trình duyệt).
  3. Model nhỏ tự train (`src/judge.js`, 75 KB, cây tăng cường trên đặc trưng chuỗi): nhận các biến thể gõ sai mà quy tắc bỏ sót.
  4. Không chắc thì hỏi "Ý bạn là …?" với 1 đến 2 đáp án gần nhất, hoặc cả nhóm bỏ phiếu (chơi một mình thì tự xác nhận, tối đa hạng Hiếm).
  Model chỉ biết một câu trả lời có phải cách viết khác của đáp án trong bảng hay không. Nó không biết một đáp án nằm ngoài mọi bảng là đúng hay sai: việc đó vẫn do nhóm quyết. Số đo và cách train lại: CLAUDE.md.

## Cấu trúc
```
index.html, styles.css
src/main.js       luồng lượt chơi, sự kiện ô, bảng câu hỏi, giao diện, online (host quyết định)
src/world.js      cảnh 3D: bàn cờ theo vùng, sương mù, quân giấy, sân khấu quái, camera, dọn vùng
src/vfx.js        PaperVfx: hiệu ứng 3D thủ công giấy (burst hoa giấy, ấn rune SDF, vòng xoáy boss, vòm ăn mừng)
src/minigames/    20 thử thách giấy (chơi trong ô Thử thách trên bàn cờ, hoặc mở từ mục Thử thách ở menu chính)
src/board.js      bàn cờ cây quyết định theo hạt giống (12 vùng mẫu)
src/rules.js      luật bàn cờ (nhẫn, kỵ sĩ, ngã, Cổng Hi Sinh, trao nhẫn)
src/story.js      mẫu vùng, 16 thẻ nguy hiểm, lời dẫn
src/biomes.js     12 vùng đất: mặt đất, đồ trang trí
src/bestiary.js   kho quái theo vùng, 16 hiệu ứng quái, chọn vùng/quái/boss
src/races.js      8 tộc + kỹ năng bị động
src/heroes.js, monsters.js, monsters2.js, monsters3.js, bosses.js, rise.js, pieces.js   hình giấy vẽ bằng code
src/cinematic.js  6 đoạn phim giấy ngắn
src/music.js      nhạc nền + âm báo WebAudio
src/menu.js       menu chính (Tiếp tục, Ván mới, Chơi online, Thử thách, Cài đặt, Hướng dẫn, Thống kê)
src/lobby.js      sảnh online: mã phòng, Sẵn sàng, Bắt đầu, Đuổi, màn khôi phục phòng, chip mất kết nối
src/netsession.js bảng ghế phía chủ phòng: token, giữ ghế, kiểm tin của khách, snapshot khôi phục
src/device.js     nhận diện điện thoại, máy tính bảng, máy tính; hướng màn hình; chạm hay chuột; bàn phím mềm
src/net.js        online: phòng PeerJS/BroadcastChannel, khách tự kết nối lại, chủ phòng chiếm lại phòng cũ
src/chat.js, src/voice.js   Trò chuyện và voice trong phòng
src/autoplay.js   bot tự chơi để kiểm thử (?auto)
src/quiz.js       chấm đáp án bằng quy tắc (bỏ dấu, Telex/VNI, vùng miền, lỗi gõ)
src/judge.js      model nhỏ chấm lại khi quy tắc không khớp (offline)
tools/            kiểm thử (bàn cờ, luật, sảnh, kiểm kết quả thử thách giấy), trang thử minigame-test.html và lobby-test.html,
                  chụp ảnh, gói 1 file HTML, train model, dựng và vá bank (apply_vn_patches.mjs)
src/data/         ngân hàng câu hỏi    vendor/  three.js r187, papercraft, PeerJS (MIT)
```
Xem RULES.md (luật), CREDITS.md (nguồn và giấy phép), CLAUDE.md (ghi chú để Claude Code làm tiếp), TODO.md (phần chưa làm được), DATA-VI.md (nguồn và độ hiếm câu tiếng Việt).
