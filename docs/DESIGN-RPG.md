# DESIGN-RPG: nhân vật, túi đồ, trang bị, cửa hàng (bản 9 + RPG)

Hợp đồng chung cho mọi module. Mọi logic RPG nằm trong `src/rpg/`, thuần JS (không DOM, không three.js) trừ `ui.js` và `icons.js`. Chạy được trong Node để kiểm thử (`tools/test_rpg.mjs`). Mọi hiệu ứng lên luật gốc chỉ bật khi `p.rpg` tồn tại, nên `test_rules.mjs` và `test_board.mjs` không đổi kết quả.

Văn phong chữ hiển thị: ấm, kể chuyện cổ tích, không khẩu hiệu, không tên riêng từ phim hay sách (xem `docs/STYLE-VI.md`). Mọi chữ hiển thị là `{vi, en}`.

## 1. Chỉ số

6 chỉ số gốc `STATS = ['str','dex','int','wis','vit','luk']` (vi: Sức, Khéo, Trí, Tâm, Bền, May).
- Khởi điểm 5 mỗi chỉ số, cộng thêm theo tộc (`RACE_BASE`): hobbit luk+2 dex+1; elf dex+2 int+1; dwarf vit+2 str+2; wizard int+3 wis+1; orc str+3 vit+1; foxkin dex+2 luk+2; ravenkin wis+2 dex+1 int+1; treefolk vit+3 wis+1.
- Cấp tối đa `MAX_LEVEL=30`. `expToNext(L)=round(30*L**1.5)`. Mỗi cấp lên: +3 điểm chỉ số tự do (`p.rpg.points`), không tự cộng chỉ số. Dồn điểm vào `p.rpg.stats[k]` bằng `spendPoint`. Chỉ số tối đa 99.

## 2. Công thức sức mạnh (kiểu Dark Souls: độ tương thích theo hạng)

Hạng tương thích `GRADE = {S:1.0, A:0.8, B:0.6, C:0.4, D:0.2, E:0.1}`.
Mỗi món có `base` (sức mạnh gốc: `atk` cho vũ khí/tay phụ-vũ khí, `def` cho giáp) và `scale = {chỉ_số: hạng}` (tối đa 2 chỉ số).

```
rarityMult  = RARITY[r].mult                    // 1, 1.35, 1.8, 2.4, 3.2, 4.2
enhMult     = 1 + 0.08 * enh                    // enh 0..10
baseVal     = base * rarityMult * enhMult
scaleBonus  = baseVal * sum( GRADE[g] * min(stat,60) / 60 )   // mỗi chỉ số trong scale; stat = gốc + `bonus` của mọi món đang mặc (khi xét một món chưa mặc: coi như nó đã thay món cùng ô). Yêu cầu trang bị chỉ tính chỉ số gốc
reqPenalty  = 0.6 nếu thiếu yêu cầu (level hoặc req chỉ số), ngược lại 1
itemPower   = round( (baseVal + scaleBonus) * reqPenalty )
affinity%   = round( scaleBonus / baseVal * 100 )   // hiện trên thẻ món đồ
```
Tổng hợp nhân vật (`derived(p)`):
```
ATK = sum(itemPower của slot có base.atk) + floor(level/2)
DEF = sum(itemPower của slot có base.def) + floor(vit/3)
Lực chiến (power) = ATK + round(DEF*0.8) + level*2
```
Món có thêm `bonus` (cộng vào chỉ số gốc khi mặc: khoá `str..luk`) và `fx` (phần trăm hiệu ứng: `guard, move, exp, gold, luck`, số nguyên). `derived` cộng cả hai.

Hiệu ứng lên ván (chỉ khi có `p.rpg`):
| Đại lượng | Công thức | Dùng ở |
|---|---|---|
| `expMult` | `1 + (wis + fx.exp)/100` | EXP nhận |
| `goldMult` | `1 + min(1, ATK/250) + fx.gold/100 + luk/200` | vàng nhận |
| `guard` (xác suất) | `min(0.5, DEF/(DEF+120) + fx.guard/100)` | khi lẽ ra +Bóng tối từ thất bại, xác suất bớt 1 (tối thiểu 0) |
| `moveChance` | `min(0.35, dex*0.005 + fx.move/100)` | mỗi lần tung xúc xắc, xác suất +1 bước |
| `lootLuck` | `luk + fx.luck` | điểm cộng khi rút rơi đồ và độ hiếm |
Mọi lần ngẫu nhiên dùng `rngFrom(seed, salt)` của `bestiary.js` với salt gồm lượt và pid, để chơi lại theo hạt giống vẫn đúng.

## 3. Độ hiếm và ô trang bị

`RARITY_KEYS = ['common','fine','rare','epic','legendary','mystic']`, vi: Phàm, Tinh, Hiếm, Sử Thi, Huyền Thoại, Thần Bí. `mult` = 1, 1.35, 1.8, 2.4, 3.2, 4.2. Số dòng `bonus` ngẫu nhiên cố định theo món: 0,1,2,3,3,4. `tier` = chỉ số của hạng (0..5). Màu: xám nâu, xanh lá, xanh dương, tím, vàng cam, hồng-ngọc (có ánh).
Ô: `SLOTS = ['weapon','offhand','head','body','hands','feet','cloak','ring','amulet','relic']`. Túi đồ tối đa `BAG_MAX=24` món (đồ không xếp chồng; vật tiêu hao xếp chồng theo `count`).

## 4. Dữ liệu món đồ (`src/rpg/data.js`)

```js
export const ITEMS /* mảng đã sinh, ~250 món */, ITEM_BY_KEY /* Map key→item */
// item:
{ key:'sword_3', name:{vi,en}, lore:{vi,en}, slot, type, tier, rarity, lvl, // lvl = cấp yêu cầu
  base:{atk:n}|{def:n}, scale:{str:'A',dex:'C'}, req:{str:12}|{}, bonus:{...}, fx:{...},
  price, shop:boolean,           // shop: true chỉ khi tier<=1 (Phàm, Tinh)
  icon:{shape, hue, ...} }       // đưa cho icons.js
```
- Họ vũ khí (mỗi họ 6 bậc, tên vi/en riêng từng bậc, tương thích riêng): kiếm (str A, dex C), kiếm lớn (str S), dao găm (dex A, luk C), rìu (str A, vit D), rìu lớn (str S, vit C), búa (str A, vit B), giáo (str B, dex B), cung (dex A, wis C), nỏ (dex B, int C), trượng (int A, wis B), đũa phép (int S), sách phép (int B, wis A), chuông (wis S, luk C), roi (dex A, str C), quạt (dex B, int B), móng vuốt (dex A, luk B).
- Tay phụ: khiên tròn (vit A), khiên lớn (vit S, str D), khiên nhỏ (dex B, vit C), đèn lồng (wis A, luk B). Có `base.def`.
- Giáp (`base.def`): mũ (nón vải, mũ da, mũ sắt), áo (áo choàng vải int/wis, giáp da dex, giáp lá vit/str), găng (2 họ), giày (2 họ), áo choàng (2 họ), nhẫn (3 họ, base.def nhỏ, bonus nhiều), dây chuyền (3 họ).
- **Thánh vật** (`slot:'relic'`, ~14 món độc nhất, tier 2..5, không có `base`, chỉ `bonus` + `fx` lớn, vd chén, đèn, đồng hồ cát, lông vũ, chuông, quả cầu, chìa, cuộn giấy cổ, mảnh vương miện, bông tuyết, hạt giống, gương giấy…). Không bán ở cửa hàng, không mua được.
- Sinh giá: `price = round(10 * 2.2**tier * (1 + lvl/10))` (tier 0 ≈ 10–30, tier 1 ≈ 40–60). Giá bán lại = 40% giá.
- Vật tiêu hao `CONSUMABLES` (`slot:'use'`, xếp chồng): Dầu đèn (Bóng tối −1), Bánh giấy (+EXP bằng 25% `expToNext` cấp hiện tại), Bùa may (đảm bảo lần rơi đồ kế tiếp ≥ Hiếm), Nước suối (`p.rpg.flags.shield=1`: lần kế tiếp câu trả lời hoặc quái làm người đó tăng Bóng Tối thì bớt 1; không chặn Bóng Tối do thua trận khi giữ Nhẫn). Giá 20–90.

## 5. Phần thưởng và rơi đồ (`core.js`)

Hạng trả lời của game (`result.tier`, xem `rules.js OUTCOME`): `'miss'` rồi các bậc độ hiếm từ thấp lên cao (plankton … krillion). `tierRank` ánh xạ về 0..N.
```
rewardFor({kind, tier, region, regions, diff, perfect}) -> {exp, gold}
  base  = {trial:1, peril:1.3, trap:0.6, deadly:1.4, gate:2, doom:4, haven:0, quest:1.6}[kind]
  prog  = 1 + region/regions  (0..1 tiến độ vùng)
  q     = miss?0.25 : 0.6 + 0.4*rank/maxRank  (độ hoàn thành; perfect=true cộng thêm +0.25)
  exp   = round(24 * base * prog * q * (1+(diff-1)*0.25) )
  gold  = round(18 * base * prog * q * (1+(diff-1)*0.35) )   // rồi nhân goldMult/expMult của người chơi
rollLoot({st, pid, kind, tier, region, regions}) -> itemKey | null
  chance = {trial:0.10, peril:0.14, trap:0.04, deadly:0.18, gate:0.35, doom:1, quest:0.30}[kind] + lootLuck/400 (+ rank/40) ; miss -> chance*0.3
  rarity weights (cộng dồn theo tiến độ vùng và may mắn): common 50, fine 30, rare 14, epic 5, legendary 1.2, mystic 0.3
     w[r] *= (1 + lootLuck/100)^(tier_của_r_index) ; epic trở lên chỉ khi kind in {gate, doom, deadly, quest, peril}  (trial/trap chỉ tới Hiếm)
  doom: tối thiểu epic. Bùa may: tối thiểu rare.
  tier món rơi = rarityIndex; chọn món cùng tier ngẫu nhiên, lệch về món hợp tương thích với chỉ số cao nhất của người chơi 40%.
```

## 6. Nâng cấp món (`enhance`)
`enh` 0→10. Chi phí `cost(enh) = round(price * 0.35 * (enh+1))`. Xác suất thành công: +1..+3 100%, +4..+6 75%, +7..+8 55%, +9..+10 35%; thất bại chỉ mất vàng (không mất đồ). May mắn: `+luk/400`.

## 7. Trạng thái và API (`core.js`)

`p.rpg = { v:1, level, exp, points, stats:{str..luk}, gold, equip:{slot: inst|null}, bag:[inst...], flags:{}, kills:0 }` với `inst = {uid, key, enh}`; vật tiêu hao `{uid,key,count}`. `uid` là chuỗi tăng dần `p.rpg.nextUid`.
Hàm xuất (đều thuần; trả về bản đã sửa tại chỗ + kết quả; ném lỗi `Error` với mã chuỗi khi sai):
`newRpg(race)`, `ensureRpg(p)`, `expToNext(L)`, `gainExp(p, n) -> {gained, levels}`, `spendPoint(p, stat)`, `derived(p) -> {atk,def,power,expMult,goldMult,guard,moveChance,lootLuck,stats(total),perItem}`, `itemPower(inst, p) -> {power, affinity, penalty, req}`, `canEquip(p, inst)`, `equip(p, uid)`, `unequip(p, slot)`, `addItem(p, key, count=1) -> inst|null (đầy túi: null)`, `dropItem(p, uid)`, `sellItem(p, uid, atHaven)`, `buyItem(p, key, price)`, `shopStock(seed, region) -> [key...]`, `shopPrice(item, atHaven)` (ngoài ô nghỉ ×1.25), `useItem(st, pid, uid)`, `enhance(p, uid, rng) -> {ok, cost, enh}`, `rewardFor`, `rollLoot`, `grantReward(st, pid, ctx) -> {exp, gold, levels, loot:inst|null, text}` (gom exp+vàng+rơi đồ, cộng vào `p.rpg`), `autoEquip(p)` (chọn món `itemPower` cao nhất mỗi ô), `guardRoll(st,pid,salt)`, `moveRoll(st,pid,salt)`, `compare(p, instA, instB)`.
`ctx = {kind, tier, region, regions, diff, perfect, salt}`.

## 8. Giao diện

- Nút `#rpgBtn` (chữ "🎒" bằng SVG, không emoji) trong `.tools` của `#hud`, phím tắt `C`. Mở **bảng nhân vật** (modal giấy, không dùng `#panel` của câu hỏi): 3 tab "Nhân vật / Túi đồ / Cửa hàng"; trên cùng chọn người chơi (cục bộ: mọi ghế của máy này; online: ghế của mình, người khác chỉ xem).
  - Nhân vật: chân dung tộc (tái dùng SVG đơn giản), tên, cấp, thanh EXP, vàng, 6 chỉ số có nút `+` khi còn điểm, hàng số ATK/DEF/Lực chiến/guard%/move%/EXP%/Vàng%, 10 ô trang bị dạng búp bê giấy; bấm ô → gỡ.
  - Túi đồ: lưới 24 ô, bấm món → thẻ chi tiết (độ hiếm, `itemPower`, tương thích %, yêu cầu, bonus, fx, so sánh với món đang mặc, nút Mặc/Dùng/Nâng cấp/Bán/Vứt), nút "Tự trang bị".
  - Cửa hàng: 8 món `shopStock` của vùng hiện tại + vật tiêu hao, giá hiện theo `shopPrice`; chỉ Phàm và Tinh.
- Toast phần thưởng sau mỗi thử thách: "+EXP, +vàng, món rơi" (dòng nhỏ dưới câu kết quả, không chặn).
- Mọi ô và thẻ dùng `icons.js`: SVG kiểu giấy cắt (viền trắng giấy dày, đổ bóng lệch, nếp gấp sáng/tối, màu theo `hue` và độ hiếm; Thần Bí có ánh chạy bằng CSS). `iconSVG(item, size) -> string` và `iconEl(item, size) -> SVGElement`.
- Màn hình điện thoại: bảng toàn màn hình, lưới 4 cột. Phải dùng được bằng cảm ứng.

## 9. Tích hợp (`main.js`, `rules.js`, `net`)

- `start()` và `saveGame` giữ nguyên định dạng; `ensureRpg` gọi lười khi mở bảng và khi nhận thưởng (save cũ không có `p.rpg` vẫn chạy). Không đổi `v` của save.
- `landOn` sau mỗi thử thách/hiểm cảnh/bẫy/tử địa/cổng/núi lửa xử lý xong: `grantReward` rồi hiện toast. Nghỉ chân (`haven`): mở cửa hàng ở giá thường (hỏi, không ép).
- `ownShadow(pid, tier, base)`: áp `guardRoll` khi thất bại. `rollTurn`: áp `moveRoll`.
- `?auto` và autopilot: `autoEquip` sau mỗi lần nhận đồ; spend điểm vào chỉ số cao nhất theo tộc.
- Online: host quyết định; `st` đã được phát, nên máy khách thấy `p.rpg`. Máy khách gửi thao tác bằng tin `{t:'rpgAct', seat, op, a}` với `op` thuộc `equip|unequip|use|drop|sell|buy|enhance|stat|auto`, `a` kiểm kiểu (chuỗi ≤ 24 ký tự cho uid/key/slot, `stat` thuộc `STATS`), kiểm ghế thuộc máy gửi, giới hạn 5 tin/giây. Host chạy hàm `core.js` rồi phát lại `st`. Máy khách dựng DOM bằng `h()`/textContent.
- Không nhúng ảnh, logo, tên riêng từ phim/sách. Repo tham khảo `the-shattermoon-reach-rpg-game` chỉ để lấy ý tưởng họ vũ khí và độ hiếm; không chép ảnh hay tên món. Ghi chú ở `CREDITS.md`.

## 10. Kiểm thử (`tools/test_rpg.mjs`)
Kiểm: dữ liệu (key duy nhất, mọi `icon.shape` có trong `icons.js` `SHAPES`, shop chỉ tier ≤1, thánh vật không shop), công thức (ví dụ cố định), equip/unequip/yêu cầu, mua bán/túi đầy, `enhance`, `grantReward` với hạt giống cố định cho kết quả lặp lại, mô phỏng 500 ván xác suất rơi từng độ hiếm hợp lý (epic+ < 6% trên trial), `p.rpg` JSON.stringify/parse không mất dữ liệu.

## 11. Danh sách `icon.shape` (hợp đồng giữa `data.js` và `icons.js`)
- Vũ khí: `sword greatsword dagger axe greataxe hammer spear bow crossbow staff wand tome bell whip fan claw`
- Tay phụ: `shield_round shield_tower shield_small lantern`
- Mũ: `hat_cloth cap_leather helm_iron`; Áo: `robe armor_leather armor_plate`; Găng: `gloves gauntlets`; Giày: `boots_soft boots_iron`; Choàng: `cloak_short cloak_long`; Nhẫn: `ring_plain ring_gem ring_band`; Dây chuyền: `amulet_round amulet_drop amulet_charm`
- Thánh vật: `chalice relic_lamp hourglass feather relic_bell orb key scroll crown_shard snowflake seed mirror relic_horn relic_star`
- Tiêu hao: `potion_oil cake charm_clover flask`
`icon = {shape, hue (0..359), accent (0..359, tuỳ chọn)}`. `icons.js` xuất `SHAPES` (mảng đủ danh sách trên), `iconSVG`, `iconEl`, `RARITY_COLORS`.
Hằng xuất từ `data.js`: `STATS, STAT_NAMES{vi,en}, RACE_BASE, GRADE, RARITY (map key→{vi,en,mult,bonusLines,color}), RARITY_KEYS, SLOTS, SLOT_NAMES, BAG_MAX, MAX_LEVEL, ITEMS, ITEM_BY_KEY, CONSUMABLES, CONSUMABLE_BY_KEY`. Vật tiêu hao dùng cùng dạng item (`slot:'use'`, `effect:'oil'|'cake'|'clover'|'spring'`).
