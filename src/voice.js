// Voice chat cho phòng online. Chỉ chạy qua PeerJS (room.peer); ?net=local không có voice (báo rõ, không lỗi).
// Port đơn giản từ lotr-monopoly src/net/voice.ts (JS thuần, không đủ tính năng: không push-to-talk, không chỉnh âm lượng từng người).
// - Mesh: mỗi thành viên voice gọi media PeerJS tới thành viên có id LỚN HƠN; người id lớn chỉ trả lời cuộc gọi từ người
//   đang có trong danh sách. Mỗi cuộc gọi mang một track: mic (khi đã bật) hoặc track câm (chỉ nghe).
// - Host giữ danh sách thành viên: khách gửi {t:'voice', on}; host phát {t:'vroster', list:[{id,name}]} cho mọi người
//   (và cho khách mới vào). Danh sách chỉ dùng PeerJS id, không lộ gì khác.
// - Mic: KHÔNG xin quyền cho tới khi người chơi bấm "Bật mic". Từ chối thì vẫn nghe được, báo lỗi, bấm lại để thử tiếp.
// - Chỉ báo "đang nói": đo mức âm thanh cục bộ (AnalyserNode), không gửi qua mạng.
// Chưa kiểm được trong môi trường này (không có PeerJS broker thật): xem docs/INTEGRATION-netchat.md.
import { HOST_ID, mediaId, cleanName, peerIdOk, rateLimiter } from './net.js';

const TXT = {
  vi: {
    toggle: 'Voice', join: 'Vào voice', leave: 'Rời voice', micOn: 'Bật mic', micOff: 'Tắt mic', speaking: 'đang nói', listen: 'chỉ nghe',
    members: 'Trong voice', none: 'Chưa có ai trong voice.', you: '(bạn)',
    noPeer: 'Không dùng được voice khi chơi hai tab.',
    denied: 'Trình duyệt đang chặn micro. Hãy cho phép trang dùng micro rồi bấm lại. Bạn vẫn nghe được.',
    noDevice: 'Không tìm thấy micro.', inUse: 'Micro đang được ứng dụng khác dùng.',
    insecure: 'Micro cần HTTPS hoặc localhost.', autoplay: 'Trình duyệt chặn phát tiếng: bấm một lần vào trang để nghe.',
    note: 'Voice kết nối thẳng giữa người chơi (WebRTC), nên người trong phòng có thể thấy địa chỉ IP của bạn.',
  },
  en: {
    toggle: 'Voice', join: 'Join voice', leave: 'Leave voice', micOn: 'Mic on', micOff: 'Mic off', speaking: 'speaking', listen: 'listening only',
    members: 'In voice', none: 'Nobody in voice yet.', you: '(you)',
    noPeer: 'Voice is not available when playing in two tabs.',
    denied: 'The browser blocked the microphone. Allow the mic for this page and press again. You can still listen.',
    noDevice: 'No microphone found.', inUse: 'The microphone is used by another app.',
    insecure: 'The microphone needs HTTPS or localhost.', autoplay: 'The browser blocked audio: click the page once to hear.',
    note: 'Voice is peer to peer: others in the room may see your IP address.',
  },
};
const DIAL_MS = 8000;      // a call without a remote stream after this long is dropped and retried
const RETRY_MS = 2000;     // pause before the same peer is dialled again
const PENDING_MS = 6000;   // an incoming call from someone not yet in the roster waits this long
const TICK_MS = 150;
const SPEAK_ON = 0.02;     // RMS level that counts as speech
const HOLD_MS = 500;       // keep "speaking" this long after the last loud frame
const MAX_MEMBERS = 8;
const MAX_PENDING = 16;    // calls from not-yet-listed peers kept at once
const VOICE_BURST = 6, VOICE_PER_S = 2;   // host: voice on/off messages per guest

const CSS = `
.voice-box{position:fixed;right:12px;top:64px;z-index:9;width:230px;background:#f6efe2;color:#3a291c;border-radius:6px;padding:10px 12px;font:13px/1.4 'Noto Serif Paper','Times New Roman',Georgia,serif;box-shadow:0 3px 0 rgba(58,41,28,.18),0 10px 24px rgba(58,41,28,.18)}
.voice-box .voice-row{display:flex;gap:6px;margin-bottom:6px}
.voice-box button{font:inherit;cursor:pointer;border:0;border-radius:5px;padding:6px 10px;background:#e6d6b8;color:#3a291c;box-shadow:0 2px 0 rgba(58,41,28,.25)}
.voice-box button:disabled{opacity:.45;cursor:default}
.voice-box button.on{background:#3a291c;color:#f6efe2}
.voice-box button.ghost{background:transparent;box-shadow:inset 0 0 0 1px rgba(58,41,28,.35)}
.voice-box .small{font-size:12px;opacity:.8}
.voice-box .voice-title{font-weight:700;opacity:1;margin-top:4px}
.voice-box .voice-member{display:flex;align-items:center;gap:6px;padding:1px 0}
.voice-box .dot{display:inline-block;width:10px;height:10px;border-radius:50%;flex:none;box-shadow:0 1px 0 rgba(0,0,0,.3)}
/* phone: closed by default (it covered the top half of the board); a 44 px button opens it, left of the Chat tab */
/* bản 11: closed on every device (one "Voice" button), it opens when pressed */
.voice-box{padding:0;background:transparent;box-shadow:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px;width:auto}
html[data-device="phone"] .voice-box{top:calc(var(--sat,0px) + 64px);right:calc(78px + var(--sar,0px));width:auto;max-width:calc(100vw - 86px - var(--sal,0px) - var(--sar,0px));padding:0;background:transparent;box-shadow:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
html[data-device="phone"][data-orient="landscape"] .voice-box{top:calc(var(--sat,0px) + 58px)}
.voice-toggle{display:block;min-height:44px;min-width:64px;padding:8px 10px;background:#f6efe2;font-weight:700;box-shadow:0 3px 0 rgba(58,41,28,.18),0 10px 24px rgba(58,41,28,.18)}
.voice-toggle[aria-expanded="true"]{background:#3a291c;color:#f6efe2}
.voice-box:not([data-open="1"]) .voice-panel{display:none}
.voice-panel{width:min(250px,calc(100vw - 86px - var(--sal,0px) - var(--sar,0px)));background:#f6efe2;border-radius:6px;padding:10px 12px;box-shadow:0 3px 0 rgba(58,41,28,.18),0 10px 24px rgba(58,41,28,.18)}
html[data-device="phone"] .voice-box button{min-height:44px}
html[data-device="phone"] .voice-box .voice-row button{flex:1 1 0;min-width:0}
`;
function injectCss() {
  if (typeof document === 'undefined' || document.getElementById('voice-css')) return;
  const s = document.createElement('style');
  s.id = 'voice-css'; s.textContent = CSS; document.head.append(s);
}

function level(an, buf) {
  an.getByteTimeDomainData(buf);
  let s = 0;
  for (let i = 0; i < buf.length; i++) { const x = (buf[i] - 128) / 128; s += x * x; }
  return Math.sqrt(s / buf.length);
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
function micError(e, T) {
  const name = e?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return T.denied;
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return T.noDevice;
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') return T.inUse;
  return T.denied;
}

/**
 * net: { role: 'host'|'guest', room, code } (kết quả openRoom + openRoom các trường cần).
 * opts: { lang() -> 'vi'|'en', myName() -> string, nameOf(peerId) -> string|null (host: khách đang ngồi trong phòng) }
 * Returns { el, supported, join(), leave(), setMic(on) -> Promise<bool>, isIn(), onState(cb) -> unsub, destroy() }.
 * Trạng thái: { on, mic, blocked, err, supported, members:[{id,name,self,speaking,live}] }.
 */
export function initVoice(net, { lang = () => 'vi', myName = () => '', nameOf = () => null } = {}) {
  injectCss();
  const room = net.room;
  const media = room?.peer ?? null;              // PeerJS Peer (null khi ?net=local)
  const isHost = net.role === 'host';
  const T = () => TXT[lang() === 'en' ? 'en' : 'vi'];
  const selfId = () => mediaId(room);

  const listeners = new Set();
  const calls = new Map();       // peer id -> {call, incoming, live, dialAt, audio, src, an, buf, speaking, lastLoud}
  const pendingIn = new Map();   // peer id -> {call, at}
  const retryAt = new Map();     // peer id -> time before which we do not dial
  const members = new Map();     // peer id -> name: thành viên khác đang trong voice (theo danh sách mới nhất)
  const guests = new Map();      // host only: khách đang trong voice -> tên
  const unsubs = [];
  let inVoice = false, hostIn = false;  // hostIn: host đang trong voice (chỉ host)
  let micTrack = null, micOn = false, silent = null, outStream = null, ctx = null, timer = null;
  let micBusy = null, micSeq = 0;   // a pending getUserMedia (shared by repeated clicks); micSeq counts "mic off" requests
  const voiceLimit = rateLimiter(VOICE_BURST, VOICE_PER_S);
  let mySpeaking = false, mySrc = null, myAn = null, myBuf = null, myLast = 0;
  let err = '', blocked = false;

  const audioCtx = () => {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); }
    if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  function silentTrack() {
    if (!silent) { const c = audioCtx(); if (c) silent = c.createMediaStreamDestination().stream.getAudioTracks()[0]; }
    return silent;
  }

  // ---------------------------------------------------------------- state and view
  function state() {
    const list = [];
    if (inVoice) list.push({ id: selfId(), name: cleanName(myName(), 'Guest'), self: true, speaking: mySpeaking, live: true });
    for (const [id, name] of members) {
      const rec = calls.get(id);
      list.push({ id, name, self: false, speaking: !!rec?.speaking, live: !!rec?.live });
    }
    return { on: inVoice, mic: micOn, blocked, err, supported: !!media, members: list };
  }
  function emit() {
    const s = state();
    for (const f of [...listeners]) { try { f(s); } catch (e) { console.error(e); } }
  }

  // ---------------------------------------------------------------- roster and calls
  function applyRoster(list) {
    members.clear();
    for (const e of list.slice(0, MAX_MEMBERS)) {
      if (e && peerIdOk(e.id) && e.id !== selfId()) members.set(e.id, cleanName(e.name, '?'));
    }
    // A guest in voice that the host has not seated yet (its voice message came too early) sends it again.
    if (!isHost && inVoice && !list.some((e) => e && e.id === selfId())) room.send(HOST_ID, { t: 'voice', on: true });
    reconcile();
    emit();
  }
  function rosterNow() {
    const list = [];
    if (hostIn) list.push({ id: selfId(), name: myName() });
    for (const [id, name] of guests) list.push({ id, name: nameOf(id) || name });
    return list.slice(0, MAX_MEMBERS);
  }
  function publish() {   // host: rebuild the roster, apply it here and send it to everyone
    if (!isHost) return;
    const list = rosterNow();
    applyRoster(list);
    room.broadcast({ t: 'vroster', list });
  }

  /** Stops the audio, the analyser and the source of one call (the call itself is not closed here). */
  function unplay(rec) {
    try { rec.src?.disconnect(); } catch { /* no source */ }
    try { rec.an?.disconnect(); } catch { /* no analyser */ }
    if (rec.audio) { try { rec.audio.pause(); } catch { /* ignore */ } rec.audio.srcObject = null; }
    rec.src = null; rec.an = null; rec.buf = null; rec.audio = null; rec.stream = null;
  }
  function dropCall(id) {
    const rec = calls.get(id);
    if (!rec) return;
    calls.delete(id);
    try { rec.call.close(); } catch { /* already closed */ }
    unplay(rec);
  }
  function addCall(id, call, incoming) {
    const rec = { call, incoming, live: false, dialAt: Date.now(), audio: null, stream: null, src: null, an: null, buf: null, speaking: false, lastLoud: 0 };
    calls.set(id, rec);
    call.on('stream', (s) => { if (calls.get(id) !== rec) return; rec.live = true; play(rec, s); emit(); });
    const end = () => { if (calls.get(id) !== rec) return; dropCall(id); retryAt.set(id, Date.now() + RETRY_MS); emit(); };
    call.on('close', end);
    call.on('error', end);
  }
  function play(rec, s) {
    if (rec.stream === s) return;   // PeerJS may report the same remote stream more than once: play it once
    unplay(rec);
    rec.stream = s;
    const a = new Audio();
    a.autoplay = true;
    a.srcObject = s;
    rec.audio = a;
    a.play().catch(() => { blocked = true; emit(); });
    const c = audioCtx();
    if (c) {
      try {
        rec.src = c.createMediaStreamSource(s);
        rec.an = c.createAnalyser(); rec.an.fftSize = 512; rec.buf = new Uint8Array(512);
        rec.src.connect(rec.an);
      } catch { /* no analyser: no speaking light for this peer */ }
    }
  }
  function answer(call) {
    if (!outStream) { call.close(); return; }
    dropCall(call.peer);
    call.answer(outStream);
    addCall(call.peer, call, true);
  }
  function dial(id) {
    if (!media || !outStream) return;
    addCall(id, media.call(id, outStream), false);
  }
  function reconcile() {
    if (!inVoice || !media) { for (const id of [...calls.keys()]) dropCall(id); return; }
    const me = selfId(), now = Date.now();
    for (const id of [...calls.keys()]) if (!members.has(id)) dropCall(id);
    for (const id of members.keys()) {
      if (calls.has(id) || me > id || (retryAt.get(id) ?? 0) > now) continue;   // the larger id waits for the call
      retryAt.delete(id);
      dial(id);
    }
  }
  const onIncomingCall = (call) => {
    if (!inVoice) { call.close(); return; }
    // Only the side with the smaller id dials (reconcile), so a call from a larger id is never ours.
    if (call.peer > selfId()) { call.close(); return; }
    if (members.has(call.peer)) { answer(call); return; }
    if (!pendingIn.has(call.peer) && pendingIn.size >= MAX_PENDING) { call.close(); return; }
    pendingIn.get(call.peer)?.call.close();
    pendingIn.set(call.peer, { call, at: Date.now() });
  };

  // ---------------------------------------------------------------- meters and timer
  function step() {
    const now = Date.now();
    let changed = false;
    for (const [id, p] of [...pendingIn]) {
      if (!inVoice) { p.call.close(); pendingIn.delete(id); }
      else if (members.has(id)) { pendingIn.delete(id); answer(p.call); }
      else if (now - p.at > PENDING_MS) { p.call.close(); pendingIn.delete(id); }
    }
    for (const [id, rec] of [...calls]) {
      if (!rec.live && now - rec.dialAt > DIAL_MS) { dropCall(id); retryAt.set(id, now + RETRY_MS); changed = true; continue; }
      if (rec.an) {
        if (level(rec.an, rec.buf) > SPEAK_ON) rec.lastLoud = now;
        const sp = now - rec.lastLoud < HOLD_MS;
        if (sp !== rec.speaking) { rec.speaking = sp; changed = true; }
      }
    }
    if (myAn) {
      if (level(myAn, myBuf) > SPEAK_ON) myLast = now;
      const sp = micOn && now - myLast < HOLD_MS;
      if (sp !== mySpeaking) { mySpeaking = sp; changed = true; }
    }
    reconcile();
    if (changed) emit();
  }

  // ---------------------------------------------------------------- mic
  function swapOut(track) {
    outStream = new MediaStream(track ? [track] : []);
    for (const rec of calls.values()) {
      const sender = rec.call.peerConnection?.getSenders?.().find((s) => s.track?.kind === 'audio');
      sender?.replaceTrack(track ?? null).catch(() => {});
    }
  }
  function stopMic() {
    try { micTrack?.stop(); } catch { /* ignore */ }
    try { mySrc?.disconnect(); } catch { /* ignore */ }
    micTrack = null; mySrc = null; myAn = null; myBuf = null; mySpeaking = false;
  }
  /** Bật mic (hỏi quyền lần đầu) hoặc tắt mic (track câm). Chỉ có tác dụng khi đang trong voice. */
  /** Mic on (asks the permission once) or off (silent track). Repeated "on" clicks share one request; "off" cancels a pending "on". */
  function setMic(want) {
    if (!inVoice) return Promise.resolve(false);
    if (!want) {
      micSeq++;
      stopMic(); micOn = false; swapOut(silentTrack()); emit();
      return Promise.resolve(true);
    }
    if (micOn) return Promise.resolve(true);
    if (micBusy) return micBusy;
    const seq = micSeq;
    micBusy = (async () => {
      err = '';
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { err = T().insecure; emit(); return false; }
      let track = null;
      try {
        const ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        track = ms.getAudioTracks()[0] ?? null;
      } catch (e) { err = micError(e, T()); emit(); return false; }
      // left the voice, or pressed "mic off" while the prompt was open: the new track must not stay live
      if (!inVoice || seq !== micSeq || !track) { track?.stop(); return false; }
      stopMic();
      micTrack = track; micOn = true;
      const c = audioCtx();
      if (c) {
        try {
          mySrc = c.createMediaStreamSource(new MediaStream([track]));
          myAn = c.createAnalyser(); myAn.fftSize = 512; myBuf = new Uint8Array(512);
          mySrc.connect(myAn);
        } catch { /* no local meter */ }
      }
      swapOut(track);
      emit();
      return true;
    })().finally(() => { micBusy = null; });
    return micBusy;
  }

  // ---------------------------------------------------------------- join and leave
  /** Vào voice (chỉ nghe, chưa xin mic). Trả về false nếu phòng không có PeerJS. */
  function join() {
    if (inVoice) return true;
    if (!media) { err = T().noPeer; emit(); return false; }
    err = '';
    inVoice = true;
    const sil = silentTrack();
    outStream = new MediaStream(sil ? [sil] : []);
    if (isHost) { hostIn = true; publish(); }
    else room.send(HOST_ID, { t: 'voice', on: true });
    if (!timer) timer = setInterval(step, TICK_MS);
    audioCtx();
    emit();
    return true;
  }
  function leave() {
    if (!inVoice) return;
    inVoice = false; micSeq++;
    for (const id of [...calls.keys()]) dropCall(id);
    for (const p of pendingIn.values()) { try { p.call.close(); } catch { /* ignore */ } }
    pendingIn.clear(); retryAt.clear();
    stopMic(); micOn = false; outStream = null; blocked = false;
    if (timer) { clearInterval(timer); timer = null; }
    if (isHost) { hostIn = false; publish(); }
    else room.send(HOST_ID, { t: 'voice', on: false });
    emit();
  }

  // ---------------------------------------------------------------- wiring
  unsubs.push(room.onMessage((from, m) => {
    if (!m || typeof m !== 'object') return;
    if (isHost && m.t === 'voice') {
      const who = nameOf(from);
      if (!who) return;                       // not seated in this room
      if (!voiceLimit.take(from)) return;     // on/off flood from one guest
      if (m.on === true) { guests.set(from, who); publish(); }
      else if (guests.delete(from)) publish();
      return;
    }
    if (!isHost && m.t === 'vroster' && from === HOST_ID && Array.isArray(m.list)) applyRoster(m.list);
  }));
  if (typeof room.onLeave === 'function') unsubs.push(room.onLeave((id) => {
    if (isHost) { voiceLimit.forget(id); if (guests.delete(id)) publish(); return; }
    if (id === HOST_ID) {                     // the host left: this room has no voice any more
      try { leave(); } catch { /* ignore */ }
      applyRoster([]);
    }
  }));
  if (isHost && typeof room.onJoin === 'function') unsubs.push(room.onJoin((id) => { room.send(id, { t: 'vroster', list: rosterNow() }); }));
  const unblock = () => {
    if (!blocked) return;
    blocked = false;
    for (const rec of calls.values()) rec.audio?.play().catch(() => {});
    emit();
  };
  if (typeof document !== 'undefined') document.addEventListener('pointerdown', unblock);
  if (media) {
    media.on('call', onIncomingCall);
    unsubs.push(() => media.off?.('call', onIncomingCall));
  }

  // ---------------------------------------------------------------- UI (one button row, one list)
  const btnJoin = h('button', { type: 'button', class: 'voice-join', onclick: () => (inVoice ? leave() : join()) });
  const btnMic = h('button', { type: 'button', class: 'voice-mic ghost', onclick: () => setMic(!micOn) });
  const title = h('div', { class: 'voice-title small' });
  const list = h('div', { class: 'voice-list' });
  const note = h('div', { class: 'voice-note small' });
  const panel = h('div', { class: 'voice-panel' }, h('div', { class: 'voice-row' }, btnJoin, btnMic), title, list, note);
  const toggle = h('button', { type: 'button', class: 'voice-toggle', 'aria-expanded': 'false', onclick: () => { const on = el.getAttribute('data-open') !== '1'; el.setAttribute('data-open', on ? '1' : '0'); toggle.setAttribute('aria-expanded', on ? 'true' : 'false'); } });
  const el = h('div', { class: 'voice-box', 'data-open': '0' }, toggle, panel);
  const paint = (s) => {
    const t = T();
    toggle.textContent = t.toggle; toggle.setAttribute('aria-label', t.toggle);
    btnJoin.textContent = s.on ? t.leave : t.join;
    btnJoin.disabled = !s.supported;
    btnJoin.className = 'voice-join' + (s.on ? ' on' : '');
    btnMic.textContent = s.mic ? t.micOff : t.micOn;
    btnMic.disabled = !s.on;
    btnMic.className = 'voice-mic ghost' + (s.mic ? ' on' : '');
    title.textContent = t.members;
    list.replaceChildren();
    if (!s.members.length) list.append(h('div', { class: 'small' }, t.none));
    for (const m of s.members) {
      const who = m.self ? `${m.name} ${t.you}` : m.name;
      const status = m.speaking ? t.speaking : (m.self && !s.mic ? t.listen : '');
      list.append(h('div', { class: 'voice-member' },
        h('span', { class: 'dot', style: `background:${m.speaking ? '#b4532f' : m.live ? '#6b8f4e' : '#b9a98b'}` }),
        who, status ? h('span', { class: 'small' }, ` · ${status}`) : ''));
    }
    note.textContent = !s.supported ? t.noPeer : (s.err || (s.blocked ? t.autoplay : t.note));
  };
  listeners.add(paint);
  paint(state());

  return {
    el,
    supported: !!media,
    join, leave, setMic,
    isIn: () => inVoice,
    onState(cb) { listeners.add(cb); cb(state()); return () => listeners.delete(cb); },
    /** Rời voice, hủy các đăng ký với room và PeerJS. Gọi khi rời phòng. */
    destroy() {
      try { leave(); } catch { /* ignore */ }
      for (const u of unsubs.splice(0)) { try { u(); } catch { /* ignore */ } }
      if (typeof document !== 'undefined') document.removeEventListener('pointerdown', unblock);
      listeners.clear();
      try { silent?.stop(); } catch { /* ignore */ }
      try { ctx?.close(); } catch { /* ignore */ }
      ctx = null; silent = null;
      el.remove();
    },
  };
}
