# Ghi chú cho Claude Code (làm tiếp dự án, bản 8)

Game tĩnh, không build step: ES modules + import map (`index.html`). Chạy: `python3 -m http.server 8000` rồi mở `http://localhost:8000/`. Không cần internet (three.js, papercraft, PeerJS, font đều trong repo; PeerJS chỉ cần khi chơi online qua mạng thật).

Tham số URL hay dùng: `?lang=en|vi`, `?seed=SỐ` (chơi lại đúng bản đồ, vùng, quái), `?lowfx` (tắt hậu kỳ DOF/AO, cho máy yếu), `?speed=5`, `?net=local` (online 2 tab), `?auto` (bot tự chơi), `?cine` (bật phim giấy khi chạy bot).

Ghi công và luật chơi xem `CREDITS.md`, `RULES.md`. Việc còn lại xem `TODO.md`. Chi tiết dữ liệu câu hỏi tiếng Việt xem `DATA-VI.md`. Lịch sử từng đợt làm việc nằm ở `docs/` (DESIGN-V8*.md, INTEGRATION-*.md, CHANGES-*.md, QA-*.md, MODEL-REVIEW.md, TEXT-REVIEW.md, AUDIT-QWEN4.md): đây là biên bản, không sửa lại.

## Kiến trúc

### Bàn cờ và luật
- `src/board.js`: **cây quyết định theo hạt giống**. 12 vùng trong `BOARD_KEYS` (`hills, oldwood, windpeak, mine, goldriver, fen, glass, ice, coast, jungle, sky, volcano`). `buildBoard(regionKeys, seed)` dựng mảng node phẳng (id 0 = `START`, id cuối = `LAST`). Mỗi vùng có đoạn đầu, các ngã ba 2 hoặc 3 nhánh (nhánh con chia tiếp), một ô gộp `join` rồi 2 ô đuôi; nhánh Tử địa ngắn kết thúc bằng `gate`. Hình cây đổi theo seed (`mutateTree`). Biến hiện hành gồm `NODES, REGIONS, FORKS, EDGES, LAST, TOTAL`; `setBoard(b)`, `useBoard(regions, seed)`, `currentBoard()`. Hàm: `typeAt, regionAt (alias chapterAt), regionOf, laneOf, kindOf, nextOf, prevOf, forkAt, pos2d, distToEnd`.
- `src/rules.js`: hằng số luật (`SHADOW_MAX=10`, `VIEW_AHEAD=1`, `OUTCOME` theo hạng), `createGame({players, challenge, seed, regions, boardSeed})` trả `st = {seed, boardSeed, regions, players[], turn, round, shadow, ring:{holder,node}, riders[], revealed, chapterSeen, ...}`. Hàm chính: `planRoll` (trả `{to, path, lanes, needChoice?}`), `planShift`, `applyMove` (đặt `pos`, ghi `via`, nhặt nhẫn rơi), `addShadow`, `nextTurn`, `placeRider/riderTarget`, `fallPlayer`, `ringCandidates/passRing`, `gateSacrifice`, `backNode`, `relocate`, `sealedChoice`.
  - `gateSacrifice(st, pid)`: người ở lại ngã, người sống khác trong vùng chưa qua `join` được chuyển tới `join` hoặc ô kế tiếp, Bóng tối −2, −3 nếu trong đội có tộc `treefolk` (`gateBonus`).
- `src/story.js`: `CHAPTERS` (mẫu vùng: key, biome, tên và lời dẫn vi/en, danh sách nhánh), `DANGER` (16 thẻ nguy hiểm, 1–3 ◆), `TEXT` (lời dẫn chung).
- `src/bestiary.js`: kho quái và hiệu ứng.
  - `POOLS[biomeKey] = {normal: [9–11 quái], bosses: [1–2 boss]}` cho cả 12 vùng. `EFFECTS`: 16 hiệu ứng (`push_back, skip_turn, ring_drop, swap_places, pull_ally, shadow_surge, paper_rot, tier_escalate, easy_trap, sandglass_rush, double_wager, mute_hints, ambush_chain, lantern_boon, team_tether, fork_seal`).
  - `pickRegions(seed, {min=5,max=12})`: luôn `hills` đầu, `volcano` cuối, giữa là số vùng ngẫu nhiên trong [min, max]. `drawMonsters(seed, region, count)` bốc 3–6 quái của kho vùng (không lặp). `pickMonster`, `pickBoss`, `roster(st, ri)`.
  - `resolveEffect(st, pid, effect, phase)` với `phase` = `'right' | 'wrong' | 'timeout'` trả `{shadow, move, moveAdd, moves, teamShifts, extraQ, extraTier}`. `quizMods(st, effect)` đặt độ khó câu, cấm gợi ý, đồng hồ cát.
  - **Quy tắc phase**: `main.js phaseOf(tier)` = `'right'` khi đáp án được chấp nhận (plankton đến krillion), `'wrong'` chỉ khi Trượt. Phần thưởng và độ khó vẫn theo bậc (OUTCOME, quizMods). Phục kích: `extraQuestion` rút câu bằng `drawQ('hard')` (`extraTier: 'hard'`) và chỉ Trượt mới cộng Bóng tối.
  - `NAMES`, `MONSTER_SOURCE[key]` (`monsters|monsters2|monsters3|bosses`, nguồn dựng hình). `rngFrom(seed, salt)` (mulberry32).
- `src/biomes.js`: 12 vùng (`BIOMES`, `BIOME_KEYS`): mặt đất, màu sương/trời, đồ trang trí (`BIOME_PIECES`, `pickDress`).
- `src/races.js` + `src/heroes.js`: 8 tộc `hobbit, elf, dwarf, wizard, orc, foxkin, ravenkin, treefolk`. Hiệu ứng: Hobbit (`ownShadow` −1), Elf (gợi ý chữ đầu), Lùn (`stone`: lần đầu thất bại Tử địa không ngã), Pháp sư (Hiếm trở lên −1 Bóng tối thêm), Orc (+1 bước mỗi lần tung), Tàn Vĩ Hồ Tộc (`trapImmune`), Ô Nha Tộc (`riderImmune`), Tịch Căn Mộc Nhân (`gateBonus`). `makeHero(raceKey, colorHex)` trả `THREE.Group` có `userData.tick/hop/setFallen`.

### Hình giấy (không có mô hình 3D tải sẵn)
- Mọi hình vẽ bằng code bằng papercraft (`vendor/papercraft`): `src/pieces.js` (cây, núi, tháp, cổng, nhẫn, kỵ sĩ…; trả `[outline, paint]` cho `makeCard`/`crossCard`), `src/heroes.js`, `src/monsters.js` (12 quái), `src/monsters2.js` (8 quái vùng), `src/monsters3.js` (21 quái đồ vật), `src/bosses.js` (10 boss). Mỗi builder trả hinge `{group, set(p,delay), reset(p), update(dt), pivot}`.
- `src/rise.js`: `riseUp(world, group, opts)` và `applyRise(world, hinge, opts)`. Mọi quái và boss khi xuất hiện đều nằm bẹp trên mặt đất rồi dựng đứng (kèm bụi và âm thanh). Dùng chung, không viết riêng cho từng quái.
- Nếu thêm hình mới: thêm vào `pieces.js` hoặc file quái tương ứng, đăng ký `NAMES`, `MONSTER_SOURCE` và `POOLS`.

### Dựng 3D và điều khiển
- `src/world.js`: class `World` (three.js). `tilePos(i)`, mặt đất là canvas in màu theo vùng, ô là `makeCard` nằm phẳng, cảnh vật dựng bằng `hinge` khi ô được lộ ra. Sương mù = tấm phẳng + hàng mây giấy, `reveal(n)` đẩy sương lùi.
  - `movePawn(pid, path, n)`, `setPlayers`, `setActive`, `markFallen(pid)` (quân thành bia mộ `TOMB`), `setRing(holderPid, nodeId)`, `placeRider/clearRider`.
  - `dive(tile, {kind, sign, color, race, monster, info})` bay vào ô rồi sang sân khấu tròn ở x=420 (`_stageMonster` chọn builder theo `MONSTER_SOURCE`, gọi `applyRise`). `react(good)`, `surface()`, `celebrate()`, `resetBoard()`.
  - **Dọn vùng**: `reveal()` gọi `disposeRegion(ri)` cho vùng không còn dùng (giữ vùng hiện tại, vùng trước và vùng có quân đứng) khi `autoDispose !== false`. `world.autoDispose = false` giữ tất cả vùng.
  - `world.mode`: `'board' | 'stage' | 'cine'`; `world.cam = {target, want, dist, pitch, yaw}`; `focusFork(forkId)` lùi camera cho thấy cả ngã ba. `setSpeed(k)` chia thời gian chờ.
- `src/cinematic.js`: 6 phim giấy ngắn (`intro, moria, ringfall, sacrifice, victory, defeat`), `playCutscene(world, id, {lang, names})`. Chỉ chạy offline khi `paperring.cine` bật và không phải `?auto` (trừ khi có `&cine`). Bỏ qua bằng click, Space, Enter hoặc Esc.
- `src/music.js`: lớp `Music` (WebAudio, nối vào `world.sound.chain.master` nên nút ♪ tắt chung). `setChapter`, `setShadow`, `dice/good/bad/shadowUp/win/lose`. Trình duyệt chặn âm thanh tới khi có cú bấm: `start()` và nút xúc xắc gọi `sound.unlock()`.

### main.js (điều khiển)
- Màn hình bắt đầu (`setupScreen`): 1–4 người, tên, 8 nút tộc `.racechip` mỗi người, Bóng tối ban đầu (0–6), giới hạn thời gian mỗi câu (0–120 s), hạt giống và khoảng số vùng (5–12), nút "Tiếp tục ván" nếu có save, bật/tắt phim, nhập bank JSON, tải số liệu câu trả lời, ô online, chuyển ngôn ngữ.
- `loadBanks()`: vi = `bank_vi`, `bank_vi_genz`, `bank_vi_gemini` và extension `bank_vi_youtube` (youtube gắn trước, gemini gắn sau; `main.js` và `tools/recalibrate.mjs` phải giữ cùng thứ tự), `bank_lotr`; en = `bank_en_krillion`. Deck vi `{genz 3, gemini 3, youtube 1, vi 2, lotr 1}`, en `{krillion 3, lotr 1}`.
- `start(saved)`: dựng `world`, `pickRegions`, `R.createGame`, `world.resetBoard()`, đặt người, quân, nhẫn; `intro` và lời dẫn vùng đầu; `saveGame()`.
- Vòng lượt: `rollTurn` → `askRingPass` → `showDie` → chọn nhánh ở ngã ba (`chooseLane`, camera `focusFork`) → `world.movePawn` → `R.applyMove` + `pickRing` + `world.setRing` → vào vùng mới (`moria` và lời dẫn) → `landOn(pid, type)` → `endTurn` (kiểm tra thua; `R.nextTurn`; lưu ván).
  - `pickRing(pid, path)`: `R.applyMove` đã đặt `ring.holder`, nên đầu hàm phải `if (st.ring.holder === pid) { syncRing(); return; }` để nhẫn 3D chuyển lên quân.
- Sự kiện trong `landOn`: `enc = encounterOf(type, region)`. Trial, peril, trap, deadly lấy quái trong kho vùng; `gate` lấy boss của vùng (cố định theo seed, `rngFrom(boardSeed, 900+ri)`); `doom` lấy boss cuối (`pickBoss`). Sau đó `world.dive`, hiện lời dẫn và hiệu ứng, rồi xử lý theo loại: thử thách (thẻ nguy hiểm, câu hỏi, `encounterFx`, cứu bạn), hiểm cảnh (cả nhóm trả lời), bẫy (`trapped`), kỵ sĩ đen, tử địa (`fallPlayer`), cổng hi sinh (`gateSacrifice` hoặc liều), núi lửa (`doom`).
- `flushShifts()` chạy sau khi đóng panel: các `pendingMoves` (đổi chỗ, kéo đồng đội do quái) rồi `st._pendingShift`, mỗi bước `movePawn` + `applyMove` + `pickRing`.
- Panel quiz (`UIS`/`ui`): `say, choice, ask, pick, result, note`. `ask()` thử `Q.lookup` → `learned` (localStorage `paperring.learned`) → `modelHit` → `judgeUnlisted` (trang "Ý tôi là …", trả `true`, `false` hoặc chỉ số gợi ý). `recordAnswer` ghi `paperring.answers`.
- Nút hô ở ô cuối (`doom`): `choice(T.title, [T.shout], {big: true})`; chữ hiện là `T.shout` trong `src/i18n.js` (vi "Hô to: Giấy không rách, bóng không thắng!", en "Shout: Paper holds, the dark folds!").
- Lưu ván (`saveGame/readSave`): `localStorage paperring.save` = `{v:4, lang, ts, cfg, st}`. Ghi đầu mỗi lượt, xoá khi hết ván, bỏ qua khi online hoặc `?auto`. `readSave` chỉ nhận `v === 4`. Nút `#resumeBtn`.

### Online
- `src/net.js`: `openRoom(role, code, kind)` với kind `'peer'` (PeerJS, id host `paperring1-` + mã 5 ký tự) hoặc `'local'` (BroadcastChannel, 2 tab cùng trình duyệt). Phòng có `send/broadcast/onJoin/onLeave/onMessage/leave`. `openChat(room, {...})` giới hạn 200 ký tự, 400 ms mỗi tin. `cleanText/cleanName`. Vá bảo mật đã làm: kiểm tra mọi tin máy khách gửi lên.
- **Host quyết định mọi thứ**, máy khách chỉ hiển thị và gửi thao tác. Host bọc các hàm `World` (`WORLD_METHODS`) để phát `{t:'w', m, a}`, phát `st` mỗi lần `drawHud`, phát `msg/die/story/panel/board`. Mọi trang tương tác là renderer trong `UIS`; `ui(kind, args, actor)` hiện trang cho mọi máy, chỉ máy giữ ghế `actor` có nút thật (`cfg.players[i].owner` = `'local'` hoặc id máy khách). Host chờ `{t:'uiRes'}` và kiểm tra theo `VALID`. Máy khách rời phòng: ghế về host, trang đang chờ nhận `FALLBACK`. Đáp án ngoài bảng: host làm trọng tài (`pick` với actor null, `VALID.pick` nhận `true` hoặc chỉ số trong `offer`).
- Tin máy khách gửi lên chỉ có `hello`, `uiRes`, `doRoll`, và `chat` (kiểm tra ở `hostMessage` và `room.onMessage` của chat). Máy khách dựng DOM bằng `h()` (`textContent`), không dùng innerHTML từ mạng.
- `src/chat.js` (`initChat`): ô chat góc phải, Enter gửi, dòng hệ thống khi vào/rời. `src/voice.js` (`initVoice`): voice mesh qua PeerJS (`room.peer.call`), "Vào voice" chỉ nghe, "Bật mic" mới xin quyền micro. `?net=local` khoá voice. Gắn trong `main.js` bằng `attachNetChat(net, myName)`, gỡ bằng `detachNetChat()`.

### Bot và công cụ phụ
- `src/autoplay.js`: bot tự chơi cho `?auto` (bấm UI thật, chọn nhánh ngẫu nhiên, Cổng Hi Sinh liều 80%, giữ nhẫn 80%).
- `src/quiz.js`: `parseBank` (định dạng `# câu hỏi ~ gợi ý` và dòng `P:/T:/S:/R:/D:/K:`, `;` tách đáp án, `|` cho tên khác), `applyExtensions` (khối `# +` gắn vào câu có sẵn), `lookup` (quy tắc: có dấu, không dấu và bỏ từ chung đầu, Telex/VNI, khoá âm vùng miền, phần đầu/cuối của đúng một tên, lỗi gõ nhỏ), `suggest`, `importAny`, `Deck`, `fromKrillionRows`, `keyOf`.
- `src/judge.js` + `src/data/judge_model.js`: chấm offline khi `lookup` trả null (xem mục Model chấm).
- `tools/`: `test_rules.mjs`, `test_board.mjs` (kiểm thử luật, xem Kiểm thử), `shot.mjs` (chụp ảnh), `build_single.mjs` (bản 1 file), `build_vn_dives.mjs` và `build_krillion.mjs` (dựng bank), `recalibrate.mjs` (chỉnh độ hiếm từ số liệu thật), `qwen_audit.mjs` và `qwen_text.mjs` (soi đáp án bằng model cục bộ, xem `docs/AUDIT-QWEN4.md`), `train_judge/` (train model chấm).

## Dữ liệu câu hỏi
- Tiếng Việt: `src/data/bank_vi_genz.js` (gen Y/Z, 68 chủ đề), `bank_vi.js` (truyền thống, 34), `bank_vi_gemini.js` (144 chủ đề, cộng khối `# +` cho câu có sẵn). Bank Gemini **sinh ra** bởi `node tools/build_vn_dives.mjs data-src/krillion_vn_dives.json [file mới.json]`. Không sửa tay file này: sửa JSON hoặc danh sách MERGE/SKIP/DROP trong công cụ. `data-src/krillion_vn_dives.json` là bản Gemini 5.0.0 (bản 7); bản cũ `krillion_vn_dives_1.0.json`. `bank_vi_youtube.js` (5 chủ đề, source `'youtube'`) sửa tay được. Trung Địa: `bank_lotr.js` dạng `# EN || VI`.
- Tiếng Anh mặc định: `src/data/bank_en_krillion.js`, Krillion Daily Dive Dataset (StruggleYang, CC BY 4.0, 944 câu, mỗi hạng tối đa 10 đáp án mẫu). Tạo lại: clone github.com/StruggleYang/krillion-dataset rồi `node tools/build_krillion.mjs <đường dẫn krillion_dives.json>`. Không còn bank krillion-solver (đã xoá vì chưa có giấy phép).
- Sau khi sửa bank: mỗi câu phải có ít nhất 4 đáp án, không trùng tên trong một câu (`Q.keyOf` bỏ từ chung đầu, nên "Thanh Hưng" và "Đàm Vĩnh Hưng" đều thành `hung`). Sau đó train lại model chấm.
- Thu thập thêm (chưa chạy, cần internet): `tools/krillion_vn_pipeline.py` (Wikidata) và `tools/krillion_vn_viwiki.py` (vi.wikipedia, cần `--contact`). Gộp: `node tools/build_vn_dives.mjs data-src/krillion_vn_dives.json <file mới>.json` (luôn đưa cả file gốc).
- Số liệu câu trả lời thật: `localStorage paperring.answers` (nút tải ở màn hình bắt đầu), rồi `node tools/recalibrate.mjs file.json --min 30`.
- Cú pháp và thang độ hiếm tiếng Việt: DATA-VI.md.

## Model chấm offline
- `features(input, name)` (23 đặc trưng chuỗi) dùng chung cho train và trình duyệt. Model là 120 cây hồi quy (gradient boosting, sâu 4), chạy bằng JS thuần. `judge(prompt, s)` trả `accept` khi xác suất >= 0.95 và hơn đáp án thứ hai >= 0.3, `offer` khi >= 0.35 (trang "Ý bạn là").
- Train lại sau khi đổi bank (khoảng 1 phút trên CPU): `node tools/train_judge/gen.mjs && python3 tools/train_judge/train.py && node tools/train_judge/eval.mjs`. Cần `pip install scikit-learn numpy`. `train.py` ghi `src/data/judge_model.js` và tự kiểm tra cây xuất ra cho cùng xác suất với sklearn.
- Dữ liệu train sinh từ chính các bảng đáp án (tiếng Việt, Trung Địa, Krillion CC BY). Số đo bản 7 (`eval.mjs`, trên câu model chưa thấy): quy tắc nhận đúng 68,7% biến thể; quy tắc + model 82,8%; thêm 14,3% được gợi ý; nhận nhầm biến thể sang đáp án khác 0,2%; nhận nhầm đáp án lạ thành đáp án trong bảng 0,4%. Model 75 KB, nạp khoảng 10 ms.
- Ngưỡng `accept`, `margin`, `offer` ở `train.py` (thử nhanh: `node tools/train_judge/eval.mjs 0.97 0.5`).
- Giới hạn: model chỉ so chuỗi với đáp án có sẵn, không biết nghĩa. Đáp án đúng ngoài mọi bảng vẫn do nhóm bỏ phiếu. Biệt danh hoặc tên khác hẳn chữ chỉ khớp khi có trong `|`.

## Kiểm thử
- **Luật và bàn cờ (Node, không cần trình duyệt)**:
  - `node tools/test_board.mjs [số seed]`: cấu trúc mọi bàn (vùng đầu và cuối, ngã ba, ô gộp, nhánh Tử địa kết thúc bằng cổng, không cạnh treo).
  - `node tools/test_rules.mjs [số ván]`: mô phỏng ván ngẫu nhiên có hiệu ứng quái. Kiểm không lỗi, luôn kết thúc, vị trí hợp lệ, không trùng ô, trạng thái nhẫn nhất quán.
- **Bot tự chơi**: `?auto&players=2&skill=0.6&tick=60&lang=vi` (thêm `&seed=SỐ`, `&cine`, `&noautostart`, `&speed=…`). Kết quả ở `window.__metrics` và dòng `AUTOPLAY {...}` trong console khi hết ván: `turns, answers, tiers, lanes, gates, ringPasses, choices, fallen, races, errors, done, ms, over, win`. `window.__game.over` có `{win, scores}`.
- **Chụp ảnh**: `node tools/shot.mjs <url> <out.png> [--w 1280 --h 800 --wait 3000 --js "…" --jsfile f.js --frames N --interval ms --mobile]`. Mặc định dùng GPU (`--use-angle=d3d11`). Đặt `SHOT_SW=1` để dùng render phần mềm (SwiftShader, chậm hơn nhiều). `--js` chạy sau khi chờ `--wait` và in JSON, nên với bot cần đủ thời gian chờ.
- **Online không cần mạng**: hai tab cùng trình duyệt với `?net=local`. Tab 1 bấm Tạo phòng, tab 2 dán mã hoặc mở `?net=local&join=MÃ`. Headless: Playwright, một `browserContext`, hai trang, cờ `--disable-renderer-backgrounding --disable-background-timer-throttling` (thiếu thì tab nền dừng rAF). Voice không chạy ở `?net=local`.
- **Online thật**: bỏ `?net=local`, hai máy khác mạng, cần internet tới 0.peerjs.com. Chưa thử được trong môi trường làm việc.
- **Kiểm tra bank nhanh**: `node --input-type=module -e "import t from './src/data/bank_vi_genz.js'; import * as Q from './src/quiz.js'; console.log(Q.parseBank(t,{source:'genz'}).length)"` (chạy trong thư mục gốc repo; import bằng đường dẫn tương đối).
- **Bản 1 file**: `npm i --no-save esbuild && node tools/build_single.mjs` → `dist/paper-ring.html` (mở thẳng bằng trình duyệt hoặc qua http). `--entry`, `--out` để thử riêng. Không dùng `package.json`; `node_modules/` và `package-lock.json` có thể xoá sau khi build (`dist/` và `node_modules/` đã nằm trong `.gitignore`).
- **Cú pháp**: `node --check src/*.js tools/*.mjs`.
- Test cũ trong thư mục `test/` đã bỏ ở bản 8; kiểm thử dùng các công cụ trên.

## Debug
- `window.__game.st` (trạng thái), `window.__game.seed`, `window.__game.deck`, `window.__game.net` (phòng online), `window.__game.prompt` (câu đang hỏi), `window.__game.J.judge(prompt, 'chữ gõ')` (thử model chấm), `window.__game.{R, Q, J, banks, landOn, pickRing, rollTurn, flushShifts, endTurn, saveGame, cine, choice, msg}`.
- `window.__world`: ví dụ `__world.dive(4, {kind:'trial'})`, `__world.reveal(47)`, `__world.autoDispose = false`, `__world.built`, `__world.tiles`, `__world.pawns`, `__world.ringObj`.
- Cảnh báo "fromDrawing ... cut" và "runs off its box" trong console là cảnh báo bình thường của papercraft (phần hình ngoài khung), không phải lỗi.

## Quy ước
- Không đưa ảnh, logo, nhạc, lời thoại hay tên riêng từ phim hay sách vào game. Câu hô, cốt truyện và tên quái đều viết lại bằng lời riêng.
- Văn phong hiển thị (story, i18n, mô tả quái, boss, tộc): ấm, kể chuyện kiểu cổ tích, không khẩu hiệu. Tên Tolkien có sẵn trong mã được giữ, không thêm mới (liệt kê ở `docs/TEXT-REVIEW.md`).
- Mọi nguồn dữ liệu và thư viện phải ghi công ở `CREDITS.md`.
- Trước khi đổi luật: cập nhật `RULES.md`, chạy `test_rules.mjs` và `test_board.mjs`.
- Bộ skill đã dùng (quy trình làm game, không chép file vào game): `guizang-game-skill` (AGPL, không chép code), `threejs-*` (`github.com/majidmanzarpour/threejs-game-skills`). Các bước tạo ảnh, 3D hay nhạc bằng AI trong các bộ đó cần key trả phí, chưa dùng.

## Đợt 6 (bản 8, chủ dự án yêu cầu sau ván chơi thử)
Chi tiết: `docs/DESIGN-V8E.md`, `INTEGRATION-board3|world3|timer|menace.md`, `PLAYTHROUGH-AUDIT.md`, `MODEL-REVIEW.md` (Đợt 6).
- **Sau khi trả lời** chỉ hiện hạng độ hiếm + độ sâu, không hiện bảng đáp án (`main.js` trang `result`).
- **Bản đồ rừng nhánh** (`board.js`): mỗi vùng là mạng nhánh so le, tách xa (|x| tới ~88), gộp giữa đường, tụ về ô gộp. `BRIDGES` (hai đường cắt nhau không gộp, cầu vượt), ô `type:'loop'` + `loopTo` + `LOOPS` (đường dài đưa về nút rẽ trước, nhãn không lộ; không có cạnh tiến nên `distToEnd` vẫn đúng). `buildBoard(keys, seed, {difficulty})`, `createGame({difficulty})` → `st.difficulty` 1|2|3 (`?diff=`). Bảng số liệu ở INTEGRATION-board3.md. Vẽ phẳng: `node tools/draw_board.mjs`.
- **Sương mù 3 bước** (`src/fog.js`, `world.fogSteps`, `?fog=N`): mỗi quân sống thấy 3 bước tiến trên mọi nhánh, ô đã thấy được nhớ (`st.seen`, nằm trong save), ô chưa thấy dựng lười và bị mây giấy che; cầu vượt và `world.loopBack` cũng ở đây.
- **Đồng hồ ván** (`st.clock`, `cfg.timeLimit` phút, null = tự động vùng × 7/5/4, `?timer=`, debug `?timerx=`): hết giờ chưa tới đích thì cả nhóm thua (`over.reason:'time'`), host giữ, save v5. `?auto` không bật đồng hồ trừ khi có `&timer=`.
- **Quái dữ hơn**: `src/menace.js` (cỡ ×1.25–1.4, mắt sáng, rung màn hình, lao khi sai, co rúm khi đúng; `world.menace=false` tắt) và `src/faces.js` (mày giận, nanh, gai dùng chung cho 59 quái/boss).
- Còn thiếu / chưa kiểm: bản đồ Khó 12 vùng ~96 lượt đi thẳng (vượt mục tiêu 85); âm gầm chỉ kiểm bằng mã; cầu mới thử khi dịch quân bằng lệnh, chưa qua lượt thật; online hai máy thật, voice, nhạc; cân bằng độ khó chưa thử với người thật; thư mục rác `C:\c` do một agent tạo nhầm (xoá tay được).
