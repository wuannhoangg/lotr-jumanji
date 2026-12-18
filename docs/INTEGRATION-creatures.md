# Tích hợp quái giấy đợt 2 (agent creatures)

## Đã làm
- `src/monsters2.js` (mới): 17 quái giấy. 8 quái thay mô hình `.glb` cũ (`balrog, dragon, eagle, fellbeast, gollum, hawk, mumak, nazgul`), 8 quái mới cho vùng đất mới (`crystalcrab, sandworm, icewolf, jungleserpent, talisman, scarecrow, minotaur, skyjelly`), và `wargrider2` (bản làm lại của `wargrider`).
- `test/creatures.html`: trang thử (scene tối giản như `test/monsters.html`, không import `world.js`). Tham số: `?only=balrog,hawk`, `?cols=6&sp=12&dist=86`, `?pitch=52`.
- Ảnh chụp: `<thư mục làm việc>\shots\creatures\` (`grid_final.png` là lưới cả 17 con; `setA_v8.png` là 8 quái thay GLB; `setB_v9.png` là 8 quái mới và `wargrider2`; `closeA_v3.png`, `closeB_v6.png`, `closeC_v7.png` là cận cảnh các lần sửa).
- Không sửa `world.js`, `main.js`, `monsters.js`, `pieces.js`. Không chép ảnh tham khảo vào dự án, nên không cần ghi công trong `CREDITS.md`.

## API (`src/monsters2.js`)
```js
import { buildMonster2, MONSTER2_KEYS, MONSTER2_INFO } from './monsters2.js';
MONSTER2_KEYS                    // 17 khoá: balrog dragon eagle fellbeast gollum hawk mumak nazgul crystalcrab sandworm icewolf jungleserpent talisman scarecrow minotaur skyjelly wargrider2
MONSTER2_INFO[key]               // { vi, en, blurb_vi, blurb_en }
buildMonster2(world, key, k=0)   // -> hinge h: h.group (gốc tại 0,0,0), h.set(0..1, delay), h.reset(p), h.update(dt), h.key
```
`world` cần có `card(pts, paint, opts)` và `cross(pts, paint, opts)` (đúng như `World`). Quái nào không có cờ `flat` thì dùng `cross`. Không gọi `hinge()` thêm lần nữa, vì `buildMonster2` đã bọc sẵn.

## Kích thước (đơn vị bàn cờ, ước lượng từ đường bao cắt)
| key | rộng x cao | ghi chú |
|---|---|---|
| balrog | 7.4 x 7.9 | |
| dragon | 9.0 x 7.2 | nhìn nghiêng, cánh xoè |
| eagle | 6.0 x 4.5 | |
| fellbeast | 7.2 x 6.5 | |
| gollum | 2.8 x 5.0 | `scale: 1.2` trong bảng |
| hawk | 5.7 x 4.8 | nhìn nghiêng |
| mumak | 8.7 x 4.7 | nhìn nghiêng |
| nazgul | 3.8 x 7.1 | |
| crystalcrab | 6.2 x 4.0 | |
| sandworm | 5.2 x 6.8 | |
| icewolf | 7.0 x 4.6 | nhìn nghiêng |
| jungleserpent | 4.5 x 6.6 | |
| talisman | 3.0 x 5.6 | |
| scarecrow | 5.3 x 7.2 | |
| minotaur | 5.8 x 7.6 | |
| skyjelly | 4.7 x 5.5 | |
| wargrider2 | 7.3 x 6.7 | nhìn nghiêng, kỵ sĩ cưỡi sói |

Cao 4 đến 8 đơn vị, như 12 quái cũ.

## Cách gắn vào `World._creature` (agent `board`/`gameplay` sở hữu `world.js`, chưa sửa)
Giống hướng dẫn trong `docs/INTEGRATION-papermonsters.md`: trong `dive()` thay lời gọi `_creature` bằng
```js
const h = buildMonster2(this, cname, tile);   // cname là một trong MONSTER2_KEYS
h.group.position.set(-2.6, 0, -1.6);
h.group.rotation.y = 0.3;
h.set(1, 0.55);
this.stageItems.add(h.group); this.stageHinges.push(h);
```
Gợi ý ánh xạ theo vùng đất (để `world.js`/`biomes.js` chọn): `balrog`, `fellbeast`, `nazgul` hợp với hầm và núi lửa; `dragon`, `eagle`, `hawk` với đỉnh gió; `mumak`, `scarecrow`, `talisman`, `wargrider2` với đồng cỏ và rừng vàng; `crystalcrab`, `sandworm`, `icewolf`, `skyjelly` với hang tinh thể, sa mạc thuỷ tinh, núi tuyết và đảo trời; `jungleserpent`, `minotaur`, `gollum` với rừng rậm và mỏ hầm.

## Đánh giá (thật, nhìn ảnh chụp ở góc xiên 52 độ)
- Tốt: `balrog` (quỷ đen bờm lửa, roi, đọc được ngay), `dragon` (nhìn nghiêng, cánh màng, cổ cong), `fellbeast` (cánh da dơi đỏ, hàm nanh), `nazgul` (áo đen rách, vương miện bạc, mắt lam, gươm), `sandworm` (miệng tròn răng nhọn, thân đốt), `jungleserpent` (mang rắn có mắt vằn), `talisman` (lá bùa giấy, con dấu đỏ, mắt lam), `scarecrow` (mũ rơm, bao vải, mắt chữ X, quạ đậu vai), `minotaur` (đầu bò sừng cong, rìu).
- Tạm: `eagle` (đọc được là chim nhưng đầu và mỏ còn nhỏ), `hawk` (nhìn nghiêng, đọc được là chim săn), `mumak` (đọc được là voi, thân hơi hộp, chân mảnh), `gollum` (nhỏ, đọc được, cần đứng cạnh người để thấy kích cỡ), `icewolf` (đọc được là sói, chân mảnh), `crystalcrab` (mai pha lê đọc được, nhưng nhỏ và dẹt trong khung), `skyjelly` (đọc được là sứa, xúc tu còn giống chân nhện), `wargrider2` (kỵ sĩ và sói sẫm màu, dễ nhầm với nền khi xa).
- Yếu: không có quái nào yếu rõ rệt. Điểm yếu chung: các quái nhìn nghiêng được dựng phẳng (`flat`) để tránh bóng đôi của thập giấy, nên không có khối từ phía bên.

## Kỹ thuật đã sửa trong quá trình làm
- Mọi nét cắt phải chồng lên thân. `fromDrawing` bỏ phần nhỏ không nối được (chẳng hạn sừng, cổ, đuôi, bờm bị bỏ khi tách rời). Đã kiểm bằng script chạy trong trang thử (bắt cảnh báo của `fromDrawing`): các cảnh báo "separate parts" còn lại chỉ dưới 2% diện tích (`minotaur`, 5 mảnh; `skyjelly` 15% là phần xúc tu sát chuông, không ảnh hưởng hình nhìn thấy).
- Cảnh báo "runs off its box" ở đáy (chân chạm y = 0) là vô hại: phần dưới được kẹp về y = 0. `piece()` thêm 1 đơn vị ngang và 0.5 đơn vị đứng cho hộp cắt để phần trên và hai bên không bị cắt.

## Còn thiếu / chưa kiểm
- Chưa gắn vào `world.js`, chưa chạy trong bàn cờ thật (không sửa file của agent khác).
- Chưa kiểm hoạt hình: `buildMonster2` chỉ có hinge bật lên, không có dao động riêng (cánh, xúc tu, nhíp). Nếu cần, thêm `h.group.userData.tick` như `heroes.js`.
- Chưa so sánh với mô hình GLB cũ ở cùng cỡ trong game. Các quái GLB cũ không còn được dùng khi gắn xong (`src/models.js` có thể bỏ `makeCreature`).
- Trang thử có một lỗi 404 của tài nguyên (chưa xác minh là favicon), không ảnh hưởng hình.
