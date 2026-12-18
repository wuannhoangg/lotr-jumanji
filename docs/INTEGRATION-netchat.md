# Tích hợp chat và voice cho chơi online (netchat)

Đã làm: `src/chat.js` (mới), `src/voice.js` (mới), `src/net.js` (thêm cuối file, không đổi hành vi cũ), `test/chat.html` (trang thử 2 phía). `src/main.js` KHÔNG được sửa; danh sách dòng cần chèn ở dưới.

## API

`src/net.js` (thêm)
- `CHAT_MAX = 200`, `CHAT_GAP_MS = 400`, `NAME_MAX = 16`, `cleanText(raw)`, `cleanName(raw, fallback)`.
- `openChat(room, { isHost, name, nameOf(peerId) -> string|null, onLine({from, text, kind}) })` -> `{ say(text), system(text), close() }`.
  - `say` trả về `'ok' | 'empty' | 'long' | 'gap' | 'offline'`. Khách gửi `{t:'chat', text}` lên host; host bỏ tin nếu người gửi không ngồi trong phòng (`nameOf` null), tin rỗng/quá 200 ký tự, hoặc cách tin trước của cùng người dưới 400 ms; host phát lại `{t:'chat', from:tên, text}` cho mọi người. Khách không tự hiện tin của mình trước, đợi host phát lại.
  - `system(text)` chỉ host dùng: phát `{t:'chat', sys:1, text}`, khách hiện dòng nghiêng.
  - Đăng ký `room.onMessage` riêng nên KHÔNG cần sửa `hostMessage`/`guestMessage` (chúng bỏ qua kiểu `chat`). Hoạt động cả `?net=local`.
- `mediaId(room)`: id PeerJS của máy này (null khi `?net=local`).
- Kiểu tin voice: `{t:'voice', on}` (khách -> host), `{t:'vroster', list:[{id,name}]}` (host -> mọi người).

`src/chat.js`
- `initChat({ send, myName, lang(), parent = body, open = false, maxLines = 200 })` -> `{ el, open(), close(), toggle(), add(from, text, kind), setLang(), setZ(z), setName(n), destroy(), isOpen }`.
  - `send` là `hub.say`. `add(from, text, kind)` nhận `kind` `'chat'` hoặc `'system'`.
  - Hộp nổi góc dưới bên phải, tự chèn `<style id="chat-css">` và tự gắn vào `body`. Enter gửi, tối đa 200 ký tự, chấm báo tin khi ẩn, chữ mạng luôn qua `textContent`, phím gõ không kích hoạt phím tắt game (`stopPropagation`), song ngữ vi/en.

`src/voice.js`
- `initVoice(net, { lang(), myName(), nameOf(peerId) })` -> `{ el, supported, join(), leave(), setMic(on) -> Promise<bool>, isIn(), onState(cb) -> unsub, destroy() }`.
  - `net` là object `{role, room, code}` mà `main.js` đã tạo (`net` hiện có đủ `role`, `room`; `net.guests` là Map id -> tên ở host).
  - `el` KHÔNG tự gắn vào trang: phải `document.body.append(netVoice.el)`. Tự chèn CSS `#voice-css`, định vị cố định góc trên bên phải (`top:64px`, z 9).
  - Mặc định: chưa vào voice, mic tắt, chưa xin quyền. "Vào voice" chỉ nghe (track câm). "Bật mic" mới xin quyền micro; từ chối thì vẫn nghe và báo lỗi. Thoát voice tắt mic.
  - Mesh qua `room.peer.call` (PeerJS). Người có id nhỏ hơn gọi người có id lớn hơn. Người nhận chỉ trả lời cuộc gọi từ người có trong danh sách (chờ tối đa 6 s nếu danh sách chưa tới). Cuộc gọi không có stream sau 8 s bị hủy và thử lại sau 2 s.
  - Danh sách "Trong voice" hiện cho mọi người (kể cả người chưa vào), đánh dấu đang nói bằng đo âm lượng cục bộ, không gửi qua mạng.
  - `?net=local`: nút bị khoá, ghi chú "Voice chỉ chạy khi chơi qua PeerJS".

## Chèn vào `src/main.js` (dòng số theo bản hiện tại)

1. Dòng 18 (import net.js): thêm `openChat` vào cuối danh sách. Thêm ngay dưới:
   ```js
   import { initChat } from './chat.js';
   import { initVoice } from './voice.js';
   ```
2. Thêm hàm này trước `// ---------- boot` (sau `joinRoom`, khoảng dòng 696):
   ```js
   // Chat và voice của phòng online (netchat). Chat dùng được cả trong sảnh chờ; voice chỉ khi chơi qua PeerJS.
   let netChat = null, netVoice = null, netHub = null;
   function attachNetChat(n, myName) {
     netHub = openChat(n.room, { isHost: n.role === 'host', name: myName, nameOf: (id) => n.guests?.get(id) ?? null, onLine: (l) => netChat.add(l.from, l.text, l.kind) });
     netChat = initChat({ send: (t) => netHub.say(t), myName, lang: () => lang });
     netChat.setZ(25);                                    // sảnh chờ nằm dưới lớp phủ z 20; trong ván đặt setZ(9)
     netVoice = initVoice(n, { lang: () => lang, myName: () => myName, nameOf: (id) => n.guests?.get(id) ?? null });
     document.body.append(netVoice.el);
   }
   ```
3. Dòng 98 (host mở phòng): đổi `try { await createRoom(lobby); ` thành `try { await createRoom(lobby); attachNetChat(net, (players[0].name || '').trim() || 'Host'); `.
4. Dòng 104 (khách vào phòng): đổi `try { await joinRoom(c, (players[0].name || '').trim() || 'Guest', lobby); ` thành
   `try { const who = (players[0].name || '').trim() || 'Guest'; await joinRoom(c, who, lobby); attachNetChat(net, who); `.
5. Khi ván bắt đầu (dòng 669, nhánh `case 'start'` của khách, và chỗ host gửi `{t:'start', ...}` ở dòng 155):
   thêm `netChat?.setZ(9); netChat?.setLang();`. Khi đổi ngôn ngữ ở sảnh (dòng 125, nút `langs`) thêm `netChat?.setLang();` vào `onclick`.
6. Không cần sửa `hostMessage` (dòng 652) hay `guestMessage` (dòng 666): kênh chat và voice tự đăng ký `room.onMessage`/`onLeave`/`onJoin`.
7. Tuỳ chọn: khi thoát phòng trước khi reload, gọi `netVoice?.destroy(); netHub?.close();`.

Không cần gì thêm ở `index.html` (không có import map mới) và `styles.css` (CSS tự chèn).

## Chưa làm / giới hạn
- Chưa có lịch sử chat cho người vào giữa chừng (chỉ thấy tin từ lúc vào). Muốn có thì host gửi 20 tin cuối khi `onJoin`.
- Voice là mesh đầy đủ: 4 người là 6 cuộc gọi, chấp nhận được. Người rời phòng bị bỏ khỏi voice khi host nhận `onLeave`.
- Host rời phòng thì khách tự reload (như hiện tại), nên voice và chat của khách cũng mất.
- Voice CHƯA kiểm được với PeerJS thật (môi trường không nối được 0.peerjs.com, cần 2 máy khác mạng hoặc 2 tab có internet). Đã mô phỏng mesh bằng PeerJS giả trong Node (xem bên dưới).
- Không dùng mã từ lotr-monopoly; chỉ đọc cách làm (đăng ký mic khi bật, mesh gọi lẫn nhau, danh sách do host phát). Nếu muốn ghi công, thêm dòng vào `CREDITS.md` (việc của agent có quyền sửa file đó).

## Đã kiểm
- `node --check` các file đã sửa: `src/net.js`, `src/chat.js`, `src/voice.js`.
- `<thư mục làm việc>\tmp\netchat\unit.mjs`: 22 kiểm tra cho `openChat` (làm sạch chữ, tên người gửi, chống spam ở khách và host, giới hạn 200 ký tự, người lạ bị bỏ, tin hệ thống chỉ từ host, không mạo danh host, đóng kênh). Tất cả PASS.
- `<thư mục làm việc>\tmp\netchat\voice-sim.mjs`: mô phỏng roster và mesh voice với PeerJS giả (mời, rời, host rời, khách rời phòng, mic bị từ chối vẫn nghe, chọn bên gọi theo id). Tất cả PASS. Đây không phải PeerJS thật.
- `<thư mục làm việc>\tmp\netchat\twopage.mjs` (Playwright, 2 trang trong CÙNG một browser context, `?net=local`): 16 kiểm tra PASS, không lỗi trang. Gồm: host và khách thấy tin của nhau có tên, HTML từ khách hiện đúng dạng chữ, spam chỉ tin đầu được gửi và khách thấy "Chậm lại", tin 201 ký tự bị từ chối, tin hệ thống, chấm báo khi ẩn, voice khoá đúng ở `?net=local`, giao diện 390 px, đổi tiếng Anh.
- Ảnh: `<thư mục làm việc>\shots\netchat\host-1280.png`, `guest-1280.png`, `guest-collapsed-1280.png`, `mobile-390.png`, `host-en-1280.png`.
