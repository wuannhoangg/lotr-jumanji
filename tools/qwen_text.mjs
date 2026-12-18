// Nhờ qwen4 (basalt, máy bạn) soạn chữ song ngữ cho 10 vùng: lời dẫn + tên/gợi ý các lối đi theo loại.
// node tools/qwen_text.mjs [--out <tệp .json>]   (chạy lại sẽ bỏ qua vùng đã xong)
// Thư mục làm việc: biến môi trường PAPERRING_WORK (mặc định <thư mục tạm của hệ điều hành>/paperring); mặc định --out = <làm việc>/out/text_v8.json.
// Kết quả là NHÁP: người đọc sửa lại trước khi dùng.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = arg('out', path.join(process.env.PAPERRING_WORK || path.join(os.tmpdir(), 'paperring'), 'out', 'text_v8.json'));
const URL = (arg('url', 'http://127.0.0.1:8081')) + '/v1/chat/completions';
const REGIONS = [
  ['hills', 'Đồi xanh và làng nhỏ yên bình, nơi cuộc hành trình bắt đầu', 'Green Hills and a quiet village where the journey begins'],
  ['oldforest', 'Rừng già, cây cối nâu sẫm không thích người lạ, có quán trọ bên đường', 'The Old Forest, dark trees that dislike strangers, an inn by the road'],
  ['windpeak', 'Đỉnh đồi đầy gió và tàn tích đá cổ, đêm có bóng đen leo lên', 'A windswept hill of ancient stone ruins where shadows climb at night'],
  ['mines', 'Mỏ hầm sâu dưới núi, hang tinh thể, tiếng vọng và một thứ đang thức dậy', 'Deep mines under the mountain, crystal caves, echoes, and something waking'],
  ['goldwood', 'Rừng vàng bên dòng sông, bóng tối lùi lại một chút', 'A golden forest beside a river where the dark recedes a little'],
  ['highlands', 'Cao nguyên cỏ bát ngát, gió lớn, trống trận trong đêm mưa', 'Vast grass highlands, strong wind, war drums on a rainy night'],
  ['marsh', 'Đầm lầy chết, ánh đèn nhỏ dụ người nhìn quá lâu', 'The dead marsh, little lights that tempt you to look too long'],
  ['glassdesert', 'Sa mạc thuỷ tinh, cát lấp lánh sắc như dao, bão cát thuỷ tinh', 'A glass desert where the sand glitters sharp as knives'],
  ['snowpeaks', 'Núi tuyết và băng giá, cầu băng hẹp, gió cắt mặt', 'Snow peaks and ice, narrow ice bridges, wind that cuts the face'],
  ['volcano', 'Núi lửa cháy sém mép giấy, con mắt trên tháp đang tìm kiếm', 'A volcano where the paper scorches at the edges and an eye on a tower searches'],
];
const KINDS = { safe: 'đường dài an toàn, ít thưởng', boon: 'đường có lợi (nghỉ ngơi, phần thưởng, Bóng Tối giảm)', peril: 'đường có hại và ngắn hơn (bẫy, kỵ sĩ đen, thử thách) nhưng thưởng lớn ở cuối', deadly: 'đường TỬ, rất ngắn, thưởng lớn, có thể mất mạng, cuối đường là cổng cần người ở lại hi sinh' };
async function chat(prompt, max = 700) {
  const r = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'qwen4', messages: [{ role: 'user', content: prompt }], max_tokens: max, temperature: 0.7, reasoning_effort: 'none' }) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return (await r.json()).choices[0].message.content || '';
}
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { regions: {} };
for (const [key, vi, en] of REGIONS) {
  if (out.regions[key]?.ok) continue;
  const prompt = `Bạn viết chữ cho một game bàn cờ giấy 3D song ngữ Việt/Anh, giọng kể ấm, hơi cổ tích, ngắn gọn, KHÔNG chép lời thoại hay tên riêng từ phim hoặc sách.
Vùng đất: ${vi} (${en}).
Hãy trả về DUY NHẤT một khối JSON hợp lệ (không giải thích, không markdown) theo mẫu:
{"intro":{"vi":"2 câu mô tả vùng","en":"2 sentences"},
 "lanes":{
  "safe":[{"vi":{"name":"tên 2-4 từ","hint":"gợi ý dưới 10 từ"},"en":{"name":"2-4 words","hint":"under 10 words"}}, ... đúng 3 mục],
  "boon":[ ... 3 mục ],
  "peril":[ ... 3 mục ],
  "deadly":[ ... 3 mục ]}}
Ý nghĩa các loại lối: safe = ${KINDS.safe}; boon = ${KINDS.boon}; peril = ${KINDS.peril}; deadly = ${KINDS.deadly}.
Tên lối phải gắn với cảnh vùng này (ví dụ cầu, hẻm, suối, hang...). Tiếng Việt phải đúng dấu, tự nhiên. Bản tiếng Anh dịch sát.`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const txt = await chat(prompt, 900); const m = txt.match(/\{[\s\S]*\}/); const j = JSON.parse(m[0]);
      const okLanes = ['safe', 'boon', 'peril', 'deadly'].every((k) => Array.isArray(j.lanes?.[k]) && j.lanes[k].length >= 2 && j.lanes[k].every((l) => l.vi?.name && l.en?.name));
      if (!okLanes || !j.intro?.vi || !j.intro?.en) throw new Error('thiếu trường');
      out.regions[key] = { ok: true, ...j }; fs.mkdirSync(OUT.replace(/[\\/][^\\/]*$/, ''), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('xong', key); break;
    } catch (e) { console.error('lỗi', key, 'lần', attempt + 1, e.message); }
  }
}
console.log('hoàn tất:', Object.values(out.regions).filter((r) => r.ok).length, '/', REGIONS.length, '->', OUT);
