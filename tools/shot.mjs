// Chụp ảnh trang bằng Chrome riêng của agent (không dùng chung Playwright MCP).
// node tools/shot.mjs <url> <out.png> [--w 1280] [--h 800] [--wait 3000] [--js "async()=>{...}"] [--jsfile f.js]
//   [--frames 3 --interval 2000]   (nhiều ảnh: out-1.png, out-2.png ...)  [--dpr 1]  [--mobile]
// In ra: lỗi console/pageerror, kết quả của --js (JSON). Ảnh nên lưu vào E:\paperring\shots\<tên>\.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const pw = await import(pathToFileURL('E:/paperring/tmp/pw/node_modules/playwright-core/index.mjs').href);
const a = process.argv.slice(2); const url = a[0], out = a[1];
const opt = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
if (!url || !out) { console.error('dùng: node tools/shot.mjs <url> <out.png> [--w --h --wait --js --jsfile --frames --interval]'); process.exit(2); }
const W = +opt('w', a.includes('--mobile') ? 390 : 1280), H = +opt('h', a.includes('--mobile') ? 844 : 800);
const frames = +opt('frames', 1), interval = +opt('interval', 2000), wait = +opt('wait', 3000);
let js = opt('js', null); const jf = opt('jsfile', null); if (jf) js = fs.readFileSync(jf, 'utf8');
const browser = await pw.chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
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
