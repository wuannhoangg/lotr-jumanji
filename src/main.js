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
import viText from './data/bank_vi.js';
import lotrText from './data/bank_lotr.js';
import genzText from './data/bank_vi_genz.js';
import geminiText from './data/bank_vi_gemini.js';
import youtubeText from './data/bank_vi_youtube.js';
import { openRoom, generateRoomCode, formatRoomCode, parseJoinSearch, normalizeRoomCode, isValidRoomCode, inviteUrl, HOST_ID, openChat } from './net.js';
import { initChat } from './chat.js';
import { initVoice } from './voice.js';

const $ = (s) => document.querySelector(s);
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null) e.setAttribute(k, v); } for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c))); return e; };
const params = new URLSearchParams(location.search);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('paperring.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('paperring.' + k, JSON.stringify(v)); } catch {} } };

// Lưu ván: mỗi đầu lượt (chỉ chơi một máy, không online). Xoá khi hết ván. v5: có đồng hồ (st.clock) và độ khó (st.difficulty); v4 bị bỏ qua.
function saveGame() {
  if (net || params.has('auto') || !st || st.over || !cfg) return;
  store.set('save', { v: 5, lang, ts: Date.now(), cfg: { timer: cfg.timer, challenge: cfg.challenge, difficulty: cfg.difficulty, timeLimit: cfg.timeLimit ?? null, players: cfg.players.map((p) => ({ name: p.name, color: p.color, race: p.race, effect: raceOf(p.race).effect || null, owner: 'local' })) }, st: { ...st, seen: world?.fog?.exportSeen?.(), _pendingShift: undefined } });
}
const readSave = () => { const s = store.get('save', null); return s && s.v === 5 && s.st && Array.isArray(s.st.players) && s.cfg ? s : null; };

// v6 and older could keep an AI-judge API key in this browser; the judge is offline now, so drop it.
try { localStorage.removeItem('paperring.judge'); } catch {}
let lang = store.get('lang', params.get('lang') || 'vi'), T = UI[lang];
let world, st, deck, cfg, imported = [];
let net = null, turnLive = false;
const netKind = params.get('net') === 'local' ? 'local' : 'peer';
const banks = {};
const RARE_UP = ['rare', 'deep', 'krillion'];
// v9: đồng hồ cả ván. Tự động = số vùng × phút theo độ khó (Dễ 7, Thường 5, Khó 4), làm tròn lên bội 5.
const DIFF_MIN = { 1: 7, 2: 5, 3: 4 };
const autoMinutes = (regions, d) => Math.ceil((regions * DIFF_MIN[d]) / 5) * 5;
/** st.clock: limit and left in seconds (limit 0 = no limit; used still counts for the end page). warn: bit 1 = 5 min sent, 2 = 1 min. */
const makeClock = (regions, d, tl) => { const mins = tl == null ? autoMinutes(regions, d) : Math.max(0, +tl | 0); return { limit: mins * 60, left: mins * 60, used: 0, warn: 0 }; };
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

// ---------------------------------------------------------------- setup -----------------------------------------
function setupScreen() {
  const el = $('#setup'); el.innerHTML = ''; el.hidden = false; T = UI[lang];
  document.documentElement.lang = lang; document.title = T.title;
  const storedAll = store.get('players', null) || [{ name: lang === 'vi' ? 'Người chơi 1' : 'Player 1' }];
  const stored = storedAll.slice(0, params.has('auto') ? Math.max(1, +(params.get('players') || 1)) : 4);   // bot: exact seat count
  // A default name saved in the other language ("Người chơi 2" after switching to English) follows the current language.
  const langName = (n) => String(n ?? '').replace(/^(Người chơi|Player) (\d+)$/, (_, __, k) => (lang === 'vi' ? 'Người chơi ' : 'Player ') + k);
  const players = stored.slice(0, 4).map((p, i) => ({ name: langName(p.name), race: RACE_KEYS.includes(p.race) ? p.race : defaultRace(i) }));
  const list = h('div', { class: 'plist' });
  const row = (p, i) => {
    const info = raceOf(p.race)[lang];
    return h('div', { class: 'pentry' },
      h('div', { class: 'prow' }, h('span', { class: 'dot', style: `background:${COLORS[i]}` }), h('input', { value: p.name, maxlength: 16, 'data-i': i, oninput: (e) => { players[i].name = e.target.value; } }),
        players.length > 1 ? h('button', { class: 'ghost', onclick: () => { players.splice(i, 1); redraw(); } }, T.remove) : null),
      // All eight races are visible at once as paper chips (pick one per player); the selected race's skill is shown below.
      h('div', { class: 'racechips', role: 'radiogroup', 'aria-label': T.raceLabel },
        ...RACE_KEYS.map((k) => h('button', { type: 'button', disabled: net?.role === 'guest' ? '' : null, class: 'racechip' + (p.race === k ? ' on' : ''), role: 'radio', 'aria-checked': p.race === k ? 'true' : 'false',
          style: `--race:${RACES[k].color}`, title: RACES[k][lang].skill, onclick: () => { players[i].race = k; redraw(); } }, RACES[k][lang].name))),
      h('p', { class: 'small racedesc', style: `border-left-color:${raceOf(p.race).color}` }, `${T.skillTag}: ${info.skill}. ${info.desc}`));
  };
  const redraw = () => { list.innerHTML = ''; players.forEach((p, i) => list.append(row(p, i))); addBtn.hidden = players.length + (net?.guests?.size || 0) >= 4 || net?.role === 'guest'; };
  const addBtn = h('button', { class: 'ghost', onclick: () => { players.push({ name: (lang === 'vi' ? 'Người chơi ' : 'Player ') + (players.length + 1), race: freeRaceIn(players.map((p) => p.race)) }); redraw(); } }, T.add);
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
    timeHint.textContent = tlSel.value === 'auto' ? T.timeAutoNote(DIFF_MIN[d], lo, hi, autoMinutes(lo, d), autoMinutes(hi, d))
      : tlSel.value === '0' ? T.timeNoneNote : T.timeFixed(+tlSel.value);
  };
  const info = h('p', { class: 'small' }, T.loading);
  const file = h('input', { type: 'file', accept: '.json,application/json', onchange: async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); imported = Q.importAny(j); info.textContent = T.imported(imported.length); } catch (err) { info.textContent = String(err); } } });
  loadBanks().then(() => { info.textContent = bankLine(); });
  const cineBox = h('input', { type: 'checkbox', onchange: (e) => store.set('cine', e.target.checked) });
  cineBox.checked = store.get('cine', true);
  const cineLabel = h('label', { class: 'cinetoggle' }, cineBox, T.cineLabel);
  const stats = h('button', { class: 'ghost small', onclick: () => {
    const blob = new Blob([JSON.stringify(store.get('answers', []), null, 1)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'paper-ring-answers.json' }); document.body.append(a); a.click(); a.remove();
  } }, T.exportStats(store.get('answers', []).length));
  // ---- online room (host or guest)
  const status = h('p', { class: 'small netstatus' }), guestList = h('p', { class: 'small' });
  const joinCode = parseJoinSearch(location.search);
  const codeIn = h('input', { class: 'code', placeholder: 'ABC-DE', maxlength: 7, value: joinCode ? formatRoomCode(joinCode) : '' });
  const linkIn = h('input', { class: 'link', readonly: '' }); linkIn.hidden = true;
  const lobby = (names, err) => {
    if (err) { status.textContent = err; return; }
    if (net.role === 'host') {
      const all = [...players.map((p) => p.name), ...net.guests.values()];
      guestList.textContent = net.guests.size ? T.guests(all.join(', ')) : T.noGuests;
      net.room.broadcast({ t: 'lobby', names: all });
    } else guestList.textContent = T.guests((names || []).join(', '));
  };
  const hostBtn = h('button', { class: 'ghost', onclick: async () => {
    status.textContent = T.connecting; hostBtn.disabled = joinBtn.disabled = true;
    try { await createRoom(lobby); attachNetChat(net, (players[0].name || '').trim() || 'Host'); net.localCount = () => players.length; status.textContent = T.roomOpen(formatRoomCode(net.code)); linkIn.value = inviteUrl(net.code); linkIn.hidden = false; lobby(); }
    catch (e) { hostBtn.disabled = joinBtn.disabled = false; status.textContent = e.message === 'taken' ? T.netErr('taken') : T.netErr(e.message); }
  } }, T.createRoom);
  const joinBtn = h('button', { class: 'ghost', onclick: async () => {
    const c = normalizeRoomCode(codeIn.value); if (!isValidRoomCode(c)) { status.textContent = T.badCode; return; }
    status.textContent = T.connecting; hostBtn.disabled = joinBtn.disabled = true; world?.sound.unlock();
    try {
      // A guest keeps company's default name out of the room: use "Khách"/"Guest" unless they typed another name.
      const typed = (players[0].name || '').trim();
      const who = !typed || typed === 'Người chơi 1' || typed === 'Player 1' ? (lang === 'vi' ? 'Khách' : 'Guest') : typed;
      await joinRoom(c, who, lobby); attachNetChat(net, who); status.textContent = T.joined(formatRoomCode(c)); startBtn.hidden = true;
      // The host gives a guest its race (first free one); the chips here would look selectable but do nothing.
      list.querySelectorAll('.racechip').forEach((b) => { b.disabled = true; });
      diffSel.disabled = tlSel.disabled = true;   // v9: the host sets the difficulty and the game time
    }
    catch (e) { hostBtn.disabled = joinBtn.disabled = false; status.textContent = e.message === 'notfound' ? T.noRoom : T.netErr(e.message); }
  } }, T.joinRoom);
  const online = h('details', { class: 'online', open: joinCode ? '' : null }, h('summary', {}, T.online), h('p', { class: 'small' }, T.onlineHelp),
    h('div', { class: 'row' }, hostBtn), linkIn, h('div', { class: 'row' }, codeIn, joinBtn), status, guestList);
  // Seed and region count of the next game (bestiary.pickRegions). Empty seed = a new random game; the seed is shown in the log.
  const seedIn = h('input', { class: 'seedIn', value: params.get('seed') || '', placeholder: L('randomSeed'), inputmode: 'numeric', maxlength: 12, autocomplete: 'off' });
  const rminIn = h('input', { type: 'number', min: 5, max: 12, value: params.get('rmin') || store.get('rmin', 5) });
  const rmaxIn = h('input', { type: 'number', min: 5, max: 12, value: params.get('rmax') || store.get('rmax', 12) });
  const lastSeed = store.get('seed', '');
  const seedRow = h('div', { class: 'seedrow' }, h('label', {}, L('seedLabel'), seedIn), h('label', { class: 'rg' }, L('regions'), rminIn, ' – ', rmaxIn),
    h('p', { class: 'small' }, L('seedHint'), lastSeed ? ' ' + L('lastSeed') + ': ' + lastSeed : ''));
  const startBtn = h('button', { class: 'big', id: 'startBtn', onclick: async () => {
      if (net?.role === 'guest') return;
      store.set('players', players); store.set('challenge', +ch.value || 0); store.set('timer', +tm.value || 0);
      // Guests (online) take the first race nobody at the table has; the host picks races for them.
      const seats = [...players.map((p, i) => ({ name: p.name.trim() || `P${i + 1}`, race: p.race, owner: 'local' })), ...(net?.role === 'host' ? [...net.guests].map(([id, name]) => ({ name, owner: id, race: null })) : [])].slice(0, 4);
      for (const s of seats) if (!s.race) s.race = freeRaceIn(seats.map((x) => x.race).filter(Boolean));
      const rmin = Math.max(5, Math.min(12, +rminIn.value || 5)), rmax = Math.max(rmin, Math.min(12, +rmaxIn.value || 12));
      store.set('rmin', rmin); store.set('rmax', rmax);
      const difficulty = +diffSel.value || 2, timeLimit = tlSel.value === 'auto' ? null : +tlSel.value || 0;
      if (!params.has('auto')) { store.set('diff', difficulty); store.set('tlimit', tlSel.value); }
      cfg = { seed: seedFrom(seedIn.value), rmin, rmax, players: seats.map((p, i) => ({ ...p, color: COLORS[i], effect: raceOf(p.race).effect || null })), challenge: +ch.value || 0, timer: +tm.value || 0, difficulty, timeLimit };
      world?.sound.unlock(); el.hidden = true; await start();
    } }, T.start);
  const sv = net ? null : readSave();
  // The saved board is not the module's current board yet: rebuild it read-only so a 10-region save says "/10", not "/12".
  let resumeArgs = null;
  if (sv) {
    let chapter = 1, total = sv.st.regions?.length || REGIONS.length;
    try {
      const b = buildBoard(sv.st.regions, sv.st.boardSeed, { difficulty: sv.st.difficulty });
      const maxPos = Math.max(...sv.st.players.map((p) => p.pos));
      chapter = (b.NODES[maxPos]?.region ?? 0) + 1; total = b.REGIONS.length;
    } catch { try { chapter = chapterAt(Math.max(...sv.st.players.map((p) => p.pos))) + 1; } catch {} }
    resumeArgs = { players: sv.st.players.length, chapter, total };
  }
  const resumeBtn = !sv ? null : h('div', {}, h('button', { class: 'big', id: 'resumeBtn', onclick: async () => {
    lang = sv.lang === 'en' ? 'en' : 'vi'; store.set('lang', lang); T = UI[lang]; cfg = sv.cfg;
    world?.sound.unlock(); el.hidden = true; await start(sv);
  } }, UI[sv.lang === 'en' ? 'en' : 'vi'].resume(resumeArgs)), h('p', { class: 'small' }, UI[sv.lang === 'en' ? 'en' : 'vi'].resumeNote));
  rminIn.addEventListener('input', updHint); rmaxIn.addEventListener('input', updHint); updHint();
  el.append(h('div', { class: 'sheet setup' },
    h('h1', {}, T.title), h('p', { class: 'sub' }, T.sub),
    h('div', { class: 'langs' }, h('span', {}, T.lang + ': '), ...['vi', 'en'].map((l) => h('button', { class: l === lang ? 'on' : 'ghost', disabled: net ? '' : null, onclick: () => { store.set('players', players); lang = l; store.set('lang', l); netChat?.setLang(); setupScreen(); } }, l === 'vi' ? 'Tiếng Việt' : 'English'))),
    h('h3', {}, T.players), list, addBtn, startBtn,
    h('label', {}, T.challenge, ch), h('label', {}, T.timer, tm),
    h('label', {}, T.diff, diffSel), h('label', {}, T.timeLabel, tlSel), timeHint, seedRow,
    resumeBtn, cineLabel, h('label', {}, T.import, file), info, stats, online,
    h('p', { class: 'small credits' }, T.creditsLine)));
  redraw();
}
async function loadBanks() {
  J.load(); // offline answer judge, about 75 KB, loads in the background
  if (!banks.vi) {
    banks.vi = Q.parseBank(viText, { source: 'vi', lang: 'vi' }); banks.genz = Q.parseBank(genzText, { source: 'genz', lang: 'vi' });
    // Gemini's Vietnamese data: new prompts, plus extra answers for prompts that already exist (see DATA-VI.md).
    [banks.youtube, banks.youtubeAdded] = Q.applyExtensions([...banks.vi, ...banks.genz], Q.parseBank(youtubeText, { source: 'youtube', lang: 'vi' })); [banks.gemini, banks.geminiAdded] = Q.applyExtensions([...banks.vi, ...banks.genz, ...banks.youtube], Q.parseBank(geminiText, { source: 'gemini', lang: 'vi' }));
  }
  banks.lotr = Q.parseBank(lotrText, { source: 'lotr', lang, bilingual: true });
  if (lang !== 'en') return;
  // English: StruggleYang's krillion-dataset (CC BY 4.0, see CREDITS.md). The krillion-solver sheets are not shipped (license pending).
  if (!banks.kr) banks.kr = Q.fromKrillionRows((await import('./data/bank_en_krillion.js')).default);
  banks.en = banks.kr;
}
const bankLine = () => (lang === 'vi' ? T.bankInfo(banks.genz.length, banks.vi.length, banks.lotr.length, banks.gemini.length, banks.youtube.length) : T.bankInfo(banks.en.length, banks.lotr.length));

// ---------------------------------------------------------------- game ------------------------------------------
async function start(saved = null) {
  world.sound.unlock(); world.music.start(); world.lang = lang;
  await loadBanks();
  const parts = lang === 'vi' ? [{ items: banks.genz, weight: 3 }, { items: banks.gemini, weight: 3 }, { items: banks.youtube, weight: 1 }, { items: banks.vi, weight: 2 }] : [{ items: banks.en, weight: 3 }];
  deck = new Q.Deck([...parts, { items: banks.lotr, weight: 1 }, { items: imported, weight: imported.length ? 2 : 0 }], saved ? Date.now() : cfg.seed);
  if (net?.role === 'host') {
    net.started = true; wrapWorldForHost();
    net.room.broadcast({ t: 'start', lang, timer: cfg.timer });
    netChat?.setZ(9); netChat?.setLang();
  }
  if (!saved) cfg.regions = pickRegions(cfg.seed, { min: cfg.rmin, max: cfg.rmax });
  st = saved ? saved.st : R.createGame({ players: cfg.players, challenge: cfg.challenge, seed: cfg.seed, regions: cfg.regions, boardSeed: cfg.seed, difficulty: cfg.difficulty });
  if (!saved) { st.difficulty = cfg.difficulty; st.clock = makeClock(st.regions.length, cfg.difficulty, cfg.timeLimit); }
  st.clock ??= { limit: 0, left: 0, used: 0, warn: 0 };   // a save without a clock: no limit
  R.boardOf(st); world.resetBoard();   // the board of this game is current (REGIONS, NODES...), and the 3D board is rebuilt for it
  if (net?.role === 'host') net.room.broadcast({ t: 'board', regions: st.regions, seed: st.boardSeed, difficulty: st.difficulty });
  // createGame already puts the ring on the Hobbit (or player 0).
  const hobbit = saved ? null : st.players.find((p) => p.race === 'hobbit');
  world.fog?.importSeen?.(saved?.st?.seen); world.setPlayers(st.players); world.reveal(st.revealed, true); world.setActive(st.turn || 0); syncRing();
  for (const q of st.players) if (q.fallen) world.markFallen(q.id);   // a saved game: the fallen are gravestones again
  for (const pid of [...world.riders.keys()]) world.clearRider(pid);
  if (saved) for (const r of st.riders || []) world.placeRider(r.target, r.tile);
  $('#hud').hidden = false; drawHud();
  if (!saved) {
    st.cine = {};   // paper cutscenes already shown in this game (mine once per game; see rollTurn)
    await cine('intro');
    await story(REGIONS[0][lang].name, TEXT[lang].intro + '\n\n' + REGIONS[0][lang].text); st.chapterSeen = 0; if (hobbit) msg(T.hobbitRing(hobbit.name));
  }
  if (!saved) { store.set('seed', String(st.boardSeed)); msg(L('seedLine')(st.boardSeed, st.regions.length)); }
  drawHud(); enableRoll(true); saveGame();
}
function drawHud() {
  if (isHost()) net.room.broadcast({ t: 'st', st: { ...st, _pendingShift: undefined } });
  const p = st.players[st.turn], ci = chapterAt(p.pos);
  $('#chapter').textContent = `${T.chapter} ${ci + 1}/${REGIONS.length} · ${REGIONS[ci][lang].name}`;
  world.music.setChapter(ci); if (st.shadow > (drawHud.sh ?? 0)) world.music.shadowUp(); drawHud.sh = st.shadow; world.music.setShadow(Math.max(st.shadow, clockTense() ? 6 : 0));   // v9: the last 5 minutes sound tense
  const grid = $('#shadow'); grid.innerHTML = ''; grid.append(h('span', { class: 'lbl' }, T.shadow));
  for (let i = 0; i < R.SHADOW_MAX; i++) grid.append(h('i', { class: i < st.shadow ? 'ink' : '' }));
  const pl = $('#players'); pl.innerHTML = '';
  for (const q of st.players) {
    const race = raceOf(q.race);
    const flags = [q.trapped ? '🕸' : '', st.ring?.holder === q.id ? '◎' : '', R.riderFor(st, q.id) ? '♞' : '', q.relics ? '✦'.repeat(q.relics) : ''].join(' ');
    pl.append(h('div', { class: 'pcard' + (q.id === st.turn ? ' on' : '') + (q.fallen ? ' fallen' : ''), style: `--race:${race.color}` }, h('span', { class: 'dot', style: `background:${q.color}` }), h('b', {}, q.name, ' ', h('span', { class: 'race' }, race[lang].name)),
      h('span', { class: 'small' }, `${T.chapterShort} ${chapterAt(q.pos) + 1}/${REGIONS.length} · ${T.depthTotal} ${q.depth} m ${flags}`), q.fallen ? h('span', { class: 'small fallenLine' }, '† ' + T.fallenTag) : null));
  }
  $('#turn').textContent = T.turn(p.name);
  $('#rollBtn').textContent = T.roll;
  drawClock();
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
  if (!c.limit) { el.textContent = `${T.clockFree} · ${mmss(c.used)}`; el.className = 'clockline'; return; }
  el.textContent = T.clockLeft(mmss(c.left));
  el.className = 'clockline' + (c.left < 60 ? ' blink' : '') + (c.left < Math.max(300, c.limit * 0.2) ? ' low' : '');
}
function clockTick() {
  const now = performance.now(), raw = clockMark ? Math.min(60000, now - clockMark) : 0; clockMark = now;
  const c = st?.clock;
  if (!c || st.over || (net && net.role === 'guest') || cineBusy > 0 || !$('#setup').hidden) return;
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
  abortPages(); panelClose(); msg(T.clockOver); drawClock(); drawHud();
  if (!turnBusy) gameOver();   // otherwise the running turn reaches endTurn, which ends the game
}
setInterval(clockTick, 250);
function msg(s) { if (isHost()) net.room.broadcast({ t: 'msg', s }); const el = $('#msg'); el.textContent = s; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); log(s); }
function log(s) { const l = $('#log'); l.prepend(h('div', {}, s)); while (l.children.length > 40) l.lastChild.remove(); }
function enableRoll(on) {
  turnLive = on;
  if (!isHost()) { $('#rollBtn').disabled = !on; return; }
  const owner = on ? ownerOf(st.turn) : 'local';
  $('#rollBtn').disabled = !on || owner !== 'local';
  net.room.broadcast({ t: 'roll', on: false }, on && owner !== 'local' ? owner : undefined);
  if (on && owner !== 'local') { net.room.send(owner, { t: 'roll', on: true }); msg(T.rollWait(st.players[st.turn].name)); }
}
/** Ring marker on the board: on its holder, or lying on its node. */
const syncRing = () => world?.setRing?.(st.ring.holder ?? null, st.ring.node ?? null);
/** A living player who walks onto (or past) the fallen ring picks it up. */
function pickRing(pid, path = []) {
  // R.applyMove records the pickup (holder = pid) before pickRing runs; still move the ring marker onto the pawn.
  if (st.ring.holder === pid) { syncRing(); return; }
  if (st.ring.holder != null || st.ring.node == null) return;
  if (!path.includes(st.ring.node) && st.players[pid].pos !== st.ring.node) return;
  st.ring.holder = pid; st.ring.node = null; syncRing(); msg(T.ringPicked(st.players[pid].name));
}
const ownShadow = (pid, tier, k) => {
  const p = st.players[pid]; let d = k;
  if (d > 0 && p.race === 'hobbit') d = Math.max(0, d - 1);          // Hobbit: own answers add 1 less Shadow
  if (p.race === 'wizard' && RARE_UP.includes(tier)) d -= 1;         // Wizard: Rare or better lowers the Shadow 1 more
  return d;
};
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
  if (p.trapped) {
    if (roll === 5 || roll === 8) { p.trapped = 0; msg(`${p.name}: ${roll} · ${T.trapFree}`); }
    else { p.trapped++; if (p.trapped > 3) { p.trapped = 0; msg(T.trapAuto); } else msg(`${p.name}: ${roll} · ${T.trapStay}`); return endTurn(); }
  }
  // Orc: one extra step per roll, unless that step would overshoot the last space.
  let steps = roll, orc = false;
  if (p.race === 'orc' && probe(pid, roll + 1).note !== 'exact') { steps = roll + 1; orc = true; }
  const plan = await planMove(pid, steps);
  if (plan.note === 'exact') { msg(`${p.name}: ${roll} · ${T.exact}`); return endTurn(); }
  if (plan.freedRider) { R.removeRider(st, pid); world.clearRider(pid); msg(T.riderGone); }
  else if (plan.note === 'rider') msg(T.riderStop);
  else msg(`${p.name}: ${orc ? T.orcStep(roll, steps) : roll}`);
  await world.movePawn(pid, plan.path, st.players.length);
  R.applyMove(st, pid, plan.to, plan.lanes); pickRing(pid, plan.path); world.reveal(st.revealed); drawHud();
  const ci = chapterAt(plan.to);
  if (ci > (st.chapterSeen ?? 0)) {
    st.chapterSeen = ci;
    if (REGIONS[ci].key === 'mine' && !st.cine?.mine) { st.cine = { ...st.cine, mine: true }; await cine('moria'); }
    await story(REGIONS[ci][lang].name, REGIONS[ci][lang].text);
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
  R.nextTurn(st); world.setActive(st.turn); drawHud(); enableRoll(true); saveGame();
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
  const sealed = R.sealedChoice(st, need.nodeId); if (sealed) { msg(L('sealed')); return sealed; }
  const fork = forkAt(need.nodeId) || null;
  const opts = (fork && fork.options) || [];
  if (!opts.length) return need.options[0];
  world.focusFork?.(fork.id);
  // Hint line: danger tag · the branch's own note (autoplay.js reads the tag from this line).
  const i = await choice(T.forkTitle, opts.map((l) => l[lang].name), { actor: pid, fallback: Math.max(0, opts.reduce((best, l, k) => (l.kind !== 'deadly' && (best < 0 || l.len < opts[best].len) ? k : best), -1)),   // the shortest road that is not deadly (a long safe-looking road may fold back)
     hints: opts.map((l) => [T.forkTag[l.kind], l[lang].hint].filter(Boolean).join(' · ')) });   // no length: a long road that folds back must not be guessable
  return opts[i]?.key ?? opts[0].key;
}

// ---------------------------------------------------------------- events ----------------------------------------
// ---- encounters (bestiary.js): the monster or boss of the current event, its effect on each answer ------------------
// `enc` is set by landOn for the event being played; the event functions read it (null on other spaces).
let enc = null, curMods = null, pendingExtra = 0;
const pendingMoves = [];   // relocations already applied to the state (swap, pull): animated after the panel closes
const LOCAL = {
  vi: { randomSeed: 'ngẫu nhiên', seedLabel: 'Hạt giống ván', regions: 'Số vùng (5 đến 12)', seedHint: 'Để trống để có ván ngẫu nhiên. Nhập lại số này rồi chơi để có đúng bản đồ, các vùng và quái.', lastSeed: 'Ván gần nhất',
    seedLine: (s, n) => `Hạt giống ván: ${s} · ${n} vùng. Mở ?seed=${s} để chơi lại đúng ván này.`, sealed: 'Khóa Ngã Rẽ: cả đội phải vào nhánh dài nguy hiểm.', ambush: 'Phục kích thêm một câu hỏi khó.' },
  en: { randomSeed: 'random', seedLabel: 'Game seed', regions: 'Regions (5 to 12)', seedHint: 'Leave empty for a random game. Enter the same number to replay the same map, regions and monsters.', lastSeed: 'Last game',
    seedLine: (s, n) => `Game seed: ${s} · ${n} regions. Open ?seed=${s} to replay this exact game.`, sealed: 'Sealed Fork: the team must take the long peril lane.', ambush: 'Ambush: one more hard question.' },
};
const L = (k) => LOCAL[lang === 'en' ? 'en' : 'vi'][k];
/** Seed from the setup box: a number, any other text (hashed), or empty for a new random seed. */
function seedFrom(text) {
  const t = String(text ?? '').trim();
  if (!t) return (Math.random() * 4294967296) >>> 0 || 1;
  if (/^\d+$/.test(t)) return (+t >>> 0) || 1;
  let x = 2166136261; for (const c of t) x = Math.imul(x ^ c.codePointAt(0), 16777619);
  return (x >>> 0) || 1;
}
/** Guest: the host's board (same regions and layout seed, so the same map). */
function applyBoard(regions, seed, difficulty) { R.boardOf({ regions, boardSeed: seed, difficulty }); world?.resetBoard?.(); }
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
    blurb_vi: E ? `${intro('vi')} ${E.vi}: ${E.descVi}` : intro('vi'), blurb_en: E ? `${intro('en')} ${E.en}: ${E.descEn}` : intro('en') };
};
/** Quiz tier of an answer -> the effect phase. Every accepted answer (plankton up to krillion) is 'right' for the
 *  monster's effect; only a miss is 'wrong'. Reward and difficulty still follow the tier (OUTCOME, quizMods). */
const phaseOf = (tier) => (tier && tier !== 'miss' ? 'right' : 'wrong');
/** Apply the encounter's effect to one answer. Relocations and team shifts are queued; the returned overrides
 *  (shadow, move: null = normal) are for the caller. */
function encounterFx(pid, tier) {
  if (!enc) return { shadow: null, move: null, extraQ: 0 };
  const fx = resolveEffect(st, pid, enc.effect, phaseOf(tier));
  for (const m of fx.moves) if (m.path?.length) pendingMoves.push(m);
  for (const t of fx.teamShifts) { const s = R.planShift(st, t.pid, t.k); if (s.path.length) (st._pendingShift ??= []).push({ pid: t.pid, s }); }
  pendingExtra += fx.extraQ || 0;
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
  if (!mods.difficulty) return deck.draw();
  let best = null, bs = 0;
  for (let i = 0; i < 6; i++) { const p = deck.draw(), s = goodShare(p); if (!best || (mods.difficulty === 'easy' ? s > bs : s < bs)) { best = p; bs = s; } }
  return best;
}
function takeMods() { const m = curMods || quizMods(st, enc ? enc.effect : null); curMods = null; return m; }
/** Ambush: one extra hard question after the encounter. A miss adds one Shadow. */
async function extraQuestion(pid) {
  const p = st.players[pid], prompt = drawQ('hard');
  const r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  p.depth += Q.POINTS[r.tier]; p.answers++;
  const bad = r.tier === 'miss'; if (bad) R.addShadow(st, 1);
  await result(prompt, r, L('ambush') + (bad ? T.shadowUp(1) : '')); drawHud();
}
async function landOn(pid, type) {
  const p = st.players[pid];
  if (type === 'path' || type === 'start') return;
  if (type === 'loop') return loopBack(pid);
  const card = type === 'trial' ? DANGER[Math.floor(R.rnd(st) * DANGER.length)] : null;
  enc = encounterOf(type, chapterAt(p.pos)); pendingExtra = 0;
  if (window.__game && enc) (window.__game.encounters ??= []).push({ t: type, m: enc.monster, fx: enc.effect, r: REGIONS[chapterAt(p.pos)].key });
  await world.dive(p.pos, { kind: type, sign: card?.sign, color: p.color, race: p.race, monster: enc, info: enc ? encInfo(enc) : null });
  panelOpen();
  try {
    // the monster, its name and what its effect does, before the event's own page
    if (enc) await say(NAMES[enc.monster]?.[lang === 'en' ? 'en' : 'vi'] ?? enc.monster, `${lang === 'en' ? enc.introEn : enc.introVi}\n\n${encName()}: ${EFFECTS[enc.effect]?.[lang === 'en' ? 'descEn' : 'descVi'] || ''}`, { badge: card ? '◆'.repeat(card.n) : undefined, actor: pid });
    if (type === 'trial') await trial(pid, card);
    else if (type === 'peril') await peril(pid);
    else if (type === 'trap') await trap(pid);
    else if (type === 'nazgul') await nazgul(pid);
    else if (type === 'haven') { R.addShadow(st, -1); drawHud(); await say(REGIONS[chapterAt(p.pos)][lang].name, T.haven); world.react(true); await wait(400); }
    else if (type === 'boon') await boon(pid);
    else if (type === 'deadly') await deadly(pid);
    else if (type === 'gate') await gate(pid);
    else if (type === 'doom') await doom(pid);
    for (let i = 0; i < pendingExtra && !st.over; i++) await extraQuestion(pid);
  } finally { panelClose(); await world.surface(); await flushShifts(); enc = null; pendingExtra = 0; }
  // paper cutscenes queued by this space (ring fell, a sacrifice): shown on the board, after the panel closed
  for (const [id, names] of pendingCine.splice(0)) await cine(id, names);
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

const dangerTitle = (card) => `${T.danger}: ${card[lang]}`;
async function trial(pid, card) {
  const p = st.players[pid];
  await say(dangerTitle(card), T.youAnswer(p.name), { badge: `${'◆'.repeat(card.n)}` });
  const prompt = drawQ();
  let res = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  world.react(Q.TIERS.indexOf(res.tier) >= 3);
  let cancel = false;
  if (res.tier === 'miss' && liveCount() > 1) cancel = await rescue(prompt, pid, [res.input]);
  await applyOutcome(pid, res, card.n, { cancel, prompt });
}
const liveCount = () => st.players.filter((q) => !q.fallen).length;
async function applyOutcome(pid, res, n, { cancel = false, prompt, quiet = false } = {}) {
  const p = st.players[pid], o = R.OUTCOME[res.tier];
  let move = o.move(n), shadow = ownShadow(pid, res.tier, o.shadow);
  if (enc && !cancel) { const fx = encounterFx(pid, res.tier); if (fx.shadow != null) shadow = fx.shadow; if (fx.move != null) move = fx.move; move += fx.moveAdd || 0; }
  if (res.tier === 'miss' && !cancel && p.relics) { if (await choice(T.relic(p.relics), [T.useRelic, T.skip], { actor: pid, fallback: 1 }) === 0) { p.relics--; cancel = true; msg(T.relicUsed); } }
  if (cancel) { move = 0; shadow = 0; }
  const pts = Q.POINTS[res.tier]; p.depth += pts; p.answers++; if (o.relic) p.relics++;
  const effect = T.move(move) + T.shadowUp(shadow) + (enc && !cancel ? ' · ' + encName() : '');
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
  const prompt = drawQ(); await say(REGIONS[chapterAt(st.players[pid].pos)][lang].name, T.peril);
  const used = [], fails = [];
  // Only the living answer; the one who landed starts.
  const live = st.players.filter((q) => !q.fallen), at = Math.max(0, live.findIndex((q) => q.id === pid));
  const order = live.map((_, k) => live[(at + k) % live.length]);
  let shadowTotal = 0;
  for (const q of order) {
    const r = await ask(prompt, q.id, { title: T.youAnswer(q.name), exclude: used }); used.push(r.input);
    q.depth += Q.POINTS[r.tier]; q.answers++;
    const fx = enc ? encounterFx(q.id, r.tier) : null; pushShift(q.id, fx?.move);
    const sh = fx?.shadow ?? ownShadow(q.id, r.tier, r.tier === 'miss' ? 1 : 0); shadowTotal += sh;
    if (r.tier === 'miss') fails.push(q);
    await result(prompt, r, r.tier === 'miss' ? T.shadowUp(sh).replace(' · ', '') : T.tierName[r.tier], { short: true, actor: q.id });
  }
  world.react(!fails.length);
  if (!fails.length) { const s = R.planShift(st, pid, 2); st._pendingShift = st._pendingShift || []; st._pendingShift.push({ pid, s }); msg(T.perilAll + ' ' + T.move(2)); }
  else msg(T.perilSome(fails.length));
  R.addShadow(st, shadowTotal);
  await say(fails.length ? T.perilSome(fails.length) : T.perilAll, fails.length ? '' : T.move(2)); drawHud();
}
async function trap(pid) {
  const p = st.players[pid]; await say(REGIONS[chapterAt(p.pos)][lang].name, T.trapQuiz);
  const prompt = drawQ(); const r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  const good = Q.TIERS.indexOf(r.tier) >= 3; world.react(good);
  p.depth += Q.POINTS[r.tier]; p.answers++;
  const fox = !good && p.effect === 'trapImmune';   // Brokentail Foxkin: a trap never keeps them back a turn
  if (!good && !fox) p.trapped = 1;
  const fx = enc ? encounterFx(pid, r.tier) : null; pushShift(pid, fx?.move);
  const sh = fx?.shadow ?? ownShadow(pid, r.tier, r.tier === 'miss' ? 1 : 0); R.addShadow(st, sh);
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
  } else if (p.effect === 'riderImmune') { text = T.nazgulGlide; }   // Ravenkin: the rider never blocks this pawn
  else { const tile = R.placeRider(st, pid); world.placeRider(pid, tile); text = T.nazgulBlock; if (r.tier === 'miss') { const sh = ownShadow(pid, r.tier, 1); R.addShadow(st, sh); text += T.shadowUp(sh); } }
  await result(prompt, r, text); drawHud();
}
/** Boon space: two of the three rewards are drawn at random; the player picks one. */
async function boon(pid) {
  const p = st.players[pid];
  const drop = Math.floor(R.rnd(st) * 3), kinds = ['move', 'shadow', 'relic'].filter((_, i) => i !== drop);
  const label = { move: T.boonMove, shadow: T.boonShadow, relic: T.boonRelic };
  const i = await choice(T.boonTitle, kinds.map((k) => label[k]), { actor: pid, fallback: 0 });
  const k = kinds[i] ?? kinds[0];
  if (k === 'move') { st._pendingShift = st._pendingShift || []; st._pendingShift.push({ pid, s: R.planShift(st, pid, 2) }); }
  else if (k === 'shadow') R.addShadow(st, -1);
  else p.relics++;
  msg(`${p.name}: ${label[k]}`); drawHud();
}
/** Deadly space: one hard question (Rare or better). A miss is a fall, unless a relic or stone skin saves the player. */
async function deadly(pid) {
  const p = st.players[pid];
  await say(T.deadlyTitle, T.deadlyQ, { actor: pid });
  const prompt = drawQ(); const r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  const pass = Q.TIERS.indexOf(r.tier) >= 4; world.react(pass);
  p.depth += Q.POINTS[r.tier]; p.answers++;
  const fx = encounterFx(pid, r.tier); if (fx.shadow != null) R.addShadow(st, fx.shadow); if (pass) pushShift(pid, fx.move);
  if (pass) { await result(prompt, r, T.deadlyPass); return; }
  if (p.race === 'dwarf' && !p.stone) { p.stone = true; R.addShadow(st, 1); await result(prompt, r, T.deadlyStone(p.name)); drawHud(); return; }
  if (p.relics && await choice(T.relic(p.relics), [T.deadlyUseRelic, T.skip], { actor: pid, fallback: 1 }) === 0) { p.relics--; msg(T.deadlySaved(p.name)); await result(prompt, r, T.deadlySaved(p.name)); return; }
  if (st.ring.holder === pid) pendingCine.push(['ringfall', { who: p.name }]);
  R.fallPlayer(st, pid); world.markFallen(pid); syncRing();
  msg(T.fallenMsg(p.name)); await result(prompt, r, T.deadlyFall(p.name)); drawHud();
}
/** Sacrifice Gate (last space of a Deadly lane). Hold the gate: this one falls, the others jump to the far side.
 *  Or dare one question: Rare or better passes with a relic, a miss sends the player back to the fork. */
async function gate(pid) {
  const p = st.players[pid];
  await say(T.gateTitle, T.gateQ, { actor: pid });
  const i = await choice(T.gateTitle, [T.gateStay, T.gateDare], { actor: pid, fallback: 1 });
  if (i === 0) {
    const g = R.gateSacrifice(st, pid);
    pendingCine.push(['sacrifice', { who: p.name }]);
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
  const prompt = drawQ(); const r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  const pass = Q.TIERS.indexOf(r.tier) >= 4; world.react(pass);
  p.depth += Q.POINTS[r.tier]; p.answers++;
  const fxg = encounterFx(pid, r.tier); if (fxg.shadow != null) R.addShadow(st, fxg.shadow);
  if (pass) {
    p.relics++;
    const to = nextOf(p.pos)[0];
    if (to != null) { await world.movePawn(pid, [to], st.players.length); R.applyMove(st, pid, to); }
    await result(prompt, r, T.gatePass); drawHud(); return;
  }
  R.addShadow(st, 2);
  // Step back to the fork that owns this gate, walking prevOf along the node's chain (the last fork on it).
  const chain = NODES[p.pos].chain;
  const forkNode = chain.length ? chain[chain.length - 1][0] : null;
  if (forkNode != null) {
    const back = []; let cur = p.pos, ok = true;
    while (cur !== forkNode) { const pv = prevOf(cur)[0]; if (pv == null) { ok = false; break; } cur = pv; back.push(cur); }
    if (ok && back.length) { await world.movePawn(pid, back, st.players.length); R.applyMove(st, pid, forkNode); }
  }
  await result(prompt, r, T.gateFail); drawHud();
}
async function doom(pid) {
  const p = st.players[pid];
  if (st.ring.holder !== pid) { await say(T.doomWaitTitle, T.doomWait(p.name), { actor: pid }); return; }
  await say(REGIONS[REGIONS.length - 1][lang].name, T.doomQuiz, { actor: pid });
  const prompt = drawQ(); const r = await ask(prompt, pid, { title: T.youAnswer(p.name) });
  const good = Q.TIERS.indexOf(r.tier) >= 3; world.react(good); p.depth += Q.POINTS[r.tier];
  const fxd = encounterFx(pid, r.tier); if (fxd.shadow != null) R.addShadow(st, fxd.shadow);
  if (good) {
    await result(prompt, r, T.tierNote[r.tier]);
    await choice(T.title, [T.shout], { big: true, actor: pid });
    st.over = { win: true, pid }; world.sound.flap({ size: 1, up: true }); return;
  }
  await result(prompt, r, T.doomFail + ' ' + T.move(-3) + T.shadowUp(1));
  st._pendingShift = [{ pid, s: R.planShift(st, pid, -3) }]; R.addShadow(st, 1); drawHud();
}
async function gameOver() {
  if (overShown) return; overShown = true;
  enableRoll(false); store.set('save', null);
  const timeout = st.over.reason === 'time';
  window.__game.over = { win: !!st.over.win, reason: st.over.reason || null, scores: st.players.map((q) => q.depth), used: Math.round(st.clock?.used || 0), limit: st.clock?.limit || 0, difficulty: st.difficulty ?? 2 };
  await cine(st.over.win ? 'victory' : 'defeat', { who: st.players[st.over.pid ?? 0]?.name ?? '' }, { reason: st.over.reason });
  if (st.over.win) { world.celebrate(); world.music.win(); const w = st.players[st.over.pid]; await story(T.win, TEXT[lang].win(w.name) + '\n\n' + scoreLine(), { end: true }); }
  else { world.music.lose(); await story(timeout ? T.timeOut : T.lose, (timeout ? T.timeOutText : TEXT[lang].lose) + '\n\n' + scoreLine(), { end: true }); }
  if (!params.has('auto')) location.reload();
}
const scoreLine = () => st.players.map((q) => `${q.name}: ${q.depth} m`).join(' · ') + '\n\n' + statLine();
/** End page: time used (of the limit, when there is one) and the difficulty. */
const statLine = () => `${T.usedTime}: ${mmss(st.clock?.used || 0)}${st.clock?.limit ? ' / ' + mmss(st.clock.limit) : ''} · ${T.diffLabel}: ${T.diffNames[(st.difficulty ?? 2) - 1]}`;

// ---------------------------------------------------------------- panel UI --------------------------------------
// Every interactive page is a renderer in UIS. ui(kind, args, actor) shows it to everyone; only the device that owns
// the acting seat gets the live buttons (offline: this device). The host waits for that device's answer.
const panel = () => $('#panel');
// panelWant guards the slide animation: a close that comes before the next frame must win over the open (slow devices).
let panelWant = false;
function panelOpen(silent) { if (isHost() && !silent) net.room.broadcast({ t: 'panel', open: true }); panelWant = true; panel().hidden = false; requestAnimationFrame(() => { if (panelWant) panel().classList.add('open'); }); }
function panelClose(silent) { if (isHost() && !silent) net.room.broadcast({ t: 'panel', open: false }); panelWant = false; panel().classList.remove('open'); setTimeout(() => { if (!panelWant) panel().hidden = true; }, 350); }
function fill(...kids) { const b = $('#panelBody'); b.innerHTML = ''; b.append(...kids); }
const waitLine = (o) => (o.live ? '' : h('p', { class: 'small waitline' }, T.waitFor(o.wait == null ? T.hostName : st?.players?.[o.wait]?.name || T.hostName)));
const lock = (o, ...btns) => { if (!o.live) for (const b of btns) b.disabled = true; return btns; };
const once = (o) => { let used = false; return (v) => { if (used || !o.live) return; used = true; o.done(v); }; };
const srcLine = (p) => p.source === 'krillion' ? `Krillion Daily Dive #${p.dive} · StruggleYang dataset, CC BY 4.0`
  : p.source === 'youtube' ? T.youtubeRarity + extraLine(p, 'gemini')
  : p.source === 'gemini' ? T.geminiRarity
  : p.source === 'genz' || p.source === 'vi' ? T.viRarity + extraLine(p, 'gemini') + extraLine(p, 'youtube') : '';
const extraLine = (p, src) => (p.answers.some((a) => a.src === src) ? ' · ' + (src === 'youtube' ? T.youtubeExtra : T.geminiExtra) : '');
const UIS = {
  say({ title, text, badge }, o) {
    const go = once(o); const [btn] = lock(o, h('button', { class: 'big', onclick: () => go() }, T.next));
    fill(badge ? h('div', { class: 'badge' }, badge) : '', h('h2', {}, title), ...(text ? String(text).split('\n\n').map((t) => h('p', { class: 'story' }, t)) : []), btn, waitLine(o)); if (o.live) btn.focus();
  },
  note({ title, text }) { fill(h('h2', { class: 'q' }, title), text ? h('p', { class: 'small' }, text) : ''); },
  choice({ title, options, big, hints }, o) {
    const go = once(o);
    const btns = lock(o, ...options.map((t, i) => h('button', { class: big ? 'big shout' : i ? 'ghost' : 'big', onclick: () => go(i) }, t)));
    fill(h('h2', {}, title), ...btns.map((b, i) => h('div', { class: 'choice' }, b, hints?.[i] ? h('p', { class: 'small lanehint' }, hints[i]) : '')), waitLine(o));
  },
  ask({ prompt, pid, title, exclude = [], allowSkip, timer: secs, elfHint, muted }, o) {
    const p = st.players[pid], go = once(o);
    let done = false, timer = null, left = secs;
    const input = h('input', { class: 'answer', placeholder: o.live ? T.answerPh : T.answering(p.name), autocomplete: 'off', spellcheck: 'false' });
    const bar = h('div', { class: 'timer' }, h('i'));
    const warn = h('p', { class: 'warn' });
    const finish = (raw, gaveUp) => {
      if (done) return; const s = String(raw || '').trim().slice(0, 120);
      if (!gaveUp && s) {
        const hit = Q.lookup(prompt, s);
        const dup = exclude.some((x) => x && (Q.keyOf(x) === Q.keyOf(s) || (hit && Q.lookup(prompt, x)?.matched === hit.matched)));
        if (dup) { warn.textContent = T.dup; input.select(); return; }
      }
      done = true; clearInterval(timer); input.disabled = true; go({ raw: s, gaveUp: gaveUp || false });
    };
    const submit = h('button', { class: 'big', onclick: () => finish(input.value) }, T.submit);
    const give = h('button', { class: 'ghost', onclick: () => finish('', allowSkip ? 'skip' : true) }, allowSkip ? T.skip : T.giveup);
    lock(o, submit, give); if (!o.live) input.disabled = true;
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') finish(input.value); });
    fill(h('div', { class: 'who' }, h('span', { class: 'dot', style: `background:${p.color}` }), title || T.youAnswer(p.name)),
      h('h2', { class: 'q' }, prompt.q), prompt.hint && !muted ? h('p', { class: 'hint' }, prompt.hint) : '',
      elfHint && o.live ? h('p', { class: 'hint elf' }, elfHint) : '',
      exclude.filter(Boolean).length ? h('p', { class: 'small' }, `${T.used} ${exclude.filter(Boolean).join(', ')}`) : '',
      secs && o.live ? bar : '', input, warn, h('div', { class: 'row' }, submit, give), waitLine(o), h('p', { class: 'small src' }, srcLine(prompt)));
    if (!o.live) return;
    if (window.__game) window.__game.prompt = prompt;
    input.focus();
    if (secs) timer = setInterval(() => { left -= 0.1; bar.firstChild.style.width = `${Math.max(0, left / secs) * 100}%`; if (left <= 0) { warn.textContent = T.timeUp; finish(input.value || '', input.value ? false : true); } }, 100);
  },
  pick({ prompt, s, solo, offer = [] }, o) {
    const go = once(o);
    fill(h('h2', { class: 'q' }, prompt.q), h('p', { class: 'answerEcho' }, `“${s}”`), h('p', {}, offer.length ? T.didYouMean : T.unlisted),
      ...lock(o, ...offer.map((n, i) => h('button', { class: 'offer', onclick: () => go(i) }, T.meant(n))),
        h('button', { class: offer.length ? 'ghost' : 'big', onclick: () => go(true) }, solo ? T.unlistedSolo : T.unlistedGroup), h('button', { class: 'ghost', onclick: () => go(false) }, T.unlistedNo)), waitLine(o));
  },
  result({ prompt, r, effect, short }, o) {
    const go = once(o), tier = r.tier, pts = Q.POINTS[tier];
    // Only the depth tier is shown after an answer, never the sheet of answers (owner's request, v8 round 6).
    const [btn] = lock(o, h('button', { class: 'big', onclick: () => go() }, T.next));
    fill(h('div', { class: 'tier t-' + tier }, T.tierName[tier]), h('p', { class: 'answerEcho' }, r.input ? `“${r.input}”` : '—'),
      r.matched && r.matched !== r.input ? h('p', { class: 'small' }, T.matched(r.matched) + (r.exact ? '' : ' ' + T.fuzzy)) : '',
      h('p', {}, T.tierNote[tier]), pts ? h('p', { class: 'depth' }, T.depth(pts)) : '', effect ? h('p', { class: 'effect' }, effect) : '',
      btn, waitLine(o));
    if (o.live) btn.focus();
  },
};
// Answer that a page gets when the device that owns it leaves the room.
const FALLBACK = { say: undefined, result: undefined, choice: (a) => a.fallback ?? a.options.length - 1, ask: (a) => ({ raw: '', gaveUp: a.allowSkip ? 'skip' : true }), pick: false };
// What the host accepts back from a guest for each page.
const VALID = {
  say: () => undefined, result: () => undefined,
  choice: (v, a) => (Number.isInteger(v) && v >= 0 && v < a.options.length ? v : FALLBACK.choice(a)),
  pick: (v, a) => (v === true || (Number.isInteger(v) && v >= 0 && v < (a.offer?.length || 0)) ? v : false),
  ask: (v, a) => ({ raw: typeof v?.raw === 'string' ? v.raw.slice(0, 120) : '', gaveUp: v?.gaveUp === 'skip' && a.allowSkip ? 'skip' : v?.gaveUp === true }),
};
let uiSeq = 0; const waiting = new Map();
const ownerOf = (pid) => (pid == null ? 'local' : cfg.players[pid]?.owner || 'local');
const fallbackOf = (kind, args) => (kind === 'choice' ? FALLBACK.choice(args) : kind === 'ask' ? FALLBACK.ask(args) : kind === 'pick' ? false : undefined);
// v9: local pages still waiting for a click (resolve -> fallback). abortPages() answers them all when the time runs out.
const openPages = new Map();
function abortPages() {
  for (const [fin, fb] of [...openPages]) fin(fb());
  for (const [id, w] of [...waiting]) { waiting.delete(id); w.res(fallbackOf(w.kind, w.args)); }
}
function ui(kind, args, actor = st?.turn) {
  if (st?.over) return Promise.resolve(fallbackOf(kind, args));   // no new page once the game is over
  const owner = isHost() ? ownerOf(actor) : 'local';
  if (isHost()) net.room.broadcast({ t: 'ui', kind, args, live: false, who: actor ?? null }, owner === 'local' ? undefined : owner);
  if (owner === 'local') return new Promise((res) => {
    const fin = (v) => { openPages.delete(fin); res(v); };
    openPages.set(fin, () => fallbackOf(kind, args));
    UIS[kind](args, { live: true, done: fin });
  });
  const id = ++uiSeq;
  UIS[kind](args, { live: false, wait: actor });
  net.room.send(owner, { t: 'ui', id, kind, args, live: true });
  return new Promise((res) => waiting.set(id, { owner, kind, args, res }));
}
function show(kind, args) { if (isHost()) net.room.broadcast({ t: 'ui', kind, args, live: false }); UIS[kind](args, { live: false }); }
function say(title, text, { badge, actor } = {}) { return ui('say', { title, text, badge }, actor); }
function choice(title, options, { big, actor, fallback, hints } = {}) {
  const wasHidden = !panelWant; if (wasHidden) panelOpen();
  return ui('choice', { title, options, big, fallback, hints }, actor).then((i) => { if (wasHidden) panelClose(); return i; });
}
function result(prompt, r, effect, { short, actor } = {}) { return ui('result', { prompt, r: { tier: r.tier, input: r.input, matched: r.matched, exact: r.exact }, effect, short }, actor); }
function story(title, text, { end } = {}) {
  if (st?.over && !end) return Promise.resolve();   // the game is over (time ran out): only the end page is shown
  if (isHost()) net.room.broadcast({ t: 'story', title, text, end: !!end });
  return new Promise((res) => {
    const el = $('#story'); el.hidden = false; el.innerHTML = '';
    const btn = h('button', { class: 'big', onclick: () => { el.hidden = true; if (isHost()) net.room.broadcast({ t: 'storyClose' }); res(); } }, T.next);
    el.append(h('div', { class: 'sheet storysheet' }, h('h2', {}, title), ...text.split('\n\n').map((t) => h('p', {}, t)), btn)); btn.focus();
  });
}
/** Ask one player one prompt. Resolves { tier, input, matched, exact, skipped }. */
async function ask(prompt, pid, { title, exclude = [], allowSkip = false } = {}) {
  window.__game.prompt = prompt;
  const mods = takeMods();
  const { raw, gaveUp } = await ui('ask', { prompt, pid, title: title || T.youAnswer(st.players[pid].name), exclude, allowSkip, timer: mods.timeLimit || cfg.timer, muted: !!mods.muteHints, elfHint: st.players[pid].race === 'elf' && !mods.muteHints ? elfHintFor(prompt) : null }, pid);
  const s = (raw || '').trim();
  let res;
  if (gaveUp || !s) res = { tier: 'miss', input: s, skipped: gaveUp === 'skip' };
  else res = Q.lookup(prompt, s) || learned(prompt, s) || modelHit(prompt, s) || await judgeUnlisted(prompt, s);
  if (!res.skipped && !st?.over) recordAnswer(prompt, res);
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
/** Matching, all offline: quiz.js rules first, then answers this group already accepted, then the small model (judge.js),
 *  then the group vote, where the model's best guesses are offered as "did you mean". */
function modelHit(prompt, s) {
  const j = J.judge(prompt, s); if (!j.accept) return null;
  return { tier: j.accept.a.tier, input: s, matched: j.accept.name, exact: false, how: 'model' };
}
const learnKey = (prompt) => (prompt.source || '') + '|' + Q.keyOf(prompt.q);
function learned(prompt, s) {
  const t = store.get('learned', {})[learnKey(prompt)]?.[Q.keyOf(s)]; if (!t) return null;
  msg(T.learnedHit); return { tier: t, input: s, matched: s, exact: false, unlisted: true, how: 'learned' };
}
function learn(prompt, s, tier) {
  if (params.has('auto')) return;
  const all = store.get('learned', {}), k = learnKey(prompt); (all[k] ??= {})[Q.keyOf(s)] = tier;
  const keys = Object.keys(all); if (keys.length > 400) delete all[keys[0]];
  store.set('learned', all);
}
async function judgeUnlisted(prompt, s) {
  const solo = st.players.length === 1, cap = solo ? 'rare' : 'deep';
  const offer = J.ready() ? J.judge(prompt, s).offer.map((o) => ({ name: o.name, tier: o.a.tier })) : Q.suggest(prompt, s);
  // Online, the host decides for the group (the host is the referee); offline, the players at this device do.
  const pick = await ui('pick', { prompt, s, solo, offer: offer.map((o) => o.name) }, isHost() ? null : st.turn);
  if (Number.isInteger(pick) && offer[pick]) return { tier: offer[pick].tier, input: s, matched: offer[pick].name, exact: false, how: 'offer' };
  if (pick !== true) return { tier: 'miss', input: s };
  const tier = Q.unlistedTier(prompt, cap); learn(prompt, s, tier);
  return { tier, input: s, matched: s, exact: false, unlisted: true, how: 'vote' };
}
/** Real answers, kept in this browser, so the estimated Vietnamese rarity can be recalibrated (tools/recalibrate.mjs). */
function recordAnswer(prompt, r) {
  if (params.has('auto')) return;
  const log = store.get('answers', []);
  log.push({ src: prompt.source, q: prompt.q, a: r.input, tier: r.tier, m: r.matched || null, u: !!r.unlisted, t: Date.now() });
  store.set('answers', log.slice(-5000));
}

// ---------------------------------------------------------------- online ----------------------------------------
const isHost = () => net?.role === 'host' && net.started;
const WORLD_METHODS = ['reveal', 'setPlayers', 'setActive', 'movePawn', 'placeRider', 'clearRider', 'dive', 'react', 'surface', 'celebrate', 'markFallen', 'setRing', 'focusFork', 'loopBack'];
function wrapWorldForHost() {
  for (const m of WORLD_METHODS) { if (typeof world[m] !== 'function') continue; const f = world[m].bind(world); world[m] = (...a) => { if (isHost()) net.room.broadcast({ t: 'w', m, a }); return f(...a); }; }
}
/** Host: a guest left. Its seat is played from the host's device from now on. */
function hostPeerLeft(id) {
  net.guests.delete(id);   // also mid-game: a guest who left must not stay in the room list (names, lobby count)
  if (!net.started) { net.onLobby?.(); return; }
  for (const [k, p] of cfg.players.entries()) if (p.owner === id) { p.owner = 'local'; msg(T.left(st.players[k].name)); }
  for (const [wid, w] of [...waiting]) if (w.owner === id) { waiting.delete(wid); const f = FALLBACK[w.kind]; w.res(typeof f === 'function' ? f(w.args) : f); }
  if (turnLive) enableRoll(true);
}
function hostMessage(from, m) {
  if (m.t === 'hello') {
    const name = String(m.name || '').trim().slice(0, 16) || 'Guest';
    if (net.started || net.guests.size + net.localCount() >= 4) return net.room.send(from, { t: 'full' });
    net.guests.set(from, name); net.onLobby?.(); return;
  }
  if (!net.started) return;
  if (m.t === 'uiRes') { const w = waiting.get(m.id); if (!w || w.owner !== from) return; waiting.delete(m.id); return w.res(VALID[w.kind](m.value, w.args)); }
  if (m.t === 'doRoll' && turnLive && ownerOf(st.turn) === from) rollTurn();
}
let guestQueue = Promise.resolve();
function guestMessage(from, m) { guestQueue = guestQueue.then(() => guestHandle(m)).catch((e) => console.error(e)); }
async function guestHandle(m) {
  switch (m.t) {
    case 'lobby': net.onLobby?.(m.names); return;
    case 'full': net.onLobby?.(null, T.roomFull); return;
    case 'start':
      lang = m.lang === 'en' ? 'en' : 'vi'; T = UI[lang]; document.documentElement.lang = lang; world.lang = lang;
      netChat?.setZ(9); netChat?.setLang();
      cfg = { timer: m.timer, players: [] }; net.started = true; $('#setup').hidden = true; $('#hud').hidden = false; $('#rollBtn').disabled = true; return;
    case 'w': if (WORLD_METHODS.includes(m.m)) return world[m.m](...(Array.isArray(m.a) ? m.a : [])); return;
    case 'board': applyBoard(m.regions, m.seed, m.difficulty); return;
    case 'st': if (m.st?.regions) applyBoard(m.st.regions, m.st.boardSeed, m.st.difficulty); st = m.st; drawHud(); return;
    case 'clk': if (st?.clock && Number.isFinite(+m.left) && Number.isFinite(+m.used)) { st.clock.left = +m.left; st.clock.used = +m.used; drawClock(); } return;
    case 'msg': msg(String(m.s)); return;
    case 'die': return showDie(m.n | 0);
    case 'story': story(String(m.title), String(m.text), { end: !!m.end }).then(() => { if (m.end) location.reload(); }); return;
    case 'storyClose': { const el = $('#story'); if (!el.hidden) el.querySelector('button')?.click(); return; }
    case 'panel': return m.open ? panelOpen() : panelClose();
    case 'ui': if (Object.hasOwn(UIS, m.kind)) UIS[m.kind](m.args, m.live ? { live: true, done: (v) => net.room.send(HOST_ID, { t: 'uiRes', id: m.id, value: v }) } : { live: false, wait: m.who }); return;
    case 'roll': $('#rollBtn').disabled = !m.on; if (m.on) $('#rollBtn').focus(); return;
  }
}
async function createRoom(onLobby) {
  const code = generateRoomCode();
  const room = await openRoom('host', code, netKind);
  net = { role: 'host', room, code, guests: new Map(), started: false, onLobby, localCount: () => 1 };
  room.onMessage(hostMessage); room.onLeave(hostPeerLeft);
  window.__game.net = net; return net;
}
async function joinRoom(code, name, onLobby) {
  const room = await openRoom('guest', code, netKind);
  net = { role: 'guest', room, code, started: false, onLobby };
  room.onMessage(guestMessage);
  room.onLeave(() => { msg(T.hostLeft); detachNetChat(); story(T.hostLeft, T.hostLeftText).then(() => location.reload()); });
  room.send(HOST_ID, { t: 'hello', name });
  window.__game.net = net; return net;
}
// Online chat and voice (netchat): main.js only attaches them around openChat/initChat/initVoice; the channel
// messages ride room.onMessage inside net.js and never pass through hostMessage/guestMessage.
let netChat = null, netVoice = null, netHub = null;
function attachNetChat(n, myName) {
  netHub = openChat(n.room, { isHost: n.role === 'host', name: myName, nameOf: (id) => n.guests?.get(id) ?? null, onLine: (l) => netChat.add(l.from, l.text, l.kind) });
  netChat = initChat({ send: (t) => netHub.say(t), myName, lang: () => lang });
  netChat.setZ(25);   // setup screen is a z 20 sheet; during the game it drops to 9 in start(), under HUD buttons (z 10)
  netVoice = initVoice(n, { lang: () => lang, myName: () => myName, nameOf: (id) => n.guests?.get(id) ?? null });
  document.body.append(netVoice.el);
}
function detachNetChat() { try { netVoice?.destroy(); netHub?.close(); } catch {} }

// ---------------------------------------------------------------- boot ------------------------------------------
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
    if (net?.role === 'guest') { $('#rollBtn').disabled = true; net.room.send(HOST_ID, { t: 'doRoll' }); } else rollTurn();
  });
  document.addEventListener('keydown', (e) => { if (e.code === 'Space' && !$('#rollBtn').disabled && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); $('#rollBtn').click(); } });
  $('#soundBtn').addEventListener('click', () => { world.sound.unlock(); world.sound.setMuted(!world.sound.muted); $('#soundBtn').classList.toggle('off', world.sound.muted); });
  $('#fxBtn').addEventListener('click', () => { store.set('lowfx', !lowfx); location.reload(); });
  $('#fxBtn').classList.toggle('off', lowfx);
  // debug hooks (tests drive a scenario with these; the game itself never calls them from outside)
  window.__game = { get st() { return st; }, get seed() { return st?.boardSeed ?? null; }, get deck() { return deck; }, rollTurn, flushShifts, Q, R, J, banks, landOn, pickRing, cine, endTurn, saveGame, choice, msg };
  setupScreen();
  if (params.has('auto')) import('./autoplay.js').then((m) => m.start(window.__game, params));
}
boot();
