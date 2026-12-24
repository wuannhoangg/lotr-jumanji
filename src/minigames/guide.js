import { HOWTO } from './howto.js';
import { isTouchDevice } from './paper_canvas.js';

const text = (tag, className, value) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = value;
  return el;
};

// Page state for src/css/play.css: body.mg-guide-open while a how-to card is up, body.mg-play while the
// real game is on the screen (phones then give it the whole viewport). Each mount holds its own claim,
// so a stale cleanup can never take the class away from a newer game, and no class is left behind.
const claims = { 'mg-play': new Set(), 'mg-guide-open': new Set() };
function claim(name) {
  const token = {};
  claims[name].add(token);
  globalThis.document?.body?.classList.add(name);
  return () => {
    if (claims[name].delete(token) && claims[name].size === 0) globalThis.document?.body?.classList.remove(name);
  };
}

/** Mount the live game in play mode. Returns the cleanup (game cleanup + leaving play mode). */
function mountPlaying(game, container, opts) {
  const release = claim('mg-play');
  if (container.dataset) container.dataset.game = game.id;
  const done = typeof opts.done === 'function' ? (result) => { release(); opts.done(result); } : opts.done;
  let cleanup = null;
  try {
    cleanup = game.mount(container, { ...opts, done });
  } catch (error) {
    release();
    throw error;
  }
  return () => {
    release();
    if (container.dataset) delete container.dataset.game;
    cleanup?.();
  };
}

export function mountWithGuide(game, container, opts = {}) {
  if (!opts.live) return game.mount(container, opts);   // watchers keep the normal page
  if (opts.noGuide) return mountPlaying(game, container, opts);

  const howto = HOWTO[game.id] || game.howto;
  if (!howto) throw new Error(`Missing minigame guide: ${game.id}`);
  const lang = opts.lang === 'en' ? 'en' : 'vi';
  const labels = lang === 'en'
    ? { goal: 'Goal', steps: 'How to play', controls: 'Controls', pc: 'Computer', touch: 'Touch', tiers: 'For a high rank', start: 'Start' }
    : { goal: 'Mục tiêu', steps: 'Cách chơi', controls: 'Điều khiển', pc: 'Máy tính', touch: 'Cảm ứng', tiers: 'Muốn hạng cao', start: 'Bắt đầu' };
  const card = document.createElement('section');
  card.className = 'mg-guide';
  card.setAttribute('aria-labelledby', 'mg-guide-title');
  // body scrolls, the Start button stays put; two columns on a short landscape screen (play.css).
  const body = document.createElement('div');
  body.className = 'mg-guide-body';
  const colA = document.createElement('div');
  colA.className = 'mg-guide-col';
  const colB = document.createElement('div');
  colB.className = 'mg-guide-col';
  const title = text('h3', 'mg-guide-title', game.title?.[lang] || game.title?.vi || game.id);
  title.id = 'mg-guide-title';
  body.append(title, colA, colB);
  card.appendChild(body);
  colA.append(
    text('h4', 'mg-guide-label', labels.goal),
    text('p', 'mg-guide-goal', howto.goal[lang]),
    text('h4', 'mg-guide-label', labels.steps),
  );
  const list = document.createElement('ol');
  list.className = 'mg-guide-steps';
  for (const step of howto.steps) list.appendChild(text('li', '', step[lang]));
  colA.appendChild(list);

  const controls = document.createElement('section');
  controls.className = 'mg-guide-controls';
  controls.appendChild(text('h4', 'mg-guide-label', labels.controls));
  const input = document.documentElement.dataset.input;
  const mode = input === 'touch' || document.documentElement.dataset.device === 'phone' ? 'touch' : input === 'mouse' ? 'pc' : isTouchDevice() ? 'touch' : 'both';
  if (mode === 'touch' || mode === 'both') controls.appendChild(text('p', 'mg-guide-control', `${labels.touch}: ${howto.touch[lang]}`));
  if (mode === 'pc' || mode === 'both') controls.appendChild(text('p', 'mg-guide-control', `${labels.pc}: ${howto.pc[lang]}`));
  colB.appendChild(controls);
  colB.append(text('h4', 'mg-guide-label', labels.tiers), text('p', 'mg-guide-tier', howto.tiers[lang]));
  const start = document.createElement('button');
  start.type = 'button';
  start.className = 'mg-guide-start';
  start.textContent = labels.start;
  const foot = document.createElement('div');
  foot.className = 'mg-guide-foot';
  foot.appendChild(start);
  card.appendChild(foot);
  container.appendChild(card);
  const releaseGuide = claim('mg-guide-open');
  start.focus({ preventScroll: true });

  let started = false;
  let disposed = false;
  let cleanupGame = null;
  start.addEventListener('click', () => {
    if (started || disposed) return;
    started = true;
    card.remove();
    releaseGuide();
    container.dataset.guided = '1';
    cleanupGame = mountPlaying(game, container, opts);
  });

  return () => {
    if (disposed) return;
    disposed = true;
    card.remove();
    releaseGuide();
    delete container.dataset.guided;
    cleanupGame?.();
  };
}
