// Kiểm tra đáp án tiếng Việt bằng model chạy máy (basalt + qwen4), miễn phí token.
// Chạy: node tools/qwen_audit.mjs [--out <tệp .jsonl>] [--limit N] [--batch 20] [--url http://127.0.0.1:8081]
// Thư mục làm việc: biến môi trường PAPERRING_WORK (mặc định <thư mục tạm của hệ điều hành>/paperring); mặc định --out = <làm việc>/out/audit_vi.jsonl.
// Kết quả là DANH SÁCH NGHI VẤN để người đọc lại, KHÔNG tự xoá gì. Chạy lại sẽ bỏ qua câu đã xong.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import * as Q from '../src/quiz.js';
import genz from '../src/data/bank_vi_genz.js';
import vi from '../src/data/bank_vi.js';
import gem from '../src/data/bank_vi_gemini.js';
import yt from '../src/data/bank_vi_youtube.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const WORK = process.env.PAPERRING_WORK || path.join(os.tmpdir(), 'paperring');
const OUT = arg('out', path.join(WORK, 'out', 'audit_vi.jsonl'));
const URL = arg('url', 'http://127.0.0.1:8081') + '/v1/chat/completions';
const BATCH = +arg('batch', 20);
const LIMIT = +arg('limit', 1e9);
const ONLY = arg('only', '');

// Cùng thứ tự với main.js: youtube gắn vào vi+genz trước, gemini gắn vào vi+genz+youtube sau.
const vi0 = Q.parseBank(vi, { source: 'vi', lang: 'vi' }), genz0 = Q.parseBank(genz, { source: 'genz', lang: 'vi' });
const [ytFresh] = Q.applyExtensions([...vi0, ...genz0], Q.parseBank(yt, { source: 'youtube', lang: 'vi' }));
const [gemFresh] = Q.applyExtensions([...vi0, ...genz0, ...ytFresh], Q.parseBank(gem, { source: 'gemini', lang: 'vi' }));
const all = [...genz0, ...vi0, ...ytFresh, ...gemFresh];

fs.mkdirSync(path.dirname(OUT), { recursive: true });
const done = new Set();
if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) { try { const r = JSON.parse(l); done.add(r.id + '#' + r.batch); } catch {} }

async function ask(question, names) {
  const list = names.map((n, i) => `${i + 1}. ${n}`).join('\n');
  const prompt = `Bạn là người kiểm tra dữ kiện cho một trò chơi đố vui Việt Nam.\nCâu hỏi: «${question}»\nDưới đây là các đáp án được ghi trong bảng:\n${list}\n\nHãy liệt kê số thứ tự của những đáp án mà bạn CHẮC CHẮN là SAI (không có thật, hoặc không thuộc nhóm mà câu hỏi hỏi, hoặc sai chính tả tên riêng đến mức không nhận ra). Đáp án đúng, hoặc bạn không chắc, thì KHÔNG liệt kê. Chỉ in một dòng JSON dạng {"sai":[3,7]}, nếu không có thì {"sai":[]}.`;
  const body = { model: 'qwen4', messages: [{ role: 'user', content: prompt }], max_tokens: 80, temperature: 0, reasoning_effort: 'none' };
  const r = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  const txt = j.choices[0].message.content || '';
  const m = txt.match(/\{[^}]*\}/);
  let wrong = [];
  try { wrong = (JSON.parse(m[0]).sai || []).filter((x) => Number.isInteger(x) && x >= 1 && x <= names.length); } catch { return { raw: txt, wrong: null }; }
  return { raw: txt, wrong };
}

let nreq = 0, nflag = 0;
const t0 = Date.now();
for (const q of all.slice(0, LIMIT)) {
  if (ONLY && q.id !== ONLY) continue;
  const items = [];
  for (const a of q.answers) items.push({ name: a.names[0], tier: a.tier });
  for (let b = 0; b * BATCH < items.length; b++) {
    const key = q.id + '#' + b;
    if (done.has(key)) continue;
    const chunk = items.slice(b * BATCH, (b + 1) * BATCH);
    let res;
    try { res = await ask(q.q, chunk.map((c) => c.name)); } catch (e) { console.error('lỗi', key, e.message); await new Promise((r) => setTimeout(r, 3000)); b--; continue; }
    const flagged = (res.wrong || []).map((i) => chunk[i - 1]);
    fs.appendFileSync(OUT, JSON.stringify({ id: q.id, source: q.source, q: q.q, batch: b, n: chunk.length, flagged, parsed: res.wrong !== null, raw: res.wrong === null ? res.raw : undefined }) + '\n');
    nreq++; nflag += flagged.length;
    if (nreq % 10 === 0) console.log(`[${((Date.now() - t0) / 60000).toFixed(1)} phút] ${nreq} lượt, ${nflag} nghi vấn, đang ở ${q.id}`);
  }
}
console.log('xong:', nreq, 'lượt,', nflag, 'nghi vấn ->', OUT);
