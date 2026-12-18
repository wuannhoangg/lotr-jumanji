# Tích hợp boss giấy (agent `bosses`)

## Đã làm
- `src/bosses.js`: 10 boss giấy, dựng bằng papercraft (`P2.drawnPiece` + `world.card`), mỗi boss 4 đến 6 thẻ giấy ở các độ sâu khác nhau (z âm = sau, dương = trước), tay/đuôi/tơ có trục xoay riêng.
- `test/bosses.html`: trang thử (importmap giống `index.html`, không import `world.js`/`main.js`).
- Ảnh: `E:\paperring\shots\bosses\` (`grid-final.png` là toàn bộ 10 boss, `f4-*.png` là cận cảnh từng boss, góc 52 độ).

## API (đúng hợp đồng `DESIGN-V8B.md`)
```js
import { BOSS_KEYS, BOSS_INFO, buildBoss } from './src/bosses.js';
// BOSS_KEYS: rootking, brineemperor, shadowmother, mirrorqueen, spiderqueen,
//            frosttitan, idolcolossus, magmaking, gatelord, eyeofnight
// BOSS_INFO[key] = { vi:{name,title,blurb}, en:{name,title,blurb}, biome }
const h = buildBoss(world, 'magmaking', k);  // hinge: h.group, h.set(1, delay), h.reset(0), h.update(dt)
```
- Cách gắn giống `buildMonster`: thêm `h.group` vào scene, đẩy `h` vào `world.hinges` hoặc `stageHinges`, đặt `h.group.position`. Boss cao khoảng 9 đến 14 đơn vị (`size` của hinge: 1.0 đến 1.8).
- `world.card(pts, paint, {back:'mirror', seed})` là lời gọi duy nhất tới World. Không cần `world.cross`.
- Hoạt hình nằm trong `h.update` (đã bọc): thở, lay tay/đuôi/tơ bằng `rotation.z` nhỏ (không co giãn), mắt và lõi phát sáng qua `mesh.userData.setGlow(v)` (v khoảng 0.6 đến 1.5; ban ngày nên để thấp hơn ban đêm, World có thể gọi lại `setGlow` theo tâm trạng).
- `biome` là khoá gợi ý theo `DESIGN-V8B.md`: `forest`, `coast`, `marsh`, `glass`, `jungle`, `snow`, `plateau`, `volcano`, `peaks`, `sky`. Chưa đối chiếu với `src/biomes.js` (agent `biomes` chưa xong lúc tôi làm); đổi khoá nếu cần.

## Ghi chú kỹ thuật
- `fromDrawing` giữ mảnh liên thông lớn nhất, nên mỗi thẻ được vẽ liên thông (các phần rời là thẻ riêng).
- Kích thước thẻ: `res` 36 px mỗi đơn vị; boss nặng nhất khoảng 14 x 13 đơn vị. Chưa đo thời gian in (`printCard`) khi dựng cả 10 boss trong game: nên đo khi gắn vào (đề xuất: dựng lười, chỉ khi boss xuất hiện).
- Test chạy headless nên frame rất chậm: `?pre=300` chạy trước 5 giây mô phỏng để chụp đã bật lên xong.
- Không chép ảnh tham khảo vào dự án (chỉ xem `C:\Users\admin\HCMUT\GameDev\pics\boss`, `ART_REQUESTS\inbox\B_boss_lairs`). Không sửa `CREDITS.md` (chỉ `assets3d` sửa file đó).
- Cảnh báo "fromDrawing ... cut" là cảnh báo bình thường của papercraft; nếu thấy, box `half`/`h` của thẻ đó nhỏ hơn hình vẽ.
- Lỗi 404 trong console của trang thử là `favicon.ico`, không ảnh hưởng.

## Đánh giá thật (xem trong trang thử, góc 52 độ, chưa thấy trong game)
| Boss | Đánh giá | Ghi chú |
|---|---|---|
| rootking (Vô Danh Căn Vương) | tốt | Lõi hổ phách, mắt sáng, tán cành; rễ chân còn nhỏ |
| brineemperor (Hải Đế) | tốt | Cua + boong tàu có chuông; đuôi bị tay kìm che phần lớn |
| shadowmother (Mẹ Trăm Bóng) | tạm | Đọc được (sen, tổ ong, đầu trẻ phía sau) nhưng thân và tóc còn phẳng |
| mirrorqueen (Nữ Hoàng Gương Vỡ) | tốt | Bốn khung gương vàng rõ, mặt và vương miện đọc được |
| spiderqueen (Nữ Hoàng Nhện) | tạm | Tám chân và bụng ngọc tốt; đầu nhỏ; có một mảng sáng nhạt bên phải chưa rõ nguyên nhân |
| frosttitan (Người Băng Cổ Đại) | tạm | Nhận ra ngay; một chân bị che |
| idolcolossus (Thần Tượng Nứt) | tạm | Đầu, vết nứt và mắt hổ phách tốt; thân áo còn hình hộp |
| magmaking (Vua Dung Nham) | tốt | Đen bazan + cam dung nham, nhận ra ngay |
| gatelord (Vua Cổng Đóng) | tạm | Cổng vàng và mũ có khe đỏ tốt; thân còn hình hộp |
| eyeofnight (Mắt Cuối Đêm) | tốt | Mắt và mi chớp rõ, tơ tím rủ đọc được |

Tổng: 4 tốt, 6 tạm, 0 yếu. Đã kiểm: dựng và bật lên đúng cho cả 10, không lỗi trang (chỉ 404 favicon), hoạt hình chạy. Chưa kiểm: trong game thật (camera, ánh sáng ngày/đêm, hiệu năng khi nhiều boss).

## Việc còn lại
- Gắn vào `world.js`/`main.js` (agent `gameplay`/điều phối): dùng `buildBoss` khi có trận boss.
- Đo thời gian dựng một boss (`printCard` nhiều lớp) và cache theo khoá nếu cần.
- Đối chiếu `biome` với `src/biomes.js`.
- Ba boss "tạm" đáng làm tiếp nếu có thời gian: `shadowmother` (thân và tóc), `idolcolossus` và `gatelord` (thân hộp), `spiderqueen` (đầu và mảng sáng).
