// Spectating a paper trial (minigame): the player's screen is shown live to the other seats, and the watchers can cheer.
//
// Two ways to show a trial, chosen by the game, never by the network:
//   * canvas games (snake, ski, archery, eagle, siege, breakout, rhythm, whack, raft, tetris): a small JPEG of the biggest canvas,
//     a few times a second ({f: 'data:image/jpeg;base64,...', h: [hud lines]}).
//   * the other games register a getter with opts.watch(fn); fn() returns a compact state ({g: grids, n: one line}) that
//     the watcher draws itself from a fixed palette. Only what the player can see goes in it (never a hidden word or code).
// The frames ride the existing mirror message ({t:'sel', pg, v}, see turnview.js): the host checks them (cleanMg), keeps the
// last one for a guest that comes back, and passes them on. Cheers are {t:'cheer', k}, k an index into CHEERS.
// The top half of this file is pure (runs under node, tools/test_spectate.mjs); the DOM half is below the divider.

export const FRAME_MAX = 40000;          // characters of one data URL (a 320 px JPEG at quality .5 is about 8-14 KB)
export const MG_MSG_MAX = 48000;         // characters of one mirrored minigame value, JSON
export const HUD_MAX = 4;                // hud lines
export const HUD_LEN = 36;
export const NOTE_LEN = 140;
export const GRIDS_MAX = 3;
export const GRID_SIDE_MAX = 16;
export const GRID_CELLS_MAX = 256;
export const CELL_TEXT_MAX = 6;          // code points in one cell
export const FRAME_PREFIXES = ['data:image/jpeg;base64,', 'data:image/webp;base64,'];
export const FRAME_LONG_EDGE = 320;      // px, the longest side of a sent frame
export const SEND_FPS = 5;               // frames a second at best (the host's per-guest budget is 20 frames a second)
export const VIEW_EVERY_MS = 250;        // state games: how often the state is looked at (sent only when it changed)
export const CHEER_GAP_MS = 700;         // a watcher can cheer about once a second

/** Fixed colours of the state view (index -> colours). 0 = no cell at all. A message only carries the index. */
export const PALETTE = [
  { bg: 'transparent', fg: 'transparent' },   // 0 void
  { bg: '#fffaf0', fg: '#3a291c' },            // 1 empty paper
  { bg: '#3a291c', fg: '#f6efe2' },            // 2 ink
  { bg: '#b4532f', fg: '#fff8ec' },            // 3 rust
  { bg: '#3f6a4b', fg: '#fff8ec' },            // 4 green
  { bg: '#3d5a80', fg: '#fff8ec' },            // 5 blue
  { bg: '#d9a33a', fg: '#3a291c' },            // 6 gold
  { bg: '#9b2c2c', fg: '#fff8ec' },            // 7 crimson
  { bg: '#7a5230', fg: '#fff8ec' },            // 8 brown
  { bg: '#b7ab97', fg: '#3a291c' },            // 9 grey
  { bg: '#f3d57a', fg: '#3a291c' },            // 10 lit
  { bg: '#3b7f7a', fg: '#fff8ec' },            // 11 teal
  { bg: '#6b4c8a', fg: '#fff8ec' },            // 12 purple
  { bg: '#d98a8a', fg: '#3a291c' },            // 13 rose
  { bg: '#eadcc0', fg: '#3a291c' },            // 14 cream
  { bg: '#ffffff', fg: '#3a291c' },            // 15 white
];

/** The four cheers (emoji are the picture; k is all that travels). */
export const CHEERS = [
  { ch: '👏', vi: 'Vỗ tay', en: 'Clap' },
  { ch: '🔥', vi: 'Lửa', en: 'Fire' },
  { ch: '😮', vi: 'Kinh ngạc', en: 'Wow' },
  { ch: '❤️', vi: 'Tim', en: 'Heart' },
];

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const onlyKeys = (v, keys) => Object.keys(v).every((k) => keys.includes(k));
const CTRL = /[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
/** Text for the screen: no control characters, no line breaks, at most `n` code points. */
export function cleanLine(t, n) {
  return Array.from(String(t ?? '').replace(CTRL, ' ').replace(/\s+/g, ' ').trim()).slice(0, n).join('');
}

/** A data URL we are willing to put in an <img>: a JPEG or WebP, base64 only, small. Anything else (svg, html, javascript:) is refused. */
export function frameOk(s) {
  if (typeof s !== 'string' || s.length > FRAME_MAX) return false;
  const pre = FRAME_PREFIXES.find((p) => s.startsWith(p));
  if (!pre || s.length <= pre.length + 8) return false;
  return /^[A-Za-z0-9+/]+={0,2}$/.test(s.slice(pre.length));
}

/** Hud lines: up to HUD_MAX short strings, or null when the value is not an array of strings. */
export function cleanHud(h) {
  if (!Array.isArray(h) || h.length > HUD_MAX * 2) return null;
  const out = [];
  for (const x of h) { if (typeof x !== 'string') return null; const t = cleanLine(x, HUD_LEN); if (t) out.push(t); }
  return out.slice(0, HUD_MAX);
}

/** One grid {c, r, t: [text], k: [palette index]}: sides 1..16, at most 256 cells, texts short, colours inside the palette. Null when wrong. */
export function cleanGrid(g) {
  if (!isObj(g) || !onlyKeys(g, ['c', 'r', 't', 'k'])) return null;
  const { c, r } = g;
  if (!Number.isSafeInteger(c) || !Number.isSafeInteger(r) || c < 1 || r < 1 || c > GRID_SIDE_MAX || r > GRID_SIDE_MAX || c * r > GRID_CELLS_MAX) return null;
  const n = c * r;
  if (!Array.isArray(g.t) || g.t.length !== n || !Array.isArray(g.k) || g.k.length !== n) return null;
  const t = [], k = [];
  for (let i = 0; i < n; i++) {
    const x = g.t[i], y = g.k[i];
    if (typeof x !== 'string' || !Number.isSafeInteger(y) || y < 0 || y >= PALETTE.length) return null;
    t.push(cleanLine(x, CELL_TEXT_MAX)); k.push(y);
  }
  return { c, r, t, k };
}

/**
 * The mirrored value of a minigame page, as the host and the watchers accept it. Keys: f (frame), h (hud lines), g (grids), n (one line),
 * p and s (old label and score). Needs a frame or grids; both is allowed but no game sends both. Returns the clean value or null.
 */
export function cleanMg(v) {
  if (!isObj(v) || !onlyKeys(v, ['f', 'h', 'g', 'n', 'p', 's'])) return null;
  const out = {};
  if ('f' in v) { if (!frameOk(v.f)) return null; out.f = v.f; }
  if ('h' in v) { const h = cleanHud(v.h); if (!h) return null; out.h = h; }
  if ('g' in v) {
    if (!Array.isArray(v.g) || v.g.length < 1 || v.g.length > GRIDS_MAX) return null;
    const gs = v.g.map(cleanGrid); if (gs.some((x) => !x)) return null;
    out.g = gs;
  }
  if ('n' in v) { if (typeof v.n !== 'string') return null; out.n = cleanLine(v.n, NOTE_LEN); }
  if ('p' in v) { if (typeof v.p !== 'string') return null; out.p = cleanLine(v.p, 40); }
  if ('s' in v) { if (typeof v.s !== 'number' || !Number.isFinite(v.s) || v.s < 0 || v.s > 1e6) return null; out.s = Math.round(v.s); }
  if (!('f' in out) && !('g' in out) && !('p' in out) && !('s' in out)) return null;
  try { if (JSON.stringify(out).length > MG_MSG_MAX) return null; } catch { return null; }
  return out;
}

/** Empty grid for a game's watch(): every cell empty paper (index 1), no text. */
export function gridView(c, r, fill = 1) {
  const n = c * r;
  return { c, r, t: Array(n).fill(''), k: Array(n).fill(fill) };
}

/** Palette index for a tile of 2, 4, 8 ... (2048): the bigger, the darker. */
export function tileColour(v) {
  if (!v) return 1;
  const n = Math.max(1, Math.min(11, Math.round(Math.log2(v))));
  return [14, 13, 10, 6, 3, 7, 4, 11, 5, 12, 2][n - 1];
}

/** The longest-canvas pick: the one with the most pixels. Works on anything with width and height. */
export function biggestCanvas(list) {
  let best = null, area = 0;
  for (const c of list || []) { const a = (c?.width | 0) * (c?.height | 0); if (a > area) { area = a; best = c; } }
  return best;
}
/** Size of the sent frame for a canvas of w x h: the longest side is FRAME_LONG_EDGE (never bigger than the source). */
export function frameSize(w, h) {
  if (!(w > 0) || !(h > 0)) return { w: 0, h: 0 };
  const k = Math.min(1, FRAME_LONG_EDGE / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/** Adapts the frame rate and the JPEG quality to the size of the last frame and the send backlog. Pure: tests drive it with numbers. */
export function makePacer({ fps = SEND_FPS, minFps = 1.5, quality = 0.5 } = {}) {
  const p = { fps, quality, bad: 0 };
  p.interval = () => 1000 / p.fps;
  /** `bytes`: length of the frame just encoded; `backlog`: bytes still waiting in the channel; `rtt`: ms (0 when unknown). */
  p.note = (bytes, backlog = 0, rtt = 0) => {
    const slow = backlog > 96 * 1024 || rtt > 700;
    if (slow) { p.bad = Math.min(8, p.bad + 2); p.fps = Math.max(minFps, p.fps * 0.7); }
    else if (p.bad > 0) p.bad -= 1;
    else p.fps = Math.min(SEND_FPS, p.fps + 0.25);
    if (bytes > 28000) p.quality = Math.max(0.3, p.quality - 0.08);
    else if (bytes < 12000 && p.quality < 0.55) p.quality = Math.min(0.55, p.quality + 0.04);
    return p;
  };
  return p;
}

/**
 * Host: a {t:'cheer', k} from a guest. `ctx` = { limiter (rateLimiter), open (a trial is on the screen), isPlayer (this guest plays it) }.
 * Returns {k} to pass on, or null. A cheer is one small index; the name is added by the host from the seat table.
 */
export function cheerFromGuest(from, m, ctx) {
  if (!isObj(m) || m.t !== 'cheer' || !onlyKeys(m, ['t', 'k'])) return null;
  if (!Number.isSafeInteger(m.k) || m.k < 0 || m.k >= CHEERS.length) return null;
  if (!ctx?.open || ctx.isPlayer) return null;
  if (ctx.limiter && !ctx.limiter.take(from)) return null;
  return { k: m.k };
}
/** A watcher / the player: what the host passed on. Returns {k, from} or null (bad index, name cleaned and cut to 16). */
export function cheerToShow(m) {
  if (!isObj(m) || m.t !== 'cheer' || !Number.isSafeInteger(m.k) || m.k < 0 || m.k >= CHEERS.length) return null;
  return { k: m.k, from: cleanLine(typeof m.from === 'string' ? m.from : '', 16) };
}

// =====================================================================================================================
// DOM half (browser only)
// =====================================================================================================================

const CSS = `
.mgs-box{width:100%;display:flex;flex-direction:column;align-items:center;gap:8px;flex:0 1 auto;min-height:0}
.mgs-live{width:100%;max-width:480px;display:flex;flex-direction:column;gap:6px;align-items:stretch;flex:0 1 auto;min-height:0}
.mgs-live[hidden],.mgs-img[hidden],.mgs-grids[hidden]{display:none!important}
.mgs-hud{flex:none;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;font-weight:700;font-size:13px}
.mgs-hud span{background:#fffaf0;border:1.5px solid #3a291c;border-radius:6px;padding:1px 8px;box-shadow:0 2px 0 rgba(58,41,28,.25)}
.mgs-img{display:block;width:100%;height:auto;margin:0 auto;min-height:0;border:2px solid #3a291c;border-radius:8px;background:#f6efe2;box-shadow:0 5px 14px rgba(58,41,28,.28);-webkit-user-drag:none;user-select:none;pointer-events:none}
.mgs-note{margin:0;text-align:center;font-size:13.5px;line-height:1.35;overflow-wrap:anywhere}
.mgs-grids{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:flex-start}
.mgs-grid{display:grid;gap:3px;padding:6px;background:#eadcc0;border:2px solid #3a291c;border-radius:8px;box-shadow:0 4px 0 rgba(58,41,28,.3);box-sizing:border-box}
.mgs-cell{aspect-ratio:1;display:flex;align-items:center;justify-content:center;border-radius:4px;font-weight:700;line-height:1;overflow:hidden;border:1px solid rgba(58,41,28,.45);box-sizing:border-box;min-width:0}
.mgs-cell.void{border-color:transparent}
.mgs-live.stale .mgs-img,.mgs-live.stale .mgs-grids{opacity:.55;filter:grayscale(.5)}
.mgs-stale{margin:0;text-align:center;font-size:12.5px;opacity:.8;min-height:16px}
.mgs-cheers{flex:none;display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.mgs-cheers button{min-width:48px;min-height:44px;font-size:22px;line-height:1;border:2px solid #3a291c;border-radius:10px;background:#fffaf0;cursor:pointer;box-shadow:0 3px 0 rgba(58,41,28,.3);padding:4px 10px}
.mgs-cheers button:active:not(:disabled){transform:translateY(2px);box-shadow:0 1px 0 rgba(58,41,28,.3)}
.mgs-cheers button:disabled{opacity:.55}
.mgs-fly-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:6}
.mgs-fly{position:absolute;bottom:6%;display:flex;flex-direction:column;align-items:center;font-size:30px;line-height:1;animation:mgs-rise 2.4s ease-out forwards;text-shadow:0 2px 0 rgba(58,41,28,.25)}
.mgs-fly small{font-size:11px;font-weight:700;background:rgba(246,239,226,.92);color:#3a291c;border-radius:8px;padding:0 6px;margin-top:2px;max-width:96px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@keyframes mgs-rise{0%{transform:translateY(0) scale(.6);opacity:0}12%{opacity:1;transform:translateY(-14px) scale(1.15)}100%{transform:translateY(-240px) scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.mgs-fly{animation-duration:1.4s}}
`;
let cssIn = false;
function injectCss() {
  if (cssIn || typeof document === 'undefined') return;
  cssIn = true;
  if (document.getElementById('mgs-css')) return;
  const s = document.createElement('style'); s.id = 'mgs-css'; s.textContent = CSS; document.head.append(s);
}
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const x of kids) if (x != null && x !== false) e.append(x instanceof Node ? x : document.createTextNode(String(x)));
  return e;
}

/** The hud of a game as short lines: the paper HUD bar of the canvas games, or the "pill" counters of the others. */
export function hudLines(root) {
  if (!root?.querySelectorAll) return [];
  let nodes = [...root.querySelectorAll('.paper-mg-hud > span')];
  if (!nodes.length) nodes = [...root.querySelectorAll('[class*="-pill"]')];
  const out = [];
  for (const n of nodes) { const t = cleanLine(n.textContent, HUD_LEN); if (t) out.push(t); }
  return out.slice(0, HUD_MAX);
}

/**
 * Player side. Looks at the trial a few times a second and calls send(value) with a mirrored value (see cleanMg) when something changed.
 *   stage      the element the game was mounted in
 *   getWatch   () => the game's watch getter or null (state games), else the biggest canvas of the stage is sent as a JPEG
 *   send       (value) => void
 *   audience   () => bool, false when nobody watches (nothing is encoded then)
 *   backlog    () => bytes waiting in the channel (0 when unknown); rtt: () => ms
 * Returns { stop(), stats }. Everything is async and cheap: a frame is dropped when the last one is still being encoded.
 */
export function startSender({ stage, getWatch, send, audience = () => true, backlog = () => 0, rtt = () => 0 }) {
  const pacer = makePacer();
  const stats = { frames: 0, bytes: 0, skipped: 0, views: 0, t0: Date.now() };
  let stopped = false, timer = 0, busy = false, lastF = '', lastKey = '', off = null;
  const later = (ms) => { if (!stopped) timer = setTimeout(tick, ms); };
  const sendView = (w) => {
    let g; try { g = w(); } catch { g = null; }
    if (!g) return;
    const v = { ...g, h: hudLines(stage) };
    const clean = cleanMg(v); if (!clean) { stats.skipped++; return; }
    const key = JSON.stringify(clean); if (key === lastKey) return;
    lastKey = key; stats.views++; stats.bytes += key.length; send(clean);
  };
  const sendFrame = () => {
    const src = biggestCanvas([...(stage.querySelectorAll?.('canvas') || [])]);
    if (!src || !src.width) return later(pacer.interval());
    const { w, h } = frameSize(src.width, src.height);
    if (!off) off = document.createElement('canvas');
    if (off.width !== w || off.height !== h) { off.width = w; off.height = h; }
    let ctx; try { ctx = off.getContext('2d'); ctx.drawImage(src, 0, 0, w, h); } catch { return later(pacer.interval()); }
    busy = true;
    const t0 = Date.now();
    const hud = hudLines(stage);
    const done = (url) => {
      busy = false;
      if (stopped) return;
      if (url && frameOk(url)) {
        pacer.note(url.length, backlog(), rtt());
        const key = url + '|' + hud.join('|');
        if (key !== lastKey) { lastKey = key; stats.frames++; stats.bytes += url.length; send({ f: url, h: hud }); }
      } else { stats.skipped++; pacer.note(0, backlog(), rtt()); }
      later(Math.max(15, pacer.interval() - (Date.now() - t0)));   // the encoding time counts toward the gap
    };
    try {
      off.toBlob((b) => {
        if (!b || stopped) return done(null);
        const r = new FileReader();
        r.onload = () => done(typeof r.result === 'string' ? r.result : null);
        r.onerror = () => done(null);
        r.readAsDataURL(b);
      }, 'image/jpeg', pacer.quality);
    } catch { done(null); }
  };
  function tick() {
    if (stopped) return;
    if (busy) return later(40);
    const w = getWatch?.();
    if (!audience() || (typeof document !== 'undefined' && document.hidden)) return later(w ? VIEW_EVERY_MS : 400);
    if (w) { sendView(w); return later(VIEW_EVERY_MS); }
    if (backlog() > 160 * 1024) { stats.skipped++; pacer.note(0, backlog(), rtt()); return later(pacer.interval()); }
    sendFrame();
  }
  later(600);   // the game needs a moment to put its canvas on the stage
  return { stats, pacer, stop() { stopped = true; clearTimeout(timer); off = null; } };
}

/** The floating cheers on the stage of a trial (the player and the watchers both have one). show(k, name) adds one; destroy() removes all. */
export function createCheerLayer(host, lang = 'vi') {
  injectCss();
  const layer = el('div', { class: 'mgs-fly-layer', 'aria-hidden': 'true' });
  host.append(layer);
  let gone = false;
  return {
    show(k, name = '') {
      if (gone || !Number.isSafeInteger(k) || k < 0 || k >= CHEERS.length) return;
      while (layer.childElementCount >= 14) layer.firstElementChild.remove();
      const f = el('span', { class: 'mgs-fly', style: `left:${8 + Math.floor(Math.random() * 78)}%` }, CHEERS[k].ch);
      const nm = cleanLine(name, 16);
      if (nm) f.append(el('small', {}, nm));
      layer.append(f);
      const kill = () => f.remove();
      f.addEventListener('animationend', kill, { once: true });
      setTimeout(kill, 2800);
    },
    destroy() { gone = true; layer.remove(); },
  };
}

/**
 * Watcher side. Draws what the player sends into `container`; `placeholder` (the game's own "watching" card) stays until the first frame.
 *   onCheer(k)  a cheer button was pressed (null: no buttons, hot-seat)
 * Returns { mirror(v), destroy() }. mirror() validates again (a bad value from the host is dropped).
 */
export function createViewer(container, { lang = 'vi', onCheer = null, placeholder = null } = {}) {
  injectCss();
  const isVi = lang !== 'en';
  const hudEl = el('div', { class: 'mgs-hud' });
  const imgEl = el('img', { class: 'mgs-img', alt: '', draggable: 'false', decoding: 'async' });
  const gridsEl = el('div', { class: 'mgs-grids' });
  const noteEl = el('p', { class: 'mgs-note' });
  const staleEl = el('p', { class: 'mgs-stale' });
  const live = el('div', { class: 'mgs-live' }, hudEl, imgEl, gridsEl, noteEl, staleEl);
  live.hidden = true; imgEl.hidden = true; gridsEl.hidden = true;
  const box = el('div', { class: 'mgs-box' });
  if (placeholder) box.append(placeholder);
  box.append(live);
  let cool = false; const btns = [];
  if (onCheer) {
    const row = el('div', { class: 'mgs-cheers', role: 'group', 'aria-label': isVi ? 'Cổ vũ' : 'Cheer' });
    CHEERS.forEach((c, k) => {
      const b = el('button', { type: 'button', 'aria-label': isVi ? c.vi : c.en, title: isVi ? c.vi : c.en, onclick: () => {
        if (cool) return; cool = true; btns.forEach((x) => { x.disabled = true; });
        setTimeout(() => { cool = false; btns.forEach((x) => { x.disabled = false; }); }, CHEER_GAP_MS);
        onCheer(k);
      } }, c.ch);
      btns.push(b); row.append(b);
    });
    box.append(row);
  }
  container.append(box);
  // the picture grows to at most 420 px and never taller than half the screen
  imgEl.addEventListener('load', () => {
    const nw = imgEl.naturalWidth, nh = imgEl.naturalHeight; if (!nw || !nh) return;
    live.style.maxWidth = Math.max(160, Math.floor(Math.min(420, (Math.min(window.innerHeight, 900) * 0.5 * nw) / nh))) + 'px';
  });
  let lastAt = 0, any = false, dead = false;
  const staleTimer = setInterval(() => {
    if (dead || !any) return;
    const old = Date.now() - lastAt > 3500;
    live.classList.toggle('stale', old);
    staleEl.textContent = old ? (isVi ? 'Đang chờ hình mới…' : 'Waiting for the next picture…') : '';
  }, 800);
  const paintGrid = (g) => {
    const e = el('div', { class: 'mgs-grid', style: `grid-template-columns:repeat(${g.c},minmax(0,1fr));width:min(100%,${Math.max(88, g.c * 40 + 14)}px)` });
    const fs = g.c > 10 ? 11 : g.c > 7 ? 14 : 18;
    for (let i = 0; i < g.t.length; i++) {
      const p = PALETTE[g.k[i]];
      e.append(el('div', { class: 'mgs-cell' + (g.k[i] === 0 ? ' void' : ''), style: `background:${p.bg};color:${p.fg};font-size:${fs}px` }, g.t[i]));
    }
    return e;
  };
  return {
    mirror(v) {
      if (dead) return;
      const c = cleanMg(v); if (!c) return;
      lastAt = Date.now(); any = true; live.classList.remove('stale'); staleEl.textContent = '';
      if (placeholder) placeholder.hidden = true;
      live.hidden = false;
      if (c.h) hudEl.replaceChildren(...c.h.map((t) => el('span', {}, t)));
      if (c.f) { imgEl.hidden = false; gridsEl.hidden = true; imgEl.src = c.f; }
      if (c.g) { gridsEl.hidden = false; imgEl.hidden = true; gridsEl.replaceChildren(...c.g.map(paintGrid)); }
      if ('n' in c) noteEl.textContent = c.n;
    },
    destroy() {
      dead = true; clearInterval(staleTimer);
      imgEl.removeAttribute('src'); gridsEl.replaceChildren(); box.remove();
    },
  };
}
