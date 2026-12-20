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
  target.replaceChildren(page);
}

function pct(value, max) {
  const n = Number(value), m = Number(max);
  return Number.isFinite(n) && Number.isFinite(m) && m > 0
    ? Math.max(0, Math.min(100, n / m * 100))
    : 0;
}

function bar(label, value, max, tone, initialValue = value) {
  const current = Number.isFinite(Number(value)) ? Number(value) : 0;
  const maximum = Number.isFinite(Number(max)) && Number(max) > 0 ? Number(max) : 1;
  const wrap = element('div', `duel-bar duel-bar-${tone}`);
  const head = element('div', 'duel-bar-head');
  head.append(element('span', '', label), element('b', '', `${current} / ${maximum}`));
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
  if (!options?.live) return element('div', `duel-option${className ? ` ${className}` : ''}`, label);
  const button = element('button', `duel-option duel-button${className ? ` ${className}` : ''}`, label);
  button.type = 'button';
  button.addEventListener('click', () => {
    onChoose(index, button);
  });
  return button;
}

function choicePage(options, title, choices, page = null) {
  if (!page) {
    page = element('section', 'duel-page');
    page.append(element('h2', 'duel-title', title));
  }
  let pressed = false;
  const list = element('div', 'duel-choices');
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
  page.append(list);
  mount(page, options);
  return {
    mirror: (value) => {
      const selected = Number.isInteger(value?.i) ? value.i : -1;
      entries.forEach((entry, i) => entry.classList.toggle('sel', i === selected));
    },
  };
}

function intro(args, options = {}) {
  const lang = langOf(args, options);
  const mon = args?.mon || {};
  const name = text(mon[lang] || mon.vi || mon.key, lang);
  const page = element('section', 'duel-page duel-intro');
  page.append(element('h2', 'duel-title', name));
  if (args?.blurb) page.append(element('p', 'duel-blurb', text(args.blurb, lang)));
  if (mon.effectName) page.append(element('p', 'duel-trait', `${lang === 'en' ? 'Creature trait' : 'Đặc tính quái'}: ${text(mon.effectName, lang)}`));

  const max = Math.max(Number(args?.P) || 0, Number(args?.MP) || 0, 1);
  const compare = element('div', 'duel-compare');
  compare.append(
    bar(lang === 'en' ? 'Your power' : 'Lực chiến của bạn', args?.P, max, 'power'),
    bar(lang === 'en' ? 'Monster power' : 'Sức quái', args?.MP, max, 'monster'),
  );
  const verdict = VERDICTS[args?.verdict] || VERDICTS.even;
  compare.append(element('p', 'duel-verdict', verdict[lang]));
  page.append(compare);
  if (args?.ring === true) {
    page.append(element('span', 'duel-ring-chip', lang === 'en'
      ? 'Ring bearer · +20% power'
      : 'Người giữ Nhẫn · +20% Lực chiến'));
  }

  const retreat = args?.canRetreat === true;
  const choices = [[lang === 'en' ? 'Fight' : 'Chiến', 0, 'duel-fight']];
  if (retreat) choices.push([
    lang === 'en' ? 'Retreat · lose 2 steps and 10% of your gold' : 'Rút lui · lùi 2 bước và mất 10% vàng',
    1,
    'duel-retreat',
  ]);
  return choicePage(options, lang === 'en' ? 'Face the creature' : 'Đối mặt sinh vật', choices, page);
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

  const bars = element('div', 'duel-bars');
  bars.append(
    bar(lang === 'en' ? 'Monster nerve' : 'Gan quái', args?.nerve, args?.ganMax, 'monster'),
    bar(lang === 'en' ? 'Your paper' : 'Giấy của bạn', args?.hp, args?.hpMax, 'paper'),
  );
  page.append(bars);

  if (args?.weapon?.name || args?.weapon?.trait) {
    const trait = args.weapon.trait || {};
    const traitName = text(trait.name || trait[lang], lang);
    const weaponText = [
      text(args.weapon.name, lang),
      traitName,
      text(trait.desc, lang),
    ].filter(Boolean).join(' · ');
    page.append(element('p', 'duel-weapon', `${lang === 'en' ? 'Weapon' : 'Vũ khí'}: ${weaponText}`));
  }
  if (args?.traitText) page.append(element('p', 'duel-trait', text(args.traitText, lang)));

  const choices = stanceEntries(args?.stances).map(([key, config], index) => {
    const title = text(config[lang], lang) || ({
      strike: lang === 'en' ? 'Strike' : 'Công',
      steady: lang === 'en' ? 'Steady' : 'Vững',
      guard: lang === 'en' ? 'Guard' : 'Thủ',
    }[key]);
    const desc = text(config.desc, lang);
    return [`${title}${desc ? ` · ${desc}` : ''}`, index, `duel-stance-${key}`];
  });
  const last = args?.last;
  if (last) {
    const result = text(last.text, lang) || (lang === 'en'
      ? `You dealt ${Number(last.dealt) || 0}; took ${Number(last.taken) || 0}${last.crit ? ' · Critical hit' : ''}${last.dodged ? ' · Dodged' : ''}`
      : `Bạn gây ${Number(last.dealt) || 0}; nhận ${Number(last.taken) || 0}${last.crit ? ' · Chí mạng' : ''}${last.dodged ? ' · Né được' : ''}`);
    page.append(element('p', 'duel-last', result));
  }
  return choicePage(options, lang === 'en' ? 'Choose your stance' : 'Chọn thế giao đấu', choices, page);
}

function roundResult(args, options = {}) {
  const lang = langOf(args, options);
  const dealt = Number(args?.dealt) || 0;
  const taken = Number(args?.taken) || 0;
  const summary = text(args?.text, lang) || (lang === 'en'
    ? `You dealt ${dealt}${args?.crit ? ' (critical hit)' : ''}; the creature struck for ${taken}${args?.dodged ? ' (dodged)' : ''}.`
    : `Bạn gây ${dealt}${args?.crit ? ' (chí mạng)' : ''}; quái đánh trả ${taken}${args?.dodged ? ' (đã né)' : ''}.`);
  const page = element('section', 'duel-page duel-round');
  page.append(element('p', 'duel-round-text', summary));
  const bars = element('div', 'duel-bars');
  const priorNerve = Math.max(0, (Number(args?.nerve) || 0) + dealt);
  const priorHp = Math.max(0, (Number(args?.hp) || 0) + (args?.dodged ? 0 : taken));
  bars.append(
    bar(lang === 'en' ? 'Monster nerve' : 'Gan quái', args?.nerve, args?.ganMax, 'monster', priorNerve),
    bar(lang === 'en' ? 'Your paper' : 'Giấy của bạn', args?.hp, args?.hpMax, 'paper', priorHp),
  );
  page.append(bars);
  const choices = [[lang === 'en' ? 'Continue' : 'Tiếp tục', 0, 'duel-continue']];
  return choicePage(options, lang === 'en' ? 'The clash settles' : 'Hiệp đấu khép lại', choices, page);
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
