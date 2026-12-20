# Bản 14: câu hỏi từ mạng, "Đố Nhanh" trắc nghiệm, minigame mã nguồn mở

Yêu cầu chủ dự án: (1) câu hỏi tiếng Việt hay tìm trên mạng, không tự chế; (2) câu tiếng Anh từ Open Trivia DB; (3) minigame lấy từ mã nguồn mở thay vì tự viết. Phải chơi được trên máy tính và điện thoại, có bảng hướng dẫn trước trò (đã có `guide.js` + `howto.js`).

## 1. Nguyên tắc nguồn và bản quyền
- Sự kiện (tên, danh sách, năm, địa danh) dùng tự do; **không chép nguyên văn câu chữ** của trang nào. Câu hỏi viết lại bằng lời riêng, đáp án kiểm lại với ít nhất một trang công khai (ưu tiên Wikipedia tiếng Việt, Wikidata, trang chính thống). Ghi URL nguồn từng chủ đề vào `data-src/web/*_sources.md`; tổng hợp ghi công ở `CREDITS.md`.
- Wikipedia là CC BY-SA 4.0: chỉ lấy sự kiện, không chép đoạn văn. Open Trivia DB là CC BY-SA 4.0: giữ dữ liệu ở file riêng `src/data/trivia_en.js` có dòng giấy phép và ghi công ở `CREDITS.md`.
- Mã minigame mượn: chỉ giấy phép MIT, Apache-2.0, BSD, ISC, zlib, CC0, Unlicense, có tệp LICENSE xác minh được. Giữ dòng bản quyền gốc ở đầu file, ghi `CREDITS.md`. Chỉ lấy **mã**, không lấy ảnh, nhạc, phông chữ riêng của họ (vẽ lại bằng giấy).
- Không có tên riêng từ phim hay sách của Tolkien. Không câu hỏi về người bình thường (không phải người của công chúng).

## 2. Ngân hàng "Kể tên một ..." mới (agent V1, V2, V3)
Định dạng đúng `DATA-VI.md` mục "Thêm câu hỏi": `# Kể tên một ... ~ gợi ý`, dòng `P:` (rất quen, 6+ đáp án), `T:`, `S:`, `R:`, `D:`, `K:` (tùy chọn); `;` tách đáp án, `|` tên khác. Mỗi câu **tối thiểu 8 đáp án** (P≥3, T≥3, S≥2) và đáp án không trùng khóa (`Q.keyOf`). Độ hiếm là ước lượng theo độ nổi tiếng với người Việt 15 đến 35 tuổi; hạng cao (R, D, K) chỉ dùng khi thật sự hiếm. Mỗi agent làm ~25 chủ đề vui, quen thuộc, khác nhau, theo mảng được giao, ghi vào `data-src/web/vi_<tên agent>.txt` kèm `data-src/web/vi_<tên agent>_sources.md` (chủ đề, URL đã dùng). Kiểm bằng `node --input-type=module -e "import Q from './src/quiz.js'..."` hoặc `Q.parseBank` (xem CLAUDE.md "Kiểm tra bank nhanh") cho đủ số câu, không lỗi. Văn phong ấm theo `docs/STYLE-VI.md`; chữ "xóa/khóa/hòa".

## 3. Đố Nhanh: trắc nghiệm vui (minigame `quickquiz`)
- Dữ liệu `{c: thể loại, d: 'e'|'m'|'h', q, a: đáp án đúng, w: [3 đáp án sai]}`: `src/data/trivia_en.js` (Open Trivia DB, đã giải mã HTML, tải sẵn, không gọi mạng lúc chơi) và `src/data/trivia_vi.js` (câu tiếng Việt viết từ sự kiện kiểm được trên mạng, cộng một phần bản dịch chọn lọc từ Open Trivia DB, bỏ câu quá riêng của Mỹ).
- Trò (`src/minigames/quickquiz.js`, `category:'quiz'`, roles trial/peril/boon/trap/gate): 7 câu hỏi 4 đáp án, mỗi câu 12 s (bar đếm lùi), trả lời bằng chạm nút lớn hoặc phím 1 đến 4; sai hoặc hết giờ thì sang câu sau; đúng liền nhau có chuỗi (combo) cộng điểm; hạng theo số câu đúng và tốc độ (krillion ≥ 7/7 và nhanh, deep 6, rare 5, schooler 3 đến 4). Rút câu bằng `makeRng(seed)`, trộn thứ tự đáp án, mức khó theo `difficulty`, không lặp trong ván. Ngôn ngữ theo `opts.lang`. `perk`: `life` cho phép sai một lần mà không mất chuỗi, `grace` thêm giây, `luck` loại bớt một đáp án sai ở một câu. Spectator: đăng ký `opts.watch`. Có `howto`, `MIN_SECONDS`, dòng `CREDITS.md`.

## 4. Minigame mã nguồn mở (agent R3 tìm, sau đó Copilot đưa vào)
R3 tìm các trò HTML5/JS nhỏ, giấy phép dễ dãi, thể loại hành động thường (chạy, bắn, đua, platformer, flappy, pong/đá bóng, tower defense nhỏ, v.v.; không puzzle). Chuyển thể vào hợp đồng minigame hiện có (xem `docs/DESIGN-V13.md` §2 và `src/minigames/whack.js`): `mount(container, opts)`, `done({tier, score, summary})`, vẽ lại bằng giấy, hỗ trợ chuột, phím, cảm ứng, `perkOf`, thẻ hướng dẫn trong `howto.js`.

## 5. Chủ sở hữu file
| Agent | File |
|---|---|
| V1, V2, V3 | `data-src/web/vi_<tên>.txt`, `data-src/web/vi_<tên>_sources.md` |
| V4 | `data-src/web/trivia_vi_native.json` |
| V5 | `data-src/web/trivia_vi_translated.json` |
| R3 | báo cáo trả lời + clone vào thư mục ngoài repo (`../_tools/games/`) |
| Claude | `src/data/*`, `docs/`, `index.js`, `CREDITS.md`, `CLAUDE.md` |
| Q1 | `src/minigames/quickquiz.js` |

## 6. Năm trò chuyển thể từ mã nguồn mở (agent P1 đến P5)
Nguồn đã mở LICENSE thật (MIT) và clone nông ở `../_tools/games/` (ngoài repo). Mỗi agent **đọc mã nguồn gốc, chuyển luật chơi và cảm giác chơi** sang hợp đồng minigame (docs/DESIGN-V13.md §2, mẫu `whack.js`, `parry.js`): `mount(container, opts)`, canvas 2D tự dựng (KHÔNG kéo engine LittleJS hay thư viện nào vào), vẽ bằng giấy (`paper_canvas.js`), `createReadyGate` + `gate.update(dt)` mỗi khung, `perkOf`, chuột + phím + cảm ứng (nút ≥ 44 px), thời lượng 30 đến 40 giây, ngưỡng hạng Krillion (khá: schooler ~75%, rare ~40%, deep ~12%, krillion ≤ 4%), `opts.done` đúng một lần, hàm dọn đầy đủ.
- Đầu file: giữ nguyên dòng bản quyền và giấy phép gốc dạng chú thích: `// Adapted from <tên> (https://...) Copyright (c) <năm> <tác giả>, MIT License. Game logic reimplemented for Chronicles of the Paper Ring.` Không dùng ảnh, âm thanh, phông chữ của họ. Tên trò và nhân vật đổi sang tên riêng (đã đặt sẵn trong stub).
- Thuộc tính `howto: {goal:{vi,en}, steps:[{vi,en} x3-4], pc:{vi,en}, touch:{vi,en}, tiers:{vi,en}}` ngay trên object trò (thẻ hướng dẫn đọc từ đây; viết đúng với cách trò chạy, văn phong ấm, ngắn).
- Stub đã được tạo và đăng ký trong `index.js`; agent ghi đè đúng file của mình. Thử bằng `node tools/smoke_minigames.mjs <id>` (cả máy tính và điện thoại), **và tự chơi thật** (script Playwright: bấm, di chuyển, kiểm điểm và HUD thay đổi, trò kết thúc và gọi done đúng một lần). Máy chủ tự bật tự tắt, chỉ tắt tiến trình do bạn bật.

| id | Nguồn đọc (MIT) | Ý tưởng |
|---|---|---|
| `batswarm` P1 | `../_tools/games/invaders/invaders.html` (Susam Pal, 2022-2023) | Bắn đàn dơi giấy tiến xuống, di chuyển trái phải, bắn |
| `meteor` P2 | `../_tools/games/bolides/*.js` (Nicholas Costa, 2016) | Xoay tàu giấy, tiến, bắn thiên thạch giấy vỡ nhỏ dần |
| `skyriver` P3 | `../_tools/games/littlejsarcade/games/riverStrike.html` (Frank Force, 2026) | Bay dọc sông giấy, bắn địch, nhặt nhiên liệu |
| `speedway` P4 | `../_tools/games/littlejsarcade/games/speedway.html` (Frank Force, 2026) | Đua xe giấy vượt xe khác, chạy tới mốc |
| `pong` P5 | `../_tools/games/littlejsarcade/games/pong.html` (Frank Force, 2026) | Đấu bóng bàn với quái giấy, ai ghi đủ điểm trước trong thời hạn |

## 7. Sửa lỗi điện thoại sau lần QA (agent X1: `styles.css`, `src/minigames/paper_canvas.js`, `src/rpg/ui.js`, `tools/smoke_minigames.mjs`)
Phát hiện khi chơi trên điện thoại (390x844 dọc, 844x390 ngang, cảm ứng thật: dùng thiết bị `iPhone 13` và `iPhone 13 landscape` của Playwright, có `hasTouch`):
1. **Ngang 844x390**: trong trang thử thách (kể cả Kho thử thách), khung trò bị cắt, nút cảm ứng (Kéo ←, Gồng, NHẢY, CÚI, GA, PHANH...) nằm ngoài màn hình, phải cuộn mới bấm được. Làm cho vừa: khi chiều cao màn nhỏ (điện thoại ngang), canvas co theo chiều cao còn lại, hàng nút cảm ứng nằm dưới hoặc đè mép dưới khung ở hai bên, tiêu đề/mô tả trò gọn lại, không cần cuộn để chơi. Dọc 390x844 không được hỏng.
2. Màn Ván mới: ô nhập Tên cao 36 px, ô hạt giống và số cao 40 px. Khi `data-input="touch"` mọi ô nhập và nút phải cao ≥ 44 px.
3. Cửa hàng/túi đồ trên điện thoại: tên món dài ("Áo choàng ngắn Lá non") bị cắt thành "..."; cho tên xuống tối đa 2 dòng.
4. Trang kết quả thất bại: dòng "Bóng Tối +1" bị tách chữ "+1" xuống dòng riêng; giữ liền (không ngắt giữa tên và số).
Sau khi sửa, chụp và xem ảnh ở cả hai hướng, chạy `node tools/smoke_minigames.mjs` cho 6 trò (runner, tug, speedway, quickquiz, pong, jumper) ở chế độ điện thoại và thêm kiểm "nút cảm ứng nằm trong viewport ở 844x390 mà không cần cuộn" vào script này.
