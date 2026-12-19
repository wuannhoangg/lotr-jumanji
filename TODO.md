# Việc còn lại (bản 9)

Những việc dưới đây cần máy thật, mạng thật hoặc người chơi thật, nên chưa làm được trong môi trường làm việc. Số liệu đo bằng lệnh nằm ở ghi chú cuối file.

## Cần máy và người thật
1. **Online hai máy thật qua PeerJS.** Đã thử hai tab cùng trình duyệt (`?net=local`): sảnh, Sẵn sàng, Bắt đầu, khách rớt rồi nối lại, host tải lại trang, khôi phục phòng; cùng `node tools/test_lobby.mjs` (phần `netsession.js`). Chưa thử hai máy khác mạng (cần internet tới `0.peerjs.com`), chưa thử mạng công ty hoặc 4G (không có máy TURN riêng), chưa thử host tải lại thật giữa ván (môi giới PeerJS nhả id cũ sau vài giây, host thử chiếm lại tối đa khoảng 20 s).
2. **iOS Safari và Android thật.** Mọi ảnh và số đo điện thoại đến từ Chrome giả lập (360x780, 393x852, 852x393, 1280x800). Chưa thử: bàn phím mềm (`--kb-inset`, ô chữ, Đoán chữ, ô nhập đáp án), vùng an toàn, Wake Lock, cảm ứng trong 20 thử thách giấy, tab bị hệ điều hành đóng băng (khách quá 40 s thì ghế sang AI, về sau vẫn giành lại được).
3. **Cân bằng thử thách giấy bằng số liệu người thật.** Ngưỡng hạng trong từng trò và bảng `MIN_SECONDS` (`src/minigames/index.js`) là ước lượng. Game chưa ghi kết quả theo từng trò (`paperring.answers` chỉ ghi câu hỏi; màn Thống kê chỉ đếm bậc). Cần thêm bước ghi hạng và thời gian mỗi trò, gom từ nhiều người rồi chỉnh.
4. **Cân bằng ván.** Bot ngẫu nhiên thắng rất thấp (xem ghi chú đo); bot không phải người chơi thật. Chưa thử độ khó Dễ, Thường, Khó với người.
5. **Voice (`src/voice.js`) chưa thử giữa hai máy.** Chỉ bật khi chơi qua PeerJS thật, cần HTTPS hoặc localhost và quyền micro. Khách nối lại bằng Peer mới thì cuộc gọi đứt, phải bấm "Vào voice" lại.
6. **Nghe thử nhạc và âm thanh.** `src/music.js` mới đo biên độ (RMS khoảng −33 dB) và chạy hết các vùng không lỗi. Chưa có người nghe.
7. **FPS trên máy thật.** Số đo hiện có chỉ là Chromium headless với SwiftShader (khoảng 1,5 đến 1,8 fps khi bật hậu kỳ, 7 đến 8 fps với `?lowfx`). Chưa đo trên GPU thật, Safari, Firefox, điện thoại.

## Chơi online
8. **Đã làm:** sảnh có mã phòng, Sẵn sàng, Bắt đầu, Đuổi; khách mất kết nối thì tự thử lại (tối đa 25 lần hoặc 3 phút) và giữ ghế 40 s, quay lại muộn vẫn lấy lại được ghế giữa ván; host tải lại trang thì khôi phục phòng từ snapshot (`paperring.hostRoom.<mã>`, tối đa 6 phòng, quá 10 phút thì bỏ) và `paperring.save_net` (v6), khách được giữ ghế 180 s. Phần nối trong `main.js` (`saveRoomSnap`, `offerRestore`, `restoreHostRoom`) đã soát; ba lỗi mức vừa của lần soát (khách nối lại lúc host đang tải ngân hàng câu hỏi, hai tab host ghi đè một snapshot, `localStorage` bị chặn) đã sửa trong mã.
9. **Chưa có kiểm thử tự động cho phần nối trong `main.js`.** `test_lobby.mjs` chỉ phủ `netsession.js` và hàm thuần của `lobby.js`. Nên có kịch bản hai trang `?net=local`: host tải lại giữa ván, khách nối lại; và kịch bản `localStorage` bị chặn.
10. **Host mất mạng mà không tải lại trang:** kênh dữ liệu khách-host không tự khôi phục; khách đi đường `resume` sau khi host nối lại môi giới. Host rời hẳn thì ván dừng; chưa có cơ chế AI tiếp quản.
11. **Không có máy TURN riêng.** Dùng relay công cộng của PeerJS (không cam kết ổn định). Cách sửa: dựng coturn rồi thêm vào `iceServers()` trong `src/net.js`.
12. **Tối đa 4 người** (người chơi trên máy host tính vào), mỗi khách một người.

## Thử thách giấy
13. **Đọc lại manh mối ô chữ.** Ô Chữ 5 Ký Tự (`wordscroll.js`) có 456 manh mối tiếng Việt và 281 tiếng Anh; Đố Vui Đoán Chữ (`hangman.js`) có 45 câu đố tiếng Việt và 32 tiếng Anh. Chưa ai đọc hết một lượt để bắt chỗ sai nghĩa, trùng đáp án hoặc gợi ý lộ đáp án.
14. **Mở rộng Ô Chữ Việt Nam (`crossword.js`).** Hiện chỉ 4 lưới tiếng Việt và 4 lưới tiếng Anh (48 manh mối), nên người chơi nhiều ván sẽ gặp lại. Cần thêm lưới và kiểm lại bằng tay.
15. **Chặn gian lận thử thách giấy chỉ ở mức khả dĩ.** Host kiểm thời gian chờ theo `MIN_SECONDS`, không chơi lại ván. Muốn chặn hẳn phải để host chạy lại ván từ bản ghi thao tác của khách (chưa làm).

## Dữ liệu câu hỏi
16. **Code thu thập Gemini chưa chạy:** `tools/krillion_vn_pipeline.py` (Wikidata) và `tools/krillion_vn_viwiki.py` (vi.wikipedia, cần `--contact`). Sau khi gộp phải train lại model chấm (CLAUDE.md). Đọc lại kết quả trước khi dùng. Cách chạy: DATA-VI.md.
17. **Độ hiếm tiếng Việt vẫn là ước lượng.** Gom số liệu người chơi (nút tải số liệu ở màn Ván mới) rồi chạy `node tools/recalibrate.mjs` để chỉnh bậc.
18. **Đáp án còn yếu:** vài chủ đề nhỏ (nhà mạng, hãng bay, app giao đồ ăn) còn ít đáp án hiếm; đáp án dài (ca dao, câu chúc Tết) khó gõ kịp giờ.
19. **Nghi vấn của qwen4** (`docs/AUDIT-QWEN4.md`): 659 mục trên 10.386 đáp án (bản 7), độ chính xác lấy mẫu khoảng 15%. Chỉ là hàng đợi đọc lại. Muốn bỏ đáp án nào thì thêm vào DROP trong `tools/build_vn_dives.mjs` (bank Gemini) hoặc sửa tay (bank vi, genz, youtube).
20. **Kênh Cương Quàng:** mới đọc được 3 trên khoảng 478 video. Muốn thêm: chạy `yt-dlp` trên máy có mạng (lệnh ở DATA-VI.md) rồi soạn câu.
21. **Model chấm** chỉ nhận cách viết khác của đáp án có sẵn. Đáp án đúng ngoài mọi bảng thì tính Trượt, không còn bỏ phiếu (giới hạn có chủ ý, xem CLAUDE.md); nhật ký `paperring.answers` là chỗ để cân lại bảng.

## Quái, hình giấy, văn phong
22. **Hình còn yếu** (`docs/MODEL-REVIEW.md`, mục "Còn lại"): `bellwalker`, `floatmask`, `coalsmith`, `scissorbird`, `crystalcrab`, `wargrider2`, `idolcolossus`, `mumak`. Kiểm lại mọi quái ở cỡ 60 đến 90 px trong game.
23. **12 quái chìm nhẹ dưới mặt sân** (tối đa 0,68 đơn vị; `docs/QA-qa-monsters.md`). Mức thấp.
24. **Ba tộc mới** (`foxkin`, `ravenkin`, `treefolk`) chưa có ảnh tham chiếu để so với bản vẽ của chủ dự án.
25. **Boss ở ô cổng:** chưa chụp từng boss ở ô cổng trong ván thật.
26. **Camera điện thoại dọc:** khi bảng trả lời (58% chiều cao) mở, quái trên sân khấu bị che gần hết. `world.js` cần dành khoảng 40% phía trên khi `data-device=phone` và `data-orient=portrait`.
27. **Chữ còn việc:** vài quyết định chưa chốt (viết "Tử:" hay "Tử địa", `50s` hay `50 s`, bộ lời nhận xét 5 hạng); chữ trong `main.js`, `lobby.js`, `chat.js`, `voice.js` chưa rà. Danh sách ở `docs/merge-v9/handoff-0918.md` (thư mục này nằm trong `.gitignore`).

## Phát hành
28. **Quyết định công khai repo và GitHub Pages.** Workflow `.github/workflows` chỉ chép `index.html styles.css src vendor assets` sang `_site`. Trước khi đưa lên: kiểm lại `docs/merge-v9/` và `.claude/skills/` vẫn nằm trong `.gitignore` (có đường dẫn máy và công cụ nội bộ), quét lại bí mật, chạy `node --check`, `test_board`, `test_rules`, `test_lobby`, `test_minigame_guard`.
29. **Kiểm thử trình duyệt sau đợt sửa chữ.** Sửa chữ ở i18n, story, bestiary, quái, 21 file minigame mới qua `node --check`, test Node và đối chiếu diff; chưa chạy `?auto&lang=vi`, `?auto&lang=en` (tiêu đề ngã ba EN đã đổi thành "Fork: pick a lane", `autoplay.js` đã khớp), chưa mở từng trò ở `tools/minigame-test.html`.

## Ghi chú đo (2026-12-18)
- Luật: `node tools/test_rules.mjs 1000` qua (mất khoảng 5 phút); `test_lobby.mjs` 247 ca và `test_minigame_guard.mjs` 114 ca qua. Bot ngẫu nhiên đi thẳng tới đích Khó 12 vùng trung bình khoảng 96 lượt. Tỉ lệ thắng của bot ở bản 9 chưa ghi lại; bản 8 là 69 thắng, 716 đầy Bóng Tối, 215 cả đội ngã trên 1000 ván.
- Số đáp án tiếng Việt đo bằng: nạp `bank_vi`, `bank_vi_genz` bằng `Q.parseBank`, rồi `Q.applyExtensions` cho `bank_vi_youtube` và `bank_vi_gemini` đúng thứ tự `loadBanks()` trong `main.js`, đếm `answers.length` của mọi câu (xem DATA-VI.md).
