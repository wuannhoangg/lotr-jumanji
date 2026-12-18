# Tích hợp vùng đất (agent `biomes`)

File: `src/biomes.js` (mới), trang thử `test/biomes.html`. Ảnh chụp: `<thư mục làm việc>\shots\biomes\` (từng vùng `<khoá>.png` và `sheet.png` ghép 12 vùng).
Chưa sửa `src/world.js`, `src/main.js`, `src/story.js`.

## API (đã kiểm bằng trang thử, không lỗi trang)

```js
export const BIOMES            // 12 vùng: { key, vi:{name,desc}, en:{name,desc}, ground:{base,path,accents,paint}, sky, fog, light:{intensity,color}, dress:[{piece,weight,scaleRange,offset}] }
export const BIOME_KEYS        // ['hills','oldwood','windpeak','mine','goldriver','fen','glass','ice','coast','jungle','sky','volcano']
export const BIOME_PIECES      // { khoá: { flat: bool, make(): [outline, paint, holes?] } }  (hình cắt cache lần đầu)
export function pickDress(biome, rnd)                       // chọn một mục dress theo trọng số
export function paintBiomeGround(g, biome, x0, y0, w, h, rnd) // vẽ nền một band vào canvas nền của world
export function buildDressPiece(world, key, rnd, {at, yaw, scale, seed, size}) // -> hinge (group đã ẩn)
export function pickBiomes(rnd, n)                          // n vùng khác nhau, theo hạt giống
```

Ghi chú khác với bản hợp đồng cũ trong `DESIGN-V8B.md`: `BIOME_PIECES` không nhận `world`; `buildDressPiece` nhận `world` và tự gọi `world.card` / `world.cross` (cùng tham số như `_buildChapter`: `flat` dùng `card` với `back:'kraft'`, còn lại dùng `cross` với `angle:70`). `story` không là trường riêng: `vi.desc` và `en.desc` là 2 câu gợi ý chương.

Hệ toạ độ nền: `g` đã biến đổi như `_buildGround` (1 đơn vị = 1 đơn vị bàn, `y = -z`, y tăng về phía xa). `paintBiomeGround` tự `translate`, `clip` và đổ màu `base` trước khi gọi `paint`.

## Cách cắm vào world.js

1. **Chọn vùng cho ván.** Ví dụ `const biomes = pickBiomes(rng(seed), CH)` trong `constructor` (8 chương, CH = 8; 12 vùng nên mỗi ván khác nhau). Giữ `biomes` trên `this` để `_buildGround`, `_buildChapter`, `_buildFog` dùng chung.
2. **`_buildGround()`**: thay vòng `GROUND[ci]` bằng
   `paintBiomeGround(g, biomes[ci], -W/2, toY(za), W, za - zb + 0.05, R)` cho từng ci. Bỏ dải gradient giữa chương (hoặc vẽ thêm một dải hẹp 5 đơn vị bằng màu trung bình hai vùng). Giữ nguyên phần vệt đường `NODES`, sông/dung nham cũ nếu muốn (chúng vẽ sau nền).
3. **`_buildChapter(ci)`**: thay `DRESS[key]` bằng `biomes[ci].dress`. Mỗi cảnh vật: `const d = pickDress(biome, R)`, rồi `const h = buildDressPiece(this, d.piece, R, {at, yaw, scale})` với `at` lấy từ `offset` (|x| trong `[d.offset[0], d.offset[1]]`, dấu ngẫu nhiên) và `scale` trong `d.scaleRange`. Sau đó: `this.scene.add(h.group)`, `this.dressing.push({h, group:h.group, tile, x})`, `this.hinges.push(h)`. Bỏ các nhánh `big` và `flat` theo `PC.*` (không còn dùng cho vùng mới). Số cảnh vật mỗi chương: 24 đến 30 (trang thử dùng 26), để đạt mật độ "dày, chunky" của skill papercraft.
4. **`_buildFog()`**: `fog` của vùng chương đang lộ (thay `'#e4e0d8'`); tấm sương dùng `biome.fog`, mây giữ nguyên. Khi lộ chương mới (`reveal`), `this.scene.background = new THREE.Color(biome.sky)` và `lights.key.color.set(biome.light.color)`, `key.intensity` nhân `biome.light.intensity`.
5. **Lời dẫn chương**: `CHAPTERS[ci]` đổi thành `biomes[ci].vi.desc` / `.en.desc` (agent `gameplay`/`story` quyết định chỗ hiển thị).
6. **Dọn**: `DRESS`, `GROUND`, `OLD`/`PC` dùng cho cảnh vật chương có thể xoá sau khi cắm xong. `PC.doomMount` (núi lửa cuối đường) có thể thay bằng `BIOME_PIECES.obsidianSpire` hoặc giữ nguyên.

Kiểm nhanh sau khi cắm: `window.__game` mở `/?auto`, chụp hai chương khác vùng (`dive`/`reveal`) bằng `tools/shot.mjs`; mỗi cảnh vật phải có `h.group` trong `scene` (không có lỗi `thiếu hình`).

## Trang thử
- `test/biomes.html?b=<khoá>` một vùng; `?all=1` nhiều vùng nối nhau (chỉ để kiểm chuyển tiếp, không dùng làm ảnh tổng hợp vì camera không đủ rộng).
- Camera như game: fov 30, cách 60, nghiêng 52 độ, nhìn dọc đường về -z. Không có PaperPost (hậu kỳ), không có tile thật.
- Debug: `window.__errs` (lỗi dựng từng cảnh vật), `window.__biomes.BIOME_PIECES`.

## Đánh giá từng vùng (ảnh thử, camera game)

| Vùng | Đánh giá | Ghi chú |
|---|---|---|
| 1 hills (Đồi xanh làng nhỏ) | Tốt | Nhà tròn, cối xay, hàng rào, cây táo đọc ngay được. Hoa đồi còn nhỏ |
| 2 oldwood (Rừng già) | Tạm | Nền rừng đúng; cây cổ thụ đọc như dù (tán mỏng); nấm và dương xỉ rõ |
| 3 windpeak (Đỉnh gió) | Tạm | Nền đá và cờ cầu nguyện ổn; `windTree` đọc như chong chóng lá (yếu) |
| 4 mine (Mỏ hầm sâu) | Tốt | Hang đá, xe goòng, tinh thể tím và xanh, khung gỗ có đèn; nền tối nhất |
| 5 goldriver (Rừng vàng bên sông) | Tốt | Sông lượn và bọt sóng rõ; liễu vàng đọc hơi giống dù (tạm) |
| 6 fen (Đầm lầy nhà sàn) | Tốt | Nhà sàn đẹp nhất trong bộ; vũng nước và lá súng; đèn ma trơi nhỏ |
| 7 glass (Sa mạc thuỷ tinh) | Tốt | Sóng cát hồng, mảnh thuỷ tinh, cung đá chôn, vũng gương |
| 8 ice (Núi băng) | Tốt | Thông tuyết, băng vụn, lều tuyết, núi phủ tuyết; nền trắng hơi trống (tạm) |
| 9 coast (Bờ biển tàn tích) | Tốt | Biển và bọt mép bờ (sau khi sửa), cọ, tàu đắm; tàu đắm và san hô tạm |
| 10 jungle (Rừng rậm) | Tạm | Nền xanh dày đúng; cây đa (`banyan`) đọc như bông cải (yếu); đền đá rõ |
| 11 sky (Đảo trời) | Tốt | Đảo lơ lửng, mây, vòng đá phát sáng; nền mây là điểm mạnh |
| 12 volcano (Núi lửa) | Tốt | Khe dung nham, lò rèn có lửa, tháp obsidian; nền tối và đúng màu |

Yếu cần làm lại sau: `banyan` (jungle), `windTree` (windpeak), tán `goldWillow` và `giantOak` (đọc như dù). Chưa làm: cao nguyên cỏ (danh sách gốc có 13 vùng, bản này dùng 12: bỏ cao nguyên vì trùng với đồi xanh; thêm được sau bằng một mục trong `BIOMES`).

## Còn thiếu
- Sương chân trời là một tấm phẳng có mép thẳng, chưa có mép răng cưa như `_buildFog` (cần cắm cùng world).
- Nền chưa có chuyển màu giữa hai vùng (chỉ có band phẳng).
- Chưa kiểm trong game thật (chỉ trang thử), chưa có ảnh chương nối chương.
