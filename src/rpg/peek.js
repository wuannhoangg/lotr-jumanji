// Peek card: a quick look at anything (item, stat) without pressing it.
// Touch: press and hold ~350 ms (a move of more than 10px cancels). Mouse: rest the pointer on it. Keyboard: Tab to it.
// The card never takes pointer input, so a release, a scroll or Escape simply closes it.
const HOLD_MS = 350, HOVER_MS = 250, MOVE_PX = 10, SEEN_KEY = 'paperring.peekSeen';

let card = null, owner = null, watch = 0, lastTab = 0, clickAt = null;

export function closePeek() {
  if (watch) clearInterval(watch);
  watch = 0;
  card?.remove();
  card = owner = null;
}

export const peekSeen = () => { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return true; } };
export const peekHint = (lang) => {
  const touch = typeof document !== 'undefined' && document.documentElement.dataset.input === 'touch';
  if (lang === 'en') return touch ? 'Press and hold an item for a quick look' : 'Rest the pointer on an item for a quick look';
  return touch ? 'Nhấn giữ một món để xem nhanh' : 'Rê chuột lên một món để xem nhanh';
};

if (typeof window !== 'undefined') {
  // where the mouse last pressed: a redraw under a still pointer must not pop a card up by itself
  window.addEventListener('pointerdown', (event) => { clickAt = event.pointerType === 'mouse' ? [event.clientX, event.clientY] : null; }, true);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Tab' || event.key.startsWith('Arrow')) lastTab = Date.now();
    if (event.key === 'Escape' && card) { event.preventDefault(); event.stopImmediatePropagation(); closePeek(); }
  }, true);
  window.addEventListener('scroll', () => { if (card) closePeek(); }, true);
  window.addEventListener('resize', () => closePeek());
  window.addEventListener('blur', () => closePeek());
}

/** Places the card beside the target, never over it (so never under the finger), inside the viewport. */
function place(box, target) {
  const view = window.visualViewport;
  const vw = view?.width || window.innerWidth, vh = view?.height || window.innerHeight;
  const gap = 10, edge = 8;
  const r = target.getBoundingClientRect();
  box.style.maxHeight = `${vh - edge * 2}px`;
  let w = box.offsetWidth, h = box.offsetHeight;
  const clampX = (x) => Math.max(edge, Math.min(vw - w - edge, x));
  const clampY = (y) => Math.max(edge, Math.min(vh - h - edge, y));
  const above = r.top - gap - edge, below = vh - r.bottom - gap - edge;
  const right = vw - r.right - gap - edge, left = r.left - gap - edge;
  let x, y;
  if (h <= above) { x = clampX(r.left + r.width / 2 - w / 2); y = r.top - gap - h; }
  else if (h <= below) { x = clampX(r.left + r.width / 2 - w / 2); y = r.bottom + gap; }
  else if (w <= right) { x = r.right + gap; y = clampY(r.top + r.height / 2 - h / 2); }
  else if (w <= left) { x = r.left - gap - w; y = clampY(r.top + r.height / 2 - h / 2); }
  else if (Math.max(left, right) >= 170) {
    box.style.width = `${Math.floor(Math.max(left, right))}px`;
    w = box.offsetWidth; h = box.offsetHeight;
    x = right >= left ? r.right + gap : r.left - gap - w; y = clampY(r.top + r.height / 2 - h / 2);
  } else {
    const up = above >= below;
    box.classList.add('tight');
    box.style.maxHeight = `${Math.max(120, up ? above : below)}px`;
    h = box.offsetHeight;
    x = clampX(r.left + r.width / 2 - w / 2); y = clampY(up ? r.top - gap - h : r.bottom + gap);
  }
  box.style.left = `${Math.round(x)}px`;
  box.style.top = `${Math.round(y)}px`;
}

function show(target, build) {
  closePeek();
  if (!target.isConnected) return false;
  const content = build();
  if (!content) return false;
  card = document.createElement('div');
  card.className = 'rpg-peek';
  card.setAttribute('role', 'tooltip');
  card.append(content);
  document.body.append(card);
  place(card, target);
  owner = target;
  watch = setInterval(() => { if (!owner?.isConnected) closePeek(); }, 200);
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* storage blocked */ }
  return true;
}

/** `build()` returns the card's content (a Node), or null for nothing. Returns the element. */
export function attachPeek(el, build) {
  el.setAttribute('data-peek', '');
  let timer = 0, start = null, held = false, swallow = false, touch = false;
  const stop = () => { clearTimeout(timer); timer = 0; start = null; };
  const release = () => {
    stop();
    if (!held) return;
    held = false;
    closePeek();
    setTimeout(() => { swallow = false; }, 400);   // a release may or may not be followed by a click
  };
  el.addEventListener('pointerdown', (event) => {
    swallow = held = false;
    touch = event.pointerType !== 'mouse';
    stop();
    if (!touch) { closePeek(); return; }
    start = [event.clientX, event.clientY];
    timer = setTimeout(() => {
      timer = 0;
      if (!show(el, build)) return;
      held = swallow = true;
      try { navigator.vibrate?.(15); } catch { /* not allowed here */ }
    }, HOLD_MS);
  });
  el.addEventListener('pointermove', (event) => {
    if (start && Math.hypot(event.clientX - start[0], event.clientY - start[1]) > MOVE_PX) { stop(); if (held) release(); }
  });
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('touchend', (event) => { if (held && event.cancelable) event.preventDefault(); release(); });
  el.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    stop();
    if (clickAt && Math.hypot(event.clientX - clickAt[0], event.clientY - clickAt[1]) <= MOVE_PX) return;
    timer = setTimeout(() => show(el, build), HOVER_MS);
  });
  el.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'mouse') return;
    stop();
    if (owner === el) closePeek();
  });
  el.addEventListener('focus', () => {
    if (Date.now() - lastTab > 500) return;   // only a keyboard move, not a tap or a redraw putting focus back
    stop();
    timer = setTimeout(() => show(el, build), HOVER_MS);
  });
  el.addEventListener('blur', () => { stop(); if (owner === el) closePeek(); });
  el.addEventListener('contextmenu', (event) => { if (touch) event.preventDefault(); });
  el.addEventListener('click', (event) => {
    if (!swallow) return;
    swallow = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  return el;
}
