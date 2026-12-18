# Thiết kế bản 8, đợt 3: bàn cờ cây quyết định + gắn mọi thứ vào game

Đọc `docs/DESIGN-V8.md` (quy tắc chung, luật nhẫn/hi sinh/chủng tộc), `docs/DESIGN-V8B.md` (nhân vật giấy, boss, quái, vùng đất, chat/voice), `CLAUDE.md`, và tài liệu bàn giao `docs/INTEGRATION-*.md` (board, gameplay, final, heroes, bosses, creatures, biomes, netchat...). Bàn cờ hiện tại (đợt 1): mỗi chương có MỘT ô rẽ, 2 đến 4 nhánh đều 3 ô rồi nhập lại ngay (`src/board.js`, `FORKS`). Chủ dự án muốn khác hẳn:

## Yêu cầu của chủ dự án (nguyên ý)
- Nhánh phải **dài và là đường riêng thật sự**, tách ra rồi chỉ **gộp lại ở cuối vùng**, không phải tách một chút rồi nhập ngay.
- Các nhánh **không đối xứng**: không phải ô 1 là chia trái phải luôn; ví dụ tới ô 10 mới chia; có khúc chia làm 3 đường nhưng ít hơn khúc chia làm 2; giống **cây quyết định**, chia dần dần, nhánh con lại chia tiếp, cuối cùng toàn bộ gộp về một.
- Có những khúc **người chơi không nhìn thấy nhau**, mỗi người đi hành trình riêng; vẫn trò chuyện được bằng chat và voice (agent `netchat` đã làm `src/chat.js`, `src/voice.js`).
- Khung cảnh **đa dạng nhiều vùng đất** (không cần bám Tolkien); `src/biomes.js` (12 vùng).
- Nhân vật là **con rối giấy** (`src/heroes.js`), quái và boss bằng giấy (`src/monsters.js`, `src/monsters2.js`, `src/bosses.js`), bỏ mô hình `.glb`.

## 1. Cấu trúc cây quyết định (agent `board2`: `src/board.js`, `src/story.js`, `src/rules.js`, `src/world.js`)

10 vùng (mỗi vùng = một biome trong `biomes.js`; bảng gán vùng ↔ biome do bạn chọn cho hợp, giữ hành trình bắt đầu hiền lành và kết thúc ở núi lửa). Mỗi vùng được mô tả bằng một cây trong `story.js`:
```js
// segment: { len: số ô (>=2), kind: 'path'|'safe'|'boon'|'peril'|'deadly', types?: 'chuỗi loại ô tuỳ chọn', vi:{name,hint}, en:{name,hint}, then: [segment, ...] }
tree: { len: 3, kind:'path', then: [                                   // đoạn gốc 3 ô, rồi chia 2
  { len: 7, kind:'safe',  vi:{...}, en:{...}, then:[ { len:3, kind:'safe', then:[] }, { len:4, kind:'boon', then:[] } ] },   // nhánh dài, chia tiếp muộn
  { len: 4, kind:'peril', ..., then:[ { len:2, kind:'deadly' }, { len:5, kind:'peril' }, { len:3, kind:'boon' } ] }         // chia 3
] }
tail: 'path nazgul'    // 2 ô sau ô gộp
```
Quy tắc bắt buộc:
- Đoạn gốc ≥ 2 ô trước lần chia đầu tiên; ô chia (nút có nhiều `next`) có thể nằm ở bất kỳ đâu (không cố định cuối đầu).
- **Không đối xứng**: độ dài các nhánh anh em khác nhau (chênh ≥ 2 ô), chia 3 chỉ ở ≤ 1 chỗ mỗi vùng (còn lại chia 2), độ sâu cây tối đa 3 tầng, mỗi vùng 3 đến 6 "lá" (đường kết thúc).
- Nhánh dài thường an toàn hoặc có lợi, nhánh ngắn thường nguy hiểm/tử (tiến nhanh, thưởng lớn, rủi ro lớn). Mỗi vùng có ít nhất 1 nhánh `peril` hoặc `deadly` và 1 nhánh `safe` hoặc `boon`; tổng cả game có đủ 4 loại và ≥ 5 nhánh `deadly`, mỗi nhánh deadly kết thúc bằng ô `gate`.
- **Tất cả lá nối vào MỘT ô gộp** (`join`) ở cuối vùng, kèm đoạn đuôi 2 ô. Nhánh ngắn nối vào ô gộp bằng đoạn đường vẽ liền (đường đi nhanh hơn: tính là 1 bước), nhánh dài thì đi hết đường.
- Độ dài toàn bộ: đường ngắn nhất khoảng 8 đến 10 ô mỗi vùng, đường dài nhất khoảng 14 đến 18 ô.
- Vùng đầu (Đồi Xanh) đơn giản (1 lần chia 2, nhánh ngắn). Vùng cuối có boss.

### Bố cục trên bàn (world.js + board.js `pos2d`)
- Mỗi đoạn là một con đường riêng: các đoạn con rẽ ngang ra xa đoạn cha (cách nhau ≥ 18 đơn vị theo trục x, để camera bám người chơi KHÔNG thấy lối khác), đường cong mượt (Bezier/spline), nhánh cùng cha lệch về hai phía khác nhau và độ lệch khác nhau (bất đối xứng, dùng seed cố định theo vùng).
- Tới cuối vùng các đường uốn lại và gộp ở ô gộp. Đường vẽ liên tục từ lá ngắn tới ô gộp (thấy được là đường tắt).
- `reveal` theo VÙNG: khi bất kỳ người chơi vào vùng thì dựng cả vùng (mọi lối). Sương mù và cảnh vật theo biome (`biomes.js`); mỗi lối có thể thêm một chút biểu hiện riêng (màu ô theo `kind` như hiện nay).
- Camera bám người chơi đang đến lượt, ôm vừa 8 đến 10 ô phía trước trên lối của họ. Tại nút chia (`focusFork`) lùi lại cho thấy các lối con.
- Quân của người ở lối khác chỉ hiện khi cùng khung nhìn (tự nhiên do khoảng cách).
- Dựng ô và cảnh vật tiết kiệm: số nút có thể lên 200+; dùng chung vật liệu/hình, dựng theo vùng khi vào vùng, dispose vùng đã qua xa nếu cần.

### `src/board.js` (API; giữ tên cũ khi có thể)
```js
export const NODES;     // {id, type, region, lane, kind, next:[id], prev:[id], seg, idxInSeg, ...}
export const REGIONS;   // [{key, biome, joinId, startId, nodes:[id], segs:[...]}]
export const START, LAST;
export const typeAt, regionAt (thay chapterAt), nextOf, prevOf;
export const forkAt = (id) => null | { id, options: [{ key, nextId, kind, vi:{name,hint}, en:{name,hint}, len }] };  // nút có > 1 next (bất kỳ nút nào)
export const distToEnd = (id) => số ô còn lại theo đường NGẮN nhất tới LAST (BFS);  // thay cho `order` khi so "ai dẫn đầu"
export const pos2d;     // vị trí xz mỗi nút
```
`rules.js`: `planRoll` giữ ý cũ (dừng cần chọn ở nút chia bất kỳ: `needChoice:{nodeId, options}`), `p.via` lưu lựa chọn theo `nodeId`. `riderTarget` chọn "người dẫn đầu" bằng `distToEnd` nhỏ nhất. `gateSacrifice(st,pid)`: người ở cổng ngã; **mọi người sống khác còn ở trong cùng vùng mà chưa qua ô gộp** (kể cả ở lối khác) được chuyển tới ô gộp, Bóng Tối −2 (hiệu ứng `gateBonus` của tộc nào có thì −1 thêm). Giữ test `tools/test_board.mjs`, `tools/test_rules.mjs` (cập nhật: mô phỏng ≥ 1000 ván, mọi ván xong, không treo, kiểm tra các quy tắc cây ở trên).

## 2. Gắn mọi thứ vào game (agent `gameplay2`: `src/main.js`, `src/i18n.js`, `src/races.js`, `src/autoplay.js`, `styles.css`, `index.html`, `tools/build_single.mjs`, `RULES.md`, CLAUDE.md, TODO.md, CREDITS.md) — làm SAU `board2`
- Thích ứng `main.js` với API cây (chọn lối ở mọi nút chia, hiện tên lối + gợi ý + độ dài + mức nguy hiểm; chương → vùng `regionAt`; số vùng 10; lời dẫn vùng từ `biomes.js`/`story.js`).
- Nhân vật giấy: `world.makePawn` dùng `heroes.makeHero`; 8 chủng tộc, 3 tộc mới có hiệu ứng (`effect`) cài đặt thật trong main.js; chọn tộc ở màn hình bắt đầu.
- Quái, boss: ánh xạ rõ ràng (ô trial/peril/trap/deadly/gate/boss vùng cuối) sang quái giấy (`monsters.js`, `monsters2.js`) và boss (`bosses.js`); mỗi vùng có boss ở ô `deadly` cuối nhánh hoặc ô vùng cuối; hiện tên + mô tả.
- Vùng đất: `world.js` (đã sửa bởi `board2`) cắm `biomes.js` (nền, cảnh vật, sương, trời theo vùng). `board2` làm phần này luôn nếu thời gian cho phép; nếu chưa xong thì `gameplay2` làm nốt.
- Chat + voice: cắm `chat.js`/`voice.js` theo `docs/INTEGRATION-netchat.md`.
- Bỏ hoàn toàn `.glb` khỏi bản phát hành (`assets/models`, `src/models.js`, `vendor/three/addons`, tham chiếu trong build/index) sau khi nhân vật/quái giấy thay xong; chuyển chúng sang `<thư mục làm việc>\ref\old_glb\`.
- Kiểm thử đầy đủ như yêu cầu trong `docs/INTEGRATION-final.md` (bot nhiều cấu hình, các luật chưa kiểm, ảnh, FPS, bản 1 file).
