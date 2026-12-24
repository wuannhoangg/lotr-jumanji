// Shared helpers for the DOM minigames: on-screen QWERTY keyboard, play-area fitting, typing guard, vibration.
// Styles: src/css/puzzles.css (.kp*, .mg-fit).

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

const STATE_WORDS = {
  vi: { correct: 'đúng chỗ', present: 'có trong từ', absent: 'không có' },
  en: { correct: 'right spot', present: 'in the word', absent: 'not in the word' },
};

/** True when the key event belongs to a real text field (chat box etc.) and a game must leave it alone. */
export function typingInField(e) {
  const t = e && e.target;
  return !!(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '')));
}

/** Short vibration; silent where unsupported or before the first tap (Chrome logs an error then). */
export function buzz(pattern = 12) {
  try {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    navigator.vibrate?.(pattern);
  } catch (e) { /* unsupported */ }
}

/**
 * On-screen keyboard. A-Z report the letter; the two side keys of the last row report their `key`.
 * @param {{onKey:(k:string)=>void, lang?:string, left?:{key:string,label:string,aria?:string},
 *          right?:{key:string,label:string,aria?:string}}} o
 */
export function createKeypad(o) {
  const lang = o.lang === 'en' ? 'en' : 'vi';
  const el = document.createElement('div');
  el.className = 'kp';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', lang === 'en' ? 'Keyboard' : 'Bàn phím');
  const keys = {};
  const release = () => { for (const b of el.querySelectorAll('.is-down')) b.classList.remove('is-down'); };
  const make = (key, label, aria, cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'kp-key' + (cls ? ' ' + cls : '');
    b.textContent = label;
    b.dataset.key = key;
    b.dataset.label = label;
    b.setAttribute('aria-label', aria || label);
    b.addEventListener('pointerdown', () => b.classList.add('is-down'));
    b.addEventListener('pointerup', release);
    b.addEventListener('pointercancel', release);
    b.addEventListener('pointerleave', release);
    b.addEventListener('click', () => o.onKey(key));
    keys[key] = b;
    return b;
  };
  ROWS.forEach((letters, i) => {
    const row = document.createElement('div');
    row.className = 'kp-row kp-row-' + (i + 1);
    if (i === 2) row.appendChild(o.left ? make(o.left.key, o.left.label, o.left.aria, 'is-side') : spacer());
    for (const ch of letters) row.appendChild(make(ch, ch, ch, 'is-letter'));
    if (i === 2) row.appendChild(o.right ? make(o.right.key, o.right.label, o.right.aria, 'is-side') : spacer());
    el.appendChild(row);
  });
  // Keep focus off the keys so a physical Enter/Space cannot re-press the last one.
  el.addEventListener('mousedown', (e) => e.preventDefault());
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return {
    el,
    keys,
    /** state: 'correct' | 'present' | 'absent' */
    setState(ch, state) {
      const b = keys[ch];
      if (!b) return;
      b.classList.remove('st-correct', 'st-present', 'st-absent');
      b.classList.add('st-' + state);
      b.setAttribute('aria-label', `${ch}, ${STATE_WORDS[lang][state]}`);
    },
  };
}

function spacer() {
  const s = document.createElement('span');
  s.className = 'kp-gap';
  return s;
}

const COMPACT = '(max-width: 700px), (max-height: 820px)'; // a 720p laptop has no room for the tall cards either

/**
 * On phones and short windows give `wrap` exactly the height left in the sheet (class mg-fit), and class mg-side when
 * the area is wide enough for board-left / controls-right. Elsewhere the wrap keeps its normal flow. Returns dispose().
 */
export function fitPlay(wrap, { query = COMPACT } = {}) {
  let disposed = false;
  let raf = 0;
  const px = (v) => parseFloat(v) || 0;
  function freeHeight(stage, sheet) {
    const st = getComputedStyle(stage);
    const stagePad = px(st.paddingTop) + px(st.paddingBottom) + px(st.borderTopWidth) + px(st.borderBottomWidth);
    if (document.body.classList.contains('mg-play')) {
      const h = stage.clientHeight - px(st.paddingTop) - px(st.paddingBottom);
      if (h > 210) return h;
    }
    if (!sheet) return window.innerHeight - stage.getBoundingClientRect().top - stagePad - 8;
    const cs = getComputedStyle(sheet);
    let max = window.innerHeight - 12;
    if (/^[\d.]+px$/.test(cs.maxHeight)) max = Math.min(max, px(cs.maxHeight));
    else if (/%$/.test(cs.maxHeight) && sheet.parentElement) {
      const p = getComputedStyle(sheet.parentElement);
      max = Math.min(max, (sheet.parentElement.clientHeight - px(p.paddingTop) - px(p.paddingBottom)) * px(cs.maxHeight) / 100);
    }
    const box = sheet.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const above = sr.top - box.top + sheet.scrollTop;
    const last = sheet.lastElementChild;
    const below = last ? Math.max(0, last.getBoundingClientRect().bottom - sr.bottom) : 0;
    return max - above - below - stagePad - px(cs.paddingBottom) - px(cs.borderBottomWidth);
  }
  function apply() {
    raf = 0;
    if (disposed || !wrap.isConnected) return;
    const compact = window.matchMedia?.(query).matches || document.documentElement.dataset.device === 'phone';
    wrap.classList.toggle('mg-fit', !!compact);
    if (!compact) {
      wrap.classList.remove('mg-side');
      wrap.style.height = '';
      return;
    }
    const stage = wrap.parentElement;
    const sheet = wrap.closest('.sheet');
    wrap.style.height = '0px';
    const h = Math.max(220, Math.floor(freeHeight(stage, sheet)));
    const st = getComputedStyle(stage);
    const w = stage.clientWidth - px(st.paddingLeft) - px(st.paddingRight);
    wrap.style.height = h + 'px';
    wrap.classList.toggle('mg-side', w >= 480 && w > h * 1.25);
    if (sheet) sheet.scrollTop = 0;
  }
  const later = () => { if (!raf && !disposed) raf = requestAnimationFrame(apply); };
  apply();
  later();
  const timers = [setTimeout(apply, 120), setTimeout(apply, 450)];
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(later) : null;
  if (ro) {
    ro.observe(wrap.parentElement);
    const sheet = wrap.closest('.sheet');
    if (sheet) ro.observe(sheet);
  }
  window.addEventListener('resize', later);
  window.addEventListener('paperring:device', later);
  return () => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    ro?.disconnect();
    window.removeEventListener('resize', later);
    window.removeEventListener('paperring:device', later);
  };
}
