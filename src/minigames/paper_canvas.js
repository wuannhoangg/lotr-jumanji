// Shared papercraft Canvas helper for the action minigames.
// Dependency-free ES module.

export const PALETTE = Object.freeze({
  paper: '#f6efe2',
  paperLight: '#fffaf0',
  kraft: '#c9a97a',
  ink: '#3a291c',
  accent: '#b4532f',
  teal: '#2f5d6e',
  moss: '#5a8a3a',
  gold: '#d9a33a',
  danger: '#a33',
  shadow: 'rgba(58,41,28,0.28)',
});

/**
 * Deterministic mulberry32 PRNG. Accepts numeric or string seeds.
 */
export function makeRng(seed = 1) {
  let s = 0;
  if (typeof seed === 'string') {
    for (let i = 0; i < seed.length; i++) {
      s = (Math.imul(31, s) + seed.charCodeAt(i)) | 0;
    }
  } else {
    s = Number(seed) | 0;
  }
  if (s === 0) s = 0x6d2b79f5;
  return function rng() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Map a 0..1 performance ratio to lotr-jumanji outcome tiers.
 */
export const DEFAULT_TIER_CUTS = Object.freeze([0.5, 0.68, 0.85, 0.98]);

/**
 * Map a 0..1 performance ratio to lotr-jumanji outcome tiers.
 * `cuts` (optional) = [schooler, rare, deep, krillion] lower bounds, in ratio units.
 * Default cuts are the v9 stricter set (0.50 / 0.68 / 0.85 / 0.98); the old ones were
 * 0.45 / 0.65 / 0.82 / 0.98. Games with their own scoring pass specific cuts, or use
 * tierFromThresholds() with raw units (points, gates, vials...).
 */
export function tierFromRatio(ratio, cuts = DEFAULT_TIER_CUTS) {
  return tierFromThresholds(ratio, cuts);
}

/**
 * Generic tier lookup: value >= cuts[3] krillion, >= cuts[2] deep, >= cuts[1] rare,
 * >= cuts[0] schooler, otherwise miss. Works in any unit (not limited to 0..1).
 */
export function tierFromThresholds(value, cuts = DEFAULT_TIER_CUTS) {
  const v = Number.isFinite(value) ? value : 0;
  const c = Array.isArray(cuts) && cuts.length >= 4 ? cuts : DEFAULT_TIER_CUTS;
  if (v >= c[3]) return 'krillion';
  if (v >= c[2]) return 'deep';
  if (v >= c[1]) return 'rare';
  if (v >= c[0]) return 'schooler';
  return 'miss';
}

/**
 * Build an offscreen procedural parchment grain CanvasPattern.
 */
export function createPaperPattern(ctx, baseColor = PALETTE.paper) {
  if (typeof document === 'undefined') return baseColor;
  const size = 96;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (!tctx) return baseColor;

  tctx.fillStyle = baseColor;
  tctx.fillRect(0, 0, size, size);

  const rng = makeRng(0x50415052);
  // Subtle warm mottling
  for (let i = 0; i < 18; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 8 + rng() * 18;
    tctx.fillStyle = rng() > 0.5 ? 'rgba(201,169,122,0.065)' : 'rgba(255,250,240,0.12)';
    tctx.beginPath();
    tctx.arc(x, y, r, 0, Math.PI * 2);
    tctx.fill();
  }
  // Fine paper speckles
  for (let i = 0; i < 140; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const a = 0.03 + rng() * 0.055;
    tctx.fillStyle = rng() > 0.35 ? `rgba(58,41,28,${a.toFixed(3)})` : `rgba(255,250,240,${(a * 1.4).toFixed(3)})`;
    tctx.fillRect(x, y, 1.2, 1.2);
  }
  // Delicate paper fibers
  tctx.lineWidth = 0.7;
  for (let i = 0; i < 14; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 4 + rng() * 9;
    const ang = rng() * Math.PI * 2;
    tctx.strokeStyle = 'rgba(138,104,68,0.08)';
    tctx.beginPath();
    tctx.moveTo(x, y);
    tctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    tctx.stroke();
  }

  return ctx.createPattern(tile, 'repeat') || baseColor;
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (rad <= 0) {
    ctx.rect(x, y, w, h);
  } else {
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}

function traceTornRect(ctx, x, y, w, h, seed = 7, amp = 2.2) {
  const rng = makeRng(seed + Math.round(x * 13 + y * 31));
  const step = 10;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let px = x + step; px < x + w; px += step) {
    ctx.lineTo(px, y + (rng() - 0.5) * amp);
  }
  ctx.lineTo(x + w, y);
  for (let py = y + step; py < y + h; py += step) {
    ctx.lineTo(x + w + (rng() - 0.5) * amp, py);
  }
  ctx.lineTo(x + w, y + h);
  for (let px = x + w - step; px > x; px -= step) {
    ctx.lineTo(px, y + h + (rng() - 0.5) * amp);
  }
  ctx.lineTo(x, y + h);
  for (let py = y + h - step; py > y; py -= step) {
    ctx.lineTo(x + (rng() - 0.5) * amp, py);
  }
  ctx.closePath();
}

/**
 * Draw a paper-cutout rectangle with warm drop shadow, ink outline, and optional stitch/torn edge.
 */
export function drawPaperRect(ctx, x, y, w, h, fill = PALETTE.paperLight, opts = {}) {
  const {
    radius = 4,
    stroke = PALETTE.ink,
    lineWidth = 1.8,
    shadow = true,
    shadowOffsetX = 2.5,
    shadowOffsetY = 3.5,
    shadowBlur = 5,
    stitch = false,
    stitchColor = 'rgba(58,41,28,0.35)',
    torn = false,
    tornSeed = 11,
  } = opts;

  ctx.save();
  if (shadow) {
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowOffsetX = shadowOffsetX;
    ctx.shadowOffsetY = shadowOffsetY;
    ctx.shadowBlur = shadowBlur;
  }

  if (torn) {
    traceTornRect(ctx, x, y, w, h, tornSeed);
  } else {
    traceRoundedRect(ctx, x, y, w, h, radius);
  }
  ctx.fillStyle = fill;
  ctx.fill();

  // Disable shadow before stroke/stitch so outlines stay razor crisp
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  if (stitch && w > 10 && h > 10) {
    const pad = Math.min(4, Math.min(w, h) * 0.16);
    traceRoundedRect(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, Math.max(0, radius - 2));
    ctx.strokeStyle = stitchColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/**
 * Draw a paper-cutout polygon with warm drop shadow, ink outline, and optional dashed stitch.
 * pts can be [[x, y], ...] or [{x, y}, ...].
 */
export function drawPaperPoly(ctx, pts, fill = PALETTE.kraft, opts = {}) {
  if (!pts || pts.length < 3) return;
  const {
    stroke = PALETTE.ink,
    lineWidth = 1.8,
    shadow = true,
    shadowOffsetX = 2.5,
    shadowOffsetY = 3.5,
    shadowBlur = 5,
    stitch = false,
    stitchColor = 'rgba(58,41,28,0.35)',
    crease = null,
  } = opts;

  const getPt = (p) => (Array.isArray(p) ? p : [p.x, p.y]);

  ctx.save();
  if (shadow) {
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowOffsetX = shadowOffsetX;
    ctx.shadowOffsetY = shadowOffsetY;
    ctx.shadowBlur = shadowBlur;
  }

  ctx.beginPath();
  const [x0, y0] = getPt(pts[0]);
  ctx.moveTo(x0, y0);
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = getPt(pts[i]);
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  if (crease && crease.length === 2) {
    const [a, b] = [getPt(crease[0]), getPt(crease[1])];
    ctx.strokeStyle = 'rgba(58,41,28,0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }

  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  if (stitch) {
    ctx.strokeStyle = stitchColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/**
 * True on phones/tablets: coarse primary pointer or a touch-capable window.
 * Never looks at the user agent. Safe to call in Node (returns false).
 */
export function isTouchDevice() {
  try {
    if (typeof window === 'undefined') return false;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) return true;
    if ('ontouchstart' in window) return true;
  } catch {
    // ignore
  }
  return false;
}

/**
 * Pick the on-screen controls text: the short touch version on touch devices
 * (game.controlsTouch), otherwise the keyboard/mouse one (game.controls).
 */
export function pickControls(game, lang = 'vi', touch = isTouchDevice()) {
  const l = lang === 'en' ? 'en' : 'vi';
  const text = touch && game?.controlsTouch?.[l] ? game.controlsTouch[l] : game?.controls?.[l];
  return text || '';
}

/**
 * Convert a pointer/mouse event to logical canvas coordinates. Correct when the canvas is
 * scaled by CSS (uses getBoundingClientRect, never canvas.width).
 */
export function canvasPoint(canvas, e, logicalW, logicalH) {
  const r = canvas.getBoundingClientRect();
  const w = Math.max(r.width, 1);
  const h = Math.max(r.height, 1);
  return {
    x: ((e.clientX - r.left) / w) * logicalW,
    y: ((e.clientY - r.top) / h) * logicalH,
  };
}

/** Call `fn` when the window blurs or the page is hidden (release anything a finger still "holds"). */
function onPageHidden(signal, fn) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  window.addEventListener('blur', fn, { signal });
  if (typeof document !== 'undefined') {
    document.addEventListener?.('visibilitychange', (e) => { if (document.visibilityState === 'hidden') fn(e); }, { signal });
  }
}

/**
 * Short vibration on touch devices. Silent when unsupported, when the user prefers reduced motion,
 * or when localStorage 'paperring.haptics' is 'false'.
 */
export function haptic(ms = 8) {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof localStorage !== 'undefined' && localStorage.getItem('paperring.haptics') === 'false') return;
    navigator.vibrate(ms);
  } catch {
    // vibration is a nicety only
  }
}

/**
 * Base layout of the canvas and thumb buttons. All selectors use :where() (no specificity), so
 * src/css/play.css overrides them freely (phone play mode).
 */
const BASE_CSS = `
:where(.paper-mg-view canvas){width:100%;height:auto}
:where(.paper-mg-touch){display:flex;justify-content:center;align-items:stretch;gap:6px}
:where(.paper-mg-touch[data-layout="answers"]){flex-wrap:wrap}
:where(.paper-mg-side){display:contents}
:where(.paper-mg-side.dpad){display:grid;grid-template-columns:repeat(3,52px);grid-template-rows:repeat(3,48px);gap:4px}
:where(.paper-mg-side.dpad>[data-dir="up"]){grid-area:1/2}
:where(.paper-mg-side.dpad>[data-dir="left"]){grid-area:2/1}
:where(.paper-mg-side.dpad>[data-dir="right"]){grid-area:2/3}
:where(.paper-mg-side.dpad>[data-dir="down"]){grid-area:3/2}
:where(.paper-mg-touch.has-dpad){align-items:center;gap:20px}
:where(.paper-mg-touch.has-dpad>.paper-mg-side[data-n="0"]){display:none}
:where(.paper-mg-touch.has-dpad>.paper-mg-side:not(.dpad)){display:flex;gap:8px;flex:1 1 0;justify-content:flex-end;align-items:center}
:where(.paper-mg-btn){flex:0 0 auto;min-width:48px;min-height:48px;padding:0 10px;font-size:16px;white-space:nowrap}
:where(.paper-mg-btn.wide){flex:2 1 96px;min-width:72px}
:where(.paper-mg-btn.grow){flex:1 1 auto}
:where(.has-dpad .paper-mg-side:not(.dpad)>.paper-mg-btn){min-width:80px;min-height:72px}
`;
function injectBaseCss() {
  if (typeof document === 'undefined' || !document.head?.appendChild) return;
  if (document.getElementById?.('paper-mg-css')) return;
  const s = document.createElement('style');
  s.id = 'paper-mg-css';
  s.textContent = BASE_CSS;
  document.head.appendChild(s);
}

const DPAD_DIRS = ['up', 'left', 'right', 'down'];

/** Which side ('left' | 'right') each button sits on; `pad` holds the indexes of a full D-pad (or null). */
function layoutSides(defs) {
  const n = defs.length;
  const found = DPAD_DIRS.map((d) => defs.findIndex((x) => x.dir === d));
  const pad = found.every((i) => i >= 0) ? new Set(found) : null;
  if (pad) {
    const padSide = found.map((i) => defs[i].side).find(Boolean) || 'left';
    const other = padSide === 'left' ? 'right' : 'left';
    return { pad, padSide, sides: defs.map((_, i) => (pad.has(i) ? padSide : other)) };
  }
  // [< ACTION >]: the action goes to the right thumb, both arrows to the left one.
  const midAction = n === 3 && defs[1].primary && !defs[0].primary && !defs[2].primary;
  const sides = defs.map((d, i) => {
    if (d.side === 'left' || d.side === 'right') return d.side;
    if (n === 1) return 'right';
    if (midAction) return i === 1 ? 'right' : 'left';
    return i < Math.floor(n / 2) ? 'left' : 'right';
  });
  return { pad: null, padSide: null, sides };
}

/**
 * Multi-pointer gesture helper (Pointer Events only, no hover). Listeners are removed
 * when `opts.signal` aborts (setupCanvas's ui.signal), or with the returned detach().
 *
 * opts: {
 *   signal, width, height          // logical canvas size
 *   onDown(p, e), onMove(p, e), onUp(p, e), onCancel(p, e)
 *   onTap(p, e)                    // short press with little travel
 *   onSwipe(dir, p, e)             // 'left'|'right'|'up'|'down'; fires during the move, then
 *                                  // re-anchors so one long drag can turn several times
 *   swipeThreshold = 24            // CSS px
 *   tapMaxMove = 10, tapMaxMs = 350
 *   filter(e)                      // return false to ignore a pointer
 *   capture = true                 // keep receiving moves outside the canvas
 * }
 * p = { id, type, x, y, startX, startY, dx, dy (logical coords), clientX, clientY, swiped }
 * Returns { pointers: Map, detach() }.
 */
export function attachPointerControls(canvas, opts = {}) {
  const {
    signal, width = 1, height = 1, onDown, onMove, onUp, onCancel, onTap, onSwipe,
    swipeThreshold = 24, tapMaxMove = 10, tapMaxMs = 350, filter, capture = true,
  } = opts;
  const pointers = new Map();
  const ac = new AbortController();
  const sig = ac.signal;
  const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: sig });
  if (signal) {
    if (signal.aborted) ac.abort();
    else signal.addEventListener('abort', () => ac.abort(), { once: true });
  }

  const refresh = (p, e) => {
    const pt = canvasPoint(canvas, e, width, height);
    p.x = pt.x;
    p.y = pt.y;
    p.dx = pt.x - p.startX;
    p.dy = pt.y - p.startY;
    p.clientX = e.clientX;
    p.clientY = e.clientY;
  };

  listen(canvas, 'pointerdown', (e) => {
    if (filter && filter(e) === false) return;
    if (e.pointerType === 'mouse' && e.button > 0) return;
    const pt = canvasPoint(canvas, e, width, height);
    const p = {
      id: e.pointerId, type: e.pointerType || 'mouse', x: pt.x, y: pt.y, startX: pt.x, startY: pt.y,
      dx: 0, dy: 0, clientX: e.clientX, clientY: e.clientY, t0: Date.now(),
      anchorX: e.clientX, anchorY: e.clientY, travel: 0, swiped: false,
    };
    pointers.set(e.pointerId, p);
    if (capture) {
      try { canvas.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    }
    onDown?.(p, e);
  });

  listen(canvas, 'pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    p.travel = Math.max(p.travel, Math.hypot(e.clientX - p.anchorX, e.clientY - p.anchorY));
    refresh(p, e);
    onMove?.(p, e);
    if (onSwipe) {
      const sx = e.clientX - p.anchorX;
      const sy = e.clientY - p.anchorY;
      const ax = Math.abs(sx);
      const ay = Math.abs(sy);
      const major = Math.max(ax, ay);
      const minor = Math.min(ax, ay);
      // Wait for a clear axis (1.25x) unless the finger already travelled twice the threshold.
      if (major >= swipeThreshold && (major >= minor * 1.25 || major >= swipeThreshold * 2)) {
        const dir = ax >= ay ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up');
        p.anchorX = e.clientX;
        p.anchorY = e.clientY;
        p.swiped = true;
        onSwipe(dir, p, e);
      }
    }
  });

  const finish = (e, cancelled) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    refresh(p, e);
    try { canvas.releasePointerCapture?.(e.pointerId); } catch { /* ignore */ }
    if (cancelled) {
      onCancel?.(p, e);
      return;
    }
    onUp?.(p, e);
    if (onTap && !p.swiped && Date.now() - p.t0 <= tapMaxMs && p.travel <= tapMaxMove) {
      onTap(p, e);
    }
  };
  listen(canvas, 'pointerup', (e) => finish(e, false));
  listen(canvas, 'pointercancel', (e) => finish(e, true));
  listen(canvas, 'lostpointercapture', (e) => finish(e, true));
  if (typeof window !== 'undefined') {
    // Safety net when capture is unavailable (button released outside the canvas).
    listen(window, 'pointerup', (e) => finish(e, false));
    listen(window, 'pointercancel', (e) => finish(e, true));
    onPageHidden(sig, (e) => {
      for (const [id, p] of [...pointers]) {
        pointers.delete(id);
        onCancel?.(p, e);
      }
    });
  }

  return { pointers, detach: () => ac.abort() };
}

/**
 * Drag along one axis (paddle, boat, sled...). Maps the pointer to a logical value.
 *   relative: true    -> value = value-at-touch + finger travel (finger never hides the object)
 *   relative: 'touch' -> relative for touch/pen, absolute for mouse
 *   relative: false   -> value = finger position
 * opts: { signal, width, height, axis='x', relative=false, getValue(), onChange(value, p, e),
 *         onStart(p, e), onEnd(p, e), filter }
 */
export function attachAxisDrag(canvas, opts = {}) {
  const { axis = 'x', relative = false, getValue, onChange, onStart, onEnd } = opts;
  const base = new Map();
  const isRel = (p) => relative === true || (relative === 'touch' && p.type !== 'mouse');
  return attachPointerControls(canvas, {
    signal: opts.signal,
    width: opts.width,
    height: opts.height,
    filter: opts.filter,
    onDown(p, e) {
      base.set(p.id, getValue ? getValue() : p[axis]);
      onStart?.(p, e);
      if (!isRel(p)) onChange?.(p[axis], p, e);
    },
    onMove(p, e) {
      const v = isRel(p) ? (base.get(p.id) ?? 0) + (axis === 'x' ? p.dx : p.dy) : p[axis];
      onChange?.(v, p, e);
    },
    onUp(p, e) { base.delete(p.id); onEnd?.(p, e); },
    onCancel(p, e) { base.delete(p.id); onEnd?.(p, e); },
  });
}

/**
 * On-screen thumb buttons (>= 48x48 CSS px, aria-labelled, safe-area aware). Returns the bar
 * appended to `container`, or null on non-touch devices (unless opts.force).
 * defs: [{ label, ariaLabel, onDown(e), onUp(e), primary, wide, grow, side, dir }]
 *   side: 'left'|'right' = which thumb in landscape (default: first half left, rest right;
 *         a single button goes right). Portrait keeps the def order.
 *   dir:  'left'|'right'|'up'|'down'. When all four are present they form a cross-shaped D-pad and
 *         the other buttons go to the opposite side.
 * opts.layout: 'answers' = long-label answer buttons (2x2 in portrait, one column in landscape).
 * Each button tracks its own pointer, so several can be held together. Cleanup: opts.signal.
 */
export function createTouchButtons(container, defs, opts = {}) {
  if (!Array.isArray(defs) || defs.length === 0) return null;
  if (!opts.force && !isTouchDevice()) return null;
  const { signal } = opts;
  injectBaseCss();
  const { pad, padSide, sides } = layoutSides(defs);
  const bar = document.createElement('div');
  bar.className = pad ? 'paper-mg-touch has-dpad' : 'paper-mg-touch';
  bar.setAttribute('data-count', String(defs.length));
  if (opts.layout) bar.setAttribute('data-layout', opts.layout);
  Object.assign(bar.style, {
    marginTop: '8px',
    padding: '0 env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px)',
    touchAction: 'none',
  });
  const stop = (e) => { if (e.cancelable) e.preventDefault(); };
  bar.addEventListener('touchstart', stop, { passive: false, signal });
  bar.addEventListener('touchmove', stop, { passive: false, signal });
  bar.addEventListener('contextmenu', stop, { signal });

  const groups = {};
  for (const side of ['left', 'right']) {
    const el = document.createElement('div');
    el.className = `paper-mg-side ${side}${side === padSide ? ' dpad' : ''}`;
    el.setAttribute('data-n', String(sides.filter((x) => x === side).length));
    groups[side] = el;
    bar.appendChild(el);
  }
  const releases = [];

  for (let index = 0; index < defs.length; index++) {
    const spec = defs[index];
    const btn = document.createElement('button');
    btn.type = 'button';
    const short = String(spec.label).length <= 3;
    btn.className = ['paper-mg-btn', spec.wide && 'wide', spec.grow && 'grow', spec.primary && 'primary', short && 'short']
      .filter(Boolean).join(' ');
    if (pad?.has(index)) btn.setAttribute('data-dir', spec.dir);
    btn.textContent = spec.label;
    btn.setAttribute('aria-label', spec.ariaLabel || String(spec.label));
    Object.assign(btn.style, {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      order: String(index),
      boxSizing: 'border-box',
      fontFamily: 'inherit',
      fontWeight: '700',
      lineHeight: '1.15',
      color: spec.primary ? PALETTE.paperLight : PALETTE.ink,
      background: spec.primary ? PALETTE.accent : PALETTE.kraft,
      border: `1.8px solid ${PALETTE.ink}`,
      borderRadius: '9px',
      boxShadow: `0 3px 0 ${PALETTE.ink}`,
      cursor: 'pointer',
      touchAction: 'none',
      userSelect: 'none',
      WebkitUserSelect: 'none',
      WebkitTouchCallout: 'none',
      WebkitTapHighlightColor: 'transparent',
    });

    let held = false;
    const press = (e) => {
      stop(e);
      if (held) return;
      held = true;
      try { btn.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
      btn.style.transform = 'translateY(2px)';
      btn.style.boxShadow = `0 1px 0 ${PALETTE.ink}`;
      haptic(8);
      spec.onDown?.(e);
    };
    const release = (e) => {
      if (!held) return;
      held = false;
      btn.style.transform = '';
      btn.style.boxShadow = `0 3px 0 ${PALETTE.ink}`;
      spec.onUp?.(e);
    };
    btn.addEventListener('pointerdown', press, { signal });
    btn.addEventListener('pointerup', release, { signal });
    btn.addEventListener('pointercancel', release, { signal });
    btn.addEventListener('lostpointercapture', release, { signal });
    btn.addEventListener('contextmenu', stop, { signal });
    // Keyboard / assistive-tech activation: one press and release.
    btn.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); press(e); }
    }, { signal });
    btn.addEventListener('keyup', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); release(e); }
    }, { signal });
    releases.push(release);
    groups[sides[index]].appendChild(btn);
  }
  // A call, a notification or an app switch never sends pointerup: let go of everything.
  onPageHidden(signal, (e) => releases.forEach((r) => r(e)));
  container.appendChild(bar);
  return bar;
}

/**
 * "Ready" gate for action games that would otherwise start running at mount. The player sees
 * "Tap to start" (desktop: "Press any key"), the first tap/key/button starts a 3-2-1 count, then
 * the game goes live. Game code should advance its clock/physics only while `gate.live`, so the
 * wait and the count never touch the game timer or the tier.
 *   const gate = createReadyGate(ui, { isVi, onGo })
 *   per frame: gate.update(dt); ... if (gate.live) { run the game }; gate.draw(ctx, w, h)
 */
export function createReadyGate(ui, opts = {}) {
  const { isVi = true, step = 0.6, onGo } = opts;
  const signal = ui.signal;
  let phase = 'wait'; // wait -> count -> go
  let t = 0;
  const begin = () => {
    if (phase === 'wait') { phase = 'count'; t = 0; }
  };
  // v13: when the how-to card (minigames/guide.js) already asked "Start", skip the second "press any key".
  if (ui.canvas.closest?.('[data-guided]')) begin();
  ui.canvas.addEventListener('pointerdown', begin, { signal });
  ui.touchEl?.addEventListener('pointerdown', begin, { signal });
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'F5' || e.key === 'Tab' || e.key === 'Escape') return;
    begin();
  }, { signal });
  return {
    get live() { return phase === 'go'; },
    get phase() { return phase; },
    update(dt) {
      if (phase !== 'count') return;
      t += dt;
      if (t >= step * 3) {
        phase = 'go';
        onGo?.();
      }
    },
    draw(ctx, w, h) {
      if (phase === 'wait') {
        const touch = isTouchDevice();
        drawPaperBanner(
          ctx, w, h,
          touch ? (isVi ? 'Chạm để bắt đầu' : 'Tap to start') : (isVi ? 'Bấm phím bất kỳ' : 'Press any key'),
        );
      } else if (phase === 'count') {
        const n = Math.max(1, 3 - Math.floor(t / step));
        drawPaperBanner(ctx, w, h, String(n));
      }
    },
  };
}

/**
 * Create a responsive DPR-scaled canvas, parchment HUD bar, and (touch devices only)
 * thumb buttons plus a short touch hint.
 * opts: { cursor, touchButtons, touchHint, touch, touchLayout: 'answers' }.
 * The returned ui also has fs(px) (logical font size that stays >= 11 CSS px on screen, at most
 * 1.8 x px) and the `scale` getter (canvas CSS width / logicalW).
 */
export function setupCanvas(container, logicalW, logicalH, opts = {}) {
  const ac = new AbortController();
  const { signal } = ac;

  container.innerHTML = '';
  injectBaseCss();

  const root = document.createElement('div');
  root.className = 'paper-mg-root';
  Object.assign(root.style, {
    width: '100%',
    maxWidth: `${logicalW + 16}px`,
    margin: '0 auto',
    padding: '8px',
    boxSizing: 'border-box',
    background: PALETTE.paper,
    border: `2px solid ${PALETTE.ink}`,
    borderRadius: '10px',
    boxShadow: `0 6px 18px ${PALETTE.shadow}, inset 0 0 0 2px rgba(201,169,122,0.45)`,
    fontFamily: "'Noto Serif Paper', 'Noto Serif', Georgia, serif",
    color: PALETTE.ink,
    userSelect: 'none',
    WebkitUserSelect: 'none',
  });

  // HUD bar
  const hud = document.createElement('div');
  hud.className = 'paper-mg-hud';
  Object.assign(hud.style, {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '6px',
    marginBottom: '6px',
    padding: '5px 8px',
    background: PALETTE.paperLight,
    border: `1.5px solid ${PALETTE.ink}`,
    borderRadius: '6px',
    boxShadow: `0 2px 0 ${PALETTE.shadow}`,
    fontSize: '13px',
    fontWeight: '700',
    letterSpacing: '0.01em',
  });
  root.appendChild(hud);

  const setHud = (items) => {
    hud.innerHTML = '';
    for (const item of items) {
      const span = document.createElement('span');
      Object.assign(span.style, {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '1px 6px',
        borderRadius: '4px',
        background: item.highlight ? 'rgba(217,163,58,0.22)' : 'transparent',
        color: item.danger ? PALETTE.danger : item.accent ? PALETTE.accent : PALETTE.ink,
      });
      span.textContent = item.label ? `${item.label}: ${item.value}` : String(item.value ?? '');
      hud.appendChild(span);
    }
  };

  // Canvas stage
  const canvas = document.createElement('canvas');
  const dpr = Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, 2);
  canvas.width = Math.round(logicalW * dpr);
  canvas.height = Math.round(logicalH * dpr);
  Object.assign(canvas.style, {
    aspectRatio: `${logicalW} / ${logicalH}`,
    display: 'block',
    background: PALETTE.paper,
    border: `1.5px solid ${PALETTE.ink}`,
    borderRadius: '6px',
    touchAction: 'none',
    cursor: opts.cursor || 'pointer',
  });
  // The wrapper lets play.css size the canvas from the free height as well as the width.
  const view = document.createElement('div');
  view.className = 'paper-mg-view';
  view.setAttribute('style', `--ar:${logicalW / logicalH}`);
  view.appendChild(canvas);
  root.appendChild(view);

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // The page must not scroll, zoom or select while a finger plays on the canvas.
  const swallow = (e) => { if (e.cancelable) e.preventDefault(); };
  canvas.addEventListener('touchstart', swallow, { passive: false, signal });
  canvas.addEventListener('touchmove', swallow, { passive: false, signal });
  canvas.addEventListener('contextmenu', swallow, { signal });
  Object.assign(canvas.style, {
    WebkitTouchCallout: 'none',
    WebkitTapHighlightColor: 'transparent',
    userSelect: 'none',
    WebkitUserSelect: 'none',
  });

  // Touch-only controls: thumb buttons below the play area (never over it) and a short hint.
  const isTouch = typeof opts.touch === 'boolean' ? opts.touch : isTouchDevice();
  let touchEl = null;
  const defs = isTouch && Array.isArray(opts.touchButtons) ? opts.touchButtons : [];
  root.setAttribute('data-buttons', String(defs.length));
  if (defs.length > 0) {
    const layout = opts.touchLayout
      || (defs.length === 4 && defs.every((d) => d.grow && String(d.label).length > 6) ? 'answers' : '');
    if (layout) root.setAttribute('data-layout', layout);
    if (layoutSides(defs).pad) root.setAttribute('data-dpad', '1');
    touchEl = createTouchButtons(root, defs, { signal, force: true, layout });
  }
  if (isTouch && opts.touchHint) {
    const hint = document.createElement('div');
    hint.className = 'paper-mg-hint';
    Object.assign(hint.style, {
      marginTop: '6px',
      fontSize: '12px',
      lineHeight: '1.35',
      textAlign: 'center',
      opacity: '0.82',
    });
    hint.textContent = opts.touchHint;
    root.appendChild(hint);
  }

  container.appendChild(root);

  // Canvas CSS width / logical width, kept current for fs().
  let scale = 0;
  const measure = () => {
    const w = canvas.clientWidth;
    if (w > 0) scale = w / logicalW;
    return scale || 1;
  };
  let observer = null;
  if (typeof ResizeObserver === 'function') {
    try {
      observer = new ResizeObserver(measure);
      observer.observe(canvas);
      signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    } catch { observer = null; }
  }
  const fs = (px) => Math.min(px * 1.8, Math.max(px, 11 / (scale || measure())));
  if (ctx) ctx.paperFs = fs;

  const destroy = () => {
    ac.abort();
    if (root.parentNode === container) {
      container.removeChild(root);
    }
  };

  return {
    root,
    canvas,
    ctx,
    hud,
    setHud,
    touchEl,
    isTouch,
    width: logicalW,
    height: logicalH,
    signal,
    ac,
    destroy,
    fs,
    get scale() { return scale || measure(); },
  };
}

/**
 * Render a clean parchment spectator card when opts.live === false.
 */
export function renderSpectator(container, game, lang = 'vi') {
  const isVi = lang !== 'en';
  const title = game?.title?.[isVi ? 'vi' : 'en'] || game?.id || 'Minigame';

  container.innerHTML = '';
  const card = document.createElement('div');
  Object.assign(card.style, {
    maxWidth: '460px',
    margin: '0 auto',
    padding: '18px 20px',
    background: PALETTE.paper,
    border: `2px solid ${PALETTE.ink}`,
    borderRadius: '10px',
    boxShadow: `0 6px 16px ${PALETTE.shadow}, inset 0 0 0 2px rgba(201,169,122,0.5)`,
    fontFamily: "'Noto Serif Paper', 'Noto Serif', Georgia, serif",
    color: PALETTE.ink,
    textAlign: 'center',
  });

  const badge = document.createElement('div');
  Object.assign(badge.style, {
    display: 'inline-block',
    padding: '2px 10px',
    marginBottom: '8px',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    background: PALETTE.kraft,
    color: PALETTE.ink,
    border: `1.5px solid ${PALETTE.ink}`,
    borderRadius: '999px',
  });
  badge.textContent = isVi ? 'Đang xem' : 'Watching';

  const h3 = document.createElement('h3');
  Object.assign(h3.style, {
    margin: '4px 0 6px',
    fontSize: '20px',
    color: PALETTE.accent,
  });
  h3.textContent = title;

  card.append(badge, h3);

  container.appendChild(card);
}

/**
 * Draw a parchment ribbon banner centered on canvas (e.g. start prompt or finish callout).
 */
export function drawPaperBanner(ctx, w, h, title, subtitle = '', fs = ctx.paperFs) {
  const f = typeof fs === 'function' ? fs : (px) => px;
  const font = (weight, px) => `${weight} ${px}px 'Noto Serif Paper', 'Noto Serif', Georgia, serif`;
  let titleSize = f(18);
  let subSize = f(12.5);
  const widthOf = (weight, px, value) => {
    ctx.font = font(weight, px);
    return ctx.measureText?.(value)?.width || 0;
  };
  ctx.save();
  const need = Math.max(widthOf(700, titleSize, title), subtitle ? widthOf(600, subSize, subtitle) : 0) + 36;
  const bw = Math.min(w - 20, Math.max(Math.min(w - 36, 330), need));
  const titleW = widthOf(700, titleSize, title);
  if (titleW > bw - 20) titleSize *= (bw - 20) / titleW;
  const subW = subtitle ? widthOf(600, subSize, subtitle) : 0;
  if (subW > bw - 20) subSize *= (bw - 20) / subW;
  ctx.restore();
  const bh = subtitle ? titleSize + subSize + 45.5 : titleSize + 34;
  const bx = (w - bw) / 2;
  const by = (h - bh) / 2;
  drawPaperRect(ctx, bx, by, bw, bh, PALETTE.paperLight, {
    radius: 8,
    lineWidth: 2.2,
    stitch: true,
    shadowOffsetX: 4,
    shadowOffsetY: 5,
    shadowBlur: 10,
  });
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = font(700, titleSize);
  ctx.fillText(title, w / 2, subtitle ? by + bh * 0.355 : by + bh / 2);
  if (subtitle) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = font(600, subSize);
    ctx.fillText(subtitle, w / 2, by + bh * 0.7);
  }
  ctx.restore();
}

/**
 * Safe lightweight SFX trigger using lotr-jumanji's music/sound hooks when present.
 */
export function playSfx(opts, kind) {
  try {
    const music = opts?.music;
    if (kind === 'good') {
      if (typeof music?.good === 'function') { music.good(3); return; }
    } else if (kind === 'great') {
      if (typeof music?.good === 'function') { music.good(5); return; }
    } else if (kind === 'bad') {
      if (typeof music?.bad === 'function') { music.bad(); return; }
    } else if (kind === 'tick') {
      if (typeof music?._fx === 'function' && typeof music?._blip === 'function') {
        music._fx((_ctx, t) => music._blip(520, t, 0.055, 'triangle', 0.35, 680));
        return;
      }
    } else if (kind === 'jump') {
      if (typeof music?._fx === 'function' && typeof music?._blip === 'function') {
        music._fx((_ctx, t) => music._blip(340, t, 0.11, 'triangle', 0.4, 620));
        return;
      }
    } else if (kind === 'shoot') {
      if (typeof music?._fx === 'function' && typeof music?._blip === 'function') {
        music._fx((_ctx, t) => music._blip(280, t, 0.09, 'sawtooth', 0.25, 160));
        return;
      }
    }
  } catch {
    // Ignore audio context errors when autoplay is locked
  }
}

/**
 * Power perk handed to a minigame (see src/rpg/perk.js and docs/DESIGN-V13.md section 3).
 * Always returns a full, clamped object; a game without opts.perk gets the neutral one (no effect).
 */
export function perkOf(opts) {
  const v = opts && typeof opts.perk === 'object' && opts.perk ? opts.perk : {};
  const n = (x, a, b, d) => (Number.isFinite(+x) ? Math.min(b, Math.max(a, +x)) : d);
  return {
    life: Math.round(n(v.life, 0, 2, 0)), slow: n(v.slow, 0.85, 1, 1), grace: n(v.grace, 0, 0.2, 0),
    gain: n(v.gain, 1, 1.15, 1), luck: n(v.luck, 0, 0.15, 0),
  };
}
