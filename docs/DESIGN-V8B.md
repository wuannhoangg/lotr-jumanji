# Thiết kế bản 8, đợt 2: nhân vật giấy, boss, quái, vùng đất, chat/voice, cây quyết định

Đọc `docs/DESIGN-V8.md` (quy tắc làm việc chung, vẫn áp dụng) và `CLAUDE.md` trước. Đợt này thay thế các mô hình `.glb` (từ lotr-monopoly) bằng **hình giấy dựng bằng code papercraft**, thêm nhiều chủng tộc/quái/boss/vùng đất hơn (không bó vào Tolkien, được sáng tạo), thêm chat + voice, và đổi bàn cờ thành cây quyết định (đợt sau).

## Skill papercraft (BẮT BUỘC đọc trước khi dựng bất kỳ hình nào)
Repo `xikhar/papercraft` đã clone ở `<thư mục làm việc>\ref\papercraft`. Đọc `skills\papercraft\SKILL.md`, rồi các tài liệu liên quan trong `skills\papercraft\references\`: `look.md` (diện mạo giấy), `structures.md`, `procedural-art.md`, `three-js.md`, `mechanisms.md`, `palettes.md`, `gallery.md`, `worlds.md` (đọc lướt cái nào hợp việc của bạn). Thư viện đã vendor trong dự án: `vendor/papercraft/lib/*` (paperkit-2d, paperkit-3d, paper-motion, paper-sound); xem `src/pieces.js` và `src/monsters.js` để biết cách dự án này đã dùng (`makeCard`/`crossCard`, `hinge`, `P.gradient`, `P.marks`...). Hình phải có **chất giấy cắt**: nhiều lớp phẳng ở các độ sâu khác nhau (thân, tay, chân, mũ, phụ kiện), viền cắt, bóng đổ, bảng màu bột/giấy thủ công, không phải mô hình khối trơn.

## Nguồn tham khảo hình dáng (chỉ nhìn, KHÔNG chép ảnh, dựng lại bằng đường nét/màu trong code)
Game riêng của chủ dự án: `<dự án Unity cũ>` (Unity, tên "Vực Tàn Nguyệt").
- 36 chủng tộc: `Mo_ta_hinh_36_chung_toc.md` (mô tả, bảng màu, dấu hiệu bắt buộc từng tộc).
- Ảnh: `code\assets` (sprite, tìm thư mục tộc/nhân vật bằng Glob), `pics\boss`, `pics\monster`, `ART_REQUESTS\inbox\B_boss_lairs`, `ART_REQUESTS\inbox\F_monsters\*reference_sheet*.png`, `code\assets\sprites\monsters\M-0xx_*.png`, `ref_UI_UX\internet_asset`, `work\ext\packs`. Dùng công cụ Read xem ảnh. Nhiều tệp lớn: đừng đọc cả loạt, chọn lọc.
Phải có khác biệt rõ giữa các tộc/quái/boss, nhận ra được từ camera game (cao, nhìn xiên 52 độ, quân cờ chiếm khoảng 60 đến 90 px).

## Cách chụp ảnh kiểm tra (KHÔNG dùng Playwright MCP, KHÔNG cần khoá)
`node tools/shot.mjs <url> <out.png> [--w 1280] [--h 800] [--wait 3000] [--js "async()=>{...}"] [--frames N --interval ms]`: mỗi lần chạy mở Chrome riêng, an toàn khi nhiều agent chạy cùng lúc. Lưu ảnh vào `<thư mục làm việc>\shots\<tên-agent>\`, rồi dùng Read xem lại ảnh và sửa tới khi đạt (dự kiến nhiều vòng; chụp từ góc camera thật: nhìn xiên khoảng 52 độ từ trên cao, không chụp thẳng từ trên xuống). Server: `http://127.0.0.1:8765/` (gốc là thư mục dự án). Trang thử riêng ở `test/<tên>.html` dựng scene tối giản (copy khung từ `test/monsters.html`: importmap giống `index.html`, ánh sáng giấy như game). KHÔNG import `src/world.js`/`src/main.js` trong trang thử của bạn (người khác đang sửa). Trình duyệt giữ bản cũ nên thêm `?v=<số>`.

## Ai làm gì (mỗi agent chỉ sửa file của mình)
| Agent | File sở hữu | Nhiệm vụ |
|---|---|---|
| `heroes` | `src/heroes.js` (mới), `test/heroes.html` | Nhân vật giấy cho 8 chủng tộc |
| `bosses` | `src/bosses.js` (mới), `test/bosses.html` | 10 boss giấy |
| `creatures` | `src/monsters2.js` (mới), `test/creatures.html` | Quái giấy thay 8 mô hình GLB + 8 quái mới cho vùng đất mới |
| `biomes` | `src/biomes.js` (mới), `test/biomes.html` | 12 vùng đất (nền, cảnh vật giấy, màu sương/trời) |
| `netchat` | `src/chat.js` (mới), `src/voice.js` (mới), `src/net.js`, `test/chat.html` | Chat chữ và voice cho chơi online |

Mọi agent: ghi `docs/INTEGRATION-<tên>.md` (API, cách gắn, đánh giá thật từng món: tốt/tạm/yếu, ảnh ở đâu).

## Hợp đồng từng module

### `src/heroes.js` (`heroes`)
```js
export const HERO_KEYS = ['hobbit','elf','dwarf','wizard','orc', ...3 tộc mới];
export function makeHero(raceKey, colorHex) -> THREE.Group   // CÙNG API với models.makeHero: chân ở y=0, nhìn về -z, cao khoảng 2.6 đơn vị, có đế tròn màu người chơi,
                                                              // userData.tick(dt,t) (nhún nhẹ/gió thổi áo), userData.hop(t01) (nhảy khi bước), userData.setFallen?(bool) tuỳ chọn
export const RACES_EXTRA = [ { key, vi:{name,skill,desc}, en:{name,skill,desc}, color:'#hex', effect:'<id hiệu ứng>' } ]  // 3 tộc mới
```
Hình: con rối giấy nhiều lớp (đầu, thân, hai tay, hai chân/váy, mũ/tóc, đồ cầm tay), mỗi tộc có dáng và phụ kiện nhận ra ngay (Hobbit nhỏ chân to; Elf cao tai nhọn áo choàng dài; Người Lùn thấp ngang râu to mũ sắt; Pháp sư mũ nhọn gậy phát sáng; Orc to vai da xanh xám răng nanh). 3 tộc mới chọn từ danh sách 36 tộc của GameDev, khác hẳn nhau về dáng. `effect` chọn một trong các hiệu ứng bị động sau (agent `gameplay` sẽ cài sau): `relicStart` (bắt đầu có 1 thánh vật), `riderImmune` (không bị Nazgûl/rider chặn), `gateBonus` (hi sinh ở cổng thì Bóng Tối giảm thêm 1 cho cả đội), `trapImmune` (không bị bẫy giữ lại), `rerollChapter` (mỗi chương được tung lại xúc xắc 1 lần), `shadowGuard2` (Bóng Tối từ câu trả lời của bạn giảm 1 nếu ≥ 2).

### `src/bosses.js` (`bosses`)
```js
export const BOSS_KEYS = [...10 khoá...];
export const BOSS_INFO = { key: { vi:{name,title,blurb}, en:{name,title,blurb}, biome:'<khoá vùng đất gợi ý>' } };
export function buildBoss(world, key) -> hinge   // kiểu giá trị như buildMonster trong src/monsters.js, nhưng to hơn (cao 9 đến 14 đơn vị), nhiều lớp, có hoạt hình (thở, mắt phát sáng, cánh/đuôi/xúc tu lay), bật lên bằng hinge
```
10 boss đa dạng (không phải 10 con rồng): ví dụ trùm lửa, nữ hoàng nhện, pháp sư xương, thủy quái khổng lồ, người đá cổ, cự thú băng, trùm rừng nấm, quỷ sa mạc, kẻ cầm gương, đầu bếp ma... lấy cảm hứng từ ảnh boss của GameDev. Mỗi boss phải là thứ khiến người chơi "ồ" khi bật lên.

### `src/monsters2.js` (`creatures`)
```js
export const MONSTER2_KEYS; export const MONSTER2_INFO = { key:{vi,en,blurb_vi,blurb_en} };
export function buildMonster2(world, key, k) -> hinge   // cùng kiểu với buildMonster trong src/monsters.js
```
16 quái: 8 quái giấy thay mô hình GLB, ĐÚNG các key: `balrog` (quỷ lửa khổng lồ), `dragon`, `eagle`, `fellbeast` (thú cưỡi có cánh của bóng ma), `gollum` (sinh vật nhỏ xanh xao), `hawk`, `mumak` (voi khổng lồ), `nazgul` (kỵ sĩ đen áo choàng); cộng 8 quái mới cho các vùng đất mới (ví dụ cua pha lê, giun cát, sói băng, rắn rừng, lá bùa ma, bù nhìn, ngưu đầu nhân giấy, sứa trời...). Dễ nhận ra, khác với 12 quái đã có trong `src/monsters.js` (yeti, skeleton, mudgolem, mimic, batswarm, shroom, cavespider, waterbeast, ghost, treant, wargrider, drake). Đồng thời sửa `wargrider` yếu: tạo bản làm lại `wargrider2` trong `monsters2.js`.

### `src/biomes.js` (`biomes`)
Cách `src/world.js` dựng vùng đất hiện nay: đọc `_buildGround`, `_buildChapter`, `DRESS`, `GROUND`, `_buildFog`. Bạn KHÔNG sửa world.js; hãy tạo module cắm vào được:
```js
export const BIOMES = [ { key, vi:{name,desc}, en:{name,desc},
  ground: { base:'#hex', path:'#hex', accents:['#..'], paint:(g /*CanvasRenderingContext2D*/, w, h, rnd) => void },  // vẽ nền vùng
  sky:'#hex', fog:'#hex', light:{ intensity, color },
  dress: [ { piece:'<khoá>', weight, scaleRange:[a,b], offset:[min,max] } ] } ];       // danh sách cảnh vật
export const BIOME_PIECES = { khoá: (world) => [outline, paint] hoặc hàm dựng hinge, ... }   // hình giấy mới của riêng bạn
export function buildDressPiece(world, pieceKey, rnd) -> hinge/group                      // hàm dựng mà world.js sẽ gọi
```
12 vùng đất, đa dạng và **không bám sát Tolkien**: Đồi xanh/làng nhỏ, rừng già, đỉnh gió + tàn tích, mỏ hầm sâu (hang, tinh thể), rừng vàng + sông, đồng cỏ cao nguyên, đầm lầy, sa mạc thuỷ tinh (từ GameDev), núi tuyết + băng, bờ biển + tàn tích chìm, rừng rậm nhiệt đới, đảo trời lơ lửng, núi lửa. Mỗi vùng ít nhất 4 loại cảnh vật giấy riêng (cây, đá, nhà, vật thể lạ). Tên hiển thị vi/en. Đặt `story` gợi ý 2 câu mô tả vùng (vi/en) để đợt sau dùng làm lời dẫn chương.

### `src/chat.js`, `src/voice.js`, `src/net.js` (`netchat`)
Tham khảo cách `lotr-monopoly` làm voice/chat: `<thư mục làm việc>\ref\lotr-monopoly\src\net` và `...\src\components`/`ui` (tìm bằng Grep "voice", "chat", "getUserMedia", "peer.call"). Port sang JS thuần (dự án này không có React/TS).
```js
// chat.js
export function initChat({ send, onMessage, myName }) -> { open(), close(), add(from, text, kind), el }   // hộp chat nổi, phím Enter gửi, tin hệ thống, chống spam (1 tin / 400 ms), tối đa 200 ký tự, cuộn tự động, nút ẩn/hiện, hiện chấm báo tin mới, KHÔNG dùng innerHTML với chữ lấy từ mạng
// voice.js
export function initVoice(net) -> { start(), stop(), setMuted(bool), onState(cb), supported }          // nút micro bật/tắt (mặc định tắt mic, hỏi quyền khi bật), mỗi người nghe mọi người (mesh qua PeerJS call hoặc cách lotr-monopoly dùng), chỉ báo ai đang nói
```
`net.js`: thêm kiểu tin `chat` (`{t:'chat', text}` máy khách → host; host kiểm tra chuỗi ≤ 200, gắn tên người gửi, phát lại `{t:'chat', from, text}` cho tất cả) và các tiện ích voice cần (ví dụ lộ `room.peer`/danh sách id). Giữ tương thích với `?net=local` (BroadcastChannel) cho chat; voice chỉ hoạt động với PeerJS thật, ghi rõ chưa kiểm được. Trang thử `test/chat.html` mô phỏng 2 phía bằng `?net=local`. Danh sách đúng các dòng cần chèn vào `main.js` (hostMessage, UI) ghi vào `docs/INTEGRATION-netchat.md`, KHÔNG tự sửa `main.js`.

## Đợt 3 (sau khi các agent ở trên xong): ghi chú để định hướng
- Bàn cờ thành **cây quyết định**: mỗi vùng chia nhánh dần dần, nhánh dài ngắn không đối xứng, có chỗ chia 2 và chỗ chia 3, nhánh con chia tiếp, **mọi nhánh chỉ gộp lại ở cuối vùng**; mỗi nhánh là đường riêng đủ xa nhau để người chơi không thấy nhau; mười vùng đất khác nhau.
- Gắn nhân vật giấy, boss, quái, vùng đất, chat/voice vào game; bỏ `.glb`.
