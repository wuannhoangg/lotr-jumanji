import { HOWTO } from './howto.js';
import { isTouchDevice } from './paper_canvas.js';

const text = (tag, className, value) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = value;
  return el;
};

export function mountWithGuide(game, container, opts = {}) {
  if (!opts.live || opts.noGuide) return game.mount(container, opts);

  const howto = HOWTO[game.id] || game.howto;
  if (!howto) throw new Error(`Missing minigame guide: ${game.id}`);
  const lang = opts.lang === 'en' ? 'en' : 'vi';
  const labels = lang === 'en'
    ? { goal: 'Goal', steps: 'How to play', controls: 'Controls', pc: 'Computer', touch: 'Touch', tiers: 'For a high rank', start: 'Start' }
    : { goal: 'Mục tiêu', steps: 'Cách chơi', controls: 'Điều khiển', pc: 'Máy tính', touch: 'Cảm ứng', tiers: 'Muốn hạng cao', start: 'Bắt đầu' };
  const card = document.createElement('section');
  card.className = 'mg-guide';
  card.setAttribute('aria-labelledby', 'mg-guide-title');
  card.append(
    text('h3', 'mg-guide-title', game.title?.[lang] || game.title?.vi || game.id),
    text('h4', 'mg-guide-label', labels.goal),
    text('p', 'mg-guide-goal', howto.goal[lang]),
    text('h4', 'mg-guide-label', labels.steps),
  );
  const list = document.createElement('ol');
  list.className = 'mg-guide-steps';
  for (const step of howto.steps) list.appendChild(text('li', '', step[lang]));
  card.appendChild(list);

  const controls = document.createElement('section');
  controls.className = 'mg-guide-controls';
  controls.appendChild(text('h4', 'mg-guide-label', labels.controls));
  const input = document.documentElement.dataset.input;
  const mode = input === 'touch' || document.documentElement.dataset.device === 'phone' ? 'touch' : input === 'mouse' ? 'pc' : isTouchDevice() ? 'touch' : 'both';
  if (mode === 'touch' || mode === 'both') controls.appendChild(text('p', 'mg-guide-control', `${labels.touch}: ${howto.touch[lang]}`));
  if (mode === 'pc' || mode === 'both') controls.appendChild(text('p', 'mg-guide-control', `${labels.pc}: ${howto.pc[lang]}`));
  card.appendChild(controls);
  card.append(text('h4', 'mg-guide-label', labels.tiers), text('p', 'mg-guide-tier', howto.tiers[lang]));
  const start = document.createElement('button');
  start.type = 'button';
  start.className = 'mg-guide-start';
  start.textContent = labels.start;
  card.appendChild(start);
  container.appendChild(card);
  start.focus({ preventScroll: true });

  let started = false;
  let disposed = false;
  let cleanupGame = null;
  start.addEventListener('click', () => {
    if (started || disposed) return;
    started = true;
    card.remove();
    container.dataset.guided = '1';
    cleanupGame = game.mount(container, opts);
  });

  return () => {
    if (disposed) return;
    disposed = true;
    card.remove();
    delete container.dataset.guided;
    cleanupGame?.();
  };
}
