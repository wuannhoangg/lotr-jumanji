// ?auto playtest bot (debug hook, per the threejs-qa-release / game-director skill guidance: test what the player does,
// record metrics, report "verified" only for what ran). It plays every seat on this device by clicking the real UI.
// ?auto&lang=vi&players=2&seed=… · window.__metrics holds the run; it is also printed once the game ends.
// v8: fork choices are random among the lanes; at the Sacrifice Gate the bot dares (80%), and it keeps the ring (80%).
export function start(game, params) {
  const $ = (s) => document.querySelector(s);
  const m = (window.__metrics = { started: Date.now(), turns: 0, answers: 0, tiers: {}, lanes: { safe: 0, boon: 0, peril: 0, deadly: 0 },
    gates: { stay: 0, dare: 0 }, loops: 0, difficulty: null, ringPasses: 0, choices: 0, fallen: 0, races: null, errors: [], done: false, skill: +(params.get('skill') || 0.6),
    duels: 0, duelWins: 0, duelLosses: 0, hpLost: 0, retreats: 0, mix: { quiz: 0, game: 0 } });
  addEventListener('error', (e) => m.errors.push(String(e.message)));
  addEventListener('unhandledrejection', (e) => m.errors.push(String(e.reason?.message || e.reason)));
  const n = Math.max(1, Math.min(4, +(params.get('players') || 1)));
  const setup = () => {
    const btn = $('#startBtn'); if (!btn || btn.disabled) return setTimeout(setup, 200);   // wait for the 3D models
    for (let i = document.querySelectorAll('.pentry').length; i < n; i++) [...document.querySelectorAll('#setup button')].find((b) => b.textContent.startsWith('+'))?.click();
    setTimeout(() => $('#startBtn').click(), 300);
  };
  if (!params.has('noautostart')) setup();
  const pickAnswer = () => {
    const p = game.prompt; if (!p) return 'xyz';
    if (Math.random() > m.skill) return Math.random() < 0.5 ? '' : 'không biết ' + Math.random().toString(36).slice(2, 6);
    const a = p.answers[Math.floor(Math.random() * p.answers.length)]; return a.names[0];
  };
  // Lane kind from the hint text the fork page shows (vi and en tags of T.forkTag).
  const LANE = [['Rất nguy hiểm', 'deadly'], ['Very dangerous', 'deadly'], ['Tử Địa:', 'deadly'], ['Deadly:', 'deadly'], ['Có hại', 'peril'], ['Harmful', 'peril'], ['Có lợi', 'boon'], ['Helpful', 'boon'], ['Đường dài, an toàn', 'safe'], ['Long, safe', 'safe']];
  const laneKind = (t) => LANE.find(([k]) => t.includes(k))?.[1] || 'safe';
  // Returns true when it clicked a choice button of a choice page (the page has .choice wrappers).
  const pickChoice = (panel) => {
    const wraps = [...panel.querySelectorAll('.choice')]; if (!wraps.length) return false;
    const title = panel.querySelector('h2')?.textContent || '';
    const texts = wraps.map((w) => w.querySelector('button')?.textContent || '');
    let idx = Math.floor(Math.random() * wraps.length);
    if (texts.some((t) => /Thử thách giấy:|Paper Trial:/i.test(t))) { idx = 0; }
    else if (/Cổng Hi Sinh|Sacrifice Gate/.test(title)) { idx = Math.random() < 0.8 ? 1 : 0; m.gates[idx ? 'dare' : 'stay']++; }
    else if (/Trao nhẫn|pass the ring/i.test(title)) { idx = Math.random() < 0.8 ? 0 : 1 + Math.floor(Math.random() * Math.max(1, wraps.length - 1)); if (idx > 0) m.ringPasses++; }
    else if (/Ngã ba|Fork in the road|^Fork:/.test(title)) { const hint = wraps[idx].querySelector('.lanehint')?.textContent || ''; m.lanes[laneKind(hint)]++; }
    m.choices++;
    const b = wraps[idx]?.querySelector('button'); if (b && !b.disabled) b.click();
    return !!b;
  };
  let lastPanel = '';
  let mgSince = 0; const MG_PATIENCE_MS = Math.max(4000, 12000 / Math.max(1, +(params.get('speed') || 1)));
  setInterval(() => {
    if (m.done) return;
    if (game.st?.players) {
      m.fallen = Math.max(m.fallen, game.st.players.filter((p) => p.fallen).length);
      if (!m.races) m.races = game.st.players.map((p) => p.race);
      m.loops = game.st.loopHits || 0; m.difficulty = game.st.difficulty ?? null;   // loop spaces stepped on (board.js: the road folded back)
      const rpg = game.st.players.map((p) => p.rpg).filter(Boolean);
      m.exp = rpg.reduce((sum, p) => sum + (p.exp || 0), 0);
      m.gold = rpg.reduce((sum, p) => sum + (p.gold || 0), 0);
      m.level = rpg.reduce((sum, p) => sum + (p.level || 1), 0);
      m.items = rpg.reduce((sum, p) => sum + (p.bag?.length || 0) + Object.values(p.equip || {}).filter(Boolean).length, 0);
      m.rpg = game.st.players.map((p) => p.rpg && { exp: p.rpg.exp, gold: p.rpg.gold, level: p.rpg.level, items: (p.rpg.bag?.length || 0) + Object.values(p.rpg.equip || {}).filter(Boolean).length });
    }
    if (game.over) { m.done = true; m.ms = Date.now() - m.started; m.over = game.over; m.win = !!game.over.win; console.log('AUTOPLAY ' + JSON.stringify(m)); return; }
    const story = $('#story'); if (!story.hidden) return story.querySelector('button')?.click();
    const panel = $('#panel');
    if (!panel.hidden) {
      const input = panel.querySelector('input.answer');
      if (input && !input.disabled) {
        const key = panel.textContent; if (key === lastPanel) return; lastPanel = key;
        const a = pickAnswer(); input.value = a; m.answers++;
        const btn = panel.querySelector('button.big');
        if (a) btn.click(); else panel.querySelector('button.ghost').click();
        return;
      }
      lastPanel = '';
      const tier = panel.querySelector('.tier'); if (tier) { const t = [...tier.classList].find((c) => c.startsWith('t-')); if (t && !tier.dataset.seen) { tier.dataset.seen = 1; m.tiers[t.slice(2)] = (m.tiers[t.slice(2)] || 0) + 1; } }
      if (pickChoice(panel)) return;
      if (panel.querySelector('.duel-stance')) {
        const read = (selector) => (panel.querySelector(selector)?.textContent || '').match(/(\d+)\s*\/\s*(\d+)/)?.slice(1).map(Number) || [0, 0];
        const [hp, hpMax] = read('.duel-bar-paper b');
        const [gan, ganMax] = read('.duel-bar-monster b');
        const stance = hpMax > 0 && hp / hpMax < 0.4 ? 'guard' : ganMax > 0 && gan / ganMax < 0.3 ? 'strike' : 'steady';
        const button = panel.querySelector(`.duel-stance-${stance}`);
        if (button && !button.disabled) return button.click();
      }
      if (panel.querySelector('.mg-stage')) {
        // The bot cannot play a minigame (v9 event modes can force one, and puzzle games have no clock): after a while
        // the page is answered as a miss through the debug hook, so the run never hangs.
        mgSince = mgSince || Date.now();
        if (Date.now() - mgSince > MG_PATIENCE_MS && game.abortPages) { mgSince = 0; return game.abortPages(); }
        const mb = [...panel.querySelectorAll('.mg-stage button')].find((x) => !x.disabled);
        if (mb) return mb.click();
      } else mgSince = 0;
      const b = [...panel.querySelectorAll('button:not(.sheet-grip)')].find((x) => !x.disabled); if (b) return b.click();
    }
    const roll = $('#rollBtn'); if (roll && !roll.disabled && !$('#hud').hidden) { m.turns++; roll.click(); }
  }, +(params.get('tick') || 120));
}
