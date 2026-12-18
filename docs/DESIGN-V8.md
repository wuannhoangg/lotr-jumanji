# Thiết kế bản 8: nhánh rẽ, chủng tộc, hi sinh, quái 3D, phim giấy

Đọc `CLAUDE.md` trước (kiến trúc hiện tại). Mọi chữ hiển thị song ngữ `vi` + `en`. Không dùng ảnh, logo, lời thoại từ phim hay sách. Game chạy tĩnh (ES modules, không build step), server thử: `http://127.0.0.1:8765/` (đã chạy sẵn, thư mục gốc là thư mục dự án).

## Quy tắc làm việc chung cho mọi agent
- **Chỉ sửa file thuộc phần của mình** (bảng "Ai sở hữu file nào" dưới đây). Cần đổi file người khác thì ghi vào `docs/INTEGRATION-<tên>.md` đúng đoạn cần chèn, KHÔNG tự sửa.
- Sau khi xong: `node --check <file>` mọi file `.js` đã sửa; viết `docs/INTEGRATION-<tên>.md` (những gì đã làm, API, cách gọi, việc còn thiếu). Báo cáo cuối cùng ngắn (dưới 25 dòng), nói thẳng cái gì đã chạy thử, cái gì chưa.
- Không ghi file lớn lên ổ C: ngoài dự án. File tạm, ảnh chụp, bản tải về: `<thư mục làm việc>\tmp\<tên>\`. SSD C: gần đầy.
- Trình duyệt: Playwright MCP chỉ có MỘT trình duyệt dùng chung. Trước khi dùng phải giành khoá: `mkdir <thư mục làm việc>\locks\pw` (lệnh thất bại nghĩa là người khác đang dùng: `Start-Sleep 20` rồi thử lại). Dùng xong phải `Remove-Item <thư mục làm việc>\locks\pw`. Playwright chỉ ghi ảnh vào thư mục dự án (`.playwright-mcp\`), xong thì chuyển sang `<thư mục làm việc>\shots\<tên>\`. Đừng để khoá quá 10 phút.
- Cảnh báo "fromDrawing ... cut" trong console của papercraft là bình thường.
- Ghi công: thêm dòng vào `CREDITS.md` nếu dùng tài nguyên ngoài (chỉ agent `assets3d` sửa file này).

## Ai sở hữu file nào
| Agent | File |
|---|---|
| `board` | `src/board.js` (mới), `src/rules.js`, `src/story.js`, `src/world.js` |
| `gameplay` | `src/main.js`, `src/i18n.js`, `src/races.js` (mới), `src/autoplay.js`, `styles.css`, `RULES.md` |
| `assets3d` | `src/models.js` (mới), `assets/models/*`, `vendor/three/addons/*` (mới), `index.html` (chỉ dòng importmap), `tools/build_single.mjs`, `CREDITS.md` |
| `papermonsters` | `src/monsters.js` (mới), `src/pieces.js` (chỉ THÊM hàm mới ở cuối file) |
| `cinematic` | `src/cinematic.js` (mới) |

## 1. Bàn cờ dạng đồ thị có nhánh (agent `board`)

Hiện tại `pos` là chỉ số ô 0..47 trên một đường thẳng. Bản 8: **`pos` là id của nút** trong đồ thị. 8 chương, mỗi chương = **đầu** (3 ô, ô cuối là "ô rẽ") + **nhánh** (mỗi nhánh đúng 3 ô, 2 đến 4 nhánh) + **đuôi** (2 ô). Tức 8 ô cho đường chính + 3 ô cho mỗi nhánh. Chương 1 (Shire) chỉ có 2 nhánh (dạy chơi). Ô cuối cùng của chương 8 là `doom`. Mọi nhánh đều nối lại ở ô đầu của đuôi. Đường tới đích là đường dài nhất, nên cả bàn khoảng 64 ô chính.

### Loại nhánh (`lane.kind`)
| kind | ý nghĩa | gợi ý 3 ô |
|---|---|---|
| `safe` | đường dài an toàn, ít thưởng | `path trial path` |
| `boon` | có lợi: nghỉ ngơi, thưởng, Bóng Tối giảm | `haven boon path` |
| `peril` | có hại: bẫy, Nazgûl, nhiều thử thách, nhưng có thưởng "leap" cuối | `trap nazgul trial` |
| `deadly` | **tử**: ngắn gọn, thưởng lớn, có ô chết và cổng hi sinh | `trial deadly gate` |

Mỗi nhánh có tên và gợi ý bằng `vi`/`en` (ví dụ "Cầu Khazad-dûm"). Nhánh `deadly` nên có ở khoảng 4 trong 7 ô rẽ; ô rẽ chương 8 (Mordor) bắt buộc có một nhánh `deadly`.

### Loại ô mới (ngoài `start path trial nazgul trap peril haven doom`)
- `boon`: ô thưởng (rút ngẫu nhiên: +2 bước / Bóng Tối −1 / +1 thánh vật; người chơi chọn).
- `deadly`: "Tử Địa": hỏi 1 câu khó, phải đạt `rare` trở lên mới qua; trượt thì **ngã xuống** (`fallen`) trừ khi dùng thánh vật cứu.
- `gate`: "Cổng Hi Sinh": chọn (a) ở lại giữ cổng = ngã xuống, những người sống còn lại được chuyển ngay tới ô đầu đuôi và Bóng Tối −2; (b) liều trả lời 1 câu khó: đạt `rare` trở lên thì cả mình qua cổng (+1 thánh vật), trượt thì Bóng Tối +2 và lùi về ô rẽ.
- `fork` không phải loại ô: ô rẽ là ô cuối của đầu (loại `path` hoặc `trial` thường), có thêm biển chỉ đường.

### `src/board.js` (hợp đồng giao diện, agent `gameplay` dựa vào đây)
```js
export const NODES;   // mảng {id, type, chapter, order, lane:null|'safe'|'boon'|'peril'|'deadly', forkId:null|n, next:[id], prev:[id], x, z}
export const START = 0, LAST;            // LAST = id ô doom
export const FORKS;   // [{id, chapter, gate:id, join:id, lanes:[{key:'safe'|..., kind, nodes:[id,id,id], vi:{name,hint}, en:{name,hint}}]}]
export const typeAt = (id) => ..., chapterAt = (id) => ..., orderOf = (id) => ...;  // order = tiến độ dọc đường chính (nhánh dùng order của ô tương ứng)
export const nextOf = (id) => [...], prevOf = (id) => [...];
export const forkAt = (id) => FORKS entry nếu id là ô rẽ (gate), ngược lại null;
export const pos2d = (id) => ({x, z});   // vị trí trên bàn; nhánh lệch ngang theo dx*sin(pi*(t+1)/4), t=0..2; đường chính vẫn là tilePos cũ
export const TILE_COUNT_MAIN, TOTAL;     // số ô đường chính, tổng số nút
```
`story.js` giữ `CHAPTERS` nhưng thay `tiles` bằng `{head:'start path trial', fork:[{key,kind,types:'a b c',vi,en}...], tail:'path nazgul'}` (agent `board` quyết định chi tiết, giữ nguyên `vi/en name/text` của chương và bảng `DANGER`). `TILE_TYPES` cũ bị thay bằng `board.js`. Tên nhánh viết ngắn; chữ hay sẽ được trau chuốt sau.

### `src/rules.js` (hợp đồng)
```js
createGame({players:[{name,color,race}], challenge, seed}) -> st
 // st.players[i] = {id,name,color,race,pos:START,via:{},trapped:0,relics:0,depth:0,answers:0,fallen:false}
 // st.ring = {holder:pid|null, node:null}  // holder là người mang nhẫn; rơi thì holder=null, node=ô rơi
planRoll(st, pid, roll, laneKey) -> {from,to,path:[ids],note:null|'exact'|'rider',freedRider, needChoice:null|{forkId,options:[laneKey..]}, pickedRing:bool}
 // đi từng bước theo next; nếu băng qua ô rẽ mà chưa có laneKey thì trả needChoice và path rỗng. Vượt quá LAST: note 'exact', đứng yên.
planShift(st, pid, k) -> {from,to,path}      // k>0 tiến theo p.via (mặc định lane đầu 'safe'); k<0 lùi theo p.via, không bao giờ tới LAST
applyMove(st, pid, to, laneKey?)             // đặt pos, ghi p.via[forkId]=laneKey, st.revealed = max(order)+VIEW_AHEAD, nhặt nhẫn nếu path đi qua st.ring.node
fallPlayer(st, pid)                          // p.fallen=true; nếu đang giữ nhẫn thì nhẫn rơi tại p.pos; nếu mọi người đã ngã thì st.over={lose:true,all:true}
gateSacrifice(st, pid) -> {moves:[{pid,from,to,path}]}  // pid ngã; người sống khác về ô đầu đuôi (join) của ô rẽ chứa cổng; Bóng Tối −2; nhẫn: nếu pid giữ nhẫn thì trao cho người sống đứng gần nhất (holder đổi), không rơi
passRing(st, fromPid, toPid) ; ringCandidates(st, pid) -> [pid..] // người sống trong phạm vi |order chênh| <= 3
nextTurn(st)  // bỏ qua người đã ngã
occupied(st, node, exceptPid)  // chỉ tính người còn sống
placeRider, removeRider, riderTarget, addShadow, rollD8, rnd, GOOD, OUTCOME, SHADOW_MAX, VIEW_AHEAD  // giữ nguyên ý nghĩa (rider.tile là id nút)
```
`addShadow` vẫn thua khi đầy. Thắng khi **người giữ nhẫn** trả lời đúng ở ô `doom` (xem `gameplay`). Người khác tới `doom` thì chờ ở đó.

### `src/world.js` (hợp đồng)
- `tilePos(id)` dùng `pos2d(id)`; chỉ số ô trong `_tileCard`, `reveal(n)` (n = order), `setPlayers`, `movePawn(k, path)`, `dive(id, ...)`, `placeRider(target, id)` đều dùng id nút. Vẽ đủ ô của mọi nhánh khi chương được lộ ra; biển chỉ đường giấy ở ô rẽ (3 mũi tên hoặc số nhánh); mỗi loại nhánh có màu/ký hiệu khác trên mặt ô.
- Ô mới `boon`, `deadly`, `gate`: hình giấy trên ô (dùng hoặc thêm hình vào `pieces.js` thì báo `papermonsters`... KHÔNG: tự dựng hình đơn giản trong `world.js` bằng `makeCard` có sẵn).
- Phương thức mới: `world.makePawn(player)` (mặc định trả hình cũ, để sau này đổi sang mô hình người), `world.markFallen(pid)` (quân cờ thành bia mộ giấy nằm ngang, giữ nguyên vị trí), `world.setRing(pid|null, node)` (huy hiệu nhẫn nổi trên quân giữ nhẫn, hoặc nhẫn nằm tại ô rơi), `world.focusFork(forkId)` (camera lùi nhìn cả các nhánh).
- Hiệu năng: số ô tăng lên khoảng 2 lần, giữ khung hình ổn (dùng chung vật liệu, không tạo canvas mới cho từng ô nếu tránh được).

## 2. Chủng tộc và kỹ năng bị động (agent `gameplay`, file `src/races.js`)
5 chủng tộc, mỗi người chơi chọn ở màn hình bắt đầu (mặc định mỗi người một tộc khác nhau, được trùng khi cần). Kỹ năng đều **bị động**, đơn giản, không cần nút:

| key | vi | en | kỹ năng |
|---|---|---|---|
| `hobbit` | Người Hobbit | Hobbit | "Nhỏ bé": Bóng Tối sinh ra từ câu trả lời của chính bạn giảm 1 (tối thiểu 0). Nếu có Hobbit, người đó **mang nhẫn** lúc đầu. |
| `elf` | Người Elf | Elf | "Mắt Elf": trang trả lời hiện gợi ý chữ cái đầu và số chữ của một đáp án đúng hạng `schooler`/`rare` (chọn ngẫu nhiên). |
| `dwarf` | Người Lùn | Dwarf | "Da đá": lần đầu trong ván thất bại ở ô `deadly` thì **không ngã**, chỉ Bóng Tối +1. |
| `wizard` | Pháp sư | Wizard | "Ánh sáng": trả lời hạng `rare` trở lên thì Bóng Tối giảm thêm 1. |
| `orc` | Người Orc | Orc | "Sức trâu": mỗi lần tung xúc xắc được cộng 1 bước (trừ khi vượt ô cuối). |

`races.js` xuất `RACES` (key, vi/en: name, skill, desc, `model` = tên file mô hình trong `assets/models`, màu chủ đạo). Nếu không có Hobbit, người mang nhẫn là người chơi 0.

## 3. Hi sinh và người mang nhẫn (agent `gameplay`, trong `main.js`)
- Cả đội **thắng** khi người mang nhẫn trả lời đúng ở ô `doom` (mọi người cùng hưởng, điểm độ sâu vẫn tính riêng để xếp hạng). **Thua** khi Bóng Tối đầy hoặc mọi người đã ngã.
- Người đã ngã bị bỏ qua lượt, quân cờ thành bia mộ, vẫn không chiếm chỗ (không chặn ô). Trong câu "cả đội cùng trả lời" (peril) và "cứu bạn" (rescue), người đã ngã không tham gia.
- Nhẫn rơi khi người giữ ngã: một người còn sống phải đi tới ô đó (tự nhặt khi đi qua). Đây là cơ hội để hi sinh: hãy chọn ai đi nhánh tử.
- Đầu lượt, nếu người giữ nhẫn có đồng đội trong phạm vi 3 ô (`ringCandidates`): hỏi "Trao nhẫn cho ai?" (chọn "Giữ nhẫn" là mặc định).
- Trên HUD thẻ người chơi hiện chủng tộc, biểu tượng nhẫn, trạng thái ngã.
- Lúc chọn nhánh (`needChoice`) hiện thẻ lựa chọn: tên nhánh, gợi ý (ví dụ "Có lợi, đường dài", "Rất nguy hiểm, ngắn"), có nút xem. Bot tự chơi chọn ngẫu nhiên trong các nút.

## 4. Nhân vật và quái bằng mô hình 3D (agent `assets3d` và `papermonsters`)
Nguồn mô hình: `<thư mục làm việc>\ref\lotr-monopoly\public\models\*.glb` (repo của chủ dự án, `wuannhoangg/lotr-monopoly`; kiểm tra LICENSE/CREDITS.md của repo đó và ghi vào `CREDITS.md`). Tham khảo thêm `<thư mục làm việc>\ref\lotr-monopoly\src\world` để biết cách họ nạp, tỉ lệ và hoạt ảnh.

### `src/models.js` (agent `assets3d`)
```js
export async function preloadModels(onProgress)            // nạp trước các .glb cần cho 5 tộc + quái; trả về khi xong
export function makeHero(raceKey, colorHex) -> THREE.Group  // chân ở y=0, cao khoảng 1.7 đơn vị bàn cờ (ô rộng 3.4), nhìn về -z; có userData.hop(t) tuỳ chọn
export function makeCreature(key) -> THREE.Group | null      // cao 4 đến 8 đơn vị; null nếu không có; có userData.tick(dt, t) tuỳ chọn cho chuyển động; key: 'balrog','dragon','eagle','fellbeast','gollum','hawk','mumak','nazgul','orc','eye'
export const CREATURE_KEYS
```
Phải **trông như giấy**: đổi vật liệu sang `MeshToonMaterial` hoặc tương đương, ít màu phẳng, thêm viền tối mỏng (vỏ lật mặt), thêm kết cấu giấy từ `world.paper` hoặc nhiễu nhẹ. Cho phép tự lấy tông màu từ mô hình. Không nạp cả file gốc hơn 1 MB nếu giảm được (mô hình `hero_wizard` 1,1 MB, `monster_balrog` 1,0 MB: thử dùng nguyên, nếu quá nặng thì giữ nguyên nhưng ghi chú). Cần: bản `GLTFLoader` cùng phiên bản với `vendor/three` (kiểm `REVISION`), đặt ở `vendor/three/addons/` và thêm `"three/addons/": "./vendor/three/addons/"` vào importmap `index.html`; `tools/build_single.mjs` phải gói `.glb` dạng base64 (không để đường dẫn tương đối hỏng khi mở từ đĩa) và alias `three/addons/`. Dung lượng bản 1 file in vào `docs/INTEGRATION-assets3d.md`.

### `src/monsters.js` (agent `papermonsters`)
Quái bằng giấy dựng từ code, theo cách `src/pieces.js` làm (đọc `World._creature` trong `src/world.js` để khớp: quái được dựng bằng `hinge`, bật lên khi vào sân khấu). Tham khảo hình 2D: `<dự án Unity cũ>\ART_REQUESTS\inbox\F_monsters\*reference_sheet*.png` (tờ tham khảo nhiều quái) và `<dự án Unity cũ>\code\assets\sprites\monsters\M-0xx_*.png`. Đây là game của chính chủ dự án nên được tham khảo hình dáng, nhưng **không chép ảnh vào dự án**: dựng lại bằng đường nét và màu bằng code. Mục tiêu: **12 quái mới, đa dạng, ngoài Tolkien** (ví dụ: nấm độc, nhện hang, người tuyết, sói quỷ, bộ xương, bùn sống, rương nhái, dơi, rồng đất, thủy quái, hồn ma, người cây...). Tên khoá gợi ý (đặt đúng key này để main gắn được): `yeti`, `skeleton`, `mudgolem`, `mimic`, `batswarm`, `shroom`, `cavespider`, `waterbeast`, `ghost`, `treant`, `wargrider`, `drake`.
```js
export const MONSTER_KEYS = [...];
export const MONSTER_INFO = { key: { vi:'Tên', en:'Name', blurb_vi:'1 câu', blurb_en:'1 sentence' } };
export function buildMonster(world, key, k) -> cùng kiểu giá trị với các nhánh trong World._creature (một hinge có .group, .set(0..1, delay), .reset)
```
Mỗi quái cần: thân + mặt có biểu cảm rõ (mắt, miệng), 1 chi tiết nhận dạng, màu sống động hợp bảng màu giấy của game. Kiểm tra từng quái bằng trang thử `test/monsters.html` chụp ảnh (nạp three + papercraft qua importmap giống `index.html`), sửa tới khi nhìn nhận ra được.

## 5. Phim giấy 3D (agent `cinematic`)
Đoạn phim ngắn (6 đến 12 giây) **chỉ ở vài sự kiện đặc biệt**, bấm hoặc nhấn Space để bỏ qua, dựng trực tiếp bằng three.js (camera bay, giấy gập bật lên, phụ đề song ngữ, thanh đen điện ảnh), không dùng video file.
```js
export async function playCutscene(world, id, { lang = 'vi', names = {} } = {})   // trả về khi xong hoặc bị bỏ qua
export const CUTSCENES = ['intro','moria','ringfall','sacrifice','victory','defeat']
```
- `intro`: cuốn sách giấy mở ra, bàn cờ gập bật lên, nhóm nhỏ xuất hiện (phát lúc bắt đầu ván mới, sau đó game vào chương 1).
- `moria`: lần đầu vào chương 4: cánh cổng đá, bóng lửa to dần sau cây cầu hẹp.
- `ringfall`: người giữ nhẫn ngã: nhẫn giấy lăn trên mặt bàn (`names.who` là tên người).
- `sacrifice`: một người ở lại giữ cổng, cả nhóm đi qua, cánh cổng đóng (`names.who`).
- `victory`: nhẫn bay vào miệng núi lửa, trang sách bùng sáng.
- `defeat`: con mắt mở ra, bóng đen tràn qua trang giấy.
Chỉ dùng `world.scene`, `world.camera`, `world.renderer`, `world.paper`, `world.card()/cross()`, các hàm `pieces.js`, `models.js` nếu có (nạp bằng `import()` động, thiếu thì dùng hình giấy), và tự chèn DOM (thanh đen, phụ đề) + CSS bằng thẻ `<style>` do chính module chèn. Dựng cảnh ở xa (x = -420) rồi chuyển camera, khi xong khôi phục camera và dọn cảnh, không để lại vật nào trong scene. Không sửa `world.js`. Trang thử: `test/cinematic.html`.

## 6. Việc tôi (điều phối) làm sau khi các agent xong
Gắn `models.js`/`monsters.js`/`cinematic.js` vào `world.js` và `main.js`, đổi mặc định tiếng Anh sang krillion-dataset (CC-BY-4.0), chạy bot, chụp ảnh, sửa lỗi, gói zip.
