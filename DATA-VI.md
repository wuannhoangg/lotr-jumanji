# Dữ liệu câu hỏi tiếng Việt

## Đã tìm gì (17/12/2026)

| Tìm ở đâu | Kết quả |
|---|---|
| Web (Google/Bing qua công cụ tìm kiếm): "Krillion tiếng Việt", "Krillion Việt Nam", "trò chơi kể tên đáp án hiếm tiếng Việt" | Không có bản Krillion tiếng Việt chính thức, không có bộ dữ liệu nào có số liệu độ hiếm. |
| GitHub (tìm mã và kho) | Có một game Việt kiểu Krillion: `lam0603/krillion_tieng_viet` ("Đố Biển Sâu: Cuộc đua tiến hóa", Django, 2–16 người). Chỉ có danh sách đáp án cho khoảng 34 chủ đề kinh điển (tỉnh thành, nước Đông Nam Á, trái cây, con vật…), **không có bậc độ hiếm**, **không có giấy phép**. Không đóng gói vào game; chỉ ghi lại để bạn tham khảo hoặc xin phép. |
| Wikipedia tiếng Việt, Wikimedia pageviews, Hugging Face | Bị chặn từ máy làm việc này, nên không tính được độ phổ biến bằng lượt xem trang. |

Kết luận: **chưa có bộ Krillion tiếng Việt nào có độ hiếm thật**. Bản 4 có hai kho tự soạn (bản 5 và bản 7 thêm dữ liệu Gemini, bản 6 thêm chủ đề từ YouTube, xem các mục dưới):

| File | Nội dung | Số lượng |
|---|---|---|
| `src/data/bank_vi_genz.js` | Chủ đề gen Y / gen Z: quận huyện cũ ở Sài Gòn và Hà Nội, trường đại học, trường chuyên, trung tâm thương mại, cà phê, trà sữa, topping, đồ ăn vặt cổng trường, đồ ăn đường phố, mì gói, nước ngọt, app gọi xe, ví điện tử, sàn thương mại điện tử, mạng xã hội, nhà mạng, ngân hàng, hãng bay, xe máy, cửa hàng tiện lợi, đồ ăn nhanh, lẩu nướng, học tiếng Anh, game net, game mobile, ca sĩ rapper, bài của Sơn Tùng, bài của Đen, ban nhạc, gameshow, phim Việt, phim hoạt hình, đồ chơi 9x, từ lóng gen Z, YouTuber, cầu thủ, HLV đội tuyển, K-pop, Đà Lạt, đảo, phố Sài Gòn, nhân bánh mì, mồi nhậu, bia, app giao đồ ăn, nghề mơ ước, đồ ngày Tết, điện thoại, biển, local brand, chuỗi điện máy, phim truyền hình, Tây Bắc, đặc sản miền Trung, ô tô, báo điện tử, Marvel DC, app xem phim nghe nhạc, kiểu tóc, trào lưu mạng, ngày lễ của giới trẻ | 68 chủ đề, 2.084 đáp án |
| `src/data/bank_vi.js` | Chủ đề Việt Nam truyền thống (tỉnh, sông, núi, vua, lễ hội, món ăn…) từ bản v3 | 34 chủ đề, 1.205 đáp án |

Các đáp án tự soạn từ hiểu biết chung, cập nhật đến 2026. Sau cải cách hành chính 1/7/2025 không còn cấp quận huyện, nên câu hỏi ghi rõ "quận, huyện cũ". Khi soạn, mọi tên mà người soạn không chắc là có thật đều đã bị bỏ, kể cả khi bỏ làm câu hỏi ít đáp án hơn.

## Bản 5: dữ liệu Gemini tổng hợp (krillion_vn_dataset.zip)

Bạn gửi file `krillion_vn_dataset.zip` (Gemini làm): `krillion_vn_dives.json` (16 lượt lặn, 112 chủ đề, 4.214 đáp án, đủ 6 bậc), `krillion_vn_answers.csv` (cùng dữ liệu dạng bảng) và `krillion_vn_pipeline.py`.

| | Trước (v4) | Sau (v5) |
|---|---|---|
| Chủ đề tiếng Việt | 102 (68 gen Y/Z + 34 truyền thống) | 179 (thêm 77 chủ đề Gemini) |
| Đáp án | 3.462 | 6.804 |

Cách gộp (`node tools/build_vn_dives.mjs data-src/krillion_vn_dives.json` tạo ra `src/data/bank_vi_gemini.js`):
- 35 chủ đề Gemini trùng hẳn chủ đề có sẵn (sông, đèo, bún, chè, dân tộc, từ lóng gen Z, YouTuber, game quán net…, danh sách `MERGE` trong công cụ, đã đọc tay) không thành câu mới. Chỉ đáp án chưa có (492 cái) được thêm vào câu có sẵn bằng khối `# + <câu hỏi có sẵn>`; đáp án đã có giữ bậc cũ.
- 77 chủ đề còn lại thành câu mới, gợi ý lấy từ trường `qualifiers`.
- Bỏ trùng theo tên đã bỏ dấu và ký tự đặc biệt (872 đáp án trùng bị bỏ). Tên có ngoặc như "Giò lụa (Chả lụa)" được tách thêm thành "Giò lụa" và "Chả lụa"; tên "A / B" tách thành A và B. Bỏ bí danh quá ngắn (dưới 4 chữ cái) hoặc chỉ có số.
- Trong game, câu từ nguồn này ghi "Dữ liệu Gemini tổng hợp, độ hiếm do Gemini ước lượng"; câu có sẵn được thêm đáp án ghi thêm "có thêm đáp án từ dữ liệu Gemini". Nhật ký câu trả lời ghi nguồn `gemini`, `tools/recalibrate.mjs` đã đọc được nguồn này.

**Độ hiếm của dữ liệu Gemini cũng là ước lượng.** File không ghi cách xếp bậc và không có số liệu người chơi. Đã kiểm tra tay vài chủ đề (34 tỉnh thành sau sáp nhập 2025 và 29 tỉnh cũ: đúng và đủ), nhưng chưa kiểm tra hết 4.214 đáp án. Cần ghi câu trả lời thật rồi tính lại như mục dưới.

### Code thu thập thêm (`tools/krillion_vn_pipeline.py`)
Code của Gemini chỉ làm hai việc: hỏi Wikidata (query.wikidata.org) danh sách tên theo chủ đề, rồi lấy lượt xem 12 tháng trên vi.wikipedia (wikimedia.org) để xếp bậc: 10 % xem nhiều nhất là P, 10–18 % T, 18–45 % S, 45–75 % R, phần còn lại D, 1–2 tên ít xem nhất là K. Lượt xem Wikipedia chỉ là cách đo gần đúng độ quen thuộc.

**Chưa chạy được ở máy làm v5**: hai trang đó bị chặn ở đó. Đã sửa và thêm:
- Sửa lỗi bỏ nhầm mọi tên bắt đầu bằng chữ Q (Quang Dũng, Quảng Ninh…).
- Thêm `--templates` (chọn chủ đề), `--contact` (Wikimedia yêu cầu User-Agent có liên hệ thật; bản gốc để địa chỉ mẫu).
- Thêm 6 chủ đề: đại học, ca sĩ, cầu thủ, phim truyền hình, công ty, hòn đảo. Câu SPARQL mới chưa thử.

Chạy trên máy có internet:
```
pip install requests
python3 tools/krillion_vn_pipeline.py --fetch-sample --contact <email của bạn> --out data-src/expanded_vn_prompts.json
node tools/build_vn_dives.mjs data-src/krillion_vn_dives.json data-src/expanded_vn_prompts.json
```
Chủ đề Wikidata thường có rất nhiều tên lạ (trăm tên phim, tên nhà văn ít ai biết), nên đọc lại file sinh ra và bỏ bớt trước khi chơi. Chủ đề `auto_vn_rivers`, `auto_vn_films`, `auto_vn_writers`, `auto_vn_national_parks`, `auto_vn_islands`, `auto_vn_tv_series` được gộp vào câu có sẵn.

## Bản 6: chủ đề từ kênh YouTube Cương Quàng (@Xuanpac781)

Bạn gửi kênh https://www.youtube.com/@Xuanpac781/videos ngày 17/12/2026. Kênh có khoảng 478 video, nhiều video xếp hạng ca sĩ, nhạc, truyện tranh. File: `src/data/bank_vi_youtube.js`.

**Đã đọc gì.** Máy làm v6 không tải được YouTube trực tiếp (proxy chặn, trang video chuyển sang trang kiểm tra bot), nên chỉ đọc được lời thoại tự động bằng trình duyệt, từng video một:
- "AI LÀ NAM CA SĨ HAY NHẤT VIỆT NAM?" (5-rapgHeGWw): đọc hết. Bảng đấu khoảng 200 nam ca sĩ do người xem gửi, chung kết Duy Mạnh và Tuấn Hưng.
- "ĐI TÌM NỮ CA SĨ SỐ 1 VIỆT NAM?!" (roK-YX0OUR8): đọc hết. Vòng cuối có Hà Trần, Lệ Quyên, Hồng Nhung, Thu Minh, Hồ Quỳnh Hương, Uyên Linh, Bùi Lan Hương, Thu Phương, Mỹ Linh.
- "TIERLIST NHẠC NGỌT." (qyvlIMhPbfw): đọc 12 phút đầu trên 54 phút. Danh sách bài đầy đủ lấy từ trang mytour.vn về ban nhạc Ngọt.
- Các video còn lại chưa đọc. Chủ đề "nhân vật nữ Naruto" và phần thêm vào câu nước giải khát chỉ lấy ý từ tiêu đề và ảnh bìa video, đáp án tự soạn.
- Thí sinh Anh Trai Say Hi và Anh Trai Vượt Ngàn Chông Gai mùa 1: đối chiếu với Wikipedia tiếng Anh, vì nhiều ca sĩ trong bảng đấu là thí sinh hai chương trình này.

**Cách dùng nguồn.** Chỉ lấy tên người, tên bài, sự kiện. Câu hỏi và đáp án viết lại, không chép lời thoại (lời thoại tự động nhiều lỗi và nói tục).

**Độ hiếm dựa trên gì.** Ước lượng của người soạn về độ nổi tiếng chung, cộng tín hiệu trong video: tên streamer không biết (Trang Hàn, Phùng Ngọc Huy, Thái Lê Minh Hiếu, Sơn Ngọc Minh) xếp Sâu hoặc Krillion; tên bị loại vòng đầu xếp Hiếm; tên vào vòng cuối xếp Học sinh trở lên. Với Anh Trai: người vào chung kết, top đầu xếp Phổ biến, người bị loại sớm xếp Sâu. Chưa có số liệu người chơi thật.

**Đọc thêm video trên máy bạn.** Cài yt-dlp rồi chạy:

```
yt-dlp --write-auto-subs --sub-langs vi --skip-download -o "%(id)s.%(ext)s" https://www.youtube.com/@Xuanpac781/videos
```

Lệnh này tải phụ đề tự động tiếng Việt (file .vtt) của mọi video, không tải video. Đưa các file đó cho Claude Code, nhờ soạn câu theo cú pháp ở mục "Thêm câu hỏi" và thêm vào `bank_vi_youtube.js`.

## Bản 7: bản cập nhật Gemini (krillion_vn_dataset_v5.zip)

Bạn gửi zip thứ hai của Gemini ngày 17/12/2026. File dữ liệu mới là `data-src/krillion_vn_dives.json` (bản 5.0.0); file cũ giữ ở `data-src/krillion_vn_dives_1.0.json` để so sánh.

**So với bản 1.0.** Thêm 98 câu hỏi, sửa 22 câu cũ. Sau khi gộp và bỏ trùng: 67 chủ đề mới, 1.063 đáp án mới thêm vào chủ đề đã có. Tổng kho tiếng Việt từ 184 chủ đề / 7.060 đáp án lên 251 / 10.386.

**Đã bỏ và lý do** (xem `SKIP` và `DROP` trong `tools/build_vn_dives.mjs`):
- Cả khối bài hát của Ngọt: nhiều bài không có trong danh sách mytour.vn đã dùng ở bản 6, có bài ("Ngã Tư Không Đèn") là của ca sĩ khác.
- 3 bài gán cho Sơn Tùng không phải bài phát hành chính thức (một bản intro, một bản remix, một tên ca sĩ khác).
- 2 tên trong danh sách trạng nguyên không phải trạng nguyên chính thức (Nguyễn Thị Duệ, Phùng Khắc Khoan).
- 3 ca sĩ trùng với tên đã có nhưng viết khác.
- Chủ đề quận cũ: trùng với chủ đề quận huyện cũ đã có.

**Sửa chính tả bản 6:** Suni Hạ Linh (trước ghi Sunny), Bảo Trâm (trước ghi Bảo Châm); tên cũ giữ làm cách gõ khác.

**Chủ đề gần giống nhưng để riêng**, vì phạm vi khác nhau: hit V-Pop (so với `vn_pop_008`), HLV gồm cả CLB (`vn_spo_006`), game mobile và webgame (`vn_genz_022`), web và mạng xã hội (`vn_genz_014`), đường ở TP.HCM (`vn_geo_019`), siêu thị và TTTM (`vn_biz_006`), cà phê, trà sữa, rạp (`vn_biz_009`), ca sĩ 8x–9x (`vn_genz_001`), món Hà Nội (`vn_food_032`).

**Cần để ý:** chủ đề câu tục ngữ và câu meme có đáp án dài, khó gõ đúng. Bộ chấm offline (xem CLAUDE.md) đỡ được lỗi gõ, nhưng người chơi vẫn nên gõ gần đủ câu.

**Chạy công cụ Wikipedia tiếng Việt của Gemini trên máy bạn.** Công cụ ở `tools/krillion_vn_viwiki.py`, chưa chạy (máy làm v7 không vào được Wikipedia). Đã thêm tham số `--contact` để ghi email liên hệ vào User-Agent như Wikimedia yêu cầu:

```
pip install requests
python3 tools/krillion_vn_viwiki.py --fetch-viwiki --contact <email của bạn> --out expanded_viwiki_prompts.json
node tools/build_vn_dives.mjs data-src/krillion_vn_dives.json expanded_viwiki_prompts.json
node tools/train_judge/gen.mjs && python3 tools/train_judge/train.py && node tools/train_judge/eval.mjs
```

Lệnh build phải có cả hai file, vì nó viết lại `bank_vi_gemini.js` từ các file được đưa vào. Dòng cuối huấn luyện lại bộ chấm, nên chạy sau mỗi lần đổi kho câu hỏi.

## Số liệu hiện tại (đo bản 9, 2026-12-18)

Đo đúng cách `loadBanks()` trong `main.js` tải: `parseBank` cho `bank_vi` và `bank_vi_genz`, rồi `applyExtensions` cho `bank_vi_youtube` (gắn trước) và `bank_vi_gemini` (gắn sau), đếm `answers.length` của mọi câu.

| Nguồn | Chủ đề (câu mới) | Đáp án gốc | Đáp án thêm vào câu có sẵn |
|---|---|---|---|
| `bank_vi` | 34 | 1.205 | |
| `bank_vi_genz` | 68 | 2.084 | |
| `bank_vi_youtube` | 5 | 207 | 6 (vào câu nước giải khát) |
| `bank_vi_gemini` | 144 | 5.647 | 1.080 (vào câu có sẵn, kể cả 40 vào chủ đề youtube) |
| **Tổng** | **251** | | **10.229 đáp án** (9.143 gốc + 1.086 thêm) |

Con số 1.063 và 10.386 ở mục Bản 7 là số lúc gộp bản 5.0.0, trước khi vá (mục "Vá bank Gemini"). Bản tiếng Anh: 944 câu Krillion, mỗi hạng giữ tối đa 10 đáp án mẫu (30.021 đáp án mẫu; số đầy đủ của từng hạng lấy từ dataset).

Câu hỏi về Trung Địa (`bank_lotr.js`) đã bỏ hẳn ở bản 9: game nhắm người chơi Việt Nam đại chúng. Không còn bank nào nhắc tên riêng từ truyện hay phim trong câu hỏi tiếng Việt.

## Vá bank Gemini (`data-src/patches`)

Không sửa tay `src/data/bank_vi_gemini.js` (file sinh ra) và không sửa trực tiếp `data-src/krillion_vn_dives.json` khi nhiều người cùng làm. Viết một file vá `data-src/patches/<tên>.json` (hiện có `gemini-1.json`, `gemini-2.json`, `gemini-3.json`):

```
{ "<id câu>": { "prompt": "...", "qualifiers": "...", "remove": ["tên chính"], "add": [{ "tier": "Rare", "pick": "tên" }],
                "move": [{ "pick": "tên", "to": "Deep Cut" }], "dropPrompt": true } }
```

Tất cả trường đều tùy chọn. Chạy:

```
node tools/apply_vn_patches.mjs --dry data-src/patches/gemini-4.json     # xem trước, không ghi
node tools/apply_vn_patches.mjs data-src/patches/gemini-4.json
node tools/build_vn_dives.mjs data-src/krillion_vn_dives.json
node tools/train_judge/gen.mjs && python3 tools/train_judge/train.py && node tools/train_judge/eval.mjs
```

Script sửa `answers[]` (nguồn thật mà `build_vn_dives.mjs` đọc), rồi đồng bộ lại mẫu `tiers[].picks` (cắt 10 mỗi bậc) và số đếm. Sau khi vá, đo lại số liệu ở mục trên và sửa bảng.

**Cảnh báo khóa nối `MERGE`.** Chữ câu hỏi của `bank_vi.js` và `bank_vi_genz.js` là khóa nối: bảng `MERGE` trong `tools/build_vn_dives.mjs` và khối `# + <câu hỏi>` trong `bank_vi_gemini.js` tìm câu có sẵn bằng `startsWith` trên chữ đó. Đổi chữ một câu hỏi có sẵn mà không đổi `MERGE` thì đáp án Gemini thêm vào câu đó bị mất, và build in `!! không tìm thấy câu có sẵn cho <id>`. Sau mỗi lần sửa chữ câu hỏi hoặc build, đọc kỹ cảnh báo này.

## Độ hiếm dựa trên gì

Đây là **ước lượng**, không phải số liệu người chơi. Mỗi đáp án được xếp bậc theo câu hỏi: "trong 100 người Việt 18–35 tuổi được hỏi câu này, bao nhiêu người nói ra tên này đầu tiên?"

| Bậc | Ý nghĩa khi soạn | Gợi ý tỉ lệ người nói ra |
|---|---|---|
| P (Plankton) | Cái ai cũng nghĩ tới trước (Quận 1, Highlands, Shopee) | ≥ 15 % |
| S (Schooler) | Ai cũng biết nhưng ít khi là đáp án đầu tiên | 5–15 % |
| R (Rare) | Người ở đó hoặc người hay quan tâm mới nhớ ra | 1,5–5 % |
| D (Deep cut) | Ít người biết, thường là tên địa phương, tên cũ, chuỗi nhỏ | 0,5–1,5 % |
| K (Krillion) | Một hai đáp án hiếm nhất mà vẫn đúng (Nhà Bè, Ứng Hòa…) | < 0,5 % |

Căn cứ khi xếp: quy mô (số cửa hàng, dân số, lượt nghe), mức độ xuất hiện trên mạng xã hội và báo, và việc tên đó có thường được nhắc ở lứa tuổi gen Y/Z hay không. Chủ đề nào chưa có bậc K thì cứ để trống, không ép.

## Làm cho độ hiếm thành số liệu thật

1. Game tự ghi mỗi câu trả lời vào trình duyệt (tối đa 5.000 lượt).
2. Ở màn hình bắt đầu bấm **Tải số liệu câu trả lời** để lấy file JSON. Gom file từ nhiều người chơi.
3. Chạy `node tools/recalibrate.mjs answers1.json answers2.json --min 30`. Công cụ in tỉ lệ thật của từng đáp án, bậc mà tỉ lệ đó gợi ý (cùng thang ở bảng trên), và các đáp án ngoài bảng được chấp nhận nhiều lần để thêm vào.
4. Sửa file ngân hàng bằng tay theo kết quả (với dữ liệu Gemini: sửa `data-src/krillion_vn_dives.json` rồi chạy lại `tools/build_vn_dives.mjs`).

## Thêm câu hỏi

Cú pháp (giống `bank_vi.js`):

```
# Kể tên một ... ~ gợi ý (tuỳ chọn)
P: đáp án; đáp án|tên khác
S: ...
R: ...
D: ...
K: ...
```

Mỗi câu cần ít nhất 4 đáp án. Tên khác (viết tắt, tên tiếng Anh) để sau dấu `|`. Không dùng dấu `` ` `` trong file.
