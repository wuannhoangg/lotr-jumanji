import { effectText, derived, hpOf, BAG_TOOLS } from './core.js';
import { itemOf, el as make, itemCard, termCard, textCard, rarityColor } from './itemview.js';
import { iconEl } from './icons.js';
import { attachPeek, closePeek, peekHint, peekSeen } from './peek.js';

// The item bar needs the live game: main.js hands these in ({getState, getLang, canAct(pid), act(pid, op, arg)}).
let hooks = null, live = null, popup = null;
export function setDuelHooks(value) { hooks = value; }
/** The character changed while a duel page is up (item used here or in the bag): redraw its own parts. */
export function refreshDuel() { if (live?.page.isConnected) live.update(); }

const VERDICTS = {
  overwhelm: { vi: 'Áp đảo', en: 'Overwhelming' },
  edge: { vi: 'Nhỉnh hơn', en: 'A little stronger' },
  even: { vi: 'Cân sức', en: 'Evenly matched' },
  weak: { vi: 'Yếu hơn', en: 'Outmatched' },
  dire: { vi: 'Chênh lệch quá lớn', en: 'Far outmatched' },
};

function langOf(args, options) {
  const value = options?.lang || args?.lang || (typeof document !== 'undefined' ? document.documentElement.lang : '');
  return value === 'en' ? 'en' : 'vi';
}

function text(value, lang) {
  if (value && typeof value === 'object') return String(value[lang] ?? value.vi ?? value.en ?? '');
  return value == null ? '' : String(value);
}

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value != null) node.textContent = String(value);
  return node;
}

function mount(page, options) {
  const target = options?.container || document.querySelector('#panelBody');
  if (!target) return;
  closePop();
  if (live && live.page !== page) live = null;
  target.closest?.('#panel')?.classList.remove('collapsed');
  target.replaceChildren(page);
}

function pct(value, max) {
  const n = Number(value), m = Number(max);
  return Number.isFinite(n) && Number.isFinite(m) && m > 0
    ? Math.max(0, Math.min(100, n / m * 100))
    : 0;
}

function bar(label, value, max, tone, initialValue = value, shown = null) {
  const current = Number.isFinite(Number(value)) ? Number(value) : 0;
  const maximum = Number.isFinite(Number(max)) && Number(max) > 0 ? Number(max) : 1;
  const wrap = element('div', `duel-bar duel-bar-${tone}`);
  const head = element('div', 'duel-bar-head');
  head.append(element('span', '', label), element('b', '', shown ?? `${current} / ${maximum}`));
  const track = element('div', 'duel-bar-track');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-label', label);
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', String(maximum));
  track.setAttribute('aria-valuenow', String(Math.max(0, Math.min(maximum, current))));
  const fill = element('span', 'duel-bar-fill');
  fill.style.width = `${pct(initialValue, maximum)}%`;
  track.append(fill);
  wrap.append(head, track);
  if (Number(initialValue) !== current && typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => { fill.style.width = `${pct(current, maximum)}%`; });
  } else {
    fill.style.width = `${pct(current, maximum)}%`;
  }
  return wrap;
}

function selectButton(label, index, options, className = '', onChoose = () => {}) {
  const lines = Array.isArray(label) ? label : null;
  const fill = (node) => {
    if (lines) node.append(...lines.map((line, i) => element(i ? 'span' : 'b', '', line)));
    return node;
  };
  if (!options?.live) return fill(element('div', `duel-option${className ? ` ${className}` : ''}`, lines ? null : label));
  const button = fill(element('button', `duel-option duel-button${className ? ` ${className}` : ''}`, lines ? null : label));
  button.type = 'button';
  button.addEventListener('click', () => {
    onChoose(index, button);
  });
  return button;
}

function choicePage(options, title, choices, page = null, after = []) {
  if (!page) {
    page = element('section', 'duel-page');
    page.append(element('h2', 'duel-title', title));
  }
  let pressed = false;
  const list = element('div', `duel-choices n${choices.length}`);
  const entries = choices.map(([label, index, className]) => {
    const choice = selectButton(label, index, options, className, (value, button) => {
      if (pressed) return;
      pressed = true;
      button.classList.add('sel');
      options.sel?.({ i: value });
      options.done?.(value);
    });
    list.append(choice);
    return choice;
  });
  page.append(list, ...after.filter(Boolean));
  mount(page, options);
  return {
    choices: entries,
    mirror: (value) => {
      const selected = Number.isInteger(value?.i) ? value.i : -1;
      entries.forEach((entry, i) => entry.classList.toggle('sel', i === selected));
    },
  };
}

function closePop() {
  popup?.remove();
  popup = null;
}

/** The detail of one consumable with its own "Use" button: one tap on the bar never uses anything by itself. */
function openItem(pid, uid, lang, done) {
  closePop(); closePeek();
  const state = hooks.getState();
  const p = state?.players?.[pid];
  const inst = p?.rpg?.bag?.find((entry) => entry.uid === uid);
  const item = itemOf(inst);
  if (!item) return;
  const info = effectText(inst, p, state);
  const use = make('button', { type: 'button', class: 'big duel-use', disabled: info.useless ? '' : null }, lang === 'en' ? 'Use' : 'Dùng');
  const later = make('button', { type: 'button', class: 'ghost duel-later', onclick: closePop }, lang === 'en' ? 'Not now' : 'Để sau');
  const box = make('div', { class: 'duel-pop-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': item.name[lang] },
    itemCard({ item, inst, p, st: state, lang }), make('div', { class: 'duel-pop-actions' }, later, use));
  popup = make('div', { class: 'duel-pop', onclick: (event) => { if (event.target === popup) closePop(); } }, box);
  popup.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.stopPropagation(); closePop(); } });
  use.addEventListener('click', async () => {
    use.disabled = true;
    const before = BAG_TOOLS.snapshot(hooks.getState(), pid);
    const response = await hooks.act(pid, 'use', uid);
    closePop();
    done(response?.ok
      ? BAG_TOOLS.usedMessage(item, before, BAG_TOOLS.snapshot(hooks.getState(), pid))[lang]
      : (lang === 'en' ? 'That item could not be used.' : 'Chưa dùng được món này.'), !response?.ok);
  });
  document.body.append(popup);
  (info.useless ? later : use).focus();
  const watch = setInterval(() => {   // the page under it was replaced (autopilot, the fight ended): the card goes too
    if (!popup || !live?.page.isConnected) { clearInterval(watch); closePop(); }
  }, 300);
}

/** The player's own consumables under the choices. Spectators (not live) get nothing. */
function itemBar(page, args, options, lang) {
  const pid = args?.pid;
  if (!options?.live || !hooks || pid == null || !hooks.canAct(pid)) return null;
  const root = make('div', { class: 'duel-items' });
  const status = make('p', { class: 'duel-used', role: 'status', hidden: '' });
  const draw = () => {
    const state = hooks.getState();
    const p = state?.players?.[pid];
    // what helps now comes first (healing before the rest), what would do nothing last
    const rank = (inst) => (effectText(inst, p, state).useless ? 2 : ['glue', 'dew'].includes(itemOf(inst).effect) ? 0 : 1);
    const uses = (p?.rpg?.bag || []).filter((inst) => itemOf(inst)?.slot === 'use').sort((a, b) => rank(a) - rank(b));
    closePeek();
    if (!uses.length) { root.replaceChildren(status); return; }
    const row = make('div', { class: 'duel-item-row', role: 'group', 'aria-label': lang === 'en' ? 'Your items' : 'Vật phẩm của bạn' },
      uses.map((inst) => {
        const item = itemOf(inst);
        const info = effectText(inst, p, state);
        const chip = make('button', {
          type: 'button', class: `duel-item${info.useless ? ' useless' : ''}`, 'data-item': item.key,
          style: `--rpg-rarity:${rarityColor(item)}`,
          'aria-label': `${item.name[lang]} ×${inst.count || 1}. ${info.useless ? info.useless[lang] : info.short[lang]}`,
          onclick: () => openItem(pid, inst.uid, lang, (text, bad) => {
            status.textContent = text; status.hidden = false; status.classList.toggle('bad', !!bad);
            refreshDuel();
          }),
        }, iconEl(item, 30), make('span', { class: 'duel-item-text' },
          make('b', {}, item.name[lang]),
          make('small', {}, info.useless ? info.useless[lang] : info.short[lang])),
        make('span', { class: 'duel-item-count' }, `×${inst.count || 1}`));
        return attachPeek(chip, () => itemCard({ item, inst, p: hooks.getState().players[pid], st: hooks.getState(), lang }));
      }));
    const hint = peekSeen() ? null : make('p', { class: 'rpg-peek-hint' }, peekHint(lang));
    root.replaceChildren(status, row, ...(hint ? [hint] : []));
  };
  draw();
  root.draw = draw;
  return root;
}

const round0 = (value) => Math.round(Number(value) || 0);
const times = (value, lang) => `×${lang === 'en' ? value : String(value).replace('.', ',')}`;

function intro(args, options = {}) {
  const lang = langOf(args, options);
  const mon = args?.mon || {};
  const name = text(mon[lang] || mon.vi || mon.key, lang);
  const page = element('section', 'duel-page duel-intro');
  page.append(element('h2', 'duel-title', name));

  const power = round0(args?.P), monster = round0(args?.MP);
  const max = Math.max(power, monster, 1);
  const compare = element('div', 'duel-compare');
  const mine = bar(lang === 'en' ? 'Your power' : 'Lực chiến', power, max, 'power', power, String(power));
  compare.append(mine, bar(lang === 'en' ? 'Monster power' : 'Sức quái', monster, max, 'monster', monster, String(monster)));
  page.append(compare);
  if (typeof document !== 'undefined') attachPeek(mine, () => termCard('power', lang, power));
  const verdict = VERDICTS[args?.verdict] || VERDICTS.even;
  const tags = element('div', 'duel-tags');
  tags.append(element('span', 'duel-verdict', verdict[lang]));
  if (args?.ring === true) {
    tags.append(element('span', 'duel-ring-chip', lang === 'en'
      ? 'Ring bearer · +20% power'
      : 'Giữ Nhẫn · +20% Lực chiến'));
  }
  page.append(tags);

  const retreat = args?.canRetreat === true;
  const choices = [[lang === 'en' ? 'Fight' : 'Chiến', 0, 'duel-fight duel-primary']];
  if (retreat) choices.push([
    lang === 'en' ? ['Retreat', '−2 spaces, −10% gold'] : ['Rút lui', 'Lùi 2 bước, mất 10% vàng'],
    1,
    'duel-retreat',
  ]);
  const items = itemBar(page, args, options, lang);
  const trait = mon.effectName ? element('p', 'duel-trait') : null;
  if (trait) {
    const desc = text(mon.effectDesc, lang);
    trait.append(element('b', '', `${lang === 'en' ? 'Trait' : 'Đặc tính'} ${text(mon.effectName, lang)}. `));
    if (desc) trait.append(`${desc} ${lang === 'en' ? '(Counted once, when the duel ends.)' : '(Tính một lần khi trận khép lại.)'}`);
  }
  const blurb = args?.blurb ? element('p', 'duel-blurb', text(args.blurb, lang)) : null;
  const handle = choicePage(options, lang === 'en' ? 'Face the creature' : 'Đối mặt sinh vật', choices, page, [items, trait, blurb]);
  if (items) live = { page, update: () => items.draw() };
  return handle;
}

function stanceEntries(stances) {
  const order = ['strike', 'steady', 'guard'];
  return order.map((key) => [key, stances?.[key] || {}]);
}

function stance(args, options = {}) {
  const lang = langOf(args, options);
  const page = element('section', 'duel-page duel-stance');
  const round = Number(args?.round) || 1;
  const maxRounds = Number(args?.maxRounds) || 1;
  page.append(element('h2', 'duel-title', lang === 'en'
    ? `Round ${round} of ${maxRounds}`
    : `Hiệp ${round}/${maxRounds}`));

  const paperLabel = lang === 'en' ? 'Your paper' : 'Giấy của bạn';
  const bars = element('div', 'duel-bars');
  const paper = bar(paperLabel, args?.hp, args?.hpMax, 'paper');
  bars.append(bar(lang === 'en' ? 'Monster nerve' : 'Gan quái', args?.nerve, args?.ganMax, 'monster'), paper);
  page.append(bars);

  const entries = stanceEntries(args?.stances);
  const titles = {
    strike: lang === 'en' ? 'Strike' : 'Công',
    steady: lang === 'en' ? 'Steady' : 'Vững',
    guard: lang === 'en' ? 'Guard' : 'Thủ',
  };
  const titleOf = (key, config) => text(config[lang], lang) || titles[key];
  // config.atk multiplies what you deal, config.def what you take (combat.js)
  const numbers = (config) => [
    lang === 'en' ? `Deal ${times(config.atk, lang)}` : `Gây ${times(config.atk, lang)}`,
    lang === 'en' ? `Take ${times(config.def, lang)}` : `Nhận ${times(config.def, lang)}`,
  ];
  const choices = entries.map(([key, config], index) => [
    config.atk ? [titleOf(key, config), ...numbers(config)] : [titleOf(key, config)],
    index,
    `duel-stance-${key}${key === 'steady' ? ' duel-suggest' : ''}`,
  ]);

  const items = itemBar(page, args, options, lang);
  const notes = element('div', 'duel-notes');
  const last = args?.last;
  if (last) {
    const result = text(last.text, lang) || (lang === 'en'
      ? `You dealt ${Number(last.dealt) || 0}; took ${Number(last.taken) || 0}${last.crit ? ' · Critical hit' : ''}${last.dodged ? ' · Dodged' : ''}`
      : `Bạn gây ${Number(last.dealt) || 0}; nhận ${Number(last.taken) || 0}${last.crit ? ' · Chí mạng' : ''}${last.dodged ? ' · Né được' : ''}`);
    notes.append(element('p', 'duel-last', result));
  }
  for (const [key, config] of entries) {
    const desc = text(config.desc, lang);
    if (desc) notes.append(element('p', 'duel-stance-note', `${titleOf(key, config)}: ${desc}`));
  }
  if (args?.weapon?.name || args?.weapon?.trait) {
    const trait = args.weapon.trait || {};
    const traitName = text(trait.name || trait[lang], lang);
    const weaponText = [text(args.weapon.name, lang), traitName, text(trait.desc, lang)].filter(Boolean).join(' · ');
    notes.append(element('p', 'duel-weapon', `${lang === 'en' ? 'Weapon' : 'Vũ khí'}: ${weaponText}`));
  }
  if (args?.traitText) notes.append(element('p', 'duel-trait', text(args.traitText, lang)));

  const handle = choicePage(options, lang === 'en' ? 'Choose your stance' : 'Chọn thế giao đấu', choices, page, [items, notes]);
  if (typeof document !== 'undefined') {
    entries.forEach(([key, config], i) => {
      const node = handle.choices?.[i];
      if (node) attachPeek(node, () => textCard(titleOf(key, config), text(config.desc, lang), config.atk ? numbers(config).join(' · ') : ''));
    });
  }
  if (items) {
    let shownHp = Number(args?.hp) || 0;
    live = {
      page,
      update: () => {
        const p = hooks.getState()?.players?.[args.pid];
        if (p?.rpg) {
          const hp = hpOf(p), maxHp = derived(p).maxHp;
          const current = page.querySelector('.duel-bar-paper');
          if (current) current.replaceWith(bar(paperLabel, hp, maxHp, 'paper', shownHp));
          shownHp = hp;
        }
        items.draw();
      },
    };
  }
  return handle;
}

function roundResult(args, options = {}) {
  const lang = langOf(args, options);
  const dealt = Number(args?.dealt) || 0;
  const taken = Number(args?.taken) || 0;
  const summary = text(args?.text, lang) || (lang === 'en'
    ? `You dealt ${dealt}${args?.crit ? ' (critical hit)' : ''}; the creature struck for ${taken}${args?.dodged ? ' (dodged)' : ''}.`
    : `Bạn gây ${dealt}${args?.crit ? ' (chí mạng)' : ''}; quái đánh trả ${taken}${args?.dodged ? ' (đã né)' : ''}.`);
  const page = element('section', 'duel-page duel-round');
  const hits = element('div', 'duel-hits');
  const hit = (cls, label, value, tag) => {
    const box = element('div', `duel-hit ${cls}`);
    box.append(element('span', '', label), element('b', '', value));
    if (tag) box.append(element('small', '', tag));
    return box;
  };
  hits.append(
    hit('dealt', lang === 'en' ? 'You dealt' : 'Bạn gây', String(dealt), args?.crit ? (lang === 'en' ? 'Critical!' : 'Chí mạng!') : ''),
    hit(`taken${taken ? '' : ' none'}`, lang === 'en' ? 'You lost' : 'Bạn mất', taken ? `−${taken}` : '0', args?.dodged ? (lang === 'en' ? 'Dodged' : 'Né được') : ''),
  );
  page.append(hits);
  const bars = element('div', 'duel-bars');
  const priorNerve = Math.max(0, (Number(args?.nerve) || 0) + dealt);
  const priorHp = Math.max(0, (Number(args?.hp) || 0) + (args?.dodged ? 0 : taken));
  bars.append(
    bar(lang === 'en' ? 'Monster nerve' : 'Gan quái', args?.nerve, args?.ganMax, 'monster', priorNerve),
    bar(lang === 'en' ? 'Your paper' : 'Giấy của bạn', args?.hp, args?.hpMax, 'paper', priorHp),
  );
  page.append(bars);
  const choices = [[lang === 'en' ? 'Continue' : 'Tiếp tục', 0, 'duel-continue duel-primary']];
  return choicePage(options, lang === 'en' ? 'The clash settles' : 'Hiệp đấu khép lại', choices, page, [element('p', 'duel-round-text', summary)]);
}

export const DUEL_UIS = {
  duelIntro: intro,
  duelStance: stance,
  duelRound: roundResult,
};

export const DUEL_FALLBACK = {
  duelIntro: () => 0,
  duelStance: () => 1,
  duelRound: 0,
};

export const DUEL_VALID = {
  duelIntro: (value, args) => value === 0 || (value === 1 && args?.canRetreat === true) ? value : DUEL_FALLBACK.duelIntro(args),
  duelStance: (value) => Number.isInteger(value) && value >= 0 && value <= 2 ? value : 1,
  duelRound: () => 0,
};

export function hpBarEl(hp, hpMax) {
  const current = Number.isFinite(Number(hp)) ? Number(hp) : 0;
  const maximum = Number.isFinite(Number(hpMax)) && Number(hpMax) > 0 ? Number(hpMax) : 1;
  const root = element('div', 'duel-hp-mini');
  root.setAttribute('role', 'progressbar');
  root.setAttribute('aria-label', typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'Paper' : 'Giấy');
  root.setAttribute('aria-valuemin', '0');
  root.setAttribute('aria-valuemax', String(maximum));
  root.setAttribute('aria-valuenow', String(Math.max(0, Math.min(maximum, current))));
  const fill = element('span', 'duel-hp-mini-fill');
  fill.style.width = `${pct(current, maximum)}%`;
  root.append(fill, element('b', '', `${current}/${maximum}`));
  return root;
}
