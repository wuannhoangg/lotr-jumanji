# Thiết kế bản 8, đợt 4: mỗi ván một khác, kho quái theo vùng, quái dựng đứng dậy, kiểm thử và văn phong

Đọc kèm `CLAUDE.md`, `docs/DESIGN-V8.md` (quy tắc chung), `DESIGN-V8B.md` (module giấy), `DESIGN-V8C.md` (cây quyết định), các `docs/INTEGRATION-*.md`. Nhiều agent làm CÙNG LÚC trong cùng thư mục: chỉ sửa file mình sở hữu; với file dùng chung chỉ dùng sửa cục bộ (Edit từng đoạn nhỏ, đọc lại file ngay trước khi sửa, không ghi đè cả file), và ghi mọi thay đổi vào `docs/CHANGES-<agent>.md`.

## Yêu cầu của chủ dự án (nguyên ý)
1. Mỗi ván chơi phải khác nhau để chơi lại nhiều lần. Có 12 vùng đất (`src/biomes.js`: hills, oldwood, windpeak, mine, goldriver, fen, glass, ice, coast, jungle, sky, volcano). Mỗi ván mới lấy ngẫu nhiên **từ 5 đến 12 vùng** để làm hành trình (thứ tự cũng có thể xáo, nhưng vùng đầu hiền và vùng cuối là núi lửa hoặc vùng có boss cuối).
2. Mỗi vùng có **kho quái riêng** (nhiều quái khác nhau). Mỗi ván, mỗi vùng bốc ngẫu nhiên một số quái từ kho đó. Quyết định cách bốc: bốc cố định đầu ván (hạt giống `seed` lưu trong `st`, để lưu ván/online giống nhau) HOẶC bốc khi người chơi bước vào sự kiện; ưu tiên cách thứ nhất cho phần cấu trúc (vùng, nhánh, kho đã bốc) và cách thứ hai cho quái cụ thể ở mỗi ô sự kiện (bốc từ kho đã bốc, không lặp con vừa gặp, dùng bộ sinh số ngẫu nhiên có hạt giống nên host quyết định và máy khách giống hệt).
3. **Tác động của mỗi quái phải khác nhau**, không chỉ khác hình. Mỗi quái có một hiệu ứng luật riêng (đẩy lùi, bỏ lượt, cướp nhẫn, đổi chỗ, kéo đồng đội tới, nhiễm độc nhiều lượt, câu hỏi khó hơn nhưng thưởng lớn, giới hạn thời gian, phục kích thêm câu, ...). Bảng hiệu ứng và kho quái thiết kế sẵn ở `<thư mục làm việc>\out\bestiary_design.json` (do agy tạo; nếu chưa có hoặc hỏng thì tự thiết kế 16 hiệu ứng khác nhau).
4. **Mọi quái đều có hiệu ứng nằm bẹp dưới đất rồi dựng đứng dậy** (như con quái xương). Hiệu ứng làm một lần, dùng chung (`src/rise.js`).
5. Hình quái mới độc lạ hơn (agent `monsters3`).

## Ai làm gì
| Agent | Sở hữu | Việc |
|---|---|---|
| `monsters3` | `src/monsters3.js`, `src/rise.js`, `test/creatures3.html`; được sửa `src/heroes.js`, `src/monsters.js`, `src/monsters2.js`, `src/bosses.js` | Rà soát toàn bộ mô hình giấy, sửa bản yếu; thêm quái độc lạ mới (tham khảo ảnh GameDev); hiệu ứng `riseUp` |
| `variety` | `src/bestiary.js` (mới), `src/board.js`, `src/rules.js`, `src/story.js`, `tools/test_board.mjs`, `tools/test_rules.mjs`; phần gắn vào `src/main.js` và `src/world.js` (chờ `gameplay3` xong, xem file tiến độ) | Chọn vùng theo ván, kho quái, hiệu ứng quái, hạt giống |
| `humanizer` | chỉ chữ hiển thị (xem dưới) | Viết lại văn phong cốt truyện và lời thoại |
| `qa-*` (đợt sau) | báo cáo + sửa lỗi nhỏ | Kiểm thử bằng trình duyệt, chụp ảnh |

## `src/rise.js` (do `monsters3` viết, `variety` cắm)
```js
export function riseUp(world, group, { duration = 1.1, delay = 0, dust = true, sound = true } = {}) -> Promise   // group ban đầu nằm bẹp trên mặt đất (xoay ngửa ~ -88° quanh trục x, thấp xuống, hơi nghiêng), rồi dựng đứng dậy có nảy nhẹ khi chạm, rung nhẹ, bụi giấy và tiếng sột soạt; không đổi API của các buildMonster/buildBoss
export function applyRise(world, hinge, opts)  // tiện ích bọc cho hinge đã có (nếu hinge đã tự bật thì bổ sung giai đoạn nằm bẹp trước)
```
Tham khảo cách quái xương (`skeleton` trong `src/monsters.js`) đang làm. `world.dive`/sân khấu dựng quái phải gọi `riseUp` cho MỌI quái (kể cả boss) ở lần xuất hiện.

## `src/bestiary.js` (do `variety` viết)
```js
export const EFFECTS = { id: { vi, en, descVi, descEn, apply(ctx) } };       // ctx = {st, pid, players, ok, rng, move, shadow, ...} do rules.js cung cấp
export const POOLS = { biomeKey: { normal: [{monster, role, effect, introVi, introEn, hintVi, hintEn}], bosses: [{...}] } };
export function pickRegions(seed, {min = 5, max = 12}) -> [biomeKey...]    // số vùng ngẫu nhiên 5..12 (phân bố đều theo số vùng), vùng đầu 'hills' hoặc vùng hiền, vùng cuối vùng có boss cuối (volcano ưu tiên)
export function drawMonsters(seed, regionKey, count) -> [entry...]           // bốc từ kho, không trùng liên tiếp
export function rngFrom(seed, salt) -> () => number                          // mulberry32
```
Bàn cờ phải dựng được theo danh sách vùng bất kỳ (`buildBoard(regionKeys, seed)`): `board.js` hiện dựng cố định 10 vùng ở mức module; chuyển thành hàm dựng theo `regionKeys` + `seed` (mỗi vùng chọn một cây nhánh ngẫu nhiên từ vài mẫu cây theo biome, vẫn thoả quy tắc bất đối xứng trong `DESIGN-V8C.md`: chia dần, nhánh khác độ dài, chia 3 ít hơn chia 2, chỉ gộp ở cuối, deadly kết thúc bằng gate). `st.seed`, `st.regions` lưu trong trạng thái và save/online. Các hằng module cũ (`NODES`, `REGIONS`...) chuyển thành truy cập qua đối tượng bàn cờ hiện hành (giữ tên hàm cũ nếu có thể bằng cách `setBoard(b)` rồi các hàm đọc từ bàn hiện hành; không làm vỡ `world.js`/`main.js`/`autoplay.js`/test).
Bàn cờ lớn hơn thì trận có thể dài: số lượt trung bình hiện khoảng 65; chấp nhận 5 vùng ≈ 35 lượt tới 12 vùng ≈ 90 lượt, nhưng ghi lại số đo.

## Văn phong (agent `humanizer`)
Dùng skill `humanizer` (bắt lỗi giọng AI) và `viet-humanize` (tiếng Việt). Phạm vi chữ hiển thị cho người chơi, cả vi lẫn en: `src/story.js` (lời dẫn chương, thẻ nguy hiểm), `src/i18n.js` (giao diện, thông điệp), phụ đề trong `src/cinematic.js`, mô tả/tên trong `src/biomes.js`, `src/races.js`, `src/heroes.js` (RACES_EXTRA), `src/bosses.js` (BOSS_INFO), `src/monsters.js`, `src/monsters2.js` (INFO), `src/monsters3.js` (khi có), `<thư mục làm việc>\out\bestiary_design.json` và `src/bestiary.js` (lời dẫn quái, khi có), `RULES.md`, `README.md`. KHÔNG đụng: khoá/id, tên hàm, placeholder (`{n}`, `${...}`), logic, kho câu hỏi `src/data/*`. Giọng: ấm, kể chuyện kiểu truyện giấy cổ tích, câu ngắn dài đan xen, cụ thể không sáo, không lặp mẫu, có chút hài hước nhẹ, không khẩu hiệu. Không chép lời thoại hay tên riêng từ phim/sách.

## Kiểm thử (đợt sau, swarm `qa-*`)
Mỗi agent dùng trình duyệt thật (Playwright MCP khi cần tương tác, giữ khoá `<thư mục làm việc>\locks\pw` bằng `mkdir`, trả lại bằng `Remove-Item`; hoặc `tools/shot.mjs` và script `playwright-core` riêng ở `<thư mục làm việc>/tmp/pw`), chụp ảnh MỌI thứ kiểm được vào `<thư mục làm việc>\shots\qa\<agent>\`, ghi báo cáo `docs/QA-<agent>.md` (đã kiểm gì, đường dẫn ảnh, lỗi thấy, lỗi đã sửa, lỗi chưa sửa). Chủ điều phối sẽ xem ảnh để xác nhận.
