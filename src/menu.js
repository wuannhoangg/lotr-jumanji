// Menu chính, cài đặt, hướng dẫn, thống kê (v10). main.js đưa phụ thuộc vào qua initMenu; file này không import main.js.
// DOM chỉ dựng bằng h() (textContent), không innerHTML. Chuỗi nằm trong i18n.js (khóa menu*, set*, guide*, stats*).
const TIERS = ['miss', 'plankton', 'tooclever', 'schooler', 'rare', 'deep', 'krillion'];
const MAX_HISTORY = 50;
const DEFAULTS = { vol: 0.8, music: true, sfx: true, speed: 1 };
const SPEEDS = [0.5, 1, 1.5, 2, 3];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function initMenu(D) {
  const { h, store, params } = D;
  const T = () => D.T();
  const isVi = () => D.getLang() !== 'en';

  // ------------------------------------------------------------------ settings (âm thanh, tốc độ) -----------------
  const loadS = () => {
    const s = store.get('settings', {}) || {};
    return { vol: clamp(Number.isFinite(+s.vol) ? +s.vol : DEFAULTS.vol, 0, 1), music: s.music !== false, sfx: s.sfx !== false, speed: SPEEDS.includes(+s.speed) ? +s.speed : 1 };
  };
  let S = loadS();
  const saveS = () => store.set('settings', S);
  /** Nối cài đặt vào world.sound / world.music (làm một lần, tự áp dụng lại mỗi lần AudioContext được mở). */
  function applyAudio() {
    const w = D.getWorld(); if (!w?.sound || !w.music) return;
    const snd = w.sound, mu = w.music;
    snd.volume = S.vol;
    mu.volume = S.music ? 0.8 : 0;
    if (!mu._v10) {
      mu._v10 = true;
      const start0 = mu.start.bind(mu); mu.start = () => { if (S.music) start0(); };
      const fx0 = mu._fx.bind(mu); mu._fx = (fn) => { if (S.sfx) fx0(fn); };
      const unlock0 = snd.unlock.bind(snd); snd.unlock = () => { const c = unlock0(); applyAudio(); return c; };
    }
    const ctx = snd.ctx;
    if (ctx && snd.chain) {
      const t = ctx.currentTime;
      snd.chain.master.gain.setTargetAtTime(snd.muted ? 0 : 0.855 * 2 * S.vol, t, 0.02);
      snd.chain.bus.gain.setTargetAtTime(S.sfx ? 1 : 0, t, 0.02);
    }
    if (mu.out && ctx) mu.out.gain.setTargetAtTime(mu.playing ? 0.3 * mu.volume : 0, ctx.currentTime, 0.2);
    if (!S.music && mu.playing) mu.stop();
    else if (S.music && !mu.playing && D.inGame()) mu.start();
  }
  const applySpeed = () => { if (!params.has('speed') && !params.has('auto')) D.setSpeed(S.speed); };
  applyAudio(); applySpeed();

  // ------------------------------------------------------------------ hộp thoại dùng chung ---------------------------
  const stack = []; let uid = 0;
  const focusables = (root) => [...root.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((e) => !e.closest('[hidden]'));
  document.addEventListener('keydown', (e) => {
    const top = stack[stack.length - 1]; if (!top) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); top.close(); return; }
    if (e.key === 'Tab') {
      const f = focusables(top.el); if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (!top.el.contains(a)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
  }, true);
  /** render(m) trả {title, body: [nodes], foot: [buttons]}; m.refresh(selector) dựng lại và đưa focus về selector. */
  function modal(render, { cls = '', onClose } = {}) {
    const prev = document.activeElement, id = 'mdt' + (++uid);
    const sheet = h('div', { class: 'sheet menu-modal ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id, tabindex: '-1' });
    let down = false, closed = false;
    const mask = h('div', { class: 'overlay menu-mask', onpointerdown: (e) => { down = e.target === mask; }, onclick: (e) => { if (down && e.target === mask) m.close(); } }, sheet);
    const m = {
      el: sheet,
      close() {
        if (closed) return; closed = true;
        const i = stack.indexOf(m); if (i >= 0) stack.splice(i, 1);
        mask.remove();
        try { onClose?.(); } catch {}
        if (prev && document.contains(prev) && !prev.disabled) { try { prev.focus(); } catch {} }
      },
      refresh(sel) { build(); const t = sel && sheet.querySelector(sel); (t || sheet).focus(); },
    };
    function build() {
      const r = render(m);
      sheet.replaceChildren(h('h2', { id, class: 'menu-modal-title' }, r.title), ...r.body.filter(Boolean), r.foot?.length ? h('div', { class: 'menu-modal-foot' }, ...r.foot) : null);
    }
    build(); stack.push(m); document.body.append(mask);
    (sheet.querySelector('[data-autofocus]') || sheet).focus();
    return m;
  }
  function confirm({ title, text, ok, no, danger = false }) {
    return new Promise((res) => {
      let done = false; const fin = (v) => { if (!done) { done = true; res(v); } };
      modal((m) => ({
        title, body: text ? [h('p', { class: 'menu-confirm-text' }, text)] : [],
        foot: [h('button', { class: 'ghost', type: 'button', 'data-autofocus': danger ? '' : null, onclick: () => m.close() }, no),
          h('button', { class: 'big', type: 'button', 'data-autofocus': danger ? null : '', onclick: () => { fin(true); m.close(); } }, ok)],
      }), { cls: 'menu-confirm', onClose: () => fin(false) });
    });
  }

  // ------------------------------------------------------------------ điều khiển nhỏ ---------------------------------
  const row = (label, hint, control, extra = '') => h('div', { class: 'set-row ' + extra }, h('div', { class: 'set-lab' }, h('b', {}, label), hint ? h('small', {}, hint) : null), h('div', { class: 'set-ctl' }, control));
  function toggle(label, get, set, disabled = false) {
    const t = T(); const b = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-label': label, disabled: disabled ? '' : null });
    const paint = () => { const on = !!get(); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.classList.toggle('on', on); b.textContent = on ? t.setOn : t.setOff; };
    b.addEventListener('click', () => { set(!get()); paint(); });
    paint(); return b;
  }
  function segmented(label, options, value, onPick, disabled = false) {
    const g = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label });
    const btns = options.map(([v, text]) => h('button', { type: 'button', class: 'seg-b', role: 'radio', 'data-v': String(v), disabled: disabled ? '' : null, onclick: () => pick(v) }, text));
    const paint = (cur) => btns.forEach((b, i) => { const on = String(options[i][0]) === String(cur); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.classList.toggle('on', on); b.tabIndex = on ? 0 : -1; });
    const pick = (v) => { paint(v); onPick(v); };
    g.addEventListener('keydown', (e) => {
      const k = e.key; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return;
      e.preventDefault(); const i = btns.indexOf(document.activeElement); if (i < 0) return;
      const j = (i + (k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1) + btns.length) % btns.length; btns[j].focus(); pick(options[j][0]);
    });
    g.append(...btns); paint(value); return g;
  }

  // ------------------------------------------------------------------ cài đặt ---------------------------------------
  function openSettings() {
    let fxChanged = false;
    return modal((m) => {
      const t = T(), inGame = D.inGame(), lang = D.getLang();
      const volOut = h('output', { class: 'vol-out' }, Math.round(S.vol * 100) + '%');
      const vol = h('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(S.vol * 100), 'aria-label': t.setVolume, 'data-autofocus': '',
        oninput: (e) => { S.vol = +e.target.value / 100; volOut.textContent = e.target.value + '%'; saveS(); applyAudio(); },
        onchange: () => { const w = D.getWorld(); w?.sound?.unlock(); w?.music?.tick?.(); } });
      const urlFx = params.has('lowfx') || params.has('fullfx');   // the link decides: the switch is locked
      const reload = h('button', { type: 'button', class: 'big', hidden: fxChanged ? null : '', onclick: () => location.reload() }, t.setReload);
      const body = [
        row(t.setVolume, '', h('div', { class: 'vol' }, vol, volOut), 'set-vol'),
        row(t.setMusic, '', toggle(t.setMusic, () => S.music, (v) => { S.music = v; saveS(); applyAudio(); })),
        row(t.setSfx, '', toggle(t.setSfx, () => S.sfx, (v) => { S.sfx = v; saveS(); applyAudio(); })),
        row(t.setLowfx, '', toggle(t.setLowfx, () => { const v = store.get('lowfx', null); return v === null ? !!D.getWorld()?.lowfx : !!v; }, (v) => { store.set('lowfx', v); fxChanged = true; reload.hidden = false; }, urlFx)),
        h('div', { class: 'set-reload' }, reload),
        row(t.setSpeed, '',
          segmented(t.setSpeed, SPEEDS.map((v) => [v, (isVi() ? String(v).replace('.', ',') : String(v)) + '×']), S.speed, (v) => { S.speed = +v; saveS(); applySpeed(); }, params.has('speed') || params.has('auto'))),
        row(t.setCine, '', toggle(t.setCine, () => store.get('cine', true), (v) => store.set('cine', v))),
        // the game's rules (difficulty, time...) are the host's and are set before the game starts: here, in a game, only one read-only line
        inGame && D.gameInfo?.() ? h('p', { class: 'set-gameinfo', role: 'note' }, D.gameInfo()) : null,
        inGame ? null
          : row(t.setLang, '', segmented(t.setLang, [['vi', 'Tiếng Việt'], ['en', 'English']], lang, (v) => { D.setLang(v); m.refresh(`.seg-b[data-v="${v}"]`); })),
      ];
      const foot = [
        h('button', { type: 'button', class: 'ghost', onclick: () => {
          S = { ...DEFAULTS }; saveS(); applyAudio(); applySpeed(); store.set('cine', true);
          if (!urlFx && store.get('lowfx', null) !== null) { try { localStorage.removeItem('paperring.lowfx'); } catch {} fxChanged = true; }   // no saved choice: phones start light again
          m.refresh();
        } }, t.setReset),
        inGame ? h('button', { type: 'button', class: 'ghost', onclick: () => { m.close(); openGuide(); } }, t.setGuide) : null,
        inGame ? h('button', { type: 'button', class: 'ghost', onclick: () => D.actions.home() }, t.setHome) : null,
        h('button', { type: 'button', class: 'big', onclick: () => m.close() }, t.close),
      ];
      return { title: t.setTitle, body, foot };
    }, { cls: 'menu-settings' });
  }

  // ------------------------------------------------------------------ hướng dẫn -------------------------------------
  function openGuide() {
    store.set('guideSeen', true);
    return modal((m) => {
      const t = T(); const cards = [];
      const flip = (c, on) => { const v = on ?? !c.classList.contains('flipped'); c.classList.toggle('flipped', v); c.setAttribute('aria-pressed', v ? 'true' : 'false'); c.querySelector('.gf-front').setAttribute('aria-hidden', v ? 'true' : 'false'); c.querySelector('.gf-back').setAttribute('aria-hidden', v ? 'false' : 'true'); };
      t.guideCards.forEach((cd, i) => {
        const c = h('button', { type: 'button', class: 'gcard', 'aria-pressed': 'false', 'data-autofocus': i === 0 ? '' : null, onclick: () => flip(c) },
          h('span', { class: 'gcard-in' },
            h('span', { class: 'gface gf-front', 'aria-hidden': 'false' }, h('span', { class: 'gnum', 'aria-hidden': 'true' }, String(i + 1)), h('b', {}, cd.t)),
            h('span', { class: 'gface gf-back', 'aria-hidden': 'true' }, h('b', {}, cd.t), h('span', { class: 'gtext' }, cd.d))));
        cards.push(c);
      });
      let all = false;
      const allBtn = h('button', { type: 'button', class: 'ghost', onclick: () => { all = !all; cards.forEach((c) => flip(c, all)); allBtn.textContent = all ? t.guideFlipBack : t.guideFlipAll; } }, t.guideFlipAll);
      return { title: t.guideTitle, body: [h('div', { class: 'gcards' }, ...cards)], foot: [allBtn, h('button', { type: 'button', class: 'big', onclick: () => m.close() }, t.close)] };
    }, { cls: 'menu-guide' });
  }

  // ------------------------------------------------------------------ thống kê --------------------------------------
  const history = () => { const a = store.get('history', []); return Array.isArray(a) ? a.filter((x) => x && typeof x === 'object') : []; };
  /** Ghi một ván đã xong (tối đa 50). rec: {win, reason, round, answers, tiers, players, diff, regions, used}. */
  function recordGame(rec) {
    const tiers = {}; for (const k of TIERS) { const n = Math.max(0, Math.min(9999, +rec?.tiers?.[k] | 0)); if (n) tiers[k] = n; }
    const answers = Object.values(tiers).reduce((s, n) => s + n, 0);
    let best = null; for (const k of TIERS) if (tiers[k]) best = k;
    const a = history(); a.push({ t: Date.now(), win: !!rec.win, reason: rec.reason === 'time' ? 'time' : null, round: Math.max(0, +rec.round | 0), answers, tiers, best, players: Math.max(1, +rec.players | 0), diff: [1, 2, 3].includes(+rec.diff) ? +rec.diff : 2, regions: Math.max(0, +rec.regions | 0), used: Math.max(0, +rec.used | 0) });
    store.set('history', a.slice(-MAX_HISTORY));
  }
  function summarize(a) {
    const games = a.length, wins = a.filter((g) => g.win).length;
    let streak = 0; for (let i = a.length - 1; i >= 0 && a[i].win; i--) streak++;
    let bestStreak = 0, run = 0; for (const g of a) { run = g.win ? run + 1 : 0; bestStreak = Math.max(bestStreak, run); }
    const tiers = Object.fromEntries(TIERS.map((k) => [k, 0]));
    for (const g of a) for (const k of TIERS) tiers[k] += +g.tiers?.[k] || 0;
    let rarest = null; for (let i = TIERS.length - 1; i >= 1; i--) if (tiers[TIERS[i]]) { rarest = TIERS[i]; break; }
    return { games, wins, rate: games ? Math.round((wins / games) * 100) : 0, streak, bestStreak, tiers, rarest, answers: Object.values(tiers).reduce((s, n) => s + n, 0) };
  }
  function openStats() {
    return modal((m) => {
      const t = T(), a = history(), s = summarize(a);
      const tile = (v, l) => h('div', { class: 'stat-tile' }, h('b', {}, String(v)), h('small', {}, l));
      const body = [];
      if (!a.length) body.push(h('p', { class: 'stat-empty' }, t.statsEmpty));
      else {
        const max = Math.max(1, ...Object.values(s.tiers));
        body.push(
          h('div', { class: 'stat-grid' }, tile(s.games, t.statsGames), tile(s.rate + '%', t.statsWinRate), tile(s.streak, t.statsStreak), tile(s.bestStreak, t.statsBestStreak),
            tile(s.answers, t.statsAnswers),
            h('div', { class: 'stat-tile' }, h('b', { class: s.rarest ? 'tier t-' + s.rarest : '' }, s.rarest ? t.tierName[s.rarest] : t.statsRarestNone), h('small', {}, t.statsRarest + (s.rarest ? ' · ' + t.statsRarestTimes(s.tiers[s.rarest]) : '')))),
          h('h3', { class: 'stat-h' }, t.statsTiers),
          h('div', { class: 'stat-bars' }, ...TIERS.map((k) => h('div', { class: 't-' + k + ' sbar-row' }, h('span', { class: 'sbar-name' }, t.tierName[k]), h('span', { class: 'sbar' }, h('i', { style: `width:${Math.round((s.tiers[k] / max) * 100)}%` })), h('span', { class: 'sbar-n' }, String(s.tiers[k]))))),
          h('h3', { class: 'stat-h' }, t.statsRecent),
          h('ul', { class: 'stat-list' }, ...a.slice(-8).reverse().map((g) => h('li', { class: g.win ? 'won' : 'lost' }, t.statsRow({ date: new Date(g.t).toLocaleDateString(isVi() ? 'vi-VN' : 'en-GB', { day: '2-digit', month: '2-digit' }), result: g.win ? t.statsWin : g.reason === 'time' ? t.statsTimeout : t.statsLose, round: g.round, answers: g.answers })))));
      }
      const foot = [a.length ? h('button', { type: 'button', class: 'ghost', onclick: async () => {
        if (await confirm({ title: t.statsClearTitle, ok: t.statsClearOk, no: t.cancel, danger: true })) { store.set('history', []); m.refresh('.big'); }
      } }, t.statsClear) : null, h('button', { type: 'button', class: 'big', 'data-autofocus': '', onclick: () => m.close() }, t.close)];
      return { title: t.statsTitle, body, foot };
    }, { cls: 'menu-stats' });
  }

  // ------------------------------------------------------------------ menu chính ------------------------------------
  let root = null;
  function renderMain() {
    const t = T(), sv = D.getSave(), lang = D.getLang();
    const item = (ico, label, hint, fn, primary = false) => h('button', { type: 'button', class: 'menu-btn' + (primary ? ' primary' : ''), onclick: fn },
      h('span', { class: 'mb-ico', 'aria-hidden': 'true' }, ico), h('span', { class: 'mb-txt' }, h('b', { class: 'mb-label' }, label), hint ? h('small', { class: 'mb-hint' }, hint) : null), h('span', { class: 'mb-go', 'aria-hidden': 'true' }, '›'));
    // bản 11: four main buttons; the rest sits in one row of small icon buttons under them
    const list = h('nav', { class: 'menu-list', 'aria-label': t.menuAria },
      sv ? item('▶', t.menuResume, t.menuResumeHint({ round: sv.round, players: sv.players }), () => D.actions.resume(), true) : null,
      item('+', t.menuNew, '', () => D.actions.newGame(), !sv),
      item('⇄', t.menuHost, t.menuHostHint, () => D.actions.host()),
      item('⤷', t.menuJoin, t.menuJoinHint, () => D.actions.join()));
    const mini = (ico, label, fn) => h('button', { type: 'button', class: 'menu-mini', title: label, onclick: fn }, h('span', { class: 'mm-ico', 'aria-hidden': 'true' }, ico), h('small', {}, label));
    const more = h('div', { class: 'menu-more', role: 'group', 'aria-label': t.menuMoreAria },
      mini('✦', t.menuArcade, () => D.actions.arcade()), mini('⚙', t.menuSettings, () => openSettings()),
      mini('?', t.menuGuide, () => openGuide()), mini('▥', t.menuStats, () => openStats()));
    list.addEventListener('keydown', (e) => {
      const bs = [...list.querySelectorAll('.menu-btn')], i = bs.indexOf(document.activeElement);
      const k = e.key; if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(k)) return;
      e.preventDefault();
      const j = k === 'Home' ? 0 : k === 'End' ? bs.length - 1 : i < 0 ? 0 : (i + (k === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length;
      bs[j].focus();
    });
    const langs = h('div', { class: 'menu-langs', role: 'group', 'aria-label': t.setLang }, ...[['vi', 'Tiếng Việt'], ['en', 'English']].map(([l, n]) =>
      h('button', { type: 'button', class: l === lang ? 'on' : 'ghost', 'aria-pressed': l === lang ? 'true' : 'false', lang: l, onclick: () => { D.setLang(l); renderMain(); root.querySelector(`.menu-langs button[lang="${l}"]`)?.focus(); } }, n)));
    root.replaceChildren(h('div', { class: 'sheet menu-sheet' },
      h('header', { class: 'menu-head' }, h('div', { class: 'menu-ring', 'aria-hidden': 'true' }), h('h1', { class: 'menu-title' }, t.title)),
      list, more,
      h('footer', { class: 'menu-foot' }, langs)));
  }
  let offered = false;
  function showMain() {
    if (!root) { root = h('div', { id: 'menu', class: 'overlay menu-overlay' }); document.body.append(root); }
    D.hideSetup(); root.hidden = false; renderMain();
    const touch = document.documentElement.dataset.input === 'touch';
    if (!touch) root.querySelector('.menu-btn')?.focus();
    // Lần đầu: mời xem luật nhanh một lần (cờ guideSeen); chỉ khi vào bằng menu thật.
    if (!offered && !store.get('guideSeen', false)) {
      offered = true; store.set('guideSeen', true);
      confirm({ title: T().guideOfferTitle, ok: T().guideOfferYes, no: T().guideOfferNo }).then((yes) => { if (yes) openGuide(); });
    }
  }
  function hideMain() { if (root) root.hidden = true; }
  function rerender() { if (root && !root.hidden) renderMain(); }

  /** bản 11: a panel opened by a button (main.js: Character, Game settings). render(m) as modal(); m.refresh(sel) redraws. */
  const panel = (render, opts = {}) => modal(render, { ...opts, cls: 'menu-panel ' + (opts.cls || '') });
  return { panel, showMain, hideMain, rerender, openSettings, openGuide, openStats, confirm, recordGame, summarize, modalOpen: () => stack.length > 0, applyAudio, get settings() { return { ...S }; } };
}
