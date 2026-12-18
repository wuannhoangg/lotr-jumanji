// Gộp dữ liệu Krillion tiếng Việt dạng JSON vào game.
//   node tools/build_vn_dives.mjs <file.json> [file2.json ...]
// Nhận 2 định dạng:
//   1) krillion_vn_dives.json (Gemini tổng hợp): { metadata, dives: [{ prompts: [{ id, prompt, qualifiers, answers: [{ canonical, aliases, tier }] }] }] }
//   2) đầu ra của tools/krillion_vn_pipeline.py: [{ id, prompt, qualifiers, answers: [...] }]
// Ghi ra src/data/bank_vi_gemini.js:
//   - chủ đề mới: khối "# câu hỏi ~ gợi ý" như các bank khác
//   - chủ đề trùng với bank_vi.js / bank_vi_genz.js: khối "# + <câu hỏi có sẵn>", chỉ chứa đáp án CHƯA có;
//     main.js gắn các đáp án này vào câu có sẵn (Q.applyExtensions), độ hiếm của đáp án có sẵn giữ nguyên.
// Bỏ trùng theo Q.keyOf (bỏ dấu, bỏ ký tự đặc biệt) trong cùng chủ đề và giữa các file.
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const Q = await import(pathToFileURL(path.join(root, 'src/quiz.js')).href);
const viText = (await import(pathToFileURL(path.join(root, 'src/data/bank_vi.js')).href)).default;
const genzText = (await import(pathToFileURL(path.join(root, 'src/data/bank_vi_genz.js')).href)).default;
const ytText = (await import(pathToFileURL(path.join(root, 'src/data/bank_vi_youtube.js')).href)).default;
const existing = [...Q.parseBank(viText, { source: 'vi' }), ...Q.parseBank(genzText, { source: 'genz' }), ...Q.parseBank(ytText, { source: 'youtube' }).filter((p) => !p.q.startsWith('+ '))];

// Chủ đề Gemini trùng hẳn với câu có sẵn (đã đọc tay ngày 17/12/2026): id Gemini -> câu hỏi có sẵn (đầu câu).
// Chủ đề chỉ trùng một phần nhưng phạm vi khác (vd "vua hoặc hoàng đế" so với "vua nhà Nguyễn") được giữ thành câu riêng.
const MERGE = {
  vn_geo_013: 'Kể tên một con phố bắt đầu bằng chữ "Hàng"', vn_geo_012: 'Kể tên một cây cầu nổi tiếng', vn_food_010: 'Kể tên một loại xôi',
  vn_geo_009: 'Kể tên một hồ ở Việt Nam', vn_geo_007: 'Kể tên một con đèo', vn_cul_006: 'Kể tên một trò chơi dân gian',
  vn_geo_005: 'Kể tên một hòn đảo hoặc quần đảo', vn_geo_004: 'Kể tên một ngọn núi hoặc đỉnh núi', vn_cul_004: 'Kể tên một nhạc cụ dân tộc',
  vn_pop_006: 'Kể tên một nhóm nhạc hoặc ban nhạc', vn_pop_003: 'Kể tên một gameshow hoặc chương trình truyền hình thực tế',
  vn_food_004: 'Kể tên một món chè', vn_geo_003: 'Kể tên một con sông', vn_his_003: 'Kể tên một danh tướng hoặc anh hùng',
  vn_food_002: 'Kể tên một loại bánh truyền thống', vn_lit_002: 'Kể tên một nhà văn hoặc nhà thơ', vn_food_001: 'Kể tên một món bún',
  vn_cul_001: 'Kể tên một trong 54 dân tộc', vn_his_001: 'Kể tên một triều đại hoặc nhà nước phong kiến', vn_biz_002: 'Kể tên một ngân hàng',
  vn_pop_001: 'Kể tên một bộ phim điện ảnh Việt Nam', vn_pop_002: 'Kể tên một bộ phim truyền hình Việt Nam',
  vn_geo_006: 'Kể tên một vườn quốc gia', vn_geo_008: 'Kể tên một di sản Việt Nam được UNESCO', vn_lit_004: 'Kể tên một truyện cổ tích',
  vn_food_005: 'Kể tên một loại trái cây', vn_nat_002: 'Kể tên một loại rau thơm', vn_nat_001: 'Kể tên một loài động vật quý hiếm',
  vn_cul_002: 'Kể tên một lễ hội hoặc ngày Tết', vn_lit_001: 'Kể tên một tác phẩm văn học Việt Nam',
  vn_lang_007: 'Kể tên một từ lóng của gen Z', vn_pop_012: 'Kể tên một YouTuber, streamer', vn_life_013: 'Kể tên một tựa game online mà gen 8x',
  vn_lit_007: 'Kể tên một bộ phim hoạt hình hoặc truyện tranh tuổi thơ', vn_life_003: 'Kể tên một món ăn vặt của học sinh trước cổng trường',
  auto_vn_rivers: 'Kể tên một con sông', auto_vn_national_parks: 'Kể tên một vườn quốc gia', auto_vn_writers: 'Kể tên một nhà văn hoặc nhà thơ',
  auto_vn_films: 'Kể tên một bộ phim điện ảnh Việt Nam', auto_vn_islands: 'Kể tên một hòn đảo hoặc quần đảo', auto_vn_tv_series: 'Kể tên một bộ phim truyền hình Việt Nam',
  // dữ liệu Gemini bản 5.0.0 (krillion_vn_dataset_v5.zip, đọc tay 17/12/2026)
  vn_food_033: 'Kể tên một món ăn đường phố Sài Gòn', vn_food_034: 'Kể tên một món đặc sản Đà Nẵng, Hội An hoặc Huế', vn_food_029: 'Kể tên một món đặc sản Đà Nẵng, Hội An hoặc Huế',
  vn_genz_008: 'Kể tên một chuỗi đồ ăn nhanh', vn_genz_019: 'Kể tên một loại nước ngọt hoặc nước giải khát đóng chai', vn_genz_020: 'Kể tên một loại nước ngọt hoặc nước giải khát đóng chai',
  vn_food_028: 'Kể tên một món nhậu hoặc món ăn kèm bia', vn_food_021: 'Kể tên một loại bánh mì kẹp', vn_genz_012: 'Kể tên một món đồ chơi hoặc trò giải trí tuổi thơ của 9x',
  vn_genz_027: 'Kể tên một thí sinh Anh Trai Vượt Ngàn Chông Gai mùa 1 hoặc Anh Trai Say Hi', vn_genz_024: 'Kể tên một nữ ca sĩ Việt Nam', vn_genz_023: 'Kể tên một nam ca sĩ Việt Nam', vn_genz_003: 'Kể tên một bài hát của ban nhạc Ngọt',
  vn_genz_009: 'Kể tên một ngày lễ hoặc ngày đặc biệt mà giới trẻ', vn_his_015: 'Kể tên một vị vua nhà Nguyễn', vn_his_011: 'Kể tên một người đỗ trạng nguyên',
  vn_genz_021: 'Kể tên một tựa game online mà gen 8x', vn_genz_018: 'Kể tên một bài hát của Sơn Tùng M-TP', vn_genz_034: 'Kể tên một YouTuber, streamer', vn_genz_011: 'Kể tên một YouTuber, streamer',
  vn_genz_033: 'Kể tên một từ lóng của gen Z', vn_genz_010: 'Kể tên một gameshow hoặc chương trình truyền hình thực tế', vn_genz_032: 'Kể tên một trào lưu mạng xã hội hoặc thử thách',
  vn_genz_007: 'Kể tên một bộ phim hoạt hình hoặc truyện tranh tuổi thơ', vn_genz_005: 'Kể tên một bộ phim hoạt hình hoặc truyện tranh tuổi thơ', vn_genz_004: 'Kể tên một nhóm nhạc hoặc ban nhạc',
  vn_life_020: 'Kể tên một mẫu xe máy phổ biến', vn_edu_001: 'Kể tên một trường THPT chuyên', vn_biz_008: 'Kể tên một thương hiệu thời trang hoặc giày dép Việt Nam', vn_genz_029: 'Kể tên một bộ phim điện ảnh Việt Nam',
};
// Bỏ hẳn: trùng với 2 câu có sẵn cùng lúc (quận cũ TP.HCM và quận cũ Hà Nội là 2 câu riêng).
const SKIP = new Set(['vn_geo_022']);
// Đáp án bỏ vì sai hoặc không kiểm chứng được (đọc tay 17/12/2026). id -> tên (canonical) hoặc '*' = bỏ cả chủ đề đó.
const DROP = {
  vn_genz_003: '*', // bài "của Ngọt" không có trong danh sách bài Ngọt đã đối chiếu (Chiều Hồ Tây, Limo, Ngã Tư Không Đèn...): bỏ hết
  vn_genz_018: ['Intro (m-tp M-TP)', 'You of Yesterday (Remix)', 'Skyler'],
  vn_his_011: ['Nguyễn Thị Duệ (Nữ trạng nguyên)', 'Phùng Khắc Khoan (Trạng Bùng)'], // không phải trạng nguyên chính thức
  vn_genz_024: ['Suni Hạ Linh', 'Bảo Trâm Idol', 'Phương Phương Thảo'], // trùng người đã có trong câu nữ ca sĩ
};
const LETTER = { Plankton: 'P', 'Too Clever': 'T', Schooler: 'S', Rare: 'R', 'Deep Cut': 'D', 'Deep cut': 'D', 'One in a Krillion': 'K' };
const ORDER = 'PTSRDK';
const clean = (s) => String(s || '').replace(/[;|`\n\r]/g, ' ').replace(/ ~ /g, ' - ').replace(/\s+/g, ' ').trim();
const junk = (a) => a.length < 3 || /^[\d\s/.-]+$/.test(a);

/** canonical + aliases -> danh sách tên: bỏ phần ngoặc thành tên riêng, bỏ bí danh trùng sau khi bỏ dấu. */
function namesOf(ans) {
  const can = clean(ans.canonical); const out = [can];
  const m = can.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
  if (m) { out.push(m[1].trim()); if (!/[/,]|\.\.\./.test(m[2]) && m[2].length > 2) out.push(m[2].trim()); }
  const base = m ? m[1] : can; if (base.includes(' / ')) for (const part of base.split(' / ')) if (Q.keyOf(part).length >= 3) out.push(part.trim());
  for (const a of [].concat(ans.aliases || [], ans.normalized_aliases || [])) { const c = clean(a); if (!junk(c) && Q.keyOf(c).length >= 4) out.push(c); }
  const seen = new Set(), names = [];
  for (const n of out) { const k = Q.keyOf(n); if (k && !seen.has(k)) { seen.add(k); names.push(n); } }
  return names;
}
function promptsOf(json, file) {
  const list = Array.isArray(json) ? json : (json.dives || []).flatMap((d) => d.prompts || []);
  return list.filter((p) => p && p.prompt && Array.isArray(p.answers)).map((p) => ({ ...p, file: path.basename(file) }));
}

const files = process.argv.slice(2);
if (!files.length) { console.error('Dùng: node tools/build_vn_dives.mjs <file.json> ...'); process.exit(1); }
const all = []; const seenIds = new Set();
for (const f of files) for (const p of promptsOf(JSON.parse(fs.readFileSync(f, 'utf8')), f)) {
  if (DROP[p.id] === '*') { console.log('bỏ chủ đề', p.id, '(xem DROP)'); continue; }
  if (SKIP.has(p.id)) { console.log('bỏ chủ đề', p.id, '(xem SKIP)'); continue; }
  if (seenIds.has(p.id)) { console.log('bỏ chủ đề trùng id', p.id); continue; } seenIds.add(p.id); all.push(p);
}

const blocks = [], stats = { prompts: 0, merged: 0, answers: 0, added: 0, dupAnswers: 0, junkPrompts: 0 };
const extTarget = new Map(); // câu có sẵn -> { names:Set, lines:{letter:[...]}, from:[] }
for (const p of all) {
  const target = MERGE[p.id] ? existing.find((e) => e.q.startsWith(MERGE[p.id])) : null;
  if (MERGE[p.id] && !target) console.warn('!! không tìm thấy câu có sẵn cho', p.id);
  const taken = new Set(target ? target.answers.flatMap((a) => a.names.map(Q.keyOf)) : []);
  let slot;
  if (target) { slot = extTarget.get(target.q); if (!slot) extTarget.set(target.q, (slot = { taken, lines: {}, from: [] })); slot.from.push(p.id); }
  else slot = { taken, lines: {}, from: [p.id] };
  let n = 0;
  for (const ans of p.answers) {
    stats.answers++;
    if (Array.isArray(DROP[p.id]) && DROP[p.id].includes(ans.canonical)) { stats.dropped = (stats.dropped || 0) + 1; continue; }
    const L = LETTER[ans.tier]; if (!L) continue;
    const names = namesOf(ans); if (!names.length) continue;
    if (names.some((x) => slot.taken.has(Q.keyOf(x)))) { stats.dupAnswers++; continue; }
    for (const x of names) slot.taken.add(Q.keyOf(x));
    (slot.lines[L] ||= []).push(names.join('|')); n++;
  }
  stats.added += n;
  if (target) { stats.merged++; continue; }
  if (n < 4) { stats.junkPrompts++; console.log('bỏ chủ đề ít đáp án', p.id); continue; }
  const hint = clean(p.qualifiers); const head = `# ${clean(p.prompt)}${hint && hint.length <= 120 && !/^Nguồn tự động/.test(hint) ? ' ~ ' + hint : ''}`;
  blocks.push([`// ${p.id} (${p.file})`, head, ...[...ORDER].filter((L) => slot.lines[L]).map((L) => `${L}: ${slot.lines[L].join('; ')}`)].join('\n'));
  stats.prompts++;
}
for (const [q, slot] of extTarget) {
  const body = [...ORDER].filter((L) => slot.lines[L]).map((L) => `${L}: ${slot.lines[L].join('; ')}`);
  if (body.length) blocks.push([`// thêm đáp án từ ${slot.from.join(', ')}`, `# + ${q}`, ...body].join('\n'));
}
const header = `// Dữ liệu Krillion tiếng Việt do Gemini tổng hợp (krillion_vn_dataset.zip và krillion_vn_dataset_v5.zip, người dùng gửi 17/12/2026),
// tạo bằng tools/build_vn_dives.mjs từ: ${files.map((f) => path.basename(f)).join(', ')}.
// ĐỘ HIẾM LÀ ƯỚC LƯỢNG CỦA GEMINI (file không ghi phương pháp, không phải số liệu người chơi thật).
// Chủ đề tạo bằng krillion_vn_pipeline.py (id auto_*) xếp hạng theo lượt xem vi.wikipedia 12 tháng.
// "# + câu hỏi" = thêm đáp án vào câu có sẵn trong bank_vi.js / bank_vi_genz.js / bank_vi_youtube.js. Xem DATA-VI.md.
`;
fs.writeFileSync(path.join(root, 'src/data/bank_vi_gemini.js'), header + 'export default String.raw`\n' + blocks.join('\n\n') + '\n`;\n');
console.log(JSON.stringify(stats));
