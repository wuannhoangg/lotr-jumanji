# Bản 13: tỉ lệ thử thách, 10 minigame hành động mới, Sức mạnh vào gameplay

Hợp đồng chung cho các subagent. Mỗi agent chỉ sửa file mình sở hữu (bảng ở §6). Không đọc lại toàn bộ `main.js`; dùng Grep có giới hạn.

## 1. Tỉ lệ câu hỏi : minigame ≈ 4 : 6

`eventMode()` trong `main.js` hiện chia 30% chỉ câu hỏi / 30% chỉ thử thách giấy / 40% cho người chơi chọn. Đổi thành **30% câu hỏi / 50% minigame / 20% cho chọn** (người chọn tự do nên kỳ vọng 40 : 60). Vẫn dùng `eventRng`, không đụng `R.rnd(st)`. Tử Địa, Kỵ sĩ đen, Núi Lửa, Thưởng giữ nguyên.
`autoplay.js` ghi thêm `__metrics.mix = {quiz, game}` (đếm mỗi lần một sự kiện thật sự đi vào câu hỏi hoặc minigame, kể cả khi bot bỏ minigame) để đo tỉ lệ.
`pickMinigame` (trong `src/minigames/index.js`, do tôi sửa) nặng ký trò `category:'action'` gấp đôi trò puzzle/logic/word/duel.

## 2. Minigame mới: 10 trò hành động, không phải puzzle

Mỗi trò một file `src/minigames/<id>.js`, **tối đa ~650 dòng**, hợp đồng y như `whack.js` (mở file đó ra làm mẫu): `export default {id, category:'action', roles, title:{vi,en}, subtitle, controls, controlsTouch, credit:'Original papercraft arcade minigame for Chronicles of the Paper Ring', mount(container, opts)}`; `mount` trả hàm dọn (gỡ listener, timer, RAF). `opts = {live, lang, seed, difficulty:'easy|normal|hard', done, watch?, perk}`; `live:false` thì `renderSpectator` rồi return. Kết quả `done({tier, score, summary})` đúng **một lần**, `tier` thuộc `miss|schooler|rare|deep|krillion`.

Yêu cầu chung:
- Vẽ bằng canvas theo phong cách giấy (dùng `paper_canvas.js`: `setupCanvas, drawPaperRect, drawPaperPoly, drawPaperBanner, createReadyGate, attachPointerControls, attachAxisDrag, createTouchButtons, pickControls, playSfx, makeRng, tierFromThresholds, renderSpectator, PALETTE`). Hình tự vẽ, không ảnh ngoài, không tên riêng từ phim hay sách.
- Chơi được bằng chuột, bàn phím **và** cảm ứng (nút từ 44 px). Có `createReadyGate` (đếm ngược trước khi tính giờ).
- Sinh nội dung bằng `makeRng(opts.seed)` (cùng seed, cùng màn). Không dùng `Math.random` cho thứ ảnh hưởng điểm.
- Thời lượng 25 đến 45 giây (ghi số giây đó vào cuối báo cáo để tôi thêm vào bảng `MIN_SECONDS`).
- **Độ khó ngang Krillion**: người chơi khá được `schooler` ~75%, `rare` ~40%, `deep` ~12%, `krillion` ≤ 4%; `krillion` phải cần chơi gần hoàn hảo, không đạt được bằng bấm bừa. Ngưỡng điều chỉnh theo `difficulty` (easy nới, hard siết) như `whack.js`.
- Đọc `const perk = perkOf(opts)` (import từ `paper_canvas.js`, đã có sẵn): `{life 0..2, slow 0.85..1, grace 0..0.2, gain 1..1.15, luck 0..0.15}`; mọi giá trị trung tính khi không có perk. Mỗi trò dùng ít nhất ba trường theo bảng dưới; hiệu ứng nhỏ, kỹ năng vẫn quyết định hạng. Cho người chơi thấy perk đang có tác dụng (một chip nhỏ ở góc: ♥+1, ⏱, ◎…).
- Không thêm file ngoài file của mình. Không sửa `index.js` (tôi đăng ký sau). Mỗi trò phải chạy sạch trong `tools/minigame-test.html?game=<id>` (không lỗi console).
- Báo cáo cuối: ≤ 6 dòng tiếng Việt: id, thời lượng (giây), ngưỡng hạng, trò dùng `perk` thế nào.

| id | Tên vi / en | Cách chơi | roles | perk |
|---|---|---|---|---|
| `runner` | Chạy Cầu Giấy / Paper Bridge Dash | Người giấy tự chạy ngang; chạm hoặc Space nhảy (giữ lâu nhảy cao), mũi tên xuống hoặc vuốt xuống để cúi; tránh gai, hố, dơi; nhặt đồng xu | trial, peril, trap, gate | `life` mạng dự phòng, `slow` tốc độ cuộn, `luck` thêm xu |
| `slice` | Chém Giấy / Paper Slash | Vuốt chém các hình giấy bay lên; tránh vết mực đen; chém liền tay ra combo | trial, peril, trap | `grace` lưỡi chém rộng hơn, `gain` điểm, `life` được chạm mực một lần |
| `dodge` | Mưa Tên / Arrow Rain | Điều khiển một tiên giấy né mưa tên và cầu lửa theo mẫu, nhặt sao; đạn dày dần | trial, trap, gate | `life`, `grace` hitbox nhỏ hơn, `slow` đạn chậm hơn |
| `cannon` | Pháo Giấy / Paper Cannon | Kéo để chỉnh góc và lực (có gió), bắn đổ tháp giấy và yêu tinh trong 6 phát | trial, peril, gate | `gain` sát thương nổ, `grace` đường ngắm hiện dài hơn, `luck` đạn nổ lan |
| `fishing` | Câu Cá Giấy / Paper Angler | Giữ để cuộn dây, thả để chùng, giữ chấm trong vùng xanh khi cá giật; câu đủ cá trong 40 s, cá hiếm giật mạnh | trial, boon, trap | `grace` vùng xanh rộng, `luck` cá hiếm nhiều hơn, `life` đứt dây được tha một lần |
| `stack` | Xếp Tháp Giấy / Paper Tower | Khối giấy đung đưa, bấm để thả; phần hụt bị cắt, tháp hẹp dần; xếp càng cao càng tốt | trial, peril, trap | `grace` ngưỡng "vừa khít" rộng, `life` được lệch một lần không bị cắt, `slow` đung đưa chậm |
| `jumper` | Nhảy Mây / Cloud Hopper | Chú giấy tự nảy lên các đám mây, nghiêng hoặc kéo trái phải để hạ đúng chỗ; lò xo, mây vỡ, dơi; lên càng cao càng tốt | trial, peril, gate | `life` cứu rơi, `luck` lò xo nhiều hơn, `slow` mây vỡ chậm |
| `brawl` | Đấu Trường Giấy / Paper Arena | Nhìn từ trên xuống: di chuyển, nhân vật tự đánh kẻ ở gần; từng đợt quân giấy, nhặt ngọc để chọn 1 trong 3 nâng cấp; sống sót và hạ nhiều kẻ | trial, peril, gate | `gain` sát thương, `life` thanh máu dày, `slow` quân chậm, `luck` rơi ngọc |
| `parry` | Tỷ Kiếm Giấy / Paper Fencing | Đối thủ báo trước đòn cao, giữa hoặc thấp; bấm đúng thế đỡ (↑ → ↓ hoặc 3 nút) rồi phản công trong khung ngắn; 8 đợt, tốc độ tăng | trial, peril, gate | `grace` khung đỡ rộng, `life` bị trúng một lần, `slow` báo đòn lâu hơn |
| `tug` | Kéo Co Giấy / Rope Tug | Kéo co với một con quái giấy: gõ nhanh luân phiên hai nút để kéo, nhưng quái giật theo nhịp, phải đúng lúc "gồng" (bấm giữ) khi vạch cảnh báo; kiệt sức thì bị lôi | trial, peril, trap, gate | `gain` lực kéo, `grace` cửa sổ gồng rộng, `life` được kiệt sức một lần |

## 3. Sức mạnh vào minigame (đã viết sẵn lõi)

- `src/rpg/perk.js` (thuần): `perkFrom(derived, expected)`, `cleanPerk`, `liftTier`. `paper_canvas.js` có `perkOf(opts)`.
- Chủ phòng tính `perk` ở `runMinigameTrial` (`main.js`) từ `RPG.derived(p)` và `Combat.expectedPower(tiến độ ván)`; gửi vào tham số trang `minigame` (trường `perk`, đã bỏ `edge`: khách không cần biết). Trang `minigame` truyền xuống `mount(..., {perk})`.
- **Mép Lực chiến** (`edge`, chỉ chủ phòng): sau khi có kết quả hợp lệ, nếu hạng là `schooler` hoặc `rare` thì với xác suất `perk.edge` (0 đến 15%, nhờ Lực chiến vượt mức kỳ vọng) nâng lên một hạng (`liftTier`: không bao giờ lên `krillion`, `miss` không đổi). Dùng `eventRng(pid, role, 7000)`. Hiện một dòng nhỏ trên trang kết quả khi xảy ra ("Lực chiến nâng thêm một bậc").
- 20 trò cũ chưa đọc `perk`: chỉ hưởng "mép Lực chiến". Không sửa trò cũ.

## 4. Các cách khác dùng Sức mạnh (làm đợt này)

1. **Sức Nhẫn**: người giữ Nhẫn có Lực chiến ×1.2 khi giao đấu (mọi vai), nhưng thua trận thì Bóng tối +1 thêm ("Nhẫn thì thầm"). Cài trong `combat.js` (`teamPower` và `duelFinish`); `preview` trả thêm `ring:true`; `duelui` hiện một chip nhỏ.
2. **Quái đầu đàn** (vai `trial` ở chế độ `st.combat`): 18% (`eventRng(pid,'trial',8000)`) quái xuất hiện là đầu đàn: `Combat.monsterFor(st, pid, {..., elite:true})` trả `mon.elite = true`, Sức quái ×1.35; thưởng ×2 EXP và vàng, tầng đồ rơi +1 bậc (tối đa mystic). Người chơi được hỏi trước bằng một trang `choice`: "Thách đấu" hay "Lẩn đi" (lẩn đi: không đánh, không thưởng, không phạt). `grantReward` nhận `elite`.
3. **Bẫy và Né**: ở vai `trap` (khi `st.combat`), trước khi nhận hậu quả, tung `derived(p).dodge` (kẹp 0,25) bằng `eventRng(pid,'trap',9000)`; né được thì không mất gì và có toast "Né được bẫy".
4. Giữ nguyên hộ giáp (`guard%`), bước nhanh (`move%`) đã có.

Đề xuất chưa làm (chờ chủ dự án chọn): Tuyệt kỹ vũ khí (thanh Khí đầy thì dùng chiêu một lần mỗi trận), Tỷ thí giữa hai người chơi cược vàng ở trạm nghỉ, trận đội cho Hiểm cảnh, bộ trang bị cùng chất liệu (set bonus), khuyến nghị Lực chiến từng vùng hiện trên bản đồ, bảng tổng kết cuối ván xếp hạng Lực chiến.

## 5. Luật và tài liệu

`RULES.md` mô tả: tỉ lệ 4:6, mép Lực chiến, Sức Nhẫn, quái đầu đàn, né bẫy. `CREDITS.md` ghi 10 trò mới (tự viết, cảm hứng thể loại chung, không chép mã). Chạy `node tools/test_rules.mjs 30`, `node tools/test_board.mjs 30`, `node tools/test_combat.mjs`, `node tools/test_rpg.mjs`.

## 6. Chủ sở hữu file

| Agent | File được sửa |
|---|---|
| M1..M10 | `src/minigames/<id>.js` tương ứng (runner, slice, dodge, cannon, fishing, stack, jumper, brawl, parry, tug) |
| I1 | `src/main.js`, `src/autoplay.js`, `src/i18n.js` (§1, §3 phía chủ phòng, §4.2 phía `main.js`, §4.3) và trang `minigame` trong `UIS` |
| I2 | `src/rpg/combat.js`, `src/rpg/core.js` (`grantReward` elite), `src/rpg/duelui.js`, `tools/test_combat.mjs`, `RULES.md`, `CREDITS.md` (§4.1, §4.2 phía lõi) |
| T1 | `tools/smoke_minigames.mjs` (mới) |
| Claude | `src/minigames/index.js`, `docs/`, `CLAUDE.md` |

## 7. Bộ trang bị cùng chất liệu và khuyến nghị Lực chiến theo vùng

Tinh thần ván: cả đội làm mọi cách để một người tới đích, nên hai tính năng này giúp cả nhóm lập kế hoạch ai mặc gì và đi vùng nào.

### 7.1 Bộ chất liệu (agent S1: `src/rpg/core.js`, `data.js`, `ui.js`, `tools/test_rpg.mjs`, `RULES.md`)
- "Chất liệu" của món đồ là `item.tier` (0 đến 5, tên ở `TIER_NAME`: Mộc, Thiết...). Đếm số món **đang mặc** (10 ô, kể cả di vật) theo từng tier; chỉ tier có nhiều món nhất tính (hòa thì tier cao hơn).
- Mốc: 3 món +4%, 5 món +10%, 7 món +18% cho **ATK và DEF** (nhân vào phần món đồ, trước khi cộng Lực chiến). Mốc 5 thêm `fx.guard +3`, mốc 7 thêm `fx.luck +5`. Tier 0 chỉ có mốc 3 và 5 (để không ép người mới); từ tier 1 trở lên đủ ba mốc.
- `core.js` xuất `setInfo(p)` trả `{tier, name:{vi,en}, count, marks:[{n, pct, active}], ...}` (hoặc `null` khi chưa có mốc nào đáng kể, dưới 2 món) và `derived(p)` có thêm trường `set` (kết quả `setInfo`) với atk/def đã tính phần thưởng. Tên bộ: "Bộ <TIER_NAME vi>" / "<TIER_NAME en> Set".
- `ui.js`: ở tab Nhân vật hiện một dòng "Bộ Thiết 4/10" và các mốc (đã đạt sáng, chưa đạt mờ); trên thẻ món đồ, nếu món thuộc tier đang tạo bộ thì chip nhỏ "Bộ" . Chữ vi/en trong cùng bảng chữ của `ui.js`.
- Test: 3 món cùng tier đạt mốc, 2 tier hòa, tier 0 không có mốc 7, không có `p.rpg` thì không lỗi. `RULES.md` mô tả bộ trang bị và khuyến nghị vùng (§7.2) trong một đoạn ngắn.

### 7.2 Khuyến nghị Lực chiến theo vùng (agent R1: `src/rpg/combat.js`, `src/main.js`, `src/i18n.js`, `styles.css`, `tools/test_combat.mjs`)
- `combat.js` xuất `regionAdvice(st, pid, regionIndex)` trả `{rec, mine, ratio, verdict}`: `rec` là Sức quái thường mong đợi ở vùng đó (cùng công thức tiến độ với `monsterFor`, vai `trial`, độ khó của ván, không jitter), `mine = teamPower(st, pid, 'trial')`, `ratio = rec / mine`, `verdict` dùng ngưỡng của `preview` (`overwhelm|edge|even|weak|dire`).
- Giao diện: tìm chỗ HUD đang hiện tên vùng hiện tại và gắn thêm một chip nhỏ "Khuyến nghị 34 · Bạn 41" tô màu theo `verdict` (xanh, vàng, cam, đỏ; có biểu tượng chứ không chỉ màu). Bấm vào chip (hoặc phím nào hợp lý) mở một danh sách nhỏ tất cả các vùng của ván: tên vùng, khuyến nghị, cùng chip màu so với Lực chiến của người đang có lượt; chỉ hiện vùng đã tới hoặc đã thấy (`st.chapterSeen` hoặc tương đương), vùng chưa thấy là "?". Điện thoại: chip gọn, danh sách là hộp thoại.
- Chỉ hiện khi `st.combat` bật và người chơi có `p.rpg`. Chữ vi/en trong `i18n.js`, ngắn, văn phong theo `docs/STYLE-VI.md`. Khách online chỉ hiển thị (tính từ `st` đã có), không thêm tin mạng.
- Test: `regionAdvice` đơn điệu tăng theo vùng, ratio đúng, không lỗi khi thiếu `p.rpg`. Chạy bot một ván không lỗi.

## 8. Sửa lỗi sau lần chơi thử, bảng hướng dẫn trước trò, điện thoại và máy tính

Lỗi người chơi báo: Chạy Cầu Giấy không nhảy được (đã sửa: dấu vận tốc ngược), Kéo Co không bắt đầu (đã sửa: thiếu `gate.update(dt)`), Câu Cá Giấy bắt được cá mà không có thông báo, Tỷ Kiếm Giấy không hiểu cách chơi. Bài học: **mỗi trò phải được chơi thật, không chỉ "không lỗi console"**.

### 8.1 Bảng hướng dẫn trước trò (agent G1: `src/minigames/guide.js`, `src/minigames/howto.js`, `src/main.js` chỉ phần trang `minigame`, `tools/minigame-test.html`, `styles.css`)
- `howto.js`: `export const HOWTO = { <id>: { goal:{vi,en}, steps:[{vi,en}, 3 đến 4 bước ngắn, câu mệnh lệnh, không thuật ngữ], pc:{vi,en}, touch:{vi,en}, tiers:{vi,en} } }` cho **đủ 30 trò** (id trong `MINIGAMES`). `goal` một câu: làm gì để thắng. `pc` và `touch`: phím hoặc cử chỉ cụ thể ("Space: nhảy · ↓: cúi" / "Chạm nút NHẢY ở dưới"). `tiers`: một câu nói điều kiện lên hạng cao ("Nhặt đủ xu và không mất tim"). Đọc file mỗi trò để viết **đúng với cách trò thật sự chạy**, không đoán. Văn phong theo `docs/STYLE-VI.md` (ấm, ngắn), viết "xóa/khóa/hòa", không dùng dấu "—".
- `guide.js`: `export function mountWithGuide(game, container, opts)` trả hàm dọn như `mount`. Nếu `opts.live` là false hoặc `opts.noGuide`, gọi thẳng `game.mount`. Ngược lại dựng một thẻ giấy (DOM, `textContent`, không innerHTML): tên trò, "Mục tiêu", các bước đánh số, một khung "Điều khiển" chỉ hiện dòng hợp với thiết bị (`document.documentElement.dataset.input === 'touch'` hoặc `isTouchDevice()`; hiện cả hai nếu không rõ), dòng "Muốn hạng cao", nút lớn "Bắt đầu" (≥ 48 px, focus sẵn, Enter hoặc Space cũng bấm được). Bấm Bắt đầu: gỡ thẻ, đặt `container.dataset.guided = '1'`, gọi `game.mount`. Hàm dọn của `mount` phải gỡ cả thẻ nếu chưa bấm. Thẻ cuộn được, vừa màn hình điện thoại 360 px và máy tính; không chặn phím của trang khác. Không tính vào thời gian chơi (đồng hồ thử thách chỉ chạy sau Bắt đầu: ván online vẫn dựa vào `MIN_SECONDS`, chỉ dài hơn).
- Nối vào: trang `minigame` trong `main.js` (mọi nơi đang gọi `game.mount`) và `tools/minigame-test.html`. Bot `?auto` (autoplay) đã bỏ trang minigame nên không bị ảnh hưởng; đảm bảo vẫn vậy.
- `paper_canvas.js createReadyGate` đã được sửa: có `[data-guided]` thì tự bắt đầu đếm 3-2-1.

### 8.2 Sửa hai trò (agent F1: `src/minigames/fishing.js`, `src/minigames/parry.js`)
- `fishing`: khi câu được cá phải có phản hồi rõ ràng trên canvas: banner "Được cá!" kèm tên/độ hiếm cá, số cá đã câu trên tổng, âm thanh; lúc cá thoát hoặc đứt dây cũng báo "Cá thoát!"/"Đứt dây!". Hiển thị mục tiêu thường trực ("Cá: 2/4"). Thêm gợi ý ngắn trên màn ("Giữ để cuộn, thả để chùng") chỉ ở vài giây đầu.
- `parry`: làm cho tự giải thích: mỗi đợt hiện chữ lớn "ĐỊCH ĐÁNH CAO!" với mũi tên và vòng đếm lùi thu nhỏ; ba nút ghi rõ "ĐỠ CAO / ĐỠ GIỮA / ĐỠ THẤP" (chữ + biểu tượng, phím ↑ → ↓ hoặc 1 2 3 hiện trên nút); sau khi đỡ hiện "Đỡ được! Phản công!" và nút "ĐÁNH" nháy trong khung ngắn; sau khi trượt hiện "Bị trúng!". Hiện số đợt ("Đợt 3/8") và tim. Đòn báo trước đủ lâu để đọc (≥ 1,2 s ở mức thường).
- Cả hai: chơi thật được bằng bàn phím và cảm ứng, nút cảm ứng ≥ 44 px.

### 8.3 Smoke test chơi thật, điện thoại và máy tính (agent T2: `tools/smoke_minigames.mjs`)
- Thêm `--mobile` (viewport 390x844, `hasTouch`, `isMobile`, chạm bằng `page.touchscreen`, bấm cả nút trên màn hình) bên cạnh chế độ máy tính, chạy cả hai khi không truyền cờ nào.
- Kiểm **sống**: sau khi bắt đầu (bấm Bắt đầu của thẻ hướng dẫn nếu có, hoặc chạm canvas), đồng hồ/HUD phải thay đổi trong 4 giây (bắt lỗi kiểu quên `gate.update`); canvas phải nằm trọn trong viewport (không tràn ngang), và nút cảm ứng phải có kích thước ≥ 44 px.
- Kiểm **có phản hồi với đầu vào**: với từng trò, sau 6 giây đầu vào ngẫu nhiên, ảnh canvas phải khác ảnh trước khi nhập (lấy mẫu pixel) và có ít nhất một chỉ số HUD đổi.
- In bảng PASS/FAIL theo từng thiết bị. Ghi rõ trò nào FAIL ở lý do gì.
