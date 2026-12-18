// Device detection for the UI layer (v10). Pure JS, no dependency on main.js, no network, no userAgent sniffing.
// Sets on <html>:  data-device = phone | tablet | desktop,  data-orient = portrait | landscape,  data-input = touch | mouse.
// Also exposes window.__device and fires a 'paperring:device' event on window whenever one of the three values changes.
//
// How it decides (matchMedia and window size only):
//   input  : touch when the primary pointer is coarse OR the device cannot hover; otherwise mouse.
//   short  : the shorter window side, min(innerWidth, innerHeight).
//   device : touch + short <  600 -> phone      (iPhone 14 Pro 393x852, Galaxy S24 360x780, small Android 320x640, any of them sideways)
//            touch + short >= 600 -> tablet     (iPad, large Android tablet)
//            mouse + innerWidth < 600 -> phone  (a desktop window dragged narrow gets the phone layout)
//            mouse + innerWidth >= 600 -> desktop
//   orient : landscape when the window is wider than tall (matchMedia orientation, with a size check as backup).
// Test overrides (whitelisted values only): ?device=phone|tablet|desktop  ?input=touch|mouse  ?orient=portrait|landscape

const DEVICES = ['phone', 'tablet', 'desktop'];
const ORIENTS = ['portrait', 'landscape'];
const INPUTS = ['touch', 'mouse'];
const PHONE_MAX = 600;
const root = document.documentElement;

function mq(q) { try { return window.matchMedia(q).matches; } catch { return false; } }

function param(name, allowed) {
  try {
    const v = new URLSearchParams(location.search).get(name);
    return allowed.includes(v) ? v : null;
  } catch { return null; }
}

function measure() {
  const w = window.innerWidth || root.clientWidth || 0;
  const h = window.innerHeight || root.clientHeight || 0;
  const input = param('input', INPUTS) || ((mq('(pointer: coarse)') || mq('(hover: none)')) ? 'touch' : 'mouse');
  let device = param('device', DEVICES);
  if (!device) {
    const short = Math.min(w, h);
    if (input === 'touch') device = short < PHONE_MAX ? 'phone' : 'tablet';
    else device = w < PHONE_MAX ? 'phone' : 'desktop';
  }
  const orient = param('orient', ORIENTS) || (w > h ? 'landscape' : 'portrait');
  return { device, orient, input };
}

function setHeightVars() {
  // Fallback for browsers without dvh: 1 unit = 1% of the visible height. CSS uses var(--dvh, 1vh).
  const h = window.innerHeight || root.clientHeight || 0;
  root.style.setProperty('--vh', (h * 0.01).toFixed(3) + 'px');
  root.style.setProperty('--dvh', (h * 0.01).toFixed(3) + 'px');
}

let state = { device: '', orient: '', input: '' };

// Soft keyboard: the visual viewport shrinks while the on-screen keyboard is up (iOS keeps the layout viewport, Android may resize it).
function keyboard() {
  const vv = window.visualViewport;
  const full = window.innerHeight || root.clientHeight || 0;
  let inset = 0, vvh = full;
  if (vv) {
    vvh = Math.round(vv.height);
    inset = Math.max(0, Math.round(full - vv.height - vv.offsetTop));
  }
  const open = state.input === 'touch' && inset > 120;
  root.style.setProperty('--kb-inset', (open ? inset : 0) + 'px');
  root.style.setProperty('--vvh', vvh + 'px');
  if (open) root.dataset.kb = 'open'; else delete root.dataset.kb;
  if (window.__device) window.__device.kb = open ? inset : 0;
}

function apply() {
  setHeightVars();
  const next = measure();
  const changed = next.device !== state.device || next.orient !== state.orient || next.input !== state.input;
  root.dataset.device = next.device;
  root.dataset.orient = next.orient;
  root.dataset.input = next.input;
  state = next;
  window.__device = { device: next.device, orient: next.orient, input: next.input, kb: 0 };
  keyboard();
  if (changed) {
    try { window.dispatchEvent(new CustomEvent('paperring:device', { detail: { ...window.__device } })); } catch { /* old browser */ }
  }
}

let timer = 0;
function later() {
  clearTimeout(timer);
  timer = setTimeout(apply, 120);
}

apply();
window.addEventListener('resize', later, { passive: true });
window.addEventListener('orientationchange', later, { passive: true });
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => { keyboard(); later(); }, { passive: true });
  window.visualViewport.addEventListener('scroll', keyboard, { passive: true });
}
for (const q of ['(pointer: coarse)', '(hover: none)', '(orientation: portrait)']) {
  try {
    const m = window.matchMedia(q);
    if (m.addEventListener) m.addEventListener('change', later); else if (m.addListener) m.addListener(later);
  } catch { /* ignore */ }
}
