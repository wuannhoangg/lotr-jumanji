# DESIGN-COMBAT: Trận giấy (so sức mạnh với quái)

Bổ sung cho `docs/DESIGN-RPG.md`. Ý chính: **câu hỏi là đòn đánh, Lực chiến quyết định đòn nặng hay nhẹ, quái đánh trả bằng Sức quái.** Kiến thức vẫn là vua (đáp án hiếm đánh chí mạng bất chấp chênh lệch sức), nhưng đồ và cấp quyết định bạn cần bao nhiêu câu và chịu bao nhiêu đau.

## 1. Vòng chiến (duel)
Áp dụng cho `trial`, `deadly`, `gate` (boss vùng, khi chọn liều), `doom` (boss cuối). `peril`, `trap`, `haven` giữ nguyên luật cũ. Cờ `st.combat` (mặc định bật, `?combat=0` tắt để về luật cũ; ván cũ chưa có cờ thì coi là tắt).

1. **Xem sức (preview)**: sau lời dẫn quái, hiện `Lực chiến của bạn` so với `Sức quái`, một thước đo 5 mức (Áp đảo, Nhỉnh hơn, Cân sức, Yếu hơn, Chênh lệch quá lớn) và lựa chọn **Chiến** hoặc **Rút lui** (lùi 2 bước, mất 10% vàng, không cộng Bóng tối; không rút lui được ở `gate`/`doom`/`deadly`).
2. Mỗi **hiệp** = một câu hỏi (hoặc một minigame, `tier` quy đổi như cũ). Trước mỗi hiệp chọn **thế**: Công, Vững, Thủ (xem 3).
3. Đáp án cho `tier` → độ chuẩn `q`. Bạn gây sát thương vào **Gan** của quái (thanh Gan = HP quái). Nếu quái còn Gan, nó **đánh trả** vào **Giấy** (HP của bạn).
4. Kết thúc: **Thắng** khi Gan về 0. **Thua** khi Giấy về 0 hoặc hết số hiệp tối đa mà quái còn Gan. Thua = áp `miss` như luật cũ (lùi `n` bước, Bóng tối +1; Tử địa thì ngã `fallPlayer`), cộng Giấy hồi về 30%, không mất đồ. Thắng = áp hạng tốt nhất đạt được trong trận (`bestTier`) như luật cũ.
5. Hiệu ứng quái (`EFFECTS`) vẫn áp một lần ở cuối trận qua `encounterFx(pid, tier)` với `phase` = thắng→'right', thua→'wrong' (tương thích). Hiệu ứng `ambush_chain` cộng thêm 1 hiệp.

Số hiệp tối đa: trial 3, deadly 3, gate 4, doom 5. Đường nhanh: nếu một đòn hạ ngay Gan thì trận kết thúc chỉ sau 1 câu, nên người mạnh vẫn chơi nhanh như trước.

## 2. Sức quái
```
expectedPower(t) = đường chuẩn Lực chiến người chơi theo tiến độ t (0..1 = vùng/số vùng); lấy bằng mô phỏng, xem 7
MP   = expectedPower(t) * roleMult * diffMult * jitter     // jitter 0.92..1.08 cố định theo rngFrom(boardSeed, salt)
roleMult = {trial:1.0, deadly:1.35, gate:1.6, doom:2.1}
diffMult = [_, 0.85, 1.0, 1.25]  theo st.difficulty
Gan   = round(MP * 0.6)        Đòn quái cơ sở = MP * 0.18
```
Quái giữ `monster`, `role`, `effect`, lời dẫn như cũ; thêm `power`, `gan`, `maxRounds`. Không đổi `POOLS`; tính theo vùng và vai trò (không cần sửa 59 quái).

## 3. Công thức đòn
```
q      = {miss:0, plankton:0.6, tooclever:0.5, schooler:0.8, rare:1.0, deep:1.25, krillion:1.6}
atkMul = {strike:1.3, steady:1.0, guard:0.7}      defMul = {strike:1.4, steady:1.0, guard:0.5}
P      = Lực chiến của bạn (derived.power); ở gate/doom cộng 25% Lực chiến mỗi đồng đội còn sống cùng vùng, tối đa P*1.6
dmg    = round( P * 0.35 * q * atkMul * traitMul ) ; chí mạng x2 ; krillion luôn chí mạng
chí mạng ngẫu nhiên: xác suất crit = min(0.4, 0.05 + luk*0.005 + trait) (mọi đáp án chấp nhận, miss thì không)
đòn quái = MP*0.18 * f(tier) * defMul * (1 - DEF/(DEF + MP*0.8))
   f: miss 1.6 ; plankton,tooclever,schooler 1.0 ; rare,deep,krillion 0.5 ; không đánh trả nếu Gan về 0
né tránh: dodge = min(0.25, dex*0.004 + trait); né thành công -> đòn quái = 0
```
Mọi ngẫu nhiên dùng `rngFrom(st.seed, salt)` (salt có round, pid, hiệp). Hồi Giấy: `maxHp = round(expectedPower(0)*2.2 + vit*4 + level*5 + DEF*0.4)`, +10% maxHp mỗi lượt, đầy ở Nghỉ chân và khi lên cấp; hai vật tiêu hao mới: Keo dán giấy (+50% maxHp), Sương mai (+25% maxHp, giá 20; không đụng tới lá chắn Bóng Tối). Tất cả hằng số nằm trong `CONFIG` để mô phỏng chỉnh được.

## 4. Đặc tính vũ khí (traitMul và hiệu ứng, mỗi họ một đặc tính)
kiếm: Đỡ đòn (đáp sai nhận 60% đòn); kiếm lớn: Nặng tay (+25% dmg, nhưng không được giảm đòn nhờ đáp đúng); dao găm: Chí mạng (+15% crit); rìu: Chẻ (Gan quái <35% thì kết liễu); rìu lớn: Bổ mạnh (+40% dmg khi rare trở lên); búa: Choáng (đáp rare+ thì quái mất lượt đánh trả); giáo: Tầm xa (đòn quái -30%); cung: Bắn trước (trước hiệp 1 gây 40% dmg miễn phí, khoảng cách DEX); nỏ: Nạp đạn (hiệp chẵn dmg x1.6); trượng: Trí giả (+INT*0.4 sát thương cố định); đũa phép: Nhanh nhẹn (+10% dmg, +5% né); sách phép: Hồi phục (đáp đúng hồi 8% maxHp); chuông: Vang (đáp đúng giảm 50% đòn quái hiệp sau); roi: Trói (đòn quái -25%, hiệp 1 gây 30%); quạt: Lướt (+20% né); vuốt: Rách (đòn gây thêm 15% dmg ở hiệp sau).
Tay phụ: khiên (giảm cố định đòn quái theo `base.def`), đèn lồng (+10% dmg, +1 hiệp tối đa).

## 5. Thưởng theo thế trận
`ratio = MP / P`. `grantReward` nhận thêm `ctx.ratio`, `ctx.overkill` (hạ trong 1 hiệp), `ctx.flawless` (Giấy không mất): expMult x clamp(0.6 + ratio*0.7, 0.6, 2.0), goldMult cùng hệ số; thắng khi `ratio>1.2` tăng 50% xác suất rơi đồ; `flawless` thêm `perfect:true`. Thua: chỉ 25% EXP, không có đồ.

## 6. Giao diện (`src/rpg/duelui.js`, renderer đăng ký vào `UIS` của `main.js`, tương thích online: host điều khiển, máy khách chỉ có nút ở ghế của mình)
- Trang `duelIntro`: tên quái, hình (đã có `world.dive`), hai thanh lực chiến và nhãn mức, nút Chiến / Rút lui.
- Trang `duelStance`: thanh Gan quái (đỏ giấy) và thanh Giấy của bạn (xanh), hiệp n/N, ba nút thế kèm mô tả một dòng, hiện tên vũ khí và đặc tính đang có.
- Sau mỗi hiệp: một dòng kết quả ngắn ("Bạn gây 34 (chí mạng!), quái đánh trả 9"), hoạt ảnh nhẹ (thanh Gan tụt, `world.react`, rung quân bằng `menace` có sẵn), không thêm cú bấm ngoài nút thế và trang câu hỏi hiện có.
- HUD: thanh Giấy nhỏ dưới thẻ người chơi; bảng nhân vật thêm dòng Giấy, Chí mạng%, Né%; Túi đồ dùng được Keo dán giấy và Sương mai.
- Phím và điện thoại: nút >= 44px, không dùng `window.confirm`.

## 7. Cân bằng (mô phỏng bắt buộc: `tools/sim_combat.mjs`)
Bot mô phỏng trận không cần trình duyệt (dùng `core.js`/`combat.js`, tier lấy từ phân phối kỹ năng 0.6 như `?auto&skill=0.6`). Mục tiêu nghiệm thu, đo trên hàng ngàn trận mỗi ô:
| tỉ lệ P/MP | trial thắng | deadly thắng | gate thắng | doom thắng |
|---|---|---|---|---|
| 1.5 | >= 92% | >= 88% | >= 80% | >= 70% |
| 1.0 | 70-82% | 60-72% | 50-62% | 40-55% |
| 0.6 | 30-45% | 22-36% | 15-30% | 8-20% |
Thêm: ở P/MP=1.0 Giấy mất trung bình 25-35% maxHp mỗi trận trial; trận trung bình 1.8-2.4 hiệp; ở P/MP>=1.5 trial kết thúc trong 1 hiệp >= 55%. `expectedPower(t)` rút ra bằng cách mô phỏng bot chơi hết ván (người chơi trung bình cày đồ theo `grantReward`/cửa hàng, trung vị Lực chiến theo vùng), rồi hằng số `CONFIG` chỉnh cho đạt bảng trên. Thời lượng: ván thêm không quá ~20% câu hỏi so với trước (đồng hồ ván tự động nhân 1.2 khi `st.combat`).

## 8. Tương thích
- Không đổi `test_rules`/`test_board`; `rules.js` không đổi trừ khi bắt buộc. Save cũ: `p.rpg.hp` thiếu thì đặt đầy; `st.combat` thiếu thì tắt. Save mới ghi `st.combat`.
- Online: `p.rpg.hp` và duel đang diễn ra nằm trong `st` hoặc trạng thái host; máy khách chỉ nhận trang. Tin `rpgAct` thêm op `use` cho vật tiêu hao mới (đã có), không thêm op mới.
- `?auto`: bot chọn thế theo Giấy (Giấy <40% chọn Thủ, ngược lại Vững; Công khi Gan quái thấp) và Chiến luôn (không rút lui).
