# QA: bàn cờ, camera, cây quyết định, nhánh tử, lưu ván (agent qa-board)

Môi trường: Chrome thật (Playwright-core, `d3d11` GPU sau khi điều phối viên sửa cờ), server riêng `http://127.0.0.1:8801/` (static, không xếp hàng với 8765). Ảnh: `<thư mục làm việc>\shots\qa\qa-board\`. Script kiểm thử: `<thư mục làm việc>\tmp\qa-board\`.

## 1. 12 vùng (ván seed 12345, 12 vùng, nhìn từ trên)
Ảnh `<thư mục làm việc>\shots\qa\qa-board\r-00.png` … `r-09.png`, bảng ghép `sheet-regions-a.png`.
- Đạt (nền, cảnh vật, sương/trời đúng vùng): hills (r-00, đồng cỏ xanh), coast (r-01, cát và suối), goldriver (r-02, vàng và sông), windpeak (r-03, đất nâu gió), jungle (r-04, xanh đậm nhiều cây), sky (r-05, xanh nhạt mây), mine (r-06, tối), oldwood (r-07, rừng tối cam), fen (r-08, đầm xanh ô liu), glass (r-09, hồng sa mạc thủy tinh).
- CHƯA CHỤP: ice (vùng 10) và volcano (vùng 11). Lần chụp đầu bị crash renderer ở vùng 10; các lần sau tôi chưa chụp lại được. Chưa kiểm hai vùng này.
- Chuyển vùng: chưa kiểm được viền bằng mắt ở ranh giới trong ván thật; ảnh chỉ kiểm từng vùng riêng.

## 2. Cây quyết định, nút rẽ
Ảnh: `A\fork-01.png` … `fork-09.png` (ván bot thật), `F\fork-deadly-1.png`, `F\fork-deadly-2.png`.
- Đã chụp 9 nút rẽ khác nhau (2 và 3 nhánh). Nhánh dài và nhánh ngắn khác nhau rõ (vd "12 ô" và "9 ô"), không đối xứng.
- Hộp chọn lối có tên, gợi ý, độ dài (ô) và mức nguy hiểm (tag + "· N ô · gợi ý"). Trước khi sửa chỉ có gợi ý.
- Chưa kiểm: tách nhánh ở ô khác nhau và chỉ gộp cuối vùng bằng mắt trên mọi vùng; `tools/test_board.mjs` báo "all checks passed" (cấu trúc đúng).

## 3. deadly = 0 (bot)
Nguyên nhân tìm được (không phải bot chọn sai, không phải bàn cờ): `main.js` đưa vào hộp chọn chỉ `hint` của nhánh ("Tử: ..."), không có tag mức nguy hiểm, nên `autoplay.js` (`LANE`) không nhận ra nhánh tử và đếm nó là "safe". Đây là lỗi UI thiếu tag, và cũng là lý do UI không hiện mức nguy hiểm.
- Sửa: `src/main.js:306-308` (`chooseLane`): hint = `tag · N ô · gợi ý`. Đã thấy trong ván thật: "Rất nguy hiểm, ngắn · 3 ô · Tử: …" (`A\fork-05.png`).
- Nhánh tử tồn tại và chọn được: có ở nhiều nút rẽ trong ván 12345 (fork 5, 8 trong `A.json`/log), chọn được qua UI.
- Cổng hi sinh xuất hiện: đã kiểm trong ván thật (`F\gate-choice.png`: Cổng Hi Sinh, boss Thần Tượng Nứt, "Ở lại giữ cổng" / "Liều một câu"). Người giữ cổng ngã (`F\after-fall-C_ng_Hi_Sinh.png`), người còn lại được chuyển tới đoạn đuôi, nhẫn chuyển sang người còn sống (HUD "◎" của người 2), bia mộ nằm trên ô cổng (`F\after-fall-turn.png`).
- Lỗi luật tìm được và đã sửa: một lượt đi qua ô cổng mà không dừng (cổng bị bỏ qua khi tung xúc xắc dư). Sửa `src/rules.js` trong `planRoll` (khoảng dòng 139–141: cổng cắt đường đi tại ô cổng; dòng ~162: vòng tránh ô bị chiếm cũng dừng ở cổng). Mô phỏng `<thư mục làm việc>\tmp\qa-board\deadly_sim.mjs` (seed 12345 và 777): trước sửa pawn đi tới tận 151, sau sửa dừng ở 131 (cổng). `tools/test_rules.mjs` vẫn "all checks passed".
- CHƯA kiểm: ván bot đầy đủ với số đếm `lanes.deadly` > 0 sau sửa (ván bot dừng giữa chừng, xem mục 7); ván 4 người seed 777 chưa chạy lại.

## 4. Hai người không thấy nhau
- Camera bám người đang tới lượt (`A\cam-01..03.png`, `cam.target` theo pawn active). `A\cam-02.png`: người chơi 1 ở vùng 6, người chơi 2 đang tới lượt ở vùng 4; người 1 không nằm trong khung. Quân vẫn luôn được vẽ (không ẩn), nên "chỉ hiện khi cùng khung" đạt nhờ khoảng cách và camera, không phải nhờ ẩn quân. Không sửa.

## 5. Hiệu năng
Đo trên GPU (d3d11), `<thư mục làm việc>\tmp\qa-board\fps5.mjs`, `frame_cost.mjs`, `fps_var.mjs`:
- FPS rAF 5 giây, bàn 1/5/12 vùng (mặc định): 58,1 / 58,8 / 60,1 FPS. Lowfx: 60 FPS cả ba. Đo lúc máy đỡ tải; lần đo khi CPU bị các agent khác chiếm được 27–35 FPS ở 12 vùng.
- Số đo độc lập GPU (lowfx, 5 và 12 vùng): draw calls 306, triangles ~13.300 mỗi khung (trên frustum, sau cắt). Số mesh trong scene: 99 (1 vùng), 263 (5 vùng), 284 (12 vùng có dispose vùng cũ), 1018 khi không dispose (chỉ để so sánh). Draw calls không tăng theo số vùng: không phát hiện nút thắt do số mesh.
- Textures GPU ổn định ~80 (renderer.info), texture pixel ~13 Mpx khi có vùng đã dispose. Vùng qua được dispose (`autoDispose`, giữ vùng hiện tại, trước đó và vùng pawn).
- Thời gian dựng vùng (performance.now quanh `reveal(r)`, `metrics.mjs`, GPU, máy đang tải): r0 0 ms (đã dựng sẵn), r1 251, r2 565, r3 151, r4 467, r5 1027, r6 1091, r7 1632, r8 1536, r9 1572, r10 2048, r11 2210 ms. Reveal lặp lại đã dựng (r11) vẫn 2168 ms: số này đo cả phần không phải dựng (vòng lặp ô, dressing, dispose), chưa tách được; cần profile thêm trước khi kết luận nó là nút thắt.
- Trần CPU/khung: `_frame()` khoảng 1–3 ms (không tính hiển thị); PaperPost và bóng đổ không phải nút thắt khi GPU rảnh.
- Không sửa tối ưu nào: số đo đạt mục tiêu ≥30 FPS.

## 6. Lưu ván và tiếp tục
`<thư mục làm việc>\tmp\qa-board\A.json` (`resumed`): lưu lúc bắt đầu lượt 12 (rolls), tải lại trang, bấm "Tiếp tục": seed, vùng, người chơi (vị trí, độ sâu, ngã), nhẫn, số vùng đã mở đều GIỐNG HỆT (`sameRegions`, `samePlayers`, `sameRing`, `sameRevealed`, `sameSeed`, `sameTurn` đều true). Ảnh `A\resume-menu.png`, `A\resume-after.png`. Chưa kiểm: lưu giữa lúc đang chờ chọn nhánh hay đang có quân nằm trên cổng.

## 7. Lỗi đã sửa
- `src/main.js:306-308` hint nhánh có tag nguy hiểm và độ dài (UI + bot).
- `src/rules.js` ~139–141: cổng cắt đường đi (không bỏ qua cổng khi tung xúc xắc).
- `src/rules.js` ~162: vòng tránh ô bị chiếm dừng ở cổng.

## 8. Chưa kiểm xong / còn lại
- Vùng 10 (ice) và 11 (volcano) chưa chụp; chuyển vùng chưa kiểm bằng mắt.
- Thời gian dựng vùng chưa đo xong.
- Ván bot đầy đủ (2 người seed 12345, 4 người seed 777) chưa chạy xong sau sửa; không có số `lanes.deadly` mới.
- Crash renderer ngẫu nhiên (`Target crashed`) xảy ra nhiều lần khi chạy song song với nhiều Chrome của agent khác (có khi trên SwiftShader). Không tái hiện được trên GPU sau khi đổi cờ; chưa rõ có phải lỗi game.
- Sương mù, cửa biên giới vùng, boss vùng không kiểm.
