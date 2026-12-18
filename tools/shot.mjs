// Chụp ảnh trang bằng Chrome riêng của agent (không dùng chung Playwright MCP).
// node tools/shot.mjs <url> <out.png> [--w 1280] [--h 800] [--wait 3000] [--js "async()=>{...}"] [--jsfile f.js]
//   [--frames 3 --interval 2000]   (nhiều ảnh: out-1.png, out-2.png ...)  [--dpr 1]  [--mobile]
// In ra: lỗi console/pageerror, kết quả của --js (JSON). Ảnh nên lưu vào một thư mục làm việc ngoài repo (không commit ảnh).
// Cần playwright-core: tìm theo thứ tự biến môi trường PW_DIR (thư mục chứa node_modules), rồi ../_pw/node_modules cạnh repo, rồi cài toàn cục.
// Trình duyệt: biến môi trường CHROME_PATH, hoặc Chrome mặc định của Windows nếu có, nếu không Playwright tự tìm.
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
async function loadPw() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const roots = [];
  if (process.env.PW_DIR) roots.push(path.resolve(process.env.PW_DIR));
  roots.push(path.resolve(here, '..', '..', '_pw'));
  try { roots.push(path.join(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), '..')); } catch {}
  for (const r of roots) {
    for (const base of [path.join(r, 'node_modules'), r]) {
      const f = path.join(base, 'playwright-core', 'index.mjs');
      if (fs.existsSync(f)) return import(pathToFileURL(f).href);
    }
  }
  try { return await import('playwright-core'); } catch {}
  console.error('Không tìm thấy playwright-core.\nCách 1: npm i playwright-core trong một thư mục riêng rồi đặt PW_DIR=<thư mục đó> (hoặc để ở ../_pw cạnh repo).\nCách 2: npm i -g playwright-core.\nCách 3: dùng Playwright MCP thay cho công cụ này.');
  process.exit(1);
}
const pw = await loadPw();
const chromeWin = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chromePath = process.env.CHROME_PATH || (fs.existsSync(chromeWin) ? chromeWin : undefined);
const a = process.argv.slice(2); const url = a[0], out = a[1];
const opt = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
if (!url || !out) { console.error('dùng: node tools/shot.mjs <url> <out.png> [--w --h --wait --js --jsfile --frames --interval]'); process.exit(2); }
const W = +opt('w', a.includes('--mobile') ? 390 : 1280), H = +opt('h', a.includes('--mobile') ? 844 : 800);
const frames = +opt('frames', 1), interval = +opt('interval', 2000), wait = +opt('wait', 3000);
let js = opt('js', null); const jf = opt('jsfile', null); if (jf) js = fs.readFileSync(jf, 'utf8');
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), headless: true,
  args: [...(process.env.SHOT_SW ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu-rasterization', '--enable-zero-copy']), '--ignore-gpu-blocklist', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +opt('dpr', 1) });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console.error: ' + m.text()); });
await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(wait);
let result = null;
if (js) { try { result = await page.evaluate(js.trim().startsWith('(') || js.trim().startsWith('async') ? `(${js})()` : js); } catch (e) { errs.push('js: ' + e.message); } }
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const files = [];
for (let i = 0; i < frames; i++) {
  if (i) await page.waitForTimeout(interval);
  const f = frames > 1 ? out.replace(/(\.png)$/i, `-${i + 1}$1`) : out; await page.screenshot({ path: f }); files.push(f);
}
console.log(JSON.stringify({ files, result, errors: errs.slice(0, 12), nerrors: errs.length }, null, 1));
await browser.close();
