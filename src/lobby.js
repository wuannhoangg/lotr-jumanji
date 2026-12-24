// Online lobby screens (host room, guest join, seat list) and the small connection chip.
// DOM only through h(): every name and number that came over the network goes in with textContent, never innerHTML,
// and never into a class or style (state classes come from a fixed list).
// Text: LSTR below (vi/en, picked by ctx.lang). Styles: one <style id="lobby-css"> added on first use, paper tokens
// from styles.css (--paper, --ink, --kraft, --accent) with fallbacks; layout follows <html data-device> (src/device.js).
//
//   openHostLobby(root, ctx)  -> { update(session), close() }
//   openGuestLobby(root, ctx) -> { showSeats(session, mySeat), update(session), setBusy(b), setStage(name), setError(text), close() }
//     while busy: a progress line ("Finding room · 7 s", updated each second) and a Cancel button (ctx.onCancel()); setStage('broker'|'find'|'link'|'wait')
//   renderStatusChip(root, ctx) -> { update(status), destroy() }
//   openRestorePrompt(root, ctx) -> { setBusy(b), setError(text), setNote(text), close() }   (host page was reloaded: old room still kept)
//   closeLobby()
//   ctx: { lang, code, url?, session (public view from netsession.toPublic()), mySeat?,
//          onStart(), onLeave(), onKick(seat), onReady(bool), onJoin(code), onCancel(), onCopy(kind, ok), onRetry(),
//          onCharacter() (host and guest: opens the Character panel; a guest edits only their own name and race) }
import { ROOM_ALPHABET, ROOM_CODE_LENGTH, normalizeRoomCode } from './net.js';
import { normGame } from './gamesettings.js';
import { RACES, RACE_KEYS } from './races.js';

export const LSTR = {
  vi: {
    room: 'Phòng', code: 'Mã phòng', copyCode: 'Chép mã', copyLink: 'Chép liên kết', copied: 'Đã chép', copyFail: 'Không chép được',
    host: 'Chủ phòng', guest: 'Khách', empty: 'Trống', you: 'Bạn',
    ready: 'Sẵn sàng', unready: 'Hủy sẵn sàng', notReady: 'Chưa sẵn sàng', disconnected: 'Mất kết nối', expired: 'Đã rời',
    character: 'Nhân vật', settings: 'Cài đặt',
    rulesHead: 'Cài đặt của chủ phòng', ruleDiff: 'Độ khó', diffNames: ['Dễ', 'Thường', 'Khó'], ruleTime: 'Thời gian', timeAuto: 'Tự động', timeNone: 'Không giới hạn', timeMin: (n) => `${n} phút`, ruleShadow: 'Bóng Tối ban đầu', ruleQ: (n) => (n ? `${n} s mỗi câu` : 'Không đếm giờ câu'),
    start: 'Bắt đầu', leave: 'Rời phòng', kick: 'Mời ra', join: 'Vào', joinTitle: 'Vào phòng', placeholder: 'ABCDE', badCode: 'Mã phòng gồm 5 ký tự.',
    noguests: 'Chờ khách', notready: 'Chờ mọi người sẵn sàng', offline: 'Có người mất kết nối',
    connecting: 'Đang kết nối', connected: 'Đã kết nối', reconnecting: (a, m) => `Mất kết nối, thử lại ${a}/${m}`, lost: 'Mất kết nối', closed: 'Đã rời', retry: 'Thử lại', hostAway: 'Chủ phòng tạm rời', restoreTitle: 'Phòng cũ vẫn còn', restoreLeft: (t) => `Còn ${t}`, restoreResume: 'Tiếp tục phòng', restoreDiscard: 'Bỏ phòng', claiming: (a, m) => `Đang mở lại phòng ${a}/${m}`, claimFail: 'Không mở lại được phòng', restoreBad: 'Phòng này không khôi phục được',
    seconds: (n) => `${n} s`, ping: (n) => `${n} ms`, kickLabel: (n) => `Mời ${n} ra`, seatLabel: (n, t, s) => `${n}, ${t}${s ? ', ' + s : ''}`, copyOk: 'Đã chép', waitJoin: 'Đang vào', cancel: 'Hủy',
    stage: { broker: 'Tìm máy chủ', find: 'Tìm phòng', link: 'Nối máy', wait: 'Chờ chủ phòng' },
  },
  en: {
    room: 'Room', code: 'Room code', copyCode: 'Copy code', copyLink: 'Copy link', copied: 'Copied', copyFail: 'Could not copy',
    host: 'Host', guest: 'Guest', empty: 'Empty', you: 'You',
    ready: 'Ready', unready: 'Cancel ready', notReady: 'Not ready', disconnected: 'Disconnected', expired: 'Left',
    character: 'Character', settings: 'Settings',
    rulesHead: 'Host settings', ruleDiff: 'Difficulty', diffNames: ['Easy', 'Normal', 'Hard'], ruleTime: 'Game time', timeAuto: 'Automatic', timeNone: 'No limit', timeMin: (n) => `${n} min`, ruleShadow: 'Starting Shadow', ruleQ: (n) => (n ? `${n} s per question` : 'No question timer'),
    start: 'Start', leave: 'Leave room', kick: 'Kick', join: 'Join', joinTitle: 'Join a room', placeholder: 'ABCDE', badCode: 'Room codes have 5 characters.',
    noguests: 'Waiting for guests', notready: 'Not everyone is ready', offline: 'Someone disconnected',
    connecting: 'Connecting', connected: 'Connected', reconnecting: (a, m) => `Reconnecting ${a}/${m}`, lost: 'Disconnected', closed: 'Closed', retry: 'Retry', hostAway: 'Host is away', restoreTitle: 'Old room kept', restoreLeft: (t) => `${t} left`, restoreResume: 'Continue room', restoreDiscard: 'Discard', claiming: (a, m) => `Reopening the room ${a}/${m}`, claimFail: 'Could not reopen the room', restoreBad: 'This room cannot be restored',
    seconds: (n) => `${n} s`, ping: (n) => `${n} ms`, kickLabel: (n) => `Kick ${n}`, seatLabel: (n, t, s) => `${n}, ${t}${s ? ', ' + s : ''}`, copyOk: 'Copied', waitJoin: 'Joining', cancel: 'Cancel',
    stage: { broker: 'Server', find: 'Finding room', link: 'Linking', wait: 'Waiting for host' },
  },
};
const L = (ctx) => LSTR[ctx?.lang === 'en' ? 'en' : 'vi'];

// ------------------------------------------------------------------ pure helpers (also tested in node) ---------------
/** Room code from whatever was typed or pasted: a link with ?join= gives its code; otherwise upper case, only the room alphabet, 5 characters. */
export function sanitizeCode(raw) {
  let s = String(raw ?? '');
  const m = /[?&]join=([^&#\s]+)/i.exec(s); if (m) s = m[1];
  s = normalizeRoomCode(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let out = '';
  for (const ch of s) { if (ROOM_ALPHABET.includes(ch)) out += ch; if (out.length >= ROOM_CODE_LENGTH) break; }
  return out;
}
/** Invite link: this page with ?join=CODE, every other parameter kept except the ones that must not travel (auto bot, old join). */
export function inviteLink(href, code) {
  const u = new URL(href); u.hash = '';
  for (const k of ['join', 'auto', 'noautostart', 'cine', 'timerx']) u.searchParams.delete(k);
  u.searchParams.set('join', code);
  return u.toString();
}
const CTRL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const SEAT_STATES = ['ready', 'joined', 'disconnected', 'expired', 'empty'];
const WHYS = ['noguests', 'notready', 'offline'];
/** The public session comes from the network: keep only known fields in known ranges. */
export function normSession(p) {
  const seats = [];
  for (const s of (Array.isArray(p?.seats) ? p.seats : []).slice(0, 4)) {
    const kind = s?.kind === 'host' || s?.kind === 'guest' ? s.kind : 'empty';
    seats.push({
      kind, seat: Number.isInteger(s?.seat) ? s.seat : null, race: kind !== 'empty' && typeof s?.race === 'string' && RACE_KEYS.includes(s.race) ? s.race : null,   // whitelist: only a known key survives
      name: kind === 'empty' ? '' : [...String(s?.name ?? '').replace(CTRL, ' ').trim()].slice(0, 16).join(''),
      state: SEAT_STATES.includes(s?.state) ? s.state : 'joined', ready: !!s?.ready, connected: !!s?.connected,
      rtt: Number.isFinite(s?.rtt) ? Math.max(0, Math.min(9999, Math.round(s.rtt))) : null,
      hold: Number.isFinite(s?.hold) ? Math.max(0, Math.min(999, Math.round(s.hold))) : 0,
    });
  }
  while (seats.length < 4) seats.push({ kind: 'empty', seat: null, name: '', race: null, state: 'empty', ready: false, connected: false, rtt: null, hold: 0 });
  return { canStart: !!p?.canStart, why: WHYS.includes(p?.why) ? p.why : null, locked: !!p?.locked, game: normGame(p?.game), seats };
}
/** The host's settings as one read-only line for guests (a fixed list of words and numbers, never network text). */
export function gameLine(game, T) {
  const g = normGame(game); if (!g) return '';
  return [`${T.ruleDiff}: ${T.diffNames[g.diff - 1]}`, `${T.ruleTime}: ${g.time === 'auto' ? T.timeAuto : g.time === 0 ? T.timeNone : T.timeMin(g.time)}`, `${T.ruleShadow}: ${g.shadow}`, T.ruleQ(g.qsec)].join(' · ');
}

// ------------------------------------------------------------------ DOM ----------------------------------------------
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat()) { if (c == null || c === false) continue; el.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return el;
}

const RACE_CSS = RACE_KEYS.map((k) => `.lby-race[data-race="${k}"] { --race:${RACES[k].color}; }`).join('\n');   // colours from the constant table, never from the network
const CSS = `
.lby { --lby-ok:#4a8a3c; --lby-wait:#a39274; --lby-warn:#c98a1b; --lby-bad:#a33;
  position:relative; box-sizing:border-box; width:min(760px,100%); max-height:calc(var(--dvh,1vh) * 100 - 24px); overflow:auto; margin:0 auto;
  display:flex; flex-direction:column; gap:12px; padding:14px 16px; color:var(--ink,#3a291c); font:inherit; font-size:16px; line-height:1.3;
  background:var(--paper,#f6efe2) radial-gradient(rgba(58,41,28,.04) 1px, transparent 1px) 0 0/5px 5px; border-radius:6px; box-shadow:var(--shadow,0 3px 0 rgba(58,41,28,.18),0 10px 24px rgba(58,41,28,.18)); }
.lby > * { flex-shrink:0; }
.lby *, .lby *::before, .lby *::after { box-sizing:border-box; }
.lby h2 { margin:0; font-size:22px; }
.lby[data-role="guest"] { width:min(480px,100%); }
.lby-main { display:flex; flex-direction:column; gap:12px; min-height:0; }
.lby-codecard { display:flex; flex-direction:column; align-items:center; gap:8px; padding:12px; border-radius:6px; background:#fffaf0; box-shadow:inset 0 0 0 2px var(--ink,#3a291c); }
.lby-label { font-size:13px; letter-spacing:.14em; text-transform:uppercase; opacity:.75; }
.lby-code { margin:0; font-size:clamp(40px,13vw,60px); font-weight:700; letter-spacing:.18em; padding-left:.18em; font-variant-numeric:tabular-nums; user-select:all; -webkit-user-select:all; line-height:1.1; }
.lby-actions { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; width:100%; }
.lby-toast { min-height:1.3em; font-size:14px; font-weight:700; color:var(--lby-ok); }
.lby-seats { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:8px; }
.lby-seat { display:grid; grid-template-columns:auto 1fr auto; align-items:center; column-gap:10px; row-gap:2px; min-height:56px; padding:8px 12px; border-radius:6px; background:#fffaf0; box-shadow:inset 0 0 0 1px rgba(58,41,28,.28); }
.lby-seat[data-me="1"] { box-shadow:inset 0 0 0 2px var(--accent,#b4532f); }
.lby-seat[data-state="empty"] { background:transparent; box-shadow:inset 0 0 0 1px rgba(58,41,28,.2); opacity:.7; }
.lby-dot { width:14px; height:14px; border-radius:50%; background:var(--lby-wait); box-shadow:0 1px 0 rgba(0,0,0,.3); }
.lby-seat[data-state="ready"] .lby-dot { background:var(--lby-ok); }
.lby-seat[data-state="disconnected"] .lby-dot { background:var(--lby-warn); }
.lby-seat[data-state="expired"] .lby-dot { background:var(--lby-bad); }
.lby-seat[data-state="empty"] .lby-dot { background:transparent; box-shadow:inset 0 0 0 1px rgba(58,41,28,.4); }
.lby-who { display:flex; flex-direction:column; min-width:0; }
.lby-name { font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.lby-sub { font-size:13px; opacity:.8; }
.lby-race { display:inline-block; padding:0 6px; border-radius:8px; font-size:12px; font-weight:700; color:#fff; background:var(--race,#8a7a5a); }
${RACE_CSS}
.lby-right { display:flex; align-items:center; gap:8px; justify-self:end; font-size:14px; }
.lby-ping { font-size:12px; font-variant-numeric:tabular-nums; opacity:.8; }
.lby-ping[data-q="bad"] { color:var(--lby-bad); opacity:1; } .lby-ping[data-q="ok"] { color:var(--lby-warn); opacity:1; }
.lby-tools { display:flex; gap:8px; margin:12px 0 4px; }
.lby-tool { flex:1; display:flex; align-items:center; justify-content:center; gap:8px; min-height:44px; font-weight:600; }
.lby-tool span { font-size:18px; line-height:1; }
.lby-foot { position:sticky; bottom:-14px; z-index:2; display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:0 -16px -14px; padding:10px 16px 14px; background:var(--paper,#f6efe2); box-shadow:0 -8px 12px var(--paper,#f6efe2); }
.lby-why { flex:1 1 100%; min-height:1.2em; font-size:14px; font-style:italic; opacity:.85; }
.lby-foot .lby-grow { flex:1 1 0; }
.lby button { min-height:44px; min-width:44px; font:inherit; }
.lby button.big { min-height:52px; font-size:19px; }
.lby button:focus-visible, .lby input:focus-visible { outline:3px solid var(--accent,#b4532f); outline-offset:2px; }
.lby-field { display:flex; flex-direction:column; align-items:center; gap:10px; padding:12px; }
.lby-input { width:100%; max-width:340px; text-align:center; text-transform:uppercase; font:inherit; font-size:clamp(32px,10vw,48px); font-weight:700; letter-spacing:.2em; padding:8px 6px 8px calc(6px + .2em); min-height:60px; }
.lby-err { min-height:1.3em; font-size:14px; font-weight:700; color:var(--lby-bad); }
.lby-prog { display:flex; align-items:center; justify-content:center; gap:8px; max-width:100%; min-height:1.3em; font-size:15px; font-weight:700; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; text-align:center; }
.lby-prog[hidden] { display:none; }
.lby-prog::before { content:''; flex:none; width:10px; height:10px; border-radius:50%; background:var(--lby-warn); }
@media (prefers-reduced-motion:no-preference) { .lby-prog::before { animation:lby-pulse 1s ease-in-out infinite; } @keyframes lby-pulse { 50% { opacity:.25; transform:scale(.7); } } }
.lby-rules { display:flex; flex-direction:column; gap:2px; padding:8px 12px; border-radius:6px; background:#fffaf0; box-shadow:inset 0 0 0 1px rgba(58,41,28,.28); }
.lby-rules[hidden] { display:none; }
.lby-rules p { margin:0; font-size:15px; font-weight:600; overflow-wrap:anywhere; }
.lby-readywrap { display:flex; }
.lby-readywrap .big { width:100%; min-height:60px; font-size:22px; }
.lby-readywrap .big[aria-pressed="true"] { background:var(--ink,#3a291c); color:var(--paper,#f6efe2); }
.lby-chip { position:fixed; z-index:40; top:calc(8px + var(--sat,0px)); left:50%; transform:translateX(-50%); max-width:calc(100vw - 16px - var(--sal,0px) - var(--sar,0px)); display:flex; align-items:center; gap:8px; padding:4px 10px; min-height:32px; border-radius:16px; font-size:13px; color:var(--ink,#3a291c); background:var(--paper,#f6efe2); box-shadow:var(--shadow,0 3px 0 rgba(58,41,28,.18),0 6px 14px rgba(58,41,28,.2)); }
.lby[data-role="restore"] { width:min(440px,100%); }
.lby-restore-left { font-size:20px; font-weight:700; font-variant-numeric:tabular-nums; }
.lby-chip, .lby-chip * { white-space:nowrap; }
.lby-chip .lby-dot { width:10px; height:10px; flex:none; }
.lby-chip[data-state="connected"] .lby-dot { background:var(--lby-ok,#4a8a3c); }
.lby-chip[data-state="reconnecting"] .lby-dot, .lby-chip[data-state="connecting"] .lby-dot { background:var(--lby-warn,#c98a1b); }
.lby-chip[data-state="lost"] .lby-dot, .lby-chip[data-state="closed"] .lby-dot { background:var(--lby-bad,#a33); }
.lby-chip[data-state="lost"], .lby-chip[data-state="reconnecting"] { box-shadow:0 0 0 2px var(--lby-warn,#c98a1b), var(--shadow,0 6px 14px rgba(58,41,28,.2)); }
.lby-chip[data-state="lost"] { box-shadow:0 0 0 2px var(--lby-bad,#a33), var(--shadow,0 6px 14px rgba(58,41,28,.2)); }
.lby-chip button { min-height:32px; padding:2px 10px; font:inherit; font-size:13px; }
html[data-input="touch"] .lby-chip button { min-height:44px; }
html[data-device="phone"] .lby { width:100%; max-height:calc(var(--dvh,1vh) * 100); border-radius:0; padding:12px 14px calc(12px + var(--sab,0px)); }
html[data-device="phone"] .lby-foot { margin:0 -14px calc(-12px - var(--sab,0px)); padding:10px 14px calc(12px + var(--sab,0px)); bottom:calc(-12px - var(--sab,0px)); }
html[data-device="phone"] .lby button, html[data-input="touch"] .lby button { min-height:48px; }
html[data-device="phone"] .lby-foot .big { flex:1 1 100%; order:-1; }
html[data-device="phone"] .lby-foot button.ghost { flex:1 1 100%; }
@media (min-width:700px) { html:not([data-device="phone"]) .lby-main { display:grid; grid-template-columns:minmax(260px,330px) 1fr; align-items:start; gap:16px; } html:not([data-device="phone"]) .lby-codecard { padding:18px 12px; } }
@media (orientation:landscape) and (max-height:480px) { html[data-device="phone"] .lby-main { display:grid; grid-template-columns:minmax(200px,40%) 1fr; gap:12px; align-items:start; } html[data-device="phone"] .lby-code { font-size:40px; } }
@media (min-width:700px) { html:not([data-device="phone"]) .lby[data-role="guest"] .lby-main { display:flex; align-items:stretch; } }
@media (prefers-reduced-motion:no-preference) { .lby-toast { transition:opacity .2s; } }
`;
function ensureCss() {
  if (document.getElementById('lobby-css')) return;
  document.head.append(h('style', { id: 'lobby-css' }, CSS));
}

async function copyText(text) {
  try { if (navigator.clipboard?.writeText && (globalThis.isSecureContext ?? true)) { await navigator.clipboard.writeText(text); return true; } } catch { /* fall through */ }
  let ta = null;
  try {
    ta = h('textarea', { readonly: '', 'aria-hidden': 'true', tabindex: '-1', style: 'position:fixed;left:-9999px;top:0;opacity:0' });
    ta.value = text; document.body.append(ta); ta.select(); ta.setSelectionRange(0, text.length);
    return !!document.execCommand('copy');
  } catch { return false; } finally { try { ta?.remove(); } catch { /* ignore */ } }
}

let current = null;   // { el, timer, close }
export function closeLobby() { const c = current; current = null; if (c) c.close(); }

/** 125 -> '2:05' */
export function clockText(sec) { const n = Math.max(0, Math.floor(Number(sec) || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; }
function pingQ(ms) { return ms < 120 ? 'good' : ms < 300 ? 'ok' : 'bad'; }

/** Seat list (shared by host and guest). Returns the <ul>; `fill(session, mySeat)` rebuilds the rows. */
function seatList(ctx, T, canKick) {
  const ul = h('ul', { class: 'lby-seats', role: 'list' });
  let holds = [];
  const fill = (sess, mySeat) => {
    const focusKey = document.activeElement?.getAttribute?.('data-k') || null;
    ul.textContent = ''; holds = [];
    for (const s of sess.seats) {
      const tag = s.kind === 'host' ? T.host : s.kind === 'guest' ? T.guest : T.empty;
      const stateText = s.kind === 'host' || s.kind === 'empty' ? '' : s.state === 'ready' ? T.ready : s.state === 'disconnected' ? T.disconnected : s.state === 'expired' ? T.expired : T.notReady;
      const st = s.kind === 'empty' ? 'empty' : s.state;
      const holdEl = s.state === 'disconnected' && s.hold > 0 ? h('span', { class: 'lby-hold' }, T.seconds(s.hold)) : null;
      if (holdEl) holds.push({ el: holdEl, until: Date.now() + s.hold * 1000 });
      const me = mySeat != null && s.kind === 'guest' && s.seat === mySeat;
      const sub = [tag, stateText].filter(Boolean).join(' · ');
      const raceChip = s.race ? h('span', { class: 'lby-race', 'data-race': s.race }, RACES[s.race][ctx?.lang === 'en' ? 'en' : 'vi'].name) : null;
      const kick = canKick && s.kind === 'guest' && s.seat != null ? h('button', { type: 'button', class: 'ghost', 'data-k': 'k' + s.seat, 'aria-label': T.kickLabel(s.name), onclick: () => ctx.onKick?.(s.seat) }, T.kick) : null;
      ul.append(h('li', { class: 'lby-seat', 'data-state': st, 'data-me': me ? '1' : null, 'data-seat': s.seat == null ? null : String(s.seat), 'aria-label': s.kind === 'empty' ? T.empty : T.seatLabel(s.name, tag, [raceChip?.textContent, stateText].filter(Boolean).join(', ')) },
        h('span', { class: 'lby-dot', 'aria-hidden': 'true' }),
        h('span', { class: 'lby-who' }, h('span', { class: 'lby-name' }, s.kind === 'empty' ? T.empty : s.name + (me ? ` (${T.you})` : '')), s.kind === 'empty' ? null : h('span', { class: 'lby-sub' }, raceChip, raceChip ? ' ' : null, sub, holdEl ? ' · ' : null, holdEl)),
        h('span', { class: 'lby-right' }, s.kind === 'guest' && s.connected && s.rtt != null ? h('span', { class: 'lby-ping', 'data-q': pingQ(s.rtt) }, T.ping(s.rtt)) : null, kick)));
    }
    if (focusKey) ul.querySelector(`[data-k="${focusKey.replace(/[^\w-]/g, '')}"]`)?.focus();
  };
  const tick = () => { const now = Date.now(); for (const x of holds) x.el.textContent = T.seconds(Math.max(0, Math.ceil((x.until - now) / 1000))); };
  return { ul, fill, tick };
}

function mount(root, el, extraClose) {
  closeLobby(); ensureCss();
  root.textContent = ''; root.append(el);
  const c = { el, timer: null, close() { clearInterval(c.timer); try { el.remove(); } catch { /* gone */ } extraClose?.(); } };
  current = c; return c;
}

// ------------------------------------------------------------------ host ---------------------------------------------
export function openHostLobby(root, ctx = {}) {
  const T = L(ctx);
  const code = sanitizeCode(ctx.code);
  const url = ctx.url || (typeof location !== 'undefined' ? inviteLink(location.href, code) : '');
  const toast = h('span', { class: 'lby-toast', role: 'status', 'aria-live': 'polite' });
  let toastT = null;
  const say = (text) => { toast.textContent = text; clearTimeout(toastT); toastT = setTimeout(() => { toast.textContent = ''; }, 1800); };
  const copy = async (kind) => { const ok = await copyText(kind === 'link' ? url : code); say(ok ? T.copied : T.copyFail); ctx.onCopy?.(kind, ok); };
  const list = seatList(ctx, T, true);
  const why = h('span', { class: 'lby-why', id: 'lby-why', 'aria-live': 'polite' });
  const startBtn = h('button', { type: 'button', class: 'big', 'aria-describedby': 'lby-why', onclick: () => { if (!startBtn.disabled) ctx.onStart?.(); } }, T.start);
  const leaveBtn = h('button', { type: 'button', class: 'ghost', onclick: () => ctx.onLeave?.() }, T.leave);
  const codeEl = h('p', { class: 'lby-code', 'aria-label': `${T.code} ${[...code].join(' ')}` }, code);
  const el = h('section', { class: 'lby', 'data-role': 'host', role: 'region', 'aria-label': `${T.room} ${code}` },
    h('h2', {}, T.room),
    h('div', { class: 'lby-main' },
      h('div', { class: 'lby-codecard' }, h('span', { class: 'lby-label' }, T.code), codeEl,
        h('div', { class: 'lby-actions' }, h('button', { type: 'button', onclick: () => copy('code') }, T.copyCode), h('button', { type: 'button', onclick: () => copy('link') }, T.copyLink)), toast),
      list.ul),
    // bản 11: two buttons open their own panels (main.js menu.panel): races and skills, and the room settings
    (ctx.onCharacter || ctx.onSettings) ? h('div', { class: 'lby-tools' },
      ctx.onCharacter ? h('button', { type: 'button', class: 'lby-tool', 'data-k': 'character', onclick: () => ctx.onCharacter() }, h('span', { 'aria-hidden': 'true' }, '☺'), T.character) : null,
      ctx.onSettings ? h('button', { type: 'button', class: 'lby-tool', 'data-k': 'settings', onclick: () => ctx.onSettings() }, h('span', { 'aria-hidden': 'true' }, '⚙'), T.settings) : null) : null,
    h('div', { class: 'lby-foot' }, why, leaveBtn, h('span', { class: 'lby-grow' }), startBtn));
  const c = mount(root, el, () => clearTimeout(toastT));
  const update = (session) => {
    const s = normSession(session);
    list.fill(s, null);
    startBtn.disabled = !s.canStart;
    why.textContent = s.canStart || s.locked || !s.why ? '' : T[s.why];
  };
  update(ctx.session);
  c.timer = setInterval(list.tick, 1000);
  (el.querySelector('.lby-actions button') || startBtn).focus?.({ preventScroll: true });
  return { el, update, close: closeLobby };
}

// ------------------------------------------------------------------ guest --------------------------------------------
export function openGuestLobby(root, ctx = {}) {
  const T = L(ctx);
  let mySeat = ctx.mySeat ?? null, busy = false, code = sanitizeCode(ctx.code), stage = 'broker', t0 = 0, progT = null;
  const el = h('section', { class: 'lby', 'data-role': 'guest', role: 'region', 'aria-label': T.joinTitle });
  const c = mount(root, el, () => clearInterval(progT));
  const err = h('span', { class: 'lby-err', role: 'alert' });
  const input = h('input', { class: 'lby-input', type: 'text', inputmode: 'text', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '120', enterkeyhint: 'go', placeholder: T.placeholder, 'aria-label': T.code });
  const joinBtn = h('button', { type: 'button', class: 'big', onclick: () => go() }, T.join);
  const leaveBtn = h('button', { type: 'button', class: 'ghost', onclick: () => ctx.onLeave?.() }, T.leave);
  const cancelBtn = h('button', { type: 'button', class: 'ghost lby-cancel', hidden: '', onclick: () => ctx.onCancel?.() }, T.cancel);
  const prog = h('span', { class: 'lby-prog', role: 'status', 'aria-live': 'polite', hidden: '' });
  let list = null, readyBtn = null, session = null;
  const rulesText = h('p', {}), rules = h('div', { class: 'lby-rules', role: 'status', 'aria-live': 'polite', hidden: '' }, h('span', { class: 'lby-label' }, T.rulesHead), rulesText);   // read-only: the host's game settings

  const paintProg = () => { prog.textContent = `${T.stage[stage] || T.stage.broker} · ${T.seconds(Math.max(0, Math.floor((Date.now() - t0) / 1000)))}`; };
  const sync = () => {
    joinBtn.disabled = busy || code.length !== ROOM_CODE_LENGTH; input.disabled = busy;
    cancelBtn.hidden = !busy; leaveBtn.hidden = busy; prog.hidden = !busy;
    if (busy && !progT) { t0 = Date.now(); paintProg(); progT = setInterval(paintProg, 1000); }
    else if (!busy && progT) { clearInterval(progT); progT = null; prog.textContent = ''; stage = 'broker'; }
  };
  const onType = (e) => {
    if (e?.isComposing) return;   // soft keyboards compose words: touch the value only when the composition ends
    const next = sanitizeCode(input.value);
    if (next !== input.value) input.value = next;
    code = next; err.textContent = ''; sync();
  };
  input.addEventListener('input', onType); input.addEventListener('compositionend', onType);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  async function go() {
    if (busy) return;
    if (code.length !== ROOM_CODE_LENGTH) { err.textContent = T.badCode; return; }
    busy = true; err.textContent = ''; sync(); joinBtn.textContent = T.waitJoin;
    try { await ctx.onJoin?.(code); } catch { /* the caller shows its own error through setError */ }
    busy = false; joinBtn.textContent = T.join; sync();
  }
  const showEnter = () => {
    el.textContent = '';
    el.append(h('h2', {}, T.joinTitle), h('div', { class: 'lby-field' }, h('span', { class: 'lby-label' }, T.code), input, err, prog),
      h('div', { class: 'lby-foot' }, leaveBtn, cancelBtn, h('span', { class: 'lby-grow' }), joinBtn));
    input.value = code; sync(); input.focus({ preventScroll: true });
  };
  const showSeats = (sess, seat) => {
    if (seat != null) mySeat = seat;
    list = seatList(ctx, T, false); session = sess;
    const me = () => normSession(session).seats.find((s) => s.kind === 'guest' && s.seat === mySeat) || null;
    readyBtn = h('button', { type: 'button', class: 'big', 'aria-pressed': 'false', onclick: () => ctx.onReady?.(!(me()?.ready)) }, T.ready);
    el.textContent = ''; clearInterval(c.timer);
    el.append(...[h('h2', {}, code ? `${T.room} ${code}` : T.room), h('div', { class: 'lby-main' }, list.ul), rules,
      ctx.onCharacter ? h('div', { class: 'lby-tools' }, h('button', { type: 'button', class: 'lby-tool', 'data-k': 'character', onclick: () => ctx.onCharacter() }, h('span', { 'aria-hidden': 'true' }, '☺'), T.character)) : null,
      h('div', { class: 'lby-foot' }, h('div', { class: 'lby-readywrap', style: 'flex:1 1 100%;order:-1' }, readyBtn), leaveBtn)].filter(Boolean));
    c.timer = setInterval(list.tick, 1000);
    update(sess); readyBtn.focus({ preventScroll: true });
  };
  const update = (sess) => {
    session = sess;
    if (!list) return;
    const s = normSession(sess);
    list.fill(s, mySeat);
    rulesText.textContent = gameLine(s.game, T); rules.hidden = !rulesText.textContent;
    const mine = s.seats.find((x) => x.kind === 'guest' && x.seat === mySeat);
    const on = !!mine?.ready;
    if (readyBtn) { readyBtn.textContent = on ? T.unready : T.ready; readyBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); readyBtn.disabled = !mine || !mine.connected || s.locked; }
  };
  if (ctx.session) showSeats(ctx.session, mySeat); else showEnter();
  return {
    el, update, showSeats, showEnter,
    setBusy(b) { busy = !!b; sync(); },
    /** 'broker' | 'find' | 'link' | 'wait': which step of joining the progress line shows (unknown names are ignored). */
    setStage(name) { if (Object.hasOwn(T.stage, name)) { stage = name; if (busy) paintProg(); } },
    setError(text) { err.textContent = String(text ?? ''); },
    setCode(cd) { code = sanitizeCode(cd); input.value = code; sync(); },
    close: closeLobby,
  };
}

// ------------------------------------------------------------------ restore prompt ----------------------------------
/**
 * "Old room kept: code XXXXX, mm:ss left" with Continue / Discard. ctx: { lang, code, left (seconds), guests, onResume(), onDiscard() }.
 * The countdown ticks locally; at 0:00 the Continue button still works (guests can press Retry and use their token).
 */
export function openRestorePrompt(root, ctx = {}) {
  const T = L(ctx);
  const code = sanitizeCode(ctx.code);
  let left = Math.max(0, Math.floor(ctx.left || 0)), busy = false;
  const clock = h('output', { class: 'lby-restore-left', 'aria-live': 'off' });
  const err = h('span', { class: 'lby-err', role: 'alert' }), note = h('span', { class: 'lby-toast', role: 'status', 'aria-live': 'polite' });
  const resume = h('button', { type: 'button', class: 'big', onclick: async () => { if (busy) return; setBusy(true); err.textContent = ''; try { await ctx.onResume?.(); } catch { /* the caller reports through setError */ } setBusy(false); } }, T.restoreResume);
  const discard = h('button', { type: 'button', class: 'ghost', onclick: () => { if (!busy) ctx.onDiscard?.(); } }, T.restoreDiscard);
  const paint = () => { clock.textContent = T.restoreLeft(clockText(left)); };
  function setBusy(b) { busy = !!b; resume.disabled = discard.disabled = busy; }
  const el = h('section', { class: 'lby', 'data-role': 'restore', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.restoreTitle },
    h('h2', {}, T.restoreTitle),
    h('div', { class: 'lby-codecard' }, h('span', { class: 'lby-label' }, T.code), h('p', { class: 'lby-code', 'aria-label': `${T.code} ${[...code].join(' ')}` }, code), clock, note, err),
    h('div', { class: 'lby-foot' }, discard, h('span', { class: 'lby-grow' }), resume));
  root.hidden = false;
  const c = mount(root, el, () => { root.hidden = true; });   // the box goes away with its content (another lobby opened, or Discard)
  paint(); c.timer = setInterval(() => { left = Math.max(0, left - 1); paint(); }, 1000);
  resume.focus({ preventScroll: true });
  return { el, setBusy, setError(t) { err.textContent = String(t ?? ''); }, setNote(t) { note.textContent = String(t ?? ''); }, close: closeLobby };
}

// ------------------------------------------------------------------ connection chip ----------------------------------
let chipCur = null;
/**
 * Small chip in the top centre: a dot, the ping, and when the link is in trouble a short sentence plus a Retry button.
 * update(status) takes ResilientRoom.status() ({state, attempt, max, retryIn, rtt}). ctx: { lang, onRetry(), onLeave() }.
 */
export function renderStatusChip(root, ctx = {}) {
  chipCur?.destroy(); ensureCss();
  const T = L(ctx);
  const dot = h('span', { class: 'lby-dot', 'aria-hidden': 'true' });
  const text = h('span', { class: 'lby-chiptext' });
  const retry = h('button', { type: 'button', onclick: () => ctx.onRetry?.() }, T.retry);
  const leave = ctx.onLeave ? h('button', { type: 'button', class: 'ghost', onclick: () => ctx.onLeave() }, T.leave) : null;
  const el = h('div', { class: 'lby-chip', role: 'status', 'aria-live': 'polite', 'data-state': 'connecting' }, dot, text, retry, leave);
  (root || document.body).append(el);
  let last = { state: 'connecting' }, at = Date.now(), timer = null;
  const paint = () => {
    const s = last, retryIn = Math.max(0, (s.retryIn || 0) - Math.round((Date.now() - at) / 1000));
    const known = ['connecting', 'connected', 'reconnecting', 'lost', 'closed'].includes(s.state) ? s.state : 'connecting';
    el.setAttribute('data-state', known); el.removeAttribute('title');
    let label;
    if (known === 'connected') label = Number.isFinite(s.rtt) && s.rtt > 0 ? T.ping(Math.min(9999, Math.round(s.rtt))) : '';
    else if (known === 'reconnecting' && s.reason !== 'offline') {
      // the host's page is gone for now (it may be reloading): count down what is left of the 3 minutes
      const left = Math.max(0, (s.left || 0) - Math.round((Date.now() - at) / 1000));
      label = `${T.hostAway} · ${clockText(left)}`;
      el.setAttribute('title', T.reconnecting(Math.min(99, s.attempt | 0), Math.min(99, s.max | 0)));
    }
    else if (known === 'reconnecting') label = T.reconnecting(Math.min(99, s.attempt | 0), Math.min(99, s.max | 0)) + (retryIn > 0 ? ' · ' + T.seconds(retryIn) : '');
    else label = T[known];
    text.textContent = label;
    el.setAttribute('aria-label', known === 'connected' ? `${T.connected}${label ? ', ' + label : ''}` : label);
    retry.hidden = !(known === 'lost' || (known === 'reconnecting' && !s.trying));
    if (leave) leave.hidden = known !== 'lost';
  };
  const update = (status) => { last = status || last; at = Date.now(); paint(); };
  const destroy = () => { clearInterval(timer); try { el.remove(); } catch { /* gone */ } if (chipCur === api) chipCur = null; };
  const api = { el, update, destroy };
  timer = setInterval(paint, 1000);
  paint(); chipCur = api;
  return api;
}
