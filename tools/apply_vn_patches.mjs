// Áp các file vá (data-src/patches/*.json) vào data-src/krillion_vn_dives.json.
//   node tools/apply_vn_patches.mjs [--dry] data-src/patches/gemini-1.json data-src/patches/gemini-2.json ...
// Sau đó sinh lại bank: node tools/build_vn_dives.mjs data-src/krillion_vn_dives.json
//
// Định dạng file vá: { "<id prompt>": { prompt?, qualifiers?, remove?: [canonical], add?: [{tier, pick}],
//   move?: [{pick, to}], dropPrompt?, note? } }
// Nguồn thật mà build_vn_dives đọc là answers[] (canonical, aliases, tier, points); tiers[].picks chỉ là mẫu cắt
// tối đa 10 mỗi bậc nên script này sửa answers[] rồi đồng bộ lại picks và số đếm.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const files = args.filter((a) => !a.startsWith('--'));
if (!files.length) { console.error('Cần ít nhất một file vá.'); process.exit(2); }

const jsonPath = path.join(root, 'data-src/krillion_vn_dives.json');
const raw = fs.readFileSync(jsonPath, 'utf8');
const data = JSON.parse(raw);
const indent = /^\{\r?\n( +)"/.test(raw) ? raw.match(/^\{\r?\n( +)"/)[1].length : 0;

const TIERS = ['Plankton', 'Too Clever', 'Schooler', 'Rare', 'Deep Cut', 'One in a Krillion'];
// điểm theo bậc: lấy từ chính dữ liệu (mỗi bậc một giá trị phổ biến nhất)
const pts = {};
for (const d of data.dives) for (const p of d.prompts) for (const t of p.tiers || []) if (!(t.name in pts) && Number.isFinite(t.points)) pts[t.name] = t.points;

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const byId = new Map();
for (const d of data.dives) for (const p of d.prompts) byId.set(p.id, { p, d });

const log = { applied: 0, miss: [], prompts: new Set(), counts: { remove: 0, add: 0, move: 0, prompt: 0, qualifiers: 0, drop: 0 } };

function syncTiers(p) {
  // dựng lại tiers[] từ answers[]: giữ mẫu picks cũ còn tồn tại, bù cho đủ tối đa 10 từ answers
  for (const name of TIERS) {
    const members = p.answers.filter((a) => a.tier === name).map((a) => a.canonical);
    let t = (p.tiers || []).find((x) => x.name === name);
    if (!members.length) { if (t) p.tiers = p.tiers.filter((x) => x !== t); continue; }
    if (!t) { t = { name, points: pts[name], count: 0, picks: [] }; p.tiers = p.tiers || []; p.tiers.push(t); }
    const keep = (t.picks || []).filter((x) => members.includes(x));
    for (const m of members) if (keep.length < 10 && !keep.includes(m)) keep.push(m);
    t.picks = keep; t.count = members.length;
  }
  p.tiers.sort((a, b) => TIERS.indexOf(a.name) - TIERS.indexOf(b.name));
  p.accepted_answers = p.answers.length;
}

for (const f of files) {
  const patch = JSON.parse(fs.readFileSync(path.resolve(f), 'utf8'));
  for (const [id, op] of Object.entries(patch)) {
    const hit = byId.get(id);
    if (!hit) { log.miss.push(`${path.basename(f)} ${id}: không có id`); continue; }
    const { p, d } = hit; log.prompts.add(id);
    if (op.dropPrompt) { d.prompts = d.prompts.filter((x) => x !== p); byId.delete(id); log.counts.drop++; continue; }
    if (typeof op.prompt === 'string' && op.prompt.trim()) { p.prompt = op.prompt.trim(); log.counts.prompt++; }
    if (typeof op.qualifiers === 'string') { p.qualifiers = op.qualifiers; log.counts.qualifiers++; }
    for (const name of op.remove || []) {
      const i = p.answers.findIndex((a) => a.canonical === name);
      if (i < 0) { log.miss.push(`${path.basename(f)} ${id}: remove không khớp "${name}"`); continue; }
      p.answers.splice(i, 1); log.counts.remove++;
    }
    for (const m of op.move || []) {
      const a = p.answers.find((x) => x.canonical === m.pick);
      if (!a) { log.miss.push(`${path.basename(f)} ${id}: move không khớp "${m.pick}"`); continue; }
      if (!TIERS.includes(m.to)) { log.miss.push(`${path.basename(f)} ${id}: bậc lạ "${m.to}"`); continue; }
      a.tier = m.to; a.points = pts[m.to]; log.counts.move++;
    }
    for (const x of op.add || []) {
      if (!TIERS.includes(x.tier) || !x.pick) { log.miss.push(`${path.basename(f)} ${id}: add sai ${JSON.stringify(x)}`); continue; }
      if (p.answers.some((a) => a.canonical === x.pick || plain(a.canonical) === plain(x.pick))) { log.miss.push(`${path.basename(f)} ${id}: add đã có "${x.pick}"`); continue; }
      const al = [plain(x.pick)]; p.answers.push({ canonical: x.pick, aliases: al, tier: x.tier, points: pts[x.tier] }); log.counts.add++;
    }
    syncTiers(p); log.applied++;
  }
}

console.log(JSON.stringify({ prompts: log.prompts.size, ...log.counts, miss: log.miss.length }, null, 0));
for (const m of log.miss) console.log('  KHÔNG KHỚP:', m);
if (dry) { console.log('(--dry: chưa ghi file)'); process.exit(0); }
fs.writeFileSync(jsonPath, JSON.stringify(data, null, indent || undefined) + (raw.endsWith('\n') ? '\n' : ''));
console.log('đã ghi', path.relative(root, jsonPath));
