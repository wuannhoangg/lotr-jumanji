// Kiểm cú pháp mọi file .js/.mjs của game.
//   node tools/check_syntax.mjs
// Vì sao cần: repo không có package.json "type":"module", nên `node --check src/x.js` chạy thẳng trên file .js
// KHÔNG bắt được lỗi cú pháp (đã gặp: chuỗi 'can't' trong races.js lọt qua với mã thoát 0). Script này chép từng file
// sang một thư mục tạm với đuôi .mjs (đọc đúng là ES module) rồi chạy `node --check` trên bản chép.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIRS = ['src', 'src/minigames', 'src/films', 'tools', 'tools/train_judge'];
const files = [];
for (const d of DIRS) {
  const dir = path.join(root, d);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) if (/\.m?js$/.test(f) && fs.statSync(path.join(dir, f)).isFile()) files.push(path.join(d, f));
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chk-'));
let bad = 0;
for (const f of files) {
  const copy = path.join(tmp, f.replace(/[\\/]/g, '_') + '.mjs');
  fs.copyFileSync(path.join(root, f), copy);
  const r = spawnSync(process.execPath, ['--check', copy], { encoding: 'utf8' });
  if (r.status !== 0 || (r.stderr && r.stderr.trim())) { bad++; console.log('LỖI', f + '\n' + (r.stderr || '').split('\n').slice(0, 4).join('\n')); }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} file lỗi cú pháp (trên ${files.length} file)` : `all checks passed (${files.length} file)`);
process.exit(bad ? 1 : 0);
