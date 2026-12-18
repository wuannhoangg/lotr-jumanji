# Việc còn lại (bản 8)

Những việc dưới đây chưa làm được trong môi trường làm việc (không có hai máy thật, GPU thật hay người chơi thật). Ghi lại để làm tiếp.

## Cần người thật
1. **Online qua PeerJS giữa hai máy khác mạng.** Mới thử hai tab cùng trình duyệt qua `?net=local` (ván và chat chạy đúng hai chiều). Cần internet tới `0.peerjs.com`.
2. **Voice (`src/voice.js`, WebRTC qua PeerJS) chưa thử giữa hai máy.** Chỉ bật khi chơi qua PeerJS thật, cần HTTPS hoặc localhost và quyền micro.
3. **Nghe thử nhạc và âm thanh.** Nhạc WebAudio (`src/music.js`) mới đo biên độ (RMS khoảng −33 dB) và chạy hết các vùng không lỗi. Chưa có người nghe; cần chỉnh `volume` nếu cần.
4. **FPS trên máy chơi thật.** Số đo hiện có chỉ là Chromium headless với SwiftShader (render bằng CPU): khoảng 1,5–1,8 fps khi bật hậu kỳ, khoảng 7–8 fps với `?lowfx`. Chưa đo trên GPU thật, Safari, Firefox và điện thoại thật.
5. **Cân bằng độ khó.** Bot ngẫu nhiên thắng thấp: `node tools/test_rules.mjs 1000` cho 69 ván thắng, 716 ván đầy Bóng tối, 215 ván cả đội ngã. Bot không phải người chơi thật; cần số liệu thật.

## Chơi online
6. **Không vào lại giữa ván.** Máy khách rớt mạng thì ghế đó do chủ phòng chơi thay. Chủ phòng rớt thì ván dừng. Cơ chế gọi lại và tiếp quản bằng AI của lotr-monopoly chưa chuyển sang.
7. **Không có máy TURN riêng.** Dùng relay công cộng của PeerJS (không cam kết ổn định). Mạng công ty hoặc 4G có thể không nối được. Cách sửa: dựng coturn rồi thêm vào `iceServers()` trong `src/net.js`.
8. **Tối đa 4 người**, mỗi máy khách một người.

## Dữ liệu câu hỏi
9. **Code thu thập Gemini chưa chạy:** `tools/krillion_vn_pipeline.py` (Wikidata) và `tools/krillion_vn_viwiki.py` (vi.wikipedia, cần `--contact`). Sau khi gộp phải train lại model chấm (CLAUDE.md). Đọc lại kết quả trước khi dùng: Wikidata có nhiều tên lạ. Cách chạy: DATA-VI.md.
10. **Độ hiếm tiếng Việt vẫn là ước lượng.** Gemini không ghi cách xếp bậc; bản 7 mới kiểm tay khoảng 15 chủ đề. Gom số liệu người chơi (nút tải số liệu) rồi chạy `node tools/recalibrate.mjs` để chỉnh bậc.
11. **Đáp án còn yếu:** vài chủ đề nhỏ (nhà mạng, hãng bay, app giao đồ ăn) còn ít đáp án hiếm; đáp án dài (ca dao, câu chúc Tết) khó gõ kịp giờ.
12. **Nghi vấn của qwen4** (`docs/AUDIT-QWEN4.md`): 659 mục trên 10.386 đáp án, độ chính xác lấy mẫu khoảng 15%. Chỉ là hàng đợi đọc lại. Muốn bỏ đáp án nào thì thêm vào DROP trong `tools/build_vn_dives.mjs` (bank Gemini) hoặc sửa tay (bank vi, genz, youtube).
13. **Kênh Cương Quàng:** mới đọc được 3 trên khoảng 478 video (tự động qua trình duyệt, rất chậm). Muốn thêm: chạy `yt-dlp` trên máy có mạng (lệnh ở DATA-VI.md) rồi đưa phụ đề cho Claude Code soạn câu.
14. **Model chấm** chỉ nhận cách viết khác của đáp án có sẵn. Đáp án đúng ngoài mọi bảng vẫn do nhóm bỏ phiếu (giới hạn có chủ ý, xem CLAUDE.md).

## Quái, hình giấy, văn phong
15. **Hình còn yếu** (`docs/MODEL-REVIEW.md`, mục "Còn lại"): `bellwalker`, `floatmask`, `coalsmith`, `scissorbird`, `crystalcrab`, `wargrider2` (chìm vào nền), `idolcolossus` (cần nếp áo và tay có khớp), `mumak` (thân còn là hộp). Kiểm lại mọi quái ở cỡ 60–90 px trong game; chưa làm.
16. **12 quái chìm nhẹ dưới mặt sân** (tối đa 0,68 đơn vị; `docs/QA-qa-monsters.md`). Chưa sửa vì mức thấp.
17. **Ba tộc mới** (`foxkin`, `ravenkin`, `treefolk`) chưa có ảnh tham chiếu để so với bản vẽ của chủ dự án.
18. **Hiệu ứng dựng đứng** (`src/rise.js`) hoàn thành sau 0,3–0,5 s. Có thể muốn chậm hơn: tăng thời lượng spring riêng cho quái.
19. **Boss ở ô cổng:** mỗi vùng đã có boss trong `POOLS` và ô Cổng Hi Sinh lấy boss của vùng đó. Chưa chụp từng boss ở ô cổng trong ván thật.
20. **Văn phong còn lại** (`docs/QA-qa-quiz.md`, mục 4): "Bóng tối" và "Bóng Tối" lẫn lộn (cần quyết định viết hoa); dấu trừ EN dùng "-1" còn ô khác dùng "−1"; nhãn nhánh "Đường dài, an toàn" còn dùng cho nhánh 2 ô (Bờ Dương Xỉ); phụ đề EN nghiêng đọc kém trên nền cam (ringfall).
21. **Tên Tolkien còn trong mã** (`docs/TEXT-REVIEW.md`, mục "Tên Tolkien"): Balrog, Gollum, Mumak, Nazgûl, Thung Lũng Rivendell, Quán Trọ Bree, Cầu Khazad-dûm. Chủ dự án quyết giữ hay đổi; chưa đổi.

## Kiểm thử còn thiếu
22. Chưa thử trong trình duyệt: âm thanh bật/tắt, tải lại trang giữa ván (mid-game resume), phim sacrifice và phụ đề moria/sacrifice (`docs/QA-qa-ui.md`).
23. Phim giấy kéo dài trên máy chậm (bước thời gian tối đa 1/20 s mỗi khung). Không ảnh hưởng máy bình thường.
