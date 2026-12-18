# Nhân vật giấy (agent heroes): tích hợp

File: `src/heroes.js` (mới), `test/heroes.html` (trang thử). Không sửa `world.js`, `main.js`, `models.js`, `races.js`.

## API
```js
import { makeHero, setHeroPaper, HERO_KEYS, RACES_EXTRA } from './heroes.js';

setHeroPaper(world.paper);                       // một lần (paper của World), hoặc truyền { paper } mỗi lần
const fig = makeHero('elf', '#4a8fa8');          // THREE.Group, chân ở y = 0, nhìn về -z, cao khoảng 2.6 đến 2.9
fig.userData.tick(dt, t);                        // gọi mỗi khung: thở, tà áo/đuôi đung đưa, đi bộ theo hop
fig.userData.hop(t01);                           // t01 0..1 trong một bước đi (nhảy + đung chân tay); null hoặc 1 để đứng
fig.userData.setFallen(true);                    // nằm xuống (đế vẫn nằm yên); false để đứng lại
```
- `HERO_KEYS` = `['hobbit','elf','dwarf','wizard','orc','foxkin','ravenkin','treefolk']`.
- `RACES_EXTRA` (3 tộc mới, có `vi`/`en` name/skill/desc, `color`, `effect`):
  - `foxkin` Tàn Vĩ Hồ Tộc, effect `trapImmune`
  - `ravenkin` Ô Nha Tộc, effect `riderImmune`
  - `treefolk` Tịch Căn Mộc Nhân, effect `gateBonus`
  Gameplay (agent `gameplay`) cần gắn 3 effect này vào luật, và thêm 3 tộc này vào `races.js` (RACES) nếu muốn chọn ở màn hình đầu.
- `makeHero` khác `models.makeHero` ở chỗ cần `paper`: `makeHero(key, color, { paper, pxPerUnit })`. Mặc định dùng paper đặt bởi `setHeroPaper`, thiếu cả hai thì ném lỗi rõ ràng.

## Cách gắn vào World (đề xuất, chưa sửa)
1. `World` constructor sau `this.paper = paperTextures(...)`: `setHeroPaper(this.paper)`.
2. `World.heroFigure(race, color, height)`: thay `modelsReady()`/`makeHero` của models bằng `makeHero(key, color)` (không cần kiểm tra mô hình .glb). Giữ `fitTop(obj, height)` để co về chiều cao quân cờ. `key` lấy từ `HERO_KEYS` (không có thì dùng `'hobbit'`, đã xử lý trong `makeHero`).
3. Trong vòng `movePawn` (hiện `pw.hop = (dt) => {...}`): gọi `pw.card.userData.hop?.(seg-progress t01)` mỗi khung khi đang bước, và `hop(null)` khi dừng. `animate` đã gọi `pw.card.userData.tick?.(dt, this.t)`, không cần đổi.
4. `World.markFallen(pid)`: `pw.card.userData.setFallen?.(true)` (và có thể ẩn bia mộ cũ nếu vẫn dùng).
5. Quân giữ nhẫn/nổi: không cần từ heroes.

## Chi tiết dựng (để sửa sau)
- Mỗi nhân vật 13 đến 16 thẻ giấy (`makeCard`, `back: 'mirror'` nên đọc được từ cả hai phía), mỗi thẻ ở độ sâu riêng (đuôi/cánh/áo choàng sau z<0, thân z 0, tay z 0.12 đến 0.2, đầu z 0.12 đến 0.3, tóc/mũ/râu z 0.14 đến 0.42). Dải tay, đuôi, cành dùng `strip()` (dải có độ rộng đổi).
- Pivot: `legL/legR/armL/armR` (quay quanh trục z, khớp ở đỉnh chi), `tails` (foxkin), `cape` (ravenkin). Hình con giữ toạ độ tuyệt đối trong pivot nên không lệch.
- Đế tròn: thẻ tròn bán kính 0.5 nằm ngang, màu `colorHex` (`discMesh`), gắn ở `root` nên không nghiêng khi ngã.
- Màu người chơi: đế, dải áo/khăn/băng tay (`colorHex`) ở mỗi tộc.
- Hoạt ảnh: nhún nhẹ khi đứng (0.012), nhảy khi bước (0.26 đỉnh), chân và tay đung ngược nhau.

## Đánh giá thật (ảnh đọc được, chụp ở camera 52 độ, cận cảnh 1 tộc/ảnh)
- Hobbit: TỐT. Đầu to, tóc xoăn, gilê màu người chơi, gậy đi đường.
- Elf: TẠM+. Tai nhọn, tóc bạc, dải trán màu người chơi đọc rõ; cung và áo choàng khó đọc ở khoảng cách game.
- Người Lùn: TẠM. Mũ sắt, râu đỏ, rìu nhận ra; nhưng thân dẹt thành thanh ngang, mặt nhỏ dưới mũ và râu.
- Pháp sư: TỐT. Mũ nhọn, gậy có quả cầu sáng, áo choàng; mặt nhỏ, râu trắng.
- Orc: TỐT. Da xanh, gậy gỗ lớn, vai thép; răng nanh nhỏ.
- Tàn Vĩ Hồ (foxkin): TẠM. Tai cáo, quạt, áo kem và cam nhận ra; NHƯỢC: các đuôi đọc như tay giơ lên. Cần đổi hướng đuôi để không giống cánh tay.
- Ô Nha (ravenkin): TỐT. Áo choàng màng lượn và mũ trùm đọc rất rõ, mỏ vàng, túi thư.
- Tịch Căn (treefolk): TỐT. Thân gỗ có vỏ, mắt hổ phách sáng, cành tay có lá, rễ làm chân.

## Hạn chế đã biết
- Ở khoảng cách 36 (trang thử, 1280x800) các nhân vật cao khoảng 45 đến 55 px. Quân cờ trong game dùng `fitTop` nên kích thước do `World` quyết định; cần kiểm lại khi gắn.
- Mặt nhân vật nhỏ (mắt chỉ vài pixel ở khoảng cách game); đây là điểm dễ cải thiện bằng cách phóng to đầu một chút.
- Không có sprite trong `code\assets\sprites\races` cho 3 tộc mới (chỉ có R-01, R-03, R-04, R-05, R-09, R-10, R-17, R-18, R-19, R-34). 3 tộc mới được dựng từ mô tả trong `Mo_ta_hinh_36_chung_toc.md` (R-20 Ô Nha, R-25 Tàn Vĩ Hồ, R-29 Tịch Căn Mộc Nhân). Đã xem các sprite R-10, R-18, R-19, R-34 để tham khảo dáng, không chép hình nào.
- Chưa kiểm tra trong game thật (chưa gắn vào World), chưa test với nhiều người chơi cùng lúc, chưa test hiệu năng với 6 người.
- Trang thử có một lỗi 404 khi tải trang (không ảnh hưởng hình; có lẽ favicon).

## Trang thử
- `http://127.0.0.1:8765/test/heroes.html` tham số: `?only=elf,foxkin` (chọn tộc), `?dist=36` (khoảng cách camera), `?pitch=52` (góc nhìn xuống), `?hop=0.3` (dừng giữa bước), `?fall=1` (nằm xuống), `?color=#c33a3a` (màu người chơi), `?cols=8`.
- Ảnh đã lưu ở `<thư mục làm việc>\shots\heroes\`: `r5-final-row.png` (cả 8 tộc), `close-<tộc>.png` (cận cảnh từng tộc), `r3-hop.png`, `r4-fallen.png`, `r5-close4.png`.
