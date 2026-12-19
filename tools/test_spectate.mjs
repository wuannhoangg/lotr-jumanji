// Offline checks of spectating a paper trial (src/spectate.js, and the minigame branch of turnview.js validateSel):
// frames, state grids, hud lines, the rate and size limits, the cheers, the sender's pacer. Fake data only.
// Run: node tools/test_spectate.mjs
import { FRAME_MAX, PALETTE, CHEERS, GRID_CELLS_MAX, MG_MSG_MAX, frameOk, cleanHud, cleanGrid, cleanMg, cleanLine, gridView, tileColour, biggestCanvas, frameSize,
  makePacer, cheerFromGuest, cheerToShow, FRAME_LONG_EDGE, SEND_FPS } from '../src/spectate.js';
import { validateSel, selFromGuest } from '../src/turnview.js';
import { rateLimiter } from '../src/net.js';

let n = 0, failed = 0;
const ok = (c, name) => { n++; if (!c) { failed++; console.error('FAIL: ' + name); } };
const eq = (a, b, name) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { failed++; console.error(`FAIL: ${name}\n   got  ${JSON.stringify(a)}\n   want ${JSON.stringify(b)}`); } };

const b64 = (len) => 'QUJD'.repeat(Math.ceil(len / 4)).slice(0, len);
const JPG = 'data:image/jpeg;base64,' + b64(2000);

// ---- frames: only a small jpeg / webp data URL ----
ok(frameOk(JPG), 'jpeg frame');
ok(frameOk('data:image/webp;base64,' + b64(400)), 'webp frame');
ok(!frameOk('data:image/png;base64,' + b64(400)), 'png refused');
ok(!frameOk('data:image/svg+xml;base64,' + b64(400)), 'svg refused');
ok(!frameOk('data:text/html;base64,' + b64(400)), 'html refused');
ok(!frameOk('javascript:alert(1)'), 'javascript url refused');
ok(!frameOk('https://example.com/a.jpg'), 'remote url refused');
ok(!frameOk('data:image/jpeg;base64,' + b64(2000) + '"onerror="x'), 'quote in the payload refused');
ok(!frameOk('data:image/jpeg;base64,' + b64(2000) + ' '), 'space in the payload refused');
ok(!frameOk('data:image/jpeg;base64,'), 'empty payload refused');
ok(!frameOk('data:image/jpeg;base64,' + b64(FRAME_MAX)), 'over the size cap refused');
ok(frameOk('data:image/jpeg;base64,' + b64(FRAME_MAX - 30)), 'just under the cap accepted');
ok(!frameOk(12345) && !frameOk(null) && !frameOk({}) && !frameOk(['data:image/jpeg;base64,AAAAAAAAAA']), 'non-string refused');

// ---- hud lines ----
eq(cleanHud(['Điểm: 3', ' Giờ: 20 s ']), ['Điểm: 3', 'Giờ: 20 s'], 'hud trimmed');
eq(cleanHud(['x'.repeat(100)])[0].length, 36, 'hud line cut to 36');
eq(cleanHud(['a', 'b', 'c', 'd', 'e']).length, 4, 'hud at most 4 lines');
eq(cleanHud(['a', 3]), null, 'hud with a number');
eq(cleanHud('abc'), null, 'hud not an array');
eq(cleanHud(Array(9).fill('a')), null, 'hud far too long');
eq(cleanLine('a\u0000b\n\u202ec', 20), 'a b c', 'control and bidi characters become spaces');

// ---- grids ----
const g23 = { c: 3, r: 2, t: ['', 'A', 'B', '', '', '2'], k: [1, 2, 3, 4, 5, 15] };
eq(cleanGrid(g23), g23, 'grid ok');
eq(cleanGrid({ ...g23, k: [1, 2, 3, 4, 5, 16] }), null, 'colour outside the palette');
eq(cleanGrid({ ...g23, k: [1, 2, 3, 4, 5, -1] }), null, 'negative colour');
eq(cleanGrid({ ...g23, k: [1, 2, 3, 4, 5, 1.5] }), null, 'fractional colour');
eq(cleanGrid({ ...g23, t: ['', 'A', 'B', '', ''] }), null, 'text array too short');
eq(cleanGrid({ ...g23, t: ['', 'A', 'B', '', '', 7] }), null, 'cell text not a string');
eq(cleanGrid({ ...g23, extra: 1 }), null, 'unknown key');
eq(cleanGrid({ c: 17, r: 1, t: Array(17).fill(''), k: Array(17).fill(1) }), null, 'wider than 16');
eq(cleanGrid({ c: 16, r: 17, t: Array(272).fill(''), k: Array(272).fill(1) }), null, 'too many cells');
eq(cleanGrid({ c: 0, r: 3, t: [], k: [] }), null, 'zero width');
eq(cleanGrid({ c: 16, r: 16, t: Array(256).fill(''), k: Array(256).fill(0) }) !== null, true, '16 x 16 = the cap is fine');
ok(GRID_CELLS_MAX === 256, 'cap value');
eq(cleanGrid({ c: 1, r: 1, t: ['abcdefghijk'], k: [1] }).t[0], 'abcdef', 'cell text cut to 6');
eq(cleanGrid({ c: 1, r: 1, t: ['👏👏👏👏👏👏👏👏'], k: [1] }).t[0], '👏👏👏👏👏👏', 'cell text cut by code points, not halves of an emoji');
eq(cleanGrid({ c: 1, r: 1, t: ['<img onerror=x>'], k: [1] }).t[0], '<img o', 'markup is only text (cut), the viewer uses textContent');
eq(cleanGrid(null), null, 'null grid');
eq(cleanGrid([1]), null, 'array grid');
const gv = gridView(4, 3, 14);
eq([gv.c, gv.r, gv.t.length, gv.k.length, gv.k[0]], [4, 3, 12, 12, 14], 'gridView');
ok(cleanGrid(gv) !== null, 'gridView passes the check');
for (let v = 0; v <= 4096; v = v ? v * 2 : 2) { const k = tileColour(v); ok(Number.isInteger(k) && k > 0 && k < PALETTE.length, 'tile colour ' + v); }
ok(tileColour(0) === 1, 'empty tile is paper');
eq(PALETTE.length, 16, 'palette size');
ok(PALETTE.every((p) => typeof p.bg === 'string' && typeof p.fg === 'string'), 'palette entries');

// ---- the mirrored value ----
eq(cleanMg({ f: JPG, h: ['Điểm: 3'] }), { f: JPG, h: ['Điểm: 3'] }, 'frame with hud');
eq(cleanMg({ g: [g23], n: 'Bạn đang chơi' }), { g: [g23], n: 'Bạn đang chơi' }, 'grids with a note');
eq(cleanMg({ p: 'level 2', s: 40 }), { p: 'level 2', s: 40 }, 'the old label and score still pass');
eq(cleanMg({ h: ['x'] }), null, 'a hud alone is nothing');
eq(cleanMg({}), null, 'empty');
eq(cleanMg({ f: JPG, tier: 'krillion' }), null, 'cannot smuggle a tier');
eq(cleanMg({ f: JPG, html: '<b>' }), null, 'unknown key');
eq(cleanMg({ f: 'data:image/png;base64,' + b64(100) }), null, 'bad frame');
eq(cleanMg({ g: [] }), null, 'no grids');
eq(cleanMg({ g: [g23, g23, g23, g23] }), null, 'four grids');
eq(cleanMg({ g: [g23, { c: 2 }] }), null, 'one bad grid spoils all');
eq(cleanMg({ g: [g23], n: 5 }), null, 'note not text');
eq(cleanMg({ g: [g23], n: 'y'.repeat(500) }).n.length, 140, 'note cut to 140');
eq(cleanMg({ s: -1 }), null, 'negative score');
eq(cleanMg({ s: 1e6 + 1 }), null, 'score over the cap');
eq(cleanMg({ s: 12.6 }), { s: 13 }, 'score rounded');
eq(cleanMg(JSON.parse('{"__proto__":{"f":1},"s":1}')), null, '__proto__ key');
for (const bad of [null, undefined, 3, 'x', [], [{ f: JPG }]]) eq(cleanMg(bad), null, 'non-object ' + String(bad));
{ // the size limit of the whole value
  const big = { f: JPG, g: [{ c: 16, r: 16, t: Array(256).fill('wwwwww'), k: Array(256).fill(3) }], n: 'z'.repeat(140), h: ['a', 'b', 'c', 'd'] };
  const s = JSON.stringify(cleanMg(big) || {}).length;
  ok(s === 2 || s <= MG_MSG_MAX, 'a full value stays under the cap (' + s + ')');
}

// ---- turnview: a minigame mirror goes through the same check ----
eq(validateSel('minigame', { f: JPG }, {}), { f: JPG }, 'validateSel passes a frame');
eq(validateSel('minigame', { g: [g23] }, {}), { g: [g23] }, 'validateSel passes grids');
eq(validateSel('minigame', { f: 'data:text/html;base64,AAAAAAAAAAAA' }, {}), null, 'validateSel refuses html');
eq(validateSel('choice', { f: JPG }, { options: ['a'] }), null, 'a frame on a choice page is dropped');
{ // selFromGuest: only the seat that plays the page, rate limited, frames pass
  const entries = [{ pg: 7, owner: 'peerA', kind: 'minigame', args: {} }];
  const lim = rateLimiter(10, 6);
  eq(selFromGuest('peerA', { t: 'sel', pg: 7, v: { f: JPG } }, entries, lim)?.v, { f: JPG }, 'frame from the player passes');
  eq(selFromGuest('peerB', { t: 'sel', pg: 7, v: { f: JPG } }, entries, lim), null, 'frame from a watcher is dropped');
  eq(selFromGuest('peerA', { t: 'sel', pg: 8, v: { f: JPG } }, entries, lim), null, 'frame for another page is dropped');
  eq(selFromGuest('peerA', { t: 'sel', pg: 7, v: { f: 'data:image/svg+xml;base64,AAAAAAAAAA' } }, entries, lim), null, 'svg frame dropped');
  let passed = 0; const lim2 = rateLimiter(10, 6);
  for (let i = 0; i < 40; i++) if (selFromGuest('peerA', { t: 'sel', pg: 7, v: { f: JPG } }, entries, lim2, 1000)) passed++;
  ok(passed <= 12 && passed >= 9, 'a burst of 40 frames in one instant passes ~10 (got ' + passed + ')');
}

// ---- cheers ----
eq(CHEERS.length, 4, 'four cheers');
{
  const lim = rateLimiter(3, 1.2), open = { limiter: lim, open: true, isPlayer: false };
  eq(cheerFromGuest('g1', { t: 'cheer', k: 2 }, open), { k: 2 }, 'cheer passes');
  eq(cheerFromGuest('g1', { t: 'cheer', k: 4 }, { ...open, limiter: null }), null, 'k out of range');
  eq(cheerFromGuest('g1', { t: 'cheer', k: -1 }, { ...open, limiter: null }), null, 'k negative');
  eq(cheerFromGuest('g1', { t: 'cheer', k: '1' }, { ...open, limiter: null }), null, 'k a string');
  eq(cheerFromGuest('g1', { t: 'cheer', k: 1.2 }, { ...open, limiter: null }), null, 'k fractional');
  eq(cheerFromGuest('g1', { t: 'cheer', k: 1, text: 'hello' }, { ...open, limiter: null }), null, 'no free text in a cheer');
  eq(cheerFromGuest('g1', { t: 'chat', k: 1 }, { ...open, limiter: null }), null, 'wrong kind');
  eq(cheerFromGuest('g1', { t: 'cheer', k: 1 }, { ...open, open: false, limiter: null }), null, 'no trial on the screen');
  eq(cheerFromGuest('g1', { t: 'cheer', k: 1 }, { ...open, isPlayer: true, limiter: null }), null, 'the player does not cheer itself');
  eq(cheerFromGuest('g1', { t: 'cheer', k: 1 }, null), null, 'no context');
  let ok1 = 0; const l2 = rateLimiter(3, 1.2);
  for (let i = 0; i < 20; i++) if (cheerFromGuest('g9', { t: 'cheer', k: 0 }, { limiter: l2, open: true, isPlayer: false })) ok1++;
  ok(ok1 >= 3 && ok1 <= 4, 'a flood of 20 cheers lets ~3 through (got ' + ok1 + ')');
  eq(cheerFromGuest('other', { t: 'cheer', k: 0 }, { limiter: l2, open: true, isPlayer: false }), { k: 0 }, 'another guest has its own budget');
  eq(cheerToShow({ t: 'cheer', k: 3, from: 'Lan' }), { k: 3, from: 'Lan' }, 'cheer to show');
  eq(cheerToShow({ t: 'cheer', k: 3, from: 'x'.repeat(40) }).from.length, 16, 'name cut to 16');
  eq(cheerToShow({ t: 'cheer', k: 9, from: 'Lan' }), null, 'cheer to show: bad k');
  eq(cheerToShow({ t: 'cheer', k: 1, from: 5 }), { k: 1, from: '' }, 'name not a string becomes empty');
  eq(cheerToShow(null), null, 'cheer to show: null');
}

// ---- sizes and the pacer ----
eq(frameSize(920, 640), { w: FRAME_LONG_EDGE, h: Math.round(640 * FRAME_LONG_EDGE / 920) }, 'frame size, wide canvas');
eq(frameSize(200, 100), { w: 200, h: 100 }, 'small canvas is not blown up');
eq(frameSize(0, 100), { w: 0, h: 0 }, 'empty canvas');
eq(biggestCanvas([{ width: 10, height: 10 }, { width: 400, height: 300 }, { width: 88, height: 68 }]), { width: 400, height: 300 }, 'the board canvas wins over the next-piece canvas');
eq(biggestCanvas([]), null, 'no canvas');
{
  const p = makePacer();
  eq(p.fps, SEND_FPS, 'starts at the top rate');
  for (let i = 0; i < 6; i++) p.note(9000, 300 * 1024, 0);
  ok(p.fps <= 2, 'a backed-up channel slows the frames (fps ' + p.fps.toFixed(2) + ')');
  ok(p.fps >= 1.5, 'but never below the floor');
  for (let i = 0; i < 40; i++) p.note(9000, 0, 0);
  ok(p.fps === SEND_FPS, 'and it recovers');
  const q = makePacer(); for (let i = 0; i < 8; i++) q.note(35000, 0, 0);
  ok(q.quality < 0.4 && q.quality >= 0.3, 'big frames lower the quality (' + q.quality.toFixed(2) + ')');
  const r = makePacer(); r.note(5000, 0, 900);
  ok(r.fps < SEND_FPS, 'a slow round trip slows the frames');
}

console.log(failed ? `${failed} of ${n} checks FAILED` : `all ${n} checks passed`);
process.exit(failed ? 1 : 0);
