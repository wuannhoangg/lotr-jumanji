# Sửa chat và voice sau review (netfix)

Đầu vào: `<thư mục làm việc>\out\review_net_1.md` (net.js, chat.js) và `review_net_2.md` (voice.js). Mỗi điểm được đối chiếu với code; chỉ sửa điểm đúng. File đã sửa: `src/net.js`, `src/chat.js` (không đổi), `src/voice.js`. `src/main.js` không sửa.

## Đã sửa

net.js
- Khách tự chọn id `host` hoặc id sai định dạng: host đóng kết nối (`peerIdOk`: `[\w-]{1,64}`, và không được bằng `HOST_ID`). Review 1 mục 1, nghiêm trọng nhất. Đây cũng là lỗ hổng khiến voice mục 2 (vroster giả) có thể xảy ra.
- `decode` chỉ nhận object có `t` là chuỗi (không nhận mảng, số, `{t:5}`). Review 1 mục 4.
- Host: giới hạn tốc độ theo từng kết nối (token bucket: burst 40, 20 khung/giây); khung vượt mức bị bỏ trước khi parse JSON. Khách không bị giới hạn. Review 1 mục 3.
- Host: tối đa 8 kết nối cùng lúc (kết nối mới khi đủ thì đóng). Trùng id còn cộng dồn nên không tính thêm. Review 1 mục 3.
- Trùng id (kết nối lại khi kết nối cũ còn mở): báo `leave` cho id cũ rồi `join` cho kết nối mới. Trước đây không có sự kiện nào. Review 1 mục 2.
- `leave()` đóng khách và peer ngay (đồng bộ), bỏ độ trễ 300 ms. `main.js` hiện chưa gọi `leave()` nên không ai mất tin cuối. Review 1 mục 6.
- chat: host xoá `lastIn` của khách khi khách rời (`room.onLeave`), `close()` gỡ đăng ký. Review 1 mục 10.
- `cleanText` bỏ thêm ký tự bidi (U+202A-202E, U+2066-2069, U+061C), soft hyphen. Tên host và tên khách được lọc trước khi phát đi (`cleanName`). Review 2 mục 13.
- Export mới: `peerIdOk`, `rateLimiter`.

voice.js
- Cuộc gọi chỉ nhận khi `call.peer <= selfId()` (bên id nhỏ là bên gọi, đúng luật `reconcile`). Cuộc từ id lớn bị đóng. Review 2 mục 1 (một nửa).
- Cuộc chờ (chưa có trong roster): đóng cuộc cũ cùng id trước khi ghi đè; tối đa 16 cuộc chờ. Review 2 mục 3.
- `answer()` đóng cuộc nếu chưa có `outStream`. Review 2 mục 2.
- `play()` chỉ phát một lần cho cùng một luồng; luồng mới thì dừng audio cũ (`unplay`). `'stream'` của cuộc đã bỏ thì bỏ qua. Review 2 mục 4 và 15.
- `dropCall` ngắt cả analyser. `destroy()` dừng track câm, bọc `leave()` trong try/catch. Review 2 mục 5 và 14.
- Mic: các lần bấm "bật" liền nhau chia một yêu cầu `getUserMedia` (`micBusy`). "Tắt" khi đang chờ quyền huỷ yêu cầu (`micSeq`), track đến sau bị dừng, mic không bật. Rời voice cũng huỷ. `setMic` luôn trả Promise. Review 2 mục 7 (kèm lỗi mic bật lại sau khi đã bấm tắt).
- Host: giới hạn tin voice on/off theo khách (burst 6, 2/s). Review 2 mục 9.
- Roster: bỏ id sai định dạng (`peerIdOk`), tên qua `cleanName`. Review 2 mục 10 và 13.
- Khách: roster không có mình trong khi đang trong voice thì gửi lại `voice:on` (host chưa ghi nhận lúc đầu). Không tạo vòng lặp: host chỉ phát roster khi đã nhận. Review 2 mục 11.
- Khách: host rời phòng (`onLeave(HOST_ID)`) thì rời voice và xoá danh sách. Review 2 mục 12.

## Bác bỏ hoặc chưa sửa (có lý do)

- net mục 5 (LocalRoom không kiểm danh tính `from`): chỉ dùng cho `?net=local`, máy thử cùng trình duyệt. Không sửa.
- net mục 7 (khách có thể bỏ lỡ `join(HOST_ID)`): không có code nào của khách đăng ký `onJoin` (voice và chat chỉ đăng ký khi là host). Không ảnh hưởng hiện tại, không sửa.
- net mục 8 (host nhận khách giữa ván): đã được `main.js` xử lý (`net.started` trả `full`, dòng 663). Không cần sửa ở net.js.
- net mục 9 (reconnect không có backoff): chưa kiểm được với broker thật. PeerJS 1.5.5 phát lại `disconnected` khi socket đóng lại, nên có thể tự thử lại; không sửa khi chưa chứng minh được.
- net mục 11 (khung trên 240 KB): không bỏ khung khi gửi vì `st` (trạng thái ván) có thể vượt ngưỡng; bỏ sẽ làm hỏng ván. Ngưỡng nhận vẫn là 480 KB như cũ. Ghi nhận, không đổi hành vi.
- net mục 10 (host giả tên của khách): đã thiết kế như vậy, host là bên tin cậy. Chỉ lọc ký tự (đã làm).
- voice mục 1 (phần "thay cuộc đang sống"): không chặn cuộc đang `live` từ bên id nhỏ. Lý do: bên gọi chỉ gọi lại khi cuộc của nó đã đóng; nếu một bên thấy cuộc còn sống nhưng thực ra đã chết (một chiều), thay cuộc là cách hồi phục. Một thành viên có id nhỏ vẫn có thể gọi đè, việc này cần xác thực, nằm ngoài phạm vi.
- voice mục 6 (`silentTrack()` trả null khi không có AudioContext): chỉ xảy ra trên trình duyệt rất cũ, ảnh hưởng nhỏ. Không sửa.
- voice mục 8 (lỗi micro bị xoá): nhỏ, không sửa.

## Chạy test (thật, sau sửa lần cuối)

Thư mục: `<thư mục làm việc>\tmp\netchat\`. Server `http://127.0.0.1:8765` đang chạy.

- `node --check src/net.js src/chat.js src/voice.js`: OK.
- `node unit.mjs`: 22 PASS.
- `node voice-sim.mjs`: 16 PASS. Đã đổi bước 6 (khách rời phòng): cắt kết nối khách trước khi host xử lý `onLeave`, vì khách thật đã đứt thì không tự gửi lại. Không đổi mục đích kiểm tra.
- `node twopage.mjs` (Playwright, 2 trang, `?net=local`): 16 PASS, 0 lỗi trang.
- `node netfix-net.mjs` (mới, PeerJS giả qua `window.peerjs`): 27 PASS. Gồm id `host`/sai định dạng bị đóng, khung sai dạng bị bỏ, chống lũ 300 khung -> 40, trần 8 kết nối, trùng id phát leave rồi join, `leave()` đồng bộ, khách không bị giới hạn, `rateLimiter`, bidi bị lọc, chat quên khách rời.
- `node netfix-voice.mjs` (mới): 21 PASS. Gồm mic đua nhau (1 lần xin quyền), tắt khi đang xin thì không bật, rời khi đang xin thì dừng track, cuộc từ id lớn bị đóng, roster lọc, luồng stream chỉ phát một lần, chống lũ voice, khách gửi lại voice:on, host rời.

Kiểm chứng test có bắt lỗi thật (mutation, trên bản sao trong scratchpad):
- Bỏ kiểm `host`/định dạng id, bỏ giới hạn tốc độ, bỏ kiểm kiểu `t`: 8 kiểm tra FAIL.
- Bỏ kiểm "cuộc từ id lớn", bỏ chống phát lặp `stream`: 2 kiểm tra FAIL tương ứng (mỗi lần bỏ một mục).
- Bỏ kiểm `micSeq` (tắt khi đang xin quyền): 1 kiểm tra FAIL.

## Ghi chú cho main.js (không sửa)

- Gọi `netVoice?.destroy(); netHub?.close();` khi rời phòng (như INTEGRATION-netchat.md mục 7). Hiện `main.js` chưa gọi `leave()` ở đâu.
- Tên khách lưu từ `hello` (`net.guests.set(from, name)`, dòng 664) chưa được lọc. Voice và chat lọc khi hiển thị và khi nhận, nên không lộ, nhưng nên `cleanName` ngay khi lưu.
- Chưa test PeerJS thật với broker: cần hai máy khác mạng hoặc hai tab có internet.
