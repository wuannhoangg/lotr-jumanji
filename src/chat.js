// Hộp chat nổi cho phòng online (góc dưới bên phải). Chỉ là lớp hiển thị: kênh gửi/nhận nằm ở openChat() trong net.js.
// Dùng: const chat = initChat({ send: hub.say, myName, lang }); const hub = openChat(room, { ..., onLine: (l) => chat.add(l.from, l.text, l.kind) }).
// Mọi chữ lấy từ mạng đi qua textContent (không innerHTML). Giao diện giấy khớp styles.css (tự chèn <style> một lần).
import { CHAT_MAX } from './net.js';

const TXT = {
  vi: { title: 'Trò chuyện', chat: 'Chat', hide: 'Ẩn', send: 'Gửi', ph: 'Nhập tin, Enter để gửi', empty: 'Chưa có tin nào.', gap: 'Gửi chậm lại một chút nhé.', long: `Tối đa ${CHAT_MAX} ký tự.`, offline: 'Chưa kết nối được với phòng.' },
  en: { title: 'Chat', chat: 'Chat', hide: 'Hide', send: 'Send', ph: 'Type a message, Enter to send', empty: 'No messages yet.', gap: 'Slow down a little.', long: `Up to ${CHAT_MAX} characters.`, offline: 'Not connected to the room.' },
};
const STATUS_KEY = { gap: 'gap', long: 'long', offline: 'offline' };
const CSS = `
.chat-root{position:fixed;right:12px;bottom:12px;z-index:9;font:14px/1.4 'Noto Serif Paper','Times New Roman',Georgia,serif;color:#3a291c;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
.chat-root>*{pointer-events:auto}
.chat-tab{position:relative;border:0;border-radius:5px;padding:8px 14px;background:#f6efe2;color:#3a291c;box-shadow:0 3px 0 rgba(58,41,28,.18),0 10px 24px rgba(58,41,28,.18);font:inherit;font-weight:700;cursor:pointer}
.chat-tab:hover{transform:translateY(-1px)}
.chat-badge{position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#b4532f;color:#fff8ec;font-size:12px;line-height:18px;text-align:center;box-shadow:0 1px 0 rgba(0,0,0,.3)}
.chat-box{width:min(320px,88vw);background:#f6efe2;border-radius:6px;box-shadow:0 3px 0 rgba(58,41,28,.18),0 10px 24px rgba(58,41,28,.18);padding:10px 12px;position:relative;background-image:radial-gradient(rgba(58,41,28,.04) 1px,transparent 1px);background-size:5px 5px}
.chat-box[hidden],.chat-badge[hidden]{display:none!important}
.chat-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-weight:700}
.chat-head button,.chat-form button{font:inherit;border:0;border-radius:5px;padding:5px 10px;background:#e6d6b8;color:#3a291c;box-shadow:0 2px 0 rgba(58,41,28,.25);cursor:pointer}
.chat-form button{background:#b4532f;color:#fff8ec;font-weight:700}
.chat-log{height:200px;overflow:auto;border-top:1px dotted rgba(58,41,28,.25);border-bottom:1px dotted rgba(58,41,28,.25);padding:4px 0;font-size:13px}
.chat-line{padding:2px 0;overflow-wrap:anywhere}
.chat-line b{font-weight:700}
.chat-line.sys{font-style:italic;opacity:.75}
.chat-line.mine b{color:#b4532f}
.chat-form{display:flex;gap:6px;margin-top:6px}
.chat-form input{flex:1;min-width:0;font:inherit;padding:6px 8px;border-radius:5px;border:1px solid rgba(58,41,28,.35);background:#fffaf0;color:#3a291c}
.chat-foot{display:flex;justify-content:space-between;font-size:12px;opacity:.75;margin-top:4px;min-height:14px}
/* phone: the tab sits top right under the HUD buttons (it used to cover Leave room and Roll); the box opens downwards; touch targets >= 44 px */
html[data-device="phone"] .chat-root{top:calc(var(--sat,0px) + 64px);bottom:auto;right:calc(8px + var(--sar,0px));flex-direction:column-reverse;align-items:flex-end}
html[data-device="phone"][data-orient="landscape"] .chat-root{top:calc(var(--sat,0px) + 58px)}
html[data-device="phone"] body:has(.lobbyRoot:not([hidden]) .lby:not([data-role="restore"])) .chat-root{top:calc(var(--sat,0px) + 8px)}
html[data-device="phone"] .chat-tab{width:64px;min-height:44px;padding:8px 6px}
html[data-device="phone"] .chat-box{width:min(320px,calc(100vw - 16px - var(--sal,0px) - var(--sar,0px)))}
html[data-device="phone"] .chat-log{height:min(200px,28vh)}
html[data-device="phone"] .chat-head button,html[data-device="phone"] .chat-form button{min-height:44px;min-width:44px}
html[data-device="phone"] .chat-form input{min-height:44px;font-size:16px}
html[data-device="phone"][data-orient="landscape"] .chat-log{height:64px}
`;

function injectCss() {
  if (document.getElementById('chat-css')) return;
  const s = document.createElement('style');
  s.id = 'chat-css';
  s.textContent = CSS;
  document.head.append(s);
}
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const k of kids) e.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return e;
};

/**
 * opts: { send(text) -> 'ok'|'empty'|'long'|'gap'|'offline' (hub.say), myName, lang() -> 'vi'|'en', parent (mặc định body),
 *         open (mặc định false), maxLines (mặc định 200) }
 * Returns { el, open(), close(), toggle(), add(from, text, kind), setLang(), destroy() }.
 * add(from, text, kind): kind 'chat' (from = tên) hoặc 'system' (from null). Tin khi hộp đang ẩn tăng chấm báo.
 */
export function initChat({ send, myName = '', lang = () => 'vi', parent = document.body, open = false, maxLines = 200 } = {}) {
  injectCss();
  const L = () => TXT[lang() === 'en' ? 'en' : 'vi'];
  let isOpen = false, unread = 0, noteTimer = 0;

  const badge = h('span', { class: 'chat-badge', hidden: true }, '0');
  const tab = h('button', { class: 'chat-tab', type: 'button', onclick: () => toggle() }, L().chat, badge);
  const head = h('div', { class: 'chat-head' }, h('span', {}, L().title), h('button', { type: 'button', onclick: () => close() }, L().hide));
  const log = h('div', { class: 'chat-log', role: 'log', 'aria-live': 'polite' });
  const input = h('input', { type: 'text', maxlength: CHAT_MAX, autocomplete: 'off', enterkeyhint: 'send', placeholder: L().ph, 'aria-label': L().ph });
  const sendBtn = h('button', { type: 'submit' }, L().send);
  const foot = h('div', { class: 'chat-foot' });
  const form = h('form', { class: 'chat-form', onsubmit: (e) => { e.preventDefault(); submit(); } }, input, sendBtn);
  const box = h('section', { class: 'chat-box', hidden: true }, head, log, form, foot);
  const el = h('div', { class: 'chat-root' }, box, tab);
  // Gõ chữ không được kích hoạt phím tắt của game (Space, số...).
  input.addEventListener('keydown', (e) => { e.stopPropagation(); });
  input.addEventListener('keyup', (e) => e.stopPropagation());

  const note = (key, ms = 2000) => {
    foot.textContent = key ? L()[key] : '';
    clearTimeout(noteTimer);
    if (key && ms) noteTimer = setTimeout(() => { foot.textContent = ''; }, ms);
  };
  const paintBadge = () => { badge.textContent = String(unread); badge.hidden = unread === 0; };

  function submit() {
    const text = input.value;
    const st = send ? send(text) : 'offline';
    if (st === 'ok') { input.value = ''; note(null); return; }
    if (st === 'empty') return;
    note(STATUS_KEY[st] || 'offline');
  }
  function show() { isOpen = true; box.hidden = false; unread = 0; paintBadge(); log.scrollTop = log.scrollHeight; setTimeout(() => input.focus(), 0); }
  function close() { isOpen = false; box.hidden = true; }
  const toggle = () => (isOpen ? close() : show());

  function add(from, text, kind = 'chat') {
    const sys = kind === 'system';
    const who = sys ? null : (from == null ? '?' : String(from));
    const mine = !sys && who === String(myName);
    const line = h('div', { class: 'chat-line' + (sys ? ' sys' : '') + (mine ? ' mine' : '') });
    if (!sys) line.append(h('b', {}, who + ': '));
    line.append(document.createTextNode(String(text ?? '').slice(0, CHAT_MAX)));
    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    log.append(line);
    while (log.childElementCount > maxLines) log.firstElementChild.remove();
    if (nearBottom || !isOpen) log.scrollTop = log.scrollHeight;
    if (!isOpen && !sys) { unread += 1; paintBadge(); }
  }
  function setLang() {
    tab.firstChild.textContent = L().chat;
    head.firstChild.textContent = L().title;
    head.lastChild.textContent = L().hide;
    input.placeholder = L().ph; input.setAttribute('aria-label', L().ph);
    sendBtn.textContent = L().send;
  }
  parent.append(el);
  setLang();
  if (open) show();

  return {
    el, open: show, close, toggle, add, setLang,
    /** Đổi z-index: trong sảnh chờ (lớp phủ setup z 20) đặt 25, trong ván để 9 (dưới bảng câu hỏi z 10). */
    setZ(z) { el.style.zIndex = String(z); },
    get isOpen() { return isOpen; },
    /** Tên hiển thị của mình (để tô màu dòng của mình). */
    setName(n) { myName = n; },
    destroy() { clearTimeout(noteTimer); el.remove(); },
  };
}

