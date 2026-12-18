# Tích hợp quái giấy (agent papermonsters)

## Đã làm
- `src/monsters.js` (mới): 12 quái giấy `yeti, skeleton, mudgolem, mimic, batswarm, shroom, cavespider, waterbeast, ghost, treant, wargrider, drake`.
- `src/pieces.js`: không sửa (mọi hình quái nằm trong `monsters.js`, dùng cùng API papercraft).
- `world.js`, `main.js`: không sửa.
- `test/monsters.html`: trang thử (scene tối giản, không import `world.js` để không dính lỗi `story.js` đang sửa).
- Ảnh chụp: `<thư mục làm việc>\shots\monsters\` (shot_v1, shot_a, shot_b, shot_c, shot_full).

## API
```js
import { buildMonster, MONSTER_KEYS, MONSTER_INFO } from './monsters.js';
MONSTER_KEYS                    // 12 khoá, đúng tên hợp đồng
MONSTER_INFO[key]               // { vi, en, blurb_vi, blurb_en }
buildMonster(world, key, k=0)   // -> hinge h: h.group (gốc tại 0,0,0), h.set(0..1, delay), h.reset(p), h.update(dt), h.key
```
`world` chỉ cần có `card(pts, paint, opts)` và `cross(pts, paint, opts)` (đúng như `World`). `k` là hạt giống nếp giấy.

## Cách gắn vào `World._creature` (world.js)
Hiện tại `_creature(name, k)` trả về mesh, và `dive` bọc bằng hinge. Với quái mới, thay đoạn gọi `_creature` trong `dive` bằng:
```js
// trong dive(), thay: const m = this._creature(cname, tile); m.scale.setScalar(...); const h = hinge(m, {...}); h.update(0); h.set(1, 0.55); ...
const h = buildMonster(this, cname, tile);          // cname là một trong MONSTER_KEYS
h.group.position.set(-2.6, 0, -1.6);
h.group.rotation.y = 0.3;
h.group.scale.setScalar(1.0);                        // quái đã cao 4-6 đơn vị; _creature cũ dùng 1.45
h.set(1, 0.55);
this.stageItems.add(h.group); this.stageHinges.push(h);
```
Ghi chú: `buildMonster` đã tự bọc hinge, nên KHÔNG gọi `hinge(...)` lần nữa. Bỏ `h.update(0)` nếu không cần, vì `buildMonster` đã gọi một lần.

Để dùng quái trong `main.js`/`world.js` chọn quái theo ô, đặt bảng ánh xạ (ví dụ): `forest:'treant'`, `moria:'mudgolem'`, `mordor:'drake'`... (tuỳ chương; ghi vào `CREATURE`/`PERIL`/`TRAP` của `world.js`).

## Kích thước và kiểu (để chọn chỗ dùng)
| key | rộng x cao (đơn vị) | kiểu | ghi chú |
|---|---|---|---|
| yeti | 5.0 x 5.8 | thẻ phẳng | |
| skeleton | 3.6 x 6.3 | thẻ phẳng | kiếm gỉ |
| mudgolem | 5.8 x 6.0 | thẻ phẳng | |
| mimic | 4.2 x 4.4 | thẻ phẳng | |
| batswarm | 5.4 x 3.5 (scale 1.3) | thẻ phẳng | đàn dơi |
| shroom | 4.5 x 5.2 | thẻ phẳng | |
| cavespider | 7.2 x 3.4 | thẻ phẳng | |
| waterbeast | 4.8 x 5.4 | thập giấy | nổi từ nước |
| ghost | 5.4 x 5.7 | thẻ phẳng | |
| treant | 7.4 x 6.5 | thẻ phẳng | |
| wargrider | 6.4 x 5.8 | thập giấy | kỵ sói |
| drake | 7.0 x 5.2 | thập giấy | rồng nhỏ |

## Đánh giá (thật, nhìn ảnh chụp)
- Tốt: yeti, mimic, shroom, ghost, treant, drake, skeleton.
- Tạm: mudgolem (khối nặng, mặt đọc được nhưng thân hơi giống gấu gỗ), cavespider (đọc được là nhện, chân mảnh), waterbeast (rắn đọc được nhưng cuộn dưới thân hơi to), batswarm (nhỏ ở khoảng cách xa).
- Yếu: wargrider. Kỵ sĩ nhỏ so với sói, nhìn từ xa dễ thành cái cột; cây giáo gần như không thấy. Nên làm lại: tăng cỡ người cưỡi, đổi sang sói sáng hơn.

## Hạn chế đã biết
- Cảnh báo "fromDrawing ... cut" hoặc "separate parts" có thể xuất hiện: đã sửa hết cảnh báo "cut" (hộp đủ lớn); còn cảnh báo "N separate parts" cho cavespider, treant, wargrider là các chi tiết rời vẫn được giữ như đã cắt, không làm mất hình chính.
- `test/monsters.html` dựng scene riêng. Nếu chủ dự án muốn xem trong đúng bàn cờ, dùng `?only=` trong trang chơi sau khi gắn.
- Chưa kiểm trong game thật (chưa gắn vào `dive`).
- Không chép ảnh tham khảo vào dự án: hình được dựng lại bằng code. Không cần ghi công trong `CREDITS.md` cho quái này.
