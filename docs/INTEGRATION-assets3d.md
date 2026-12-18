# Tích hợp mô hình 3D (agent assets3d)

## Đã làm
- `src/models.js`: nạp `.glb` (lotr-monopoly), đổi thành giấy cắt (MeshToonMaterial 3 bậc, kết cấu làm tròn 4 mức, hạt giấy, viền tối bằng vỏ lật mặt; hỗ trợ mô hình có xương; màu đỉnh giữ nguyên).
- `assets/models/`: 14 file `.glb` (chỉ những file được dùng).
- `vendor/three/addons/`: `loaders/GLTFLoader.js`, `utils/SkeletonUtils.js`, `utils/BufferGeometryUtils.js` (three r187, cùng `vendor/three`).
- `index.html`: đã thêm `"three/addons/": "./vendor/three/addons/"` vào importmap.
- `tools/build_single.mjs`: nhúng `.glb` base64 (`window.__GLB_EMBED__`) khi bundle có `src/models.js`; alias `three/addons/` và `papercraft/` qua plugin; thêm cờ `--entry <file>` và `--out <file>`.
- `test/models.html`: trang thử (`?view=row|close|front|creatures`, `&only=balrog,eagle`, `&spin=0`).
- `CREDITS.md`: ghi công 14 mô hình (CC-BY 3.0/4.0 và nguồn).

## API (`src/models.js`)
```js
import { preloadModels, makeHero, makeCreature, HERO, HERO_KEYS, CREATURE_KEYS, modelsReady } from './models.js';
await preloadModels((p, file) => {...});     // trả {loaded,total}; gọi 1 lần lúc vào game (trước khi tạo quân cờ)
makeHero('elf', '#d94f4f')                    // THREE.Group, chân y=0, nhìn về -z; có userData.hop(u) (u 0..1), userData.tick(dt)
makeCreature('eagle')                         // THREE.Group hoặc null (không có mô hình); có userData.tick(dt, t) (thở, lắc nhẹ, phát sáng cho 'eye')
```
- `raceKey` nhận `'hobbit' | 'elf' | 'dwarf' | 'wizard' | 'orc'` hoặc tên file `'hero_elf'` (để `races.js` đặt `model` theo tên file đều được). Không nhận dạng được thì rơi về hobbit.
- Chưa nạp xong thì `makeHero` trả tượng giấy đơn giản (thân trụ + đầu cầu), không lỗi; `makeCreature` trả `null`.
- Đế tròn màu người chơi nằm dưới mỗi tộc. Phần áo (`Cloth`, robe của pháp sư) nhuộm theo `colorHex`; tông da, tóc, vũ khí giữ nguyên.

### Chiều cao (đơn vị bàn cờ)
| Tộc | h | | Quái | h |
|---|---|---|---|---|
| hobbit | 1.35 | | balrog | 7.6 |
| elf | 1.7 | | dragon | 6.4 (theo cánh) |
| dwarf | 1.5 | | eagle | 4.6 (theo cánh) |
| wizard | 1.85 | | fellbeast | 7.0 (theo cánh) |
| orc | 1.75 | | gollum | 4.0 |
| | | | hawk | 4.2 (theo cánh) |
| | | | mumak | 5.6 |
| | | | nazgul | 6.2 |
| | | | orc | 5.2 |
| | | | eye | 6.0 |

Hobbit và dwarf thấp hơn 1.7 để dễ nhận tộc; đổi trong `HERO` ở `src/models.js` nếu muốn.

## Gắn vào `world.js` (chưa làm, agent `board` sở hữu file)
1. `setPlayers`: thay hình quân cờ cũ bằng mô hình. Mô hình đã có kích thước đúng nên **bỏ** `m.scale.setScalar(1.8)`:
```js
// trong setPlayers, thay 3 dòng dựng quân cờ bằng:
const m = this.makePawn(pl);            // nếu có
const g = new THREE.Group(); g.add(m); this.scene.add(g);
const o = { group: g, card: m, tile: pl.pos, hop: null };

// phương thức mới trong World:
makePawn(pl) {
  const hero = makeHero(pl.race || 'hobbit', pl.color);   // trả hình giấy đơn giản nếu chưa nạp
  if (hero) return hero;
  const [pts, paint] = PC.wanderer(pl.color);
  return this.cross(pts, paint, { seed: 300, angle: 80 });
}
```
2. `_frame` (sau dòng `for (const pw of this.pawns) if (pw.hop) pw.hop(dt);`): thêm
```js
for (const pw of this.pawns) pw.card.userData.tick?.(dt, this.t);
```
Quân cờ đã nhảy bằng `group.position.y` trong `movePawn`, nên không cần gọi `userData.hop`. Dòng `pw.card.rotation.y = ...` vẫn chạy được (xoay cả mô hình).

3. Quái trên sân khấu (`_creature(name, k)`): dùng mô hình nếu có, không thì giữ thủ tục cũ. Gợi ý ánh xạ (tên trong `pieces.js` → khoá `CREATURE_KEYS`):
```js
const CREATURE_OF = { eyeTower: 'eye', rider: 'nazgul', wraith: 'nazgul', flameDemon: 'balrog', orcs: 'orc', oliphaunt: 'mumak', doomMount: 'fellbeast', ravens: 'hawk', dragon: 'dragon', eagle: 'eagle' };
_creature(name, k) {
  const mdl = makeCreature(CREATURE_OF[name]);
  if (mdl) return mdl;                  // không cần papercraft card; đặt y=0 (đã chuẩn hoá)
  /* ...code cũ... */
}
```
Quái không có mô hình (web, wolf, storm, gnarl, tentacles, ring, marsh, troll) giữ hình cũ hoặc chờ agent `papermonsters`. Cơ chế `dive()` đặt `this.creature` và `h.set(...)` trên `hinge`: quái 3D không có `hinge`, nên khi gắn cần bỏ qua bước bật lên (`hinge`) của quái đó, hoặc thêm `group.scale` lúc vào sân khấu.

4. Gọi `preloadModels` một lần trước vào game (ví dụ trong `main.js` lúc khởi động, hiện chữ "đang nạp" bằng `onProgress`). `World` không cần biết.

## Kích thước
- `assets/models/*.glb`: 6.6 MB (14 file). Nặng nhất: `hero_wizard` 1.1 MB, `monster_balrog` 1.1 MB, `monster_hawk` 0.87 MB.
- `dist/paper-ring.html` với models: bản thử (bundle có `src/models.js` và entry thử) là **9.74 MB** (base64 cộng thêm khoảng 1/3). Bản game hiện tại 3.8 MB nên dự kiến khoảng **13 MB** khi đã gắn đủ. Nếu cần nhẹ hơn: giảm kích thước kết cấu của mô hình gốc (chưa làm, cần công cụ), hoặc bỏ mô hình không dùng.
- Cờ `build_single.mjs --no-solver` vẫn chạy như cũ. Cờ mới `--entry`/`--out` chỉ để thử, không ảnh hưởng `dist/paper-ring.html` mặc định.

## Kiểm tra đã làm
- Chụp `test/models.html` bằng Playwright, khoảng cách camera của game (dist 60, pitch 52°, fov 30): quái đọc được ngay (balrog, rồng, đại bàng, thú bay, gollum, diều hâu, voi ma mút, nazgûl, orc, con mắt). Tộc nhận ra bằng màu đế và dáng; khi gần thấy rõ viền và giấy.
- Bản một file (`build_single.mjs --entry`): nạp đủ 14 mô hình từ base64, không cần server.
- Bug đã sửa: `mumak` không có normal và dùng màu đỉnh (đen cả khối); viền dùng độ dày theo tỉ lệ thế giới của mesh (một số node glTF có scale riêng).

## Chưa làm / cần biết
- Chưa gắn vào `world.js` và `main.js` (đúng phân công).
- Hướng mặt: mặc định quay lưng về camera (`FACE = Math.PI` trong `src/models.js`, nhìn về -z theo hợp đồng). Đổi thành `0` nếu muốn mặt quay về camera.
- Quái dùng mô hình Tolkien (Balrog, Nazgûl, Gollum, Con Mắt, Chúa Nazgûl, v.v.) lấy đúng từ repo của chủ dự án. Quy ước "không đưa hình ảnh/nhân vật từ phim hay sách" ở CLAUDE.md có thể áp dụng cho các mô hình này; cần chủ dự án xác nhận.
- Không kiểm trên trình duyệt thật ở chế độ pawn đang nhảy/online; chưa đo khung hình với 5 người + 10 quái cùng lúc.
- `licenses/three-LICENSE.txt` đã được ghi đè bằng LICENSE của gói npm three@0.187.0 (cùng MIT).
