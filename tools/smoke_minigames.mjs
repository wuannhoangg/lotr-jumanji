import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_GAMES = [
  'runner', 'slice', 'dodge', 'cannon', 'fishing', 'stack', 'jumper', 'brawl', 'parry', 'tug',
  'snake', 'ski', 'archery', 'eagle', 'siege', 'breakout', 'rhythm', 'whack', 'raft', 'tetris',
  'caro', 'runelock', 'codebreaker', 'wordscroll', 'wager', 'merge2048', 'mines', 'memory',
  'crossword', 'hangman',
];
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const args = process.argv.slice(2);
const games = args.filter((arg) => !arg.startsWith('--'));
const modes = args.includes('--mobile')
  ? ['mobile', 'landscape']
  : args.includes('--desktop')
    ? ['desktop']
    : ['desktop', 'mobile', 'landscape'];

async function loadPw() {
  const roots = [];
  if (process.env.PW_DIR) roots.push(path.resolve(process.env.PW_DIR));
  roots.push(path.resolve(here, '..', '..', '_pw'));
  try { roots.push(path.join(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), '..')); } catch {}
  for (const dir of roots) {
    for (const base of [path.join(dir, 'node_modules'), dir]) {
      const file = path.join(base, 'playwright-core', 'index.mjs');
      if (fs.existsSync(file)) return import(pathToFileURL(file).href);
    }
  }
  try { return await import('playwright-core'); } catch {}
  throw new Error('Không tìm thấy playwright-core. Cài trong thư mục riêng rồi đặt PW_DIR=<thư mục đó>.');
}

function startServer() {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
    if (pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
    const file = path.resolve(root, `.${pathname}`);
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.stat(file, (err, stat) => {
      if (err || !stat.isFile()) { res.writeHead(404).end('Not found'); return; }
      res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve({ server, url: `http://127.0.0.1:${server.address().port}/tools/minigame-test.html` });
    });
  });
}

function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

async function startGame(page, mobile) {
  const start = page.getByRole('button', { name: /^(bắt đầu|start|play|chơi)$/i }).first();
  if (await start.isVisible().catch(() => false)) {
    await start.click();
    return;
  }
  const canvas = page.locator('.mg-stage canvas').first();
  const target = await canvas.isVisible().catch(() => false) ? canvas : page.locator('.mg-stage').first();
  const box = await target.boundingBox().catch(() => null);
  if (box) {
    if (mobile) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
    else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
  }
}

async function canvasState(page) {
  return page.evaluate(() => {
    const canvases = [...document.querySelectorAll('.mg-stage canvas')].filter((canvas) => canvas.width > 0 && canvas.height > 0);
    const canvas = canvases.sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (!canvas) return { found: false, colors: 0 };
    const box = canvas.getBoundingClientRect();
    const fit = box.left >= -1 && box.top >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1;
    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return { found: true, fit, colors: 0, image: '', hud: '' };
      const { width, height } = canvas;
      const pixels = ctx.getImageData(0, 0, width, height).data;
      const sample = (x0, y0, x1, y1, cols, rows) => {
        let hash = 2166136261;
        const colors = new Set();
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const x = Math.min(width - 1, Math.floor(x0 + (x1 - x0) * col / cols));
            const y = Math.min(height - 1, Math.floor(y0 + (y1 - y0) * row / rows));
            const i = (y * width + x) * 4;
            const color = `${pixels[i]},${pixels[i + 1]},${pixels[i + 2]},${pixels[i + 3]}`;
            colors.add(color);
            for (const channel of pixels.subarray(i, i + 4)) hash = Math.imul(hash ^ channel, 16777619) >>> 0;
          }
        }
        return { hash: hash.toString(16), colors: colors.size };
      };
      const image = sample(0, 0, width, height, 32, 24);
      const hud = sample(0, 0, width, Math.max(1, height * 0.22), 24, 5);
      return { found: true, fit, colors: image.colors, image: image.hash, hud: hud.hash };
    } catch (error) {
      return { found: true, fit, colors: 0, image: '', hud: '', error: error.message };
    }
  });
}

async function visualState(page) {
  const canvas = await canvasState(page);
  if (canvas.found) return { ...canvas, dom: await page.locator('.mg-stage').innerText().catch(() => '') };
  const stage = page.locator('.mg-stage').first();
  const box = await stage.boundingBox().catch(() => null);
  if (!box) return { found: false, fit: false, image: '', hud: '', dom: '' };
  try {
    const image = await stage.screenshot({ timeout: 2000 });
    const hudHeight = Math.max(1, Math.min(box.height * 0.22, 240));
    const hud = await page.screenshot({
      clip: { x: box.x, y: box.y, width: Math.max(1, box.width), height: hudHeight },
      timeout: 2000,
    });
    return {
      found: true,
      fit: box.x >= -1 && box.x + box.width <= page.viewportSize().width + 1,
      colors: 0,
      image: crypto.createHash('sha1').update(image).digest('hex'),
      hud: crypto.createHash('sha1').update(hud).digest('hex'),
      dom: await stage.innerText().catch(() => ''),
    };
  } catch (error) {
    return { found: true, fit: false, image: '', hud: '', dom: '', error: error.message };
  }
}

function hudKey(state) {
  return `${state.dom.replace(/\s+/g, ' ').trim()}|${state.hud}`;
}

async function touchButtonState(page) {
  return page.locator('.mg-stage button:visible, .mg-stage [role="button"]:visible').evaluateAll((buttons) =>
    buttons.map((button) => {
      const box = button.getBoundingClientRect();
      return {
        x: Math.round(box.x), y: Math.round(box.y), right: Math.round(box.right), bottom: Math.round(box.bottom),
        width: Math.round(box.width), height: Math.round(box.height),
        label: (button.innerText || button.getAttribute('aria-label') || '').trim(),
        key: button.hasAttribute('data-key'), cell: button.hasAttribute('data-cell'),
      };
    }));
}

const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'a', 'd', 'w', 's', 'Enter'];

async function randomInput(page, random, mobile, count) {
  const buttons = page.locator('.mg-stage button:visible:enabled, .mg-stage [role="button"]:visible'); // a disabled button only burns the tap timeout
  const buttonCount = await buttons.count().catch(() => 0);
  if (buttonCount && count % 3 === 0) {
    const button = buttons.nth(Math.floor(random() * buttonCount));
    if (mobile) await button.tap({ timeout: 800 }).catch(() => {});
    else await button.click({ timeout: 800 }).catch(() => {});
    return;
  }
  const canvas = page.locator('.mg-stage canvas').first();
  const visibleCanvas = await canvas.isVisible().catch(() => false);
  const target = visibleCanvas ? canvas : page.locator('.mg-stage').first();
  const box = await target.boundingBox().catch(() => null);
  if (!box) {
    await page.keyboard.press(keys[Math.floor(random() * keys.length)]).catch(() => {});
    return;
  }
  const x = box.x + 4 + random() * Math.max(1, box.width - 8);
  const y = box.y + 4 + random() * Math.max(1, box.height - 8);
  if (mobile) {
    if (count % 2 === 0) await page.keyboard.press(keys[Math.floor(random() * keys.length)]).catch(() => {});
    await page.touchscreen.tap(x, y).catch(() => {});
    return;
  }
  switch (Math.floor(random() * 4)) {
    case 0:
      await page.mouse.click(x, y);
      break;
    case 1:
      await page.keyboard.press(keys[Math.floor(random() * keys.length)]);
      break;
    case 2:
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(box.x + random() * box.width, box.y + random() * box.height, { steps: 3 });
      await page.mouse.up();
      break;
    default:
      await page.mouse.move(x, y);
  }
}

async function drive(page, ms, random, mobile, startCount = 0) {
  const until = Date.now() + ms;
  let count = startCount;
  while (Date.now() < until) {
    await randomInput(page, random, mobile, count++);
    await page.waitForTimeout(140 + Math.floor(random() * 180));
  }
  return count;
}

async function runGame(browser, baseUrl, id, mode, phone) {
  const mobile = mode !== 'desktop';
  const viewport = mode === 'landscape' ? { width: 844, height: 390 }
    : mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 };
  const context = await browser.newContext({
    ...(phone ? {
      userAgent: phone.userAgent,
      deviceScaleFactor: phone.deviceScaleFactor,
      screen: viewport,
    } : {}),
    viewport,
    hasTouch: mobile,
    isMobile: mobile,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console.error: ${message.text()}`); });
  const failures = [];
  const random = makeRandom([...id, mode].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261));
  try {
    await page.goto(`${baseUrl}?game=${encodeURIComponent(id)}&seed=13013`, { waitUntil: 'load', timeout: 20000 });
    await page.addStyleTag({ content: `#bar, #log { display: none !important; }
      @media (orientation: landscape) and (max-height: 500px) {
        html, body { height: 100dvh !important; overflow: hidden !important; }
        body { padding: 0 !important; }
      }` });
    await page.waitForTimeout(150);
    await startGame(page, mobile);
    await page.waitForTimeout(250);

    const initialVisual = await visualState(page);
    if (!initialVisual.found) failures.push('không thấy màn trò chơi sau khi bắt đầu');
    else if (initialVisual.error) failures.push(`không đọc được màn trò chơi: ${initialVisual.error}`);

    const buttons = await touchButtonState(page);
    if (mobile) {
      // QWERTY keys may be narrow (10 per row) and board cells follow the grid; everything else needs 44 px.
      const small = buttons.filter((button) => (button.key ? button.width < 28 || button.height < 40
        : !button.cell && (button.width < 44 || button.height < 44)));
      if (small.length) failures.push(`nút cảm ứng dưới 44 px: ${small.slice(0, 3).map((button) => `${button.label || '(không nhãn)'} ${button.width}x${button.height}`).join(', ')}`);
    }
    if (mode === 'landscape') {
      const outside = buttons.filter((button) => button.x < 0 || button.y < 0
        || button.right > viewport.width || button.bottom > viewport.height);
      if (outside.length) failures.push(`nút cảm ứng ngoài viewport: ${outside.slice(0, 3).map((button) => `${button.label || '(không nhãn)'} @${button.x},${button.y}`).join(', ')}`);
      const pageHeight = await page.evaluate(() => document.scrollingElement?.scrollHeight || 0);
      if (pageHeight > viewport.height + 1) failures.push(`phải cuộn dọc (${pageHeight}px > ${viewport.height}px)`);
    }

    const initialHud = hudKey(initialVisual);
    let inputCount = await drive(page, 4000, random, mobile);
    const liveVisual = await visualState(page);
    const liveHud = hudKey(liveVisual);
    if (!liveVisual.found) failures.push('màn trò chơi biến mất trong 4 giây đầu');
    if (liveVisual.found && !liveVisual.fit) failures.push('canvas/màn trò chơi không nằm gọn ngang trong viewport');
    if (liveVisual.found && liveVisual.image === initialVisual.image) failures.push('màn trò chơi không đổi trong 4 giây đầu vào');
    if (liveHud === initialHud) failures.push('HUD/đồng hồ không đổi trong 4 giây đầu');

    await drive(page, 2000, random, mobile, inputCount);
    const afterInput = await visualState(page);
    if (!afterInput.found) failures.push('không thấy màn trò chơi sau khi nhập');
    if (errors.length) failures.push(...errors.slice(0, 3));
  } catch (error) {
    failures.push(error.message);
  } finally {
    await context.close();
  }
  return { id, mode, pass: failures.length === 0, detail: failures.join('; ') };
}

const results = [];
let browser;
let server;
try {
  const pw = await loadPw();
  const phone = pw.devices['iPhone 13'];
  if (!phone) throw new Error('Playwright không có thiết bị iPhone 13.');
  const chromeWin = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const chromePath = process.env.CHROME_PATH || (fs.existsSync(chromeWin) ? chromeWin : undefined);
  browser = await pw.chromium.launch({
    ...(chromePath ? { executablePath: chromePath } : {}),
    headless: true,
    args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling'],
  });
  const local = await startServer();
  server = local.server;
  for (const mode of modes) {
    for (const id of (games.length ? games : DEFAULT_GAMES)) results.push(await runGame(browser, local.url, id, mode, phone));
  }
} catch (error) {
  console.error(`Smoke test không chạy được: ${error.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
}

if (results.length) {
  console.log(`\n${'THIẾT BỊ'.padEnd(10)} ${'ID'.padEnd(12)} ${'KẾT QUẢ'.padEnd(8)} CHI TIẾT`);
  for (const row of results) console.log(`${row.mode.padEnd(10)} ${row.id.padEnd(12)} ${(row.pass ? 'PASS' : 'FAIL').padEnd(8)} ${row.detail}`);
  if (results.some((row) => !row.pass)) process.exitCode = 1;
}
