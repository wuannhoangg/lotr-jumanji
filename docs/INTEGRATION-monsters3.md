# Tích hợp quái đợt 3 và hiệu ứng dựng dậy (agent monsters3)

## Đã làm
- `src/rise.js` (mới): `applyRise(world, h, opts)` và `riseUp(world, target, opts)`.
- `src/monsters3.js` (mới): 21 quái độc lạ, gồm nhiều vật thể sống (đèn lồng, tủ sách, chuông, ô, cối xay, quả cầu, mặt nạ, đàn, người tuyết, kéo, đồng hồ cát...).
- `test/creatures3.html` (mới): trang thử, dựng quái theo `?set=m3|m1|m2|boss`, có `?manual=1` và `window.__advance(giây)` để chụp từng khung.
- `src/heroes.js`: đổi đuôi cáo (`foxkin`) xuống sát đất. Kết quả chỉ tạm, xem MODEL-REVIEW.md.
- Chưa đổi `src/world.js`, `src/main.js`, `src/bestiary.js` (thuộc agent khác).

## API
```js
import { MONSTER3_KEYS, MONSTER3_INFO, buildMonster3 } from './monsters3.js';
import { applyRise, riseUp } from './rise.js';

const h = buildMonster3(world, 'lanternghost', k);   // hinge: h.group, h.set(p, delay), h.reset(p), h.update(dt), h.key
h.group.position.set(x, 0, z);
applyRise(world, h, { delay: 0.55 });                 // nằm bẹp -> dựng dậy kèm bụi, sột soạt, bịch, rung, nảy
await riseUp(world, h, { delay: 0.55, duration: 1.1 }); // cùng việc, trả về Promise khi xong
```
- `world` cần `card`, `cross` (như `World`). `world.sound` (`flap`, `step`) là tuỳ chọn; thiếu thì không có tiếng.
- `riseUp(world, obj3d, opts)` với đối tượng THREE.Object3D thường (không phải hinge): xoay từ nằm bẹp (~-88°) về đứng bằng rAF, có bụi và tiếng.
- `applyRise` gọi `h.reset(0)` nếu quái đang đứng, nên gọi khi quái còn ẩn. Sau đó gọi `h.set(1, delay)`.
- Hiệu ứng bọc `h.update` và chỉ đụng `h.pivot.rotation.z` (rung) và `h.pivot.position.y` (nảy), nên không đổi `h.group.position`. Tương thích với `buildMonster`, `buildMonster2`, `buildBoss` (bosses.js đã bọc `update` nên lớp này xếp chồng lên được).

## Cắm vào world.js (việc của agent cắm, không làm ở đây)
Trong `World._stageMonster`, thay:
```js
a.set(1, 0.55);
```
bằng:
```js
applyRise(this, a, { delay: 0.55 });   // import { applyRise } from './rise.js'
```
Áp dụng cho mọi quái và boss xuất hiện. Quái dựng từ `buildMonster*` / `buildBoss` đã nằm bẹp sẵn (`open: 0`), nên không cần reset thêm. Quái mới `buildMonster3` dùng cùng cách. Chọn quái cho ô: thêm các khoá của `MONSTER3_KEYS` vào bảng `SIGN_MON`, `TRAP_MON`, `PERIL_MON`, `DEADLY_MON` và `buildMonster3` trong nhánh `_stageMonster` (nhánh kiểm tra `MONSTER3_KEYS.includes(key)`, giống `MONSTER2_KEYS`).

## Kiểm chứng hiệu ứng
- Ảnh chuỗi khung: `<thư mục làm việc>\shots\monsters3\rise-m1-t0_35.png` (skeleton còn nằm bẹp), `rise-m1-t0_75.png` (skeleton đã đứng, yeti đứng trước).
- Số liệu: `window.__snd` ghi lại các lời gọi `flap` (rời đất) và `step` (chạm đất).
- Chưa kiểm trong game thật (chưa gắn vào `dive`).

## Đánh giá quái đợt 3 (xem cận cảnh ở `<thư mục làm việc>\shots\monsters3\`)
| key | đánh giá | ghi chú |
|---|---|---|
| lanternghost | tốt | đèn giấy, hai mắt sáng; tua đuôi nhỏ |
| bookbiter | tốt | gáy sách làm răng, dễ nhận |
| bellwalker | tạm | chuông đọc được, xa nhìn như cái nhà tam giác |
| umbrellawing | tốt | vòm tán có viền xếp nếp, cánh dơi |
| windmillrage | tốt | cánh đỏ, mặt giận |
| crystaleye | tốt | quả cầu có mắt và tia pha lê |
| floatmask | tạm | hai dải lụa giơ lên đọc như tay |
| iceunicorn | tạm | đọc được là kỳ lân; cảnh báo 3 mảnh rời, chân chưa nối |
| sandscorpion | tạm | đọc được bọ cạp; cảnh báo 4 mảnh rời |
| pianoplayer | tốt | phím đàn làm hàm răng |
| snowtri | tốt | ba đầu có khăn và mũ khác màu |
| seedgiant | tạm | mắt trong khe nứt đẹp; cảnh báo 3 mảnh rời |
| coalsmith | tạm | toàn màu đen, khó tách khỏi nền bóng |
| firejelly | tốt | chuông lửa, xúc tu sáng |
| embroidspider | tạm | khung thêu rõ; chân mảnh, 35 mảnh rời (cảnh báo) |
| whalecity | tốt | cá voi với thị trấn trên lưng |
| kitedragon | tạm | diều đọc được; 14 mảnh rời nhỏ (cảnh báo) |
| teapotbeast | tốt | vòi lưỡi đỏ, quai là tay |
| scissorbird | tạm | đọc là kéo; ở xa giống hai quả cầu trên chân |
| hourglassbeast | tốt | sau khi nối cổ, đọc đúng đồng hồ cát |
| lampeel | tốt | đèn trên cần đầu, răng lộ |

Cảnh báo "separate parts" của papercraft là mảnh bị bỏ khỏi viền cắt (chỉ giữ mảnh lớn nhất). Muốn hết thì chồng các chi tiết lên thân.

## Hạn chế đã biết
- Chưa dùng trong game thật, chưa kiểm va chạm camera ở ô sự kiện.
- Chưa có hoạt hình riêng cho các quái đợt 3 (cánh, bánh xe gió) ngoài hiệu ứng dựng dậy.
- Không chép ảnh tham khảo. Hình được dựng lại bằng code, tham khảo bố cục từ vài tấm sheet `M012-M023` của GameDev (chỉ xem, không sao chép).
