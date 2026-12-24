// Game controller: setup screen, turns, events, quiz panel. The 3D side lives in world.js, the graph in board.js.
import { World, wait, setSpeed } from './world.js';
import { Music } from './music.js';
import { UI, COLORS } from './i18n.js';
import { DANGER, TEXT } from './story.js';
import * as R from './rules.js';
import { NODES, REGIONS, LAST, typeAt, chapterAt, nextOf, forkAt, prevOf, buildBoard } from './board.js';
import { pickRegions, pickMonster, pickBoss, resolveEffect, quizMods, rngFrom, POOLS, EFFECTS, NAMES } from './bestiary.js';
import { RACES, RACE_KEYS, defaultRace, raceOf } from './races.js';
import * as Q from './quiz.js';
import * as J from './judge.js';
import { playCutscene } from './cinematic.js';
import { filmDef, filmGate, bossWinFilm, filmForRegion, isFx, isBossFight, filmLengthMs } from './films/index.js';   // light registry; the scenes (three, kit) load only when a film plays
import viText from './data/bank_vi.js';
import genzText from './data/bank_vi_genz.js';
import geminiText from './data/bank_vi_gemini.js';
import youtubeText from './data/bank_vi_youtube.js';
import webText from './data/bank_vi_web.js';
import { openRoom, openGuestRoom, keepAwake, generateRoomCode, parseJoinSearch, HOST_ID, openChat, rateLimiter } from './net.js';
import { LobbySession, isSessionMsg, saveSnapshot, listSnapshots, clearSnapshot, pickRestorable, seatOwner, restorePromptAllowed } from './netsession.js';
import { openHostLobby, openGuestLobby, openRestorePrompt, renderStatusChip, closeLobby, LSTR, normSession } from './lobby.js';
import { canEditGameSettings } from './gamesettings.js';
import { initChat } from './chat.js';
import { initMenu } from './menu.js';
import { initVoice } from './voice.js';
import { validateSel, selFromGuest, hasAudience, lenDots, SEL_DELAY_MS } from './turnview.js';
import { SeqTracker, HOST as SEQ_HOST, SEQ_TEXT_MAX_MS, SEQ_GUEST_HARD_MS, seqCapMs, validateSeq, validateSeqDone, validateSeqWait, validateSeqEnd } from './sequence.js';
import * as TA from './teamask.js';
import { Autopilot, AFK_MS, WARN_MS, ASK_CAP_MS, GAME_CAP_MS, waitMode, defaultFor, autoLane, cleanApMsg } from './autopilot.js';
import { pickControls } from './minigames/paper_canvas.js';
import { mountWithGuide } from './minigames/guide.js';
import { startSender, createViewer, createCheerLayer, cheerFromGuest, cheerToShow, CHEERS } from './spectate.js';
import { MINIGAMES, MINIGAME_MAP, pickMinigame, validateMinigameResult, guardMinigameResult, uiResShapeOk } from './minigames/index.js';
import { createRpgUI } from './rpg/ui.js';
import * as RPG from './rpg/core.js';
import { ITEMS, ITEM_BY_KEY, SLOTS } from './rpg/data.js';
import * as Combat from './rpg/combat.js';
import { DUEL_UIS, DUEL_VALID, DUEL_FALLBACK, hpBarEl, setDuelHooks, refreshDuel } from './rpg/duelui.js';
import { rpgApply, rewardCtx } from './rpg/glue.js';
import { validateRpgAct } from './rpg/net.js';
import { perkFrom, liftTier } from './rpg/perk.js';

const $ = (s) => document.querySelector(s);
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null) e.setAttribute(k, v); } for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c))); return e; };
const params = new URLSearchParams(location.search);
/** localStorage, or null when the browser blocks it (reading the property itself can throw). Everything that stores a room goes through this. */
const ls = () => { try { return window.localStorage; } catch { return null; } };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('paperring.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { if (v == null) localStorage.removeItem('paperring.' + k); else localStorage.setItem('paperring.' + k, JSON.stringify(v)); } catch {} } };

// Lưu ván: mỗi đầu lượt (chỉ chơi một máy, không online). Xoá khi hết ván. v5: có đồng hồ (st.clock) và độ khó (st.difficulty); v4 bị bỏ qua.
function saveGame() {
  if (params.has('auto') || !st || st.over || !cfg) return;
  if (net) { if (net.role === 'host' && net.started) saveNetGame(); return; }
  store.set('save', { v: 5, lang, ts: Date.now(), cfg: { timer: cfg.timer, challenge: cfg.challenge, difficulty: cfg.difficulty, timeLimit: cfg.timeLimit ?? null, players: cfg.players.map((p) => ({ name: p.name, color: p.color, race: p.race, effect: raceOf(p.race).effect || null, owner: 'local' })) }, st: { ...st, combat: st.combat === true, seen: world?.fog?.exportSeen?.(), _pendingShift: undefined }, stats: runStats });
}
// v9 online: the host's running game goes under its own key ('save_net', v6 = v5 + net:{code, owners, kind}) so it never overwrites
// a one-device save. owners[k] = the guest SEAT number of player k (0 = played on the host device), never a peer id.
function saveNetGame() {
  store.set('save_net', { v: 6, lang, ts: Date.now(), cfg: { timer: cfg.timer, challenge: cfg.challenge, difficulty: cfg.difficulty, timeLimit: cfg.timeLimit ?? null, players: cfg.players.map((p) => ({ name: p.name, color: p.color, race: p.race, effect: raceOf(p.race).effect || null, owner: 'local' })) },
    st: { ...st, combat: st.combat === true, seen: world?.fog?.exportSeen?.(), _pendingShift: undefined }, stats: runStats, net: { code: net.code, kind: net.kind, owners: cfg.players.map((p) => p.seat || 0) } });
  saveRoomSnap();
}
// v10: đếm bậc đáp án của ván đang chơi (cho màn Thống kê); lưu kèm save để tiếp tục ván vẫn đếm đúng.
let runStats = { tiers: {} };
const countTier = (tier) => { if (params.has('auto') || !tier) return; runStats.tiers[tier] = (runStats.tiers[tier] || 0) + 1; };
let menu = null;
const readSave = (key = 'save') => { const s = store.get(key, null); return s && (key === 'save' ? s.v === 5 : s.v === 6 && s.net && typeof s.net.code === 'string' && Array.isArray(s.net.owners)) && s.st && Array.isArray(s.st.players) && s.cfg ? s : null; };

// v6 and older could keep an AI-judge API key in this browser; the judge is offline now, so drop it.
try { localStorage.removeItem('paperring.judge'); } catch {}
let lang = store.get('lang', params.get('lang') || 'vi'), T = UI[lang];
let world, st, deck, cfg, imported = [];
let net = null, turnLive = false;
let rpgUI = null, rpgRewardCollector = null, rpgPending = null;
const gearSignatures = new Map();
const RPG_MAIN_STAT = { hobbit: 'luk', elf: 'dex', dwarf: 'str', wizard: 'int', orc: 'str', foxkin: 'dex', ravenkin: 'wis', treefolk: 'vit' };
const rpgAtHaven = (pid) => { const p = st?.players?.[pid]; return !!p && (p.pos === 0 || typeAt(p.pos) === 'haven'); };
const rpgRegionOf = (pid) => { const p = st?.players?.[pid]; return p ? chapterAt(p.pos) : 0; };
function ensureRpgUI() {
  if (!st || !world) return;
  if (!rpgUI) rpgUI = createRpgUI({
    getState: () => {
      if (!st) return st;
      if (net?.role === 'guest') {
        const view = structuredClone(st);
        for (const p of view.players) RPG.ensureRpg(p);
        return { ...view, seed: view.boardSeed };
      }
      for (const p of st.players) RPG.ensureRpg(p);
      return { ...st, seed: st.boardSeed };
    },
    getLang: () => lang,
    mySeats: () => !net ? (st?.players || []).map((p) => p.id) :
      net.role === 'host' ? (st?.players || []).filter((p) => ownerOf(p.id) === 'local').map((p) => p.id) :
        (st?.players || []).filter((p, i) => st?.rpgSeats?.[i] === net.seat).map((p) => p.id),
    canAct: (pid) => !net || net.role === 'host' ? (!net || ownerOf(pid) === 'local') :
      net.role === 'guest' && net.started && st?.rpgSeats?.[pid] === net.seat,
    act: (pid, op, a) => rpgAct(pid, op, a),
    atHaven: rpgAtHaven,
    regionOf: rpgRegionOf,
  });
  setDuelHooks({
    getState: () => st,
    canAct: (pid) => !st?.over && !!st?.players?.[pid] && (!net ? true : net.role === 'host' ? ownerOf(pid) === 'local' : net.started && st.rpgSeats?.[pid] === net.seat),
    act: (pid, op, a) => rpgAct(pid, op, a),
  });
  const tools = $('.tools'), menuButton = $('#menuBtn');
  if (tools && menuButton && rpgUI.el.parentNode !== tools) tools.insertBefore(rpgUI.el, menuButton);
  else if (tools && menuButton && rpgUI.el.nextElementSibling !== menuButton) tools.insertBefore(rpgUI.el, menuButton);
  rpgUI.refresh();
}
function rpgUiArgs(op, args) {
  if (args && typeof args === 'object' && !Array.isArray(args)) return args;
  if (typeof args !== 'string') return op === 'auto' ? {} : args;
  if (['equip', 'use', 'drop', 'sell', 'enhance'].includes(op)) return { uid: args };
  if (op === 'unequip') return { slot: args };
  if (op === 'buy') return { key: args };
  if (op === 'stat') return { stat: args };
  return args;
}
/** Opens the shop for `pid`. Resolves when this machine's player closes it (at once for a remote guest and for ?auto). */
function openRpgShop(pid) {
  if (isHost() && ownerOf(pid) !== 'local') {
    const seat = cfg.players[pid]?.seat;
    if (Number.isSafeInteger(seat)) {
      try { net.room.send(ownerOf(pid), { t: 'rpgShop', seat }); }
      catch (error) { console.error('rpgShop', error); }
    }
    return Promise.resolve();
  }
  if (!rpgUI || params.has('auto') || st?.over) return Promise.resolve();
  rpgUI.open(pid, { tab: 'shop' });
  return new Promise((resolve) => {
    let idle = 0, quiet = 0;
    const touched = () => { quiet = 0; };
    // the others wait while this dialog is open: online, a minute without any input closes it
    if (apOnline()) {
      addEventListener('pointerdown', touched, true); addEventListener('keydown', touched, true);
      idle = setInterval(() => { if (++quiet >= 60) rpgUI.close(); }, 1000);
    }
    const finish = () => {
      clearInterval(idle); removeEventListener('pointerdown', touched, true); removeEventListener('keydown', touched, true);
      openPages.delete(finish);
      resolve();
    };
    openPages.set(finish, () => { rpgUI.close(); });   // abortPages() (time is up) must end this wait too
    rpgUI.whenClosed().then(finish);
  });
}
function rpgToastNote(pid, text) { rpgUI?.note(pid, text); }
function finishRpgPending(result) {
  if (!rpgPending) return;
  clearTimeout(rpgPending.timer);
  const pending = rpgPending; rpgPending = null;
  pending.resolve(result);
}
function rpgAct(pid, op, a) {
  a = rpgUiArgs(op, a);
  if (!net || net.role === 'host') {
    const result = rpgApply(st, pid, op, a, { atHaven: rpgAtHaven(pid), region: rpgRegionOf(pid) });
    drawHud(); rpgUI?.refresh(); refreshDuel();
    return Promise.resolve(result);
  }
  if (net.role !== 'guest' || !net.started || st?.rpgSeats?.[pid] !== net.seat || rpgPending) {
    return Promise.resolve({ ok: false, error: 'not_your_seat' });
  }
  return new Promise((done) => {
    const resolve = (value) => { done(value); queueMicrotask(refreshDuel); };
    const pending = { resolve, ack: null, state: false, seat: net.seat, timer: null };
    pending.timer = setTimeout(() => finishRpgPending({ ok: false, error: 'timeout' }), 2000);
    rpgPending = pending;
    try { net.room.send(HOST_ID, { t: 'rpgAct', seat: net.seat, op, a }); }
    catch { finishRpgPending({ ok: false, error: 'send_failed' }); }
  });
}
function rpgActAck(m) {
  if (!rpgPending || m.seat !== rpgPending.seat) return;
  if (!m.ok) return finishRpgPending({ ok: false, error: typeof m.error === 'string' ? m.error : 'action_failed' });
  rpgPending.ack = { ok: true, result: m.result };
  if (rpgPending.state) finishRpgPending(rpgPending.ack);
}
function addRpgRewards(type, entries, eventRegion) {
  for (const { pid, tier, teamRows, duel } of entries) {
    const ctx = rewardCtx(st, pid, type, tier, teamRows, eventRegion);
    if (!ctx) continue;
    const reward = RPG.grantReward(st, pid, { ...ctx, ...(duel || {}) });
    if (params.has('auto')) {
      if (reward.loot) RPG.autoEquip(st.players[pid]);
      const stat = RPG_MAIN_STAT[st.players[pid].race] || 'str';
      while (st.players[pid].rpg.points > 0 && st.players[pid].rpg.stats[stat] < 99) RPG.spendPoint(st.players[pid], stat);
    }
    rpgUI?.toast(pid, reward);
  }
  if (entries.length) { drawHud(); rpgUI?.refresh(); }
}
function queueRpgReward(pid, tier, teamRows = null, duel = null) {
  if (!rpgRewardCollector) return;
  if (Array.isArray(teamRows) && teamRows.length) {
    for (const row of teamRows) rpgRewardCollector.push({ pid: row.pid, tier: row.tierEff || row.tier || tier, teamRows, duel });
  } else rpgRewardCollector.push({ pid, tier, teamRows, duel });
}
// v12 autopilot (autopilot.js): the host plays the easy default for a player who is silent too long (online, two or more devices). ?afk=MS shortens it, for tests only.
const AFK_TEST = Math.max(0, +params.get('afk') || 0);
const AP = new Autopilot(AFK_TEST ? { afkMs: AFK_TEST, askCapMs: AFK_TEST * 2, gameCapMs: AFK_TEST * 3, warnMs: Math.min(WARN_MS, Math.floor(AFK_TEST * 0.6)) } : { afkMs: AFK_MS, askCapMs: ASK_CAP_MS, gameCapMs: GAME_CAP_MS, warnMs: WARN_MS });
const netKind = params.get('net') === 'local' || globalThis.__PAPERRING_NET === 'local' ? 'local' : 'peer';   // a preview build with no WebRTC sets __PAPERRING_NET
const banks = {};
const RARE_UP = ['rare', 'deep', 'krillion'];
// v9: đồng hồ cả ván. Tự động = số vùng × phút theo độ khó (Dễ 7, Thường 5, Khó 4), làm tròn lên bội 5.
const DIFF_MIN = { 1: 7, 2: 5, 3: 4 };
const autoMinutes = (regions, d) => Math.ceil((regions * DIFF_MIN[d]) / 5) * 5;
/** st.clock: limit and left in seconds (limit 0 = no limit; used still counts for the end page). warn: bit 1 = 5 min sent, 2 = 1 min. */
const makeClock = (regions, d, tl, combat = false) => { const auto = autoMinutes(regions, d); const mins = tl == null ? (combat ? Math.ceil(auto * 1.2) : auto) : Math.max(0, +tl | 0); return { limit: mins * 60, left: mins * 60, used: 0, warn: 0 }; };
const mmss = (s) => { s = Math.max(0, Math.floor(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const freeRaceIn = (list) => RACE_KEYS.find((k) => !list.includes(k)) || defaultRace(list.length);
// v8: the heroes, monsters and bosses are paper figures (heroes.js / monsters.js / monsters2.js / bosses.js); no .glb to wait for.
const cineOn = () => !net && store.get('cine', true) && (!params.has('auto') || params.has('cine'));
/** Play a cutscene if this device should show it (offline only; the bot skips them unless &cine). */
// Phim dùng tộc, màu và người giữ nhẫn thật của ván (cinematic.js partyOf / holder).
// v9: cineBusy > 0 while a film plays (the game clock waits). After the game is over only the end films play.
const cine = (id, names = {}, extra = {}) => {
  if (!cineOn() || (st?.over && id !== 'defeat' && id !== 'victory')) return null;
  cineBusy++;
  return playCutscene(world, id, {
    lang, names, ...extra,
    races: st?.players?.map((p) => p.race), colors: st?.players?.map((p) => p.color), holder: st?.ring?.holder ?? 0,
  }).finally(() => { cineBusy--; });
};

// ---------------------------------------------------------------- paper films and shared sequences (src/films, src/sequence.js) ----
// A film, and the story pages that belong to everybody (game opening, a new region, a boss, the end), are SHARED SEQUENCES. Online, the
// host decides what plays (filmGate: policy and limits) and announces it ({t:'seq', id, kind, ...}); every machine plays it on its own
// renderer and presses its own Next / Skip (a machine whose paperring.cine switch is off has no film to watch and answers at once).
// Each machine answers {t:'seqDone', id}; the host goes on when every seat that is still connected has answered (or the cap time has
// passed: a film's length + 8 s, a story page 60 s). A machine that is done early shows one small line, "Waiting for N players", and
// can still use the board, the chat and the log. One device (hot-seat, solo): the same code without the network, one button.
const FILM_OLD = { 1: 'intro', 2: 'moria', 3: 'ringfall', 4: 'sacrifice', 5: 'victory', 6: 'defeat' };   // the older cutscene (cinematic.js) stands in when a film cannot load
const FILM_QUEUE = { ringfall: 3, sacrifice: 4 };   // names pendingCine used before the films
const filmBase = () => !params.has('auto') || params.has('cine');
const filmMine = () => filmBase() && store.get('cine', true);
const isPhoneDev = () => window.__device?.device === 'phone';
async function playLocalFilm(id, short, signal) {
  try { const { playFilm } = await import('./films/player.js'); return await playFilm(world, id, { lang, short, signal }); }
  catch (e) { console.error('film', id, e); return null; }
}
/** The small "Waiting for N players" line of a machine that is done with a sequence before the others. */
function seqPill(n) {
  let el = $('#seqWait');
  if (!(n > 0)) { el?.remove(); return; }
  if (!el) { el = h('div', { id: 'seqWait', class: 'seqwait', role: 'status' }); document.body.append(el); }
  el.textContent = T.seqWait(n);
}
/**
 * Host: run a shared sequence. `local(signal)` plays it on this machine and resolves when this machine is done (signal aborts when the
 * sequence ends for everybody: the cap, or all done). Offline or hot-seat: just `local`. Resolves when everyone is done.
 * wire: the message fields of the guests' copy ({film, short, end} or {title, text, end}).
 */
async function runSeq(kind, wire, local, capMs) {
  const ac = new AbortController();
  if (!isHost() || !net.started) { await local(ac.signal); return; }
  const tr = net.seq, members = [SEQ_HOST, ...net.guests.keys()];
  const id = tr.begin({ kind, members, capMs });
  let finish, hostDone = false; const over = new Promise((r) => { finish = r; });
  // a member answered or left: tell everybody how many are still to come; the host shows the line itself once it is done
  const changed = (r) => { if (r.changed) { net.room.broadcast({ t: 'seqWait', id, n: tr.count }); if (hostDone) seqPill(tr.count); } if (r.finished) finish(); };
  net.seqPoke = () => changed(tr.sync([...net.guests.keys()]));
  net.seqDone = (from, sid) => changed(tr.done(from, sid));
  const timer = setInterval(() => { if (tr.expired()) finish(); }, 500);
  net.room.broadcast({ t: 'seq', id, kind, cap: capMs, ...wire });
  local(ac.signal).catch((e) => console.error('seq', e)).then(() => { hostDone = true; changed(tr.done(SEQ_HOST, id)); });
  await over;
  clearInterval(timer); net.seqPoke = null; net.seqDone = null;
  tr.end(); ac.abort(); seqPill(0);
  net.room.broadcast({ t: 'seqEnd', id });
}
/** Host or single device: play film `id` if the policy says so. Resolves true when a film (or its older stand-in) ran, false when none did.
 *  o: {pid (whose turn for the per-turn limit), short (force the short cut), end (an end-of-game film: always the full cut, on every machine), cineArgs: [names, extra] for the stand-in} */
async function showFilm(id, o = {}) {
  const def = filmDef(id);
  if (!def || !st || !world || (st.over && !o.end)) return false;
  const online = isHost() && net.started, mine = filmMine();
  const mode = filmGate(def.id, { cineOn: filmBase() && (mine || online), lowfx: !!world.lowfx, phone: isPhoneDev(), end: !!o.end, pid: o.pid ?? st.turn, round: st.round, memo: (st.film ??= {}) });
  if (!mode) return false;
  const short = !o.end && (!!o.short || mode === 'short');
  let played = false;
  const local = async (signal) => {
    if (!mine) return;
    if (await playLocalFilm(def.id, short, signal)) { played = true; return; }
    if (FILM_OLD[def.id]) { const names = o.cineArgs?.[0] ?? {}, extra = o.cineArgs?.[1] ?? {}; played = !!(await cine(FILM_OLD[def.id], names, extra)); }
  };
  cineBusy++;
  try { await runSeq('film', { film: def.id, short, end: !!o.end }, local, seqCapMs('film', filmLengthMs(def.id, short))); } finally { cineBusy--; }
  return played;
}
/** Film wanted by an event that runs inside a panel: queued, shown after the panel closed (see landOn). */
function queueFilm(id, o = {}) {
  if (!st || !filmBase() || pendingCine.some((q) => q[0] === id)) return;
  pendingCine.push([id, o]);
}
/** A story page every machine reads and closes on its own (opening, new region, boss, end). */
function sharedStory(title, text, { end = false } = {}) {
  if (st?.over && !end) return Promise.resolve();
  cineBusy++;
  return runSeq('story', { title: String(title), text: String(text), end: !!end }, (signal) => story(title, text, { end, signal }), SEQ_TEXT_MAX_MS).finally(() => { cineBusy--; });
}

// Guest side. `gs` is the sequence this machine shows now: {id, ac, done, n}.
let gs = null;
const sendSeqDone = (g) => { if (g.sent) return; g.sent = true; try { net.room.send(HOST_ID, { t: 'seqDone', id: g.id }); } catch {} };
/** {t:'seq'} from the host, handled in guestQueue (a film holds the queue: the world commands after it wait until it ends). */
async function guestSeq(raw) {
  if (!net?.started || !world) return;
  const m = validateSeq(raw, (id) => { const d = filmDef(id); return !!d && d.id === id; });
  if (!m) return;
  gs?.ac.abort();
  const g = gs = { id: m.id, ac: new AbortController(), sent: false, n: 0, done: false };
  const hard = setTimeout(() => g.ac.abort(), SEQ_GUEST_HARD_MS);   // never held longer, even when the host's end message never comes
  const done = () => { clearTimeout(hard); g.done = true; sendSeqDone(g); };   // the host answers with {t:'seqWait'}: that shows the line
  if (m.kind === 'film') {
    try {
      const def = filmDef(m.film), lite = !!world.lowfx || isPhoneDev();
      const skipFx = isFx(def.id) && lite && isPhoneDev();   // effect films are not shown on a phone
      if (filmMine() && !skipFx && !g.ac.signal.aborted) await playLocalFilm(def.id, m.short || (!m.end && isBossFight(def.id) && lite), g.ac.signal);
    } finally { done(); }
    return;
  }
  // a story page: not awaited, the board keeps updating behind it
  story(m.title, m.text, { end: m.end, signal: g.ac.signal }).then(() => { done(); if (m.end) setTimeout(() => location.reload(), 200); });
}
/** {t:'seqWait'} and {t:'seqEnd'} are handled at once, not in guestQueue: a film must not hold them back. */
function guestSeqCtl(m) {
  if (m.t === 'seqWait') { const w = validateSeqWait(m); if (w && gs && gs.id === w.id) { gs.n = w.n; if (gs.done) seqPill(w.n); } return; }
  const e = validateSeqEnd(m); if (!e) return;
  if (e.id === 0 || (gs && gs.id === e.id)) { const g = gs; gs = null; g?.ac.abort(); seqPill(0); }
}

// ---------------------------------------------------------------- setup -----------------------------------------
let lastSetupOpts = {};
/** opts.fromMenu: vào từ menu chính (có nút quay lại). opts.host: tạo phòng ngay và mở sảnh chờ. opts.join: mở ô nhập mã phòng. */
function setupScreen(opts = lastSetupOpts) {
  lastSetupOpts = opts;
  const el = $('#setup'); el.innerHTML = ''; el.hidden = false; T = UI[lang]; $('#menu')?.setAttribute('hidden', '');
  document.documentElement.lang = lang; document.title = T.title;
  const storedAll = store.get('players', null) || [{ name: lang === 'vi' ? 'Người chơi 1' : 'Player 1' }];
  const stored = storedAll.slice(0, params.has('auto') ? Math.max(1, +(params.get('players') || 1)) : 4);   // bot: exact seat count
  // A default name saved in the other language ("Người chơi 2" after switching to English) follows the current language.
  const langName = (n) => String(n ?? '').replace(/^(Người chơi|Player) (\d+)$/, (_, __, k) => (lang === 'vi' ? 'Người chơi ' : 'Player ') + k);
  const players = stored.slice(0, 4).map((p, i) => ({ name: langName(p.name), race: RACE_KEYS.includes(p.race) ? p.race : defaultRace(i) }));
  const list = h('div', { class: 'plist' });
  // bản 11: one line per player (colour, name, race button). Races, skills and traits open in the Character panel.
  const guestView = () => net?.role === 'guest';
  const row = (p, i) => {
    const info = raceOf(p.race)[lang];
    return h('div', { class: 'pentry' },
      h('div', { class: 'prow' }, h('span', { class: 'dot', style: `background:${COLORS[i]}` }), h('input', { value: p.name, maxlength: 16, 'data-i': i, 'aria-label': T.name, oninput: (e) => { players[i].name = e.target.value; } }),
        h('button', { type: 'button', class: 'racepick', style: `--race:${raceOf(p.race).color}`, 'aria-label': `${T.raceLabel}: ${info.name}`, onclick: () => openCharacters(i) }, h('b', {}, info.name), h('small', {}, info.skill)),
        players.length > 1 ? h('button', { type: 'button', class: 'ghost pdel', 'aria-label': `${T.remove} ${p.name}`, title: T.remove, onclick: () => { players.splice(i, 1); redraw(); hostNamesChanged(); } }, '×') : null));
  };
  const canAdd = () => players.length + (net?.guests?.size || 0) < 4 && !guestView();
  const redraw = () => { list.innerHTML = ''; players.forEach((p, i) => list.append(row(p, i))); addBtn.hidden = !canAdd(); };
  const addPlayer = () => { players.push({ name: (lang === 'vi' ? 'Người chơi ' : 'Player ') + (players.length + 1), race: freeRaceIn([...players.map((p) => p.race), ...guestRacesTaken()]) }); redraw(); hostNamesChanged(); };
  /** Host in the lobby: names and local seats changed in a panel go to the room at once. */
  const hostNamesChanged = () => { if (net?.role === 'host' && !net.started) { net.session.setHostNames(players.map((p, i) => p.name.trim() || `P${i + 1}`)); net.session.setHostRaces(players.map((p) => p.race)); sessionChanged(); } };
  let charFor = 0;
  /** Races held by guests (host side, lobby): the host's players cannot take them. */
  const guestRacesTaken = () => (net?.role === 'host' ? net.session.guests().map((g) => g.race).filter(Boolean) : []);
  // A guest's own character: name and race of this seat only, stored by the host (session), never anyone else's. The host's table is the truth;
  // what was just pressed shows at once (net.pending) until the host's answer arrives.
  const mySeatView = () => (net?.role === 'guest' && net.lobby ? normSession(net.lobby).seats.find((x) => x.kind === 'guest' && x.seat === net.seat) || null : null);
  const myRaceNow = () => (net.pending && Date.now() - net.pending.at < 1500 ? net.pending.race : mySeatView()?.race ?? null);
  const raceTakenByOthers = () => (net?.lobby ? normSession(net.lobby).seats.filter((x) => x.race && !(x.kind === 'guest' && x.seat === net.seat)).map((x) => x.race) : []);
  const sendProfile = (p) => { if (net?.role !== 'guest' || net.started) return; if ('race' in p) net.pending = { race: p.race, at: Date.now() }; try { net.room.send(HOST_ID, { t: 'profile', ...p }); } catch {} };
  const openMyCharacter = () => {
    let note = '', nameIn = null, sentName = null;
    const cardEls = new Map(), noteEl = h('p', { class: 'small charnote', role: 'status', 'aria-live': 'polite' }), autoBtn = h('button', { type: 'button', class: 'ghost', onclick: () => { sendProfile({ race: null }); paint(); } }, T.raceAutoBtn);
    const sendName = () => { const v = nameIn.value.trim().slice(0, 16); if (!v) { nameIn.value = mySeatView()?.name || ''; return; } if (v !== sentName) { sentName = v; sendProfile({ name: v }); } };
    const paint = () => {
      const mine = myRaceNow(), taken = new Set(raceTakenByOthers());
      for (const [k, el] of cardEls) {
        const on = mine === k, lock = taken.has(k) && !on;
        el.classList.toggle('on', on); el.classList.toggle('taken', lock); el.setAttribute('aria-checked', on ? 'true' : 'false'); el.setAttribute('aria-disabled', lock ? 'true' : 'false');
        el.querySelector('.rc-taken').textContent = lock ? T.raceTaken : '';
      }
      autoBtn.disabled = mine == null;
      noteEl.textContent = note || (mine == null ? T.charHint : '');
      const me = mySeatView(); if (nameIn && document.activeElement !== nameIn && me?.name) nameIn.value = me.name;
    };
    charPaint = paint; charNote = (t) => { note = t; paint(); };
    menu.panel((m) => {
      nameIn = h('input', { value: mySeatView()?.name || players[0].name, maxlength: 16, 'data-autofocus': '', onchange: sendName });
      sentName = nameIn.value.trim();
      const cards = h('div', { class: 'racecards', role: 'radiogroup', 'aria-label': T.raceLabel }, ...RACE_KEYS.map((k) => {
        const r = RACES[k][lang];
        const el = h('button', { type: 'button', role: 'radio', class: 'racecard', 'data-k': k, style: `--race:${RACES[k].color}`, onclick: () => { if (el.getAttribute('aria-disabled') === 'true' || myRaceNow() === k) return; note = ''; sendProfile({ race: k }); paint(); } },
          h('b', { class: 'rc-name' }, r.name), h('span', { class: 'rc-skill' }, r.skill), h('small', { class: 'rc-desc' }, r.desc), h('em', { class: 'rc-taken' }));
        cardEls.set(k, el); return el;
      }));
      paint();
      return { title: T.charTitle, body: [h('label', { class: 'charname' }, T.name, nameIn), noteEl, cards], foot: [autoBtn, h('button', { type: 'button', class: 'big', onclick: () => m.close() }, T.done)] };
    }, { cls: 'menu-chars', onClose: () => { if (nameIn) sendName(); charPaint = null; charNote = null; } });
  };
  const openCharacters = (i = charFor) => {
    if (guestView()) return openMyCharacter();
    charFor = Math.max(0, Math.min(i, players.length - 1));
    menu.panel((m) => {
      const p = players[charFor];
      const who = players.length > 1 ? h('div', { class: 'seg charfor', role: 'tablist', 'aria-label': T.players }, ...players.map((q, j) =>
        h('button', { type: 'button', role: 'tab', class: 'seg-b' + (j === charFor ? ' on' : ''), 'aria-selected': j === charFor ? 'true' : 'false', style: `--dot:${COLORS[j]}`, onclick: () => { charFor = j; m.refresh('.charfor .on'); } }, q.name.trim() || `P${j + 1}`))) : null;
      const name = h('label', { class: 'charname' }, T.name, h('input', { value: p.name, maxlength: 16, oninput: (e) => { p.name = e.target.value; }, onchange: () => hostNamesChanged() }));
      const cards = h('div', { class: 'racecards', role: 'radiogroup', 'aria-label': T.raceLabel }, ...RACE_KEYS.map((k) => {
        const r = RACES[k][lang], on = p.race === k, lock = !on && guestRacesTaken().includes(k);   // a guest holds this race: not for the host's players
        return h('button', { type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', 'aria-disabled': lock ? 'true' : null, class: 'racecard' + (on ? ' on' : '') + (lock ? ' taken' : ''), 'data-k': k, style: `--race:${RACES[k].color}`, 'data-autofocus': on ? '' : null,
          onclick: () => { if (guestRacesTaken().includes(k) && p.race !== k) return; p.race = k; hostNamesChanged(); m.refresh(`.racecard[data-k="${k}"]`); } },
          h('b', { class: 'rc-name' }, r.name), h('span', { class: 'rc-skill' }, r.skill), h('small', { class: 'rc-desc' }, r.desc), lock ? h('em', { class: 'rc-taken' }, T.raceTaken) : null);
      }));
      const add = canAdd() ? h('button', { type: 'button', class: 'ghost', onclick: () => { addPlayer(); charFor = players.length - 1; m.refresh('.racecard.on'); } }, net ? T.addLocal : T.add) : null;
      return { title: T.charTitle, body: [who, name, cards].filter(Boolean), foot: [add, h('button', { type: 'button', class: 'big', onclick: () => m.close() }, T.done)] };
    }, { cls: 'menu-chars', onClose: () => { if (!guestView()) store.set('players', players); redraw(); hostNamesChanged(); } });
  };
  const addBtn = h('button', { class: 'ghost addp', onclick: () => addPlayer() }, T.add);
  const ch = h('input', { type: 'number', min: 0, max: 6, value: store.get('challenge', 0) }), tm = h('input', { type: 'number', min: 0, max: 120, value: store.get('timer', 45) });
  // v9: độ khó (1 Dễ, 2 Thường, 3 Khó) và thời gian cả ván (auto = theo độ khó và số vùng; 0 = không giới hạn). URL: ?diff=, ?timer=PHÚT.
  const dInit = [1, 2, 3].includes(+params.get('diff')) ? +params.get('diff') : [1, 2, 3].includes(store.get('diff', 2)) ? store.get('diff', 2) : 2;
  const diffSel = h('select', { id: 'diffSel', onchange: () => updHint() }, ...T.diffNames.map((n, i) => h('option', { value: String(i + 1) }, n)));
  diffSel.value = String(dInit);
  const tlInit = params.has('timer') ? String(Math.max(0, +params.get('timer') || 0)) : params.has('auto') ? '0' : String(store.get('tlimit', 'auto'));
  const tlVals = ['auto', '0', '15', '20', '30', '45', '60', '90']; if (!tlVals.includes(tlInit)) tlVals.splice(2, 0, tlInit);
  const tlSel = h('select', { id: 'tlSel', onchange: () => updHint() }, ...tlVals.map((v) => h('option', { value: v }, v === 'auto' ? T.timeAuto : v === '0' ? T.timeNone : T.timeMin(+v))));
  tlSel.value = tlInit;
  const timeHint = h('p', { class: 'small', id: 'timeHint' });
  // Gợi ý dưới ô thời gian: với "Tự động", phút theo số vùng (rmin..rmax) và độ khó đang chọn.
  const updHint = () => {
    const d = +diffSel.value, lo = Math.max(5, Math.min(12, +rminIn.value || 5)), hi = Math.max(lo, Math.min(12, +rmaxIn.value || 12));
    // v10: just the number (the long explanation is gone): "≈ 25–60 phút" for Automatic, nothing for a fixed time or no limit
    const a = autoMinutes(lo, d), b = autoMinutes(hi, d);
    timeHint.textContent = tlSel.value === 'auto' ? '≈ ' + (a === b ? a : a + '–' + b) + (lang === 'vi' ? ' phút' : ' min') : '';
    timeHint.hidden = !timeHint.textContent;
  };
  const info = h('p', { class: 'small' });
  const file = h('input', { type: 'file', accept: '.json,application/json', onchange: async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); imported = Q.importAny(j); info.textContent = T.imported(imported.length); } catch (err) { info.textContent = String(err); } } });
  loadBanks();
  const stats = h('button', { class: 'ghost small', onclick: () => {
    const blob = new Blob([JSON.stringify(store.get('answers', []), null, 1)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'paper-ring-answers.json' }); document.body.append(a); a.click(); a.remove();
  } }, T.exportStats(store.get('answers', []).length));
  // ---- online room (host or guest): the room screens are src/lobby.js; this block only opens them
  const status = h('p', { class: 'small netstatus', role: 'status' });
  const joinCode = parseJoinSearch(location.search);
  const guestName = () => {
    // A guest keeps the company default name out of the room: "Khách"/"Guest" unless another name was typed.
    const typed = (players[0].name || '').trim();
    return !typed || typed === 'Người chơi 1' || typed === 'Player 1' ? (lang === 'vi' ? 'Khách' : 'Guest') : typed;
  };
  const openHostLobbyUi = () => {
    const root = lobbyRootEl(); root.hidden = false; el.hidden = true;
    net.session.setHostNames(players.map((p, i) => p.name.trim() || `P${i + 1}`)); net.session.setHostRaces(players.map((p) => p.race));
    pushGame();   // the lobby (and every guest) starts with the host's current game settings
    net.launch = () => launch();
    hostUi = openHostLobby(root, { lang, code: net.code, session: net.session.toPublic(),
      onStart: () => { if (!net.session.canStart()) return; net.session.lock(); sessionChanged(); closeLobby(); root.hidden = true; launch(); },
      onLeave: () => leaveRoomPage(), onKick: (seat) => kickSeat(seat),
      onCharacter: () => openCharacters(0), onSettings: () => openGameSettings() });
  };
  // bản 11: "Chơi nhiều người" in the menu creates the room at once and opens the waiting lobby (no extra screen).
  let hosting = false;
  const startHosting = async () => {
    if (hosting || net) return; hosting = true;
    status.textContent = T.hosting; world?.sound.unlock();
    try { await createRoom(); attachNetChat(net, (players[0].name || '').trim() || 'Host'); if (backBtn) backBtn.hidden = true; status.textContent = ''; openHostLobbyUi(); }
    catch (e) {
      status.textContent = T.netErr(e.message); hosting = false;
      if (await menu.confirm({ title: T.netErr(e.message), ok: T.retryRoom, no: T.close })) return startHosting();
      return;
    }
    hosting = false;
  };
  const openGuestUi = () => {
    world?.sound.unlock();
    const root = lobbyRootEl(); root.hidden = false; el.hidden = true;
    let joinAc = null;
    guestUi = openGuestLobby(root, { lang, code: joinCode || '',
      onJoin: async (c) => {
        joinAc = new AbortController();
        try { const who = guestName(); const n = await joinRoom(c, who, { signal: joinAc.signal, onStage: (s) => guestUi?.setStage(s) }); if (n) attachNetChat(n, who); }
        catch (e) { if (e.message !== 'cancelled') guestUi?.setError(e.message === 'notfound' ? T.noRoom : T.netErr(e.message)); throw e; }
        finally { joinAc = null; }
      },
      onCancel: () => joinAc?.abort(),
      onReady: (v) => { if (net?.role === 'guest') net.room.send(HOST_ID, { t: 'ready', v: !!v }); },
      onCharacter: () => openCharacters(0),
      onLeave: () => leaveRoomPage() });
  };
  // Seed and region count of the next game (bestiary.pickRegions). Empty seed = a new random game; the seed is shown in the log.
  const seedIn = h('input', { class: 'seedIn', value: params.get('seed') || '', placeholder: L('randomSeed'), inputmode: 'numeric', maxlength: 12, autocomplete: 'off' });
  const rminIn = h('input', { type: 'number', min: 5, max: 12, value: params.get('rmin') || store.get('rmin', 5) });
  const rmaxIn = h('input', { type: 'number', min: 5, max: 12, value: params.get('rmax') || store.get('rmax', 12) });
  const lastSeed = store.get('seed', '');
  const seedRow = h('div', { class: 'seedrow' }, h('label', {}, L('seedLabel'), seedIn), h('label', { class: 'rg' }, L('regions'), rminIn, ' – ', rmaxIn),
    lastSeed && lastSeed !== seedIn.value ? h('p', { class: 'small' }, L('lastSeed') + ': ' + lastSeed) : null);
  const launch = async () => {
      if (net?.role === 'guest' || gameStarted()) return;   // a guest never starts the game, and a running game's settings are never rewritten
      store.set('players', players); store.set('challenge', +ch.value || 0); store.set('timer', +tm.value || 0);
      // A guest plays the race they picked in the lobby (their name too); one who picked none takes the first race nobody at the table has. seat = the guest's seat number (0 = this device).
      const seats = [...players.map((p, i) => ({ name: p.name.trim() || `P${i + 1}`, race: p.race, owner: 'local', seat: 0 })), ...(net?.role === 'host' ? net.session.guests().filter((g) => g.peerId && g.connected).map((g) => ({ name: g.name, owner: g.peerId, seat: g.seat, race: g.race })) : [])].slice(0, 4);
      for (const s of seats) if (!s.race) s.race = freeRaceIn(seats.map((x) => x.race).filter(Boolean));
      const rmin = Math.max(5, Math.min(12, +rminIn.value || 5)), rmax = Math.max(rmin, Math.min(12, +rmaxIn.value || 12));
      store.set('rmin', rmin); store.set('rmax', rmax);
      const difficulty = +diffSel.value || 2, timeLimit = tlSel.value === 'auto' ? null : +tlSel.value || 0;
      if (!params.has('auto')) { store.set('diff', difficulty); store.set('tlimit', tlSel.value); }
      cfg = { seed: seedFrom(seedIn.value), rmin, rmax, players: seats.map((p, i) => ({ ...p, color: COLORS[i], effect: raceOf(p.race).effect || null })), challenge: +ch.value || 0, timer: +tm.value || 0, difficulty, timeLimit };
      world?.sound.unlock(); el.hidden = true; await start();
  };
  const startBtn = h('button', { class: 'big', id: 'startBtn', onclick: () => launch() }, T.start);
  const info0 = net ? null : saveInfo();
  const sv = info0?.sv;
  const resumeBtn = !sv ? null : h('div', {}, h('button', { class: 'big', id: 'resumeBtn', onclick: () => resumeSaved(sv) }, UI[sv.lang === 'en' ? 'en' : 'vi'].resume(info0)));
  rminIn.addEventListener('input', updHint); rmaxIn.addEventListener('input', updHint); updHint();
  // v10: nút "Mở bàn cờ" (và "Menu" khi vào từ menu chính) nằm ngoài vùng cuộn, ở chân khung.
  const backBtn = opts.fromMenu && !net ? h('button', { class: 'ghost backBtn', id: 'backBtn', type: 'button', onclick: () => { store.set('players', players); menu.showMain(); } }, '← ' + T.menuBack) : null;
  const foot = h('div', { class: 'setup-foot' }, backBtn, startBtn);
  // bản 11: the game settings live in their own panel; the rarely used ones (seed, regions, question import, answer data) fold
  // under "Nâng cao". The same panel opens from this screen and from the host's waiting lobby.
  const chLabel = h('label', {}, T.challenge, ch), tmLabel = h('label', {}, T.timer, tm), diffLabel = h('label', {}, T.diff, diffSel), tlLabel = h('label', {}, T.timeLabel, tlSel, timeHint);
  const fileLabel = h('label', {}, T.import, file), credits = h('p', { class: 'small credits' }, T.creditsLine);
  // The game's rules (difficulty, time, starting Shadow, seconds per question, seed, regions, imported questions) are the host's
  // (or the single device's) to set, and only before the game starts. Online the host's choices go to the lobby (session.game)
  // as they change; guests see them as one read-only line (lobby.js) and have no way to send a change.
  const gameStarted = () => !!(net?.started || (st && !$('#hud').hidden));
  const canEditGame = () => canEditGameSettings({ role: net ? net.role : 'solo', started: gameStarted() });
  const pushGame = () => {
    if (net?.role !== 'host' || !canEditGame()) return;
    if (net.session.setGame({ diff: +diffSel.value || 2, time: tlSel.value === 'auto' ? 'auto' : +tlSel.value || 0, shadow: +ch.value || 0, qsec: +tm.value || 0 })) sessionChanged();
  };
  for (const c of [diffSel, tlSel, ch, tm]) c.addEventListener('change', pushGame);
  const openGameSettings = () => { if (!canEditGame()) return null; return menu.panel((m) => ({
    title: T.gameSetTitle,
    body: [h('div', { class: 'gset' }, diffLabel, tlLabel, chLabel, tmLabel),
      h('details', { class: 'gset-adv' }, h('summary', {}, T.advanced), seedRow, fileLabel, info, stats, credits),
      h('button', { type: 'button', class: 'ghost gset-more', onclick: () => menu.openSettings() }, '⚙ ' + T.moreSet)],
    foot: [h('button', { type: 'button', class: 'big', 'data-autofocus': '', onclick: () => m.close() }, T.done)],
  }), { cls: 'menu-gameset', onClose: pushGame }); };
  const tools = h('div', { class: 'setup-tools' },
    h('button', { type: 'button', class: 'setup-tool', id: 'charBtn', onclick: () => openCharacters(0) }, h('span', { 'aria-hidden': 'true' }, '☺'), T.charBtn),
    h('button', { type: 'button', class: 'setup-tool', id: 'gameSetBtn', onclick: () => openGameSettings() }, h('span', { 'aria-hidden': 'true' }, '⚙'), T.gameSetBtn));
  el.append(h('div', { class: 'sheet setup setup-min' },
    h('div', { class: 'setup-scroll' },
      h('h1', {}, T.title),
      h('h3', {}, T.players), list, addBtn, tools, resumeBtn, status),
    foot));
  redraw();
  if (opts.host && !net && !joinCode) requestAnimationFrame(startHosting);
  if (opts.join && !net && !joinCode) requestAnimationFrame(openGuestUi);
  if (joinCode && !net) requestAnimationFrame(openGuestUi);   // an invite link goes straight to the code box (name and Join are the guest's click)
  if (net?.role === 'host' && !net.started && net.reopen) { net.reopen = false; requestAnimationFrame(openHostLobbyUi); }   // the host page was reloaded: the reopened room shows its lobby again
}
/** The saved game and its summary line for the menu / start screen (chapter and region total come from the saved board). */
function saveInfo() {
  const sv = readSave(); if (!sv) return null;
  // The saved board is not the module's current board yet: rebuild it read-only so a 10-region save says "/10", not "/12".
  let chapter = 1, total = sv.st.regions?.length || REGIONS.length;
  try {
    const b = buildBoard(sv.st.regions, sv.st.boardSeed, { difficulty: sv.st.difficulty });
    const maxPos = Math.max(...sv.st.players.map((p) => p.pos));
    chapter = (b.NODES[maxPos]?.region ?? 0) + 1; total = b.REGIONS.length;
  } catch { try { chapter = chapterAt(Math.max(...sv.st.players.map((p) => p.pos))) + 1; } catch {} }
  return { sv, players: sv.st.players.length, chapter, total, round: sv.st.round || 1, ts: sv.ts };
}
async function resumeSaved(sv) {
  lang = sv.lang === 'en' ? 'en' : 'vi'; store.set('lang', lang); T = UI[lang]; cfg = sv.cfg;
  world?.sound.unlock(); $('#setup').hidden = true; menu?.hideMain(); await start(sv);
}
async function loadBanks() {
  J.load(); // offline answer judge, about 75 KB, loads in the background
  if (!banks.vi) {
    banks.vi = Q.parseBank(viText, { source: 'vi', lang: 'vi' }); banks.genz = Q.parseBank(genzText, { source: 'genz', lang: 'vi' });
    // Gemini's Vietnamese data: new prompts, plus extra answers for prompts that already exist (see DATA-VI.md).
    [banks.youtube, banks.youtubeAdded] = Q.applyExtensions([...banks.vi, ...banks.genz], Q.parseBank(youtubeText, { source: 'youtube', lang: 'vi' })); [banks.gemini, banks.geminiAdded] = Q.applyExtensions([...banks.vi, ...banks.genz, ...banks.youtube], Q.parseBank(geminiText, { source: 'gemini', lang: 'vi' }));
    banks.web = Q.parseBank(webText, { source: 'web', lang: 'vi' }); // v14: topics found on the web, see DESIGN-V14.md
  }
  if (lang !== 'en') return;
  // English: StruggleYang's krillion-dataset (CC BY 4.0, see CREDITS.md). The krillion-solver sheets are not shipped (license pending).
  if (!banks.kr) banks.kr = Q.fromKrillionRows((await import('./data/bank_en_krillion.js')).default);
  banks.en = banks.kr;
}
const bankLine = () => (lang === 'vi' ? T.bankInfo(banks.genz.length, banks.vi.length, banks.gemini.length, banks.youtube.length) : T.bankInfo(banks.en.length));

// ---------------------------------------------------------------- game ------------------------------------------
async function start(saved = null) {
  world.sound.unlock(); world.music.start(); world.lang = lang;
  await loadBanks();
  const parts = lang === 'vi' ? [{ items: banks.genz, weight: 3 }, { items: banks.gemini, weight: 3 }, { items: banks.youtube, weight: 1 }, { items: banks.web, weight: 2 }, { items: banks.vi, weight: 2 }] : [{ items: banks.en, weight: 3 }];
  deck = new Q.Deck([...parts, { items: imported, weight: imported.length ? 2 : 0 }], saved ? Date.now() : cfg.seed);
  if (net?.role === 'host') {
    net.started = true; wrapWorldForHost(); closeLobby(); lobbyRootEl().hidden = true; hostUi = null;
    net.room.broadcast({ t: 'start', lang, timer: cfg.timer });
    netChat?.setZ(9); netChat?.setLang();
  }
  runStats = { tiers: { ...(saved?.stats?.tiers || {}) } };   // v10: stats of this game
  if (!saved) cfg.regions = pickRegions(cfg.seed, { min: cfg.rmin, max: cfg.rmax });
  st = saved ? saved.st : R.createGame({ players: cfg.players, challenge: cfg.challenge, seed: cfg.seed, regions: cfg.regions, boardSeed: cfg.seed, difficulty: cfg.difficulty });
  if (saved) st.combat = st.combat === true;
  if (!saved) { st.difficulty = cfg.difficulty; st.combat = params.get('combat') !== '0'; st.clock = makeClock(st.regions.length, cfg.difficulty, cfg.timeLimit, st.combat); }
  if (!saved) for (const p of st.players) {
    RPG.ensureRpg(p);
    const stat = RPG_MAIN_STAT[p.race] || 'str';
    const starter = ITEMS.filter((item) => item.slot === 'weapon' && item.tier === 0 && item.scale?.[stat])
      .sort((a, b) => (b.base?.atk || 0) - (a.base?.atk || 0))[0] || ITEMS.find((item) => item.slot === 'weapon' && item.tier === 0);
    if (starter) { const inst = RPG.addItem(p, starter.key); if (inst) RPG.equip(p, inst.uid); }
    RPG.addItem(p, 'oil_lamp');
    p.rpg.gold = 40;
  }
  // v12: who goes first is drawn (seeded, so ?seed= repeats it; not the dice stream). One player: nothing to draw.
  if (!saved && st.players.length > 1) { const d = R.drawFirst(rngFrom(st.boardSeed, 31000), st.players.length); st.first = d.first; st.lots = d.rolls; }   // st.turn moves there after the opening story (drawLots)
  st.clock ??= { limit: 0, left: 0, used: 0, warn: 0 };   // a save without a clock: no limit
  R.boardOf(st); world.resetBoard();   // the board of this game is current (REGIONS, NODES...), and the 3D board is rebuilt for it
  if (net?.role === 'host') net.room.broadcast({ t: 'board', regions: st.regions, seed: st.boardSeed, difficulty: st.difficulty });
  // createGame already puts the ring on the Hobbit (or player 0).
  const hobbit = saved ? null : st.players.find((p) => p.race === 'hobbit');
  world.fog?.importSeen?.(saved?.st?.seen); world.setPlayers(st.players);
  gearSignatures.clear();
  for (const p of st.players) {
    world.setGear(p.id, p.rpg?.equip);
    gearSignatures.set(p.id, gearSignature(p));
  }
  world.reveal(st.revealed, true); world.setActive(st.turn || 0); syncRing();
  for (const q of st.players) if (q.fallen) world.markFallen(q.id);   // a saved game: the fallen are gravestones again
  for (const pid of [...world.riders.keys()]) world.clearRider(pid);
  if (saved) for (const r of st.riders || []) world.placeRider(r.target, r.tile);
  $('#hud').hidden = false; drawHud();
  if (!saved) {
    st.cine = {};   // paper cutscenes already shown in this game (mine once per game; see rollTurn)
    const told = await showFilm(1, { cineArgs: [{}] });
    // with the film the intro is already told, so the attic text is skipped
    await sharedStory(REGIONS[0][lang].name, told ? REGIONS[0][lang].text : TEXT[lang].intro + '\n\n' + REGIONS[0][lang].text);
    st.chapterSeen = 0; if (hobbit) msg(T.hobbitRing(hobbit.name));
  }
  if (!saved) { store.set('seed', String(st.boardSeed)); msg(L('seedLine')(st.boardSeed, st.regions.length)); }
  // A game restored after a host reload: seats whose guest came back while the banks were loading (net.started was still false, so
  // rebindOwner skipped them) are 'seat:N' in cfg. Re-read the owners from the seat table before the dice are handed out.
  if (saved && net?.role === 'host') syncOwnersFromSession();
  if (!saved) await drawLots();
  drawHud(); enableRoll(true); saveGame(); scheduleBoardCheck();
  // A game restored after a host reload: guests who came back while the banks were loading were not synced (net.started was still false). Do it now.
  if (saved && net?.role === 'host') for (const g of net.session.guests()) if (g.peerId && g.connected && !g.expired) resyncGuest(g.peerId);
}
/** Host: every seated player's owner follows the seat table (connected guest = its peer id, not back yet = 'seat:N', gone = this device). */
function syncOwnersFromSession() {
  const guests = net.session.guests();
  for (const p of cfg.players) {
    if (!p.seat) continue;
    const next = seatOwner(guests.find((g) => g.seat === p.seat)), prev = p.owner;
    if (next === prev) continue;
    p.owner = next;
    for (const w of waiting.values()) if (w.owner === prev) w.owner = next;
  }
}
function adviceMark(verdict) {
  return ({ overwhelm: '✓', edge: '◇', even: '≈', weak: '!', dire: '⚠' })[verdict] || '•';
}
function openRegionAdvice() {
  const pid = st?.turn, p = st?.players?.[pid];
  if (!st?.combat || !p?.rpg) return;
  document.querySelector('.region-advice-mask')?.remove();
  const mask = h('div', { class: 'region-advice-mask' });
  const close = () => {
    window.removeEventListener('keydown', onKey);
    mask.remove();
    $('#chapter .region-advice-chip')?.focus();
  };
  const onKey = (event) => { if (event.key === 'Escape') close(); };
  const dialog = h('section', { class: 'sheet region-advice-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'regionAdviceTitle' });
  const title = h('h2', { id: 'regionAdviceTitle' }, T.regionAdviceTitle);
  const closeBtn = h('button', { type: 'button', class: 'ghost', 'aria-label': T.close, onclick: close }, '×');
  const list = h('div', { class: 'region-advice-list' });
  const visibleThrough = Math.max(0, Number(st.chapterSeen) || 0, Number(st.revealed) || 0);
  for (let i = 0; i < (st.regions?.length || 0); i++) {
    const visible = i <= visibleThrough;
    const region = REGIONS[i];
    if (!visible) {
      list.append(h('div', { class: 'region-advice-row unknown' },
        h('span', {}, T.regionAdviceUnknown), h('span', { class: 'region-advice-value' }, '·')));
      continue;
    }
    const advice = Combat.regionAdvice(st, pid, i);
    const power = Math.round(advice.mine);
    list.append(h('div', { class: 'region-advice-row' },
      h('span', {}, region?.[lang]?.name || st.regions[i]),
      h('span', { class: `region-advice-value advice-${advice.verdict}` },
        h('span', { 'aria-hidden': 'true' }, adviceMark(advice.verdict)),
        T.regionAdviceValues(advice.rec, power))));
  }
  dialog.append(h('header', { class: 'region-advice-head' }, title, closeBtn),
    h('div', { class: 'region-advice-legend' }, T.regionAdviceLegend),
    list);
  mask.append(dialog);
  mask.addEventListener('click', (event) => { if (event.target === mask) close(); });
  document.body.append(mask);
  window.addEventListener('keydown', onKey);
  closeBtn.focus();
}
function drawHud() {
  if (isHost()) net.room.broadcast({ t: 'st', st: wireSt() });   // seed is the dice RNG state: guests must not see it
  for (const p of st.players) {
    const signature = gearSignature(p);
    if (gearSignatures.get(p.id) === signature) continue;
    world.setGear(p.id, p.rpg?.equip);
    gearSignatures.set(p.id, signature);
  }
  const p = st.players[st.turn], ci = chapterAt(p.pos);
  const chapter = $('#chapter');
  chapter.textContent = '';
  const where = [h('span', { class: 'ch-num' }, `${T.chapter} ${ci + 1}/${REGIONS.length}`), h('span', { class: 'ch-name' }, REGIONS[ci][lang].name)];
  if (!(st.combat && p.rpg)) chapter.append(...where);
  else {
    const advice = Combat.regionAdvice(st, p.id, ci);
    const power = Math.round(advice.mine);
    chapter.append(h('button', { type: 'button', class: `region-advice-chip advice-${advice.verdict}`,
      title: T.regionAdviceAria(advice.rec, power), 'aria-label': T.regionAdviceAria(advice.rec, power),
      onclick: openRegionAdvice },
    ...where, h('span', { class: 'ch-power' }, h('span', { 'aria-hidden': 'true' }, adviceMark(advice.verdict)), ' ' + T.regionAdviceChip(advice.rec, power))));
  }
  world.music.setChapter(ci); if (st.shadow > (drawHud.sh ?? 0)) world.music.shadowUp(); drawHud.sh = st.shadow; world.music.setShadow(Math.max(st.shadow, clockTense() ? 6 : 0));   // v9: the last 5 minutes sound tense
  const grid = $('#shadow'); grid.innerHTML = ''; grid.title = T.shadow; grid.setAttribute('aria-label', `${T.shadow} ${st.shadow}/${R.SHADOW_MAX}`); grid.setAttribute('role', 'img'); grid.append(h('span', { class: 'lbl' }, `${T.shadow} ${st.shadow}/${R.SHADOW_MAX}`),
    h('span', { class: 'pips' }, ...Array.from({ length: R.SHADOW_MAX }, (_, i) => h('i', { class: i < st.shadow ? 'ink' : '' }))));
  const pl = $('#players'); pl.innerHTML = '';
  for (const q of st.players) {
    const race = raceOf(q.race);
    const flags = [q.trapped ? '🕸' : '', st.ring?.holder === q.id ? '◎' : '', R.riderFor(st, q.id) ? '♞' : '', q.relics ? '✦'.repeat(q.relics) : ''].join(' ');
    pl.append(h('div', { class: 'pcard' + (q.id === st.turn ? ' on' : '') + (q.fallen ? ' fallen' : ''), style: `--race:${race.color}` }, h('span', { class: 'dot', style: `background:${q.color}` }), h('b', {}, q.name, ' ', h('span', { class: 'race' }, race[lang].name)),
      h('span', { class: 'small' }, `${T.chapterShort} ${chapterAt(q.pos) + 1}/${REGIONS.length} · ${q.depth} m ${flags}`),
      st.combat ? hpBarEl(RPG.hpOf(q), RPG.derived(q).maxHp) : null,
      q.fallen ? h('span', { class: 'small fallenLine' }, '† ' + T.fallenTag) : null));
  }
  $('#turn').textContent = T.turn(p.name);
  $('#rollBtn').textContent = T.roll;
  drawClock();
  ensureRpgUI();
}
// ---- v9: đồng hồ cả ván. Host giữ st.clock; máy khách nhận 'clk' và st. Tạm dừng khi có phim, khi màn bắt đầu hiện, và khi ván đã kết thúc.
const TIME_X = Math.max(1, +params.get('timerx') || 1);   // debug only: ?timerx=30 runs the clock 30 times faster
let clockMark = 0, clockSent = 0, cineBusy = 0, turnBusy = false, overShown = false;
const clockTense = () => !!(st?.clock?.limit && st.clock.left < 300);
function drawClock() {
  const el = $('#clock'); if (!el) return;
  const c = st?.clock;
  if (!c) { el.hidden = true; return; }
  el.hidden = false;
  if (!c.limit) { el.textContent = [T.clockFree, mmss(c.used)].filter(Boolean).join(' '); el.className = 'clockline'; return; }
  el.textContent = T.clockLeft(mmss(c.left));
  el.className = 'clockline' + (c.left < 60 ? ' blink' : '') + (c.left < Math.max(300, c.limit * 0.2) ? ' low' : '');
}
function clockTick() {
  const now = performance.now(), raw = clockMark ? Math.min(60000, now - clockMark) : 0; clockMark = now;
  const c = st?.clock;
  if (!c || st.over || (net && net.role === 'guest') || cineBusy > 0 || !$('#setup').hidden || (!net && menu?.modalOpen())) return;
  const dt = (raw / 1000) * TIME_X;
  c.used += dt;
  if (c.limit) {
    c.left = Math.max(0, c.left - dt);
    if (c.limit > 300 && !(c.warn & 1) && c.left <= 300) { c.warn |= 1; msg(T.clock5); }
    if (!(c.warn & 2) && c.left <= 60) { c.warn |= 2; msg(T.clock1); }
    if (c.left <= 0) return timeUp();
  }
  drawClock();
  if (isHost() && now - clockSent >= 1000) { clockSent = now; net.room.broadcast({ t: 'clk', left: c.left, used: c.used }); }
}
/** Out of time before the Mountain: the whole company loses. Open pages close (they answer with their fallback). */
function timeUp() {
  st.clock.left = 0; st.over = { win: false, reason: 'time' };
  abortPages(); panelClose(); drawClock(); drawHud();
  if (!turnBusy) gameOver();   // otherwise the running turn reaches endTurn, which ends the game
}
setInterval(clockTick, 250);
function msg(s) {
  if (isHost()) net.room.broadcast({ t: 'msg', s });
  // The log (bottom right) already shows this line; the one under the die is only for screens where the log is hidden (phone).
  const el = $('#msg'), logOn = getComputedStyle($('#log')).display !== 'none';
  el.hidden = logOn; el.textContent = logOn ? '' : s; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); log(s);
}
function log(s) { const l = $('#log'); l.prepend(h('div', {}, s)); while (l.children.length > 40) l.lastChild.remove(); }
/** The roll button: online it is there only on the machine whose player rolls now (every other screen just watches the die turn); one device with several players keeps it, greyed out between rolls. */
function setRollBtn(can, online) { const b = $('#rollBtn'); b.disabled = !can; b.hidden = online ? !can : false; }
function enableRoll(on) {
  turnLive = on;
  if (!isHost()) { setRollBtn(on, false); return; }
  const owner = on ? ownerOf(st.turn) : 'local';
  setRollBtn(on && owner === 'local', true);
  net.room.broadcast({ t: 'roll', on: false }, on && owner !== 'local' ? owner : undefined);
  if (on && owner !== 'local') { net.room.send(owner, { t: 'roll', on: true }); msg(T.rollWait(st.players[st.turn].name)); }
  if (on) { const pid = st.turn; apBegin({ kind: 'roll', args: null, actor: pid, owner, pg: 0, alive: () => turnLive && st.turn === pid && !st.over, settle: () => rollTurn() }); }
  else if (AP.cur?.kind === 'roll') AP.clear();
}
/** Ring marker on the board: on its holder, or lying on its node. */
const syncRing = () => world?.setRing?.(st.ring.holder ?? null, st.ring.node ?? null);
function gearSignature(player) {
  return SLOTS.map((slot) => {
    const item = player.rpg?.equip?.[slot];
    return item ? `${item.key}:${Math.max(0, Number(item.enh) || 0)}` : '';
  }).join('|');
}
/** A living player who walks onto (or past) the fallen ring picks it up. */
function pickRing(pid, path = []) {
  // R.applyMove records the pickup (holder = pid) before pickRing runs; still move the ring marker onto the pawn.
  if (st.ring.holder === pid) { syncRing(); return; }
  if (st.ring.holder != null || st.ring.node == null) return;
  if (!path.includes(st.ring.node) && st.players[pid].pos !== st.ring.node) return;
  st.ring.holder = pid; st.ring.node = null; syncRing(); msg(T.ringPicked(st.players[pid].name));
}
function guardShadow(pid, amount, salt) {
  const p = st.players[pid];
  if (amount > 0 && p.rpg && RPG.guardRoll(st, pid, salt)) {
    const reduced = Math.max(0, amount - 1);
    if (reduced < amount) rpgToastNote(pid, T.rpgGuard);
    return reduced;
  }
  return amount;
}
const ownShadowBase = (pid, tier, k) => {
  const p = st.players[pid]; let d = k;
  if (d > 0 && p.race === 'hobbit') d = Math.max(0, d - 1);          // Hobbit: own answers add 1 less Shadow
  if (p.race === 'wizard' && RARE_UP.includes(tier)) { d -= 1; queueFilm(17, { pid }); }   // Wizard: Rare or better lowers the Shadow 1 more
  return Math.max(0, d);
};
const ownShadow = (pid, tier, k) => guardShadow(pid, ownShadowBase(pid, tier, k), `${st.round}:${st.players[pid].pos}:${tier}:own`);
/** A roll can pass several forks: ask for each lane until the walk needs no more choice. picks = {forkId: laneKey}. */
async function planMove(pid, steps) {
  const picks = {};
  let plan = R.planRoll(st, pid, steps, picks);
  while (plan.needChoice) { const need = plan.needChoice; picks[need.forkId] = await chooseLane(pid, need); plan = R.planRoll(st, pid, steps, picks); }
  return plan;
}
/** Dry-run a roll with the first option at every fork it meets (used by the Orc ceiling check, no player asked). */
function probe(pid, steps) {
  const picks = {}; let pl = R.planRoll(st, pid, steps, picks), g = 0;
  while (pl.needChoice && g++ < 40) { picks[pl.needChoice.forkId] = forkAt(pl.needChoice.nodeId).options[0].key; pl = R.planRoll(st, pid, steps, picks); }
  return pl;
}

async function rollTurn() {
  if (!st || st.over || !turnLive) return; enableRoll(false); turnBusy = true;
  const pid = st.turn, p = st.players[pid];
  world.setActive(pid);
  if (p.fallen) { msg(T.fallenSkip(p.name)); return endTurn(); }
  await askRingPass(pid);
  // The ring-bearer already stands on the last space (it came by a shift or a ring pass, so no landing ran): answer the Mountain question now.
  if (p.pos === LAST && st.ring.holder === pid) { await landOn(pid, typeAt(LAST)); return endTurn(); }
  const roll = R.rollD8(st); await showDie(roll);
  if (roll === 8) await showFilm(13, { pid });
  if (p.trapped) {
    if (roll === 5 || roll === 8) { p.trapped = 0; msg(`${p.name}: ${roll} · ${T.trapFree}`); }
    else { p.trapped++; if (p.trapped > 3) { p.trapped = 0; msg(T.trapAuto); } else msg(`${p.name}: ${roll} · ${T.trapStay}`); return endTurn(); }
  }
  // Orc: one extra step per roll, unless that step would overshoot the last space.
  let steps = roll, orc = false, rpgStep = false;
  if (p.race === 'orc' && probe(pid, roll + 1).note !== 'exact') { steps = roll + 1; orc = true; }
  if (p.rpg && RPG.moveRoll(st, pid, `${st.round}:${p.pos}`) && probe(pid, steps + 1).note !== 'exact') { steps++; rpgStep = true; }
  const plan = await planMove(pid, steps);
  if (plan.note === 'exact') { msg(`${p.name}: ${roll} · ${T.exact}`); return endTurn(); }
  const rpgNote = rpgStep ? ` · ${T.rpgStep}` : '';
  if (plan.freedRider) { R.removeRider(st, pid); world.clearRider(pid); msg(T.riderGone + rpgNote); }
  else if (plan.note === 'rider') msg(T.riderStop + rpgNote);
  else msg(`${p.name}: ${orc ? T.orcStep(roll, steps) : roll}${rpgNote}`);
  await world.movePawn(pid, plan.path, st.players.length);
  R.applyMove(st, pid, plan.to, plan.lanes); pickRing(pid, plan.path); world.reveal(st.revealed); drawHud();
  const ci = chapterAt(plan.to);
  if (ci > (st.chapterSeen ?? 0)) {
    st.chapterSeen = ci;
    const rk = REGIONS[ci].key;
    if (rk === 'mine' && !st.cine?.mine) { st.cine = { ...st.cine, mine: true }; await showFilm(2, { pid, cineArgs: [{}] }); }
    else if (rk !== 'mine' && filmForRegion(rk) && !st.cine?.[rk]) { st.cine = { ...st.cine, [rk]: true }; await showFilm(filmForRegion(rk), { pid }); }
    await sharedStory(REGIONS[ci][lang].name, REGIONS[ci][lang].text);
  }
  if (plan.path.length) await landOn(pid, typeAt(plan.to));
  endTurn();
}
async function endTurn() {
  turnBusy = false;
  // Nobody holds the ring and every living companion stands at the Mountain: the ring can no longer come back.
  if (!st.over && st.ring.holder == null && st.players.every((q) => q.fallen || q.pos === LAST)) st.over = { lose: true };
  if (st.over?.all) msg(T.allFallen);
  drawHud();
  if (st.over) return gameOver();
  R.nextTurn(st);
  if (st.combat && !st.players[st.turn].fallen) RPG.regenTurn(st.players[st.turn]);
  world.setActive(st.turn); drawHud(); enableRoll(true); saveGame();
}
async function showDie(n) {
  if (isHost()) net.room.broadcast({ t: 'die', n });
  const d = $('#die'); d.classList.add('spin'); world.sound.flap({ size: 0.3, up: true }); world.music.dice();
  for (let i = 0; i < 8; i++) { d.textContent = 1 + Math.floor(Math.random() * 8); await wait(55); }
  d.textContent = n; d.classList.remove('spin'); await wait(250);
}
/** Start of turn: the ring-bearer may pass the ring to a companion within 3 spaces. Keeping it is the default. */
async function askRingPass(pid) {
  if (st.ring.holder !== pid) return;
  const cands = R.ringCandidates(st, pid).filter((c) => c !== pid && !st.players[c].fallen);
  if (!cands.length) return;
  const i = await choice(T.ringAsk, [T.ringKeep, ...cands.map((c) => st.players[c].name)], { actor: pid, fallback: 0 });
  if (i > 0 && cands[i - 1] != null) { const to = cands[i - 1]; R.passRing(st, pid, to); syncRing(); msg(T.ringPassed(st.players[pid].name, st.players[to].name)); }
}
/** The fork: the player picks a lane. The camera frames the whole fork first. */
async function chooseLane(pid, need) {
  const sealed = R.sealedChoice(st, need.nodeId); if (sealed) { msg(T.sealed); return sealed; }
  const fork = forkAt(need.nodeId) || null;
  const opts = (fork && fork.options) || [];
  if (!opts.length) return need.options[0];
  world.focusFork?.(fork.id);
  // Hint line: danger tag · the branch's own note (autoplay.js reads the tag from this line).
  // AFK for a minute: a random lane that is not deadly, from the game's own generator (not the dice stream)
  const auto = autoLane(opts.map((l) => l.kind), rngFrom(st.boardSeed ?? 1, 8000 + pid * 97 + need.nodeId * 13 + (st.round | 0))());
  const i = await choice(T.forkTitle, opts.map((l) => l[lang].name), { actor: pid, auto, fallback: Math.max(0, opts.reduce((best, l, k) => (l.kind !== 'deadly' && (best < 0 || l.len < opts[best].len) ? k : best), -1)),   // the shortest road that is not deadly (a long safe-looking road may fold back)
     hints: opts.map((l) => laneHint(l.kind, l[lang].hint)) });   // no length: a long road that folds back must not be guessable
  return opts[i]?.key ?? opts[0].key;
}

// ---------------------------------------------------------------- events ----------------------------------------
// ---- encounters (bestiary.js): the monster or boss of the current event, its effect on each answer ------------------
// `enc` is set by landOn for the event being played; the event functions read it (null on other spaces).
let enc = null, curMods = null, pendingExtra = 0;
const pendingMoves = [];   // relocations already applied to the state (swap, pull): animated after the panel closes
const LOCAL = {
  vi: { randomSeed: 'ngẫu nhiên', seedLabel: 'Mã ván', regions: 'Số vùng', seedHint: '', lastSeed: 'Ván gần nhất',
    seedLine: (s, n) => `Mã ván ${s} · ${n} vùng`, ambush: 'Phục kích: thêm một câu khó.' },
  en: { randomSeed: 'random', seedLabel: 'Game seed', regions: 'Regions', seedHint: '', lastSeed: 'Last game',
    seedLine: (s, n) => `Seed ${s} · ${n} regions`, ambush: 'Ambush: one more hard question.' },
};
const L = (k) => LOCAL[lang === 'en' ? 'en' : 'vi'][k];
/** First sentence of a text (the rest is detail the page does not need). Keeps the whole text when the first part is very short. */
function firstSentence(t) {
  const s = String(t ?? '').trim(), m = s.match(/^(.+?[.!?…])(?:\s|$)/);
  if (!m) return s;
  const second = s.slice(m[0].length).match(/^(.+?[.!?…])(?:\s|$)/);
  return m[1].length < 24 && second ? m[1] + ' ' + second[1] : m[1];
}
/** Fork hint: the lane's danger word, then the board's own note without its repeated leading label ("Có hại: bẫy" -> "Có hại · bẫy"). */
function laneHint(kind, note) {
  const tag = T.forkTag[kind] || '', n = String(note || '').trim();
  if (!n) return tag;
  if (tag && n.toLowerCase().startsWith(tag.toLowerCase())) return n;
  return [tag, n.replace(/^[^:]{1,14}:\s*/, '')].filter(Boolean).join(' · ');
}
/** Seed from the setup box: a number, any other text (hashed), or empty for a new random seed. */
function seedFrom(text) {
  const t = String(text ?? '').trim();
  if (!t) return (Math.random() * 4294967296) >>> 0 || 1;
  if (/^\d+$/.test(t)) return (+t >>> 0) || 1;
  let x = 2166136261; for (const c of t) x = Math.imul(x ^ c.codePointAt(0), 16777619);
  return (x >>> 0) || 1;
}
/** Guest: the host's board (same regions and layout seed, so the same map). */
let appliedBoardKey = '';
const boardKeyOf = (regions, seed, difficulty) => `${Array.isArray(regions) ? regions.join() : ''}|${seed}|${difficulty}`;
function applyBoard(regions, seed, difficulty) { appliedBoardKey = boardKeyOf(regions, seed, difficulty); R.boardOf({ regions, boardSeed: seed, difficulty }); world?.resetBoard?.(); }
const ROLE_OF = { trial: 'trial', peril: 'peril', trap: 'trap', deadly: 'deadly' };
/** The monster of an event on region ri: trial/peril/trap/deadly -> a roster monster; gate -> the region's boss (fixed
 *  per game by the layout seed); doom -> the last region's boss. Haven, boon and nazgul spaces have none. */
function encounterOf(type, ri) {
  if (ROLE_OF[type]) return pickMonster(st, ri, ROLE_OF[type]);
  if (type === 'gate') { const list = POOLS[REGIONS[ri].biome].bosses, r = rngFrom(st.boardSeed, 900 + ri)(); return list[Math.floor(r * list.length)]; }
  if (type === 'doom') return pickBoss(st);
  return null;
}
const encName = () => (enc && EFFECTS[enc.effect] ? EFFECTS[enc.effect][lang === 'en' ? 'en' : 'vi'] : '');
const encInfo = (m) => {
  const N = NAMES[m.monster] || { vi: m.monster, en: m.monster }, E = EFFECTS[m.effect];
  const intro = (x) => (x === 'en' ? m.introEn : m.introVi);
  return { key: m.monster, vi: N.vi, en: N.en,
    blurb_vi: E ? E.vi : '', blurb_en: E ? E.en : '' };   // the tag keeps the name and the effect's name; the page says the rest
};
/** Quiz tier of an answer -> the effect phase. Every accepted answer (plankton up to krillion) is 'right' for the
 *  monster's effect; only a miss is 'wrong'. Reward and difficulty still follow the tier (OUTCOME, quizMods). */
const phaseOf = (tier) => (tier && tier !== 'miss' ? 'right' : 'wrong');
/** Apply the encounter's effect to one answer. Relocations and team shifts are queued; the returned overrides
 *  (shadow, move: null = normal) are for the caller. */
function encounterFx(pid, tier, { duel = false } = {}) {
  if (!enc) return { shadow: null, move: null, extraQ: 0 };
  const hadRing = st.ring.holder === pid;
  const fx = resolveEffect(st, pid, enc.effect, phaseOf(tier));
  // films of the effects (queued, shown after the panel closed; showFilm limits them: short, one per player and round, 8 a game)
  if (hadRing && st.ring.holder !== pid) queueFilm('ringfall', { who: st.players[pid].name });
  else if (enc.effect === 'shadow_surge' && fx.shadow === 3) queueFilm(14, { pid });
  else if (enc.effect === 'lantern_boon' && fx.moveAdd === 1) queueFilm(15, { pid });
  else if (enc.effect === 'sandglass_rush' && fx.move === -1 && fx.shadow === 2) queueFilm(16, { pid });
  for (const m of fx.moves) if (m.path?.length) pendingMoves.push(m);
  for (const t of fx.teamShifts) { const s = R.planShift(st, t.pid, t.k); if (s.path.length) (st._pendingShift ??= []).push({ pid: t.pid, s }); }
  if (!(duel && enc.effect === 'ambush_chain')) pendingExtra += fx.extraQ || 0;
  syncRing(); drawHud();
  return fx;
}
/** Queue a planned shift of pid by k spaces (no-op for 0 or null). */
function pushShift(pid, k) { if (k) (st._pendingShift ??= []).push({ pid, s: R.planShift(st, pid, k) }); }
const goodShare = (p) => { const n = p.answers.length || 1; return p.answers.filter((a) => Q.TIERS.indexOf(a.tier) >= 3).length / n; };
/** Next quiz prompt. The current encounter's rules (quizMods) set the difficulty: easy takes the question most players
 *  answer well, hard the one they answer least (best of 6 draws). The rules are kept for the next ask(). */
function drawQ(forced = null) {
  const mods = quizMods(st, enc ? enc.effect : null); if (forced) mods.difficulty = forced; curMods = mods;
  let draws = 6;
  if (!mods.difficulty && teamOnline()) { mods.difficulty = 'hard'; draws = TA.hardDraws(partySize()); }   // a party of several minds meets a harder sheet (see tools/sim_team.mjs)
  if (!mods.difficulty) return deck.draw();
  let best = null, bs = 0;
  for (let i = 0; i < draws; i++) { const p = deck.draw(), s = goodShare(p); if (!best || (mods.difficulty === 'easy' ? s > bs : s < bs)) { best = p; bs = s; } }
  return best;
}
function takeMods() { const m = curMods || quizMods(st, enc ? enc.effect : null); curMods = null; return m; }
/** Ambush: one extra hard question after the encounter. A miss adds one Shadow. */
async function extraQuestion(pid) {
  const p = st.players[pid], prompt = drawQ('hard');
  const r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  p.depth += Q.POINTS[r.tier]; p.answers++;
  const bad = r.tier === 'miss', shadow = bad ? ownShadow(pid, r.tier, 1) : 0;
  if (bad) R.addShadow(st, shadow);
  await result(prompt, r, L('ambush') + (bad ? T.shadowUp(shadow) : '')); drawHud();
}
async function landOn(pid, type) {
  const p = st.players[pid];
  if (type === 'path' || type === 'start') return;
  if (type === 'loop') return loopBack(pid);
  const eventRegion = chapterAt(p.pos);
  const card = type === 'trial' ? DANGER[Math.floor(R.rnd(st) * DANGER.length)] : null;
  enc = encounterOf(type, chapterAt(p.pos)); pendingExtra = 0;
  if (window.__game && enc) (window.__game.encounters ??= []).push({ t: type, m: enc.monster, fx: enc.effect, r: REGIONS[chapterAt(p.pos)].key });
  await world.dive(p.pos, { kind: type, sign: card?.sign, color: p.color, race: p.race, monster: enc, info: enc ? encInfo(enc) : null });
  if (type === 'gate' || type === 'doom') world.vfxBoss?.(p.pos);
  if (type === 'gate' && enc?.monster === 'gatelord') await showFilm(20, { pid });   // the film is about the Gate Lord; the other bosses have their fight when they are beaten
  // a boss is introduced to the whole party (a shared page: every machine reads it and presses its own Next); an ordinary monster's page stays with the player it meets
  const bossIntro = enc && (type === 'gate' || type === 'doom');
  const introText = enc ? `${firstSentence(lang === 'en' ? enc.introEn : enc.introVi)}\n\n${encName()}: ${EFFECTS[enc.effect]?.[lang === 'en' ? 'descEn' : 'descVi'] || ''}` : '';
  if (bossIntro) await sharedStory(NAMES[enc.monster]?.[lang === 'en' ? 'en' : 'vi'] ?? enc.monster, introText);
  panelOpen();
  const rpgRewards = [];
  rpgRewardCollector = rpgRewards;
  try {
    // the monster, its name and what its effect does, before the event's own page
    // name, ONE sentence of the intro (the second one repeats the effect line), then the effect and what it does; the badge shows the danger level
    if (enc && !bossIntro) await say(NAMES[enc.monster]?.[lang === 'en' ? 'en' : 'vi'] ?? enc.monster, introText, { actor: pid });
    if (type === 'trial') await trial(pid, card);
    else if (type === 'peril') await peril(pid);
    else if (type === 'trap') await trap(pid);
    else if (type === 'nazgul') await nazgul(pid);
    else if (type === 'haven') {
      R.addShadow(st, -1);
      if (st.combat) RPG.fullHeal(p);
      drawHud(); await say(REGIONS[chapterAt(p.pos)][lang].name, T.haven); world.react(true); await wait(400);
      if (await choice(T.rpgVisitTitle, [T.rpgVisit, T.skip], { actor: pid, fallback: 1 }) === 0) await openRpgShop(pid);
    }
    else if (type === 'boon') await boon(pid);
    else if (type === 'deadly') await deadly(pid);
    else if (type === 'gate') await gate(pid);
    else if (type === 'doom') await doom(pid);
    for (let i = 0; i < pendingExtra && !st.over; i++) await extraQuestion(pid);
  } finally {
    panelClose(); await world.surface(); await flushShifts(); enc = null; pendingExtra = 0;
    if (rpgRewardCollector === rpgRewards) rpgRewardCollector = null;
  }
  if (rpgRewards.length) addRpgRewards(type, rpgRewards, eventRegion);
  // paper cutscenes queued by this space (ring fell, a sacrifice): shown on the board, after the panel closed
  for (const [qid, o] of pendingCine.splice(0)) {
    const fid = FILM_QUEUE[qid] ?? qid;
    if (st.over && !o.end) continue;   // a game that ended meanwhile shows only its end films
    await showFilm(fid, { ...o, cineArgs: [o, {}] });
  }
}
const pendingCine = [];
/** A loop space (board.js): the long road folds back. R.applyMove already put the pawn on its target fork (st._loop); tell it and hop home. */
async function loopBack(pid) {
  const p = st.players[pid], L = st._loop; st._loop = null;
  if (!L || L.pid !== pid) return;
  await world.loopBack(pid, L.from, L.to);   // clouds whirl, the pawn flies back along the return road and lands on the fork
  world.reveal(st.revealed); drawHud();
  panelOpen();
  try { await say(TEXT[lang].loopTitle, TEXT[lang].loop(p.name), { actor: pid }); } finally { panelClose(); }
}

const MG_ICON = { action: '⚔', puzzle: '❖', logic: '◈', word: '✎', duel: '⚖' };
const mgDifficulty = () => (st?.difficulty === 1 ? 'easy' : st?.difficulty === 3 ? 'hard' : 'normal');
// v9 event modes. Every roll below comes from rngFrom(boardSeed, salt), never from R.rnd(st): whether a space offers a
// choice, which minigame it shows and the game's own seed must not move the dice sequence (review finding 6).
// The salt is built from the player, the space, the round and a minigame counter, so a replay of the same turn gives the same draw.
const EVENT_KIND = { trial: 1, peril: 2, trap: 3, gate: 4, boon: 5 };
function eventSalt(pid, kind) {
  const p = st.players[pid];
  return ((p.pos * 131 + (st.round || 1) * 17 + pid * 7 + (st.mgCount || 0) * 3 + (EVENT_KIND[kind] || 0)) | 0);
}
const eventRng = (pid, kind, base) => rngFrom((st.boardSeed ?? 1) >>> 0, base + eventSalt(pid, kind));
/** Which of the three ways an event goes: only the question (30%), only a minigame (50%) or the player picks (20%). */
function eventMode(pid, kind) { const r = eventRng(pid, kind, 4000)(); return r < 0.3 ? 'quiz' : r < 0.8 ? 'game' : 'choice'; }
const pickGame = (pid, kind) => pickMinigame(eventRng(pid, kind, 5000), kind, st.mgPlayed || []);
/** Decide the mode once for this event. The minigame is only picked when the game branch can run (forced or offered). */
function eventPlan(pid, kind) {
  const mode = eventMode(pid, kind);
  return { mode, kind, mg: mode === 'quiz' ? null : pickGame(pid, kind) };
}
/** True when the minigame runs. A forced mode goes straight on; only the 'choice' mode shows the two buttons. */
async function eventUseGame(pid, plan, title, hints) {
  let useGame;
  if (plan.mode === 'choice') {
    const i = await choice(title, [T.chooseQuiz, T.chooseMinigame(plan.mg.title[lang])], { actor: pid, fallback: 0, hints });
    useGame = i === 1;
  } else {
    useGame = plan.mode === 'game';
  }
  const mix = window.__metrics?.mix;
  if (mix) mix[useGame ? 'game' : 'quiz']++;
  return useGame;   // a forced mode goes straight to the question or the trial (the trial page shows its own name)
}

async function runMinigameTrial(pid, role, difficulty = mgDifficulty(), prePicked = null) {
  const p = st.players[pid];
  const g = prePicked || pickGame(pid, role);
  st.mgPlayed = [...(st.mgPlayed || []), g.id].slice(-6);
  const seed = (eventRng(pid, role, 6000)() * 0xffffffff) >>> 0;
  st.mgCount = (st.mgCount || 0) + 1;
  const progress = chapterAt(p.pos) / Math.max(1, st.regions.length - 1);
  const { edge, ...perk } = perkFrom(RPG.derived(p), Combat.expectedPower(progress));
  world.vfxSigil?.(p.pos);
  const raw = await ui('minigame', { gameId: g.id, seed, lang, difficulty, perk }, pid);
  const res = validateMinigameResult(raw);
  const powerEdge = ['schooler', 'rare'].includes(res.tier) && eventRng(pid, role, 7000)() < edge;
  if (powerEdge) res.tier = liftTier(res.tier);
  countTier(res.tier);
  if (res.tier === 'krillion' || res.tier === 'deep') world.vfxCelebrate?.(p.pos);
  else if (res.tier === 'rare') world.vfxBurst?.(p.pos);
  return { tier: res.tier, score: res.score, summary: res.summary, game: g, powerEdge };
}
const mgInputText = (mgRes) => (mgRes.summary ? `${mgRes.game.title[lang]} · ${mgRes.summary}` : mgRes.game.title[lang]);

const dangerTitle = (card) => card[lang];
async function runDuel(pid, role, monster, { prompt = null, plan = null, title = '', hints = null, elite = false } = {}) {
  const p = st.players[pid];
  const monsterName = NAMES[monster?.monster] || { vi: monster?.monster || '', en: monster?.monster || '' };
  const effectName = monster?.effect ? EFFECTS[monster.effect] : null;
  const mon = Combat.monsterFor(st, pid, {
    role,
    region: REGIONS[chapterAt(p.pos)].key,
    regions: st.regions.length,
    monster,
    effect: monster?.effect,
    salt: `${st.round}:${p.pos}`,
    elite,
  });
  const match = Combat.preview(st, pid, mon);
  const introChoice = await ui('duelIntro', {
    pid, ring: match.ring,
    mon: { ...monsterName, key: monster?.monster, effectName: effectName ? { vi: effectName.vi, en: effectName.en } : null,
      effectDesc: effectName ? { vi: effectName.descVi, en: effectName.descEn } : null },
    blurb: { vi: firstSentence(monster?.introVi || ''), en: firstSentence(monster?.introEn || '') },
    P: match.P, MP: match.MP, verdict: match.verdict, canRetreat: match.canRetreat,
    elite: !!mon.elite,
  }, pid);
  if (introChoice === 1 && match.canRetreat) {
    RPG.ensureRpg(p);
    p.rpg.gold = Math.floor(p.rpg.gold * 0.9);
    pushShift(pid, -2);
    if (window.__metrics) window.__metrics.retreats++;
    drawHud();
    return { retreated: true };
  }
  const duel = Combat.duelStart(st, pid, mon);
  const useGame = plan ? await eventUseGame(pid, plan, title, hints) : false;
  let first = true, lastPrompt = prompt, lastRes = null, roundResult = null, hadPowerEdge = false;
  while (!duel.done) {
    const weaponInst = p.rpg?.equip?.weapon;
    const weapon = weaponInst ? ITEM_BY_KEY.get(weaponInst.key) : null;
    const trait = Combat.traitOf(p);
    const stanceIndex = await ui('duelStance', {
      pid,
      round: duel.round + 1,
      maxRounds: duel.mon.maxRounds,
      nerve: duel.mon.gan,
      ganMax: duel.mon.ganMax,
      hp: RPG.hpOf(p),
      hpMax: (duel.hpMax = RPG.derived(p).maxHp),   // an item or a level-up between rounds can change it
      weapon: weapon ? {
        name: weapon.name,
        trait: trait ? { name: { vi: trait.vi, en: trait.en }, desc: trait.desc } : null,
      } : null,
      stances: Combat.STANCES,
    }, pid);
    const stance = ['strike', 'steady', 'guard'][stanceIndex] || 'steady';
    let tier, answerPrompt = null, answer, powerEdge = false;
    if (first && useGame) {
      const mgRes = await runMinigameTrial(pid, role, mgDifficulty(), plan.mg);
      tier = mgRes.tier;
      powerEdge = mgRes.powerEdge;
      hadPowerEdge ||= powerEdge;
      answer = { tier, input: mgInputText(mgRes) };
    } else {
      answerPrompt = first && prompt ? prompt : drawQ();
      answer = await ask(answerPrompt, pid, { title: T.youAnswer(p.name) });
      tier = answer.tier;
    }
    first = false;
    lastPrompt = answerPrompt;
    if (powerEdge) answer.powerEdge = true;
    lastRes = answer;
    p.depth += Q.POINTS[tier] || 0;
    p.answers++;
    roundResult = Combat.duelRound(st, duel, { tier, stance });
    world.react(tier !== 'miss');
    await ui('duelRound', {
      dealt: roundResult.dealt,
      taken: roundResult.taken,
      crit: roundResult.crit,
      dodged: roundResult.dodged,
      text: roundResult.text,
      nerve: duel.mon.gan,
      ganMax: duel.mon.ganMax,
      hp: RPG.hpOf(p),
      hpMax: duel.hpMax,
    }, pid);
    drawHud();
  }
  const finished = Combat.duelFinish(st, duel);
  if (window.__metrics) {
    window.__metrics.duels++;
    window.__metrics[finished.result === 'win' ? 'duelWins' : 'duelLosses']++;
    window.__metrics.hpLost += finished.hpLost;
  }
  drawHud();
  return {
    ...finished,
    tier: finished.result === 'win' ? finished.bestTier : 'miss',
    lastPrompt,
    lastRes,
    powerEdge: hadPowerEdge,
    reward: {
      ratio: finished.ratio,
      overkill: finished.overkill,
      flawless: finished.flawless,
      lost: finished.result !== 'win',
      elite: !!mon.elite,
    },
  };
}

async function deadlyDuel(pid) {
  const p = st.players[pid];
  await say(T.deadlyTitle, T.deadlyQ, { actor: pid });
  const duel = await runDuel(pid, 'deadly', enc);
  const tier = duel.tier, won = duel.result === 'win';
  const res = { tier, input: duel.lastRes?.input || '' };
  queueRpgReward(pid, tier, null, duel.reward);
  const fx = encounterFx(pid, tier, { duel: true });
  if (fx.shadow != null) R.addShadow(st, guardShadow(pid, fx.shadow, `${st.round}:${p.pos}:${tier}:effect`));
  if (won) {
    pushShift(pid, fx.move);
    await result(duel.lastPrompt, res, T.deadlyPass);
    return;
  }
  if (p.race === 'dwarf' && !p.stone) {
    p.stone = true;
    const shadow = ownShadow(pid, 'miss', 1);
    R.addShadow(st, shadow);
    await result(duel.lastPrompt, res, T.deadlyStone(p.name, shadow));
    drawHud();
    return;
  }
  if (p.relics && await choice(T.relic(p.relics), [T.deadlyUseRelic, T.skip], { actor: pid, fallback: 1, auto: 0 }) === 0) {
    p.relics--;
    msg(T.deadlySaved(p.name));
    await result(duel.lastPrompt, res, T.deadlySaved(p.name));
    return;
  }
  if (st.ring.holder === pid) queueFilm('ringfall', { who: p.name });
  R.fallPlayer(st, pid); world.markFallen(pid); syncRing();
  msg(T.fallenMsg(p.name));
  await result(duel.lastPrompt, res, T.deadlyFall(p.name));
  drawHud();
}

async function gateDuel(pid, plan) {
  const p = st.players[pid];
  const duel = await runDuel(pid, 'gate', enc, { plan, title: T.gateDare });
  const tier = duel.tier, won = duel.result === 'win';
  const res = { tier, input: duel.lastRes?.input || '', powerEdge: duel.powerEdge };
  queueRpgReward(pid, tier, null, duel.reward);
  const fx = encounterFx(pid, tier, { duel: true });
  if (fx.shadow != null) R.addShadow(st, guardShadow(pid, fx.shadow, `${st.round}:${p.pos}:${tier}:effect`));
  if (won) {
    p.relics++;
    const film = enc && bossWinFilm(enc.monster);
    if (film) queueFilm(film, { pid });
    const to = nextOf(p.pos)[0];
    if (to != null) { await world.movePawn(pid, [to], st.players.length); R.applyMove(st, pid, to); }
    await result(duel.lastPrompt, res, T.gatePass);
    drawHud();
    return;
  }
  const shadow = ownShadow(pid, 'miss', 2);
  R.addShadow(st, shadow);
  const chain = NODES[p.pos].chain;
  const forkNode = chain.length ? chain[chain.length - 1][0] : null;
  if (forkNode != null) {
    const back = []; let cur = p.pos, ok = true;
    while (cur !== forkNode) { const pv = prevOf(cur)[0]; if (pv == null) { ok = false; break; } cur = pv; back.push(cur); }
    if (ok && back.length) { await world.movePawn(pid, back, st.players.length); R.applyMove(st, pid, forkNode); }
  }
  await result(duel.lastPrompt, res, T.gateFail(shadow));
  drawHud();
}

async function doomDuel(pid) {
  const p = st.players[pid];
  await say(REGIONS[REGIONS.length - 1][lang].name, T.doomQuiz, { actor: pid });
  const duel = await runDuel(pid, 'doom', enc);
  const tier = duel.tier, won = duel.result === 'win';
  const res = { tier, input: duel.lastRes?.input || '' };
  queueRpgReward(pid, tier, null, duel.reward);
  const fx = encounterFx(pid, tier, { duel: true });
  if (fx.shadow != null) R.addShadow(st, guardShadow(pid, fx.shadow, `${st.round}:${p.pos}:${tier}:effect`));
  if (won) {
    await result(duel.lastPrompt, res, T.tierNote[tier]);
    await choice(T.title, [T.shout], { big: true, actor: pid });
    const film = enc && bossWinFilm(enc.monster);
    if (film) { (st.film ??= {}).bossDoom = true; queueFilm(film, { pid, end: true }); }
    st.over = { win: true, pid }; world.sound.flap({ size: 1, up: true }); return;
  }
  const shadow = ownShadow(pid, 'miss', 1);
  await result(duel.lastPrompt, res, T.doomFail + ' ' + T.move(-3) + T.shadowUp(shadow));
  st._pendingShift = [{ pid, s: R.planShift(st, pid, -3) }];
  R.addShadow(st, shadow);
  drawHud();
}

async function trial(pid, card) {
  const p = st.players[pid];
  const elite = !!st.combat && eventRng(pid, 'trial', 8000)() < 0.18;
  const eliteName = NAMES[enc?.monster]?.[lang === 'en' ? 'en' : 'vi'] ?? enc?.monster ?? '';
  if (elite && await choice(T.eliteTitle(eliteName), [T.eliteChallenge, T.eliteAvoid], { actor: pid, fallback: 1 }) !== 0) return;
  const plan = eventPlan(pid, 'trial');
  await say(dangerTitle(card), '', { badge: `${'◆'.repeat(card.n)}`, actor: pid });
  if (st.combat) {
    const duel = await runDuel(pid, 'trial', enc, { plan, title: dangerTitle(card), hints: null, elite });
    if (duel.retreated) return;
    const res = { tier: duel.tier, input: duel.lastRes?.input || '', powerEdge: duel.powerEdge };
    const cancel = duel.result === 'lose' && liveCount() > 1 && !duel.lastRes?.team
      ? await rescue(duel.lastPrompt || drawQ(), pid, [duel.lastRes?.input || ''])   // the last round may have been a minigame (no prompt)
      : false;
    world.react(duel.result === 'win');
    await applyOutcome(pid, res, card.n, { cancel, prompt: duel.lastPrompt, count: false, forceFx: true });
    queueRpgReward(pid, duel.tier, null, duel.reward);
    return;
  }
  if (await eventUseGame(pid, plan, dangerTitle(card), null)) {
    const mgRes = await runMinigameTrial(pid, 'trial', mgDifficulty(), plan.mg);
    const res = { tier: mgRes.tier, input: mgInputText(mgRes), powerEdge: mgRes.powerEdge };
    world.react(Q.TIERS.indexOf(res.tier) >= 3);
    await applyOutcome(pid, res, card.n, { cancel: false, prompt: null });
    queueRpgReward(pid, res.tier, res.team?.rows);
    return;
  }
  const prompt = drawQ();
  let res = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  world.react(Q.TIERS.indexOf(res.tier) >= 3);
  let cancel = false;
  if (res.tier === 'miss' && liveCount() > 1 && !res.team) cancel = await rescue(prompt, pid, [res.input]);   // a party phase already had everybody's answer
  await applyOutcome(pid, res, card.n, { cancel, prompt });
  queueRpgReward(pid, res.tier, res.team?.rows);
}
const liveCount = () => st.players.filter((q) => !q.fallen).length;
async function applyOutcome(pid, res, n, { cancel = false, prompt, quiet = false, count = true, forceFx = false } = {}) {
  const p = st.players[pid], o = R.OUTCOME[res.tier];
  let move = o.move(n), shadow;
  if (enc && (!cancel || forceFx)) {
    const fx = encounterFx(pid, res.tier, { duel: forceFx });
    shadow = fx.shadow != null ? fx.shadow : ownShadowBase(pid, res.tier, o.shadow);
    if (fx.move != null) move = fx.move; move += fx.moveAdd || 0;
  } else shadow = ownShadowBase(pid, res.tier, o.shadow);
  if (res.tier === 'miss' && !cancel && p.relics) { if (await choice(T.relic(p.relics), [T.useRelic, T.skip], { actor: pid, fallback: 1 }) === 0) { p.relics--; cancel = true; msg(T.relicUsed); } }
  if (cancel) { move = 0; shadow = 0; }
  else shadow = guardShadow(pid, shadow, `${st.round}:${p.pos}:${res.tier}:outcome`);
  const pts = Q.POINTS[res.tier]; if (count) { p.depth += pts; p.answers++; } if (o.relic) p.relics++;
  const effect = T.move(move) + T.shadowUp(shadow);
  if (!quiet) await result(prompt, res, effect);
  if (move) { st._pendingShift = st._pendingShift || []; st._pendingShift.push({ pid, s: R.planShift(st, pid, move) }); }
  R.addShadow(st, shadow); drawHud();
  msg(`${p.name}: ${T.tierName[res.tier]} · ${effect}`);
}
async function flushShifts() {
  for (const m of pendingMoves.splice(0)) { await world.movePawn(m.pid, m.path, st.players.length); pickRing(m.pid, m.path); }
  for (const { pid, s } of st._pendingShift || []) {
    if (!s.path.length) continue;
    await world.movePawn(pid, s.path, st.players.length); R.applyMove(st, pid, s.to); pickRing(pid, s.path);
  }
  st._pendingShift = []; world.reveal(st.revealed); drawHud();
}
async function rescue(prompt, pid, used) {
  await say(T.rescue(st.players[pid].name), '', {});
  for (const q of st.players) {
    if (q.id === pid || q.fallen) continue;
    const r = await ask(prompt, q.id, { title: T.rescuer(q.name), exclude: used, allowSkip: true });
    if (r.skipped) continue; used.push(r.input);
    if (Q.TIERS.indexOf(r.tier) >= 3) { q.depth += Q.POINTS[r.tier]; msg(T.rescued(q.name)); await say(T.rescued(q.name), ''); world.react(true); return true; }
  }
  msg(T.noRescue); return false;
}
async function peril(pid) {
  const p = st.players[pid];
  const evTitle = T.perilTitle;
  const plan = eventPlan(pid, 'peril');
  if (await eventUseGame(pid, plan, evTitle, [T.peril])) {
    const mgRes = await runMinigameTrial(pid, 'peril', mgDifficulty(), plan.mg);
    const r = { tier: mgRes.tier, input: mgInputText(mgRes), powerEdge: mgRes.powerEdge };
    const good = r.tier !== 'miss';
    world.react(good);
    p.depth += Q.POINTS[r.tier]; p.answers++;
    const fx = enc ? encounterFx(pid, r.tier) : null; pushShift(pid, fx?.move);
    const sh = fx?.shadow != null ? guardShadow(pid, fx.shadow, `${st.round}:${p.pos}:${r.tier}:effect`) : ownShadow(pid, r.tier, good ? 0 : 1);
    if (good) pushShift(pid, 2);
    R.addShadow(st, sh);
    await result(null, r, good ? T.perilAll + ' · ' + T.move(2) : T.perilSome(1, sh) + T.shadowUp(sh), { actor: pid });
    queueRpgReward(pid, r.tier);
    drawHud();
    return;
  }
  const prompt = drawQ(); await say(evTitle, T.peril);
  const used = [], fails = [];
  let shadowTotal = 0;
  const settle = (q, tier, reward = true) => {   // one player's answer: depth, the monster's effect, the Shadow of a miss
    q.depth += Q.POINTS[tier]; q.answers++;
    const fx = enc ? encounterFx(q.id, tier) : null; pushShift(q.id, fx?.move);
    const sh = fx?.shadow != null ? guardShadow(q.id, fx.shadow, `${st.round}:${q.pos}:${tier}:effect`) : ownShadow(q.id, tier, tier === 'miss' ? 1 : 0); shadowTotal += sh;
    if (tier === 'miss') fails.push(q);
    if (reward) queueRpgReward(q.id, tier);
    return sh;
  };
  if (teamOnline()) {
    // everybody answers at the same time; the same answer twice counts once, the later player's copy is a miss (they had to find another one)
    const tr = await askTeam(prompt, pid, { perPid: true });
    for (const row of tr.team?.rows || []) settle(st.players[row.pid], row.tierEff, false);
    if (tr.team?.rows?.length) queueRpgReward(pid, tr.tier, tr.team.rows);
  } else {
    // Only the living answer; the one who landed starts.
    const live = st.players.filter((q) => !q.fallen), at = Math.max(0, live.findIndex((q) => q.id === pid));
    const order = live.map((_, k) => live[(at + k) % live.length]);
    for (const q of order) {
      const r = await askOne(prompt, q.id, { title: T.youAnswer(q.name), exclude: used }); used.push(r.input);
      const sh = settle(q, r.tier);
      await result(prompt, r, r.tier === 'miss' ? T.shadowUp(sh).replace(' · ', '') : '', { short: true, actor: q.id });
    }
  }
  world.react(!fails.length);
  if (!fails.length) { const s = R.planShift(st, pid, 2); st._pendingShift = st._pendingShift || []; st._pendingShift.push({ pid, s }); }
  R.addShadow(st, shadowTotal);
  await say(fails.length ? T.perilSome(fails.length, shadowTotal) : T.perilAll, fails.length ? '' : T.move(2)); drawHud();
}
async function trap(pid) {
  const p = st.players[pid];
  if (st.combat && eventRng(pid, 'trap', 9000)() < Math.min(0.25, Number(RPG.derived(p).dodge) || 0)) {
    world.react(true);
    msg(T.trapEscape);
    return;
  }
  const evTitle = T.trapTitle;
  const plan = eventPlan(pid, 'trap');
  let prompt = null, r, good;
  if (await eventUseGame(pid, plan, evTitle, [T.trapQuiz])) {
    const mgRes = await runMinigameTrial(pid, 'trap', mgDifficulty(), plan.mg);
    r = { tier: mgRes.tier, input: mgInputText(mgRes), powerEdge: mgRes.powerEdge };
    good = r.tier !== 'miss';
  } else {
    await say(evTitle, T.trapQuiz, { actor: pid });
    prompt = drawQ(); r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
    good = Q.TIERS.indexOf(r.tier) >= 3;
  }
  world.react(good);
  p.depth += Q.POINTS[r.tier]; p.answers++;
  const fox = !good && p.effect === 'trapImmune';   // Brokentail Foxkin: a trap never keeps them back a turn
  if (!good && !fox) p.trapped = 1;
  if (fox) queueFilm(18, { pid });
  const fx = enc ? encounterFx(pid, r.tier) : null; pushShift(pid, fx?.move);
  const sh = fx?.shadow != null ? guardShadow(pid, fx.shadow, `${st.round}:${p.pos}:${r.tier}:effect`) : ownShadow(pid, r.tier, r.tier === 'miss' ? 1 : 0); R.addShadow(st, sh);
  queueRpgReward(pid, r.tier);
  await result(prompt, r, good ? T.trapEscape : fox ? T.trapImmune : T.trapCaught + (r.tier === 'miss' ? T.shadowUp(sh) : '')); drawHud();
}
async function nazgul(pid) {
  const p = st.players[pid]; await say(REGIONS[chapterAt(p.pos)][lang].name, T.nazgulQuiz);
  const prompt = drawQ(); const r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  const good = Q.TIERS.indexOf(r.tier) >= 3; world.react(good);
  p.depth += Q.POINTS[r.tier]; p.answers++;
  let text;
  if (good) {
    const t = R.riderTarget(st, pid);
    if (t !== pid && !st.players[t].fallen && st.players[t].pos !== LAST) { const tile = R.placeRider(st, t); world.placeRider(t, tile); text = T.nazgulSend(st.players[t].name); }
    else text = T.nazgulGone;
  } else if (p.effect === 'riderImmune') { text = T.nazgulGlide; queueFilm(19, { pid }); }   // Ravenkin: the rider never blocks this pawn
  else { const tile = R.placeRider(st, pid); world.placeRider(pid, tile); text = T.nazgulBlock; if (r.tier === 'miss') { const sh = ownShadow(pid, r.tier, 1); R.addShadow(st, sh); text += T.shadowUp(sh); } }
  await result(prompt, r, text); drawHud();
}
/** Boon space: choose classic boon pick or play a papercraft minigame for boon + depth points. */
async function boon(pid) {
  const p = st.players[pid];
  const mg = pickGame(pid, 'boon');
  const mode = await choice(T.boonTitle, [T.chooseBoon, T.chooseMinigame(mg.title[lang])], { actor: pid, fallback: 0 });
  if (mode === 1) {
    const mgRes = await runMinigameTrial(pid, 'boon', mgDifficulty(), mg);
    const r = { tier: mgRes.tier, input: mgInputText(mgRes), powerEdge: mgRes.powerEdge };
    const good = r.tier !== 'miss';
    world.react(good);
    p.depth += Q.POINTS[r.tier]; p.answers++;
    if (!good) { await result(null, r, T.boonMgMiss, { actor: pid }); drawHud(); return; }
    if (r.tier === 'krillion') p.relics++;
    await result(null, r, T.tierNote[r.tier], { actor: pid });
  }
  const drop = Math.floor(R.rnd(st) * 3), kinds = ['move', 'shadow', 'relic'].filter((_, i) => i !== drop);
  const label = { move: T.boonMove, shadow: T.boonShadow, relic: T.boonRelic };
  const i = await choice(T.boonTitle, kinds.map((k) => label[k]), { actor: pid, fallback: 0, auto: Math.max(0, kinds.indexOf('shadow')) });   // AFK: less Shadow for everybody
  const k = kinds[i] ?? kinds[0];
  if (k === 'move') { st._pendingShift = st._pendingShift || []; st._pendingShift.push({ pid, s: R.planShift(st, pid, 2) }); }
  else if (k === 'shadow') R.addShadow(st, -1);
  else p.relics++;
  msg(`${p.name}: ${label[k]}`); drawHud();
}
/** Deadly space: one hard question (Rare or better). A miss is a fall, unless a relic or stone skin saves the player. */
async function deadly(pid) {
  const p = st.players[pid];
  if (st.combat) return deadlyDuel(pid);
  await say(T.deadlyTitle, T.deadlyQ, { actor: pid });
  const prompt = drawQ(); const r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  const pass = Q.TIERS.indexOf(r.tier) >= 4; world.react(pass);
  p.depth += Q.POINTS[r.tier]; p.answers++;
  queueRpgReward(pid, r.tier);
  const fx = encounterFx(pid, r.tier); if (fx.shadow != null) R.addShadow(st, guardShadow(pid, fx.shadow, `${st.round}:${p.pos}:${r.tier}:effect`)); if (pass) pushShift(pid, fx.move);
  if (pass) { await result(prompt, r, T.deadlyPass); return; }
  if (p.race === 'dwarf' && !p.stone) { p.stone = true; const shadow = ownShadow(pid, r.tier, 1); R.addShadow(st, shadow); await result(prompt, r, T.deadlyStone(p.name, shadow)); drawHud(); return; }
  if (p.relics && await choice(T.relic(p.relics), [T.deadlyUseRelic, T.skip], { actor: pid, fallback: 1, auto: 0 }) === 0) { p.relics--; msg(T.deadlySaved(p.name)); await result(prompt, r, T.deadlySaved(p.name)); return; }
  if (st.ring.holder === pid) queueFilm('ringfall', { who: p.name });
  R.fallPlayer(st, pid); world.markFallen(pid); syncRing();
  msg(T.fallenMsg(p.name)); await result(prompt, r, T.deadlyFall(p.name)); drawHud();
}
/** Sacrifice Gate (last space of a Deadly lane). Hold the gate: this one falls, the others jump to the far side.
 *  Or dare one question: Rare or better passes with a relic, a miss sends the player back to the fork. */
async function gate(pid) {
  const p = st.players[pid];
  const i = await choice(T.gateTitle, [T.gateStay, T.gateDare], { actor: pid, fallback: 1, hints: [T.gateStayHint, T.gateDareHint] });   // the rule sits under the two buttons, no page of its own
  if (i === 0) {
    queueRpgReward(pid, 'miss');
    const g = R.gateSacrifice(st, pid);
    queueFilm('sacrifice', { who: p.name });
    if (!p.fallen) R.fallPlayer(st, pid);
    world.markFallen(pid); syncRing();
    for (const m of g.moves || []) {
      if (m.path?.length) await world.movePawn(m.pid, m.path, st.players.length);
      if (st.players[m.pid].pos !== m.to) R.applyMove(st, m.pid, m.to);
    }
    msg(T.fallenMsg(p.name)); drawHud();
    await say(T.gateTitle, T.gateSent(p.name) + ' ' + T.gateRest);
    return;
  }
  const plan = eventPlan(pid, 'gate');
  if (st.combat) return gateDuel(pid, plan);
  let prompt = null, r;
  if (await eventUseGame(pid, plan, T.gateDare, null)) {
    const mgRes = await runMinigameTrial(pid, 'gate', st.difficulty === 1 ? 'normal' : 'hard', plan.mg);
    r = { tier: mgRes.tier, input: mgInputText(mgRes), powerEdge: mgRes.powerEdge };
  } else {
    prompt = drawQ(); r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  }
  const pass = Q.TIERS.indexOf(r.tier) >= 4; world.react(pass);
  p.depth += Q.POINTS[r.tier]; p.answers++;
  queueRpgReward(pid, r.tier);
  const fxg = encounterFx(pid, r.tier); if (fxg.shadow != null) R.addShadow(st, guardShadow(pid, fxg.shadow, `${st.round}:${p.pos}:${r.tier}:effect`));
  if (pass) {
    p.relics++;
    const won = enc && bossWinFilm(enc.monster); if (won) queueFilm(won, { pid });   // the boss is beaten: its fight plays once the page is closed
    const to = nextOf(p.pos)[0];
    if (to != null) { await world.movePawn(pid, [to], st.players.length); R.applyMove(st, pid, to); }
    await result(prompt, r, T.gatePass); drawHud(); return;
  }
  const shadow = ownShadow(pid, r.tier, 2); R.addShadow(st, shadow);
  // Step back to the fork that owns this gate, walking prevOf along the node's chain (the last fork on it).
  const chain = NODES[p.pos].chain;
  const forkNode = chain.length ? chain[chain.length - 1][0] : null;
  if (forkNode != null) {
    const back = []; let cur = p.pos, ok = true;
    while (cur !== forkNode) { const pv = prevOf(cur)[0]; if (pv == null) { ok = false; break; } cur = pv; back.push(cur); }
    if (ok && back.length) { await world.movePawn(pid, back, st.players.length); R.applyMove(st, pid, forkNode); }
  }
  await result(prompt, r, T.gateFail(shadow)); drawHud();
}
async function doom(pid) {
  const p = st.players[pid];
  if (st.ring.holder !== pid) { await say(T.doomWaitTitle, T.doomWait(p.name), { actor: pid }); return; }
  if (st.combat) return doomDuel(pid);
  await say(REGIONS[REGIONS.length - 1][lang].name, T.doomQuiz, { actor: pid });
  const prompt = drawQ(); const r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  const good = Q.TIERS.indexOf(r.tier) >= 3; world.react(good); p.depth += Q.POINTS[r.tier];
  queueRpgReward(pid, r.tier);
  const fxd = encounterFx(pid, r.tier); if (fxd.shadow != null) R.addShadow(st, guardShadow(pid, fxd.shadow, `${st.round}:${p.pos}:${r.tier}:effect`));
  if (good) {
    await result(prompt, r, T.tierNote[r.tier]);
    await choice(T.title, [T.shout], { big: true, actor: pid });
    const won = enc && bossWinFilm(enc.monster); if (won) { (st.film ??= {}).bossDoom = true; queueFilm(won, { pid, end: true }); }   // after the page, before the victory film (gameOver)
    st.over = { win: true, pid }; world.sound.flap({ size: 1, up: true }); return;
  }
  const shadow = ownShadow(pid, r.tier, 1);
  await result(prompt, r, T.doomFail + ' ' + T.move(-3) + T.shadowUp(shadow));
  st._pendingShift = [{ pid, s: R.planShift(st, pid, -3) }]; R.addShadow(st, shadow); drawHud();
}
async function gameOver() {
  if (overShown) return; overShown = true;
  enableRoll(false); store.set('save', null); if (net?.role === 'host') clearRoomSnap();
  const timeout = st.over.reason === 'time';
  if (!params.has('auto') && !(net && net.role === 'guest')) menu?.recordGame({ win: !!st.over.win, reason: st.over.reason, round: st.round, tiers: runStats.tiers, players: st.players.length, diff: st.difficulty, regions: st.regions?.length, used: st.clock?.used });
  window.__game.over = { win: !!st.over.win, reason: st.over.reason || null, scores: st.players.map((q) => q.depth), used: Math.round(st.clock?.used || 0), limit: st.clock?.limit || 0, difficulty: st.difficulty ?? 2 };
  const who = { who: st.players[st.over.pid ?? 0]?.name ?? '' };
  await showFilm(st.over.win ? 5 : 6, { end: true, cineArgs: [who, { reason: st.over.reason }] });   // the end films are always the full cut, on every machine (the end page follows once everybody has seen it)
  if (st.over.win) { world.celebrate(); world.music.win(); const w = st.players[st.over.pid]; await sharedStory(T.win, TEXT[lang].win(w.name) + '\n\n' + scoreLine(), { end: true }); }
  else { world.music.lose(); await sharedStory(timeout ? T.timeOut : T.lose, (timeout ? T.timeOutText : TEXT[lang].lose) + '\n\n' + scoreLine(), { end: true }); }
  if (!params.has('auto')) location.reload();
}
const scoreLine = () => st.players.map((q) => `${q.name}: ${q.depth} m`).join(' · ') + '\n\n' + statLine();
/** End page: time used (of the limit, when there is one) and the difficulty. */
const statLine = () => `${T.usedTime} ${mmss(st.clock?.used || 0)}${st.clock?.limit ? ' / ' + mmss(st.clock.limit) : ''} · ${T.diffNames[(st.difficulty ?? 2) - 1]}`;

// ---------------------------------------------------------------- panel UI --------------------------------------
// Every interactive page is a renderer in UIS. ui(kind, args, actor) shows it to everyone; only the device that owns
// the acting seat gets the live buttons (offline: this device). The host waits for that device's answer.
const panel = () => $('#panel');
// panelWant guards the slide animation: a close that comes before the next frame must win over the open (slow devices).
let panelWant = false;
let activeMgCleanup = null;
let activeCheer = null;   // the floating-cheer layer of the trial on the screen (spectate.js)
function clearMinigame() {
  if (activeMgCleanup) {
    const fn = activeMgCleanup; activeMgCleanup = null;
    try { fn(); } catch {}
  }
  panel()?.classList.remove('mg-wide');
}
/** v10: the bottom sheet (phone, portrait) can fold down to its grip so the 3D stage behind it shows; a new page unfolds it. */
function setGrip(collapsed) { const p = panel(); if (!p) return; p.classList.toggle('collapsed', collapsed); const g = $('#sheetGrip'); if (g) { g.setAttribute('aria-expanded', collapsed ? 'false' : 'true'); g.setAttribute('aria-label', collapsed ? T.gripExpand : T.gripCollapse); } }
function panelOpen(silent) { if (isHost() && !silent) net.room.broadcast({ t: 'panel', open: true }); panelWant = true; panel().hidden = false; requestAnimationFrame(() => { if (panelWant) panel().classList.add('open'); }); }
function panelClose(silent) { if (isHost()) net.page = null; if (isHost() && !silent) net.room.broadcast({ t: 'panel', open: false }); clearMinigame(); setGrip(false); world?.vfxClear?.(); panelWant = false; panel().classList.remove('open'); setTimeout(() => { if (!panelWant) panel().hidden = true; }, 350); }
function fill(...kids) { clearMinigame(); setGrip(false); const b = $('#panelBody'); b.innerHTML = ''; b.append(...kids); dockActions(b); }
/** The one main button (or the Submit/Give-up row) of a page goes into .actbar: on phones CSS sticks it to the bottom of the sheet while the text scrolls; elsewhere the wrapper is display:contents. */
function dockActions(body) {
  const kids = [...body.children], btns = kids.filter((e) => e.tagName === 'BUTTON');
  const main = btns.length === 1 ? (btns[0].classList.contains('big') ? btns[0] : null) : btns.length ? null : kids.find((e) => e.classList.contains('row') && e.querySelector(':scope > button.big'));
  if (!main) return;
  const bar = document.createElement('div'); bar.className = 'actbar'; main.replaceWith(bar); bar.append(main);
}
const waitLine = (o) => (o.live ? '' : h('p', { class: 'small waitline' }, T.waitFor(o.wait == null ? T.hostName : st?.players?.[o.wait]?.name || T.hostName)));
const once = (o) => { let used = false; return (v) => { if (used || !o.live) return; used = true; o.done(v); }; };
// Only the Krillion number stays (credit line of the CC BY dataset); the "estimated rarity" notes of the Vietnamese banks are gone.
const srcLine = (p) => p.source === 'krillion' ? `Krillion Daily Dive #${p.dive}` : '';
const extraLine = (p, src) => ((p.srcs ? p.srcs.includes(src) : p.answers.some((a) => a.src === src)) ? ' · ' + (src === 'youtube' ? T.youtubeExtra : T.geminiExtra) : '');
/** Shows page `kind`. A screen that does not hold the buttons (`o.live` false) is a viewer: `#panel.watching`, and the renderer builds no button.
 *  The renderer may return {mirror(v)}: it shows what the player of that page does ({t:'sel'}, see turnview.js). */
function showPage(kind, args, o) { panel()?.classList.toggle('watching', !o.live); return UIS[kind](args, o); }
/** One hint piece (teamask.js makeShards) as a card: its rank, who it pairs with, and what it says. */
const shardCard = (s) => h('div', { class: 'shard t-' + s.tier + (s.elf ? ' elf' : '') }, h('b', {}, T.shardHead(s)), h('span', {}, T.shardLine({ ...s, mask: TA.maskText(s) })));
const UIS = {
  ...DUEL_UIS,
  say({ title, text, badge }, o) {
    const go = once(o), btn = o.live ? h('button', { class: 'big', onclick: () => go() }, T.next) : '';
    fill(badge ? h('div', { class: 'badge' }, badge) : '', h('h2', {}, title), ...(text ? String(text).split('\n\n').map((t) => h('p', { class: 'story' }, t)) : []), btn, waitLine(o)); if (o.live) btn.focus();
  },
  note({ title, text }) { fill(h('h2', { class: 'q' }, title), text ? h('p', { class: 'small' }, text) : ''); },
  choice({ title, options, big, hints }, o) {
    const go = once(o), row = (node, i) => h('div', { class: 'choice' }, node, hints?.[i] ? h('p', { class: 'small lanehint' }, hints[i]) : '');
    if (!o.live) {   // a viewer: the same list as plain lines, the one the player presses lights up
      const lines = options.map((t) => h('div', { class: 'opt' + (big ? ' shout' : '') }, t));
      fill(h('h2', {}, title), ...lines.map(row), waitLine(o));
      return { mirror: (v) => { const i = Number.isInteger(v?.i) ? v.i : -1; lines.forEach((e, k) => e.classList.toggle('sel', k === i)); } };
    }
    let pressed = false;
    const btns = options.map((t, i) => h('button', { class: big ? 'big shout' : i ? 'ghost' : 'big', onclick: () => { if (pressed) return; pressed = true; btns[i].classList.add('sel'); o.sel?.({ i }); go(i); } }, t));
    fill(h('h2', {}, title), ...btns.map(row));
  },
  ask({ prompt, pid, title, exclude = [], allowSkip, timer: secs, elfHint, muted, shards }, o) {
    const p = st.players[pid], go = once(o);
    const head = [h('div', { class: 'who' }, h('span', { class: 'dot', style: `background:${p.color}` }, ''), title || T.youAnswer(p.name)),
      h('h2', { class: 'q' }, prompt.q), prompt.hint && !muted ? h('p', { class: 'hint' }, prompt.hint) : ''];
    const used = exclude.filter(Boolean).length ? h('p', { class: 'small' }, `${T.used} ${exclude.filter(Boolean).join(', ')}`) : '';
    const src = srcLine(prompt) ? h('p', { class: 'small src' }, srcLine(prompt)) : '';
    if (!o.live) {   // a viewer: the question, the clock, "<name> is answering" with one dot per character typed (never the letters); the sent answer shows when it is sent
      const dots = h('span', { class: 'dots' }), stat = h('p', { class: 'watchline' }, T.answering(p.name), ' ', dots), echo = h('p', { class: 'answerEcho' });
      const bar = secs ? h('div', { class: 'timer run' }, h('i', { style: `animation-duration:${secs}s` })) : '';
      fill(...head, used, bar, stat, echo, src);
      return { mirror: (v) => {
        if (v?.done === true) { stat.hidden = true; echo.textContent = typeof v.text === 'string' && v.text ? `“${v.text}”` : ''; }
        else if (Number.isFinite(v?.n)) dots.textContent = '•'.repeat(lenDots(v.n));
      } };
    }
    let done = false, timer = null, left = secs, lastTyped = 0, lastN = -1;
    const input = h('input', { class: 'answer', placeholder: T.answerPh, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', enterkeyhint: 'send', spellcheck: 'false' });
    const bar = h('div', { class: 'timer' }, h('i'));
    const warn = h('p', { class: 'warn' });
    const finish = (raw, gaveUp) => {
      if (done) return; const s = String(raw || '').trim().slice(0, 120);
      if (!gaveUp && s) {
        const hit = Q.lookup(prompt, s);
        const dup = exclude.some((x) => x && (Q.keyOf(x) === Q.keyOf(s) || (hit && Q.lookup(prompt, x)?.matched === hit.matched)));
        if (dup) { warn.textContent = T.dup; input.select(); return; }
      }
      done = true; clearInterval(timer); input.disabled = true; o.sel?.({ done: true, text: s }); go({ raw: s, gaveUp: gaveUp || false });
    };
    const submit = h('button', { class: 'big', onclick: () => finish(input.value) }, T.submit);
    const give = h('button', { class: 'ghost', onclick: () => finish('', allowSkip ? 'skip' : true) }, allowSkip ? T.skip : T.giveup);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') finish(input.value); });
    // the viewers see how long the answer is, not what it says: at most one frame per 400 ms, only when the length changed
    input.addEventListener('input', () => { const n = Math.min(120, input.value.length), now = Date.now(); if (n === lastN || now - lastTyped < 400) return; lastTyped = now; lastN = n; o.sel?.({ n }); });
    fill(...head, elfHint ? h('p', { class: 'hint elf' }, elfHint) : '', shards?.length ? h('div', { class: 'council' }, h('p', { class: 'small' }, T.councilTitle), ...shards.map(shardCard)) : '', used, secs ? bar : '', input, warn, h('div', { class: 'row' }, submit, give), src);
    if (window.__game) window.__game.prompt = prompt;
    input.focus();
    if (secs) timer = setInterval(() => { left -= 0.1; bar.firstChild.style.width = `${Math.max(0, left / secs) * 100}%`; if (left <= 0) { warn.textContent = T.timeUp; finish(input.value || '', input.value ? false : true); } }, 100);
  },
  /** "Did you mean": the player who typed an answer that is not on the sheet picks one of the sheet's answers it looks like (or none). No group vote. */
  pick({ prompt, s, offer = [], pid }, o) {
    const go = once(o), q = h('h2', { class: 'q' }, prompt.q), echo = h('p', { class: 'answerEcho' }, `“${s}”`), ask = h('p', {}, T.didYouMean);
    if (!o.live) {   // a viewer: the choices as plain lines; the one the player presses lights up
      const lines = [...offer.map((n) => T.meant(n)), T.unlistedNo].map((t) => h('div', { class: 'opt' }, t));
      fill(q, echo, ask, ...lines.map((l) => h('div', { class: 'choice' }, l)), waitLine(o));
      return { mirror: (v) => { const i = Number.isInteger(v?.i) ? v.i : -1; lines.forEach((e, k) => e.classList.toggle('sel', k === i)); } };
    }
    const press = (b, i, v) => { b.classList.add('sel'); o.sel?.({ i }); go(v); };
    const btns = [...offer.map((n, i) => h('button', { class: 'offer', onclick: (e) => press(e.currentTarget, i, i) }, T.meant(n))),
      h('button', { class: 'ghost', onclick: (e) => press(e.currentTarget, offer.length, false) }, T.unlistedNo)];
    fill(q, echo, ask, ...btns);
  },
  result({ prompt, r, effect, short }, o) {
    const go = once(o), tier = r.tier, pts = Q.POINTS[tier];
    // v10: prompt == null means a paper trial (minigame), not a quiz answer: its own text, no "not on the answer sheet".
    const mg = prompt == null;
    // Only the depth tier is shown after an answer, never the sheet of answers (owner's request, v8 round 6).
    const btn = o.live ? h('button', { class: 'big', onclick: () => go() }, T.next) : '';
    // One line of outcome: the effect (steps, Shadow) when the caller has it, else the rank's own note. The rank badge is not repeated.
    const note = effect || (short ? '' : T.tierNote[tier]);
    fill(h('div', { class: 'tier t-' + tier }, T.tierName[tier]), r.input ? h('p', { class: 'answerEcho' }, mg ? r.input : `“${r.input}”`) : '',
      !mg && r.matched && r.matched.toLowerCase() !== String(r.input || '').toLowerCase() ? h('p', { class: 'small' }, T.matched(r.matched)) : '',
      pts ? h('p', { class: 'depth' }, T.depth(pts)) : '', note ? h('p', { class: effect ? 'effect' : '' }, note) : '',
      r.powerEdge ? h('p', { class: 'small' }, T.powerEdge) : '',
      btn, waitLine(o));
    if (o.live) btn.focus();
  },
  /** The party phase (teamask.js): one question, every screen answers at the same time. A screen with a seat has its own hint pieces and an
   *  answer box (a row per player it holds when each answers for themselves); the others only watch. Everybody sees who is done, never the text.
   *  Returns {tick(list of member pids)}. The answer goes once, as {ans: [{pid, raw}], gaveUp}. */
  team({ prompt, secs, members = [], mine, muted }, o) {
    const go = once(o), total = secs || TA.TEAM_DEFAULT_SECS;
    const strip = h('div', { class: 'teamstrip' }, ...members.map((m) => h('span', { class: 'tmem', 'data-pid': String(m.pid) }, h('i', { class: 'dot', style: `background:${m.color}` }), m.name, h('b', { class: 'tick', 'aria-hidden': 'true' }, '✓'))));
    const tick = (list) => { for (const e of strip.children) e.classList.toggle('done', Array.isArray(list) && list.includes(+e.dataset.pid)); };
    const bar = h('div', { class: 'timer run' }, h('i', { style: `animation-duration:${total}s` }));
    const head = [h('div', { class: 'who' }, T.teamTitle), h('h2', { class: 'q' }, prompt.q), prompt.hint && !muted ? h('p', { class: 'hint' }, prompt.hint) : ''];
    const src = srcLine(prompt) ? h('p', { class: 'small src' }, srcLine(prompt)) : '';
    if (!o.live || !mine?.rows?.length) { fill(...head, bar, strip, h('p', { class: 'watchline' }, T.teamTalking), src); return { tick }; }
    const rows = mine.rows;
    const inputs = rows.map((r) => h('input', { class: 'answer', maxlength: String(TA.ANS_LEN_MAX), placeholder: rows.length > 1 ? r.name : T.answerPh, 'aria-label': r.name, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', enterkeyhint: 'send', spellcheck: 'false' }));
    const lock = h('p', { class: 'warn teamlocked' });   // empty until the answer is sent (the line also keeps the box clear of the sticky buttons on a phone)
    let done = false, timer = null, left = total;
    const submit = h('button', { class: 'big', onclick: () => finish(false) }, T.submit), give = h('button', { class: 'ghost', onclick: () => finish(true) }, T.giveup);
    const finish = (gaveUp) => {
      if (done) return; done = true; clearInterval(timer);
      inputs.forEach((i) => { i.disabled = true; }); submit.disabled = true; give.disabled = true; lock.textContent = T.teamLocked;
      for (const e of strip.children) if (String(mine.key) === e.dataset.pid || rows.some((r) => String(r.pid) === e.dataset.pid)) e.classList.add('done');   // your own tick at once; the host's list confirms it
      go({ ans: rows.map((r, i) => ({ pid: r.pid, raw: gaveUp ? '' : inputs[i].value })), gaveUp: !!gaveUp });
    };
    inputs.forEach((inp, i) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { if (i < inputs.length - 1) inputs[i + 1].focus(); else finish(false); } }));
    const boxes = rows.length > 1 ? inputs.map((inp, i) => h('label', { class: 'teambox' }, h('span', { class: 'who' }, h('span', { class: 'dot', style: `background:${rows[i].color}` }, ''), rows[i].name), inp)) : inputs;
    fill(...head, bar, strip, mine.hints?.length ? h('div', { class: 'shards' }, ...mine.hints.map(shardCard)) : '', ...boxes, lock, h('div', { class: 'row' }, submit, give), src);
    inputs[0].focus();
    timer = setInterval(() => { left -= 0.1; if (left <= 0) finish(false); }, 100);
    return { tick };
  },
  /** The reveal: the answers of the whole party, lowest rank first, one after the other; a repeated answer says so. */
  teamrev({ prompt, rows = [], bonus, best }, o) {
    const go = once(o), btn = o.live ? h('button', { class: 'big', onclick: () => go() }, T.next) : '';
    const step = 0.55;
    const list = rows.map((r, i) => h('div', { class: `trow s-${r.state} t-${r.tier}`, style: `animation-delay:${(i * step).toFixed(2)}s` },
      h('i', { class: 'dot', style: `background:${r.color}` }), h('span', { class: 'tn' }, r.name),
      h('span', { class: 'tt' }, r.state === 'empty' ? T.teamNone : `“${r.text}”`),
      h('em', { class: 'tr' }, r.state === 'dup' ? T.teamSame : r.state === 'empty' ? '' : T.tierName[r.tier])));
    const sum = h('div', { class: 'tsum', style: `animation-delay:${(rows.length * step + 0.15).toFixed(2)}s` }, best ? h('p', { class: 'small' }, T.teamBest(best.name)) : '', bonus ? h('p', { class: 'effect' }, T.teamBonus) : '');
    fill(h('h2', { class: 'q' }, prompt.q), h('div', { class: 'trows' }, ...list), sum, btn, waitLine(o));
    if (o.live) btn.focus();
  },
  /** The draw for who goes first (rules.drawFirst): one row per player, the numbers appear one after the other, the winner is lit. No button. */
  lots({ title, rows = [], first = 0 }, o) {
    const nm = (r) => String(r?.name ?? '').slice(0, 40);
    const lines = rows.slice(0, 4).map((r, i) => {
      const nums = (Array.isArray(r.rolls) ? r.rolls : []).slice(0, 8).filter((n) => Number.isInteger(n) && n >= 1 && n <= 8);
      return h('div', { class: 'lot' + (i === first ? ' win' : ''), style: `--d:${(i * 0.65).toFixed(2)}s; --w:${(rows.length * 0.65 + 0.6).toFixed(2)}s` },
        h('i', { class: 'dot', style: `background:${String(r.color || '').replace(/[^#0-9a-zA-Z(),. %]/g, '')}` }), h('span', { class: 'ln' }, nm(r)), h('b', { class: 'lr' }, nums.join(' › ')));
    });
    fill(h('h2', {}, title), h('div', { class: 'lots' }, ...lines), h('p', { class: 'lotwin' }, T.lotsFirst(nm(rows[first]))));
  },
  minigame(args, o) {
    const go = once(o);
    const game = MINIGAME_MAP[args.gameId];
    if (!game) { go(FALLBACK.minigame()); return; }
    const l = args.lang || lang;
    const stage = h('div', { class: 'mg-stage' });
    const head = h('div', { class: 'mg-head' },
      h('span', { class: 'wax-seal', 'aria-hidden': 'true' }, MG_ICON[game.category] || '✦'),
      h('div', { class: 'mg-head-text' },
        h('h2', {}, game.title?.[l] || game.title?.vi || game.id),
        game.subtitle?.[l] ? h('p', { class: 'mg-sub' }, game.subtitle[l]) : '',
        pickControls(game, l) ? h('p', { class: 'mg-ctrl' }, pickControls(game, l)) : ''));
    const stageWrap = h('div', { class: 'mg-stagewrap', style: 'position:relative' }, stage);   // the cheer layer sits next to the stage: a game clears its own container
    fill(head, stageWrap, waitLine(o));
    panel().classList.add('mg-wide');
    let cleanup = null, cleaned = false;
    const doCleanup = () => {
      if (cleaned) return; cleaned = true;
      if (activeMgCleanup === doCleanup) activeMgCleanup = null;
      try { cleanup?.(); } catch {}
      panel()?.classList.remove('mg-wide');
    };
    activeMgCleanup = doCleanup;
    if (typeof o.onAbort === 'function') o.onAbort(doCleanup);
    // v12: the cheers float over the stage of the player and of every watcher; chat and voice move out of the way (body.mg-open)
    const cheers = createCheerLayer(stageWrap, l);
    activeCheer = cheers;
    document.body.classList.add('mg-open');
    if (!o.live) {   // a watcher: the player's screen as it comes in ({t:'sel'} frames), the game's own "watching" card until the first one
      const ph = h('div');
      stage.append(ph);
      let phOff = null; try { phOff = mountWithGuide(game, ph, { seed: args.seed, lang: l, difficulty: args.difficulty || 'normal', live: false }); } catch (e) { console.error(e); }
      const view = createViewer(stage, { lang: l, placeholder: ph, onCheer: net ? sendCheer : null });
      cleanup = () => { try { view.destroy(); } catch {} try { phOff?.(); } catch {} cheers.destroy(); if (activeCheer === cheers) activeCheer = null; document.body.classList.remove('mg-open'); };
      return { mirror: view.mirror };
    }
    let watch = null;
    cleanup = mountWithGuide(game, stage, {
      seed: args.seed,
      lang: l,
      difficulty: args.difficulty || 'normal',
      live: o.live,
      perk: args.perk,
      music: world?.music,
      sound: world?.sound,
      watch: (fn) => { watch = typeof fn === 'function' ? fn : null; },   // state games hand over a function that returns what a watcher may see
      done: (res) => {
        const valid = validateMinigameResult(res);
        doCleanup();
        go(valid);
      },
    });
    const sender = o.sel && o.audience ? startSender({ stage, getWatch: () => watch, send: (v) => o.sel(v), audience: o.audience, backlog: () => net?.room?.backlog?.() || 0, rtt: () => net?.room?.rtt || 0 }) : null;
    if (sender) window.__game && (window.__game.spectate = sender);
    const gameCleanup = cleanup;
    cleanup = () => { try { sender?.stop(); } catch {} try { gameCleanup?.(); } catch {} cheers.destroy(); if (activeCheer === cheers) activeCheer = null; document.body.classList.remove('mg-open'); };
  },
};
// Answer that a page gets when the device that owns it leaves the room.
const FALLBACK = { ...DUEL_FALLBACK, say: undefined, result: undefined, choice: (a) => a.fallback ?? a.options.length - 1, ask: (a) => ({ raw: '', gaveUp: a.allowSkip ? 'skip' : true }), pick: false, team: () => ({ ans: [], gaveUp: true }), teamrev: undefined, minigame: () => ({ tier: 'miss', score: 0, summary: '' }) };
// What the host accepts back from a guest for each page.
const VALID = {
  ...DUEL_VALID,
  say: () => undefined, result: () => undefined,
  choice: (v, a) => (Number.isInteger(v) && v >= 0 && v < a.options.length ? v : FALLBACK.choice(a)),
  pick: (v, a) => (Number.isInteger(v) && v >= 0 && v < (a.offer?.length || 0) ? v : false),
  team: (v, a) => TA.validateTeamRes(v, (a.mine?.rows || []).map((r) => r.pid)), teamrev: () => undefined,
  ask: (v, a) => ({ raw: typeof v?.raw === 'string' ? v.raw.slice(0, 120) : '', gaveUp: v?.gaveUp === 'skip' && a.allowSkip ? 'skip' : v?.gaveUp === true }),
  minigame: validateMinigameResult,
};
let uiSeq = 0; const waiting = new Map();
const ownerOf = (pid) => (pid == null ? 'local' : cfg.players[pid]?.owner || 'local');
const fallbackOf = (kind, args) => { const f = FALLBACK[kind]; return typeof f === 'function' ? f(args) : f; };
// v9: local pages still waiting for a click (resolve -> fallback). abortPages() answers them all when the time runs out.
const openPages = new Map();
function abortPages() {
  for (const [fin, fb] of [...openPages]) fin(fb());
  for (const [id, w] of [...waiting]) { waiting.delete(id); w.res(fallbackOf(w.kind, w.args)); }
  clearMinigame();
}
/** What goes over the network for a page: the question text, never its answer sheet (a guest could read the answers and the tiers from the traffic).
 *  `forOwner`: the copy for the seat that plays the page; only that copy carries the Elf's hint (a reward for that player, not for the viewers). */
function wireArgs(args, forOwner = false) {
  let a = args;
  if (!forOwner && a && typeof a === 'object' && ('elfHint' in a || 'shards' in a || 'mine' in a)) { const { elfHint, shards, mine, ...rest } = a; a = rest; }   // the owner's own hints (Elf, hint pieces) never go to the viewers
  const p = a?.prompt;
  if (!p || typeof p !== 'object') return a;
  const srcs = [...new Set((p.answers || []).map((x) => x.src).filter(Boolean))];
  return { ...a, prompt: { q: p.q, hint: p.hint, source: p.source, dive: p.dive, answers: [], srcs } };
}
// ---- turn view (turnview.js): page numbers (pg), what a viewer's screen shows of the player's choice -------------
let pgSeq = 0;          // host: a number for every page it shows
let curPage = null;     // this screen's page: {pg, live, mirror}
const selGate = rateLimiter(10, 6);   // per guest: mirrored selections (a burst, then 6 a second; typing sends at most 2.5 a second)
const rpgActGate = rateLimiter(5, 5);   // per guest: character equipment and shop actions
/** Host: remember the last selection of the page (for a guest that comes back), pass it to the viewers, and show it on this screen when this screen is a viewer. */
function relaySel(pg, v, except) {
  if (!isHost()) return;
  net.sel = { pg, v };
  if (v && (v.f || v.g) && (net.room.backlog?.() || 0) > 192 * 1024) return;   // a trial's picture is only ever the newest one: drop it while the channel to the viewers is backed up
  net.room.broadcast({ t: 'sel', pg, v }, except);
  if (curPage && !curPage.live && curPage.pg === pg) curPage.mirror?.(v);
}
/** The page asked for the seat's owner: this screen plays it (hot-seat, host's own seat) or only watches it. */
function ui(kind, args, actor = st?.turn, auto) {
  if (st?.over) return Promise.resolve(fallbackOf(kind, args));   // no new page once the game is over
  const host = isHost(), owner = host ? ownerOf(actor) : 'local', pg = host ? ++pgSeq : 0;
  if (host) AP.clear();
  if (host) { net.page = { kind, args: wireArgs(args), who: actor ?? null, pg }; net.sel = null; net.room.broadcast({ t: 'ui', kind, args: net.page.args, live: false, who: actor ?? null, pg }, owner === 'local' ? undefined : owner); }
  if (owner === 'local') return new Promise((res) => {
    let abortCb = null, sent = false;
    const fin = (v) => {
      openPages.delete(fin);
      // online, with viewers: the pressed choice stays lit a moment before the next page covers it
      if (kind === 'choice' && sent && host && hasAudience('local', [...net.guests.keys()])) wait(SEL_DELAY_MS).then(() => res(v)); else res(v);
    };
    openPages.set(fin, () => { try { abortCb?.(); } catch {} return fallbackOf(kind, args); });
    curPage = { pg, live: true };
    panel()?.classList.remove('watching');
    UIS[kind](args, { live: true, done: fin, sel: (v) => { sent = true; relaySel(pg, v); }, audience: () => isHost() && hasAudience('local', [...net.guests.keys()]), onAbort: (cb) => { abortCb = cb; } });
    if (host) apBegin({ kind, args, actor, owner, pg, auto, alive: () => openPages.has(fin), settle: (v) => { try { abortCb?.(); } catch {} fin(v); } });
  });
  const id = ++uiSeq;
  curPage = { pg, live: false, mirror: showPage(kind, args, { live: false, wait: actor })?.mirror };
  net.room.send(owner, { t: 'ui', id, kind, args: wireArgs(args, true), live: true, pg });
  return new Promise((res) => {
    waiting.set(id, { owner, kind, args, res, t: Date.now(), pg });   // t: when the host sent the page (minigame plausibility check)
    apBegin({ kind, args, actor, owner, pg, auto, alive: () => waiting.has(id), settle: (v) => { waiting.delete(id); res(v); } });
  });
}
function show(kind, args) { if (isHost()) { net.page = { kind, args: wireArgs(args), who: null, pg: ++pgSeq }; net.sel = null; net.room.broadcast({ t: 'ui', kind, args: net.page.args, live: false, pg: net.page.pg }); } showPage(kind, args, { live: false }); }

// ---- v12: autopilot and the drawing of lots ------------------------------------------------------------------------
/** Only a running game with a player on another device (a seat the host's own machine does not play) has an autopilot. */
const apOnline = () => isHost() && !st?.over && !!cfg?.players?.some((p) => p.owner !== 'local');
/** The host calls this where a wait starts (a page for a seat, the roll button). w: {kind, args, actor, owner, pg, auto, alive(), settle(value)}. */
function apBegin(w) {
  if (!isHost()) return;
  const mode = waitMode(w.kind, w.args, { online: apOnline(), timer: cfg.timer });
  if (mode === 'off' || (mode === 'afk' && !defaultFor(w.kind, w.args, w.auto).ok)) { AP.clear(); return; }
  AP.begin({ ...w, mode, name: st.players[w.actor]?.name || '' });
  if (mode === 'cap') msg(T.apCapNote(Math.round((w.kind === 'minigame' ? AP.gameCapMs : AP.askCapMs) / 60000 * 10) / 10));
}
/** The countdown line: the player whose turn it is reads "Auto-play in 12 s", the others only see a dot and the number. */
let apKey = null, apEl = null;
function apDraw(left, cap, mine) {
  if (!apEl) { apEl = h('div', { id: 'apcount', class: 'apcount', hidden: '', 'aria-live': 'polite' }, h('i', { class: 'apdot' }), h('span', { class: 'aptext' })); document.body.append(apEl); }
  if (left == null) { apEl.hidden = true; return; }
  apEl.hidden = false; apEl.classList.toggle('mine', !!mine);
  apEl.querySelector('.aptext').textContent = mine ? (cap ? T.apCapLeft(left) : T.apLeft(left)) : String(left);
}
function apShow(left, cap, owner) {
  const key = `${left}|${cap}|${owner}`; if (key === apKey) return; apKey = key;
  apDraw(left, cap, owner === 'local');
  if (owner !== 'local') net.room.send(owner, { t: 'ap', left, cap, mine: true });
  net.room.broadcast({ t: 'ap', left, cap, mine: false }, owner === 'local' ? undefined : owner);
}
function apHide() { if (apKey === null) return; apKey = null; apDraw(null); try { net?.room?.broadcast({ t: 'ap', left: null }); } catch {} }
/** Time is up for this wait: the host plays what a click would play (the same functions), and the player's own screen closes tidily. */
async function apFire(w) {
  const cap = w.mode === 'cap';
  const v = cap ? fallbackOf(w.kind, w.args) : w.kind === 'roll' ? undefined : defaultFor(w.kind, w.args, w.auto).value;
  msg(cap ? T.apCapDid(w.name) : T.apDid(w.name));
  if (w.kind !== 'roll') {
    // the page of that player turns into the viewer copy, so no button of it can be pressed twice; the chosen line lights up for everybody
    if (w.owner !== 'local') net.room.send(w.owner, { t: 'ui', kind: w.kind, args: wireArgs(w.args), live: false, who: w.actor ?? null, pg: w.pg });
    else if (!cap) curPage = { pg: w.pg, live: false, mirror: showPage(w.kind, w.args, { live: false, wait: w.actor })?.mirror };
    if (w.kind === 'choice' || w.kind === 'pick') { relaySel(w.pg, { i: v === false ? (w.args.offer?.length || 0) : v }); await wait(SEL_DELAY_MS); }
  }
  if (w.alive()) w.settle(v);
}
function apTick() {
  if (!isHost()) { if (apKey !== null) { apKey = null; apDraw(null); } return; }
  const w = AP.cur;
  if (!w || st?.over || !w.alive()) { if (w) AP.clear(); apHide(); return; }
  if (w.actor != null) w.owner = ownerOf(w.actor);   // a guest that came back has a new connection id: the wait follows the seat, as the pages in `waiting` do
  const ev = AP.tick(!deviceUp(w.owner));   // that device is away: the seat mechanism (40 s hold, then the host's device plays it) has its own rules
  if (!ev) { apHide(); return; }
  if (ev.type === 'warn') return apShow(ev.left, ev.cap, w.owner);
  apHide(); apFire(w);
}
setInterval(apTick, 500);
/** Any input of a player counts as "still here": the host listens to its own device, a guest tells the host ({t:'act'}, at most one every 2 s). */
let actAt = 0;
for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel', 'pointermove']) addEventListener(ev, (e) => {
  if (ev === 'pointermove' && !e.buttons) return;
  if (isHost()) { AP.touch('local'); return; }
  if (net?.role !== 'guest' || !net.started) return;
  const now = Date.now(); if (now - actAt < 2000) return; actAt = now;
  try { net.room.send(HOST_ID, { t: 'act' }); } catch {}
}, { passive: true, capture: true });
const actGate = rateLimiter(3, 1);   // per guest
/** The draw: everybody rolls a d8 on every screen (the numbers come from the host's seeded draw), the highest goes first. A few seconds, nothing to press. */
async function drawLots() {
  if (!st || st.players.length < 2 || !st.lots) return;
  st.turn = st.first || 0; world.setActive(st.turn); drawHud();   // the opening story was read with the usual first seat; from here the drawn player has the turn
  const rows = st.players.map((q, i) => ({ name: q.name, color: q.color, rolls: st.lots[i] })), first = st.first || 0, name = st.players[first].name;
  const quick = params.has('auto') && !params.has('cine');
  const wasHidden = !panelWant; if (wasHidden) panelOpen();
  show('lots', { title: T.lotsTitle, rows, first });
  await wait(quick ? 300 : 1400 + rows.length * 650 + (Math.max(...st.lots.map((r) => r.length)) - 1) * 900 + 1500);
  msg(T.lotsFirst(name));
  if (wasHidden) panelClose();
}
function say(title, text, { badge, actor } = {}) { return ui('say', { title, text, badge }, actor); }
function choice(title, options, { big, actor, fallback, hints, auto } = {}) {
  const wasHidden = !panelWant; if (wasHidden) panelOpen();
  return ui('choice', { title, options, big, fallback, hints }, actor, auto).then((i) => { if (wasHidden) panelClose(); return i; });
}
function result(prompt, r, effect, { short, actor } = {}) { return ui('result', { prompt, r: { tier: r.tier, input: r.input, matched: r.matched, exact: r.exact }, effect, short }, actor); }
/** A story page of THIS screen: the title, the text, one Next button (every machine has it and closes its own, see sharedStory).
 *  opts: end (the end page, shown even when the game is over), signal (AbortSignal: abort closes the page). */
let storyShut = null;
function story(title, text, { end, signal } = {}) {
  if (st?.over && !end) return Promise.resolve();   // the game is over (time ran out): only the end page is shown
  return new Promise((res) => {
    const el = $('#story'); el.hidden = false; el.innerHTML = '';
    let closed = false;
    const fin = () => { if (closed) return; closed = true; el.hidden = true; if (storyShut === fin) storyShut = null; res(); };
    storyShut = fin;
    const btn = h('button', { class: 'big', onclick: fin }, T.next);
    el.append(h('div', { class: 'sheet storysheet' }, h('h2', {}, title), ...text.split('\n\n').map((t) => h('p', {}, t)), btn)); btn.focus();
    if (signal) { if (signal.aborted) fin(); else signal.addEventListener('abort', fin, { once: true }); }
  });
}
/** Ask a prompt. Online, with players on two or more screens, it is a phase of the whole party (askTeam); otherwise one player answers
 *  (askOne), and on a shared screen the hint pieces of every player are shown to the table ("council"). Resolves { tier, input, matched, exact, skipped, team? }. */
function ask(prompt, pid, o = {}) { return !o.allowSkip && teamOnline() ? askTeam(prompt, pid) : askOne(prompt, pid, o); }
async function askOne(prompt, pid, { title, exclude = [], allowSkip = false } = {}) {
  window.__game.prompt = prompt;
  const mods = takeMods();
  const council = allowSkip || mods.muteHints ? null : councilShards(prompt, mods);
  const { raw, gaveUp } = await ui('ask', { prompt, pid, title: title || T.youAnswer(st.players[pid].name), exclude, allowSkip, timer: mods.timeLimit || cfg.timer, muted: !!mods.muteHints, shards: council,
    elfHint: !council && st.players[pid].race === 'elf' && !mods.muteHints ? elfHintFor(prompt) : null }, pid);
  const s = (raw || '').trim();
  let res;
  if (gaveUp || !s) res = { tier: 'miss', input: s, skipped: gaveUp === 'skip' };
  else res = resolveOffline(prompt, s) || await offerPick(prompt, s, pid);
  if (!res.skipped && !st?.over) { recordAnswer(prompt, res); countTier(res.tier); }
  return res;
}
/** Elf: the first letter and word count of one correct answer of rank Schooler or Rare. */
function elfHintFor(prompt) {
  const pool = prompt.answers.filter((a) => a.tier === 'schooler' || a.tier === 'rare');
  if (!pool.length) return null;
  const name = pool[Math.floor(R.rnd(st) * pool.length)].names[0].trim();
  const letter = Array.from(name)[0].toLocaleUpperCase(lang);
  return T.elfHint(letter, name.split(/\s+/).length);
}
/** Matching, all offline: quiz.js rules first, then answers an older game accepted, then the small model (judge.js). Null = nothing matched.
 *  What matches nothing is a miss, unless the player picks one of the sheet's answers it looks like (offerPick). There is no vote any more. */
function resolveOffline(prompt, s) {
  const hit = Q.lookup(prompt, s);
  return hit ? { ...hit, input: s } : learned(prompt, s) || modelHit(prompt, s);
}
function modelHit(prompt, s) {
  const j = J.judge(prompt, s); if (!j.accept) return null;
  return { tier: j.accept.a.tier, input: s, matched: j.accept.name, exact: false, how: 'model' };
}
const learnKey = (prompt) => (prompt.source || '') + '|' + Q.keyOf(prompt.q);
/** Answers that an earlier version of the game accepted by vote (kept in this browser; nothing new is written to it). */
function learned(prompt, s) {
  const t = store.get('learned', {})[learnKey(prompt)]?.[Q.keyOf(s)]; if (!t) return null;
  msg(T.learnedHit); return { tier: t, input: s, matched: s, exact: false, unlisted: true, how: 'learned' };
}
/** "Did you mean": the sheet's answers this text looks like, picked by the player who typed it. Nothing close, or none picked = Miss. */
async function offerPick(prompt, s, pid) {
  const offer = J.ready() ? J.judge(prompt, s).offer.map((o) => ({ name: o.name, tier: o.a.tier })) : Q.suggest(prompt, s);
  if (!offer.length || (isHost() && !deviceUp(ownerOf(pid)))) return { tier: 'miss', input: s };
  const pick = await ui('pick', { prompt, s, offer: offer.map((o) => o.name), pid }, pid);
  if (Number.isInteger(pick) && offer[pick]) return { tier: offer[pick].tier, input: s, matched: offer[pick].name, exact: false, how: 'offer' };
  return { tier: 'miss', input: s };
}

// ---- the party phase (teamask.js) ------------------------------------------------------------------------------
let teamSeq = 0;
const nameOf = (pid) => st.players[pid]?.name ?? '';
const deviceUp = (owner) => owner === 'local' || !!net?.guests?.has(owner);
/** Online host, living players on two or more connected screens: every Krillion question is a phase of the whole party. */
function teamOnline() {
  if (!isHost() || !st || st.over) return false;
  const owners = new Set();
  for (const q of st.players) if (!q.fallen && deviceUp(ownerOf(q.id))) owners.add(ownerOf(q.id));
  return owners.size >= 2;
}
const partySize = () => new Set(st.players.filter((q) => !q.fallen && deviceUp(ownerOf(q.id))).map((q) => ownerOf(q.id))).size;
/** Hint pieces for `ids` (teamask.makeShards) as plain data for those screens: {...piece, who, partner}. Nothing when the monster muted the hints. */
function pieceList(prompt, ids, mods, elfIds = ids.filter((i) => st.players[i]?.race === 'elf')) {
  if (mods.muteHints || !ids.length) return {};
  const rng = rngFrom((st.boardSeed ?? 1) >>> 0, 7000 + (st.round | 0) * 41 + (++teamSeq));   // not R.rnd(st): the dice stay where they were
  const r = TA.makeShards(prompt, ids, { difficulty: st.difficulty ?? 2, rng, elf: elfIds });
  const out = {};
  for (const id of ids) out[id] = (r.shards[id] || []).map(({ with: w, ...s }) => ({ ...s, who: nameOf(id), partner: w != null ? nameOf(w) : undefined }));
  return out;
}
/** One screen, several players (hot-seat, or the host's own seats): the pieces of all of them are shown openly to the table. */
function councilShards(prompt, mods) {
  const mine = st.players.filter((q) => !q.fallen && ownerOf(q.id) === 'local').map((q) => q.id);
  if (mine.length < 2) return null;
  const per = pieceList(prompt, mine, mods), all = mine.flatMap((i) => per[i] || []);
  return all.length ? all : null;
}
/**
 * Host: one question for the whole party. Every connected screen with a living player gets its own page: its hint pieces, an answer box
 * (a box per player on it when `perPid`: Peril, where everybody answers for themselves), a clock; the others see who has answered. The answers
 * come together, are matched here (a guest never says a rank), shown all at once and scored as one (teamask.scoreTeam).
 * Resolves like ask(), plus `team: {rows, bonus}` (rows[i].tierEff = what a player of that row gets in Peril).
 */
async function askTeam(prompt, pid, { perPid = false } = {}) {
  window.__game.prompt = prompt;
  const mods = takeMods();
  const live = st.players.filter((q) => !q.fallen && deviceUp(ownerOf(q.id))).map((q) => q.id);
  const devs = TA.groupByOwner(live, ownerOf, pid, { perPid }).map((d) => ({ ...d, key: d.primary }));
  const receivers = perPid ? live : devs.map((d) => d.primary);
  const elfIds = receivers.filter((r) => (perPid ? [r] : devs.find((d) => d.primary === r).pids).some((i) => st.players[i].race === 'elf'));   // a device with an Elf gets the Elf's extra piece
  const pieces = pieceList(prompt, receivers, mods, elfIds);
  const label = (d) => d.pids.map(nameOf).join(' & ');
  for (const d of devs) d.mine = { key: d.primary, rows: d.rows.map((r) => ({ pid: r, name: nameOf(r), color: st.players[r].color })), hints: (perPid ? d.pids : [d.primary]).flatMap((i) => pieces[i] || []).map(({ who, ...x }) => (d.pids.length > 1 ? { who, ...x } : x)) };   // the name only where one screen holds several players
  const members = devs.flatMap((d) => (perPid ? d.rows.map((r) => ({ pid: r, name: nameOf(r), color: st.players[r].color })) : [{ pid: d.primary, name: label(d), color: st.players[d.primary].color }]));
  const secs = mods.timeLimit || cfg.timer || TA.TEAM_DEFAULT_SECS;
  const results = await uiTeam({ prompt, secs, members, muted: !!mods.muteHints, perPid }, devs, secs);
  if (st.over) return { tier: 'miss', input: '' };
  // one entry per answer box, in the order of the devices (the turn player's first): that order settles who is "the same answer" first
  const entries = [];
  devs.forEach((d, di) => { for (const r of d.rows) entries.push({ pid: r, raw: TA.cleanAns(results[di].ans.find((a) => a.pid === r)?.raw), dev: d }); });
  for (const e of entries) e.res = e.raw ? resolveOffline(prompt, e.raw) : null;
  for (const e of entries) if (e.raw && !e.res) e.res = await offerPick(prompt, e.raw, e.pid);   // the one who typed it decides on "did you mean"
  const scored = TA.scoreTeam(entries.map((e) => ({ pid: e.pid, name: perPid ? nameOf(e.pid) : label(e.dev), text: e.raw, tier: e.res?.tier || 'miss', matched: e.res?.matched })), perPid ? entries.length : devs.length);
  for (const e of entries) if (e.raw && !params.has('auto')) recordAnswer(prompt, { ...e.res, input: e.raw, tier: e.res?.tier || 'miss' });
  countTier(scored.tier);
  const rows = TA.revealOrder(scored.rows).map((r) => ({ pid: r.pid, name: r.name, color: st.players[r.pid].color, text: r.text, state: r.state, tier: r.tier }));
  await ui('teamrev', { prompt, rows, bonus: scored.bonus, best: scored.best && entries.length > 1 ? { name: scored.best.name } : null }, pid);
  if (scored.best && entries.length > 1) msg(`${T.teamBest(scored.best.name)} · ${T.tierName[scored.tier]}`);
  if (scored.bonus && !st.over) { R.addShadow(st, TA.TEAM_BONUS_SHADOW); drawHud(); msg(T.teamBonus); }
  const b = scored.best;
  return { tier: scored.tier, input: b?.text || '', matched: b?.matched || null, exact: false, how: 'team', team: { rows: scored.rows, bonus: scored.bonus } };
}
/**
 * Host: shows the party page and waits until every connected device has answered, or the clock (plus a short grace) ends.
 * Guests are served like any other page (a `waiting` entry each, so a guest that comes back gets its page again); the host's own
 * screen answers through openPages. A device that drops does not block the phase. Resolves [{ans, gaveUp}] in the order of `devs`.
 */
function uiTeam(pub, devs, secs) {
  const pg = ++pgSeq, got = new Map();
  net.page = { kind: 'team', args: wireArgs(pub), who: null, pg }; net.sel = null; net.team = { pg, done: [] };
  const ownerNow = (d) => d.entry?.owner ?? d.owner;
  const doneList = () => devs.filter((d) => got.has(d.key)).flatMap((d) => (pub.perPid ? d.rows : [d.primary]));
  return new Promise((resolve) => {
    let over = false, poll = null, dl = null;
    const lastUp = new Map(devs.map((d) => [d.key, Date.now()]));
    const alive = (key) => { const d = devs.find((x) => x.key === key); if (deviceUp(ownerNow(d))) { lastUp.set(key, Date.now()); return true; } return Date.now() - lastUp.get(key) < TA.TEAM_DROP_MS; };   // a short drop is waited for
    const check = () => { if (TA.phaseComplete(devs.map((d) => ({ key: d.key, owner: d.key })), new Set(got.keys()), alive)) finish(); };
    const finish = () => {
      if (over) return; over = true; clearInterval(poll); clearTimeout(dl);
      for (const d of devs) { if (d.entry) for (const [id, w] of [...waiting]) if (w === d.entry) waiting.delete(id); if (d.fin) openPages.delete(d.fin); }
      net.team = null;
      resolve(devs.map((d) => got.get(d.key) || { ans: [], gaveUp: true }));
    };
    const mark = (d, v) => {
      if (over || got.has(d.key)) return;
      got.set(d.key, v);
      const list = doneList(); if (net.team) net.team.done = list;
      net.room.broadcast({ t: 'tm', pg, done: list }); if (curPage?.pg === pg) curPage.tick?.(list);
      check();
    };
    for (const d of devs) if (d.owner !== 'local') {
      const id = ++uiSeq, args = { ...pub, mine: d.mine };
      d.entry = { owner: d.owner, kind: 'team', args, res: (v) => mark(d, v), t: Date.now(), pg };
      waiting.set(id, d.entry);
      net.room.send(d.owner, { t: 'ui', id, kind: 'team', args: wireArgs(args, true), live: true, pg });
    }
    for (const gid of net.guests.keys()) if (!devs.some((d) => d.owner === gid)) net.room.send(gid, { t: 'ui', kind: 'team', args: wireArgs(pub), live: false, who: null, pg });   // the others watch
    const local = devs.find((d) => d.owner === 'local');
    if (local) {
      const fin = (v) => { openPages.delete(fin); mark(local, v); };
      local.fin = fin; openPages.set(fin, () => fallbackOf('team'));
      curPage = { pg, live: true }; panel()?.classList.remove('watching');
      curPage.tick = UIS.team({ ...pub, mine: local.mine }, { live: true, done: fin, sel() {}, onAbort() {} })?.tick;
    } else { curPage = { pg, live: false }; curPage.tick = showPage('team', pub, { live: false })?.tick; }
    dl = setTimeout(finish, secs * 1000 + TA.TEAM_GRACE_MS);
    poll = setInterval(check, 400);
  });
}
/** Real answers, kept in this browser, so the estimated Vietnamese rarity can be recalibrated (tools/recalibrate.mjs). */
function recordAnswer(prompt, r) {
  if (params.has('auto')) return;
  const log = store.get('answers', []);
  log.push({ src: prompt.source, q: prompt.q, a: r.input, tier: r.tier, m: r.matched || null, u: !!r.unlisted, t: Date.now() });
  store.set('answers', log.slice(-5000));
}


// ---------------------------------------------------------------- 10 Paper Trials Arcade -------------------------
function openArcade() {
  world?.sound?.unlock();
  let overlay = $('#arcadeOverlay');
  if (overlay) overlay.remove();
  let arcadeCleanup = null;
  let arcadeDiff = 'normal';
  const stopCurrent = () => {
    if (arcadeCleanup) { const fn = arcadeCleanup; arcadeCleanup = null; try { fn(); } catch {} }
  };
  const closeArcade = () => {
    stopCurrent();
    document.removeEventListener('keydown', onEsc);
    overlay.remove();
  };
  const onEsc = (e) => { if (e.key === 'Escape') closeArcade(); };
  document.addEventListener('keydown', onEsc);

  const sheet = h('div', { class: 'sheet arcade-sheet' });
  overlay = h('div', { id: 'arcadeOverlay', class: 'overlay arcade-overlay', onclick: (e) => { if (e.target === overlay) closeArcade(); } }, sheet);
  document.body.append(overlay);

  const launchGame = (g) => {
    stopCurrent();
    world?.sound?.unlock();
    const stage = h('div', { class: 'mg-stage' });
    const head = h('div', { class: 'mg-head' },
      h('span', { class: 'wax-seal', 'aria-hidden': 'true' }, MG_ICON[g.category] || '✦'),
      h('div', { class: 'mg-head-text' },
        h('h2', {}, g.title?.[lang] || g.title?.vi || g.id),
        g.subtitle?.[lang] ? h('p', { class: 'mg-sub' }, g.subtitle[lang]) : '',
        pickControls(g, lang) ? h('p', { class: 'mg-ctrl' }, pickControls(g, lang)) : ''));
    const topBar = h('div', { class: 'arcade-top' },
      h('div', { class: 'arcade-actions' },
        h('button', { class: 'ghost', type: 'button', onclick: () => renderGallery() }, '← ' + T.arcadeGallery),
        h('button', { class: 'ghost', type: 'button', onclick: () => closeArcade() }, T.arcadeBack)));
    sheet.innerHTML = '';
    sheet.append(topBar, head, stage);
    arcadeCleanup = mountWithGuide(g, stage, {
      seed: (Math.random() * 0xffffffff) >>> 0,
      lang,
      difficulty: arcadeDiff,
      live: true,
      music: world?.music,
      sound: world?.sound,
      done: (raw) => {
        stopCurrent();
        const res = validateMinigameResult(raw);
        const pts = Q.POINTS[res.tier] || 0;
        sheet.innerHTML = '';
        sheet.append(
          topBar,
          head,
          h('div', { class: 'arcade-res' },
            h('div', { class: 'tier t-' + res.tier }, T.tierName[res.tier]),
            res.summary ? h('p', { class: 'answerEcho' }, res.summary) : '',
            h('p', { class: 'small' }, T.mgScore(res.score) + (pts ? ' · ' + T.depth(pts) : '')),
            h('p', {}, T.tierNote[res.tier]),
            h('div', { class: 'row' },
              h('button', { class: 'big', type: 'button', onclick: () => launchGame(g) }, T.arcadeAgain),
              h('button', { class: 'ghost', type: 'button', onclick: () => renderGallery() }, T.arcadeGallery),
              h('button', { class: 'ghost', type: 'button', onclick: () => closeArcade() }, T.arcadeBack))));
      },
    });
  };

  const renderCard = (g) => h('button', { class: 'arcade-card', type: 'button', onclick: () => launchGame(g) },
    h('div', { class: 'arcade-card-head' },
      h('span', { class: 'wax-seal', 'aria-hidden': 'true' }, MG_ICON[g.category] || '✦'),
      h('b', {}, g.title?.[lang] || g.title?.vi || g.id)),
    h('p', {}, g.subtitle?.[lang] || g.subtitle?.vi || ''),
    h('div', { class: 'arcade-card-foot' },
      g.category === 'action' || g.category === 'puzzle' ? h('span') : h('span', { class: 'arcade-tag' }, T.catTag?.[g.category] || g.category),   // the section heading already says Action / Puzzle
      h('span', { class: 'arcade-play' }, T.arcadePlay + ' →')));

  const renderGallery = () => {
    stopCurrent();
    const diffOpts = [['easy', T.diffNames[0]], ['normal', T.diffNames[1]], ['hard', T.diffNames[2]]];
    const diffBar = h('div', { class: 'arcade-diff' },
      ...diffOpts.map(([k, lbl]) => h('button', { type: 'button', class: arcadeDiff === k ? 'on' : 'ghost', onclick: () => { arcadeDiff = k; renderGallery(); } }, lbl)));
    const actionGames = MINIGAMES.filter((g) => g.category === 'action');
    const puzzleGames = MINIGAMES.filter((g) => g.category !== 'action');
    sheet.innerHTML = '';
    sheet.append(
      h('div', { class: 'arcade-top' },
        h('h2', {}, T.arcadeTitle),
        h('div', { class: 'arcade-actions' }, diffBar, h('button', { class: 'ghost', type: 'button', onclick: () => closeArcade() }, T.arcadeBack))),
      h('p', { class: 'small' }, T.arcadeSub),
      h('h3', { class: 'arcade-cat' }, T.catAction),
      h('div', { class: 'arcade-grid' }, ...actionGames.map(renderCard)),
      h('h3', { class: 'arcade-cat' }, T.catPuzzle),
      h('div', { class: 'arcade-grid' }, ...puzzleGames.map(renderCard)));
  };

  renderGallery();
}

// ---------------------------------------------------------------- online ----------------------------------------
const isHost = () => net?.role === 'host' && net.started;
const WORLD_METHODS = ['reveal', 'setPlayers', 'setActive', 'movePawn', 'placeRider', 'clearRider', 'dive', 'react', 'surface', 'celebrate', 'markFallen', 'setRing', 'focusFork', 'loopBack', 'vfxSigil', 'vfxBurst', 'vfxCelebrate', 'vfxBoss', 'vfxClear'];
function wrapWorldForHost() {
  for (const m of WORLD_METHODS) {
    if (typeof world[m] !== 'function') continue; const f = world[m].bind(world);
    world[m] = (...a) => { if (isHost()) { net.room.broadcast({ t: 'w', m, a }); if (m === 'dive') net.stage = a; else if (m === 'surface') net.stage = null; } return f(...a); };   // net.stage: the event on the stage now, replayed to a guest that comes back in the middle of it
  }
}
// ---- v9 lobby and seats. net.session (netsession.js) is the seat table; net.guests (peer id -> name) is derived from it for chat and the HUD.
let hostUi = null, guestUi = null, statusChip = null;
let charPaint = null, charNote = null;   // the open Character panel (host or guest) repaints / shows a note when the room changes
const mySeatOf = (pub, seat) => normSession(pub).seats.find((x) => x.kind === 'guest' && x.seat === seat) || null;
const lobbyRootEl = () => { let r = $('#lobbyRoot'); if (!r) { r = h('div', { id: 'lobbyRoot', class: 'lobbyRoot' }); r.hidden = true; document.body.append(r); } return r; };
/** Leaves the room for good: the host forgets the kept room, the guest tells the host (bye); then a clean page (no ?join). */
function leaveRoomPage() {
  try { if (net?.role === 'host') clearRoomSnap(); net?.room.leave(); } catch {}
  const u = new URL(location.href); u.searchParams.delete('join'); location.href = u.toString();
}
const wireSt = () => ({ ...st, seed: 0, rpgSeats: cfg?.players?.map((p) => p.seat || 0) || [], _pendingShift: undefined });   // seed is the dice RNG state: guests must not see it
function syncGuests() {
  net.guests.clear();
  for (const g of net.session.guests()) if (g.peerId && g.connected && !g.expired) net.guests.set(g.peerId, g.name);
}
function sessionChanged() {
  net.rev = net.session.rev; net.lobbyAt = Date.now(); syncGuests(); net.seqPoke?.();   // a seat that is gone is not waited for by a shared sequence
  const pub = net.session.toPublic();
  if (!net.started) { net.room.broadcast({ t: 'lobby', s: pub }); hostUi?.update(pub); charPaint?.(); }
  saveRoomSnap();
}
/** Host: writes the room (seats, tokens) so a reloaded page can open it again. Not for ?auto, not after the game or a deliberate leave. */
function saveRoomSnap() {
  if (!net || net.role !== 'host' || net.noSnap || params.has('auto')) return;
  net.snapAt = Date.now();
  if (saveSnapshot(ls(), net.session.serialize())) store.set('hostkind.' + net.code, net.kind);   // storage blocked: the room still works, it just cannot be reopened
}
/** Forgets the kept room `code` (default: the room this tab hosts) and its saved game; another room's save_net stays. */
function clearRoomSnap(code = net?.code) {
  if (net && (!code || code === net.code)) net.noSnap = true;
  if (code) { clearSnapshot(ls(), code); store.set('hostkind.' + code, null); }
  const sv = store.get('save_net', null);
  if (!code || !sv?.net?.code || sv.net.code === code) store.set('save_net', null);
}
/** Every second: held seats count down, expired ones go to the host's device (game) or are freed (lobby). */
function netTick() {
  if (net?.role !== 'host') return;
  for (const e of net.session.tick()) onSeatExpired(e);
  const now = Date.now();
  if (net.session.rev !== net.rev) sessionChanged();
  else if (!net.started && now - (net.lobbyAt || 0) > 5000) { net.lobbyAt = now; net.room.broadcast({ t: 'lobby', s: net.session.toPublic() }); }   // refreshes the ping column
  if (now - (net.snapAt || 0) > 20000) saveRoomSnap();
}
/** A seat's hold ran out (or it left for good) in a running game: the host's device plays it from now on. */
function seatToHost(seat) {
  if (!net.started || !cfg?.players) return;
  for (const [k, p] of cfg.players.entries()) {
    if (p.seat !== seat || p.owner === 'local') continue;
    const old = p.owner; p.owner = 'local'; msg(T.left(st.players[k].name));
    for (const [wid, w] of [...waiting]) if (w.owner === old) { waiting.delete(wid); w.res(fallbackOf(w.kind, w.args)); }
  }
  if (turnLive) enableRoll(true);
}
function onSeatExpired(e) { if (!e.released) seatToHost(e.seat); sessionChanged(); }
/** A guest's seat now belongs to a new connection: pages that wait for it follow. */
function rebindOwner({ seat, from, to }) {
  if (!net.started || !cfg?.players) return;
  for (const p of cfg.players) {
    if (p.seat !== seat) continue;
    const prev = p.owner; p.owner = to;
    for (const w of waiting.values()) if (w.owner === prev || (from && w.owner === from)) w.owner = to;
  }
  if (from) uiLimit.forget(from);
}
function kickSeat(seat) {
  const k = net.session.kick(seat); if (!k) return;
  if (k.peerId) { net.room.send(k.peerId, { t: 'kicked', why: 'host' }); setTimeout(() => net.room.drop?.(k.peerId), 150); }
  if (net.started) seatToHost(seat);
  sessionChanged();
}
/** Host: one guest frame of a session kind (hello, ready, ping, resume, bye). */
function hostSession(from, m) {
  const r = net.session.handle(from, m);
  for (const x of r.send) net.room.send(x.to, x.msg);
  if (r.rebind) rebindOwner(r.rebind);
  for (const id of r.close || []) net.room.drop?.(id);
  if (r.event === 'left' && r.released === false) seatToHost(r.seat);
  if (r.changed || r.rebind) sessionChanged();
  if (r.ok && r.event === 'resumed' && net.started) { msg(T.backIn(net.session.nameOf(from) || '')); resyncGuest(from); }
}
/** Host: a channel closed. The seat is held (HOLD_MS); nothing is answered for it yet. */
function hostPeerLeft(id) {
  const rec = net.session.markDisconnected(id); if (!rec) return;
  if (net.started) msg(T.dropped(rec.name));
  sessionChanged();
}
/** Host: puts a guest who came back (or opened the page again) into the running game: board, HUD, world, the page it waits on. */
function resyncGuest(id) {
  const send = (o) => net.room.send(id, o), w = (m, ...a) => send({ t: 'w', m, a });
  send({ t: 'start', lang, timer: cfg.timer });
  send({ t: 'board', regions: st.regions, seed: st.boardSeed, difficulty: st.difficulty });
  send({ t: 'st', st: wireSt() });
  w('setPlayers', st.players); send({ t: 'seen', a: world.fog.exportSeen() }); w('reveal', st.revealed, true); w('setActive', st.turn || 0); w('setRing', st.ring.holder ?? null, st.ring.node ?? null);
  for (const q of st.players) if (q.fallen) w('markFallen', q.id);
  for (const r of st.riders || []) w('placeRider', r.target, r.tile);
  if (st.clock) send({ t: 'clk', left: st.clock.left, used: st.clock.used });
  // the stage of an event in progress (a guest that comes back mid-event used to stay on the board); no event: leave a stage this screen still shows
  if (net.stage) w('dive', ...net.stage); else w('surface', { soft: true });
  send({ t: 'seqEnd', id: 0 });   // a shared page or film this screen still shows from before is closed; nothing of it is replayed
  let live = false;
  for (const [wid, wt] of waiting) if (wt.owner === id) { live = true; send({ t: 'panel', open: true }); send({ t: 'ui', id: wid, kind: wt.kind, args: wireArgs(wt.args, true), live: true, pg: wt.pg }); }
  if (!live && net.page && panelWant) {
    send({ t: 'panel', open: true }); send({ t: 'ui', kind: net.page.kind, args: net.page.args, live: false, who: net.page.who, pg: net.page.pg });
    if (net.sel && net.sel.pg === net.page.pg) send({ t: 'sel', pg: net.sel.pg, v: net.sel.v });   // what the player has pressed so far
  } else if (!live) send({ t: 'panel', open: false });   // nothing is waiting: a page this guest still shows from before the host reloaded is closed
  if (net.team && (net.page?.pg === net.team.pg || [...waiting.values()].some((w) => w.owner === id && w.pg === net.team.pg))) send({ t: 'tm', pg: net.team.pg, done: net.team.done });   // the ticks of a party question in progress
  if (turnLive && ownerOf(st.turn) === id) send({ t: 'roll', on: true });
}
// Guest answers to pages. Only the seat that owns a page can answer it, once: the entry leaves `waiting` on the first
// valid answer, so a repeat, an answer to an old page id or an answer from another seat finds nothing and is dropped.
const seqGate = rateLimiter(4, 2);   // per guest: seqDone (one per sequence)
const uiLimit = rateLimiter(10, 5);   // per guest: a burst of 10 answers, then 5 a second (a person clicks far slower)
/**
 * A minigame result from a guest is checked for plausibility only (time between page sent and answer received, see
 * guardMinigameResult in minigames/index.js); it is not a replay of the game. The host's own seat is never checked
 * (it does not come through here). The summary shown to everyone is built by the host, never copied from the guest.
 */
function hostUiRes(from, m) {
  if (!uiLimit.take(from) || !uiResShapeOk(m)) return;
  const w = waiting.get(m.id); if (!w || w.owner !== from) return;
  waiting.delete(m.id);
  let v = VALID[w.kind](m.value, w.args);
  if (w.kind === 'ask') relaySel(w.pg, { done: true, text: v.raw }, from);   // the sent answer, as the host got it (never the text the guest typed along the way)
  if (w.kind === 'minigame') {
    const g = guardMinigameResult(v, { gameId: w.args.gameId, elapsedMs: Date.now() - (w.t || 0), lang: w.args.lang || lang, difficulty: w.args.difficulty });
    if (g.downgraded) console.warn(`minigame ${w.args.gameId}: ${v.tier} -> ${g.tier} (${((Date.now() - w.t) / 1000).toFixed(1)}s)`);
    v = { tier: g.tier, score: g.score, summary: g.summary };
  }
  if (w.kind === 'choice' && w.selSeen) wait(SEL_DELAY_MS).then(() => w.res(v)); else w.res(v);   // the pressed choice stays lit a moment on the other screens
}
/** Host: a guest mirrors what it presses ({t:'sel'}). Checked by turnview.js (page waiting, sent by its owner, valid value, not spam), then shown on the other screens. Display only. */
function hostSel(from, m) {
  const r = selFromGuest(from, m, waiting.values(), selGate); if (!r) return;
  r.entry.selSeen = true; AP.touch(from); relaySel(r.pg, r.v, from);
}
/** Host: a watcher cheers ({t:'cheer', k}). Only while a trial is on the screen, never from the seat that plays it, a few a second; passed on with the seat's name. */
const cheerGate = rateLimiter(3, 1.2);
function hostCheer(from, m) {
  const playing = [...waiting.values()].some((w) => w.kind === 'minigame' && w.owner === from);
  const r = cheerFromGuest(from, m, { limiter: cheerGate, open: net.page?.kind === 'minigame', isPlayer: playing }); if (!r) return;
  const name = net.session.nameOf(from) || '';
  activeCheer?.show(r.k, name);
  net.room.broadcast({ t: 'cheer', k: r.k, from: name }, from);
}
/** A watcher presses a cheer button: shown here at once, and sent on (the host passes it to everybody else). */
function sendCheer(k) {
  if (!net || !Number.isSafeInteger(k) || k < 0 || k >= CHEERS.length) return;
  activeCheer?.show(k, '');
  try { if (net.role === 'host') { if (net.started) net.room.broadcast({ t: 'cheer', k, from: myNetName }); } else net.room.send(HOST_ID, { t: 'cheer', k }); } catch {}
}
function hostMessage(from, m) {
  if (isSessionMsg(m)) return hostSession(from, m);
  if (!net.started) return;
  const seat = net.session.seatOf(from); if (!seat || !seat.connected) return;   // only a seated, connected guest is heard
  if (m.t === 'rpgAct') {
    const allowed = cfg.players.filter((p) => p.owner === from).map((p) => p.seat).filter(Number.isSafeInteger);
    const checked = validateRpgAct(m, { from, seats: allowed, limiter: rpgActGate });
    if (!checked.ok && checked.error === 'rate_limited') return;
    if (!checked.ok) {
      net.room.send(from, { t: 'rpgAck', seat: Number.isSafeInteger(m.seat) ? m.seat : -1, ok: false, error: checked.error });
      return;
    }
    const pid = cfg.players.findIndex((p) => p.owner === from && p.seat === checked.value.seat);
    const result = pid >= 0
      ? rpgApply(st, pid, checked.value.op, checked.value.a, { atHaven: rpgAtHaven(pid), region: rpgRegionOf(pid) })
      : { ok: false, error: 'invalid_seat' };
    net.room.send(from, { t: 'rpgAck', seat: Number.isSafeInteger(m.seat) ? m.seat : -1, ok: result.ok, ...(result.error ? { error: result.error } : {}) });
    if (result.ok) drawHud();
    return;
  }
  if (m.t === 'uiRes') return hostUiRes(from, m);
  if (m.t === 'sel') return hostSel(from, m);
  if (m.t === 'cheer') return hostCheer(from, m);
  if (m.t === 'act') { if (actGate.take(from)) AP.touch(from); return; }   // "still here" from the seat that is being waited on
  if (m.t === 'seqDone') { const sid = validateSeqDone(m); if (sid && seqGate.take(from)) net.seqDone?.(from, sid); return; }   // a machine is done with the shared sequence
  if (m.t === 'doRoll' && turnLive && ownerOf(st.turn) === from) rollTurn();
}
let guestQueue = Promise.resolve();
function guestMessage(from, m) {
  if (m?.t === 'seqWait' || m?.t === 'seqEnd') return guestSeqCtl(m);   // at once: a film in the queue must not hold back its own end
  guestQueue = guestQueue.then(() => guestHandle(m)).catch((e) => console.error(e));
}
async function guestHandle(m) {
  switch (m.t) {
    case 'welcome': if (Number.isInteger(m.seat)) net.seat = m.seat; return;   // the secret token itself is kept by net.js (room.token / seatStore)
    case 'lobby': {
      if (net.started || !m.s) return;
      net.lobby = m.s;   // raw: normSession() whitelists it wherever it is read
      { const me = mySeatOf(m.s, net.seat); if (me) { if (net.pending && me.race === net.pending.race) net.pending = null; if (me.name) net.room.setName?.(me.name); } }   // the name the host kept (it may have added a number) is what a resume sends
      charPaint?.();
      if (guestUi) { if (!net.inSeats) { net.inSeats = true; guestUi.showSeats(m.s, net.seat); } else guestUi.update(m.s); }
      return;
    }
    case 'full': guestUi?.setError(T.roomFull); guestUi?.setBusy(false); try { net.room.leave(); } catch {} net = null; statusChip?.destroy(); statusChip = null; return;
    case 'profileNo': net.pending = null; charNote?.(m.why === 'taken' ? T.raceTakenNote : m.why === 'locked' ? T.profileLocked : ''); charPaint?.(); return;   // the host refused a profile change (race taken, game started)
    case 'resumeNo': if (!net.started) net.room.retryNow(); return;   // the lobby forgot this seat: join again as a new guest
    case 'kicked': { try { net.room.leave(); } catch {} closeLobby(); lobbyRootEl().hidden = true; statusChip?.destroy(); await story(T.kicked, ''); location.href = location.pathname; return; }
    case 'start':
      lang = m.lang === 'en' ? 'en' : 'vi'; T = UI[lang]; document.documentElement.lang = lang; world.lang = lang;
      netChat?.setZ(9); netChat?.setLang(); closeLobby(); lobbyRootEl().hidden = true;
      cfg = { timer: m.timer, players: [] }; net.started = true; $('#setup').hidden = true; $('#hud').hidden = false; setRollBtn(false, true); scheduleBoardCheck(); return;
    case 'w': if (WORLD_METHODS.includes(m.m)) return world[m.m](...(Array.isArray(m.a) ? m.a : [])); return;
    case 'board': applyBoard(m.regions, m.seed, m.difficulty); return;
    // the host sends 'st' at every drawHud: the board is only rebuilt when it really is another one ({t:'board'} starts a game; a rebuild wiped the fog, the spaces and the dressing on every turn)
    case 'st':
      if (m.st?.regions && boardKeyOf(m.st.regions, m.st.boardSeed, m.st.difficulty) !== appliedBoardKey) applyBoard(m.st.regions, m.st.boardSeed, m.st.difficulty);
      st = m.st; drawHud();
      if (rpgPending) { rpgPending.state = true; if (rpgPending.ack) finishRpgPending(rpgPending.ack); }
      return;
    case 'rpgAck': if (Number.isSafeInteger(m.seat) && typeof m.ok === 'boolean') rpgActAck(m); return;
    case 'rpgShop': {
      if (Number.isSafeInteger(m.seat) && m.seat === net.seat && Array.isArray(st?.rpgSeats)) {
        const pid = st.rpgSeats.findIndex((seat) => seat === m.seat);
        if (pid >= 0) openRpgShop(pid);
      }
      return;
    }
    case 'seen': if (Array.isArray(m.a) && m.a.length < 2000 && m.a.every((v) => Number.isSafeInteger(v) && v >= 0)) { try { world.fog.importSeen(m.a); world.fog.update(true); } catch (e) { console.error('seen', e); } } return;
    case 'clk': if (st?.clock && Number.isFinite(+m.left) && Number.isFinite(+m.used)) { st.clock.left = +m.left; st.clock.used = +m.used; drawClock(); } return;
    case 'msg': msg(String(m.s)); return;
    case 'die': return showDie(m.n | 0);
    case 'seq': return guestSeq(m);   // a film is awaited here: the world commands and states after it wait until it ends (or is skipped); a story page is not
    case 'panel': return m.open ? panelOpen() : panelClose();
    case 'ui': {
      if (!Object.hasOwn(UIS, m.kind)) return;
      const pg = Number.isSafeInteger(m.pg) ? m.pg : -1, live = !!m.live;
      // the guest that plays this page mirrors what it presses to the host (which checks it and shows it to the viewers); the text of an answer is not sent (the host gets it with the answer)
      const o = live ? { live: true, done: (v) => net.room.send(HOST_ID, { t: 'uiRes', id: m.id, value: v }), sel: (v) => { if (v && v.text === undefined) try { net.room.send(HOST_ID, { t: 'sel', pg, v }); } catch {} }, audience: () => true } : { live: false, wait: m.who };
      curPage = { pg, live }; const r = showPage(m.kind, m.args, o); if (!live && r?.mirror) curPage.mirror = r.mirror; if (r?.tick) curPage.tick = r.tick;
      return;
    }
    case 'cheer': { const c = cheerToShow(m); if (c) activeCheer?.show(c.k, c.from); return; }
    case 'tm': if (curPage && m.pg === curPage.pg) { const l = TA.validateTicks(m.done); if (l) curPage.tick?.(l); } return;   // who has answered the party question (never the text)
    case 'sel': if (curPage && !curPage.live && Number.isSafeInteger(m.pg) && m.pg === curPage.pg && m.v && typeof m.v === 'object') curPage.mirror?.(m.v); return;
    case 'ap': { const a = cleanApMsg(m); if (a) apDraw(a.left, a.cap, a.mine); return; }
    case 'roll': setRollBtn(!!m.on, true); if (m.on) $('#rollBtn').focus(); return;
  }
}
/** Host: opens a room (a new code, or the old one with `again` = {code, session, kind}) and wires the seat table to it. */
async function createRoom(again = null, onStatus = null) {
  const code = again?.code || generateRoomCode(), kind = again?.kind || netKind;
  const room = await openRoom('host', code, kind, again ? { claim: true, onStatus } : {});
  const session = again?.session || new LobbySession({ code, hostNames: ['Host'] });
  net = { role: 'host', room, code, kind, guests: new Map(), started: false, session, rev: -1, lobbyAt: 0, snapAt: 0, seq: new SeqTracker() };   // started turns true in start(), even for a game restored from a reload
  room.onMessage(hostMessage); room.onLeave(hostPeerLeft); room.onPing((from, m) => hostSession(from, m));
  net.tick = setInterval(netTick, 1000);
  addEventListener('pagehide', saveRoomSnap); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveRoomSnap(); });
  keepAwake(); sessionChanged();
  window.__game.net = net; return net;
}
const JOIN_TOTAL_MS = 45000, JOIN_HOST_MS = 15000;   // whole join (broker + host + first answer) | waiting for the host's first message after hello
/**
 * Guest: opens the room and says hello. Never hangs: the whole join is cut off at JOIN_TOTAL_MS, and after the channel opens the host must
 * send a first message within JOIN_HOST_MS (else Error('nohost')). opts: { signal (AbortSignal: abort = Error('cancelled')), onStage(name) }.
 * Every failure or cancel leaves things as if the join was never tried (room left, net = null, no chip), so Join can be pressed again.
 * Resolves to the new net, or to null when the host's first message was 'full' (the page for that already ran).
 */
async function joinRoom(code, name, { signal, onStage } = {}) {
  const ac = new AbortController();
  let over = false, room = null, reason = null, offOuter = null;
  const abort = (e) => { if (reason) return; reason = e; ac.abort(); };
  if (signal) { if (signal.aborted) abort(new Error('cancelled')); else { const f = () => abort(new Error('cancelled')); signal.addEventListener('abort', f, { once: true }); offOuter = () => signal.removeEventListener('abort', f); } }
  const totalT = setTimeout(() => abort(new Error('timeout')), JOIN_TOTAL_MS);
  const stopped = new Promise((_, rej) => { const f = () => rej(reason); if (ac.signal.aborted) f(); else ac.signal.addEventListener('abort', f, { once: true }); });
  stopped.catch(() => {});
  const drop = () => { try { room?.leave(); } catch {} };
  const run = async () => {
    room = await openGuestRoom(code, netKind, { name, onStage, signal: ac.signal });
    if (over) { drop(); throw reason || new Error('cancelled'); }   // opened after the join was given up on: no orphan Peer
    const mine = net = { role: 'guest', room, code, started: false, seat: null, inSeats: false };
    room.onMessage(guestMessage);
    window.__game.net = net;
    const first = new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('nohost')), JOIN_HOST_MS);
      const off = room.onMessage(() => { clearTimeout(t); off(); res(); });
      ac.signal.addEventListener('abort', () => { clearTimeout(t); off(); }, { once: true });
    });
    first.catch(() => {});
    room.hello(name);
    try { onStage?.('wait'); } catch (e) { console.error(e); }
    await first;
    await guestQueue;   // the first message has been handled (a 'full' answer has already cleared net)
    if (net !== mine) return null;
    statusChip?.destroy();
    statusChip = renderStatusChip(document.body, { lang, onRetry: () => room.retryNow(), onLeave: () => leaveRoomPage() });
    room.onStatus((s) => statusChip?.update(s));
    return net;
  };
  const p = run(); p.catch(() => {});
  try { return await Promise.race([p, stopped]); }
  catch (e) {
    over = true; drop();
    if (net?.role === 'guest' && net.room === room) net = null;
    statusChip?.destroy(); statusChip = null;
    if (window.__game && window.__game.net?.role === 'guest' && window.__game.net.room === room) window.__game.net = null;
    throw reason || e;
  } finally { clearTimeout(totalT); offOuter?.(); }
}
// Online chat and voice (netchat): main.js only attaches them around openChat/initChat/initVoice; the channel
// messages ride room.onMessage inside net.js and never pass through hostMessage/guestMessage.
let netChat = null, netVoice = null, netHub = null;
let myNetName = '';   // this player's name in the room (the cheers the host sends carry it)
function attachNetChat(n, myName) {
  myNetName = String(myName || '');
  netHub = openChat(n.room, { isHost: n.role === 'host', name: myName, nameOf: (id) => n.guests?.get(id) ?? null, onLine: (l) => netChat.add(l.from, l.text, l.kind) });
  netChat = initChat({ send: (t) => netHub.say(t), myName, lang: () => lang });
  netChat.setZ(25);   // setup screen is a z 20 sheet; during the game it drops to 9 in start(), under HUD buttons (z 10)
  netVoice = initVoice(n, { lang: () => lang, myName: () => myName, nameOf: (id) => n.guests?.get(id) ?? null });
  document.body.append(netVoice.el);
}
function detachNetChat() { try { netVoice?.destroy(); netHub?.close(); } catch {} }

// ---------------------------------------------------------------- diagnostics (?diag, or an empty board) -------------------
// A small strip with the facts needed when a device shows no board: last error, spaces drawn, fog, canvas, GPU limits. Always collects the last
// error; the strip shows with ?diag, or when the board is still empty 2.5 s after a game started (then it also tries to draw the spaces once).
const diagErr = { last: '' };
addEventListener('error', (e) => { diagErr.last = String(e.message || e.error || '').slice(0, 90); });
addEventListener('unhandledrejection', (e) => { diagErr.last = String(e.reason?.message || e.reason || '').slice(0, 90); });
let diagEl = null;
function diagText() {
  const w = world, gl = w?.renderer?.getContext?.(), tiles = w ? w.tiles.filter(Boolean).length : -1;
  let maxTex = '?', lost = '?'; try { maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE); lost = gl.isContextLost(); } catch {}
  return `tiles ${tiles} · seen ${w?.fog?.seen?.size ?? '?'} · built ${w ? [...w.built].join(',') : '?'} · pawns ${w?.pawns?.length ?? '?'} · canvas ${w?.canvas?.width}x${w?.canvas?.height} · dpr ${w?.renderer?.getPixelRatio?.()} · lowfx ${w?.lowfx ? 1 : 0} · lost ${lost} · maxTex ${maxTex}${diagErr.last ? ' · err: ' + diagErr.last : ''}`;
}
function diagShow() {
  if (diagEl) return;
  diagEl = h('div', { id: 'diagStrip', role: 'status' }); document.body.append(diagEl);
  const tick = () => { diagEl.textContent = diagText(); }; tick(); setInterval(tick, 1000);
}
/** 2.5 s after a game started: an empty board is shown (and repaired once) instead of staying silent. */
function scheduleBoardCheck() {
  setTimeout(() => {
    if (!world || !st || $('#hud').hidden || !world.pawns.length || world.tiles.some(Boolean)) return;
    diagShow(); try { world.fog.update(true); } catch (e) { diagErr.last = String(e.message || e).slice(0, 90); }
  }, 2500);
}
if (new URLSearchParams(location.search).has('diag')) setTimeout(diagShow, 0);

// ---------------------------------------------------------------- boot ------------------------------------------
/** Tooltip and screen-reader name of the three round buttons, in the page language (the HTML carries no text of its own). */
function labelButtons() {
  for (const [id, text] of [['#soundBtn', T.soundLabel], ['#fxBtn', T.fxLabel], ['#menuBtn', T.menuBtnLabel]]) { const b = $(id); b.setAttribute('aria-label', text); b.title = text; }
}
async function boot() {
  if (params.has('speed')) setSpeed(+params.get('speed')); else if (params.has('auto')) setSpeed(5);   // ?auto bot: scaled waits/tweens so a whole game fits a test run
  const lowfx = params.has('lowfx') || store.get('lowfx', false);
  world = new World($('#scene'), { lowfx });
  world.music = new Music(world.sound);
  window.__world = world;
  // Paper heroes, monsters and bosses are built with the board; nothing to preload (no .glb in v8).
  world.reveal(R.VIEW_AHEAD - 1, true); world.setPlayers([{ pos: 0, color: COLORS[0] }]); world.setActive(0);
  $('#rollBtn').addEventListener('click', () => {
    world.sound.unlock();
    if (net?.role === 'guest') { setRollBtn(false, true); net.room.send(HOST_ID, { t: 'doRoll' }); } else rollTurn();
  });
  document.addEventListener('keydown', (e) => { if (e.code === 'Space' && !$('#rollBtn').disabled && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); $('#rollBtn').click(); } });
  $('#soundBtn').addEventListener('click', () => { world.sound.unlock(); world.sound.setMuted(!world.sound.muted); $('#soundBtn').classList.toggle('off', world.sound.muted); $('#soundBtn').setAttribute('aria-pressed', world.sound.muted ? 'true' : 'false'); });
  // One truth for "light effects": world.lowfx (?lowfx, saved choice, or the phone's automatic light mode); a click saves the opposite and reloads.
  $('#fxBtn').addEventListener('click', () => { store.set('lowfx', !world.lowfx); location.reload(); });
  $('#fxBtn').classList.toggle('off', !!world.lowfx); $('#fxBtn').setAttribute('aria-pressed', world.lowfx ? 'true' : 'false');
  labelButtons();
  $('#menuBtn').addEventListener('click', () => menu.openSettings());
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'c' || e.ctrlKey || e.altKey || e.metaKey ||
        e.target?.matches?.('input, textarea, select, [contenteditable="true"]') ||
        menu?.modalOpen() || $('#arcadeOverlay') || panelWant || !st) return;
    e.preventDefault();
    if (rpgUI?.isOpen()) rpgUI.close(); else rpgUI?.open(st.turn);
  });
  setGrip(false);
  $('#sheetGrip').addEventListener('click', () => setGrip(!panel().classList.contains('collapsed')));
  // v10: menu chính, cài đặt, hướng dẫn, thống kê (src/menu.js)
  menu = initMenu({ h, store, params, getWorld: () => world, setSpeed, T: () => T, getLang: () => lang,
    setLang: (l) => { lang = l === 'en' ? 'en' : 'vi'; store.set('lang', lang); T = UI[lang]; document.documentElement.lang = lang; document.title = T.title; netChat?.setLang(); if (world) world.lang = lang; rpgUI?.refresh(); boot.relabel?.(); },
    getSave: () => (net ? null : saveInfo()), hideSetup: () => { $('#setup').hidden = true; },
    inGame: () => !!st && !$('#hud').hidden, isNet: () => !!net,
    gameInfo: () => (st?.difficulty ? `${T.diff}: ${T.diffNames[st.difficulty - 1]}` : ''),   // the host's difficulty, read-only (a guest's st comes from the host)
    actions: {
      resume: () => { const i = saveInfo(); if (i) resumeSaved(i.sv); },
      newGame: async () => {
        const i = saveInfo();
        if (i && !(await menu.confirm({ title: T.confirmNewTitle, ok: T.confirmNewOk, no: T.confirmNewNo, danger: true }))) return;
        menu.hideMain(); setupScreen({ fromMenu: true });
      },
      host: () => { menu.hideMain(); setupScreen({ fromMenu: true, host: true }); },
      join: () => { menu.hideMain(); setupScreen({ fromMenu: true, join: true }); },
      online: () => { menu.hideMain(); setupScreen({ fromMenu: true, host: true }); },
      arcade: () => openArcade(),
      // Back to the menu: the game saved itself at the start of this turn; reload with a clean link (no param that skips the menu).
      home: async () => { if (await menu.confirm({ title: T.homeTitle, text: net ? T.homeTextNet : '', ok: T.homeOk, no: T.homeNo })) { try { if (net?.role === 'host') clearRoomSnap(); net?.room.leave(); } catch {} location.href = location.pathname; } },
    } });
  boot.relabel = () => { labelButtons(); setGrip(panel().classList.contains('collapsed')); menu.rerender(); if (!$('#setup').hidden) setupScreen(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.modalOpen() && !$('#arcadeOverlay') && !$('#setup').hidden && !(e.target?.matches?.('input, select'))) $('#backBtn')?.click(); });
  // debug hooks (tests drive a scenario with these; the game itself never calls them from outside)
  window.__game = { get st() { return st; }, get cfg() { return cfg; }, get owners() { return cfg?.players?.map((p) => p.owner) ?? null; }, get turnLive() { return turnLive; }, get seed() { return st?.boardSeed ?? null; }, get deck() { return deck; }, rollTurn, flushShifts, Q, R, J, banks, landOn, pickRing, cine, showFilm, endTurn, saveGame, choice, msg, MINIGAMES, openArcade, runMinigameTrial, abortPages, UIS, ask, askTeam, teamOnline, panelOpen, panelClose, drawQ, result, say, AP };
  // v10: the main menu is the first screen, unless the link already says what to do (bot, seed, invite...): then the old flow starts at once.
  const SKIP = ['auto', 'seed', 'noautostart', 'net', 'join', 'lang', 'lowfx', 'speed', 'diff', 'timer', 'fog', 'players', 'cine', 'rmin', 'rmax', 'combat'];
  if ((SKIP.some((k) => params.has(k)) || parseJoinSearch(location.search)) && !params.has('menu')) setupScreen(); else menu.showMain();
  if (params.has('auto')) import('./autoplay.js').then((m) => m.start(window.__game, params));
  offerRestore();
}
/** The host page was closed or reloaded while it held a room: offer to open that room again (code, seats, running game). */
/** Another tab of this browser that is hosting right now answers on this channel (so a second tab never offers to "reopen" a live room). */
function hostPresence() {
  if (typeof BroadcastChannel === 'undefined') return null;
  const ch = new BroadcastChannel('paperring-hostlive');
  ch.onmessage = (e) => { if (e.data?.q === 'who' && net?.role === 'host' && !net.noSnap) ch.postMessage({ a: net.code }); };
  return ch;
}
const presenceCh = hostPresence();
function liveElsewhere(code) {
  if (typeof BroadcastChannel === 'undefined') return Promise.resolve(false);
  return new Promise((res) => {
    const ch = new BroadcastChannel('paperring-hostlive'); let done = false;
    const fin = (v) => { if (done) return; done = true; try { ch.close(); } catch {} res(v); };
    ch.onmessage = (e) => { if (e.data?.a === code) fin(true); };
    ch.postMessage({ q: 'who' }); setTimeout(() => fin(false), 400);
  });
}
async function offerRestore() {
  if (!restorePromptAllowed(location.search, !!net)) return;   // the bot and an invite link (?join=) never get a prompt: that tab is a guest, not the host of an old room
  const L = ls(); if (!L) return;
  const { snap, peek, stale } = await pickRestorable(listSnapshots(L), liveElsewhere);   // newest first; a room another tab hosts right now is skipped
  for (const c of stale) clearRoomSnap(c);
  if (!snap || net) return;
  const root = h('div', { id: 'restoreRoot', class: 'lobbyRoot top' }); document.body.append(root);
  const S = LSTR[lang === 'en' ? 'en' : 'vi'];
  const drop = () => { closeLobby(); root.remove(); };
  const ui = openRestorePrompt(root, { lang, code: peek.code, left: peek.left, guests: peek.guests,
    onResume: async () => {
      try {
        if (await liveElsewhere(peek.code)) { const e = new Error('taken'); e.claimFailed = true; throw e; }   // another tab opened this room after this screen was drawn: do not take it over
        await restoreHostRoom(snap, (st2) => { if (st2.state === 'claiming') ui.setNote(S.claiming(st2.attempt, st2.max)); }); root.remove(); }
      catch (e) {
        if (e.message === 'bad') { clearRoomSnap(peek.code); ui.setError(S.restoreBad); }
        else ui.setError(e.claimFailed ? S.claimFail : UI[lang].netErr(e.message));
        ui.setNote(''); throw e;
      }
    },
    onDiscard: () => { clearRoomSnap(peek.code); drop(); } });
}
async function restoreHostRoom(snap, onStatus) {
  const kind = store.get('hostkind.' + snap.code, store.get('hostkind', netKind)) === 'local' ? 'local' : 'peer';   // the bare key is the old single slot
  const session = LobbySession.restore(snap, Date.now());
  if (!session) throw new Error('bad');
  const sv = session.started ? readSave('save_net') : null;
  if (session.started && (!sv || sv.net.code !== session.code)) throw new Error('bad');
  await createRoom({ code: session.code, session, kind }, onStatus);
  menu?.hideMain(); attachNetChat(net, session.hostNames[0] || 'Host');
  if (!sv) { net.reopen = true; setupScreen({ fromMenu: true, online: true }); return; }   // still in the lobby: the setup screen opens it again
  lang = sv.lang === 'en' ? 'en' : 'vi'; store.set('lang', lang); T = UI[lang];
  cfg = { ...sv.cfg, players: sv.cfg.players.map((p, k) => {
    const seat = sv.net.owners[k] | 0;
    return { ...p, seat, owner: seat ? seatOwner(session.guests().find((x) => x.seat === seat)) : 'local' };   // 'seat:N' = that guest has not come back yet (start() re-reads it)
  }) };
  world?.sound.unlock(); $('#setup').hidden = true; await start(sv);
}
boot();
