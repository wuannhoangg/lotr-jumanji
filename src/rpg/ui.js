import {
  derived, itemPower, compare, canEquip, shopStock, shopPrice,
  expToNext, setInfo,
} from './core.js';
import {
  STATS, STAT_NAMES, RARITY, SLOTS, SLOT_NAMES, TIER_NAME,
  ITEM_BY_KEY, CONSUMABLES, CONSUMABLE_BY_KEY,
} from './data.js';
import { iconEl, RARITY_COLORS } from './icons.js';

async function optionalCombatModule() {
  const url = new URL('./combat.js', import.meta.url).href;
  try {
    return await import(url);
  } catch (error) {
    const missingNodeModule = error?.code === 'ERR_MODULE_NOT_FOUND' && error.url === url;
    const missingBrowserModule = error instanceof TypeError &&
      error.message.includes('Failed to fetch dynamically imported module') &&
      error.message.includes(url);
    if (missingNodeModule || missingBrowserModule) return null;
    throw error;
  }
}

const combatModule = await optionalCombatModule();
const coreExtras = await import('./core.js');

const NS = 'http://www.w3.org/2000/svg';
const RACES = {
  hobbit: ['hobbit', 'Hobbit', 'Hobbit'], elf: ['elf', 'Elf', 'Elf'],
  dwarf: ['dwarf', 'Người lùn', 'Dwarf'], wizard: ['wizard', 'Pháp sư', 'Wizard'],
  orc: ['orc', 'Orc', 'Orc'], foxkin: ['foxkin', 'Hồ tộc', 'Foxkin'],
  ravenkin: ['ravenkin', 'Ô nha tộc', 'Ravenkin'], treefolk: ['treefolk', 'Mộc nhân', 'Treefolk'],
};
const FX_NAMES = {
  guard: { vi: 'Chắn bóng', en: 'Shadow guard' }, move: { vi: 'Bước thêm', en: 'Extra step' },
  exp: { vi: 'EXP', en: 'EXP' }, gold: { vi: 'Vàng', en: 'Gold' }, luck: { vi: 'May', en: 'Luck' },
};
const GRADE_COLORS = { S: '#d99b35', A: '#73a66c', B: '#609bd2', C: '#a27bd0', D: '#a97752', E: '#887e70' };
const ERROR_TEXT = {
  not_enough_gold: { vi: 'Chưa đủ vàng.', en: 'Not enough gold.' },
  bag_full: { vi: 'Túi đã đầy.', en: 'Your bag is full.' },
  requirements_not_met: { vi: 'Chưa đủ điều kiện trang bị.', en: 'Requirements are not met.' },
  not_haven: { vi: 'Chỉ bán được ở ô nghỉ chân.', en: 'Items can only be sold at a haven.' },
  max_enhancement: { vi: 'Món đồ đã đạt mức nâng tối đa.', en: 'This item is fully enhanced.' },
  no_points: { vi: 'Không còn điểm chỉ số.', en: 'No stat points remain.' },
};

function node(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (value != null) el.setAttribute(key, String(value));
  }
  for (const child of kids.flat()) if (child != null) el.append(child.nodeType ? child : document.createTextNode(String(child)));
  return el;
}

function svg(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  for (const child of kids) el.append(child);
  return el;
}

function getItem(inst) {
  return inst && (ITEM_BY_KEY.get(inst.key) || CONSUMABLE_BY_KEY.get(inst.key));
}

function createPortrait(race, color) {
  const group = svg('g', { fill: color || '#b4532f', stroke: '#3a291c', 'stroke-width': '2.5', 'stroke-linejoin': 'round' });
  const ears = {
    elf: [svg('path', { d: 'M22 33 4 9l26 12M42 21 60 9 44 37' })],
    foxkin: [svg('path', { d: 'm18 29-8-22 22 13m14 0L58 7l-8 26' })],
    ravenkin: [svg('path', { d: 'M17 29 8 9l20 12m18 0L56 9l-9 25' })],
    dwarf: [svg('path', { d: 'M15 30Q4 30 9 44q4 8 11 0m24 0q8 8 11 0 5-14-6-14' })],
  };
  if (ears[race]) group.append(...ears[race]);
  group.append(
    svg('path', { d: 'M13 57q2-23 19-25 18 2 19 25z' }),
    svg('ellipse', { cx: '32', cy: '28', rx: '17', ry: '20', fill: '#f0d7b4' }),
  );
  if (race === 'wizard') group.append(svg('path', { d: 'M14 18 32 2l18 16z', fill: '#6d5782' }));
  if (race === 'orc') group.append(svg('path', { d: 'm21 39 5 9-1-11m14 2 5 9 1-12', fill: '#fff3da' }));
  if (race === 'treefolk') group.append(svg('path', { d: 'M15 12 20 3l7 8 7-10 5 11 9-5-3 13H14z', fill: '#66834f' }));
  if (race === 'ravenkin') group.append(svg('path', { d: 'm30 30 16 4-16 4z', fill: '#c98c39' }));
  group.append(
    svg('circle', { cx: '26', cy: '28', r: '1.8', fill: '#3a291c', stroke: 'none' }),
    svg('circle', { cx: '38', cy: '28', r: '1.8', fill: '#3a291c', stroke: 'none' }),
    svg('path', { d: 'M28 37q4 3 8 0', fill: 'none' }),
  );
  const portrait = svg('svg', { viewBox: '0 0 64 64', role: 'img', 'aria-label': RACES[race]?.[1] || 'Character' }, group);
  return portrait;
}

export function createRpgUI({ getState, getLang, mySeats, canAct, act, atHaven, regionOf }) {
  const lang = () => getLang() === 'en' ? 'en' : 'vi';
  const tr = (vi, en) => lang() === 'en' ? en : vi;
  const text = (value) => value?.[lang()] || value?.en || value?.vi || '';
  const itemName = (item) => text(item?.name);
  const itemColor = (item) => {
    const color = RARITY_COLORS?.[item?.rarity];
    return color?.color || color || RARITY[item?.rarity]?.color || '#887e70';
  };
  const button = (label, cls = 'ghost', onClick, attrs = {}) =>
    node('button', { type: 'button', class: cls, 'aria-label': label, onclick: onClick, ...attrs }, label);
  const el = button(tr('Túi đồ', 'Inventory'), 'ghost rpg-open', () => open(), { id: 'rpgBtn', title: tr('Nhân vật và túi đồ (C)', 'Character and inventory (C)') });
  const bagSvg = svg('svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { d: 'M9 10V7a7 7 0 0 1 14 0v3M7 10h18l2 18H5z', fill: '#c9a97a', stroke: '#3a291c', 'stroke-width': '2', 'stroke-linejoin': 'round' }),
    svg('path', { d: 'M12 17v2a4 4 0 0 0 8 0v-2', fill: 'none', stroke: '#3a291c', 'stroke-width': '2', 'stroke-linecap': 'round' }),
    svg('path', { d: 'M8 13h16', stroke: '#f6efe2', 'stroke-width': '2' }));
  el.replaceChildren(bagSvg);
  let mask = null, dialog = null, activePid = 0, activeTab = 'character', selectedUid = null, selectedShopKey = null;
  let confirmKey = '';
  let previousFocus = null;
  let toastLayer = null;

  const playerAt = (pid) => getState()?.players?.[pid];
  const currentPlayer = () => playerAt(activePid);
  const editable = (pid = activePid) => !!canAct(pid);

  function close() {
    if (!mask) return;
    document.removeEventListener('keydown', onKey, true);
    mask.remove();
    mask = dialog = null;
    if (previousFocus?.isConnected) previousFocus.focus();
  }

  function onKey(event) {
    if (!mask) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
    if (event.key !== 'Tab') return;
    const focusables = [...dialog.querySelectorAll('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')];
    if (!focusables.length) { event.preventDefault(); dialog.focus(); return; }
    const first = focusables[0], last = focusables.at(-1);
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  }

  function open(pid) {
    if (!document.body) return;
    if (mask) { if (pid != null) { activePid = pid; refresh(); } return; }
    const seats = mySeats() || [];
    activePid = pid ?? seats[0] ?? 0;
    activeTab = 'character';
    selectedUid = selectedShopKey = null;
    confirmKey = '';
    previousFocus = document.activeElement;
    dialog = node('section', { class: 'sheet rpg-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': tr('Nhân vật và hành trang', 'Character and belongings'), tabindex: '-1' });
    let pointerDownOnMask = false;
    mask = node('div', {
      class: 'rpg-mask',
      onpointerdown: (event) => { pointerDownOnMask = event.target === mask; },
      onclick: (event) => { if (pointerDownOnMask && event.target === mask) close(); },
    }, dialog);
    document.body.append(mask);
    document.addEventListener('keydown', onKey, true);
    refresh();
    (dialog.querySelector('[data-autofocus]') || dialog).focus();
  }

  function renderHeader() {
    const st = getState();
    const players = st?.players || [];
    const seats = mySeats() || [];
    const head = node('header', { class: 'rpg-head' });
    const picker = node('div', { class: 'rpg-seats', role: 'group', 'aria-label': tr('Chọn người chơi', 'Choose player') });
    players.forEach((p, pid) => {
      if (seats.length && !seats.includes(pid)) return;
      const chip = button(p.name || tr(`Người chơi ${pid + 1}`, `Player ${pid + 1}`), `rpg-seat${pid === activePid ? ' on' : ''}`, () => {
        activePid = pid; selectedUid = selectedShopKey = null; confirmKey = ''; refresh();
      }, { 'aria-pressed': pid === activePid ? 'true' : 'false' });
      chip.style.setProperty('--rpg-player', p.color || '#b4532f');
      picker.append(chip);
    });
    const title = node('div', { class: 'rpg-head-title' },
      node('h2', {}, tr('Hành trang', 'Adventurer’s satchel')),
      node('p', {}, tr('Mỗi bước đường đều có thứ để mang theo.', 'Every road leaves something worth carrying.')));
    const x = button(tr('Đóng', 'Close'), 'ghost rpg-close', close, { 'data-autofocus': '', title: tr('Đóng cửa sổ', 'Close window') });
    x.replaceChildren(svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
      svg('path', { d: 'm5 5 14 14M19 5 5 19', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.5', 'stroke-linecap': 'round' })));
    head.append(picker, title, x);
    return head;
  }

  function renderTabs() {
    const labels = [['character', tr('Nhân vật', 'Character')], ['bag', tr('Túi đồ', 'Inventory')], ['shop', tr('Cửa hàng', 'Shop')]];
    const tabs = node('nav', { class: 'rpg-tabs', role: 'tablist', 'aria-label': tr('Mục hành trang', 'Satchel sections') });
    for (const [key, label] of labels) {
      tabs.append(button(label, `rpg-tab${activeTab === key ? ' on' : ''}`, () => {
        activeTab = key; selectedUid = selectedShopKey = null; confirmKey = ''; refresh();
      }, { role: 'tab', 'aria-selected': activeTab === key ? 'true' : 'false', tabindex: activeTab === key ? '0' : '-1' }));
    }
    tabs.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const order = labels.map(([key]) => key);
      const index = order.indexOf(activeTab);
      activeTab = order[(index + (event.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length];
      selectedUid = selectedShopKey = null; refresh();
      dialog.querySelector('.rpg-tab.on')?.focus();
    });
    return tabs;
  }

  function statLines(p) {
    const d = derived(p);
    return node('div', { class: 'rpg-stats' }, ...STATS.map((stat) => {
      const base = p.rpg.stats[stat] || 0;
      const total = d.stats[stat] || base;
      const bonus = total - base;
      return node('div', { class: 'rpg-stat' },
        node('span', {}, STAT_NAMES[lang()][stat]),
        node('b', {}, bonus ? `${base} + ${bonus}` : String(base)),
        editable() && p.rpg.points > 0 && base < 99
          ? button('+', 'rpg-plus', () => run('stat', stat), { 'aria-label': tr(`Cộng ${STAT_NAMES.vi[stat]}`, `Add ${STAT_NAMES.en[stat]}`) })
          : node('span', { class: 'rpg-stat-space', 'aria-hidden': 'true' }));
    }));
  }

  function derivedStats(p) {
    const d = derived(p);
    const maxHp = Number(d.maxHp ?? p.rpg.maxHp ?? p.rpg.hp) || 0;
    const hp = typeof coreExtras.hpOf === 'function'
      ? coreExtras.hpOf(p)
      : Number(p.rpg.hp ?? maxHp) || 0;
    const values = [
      ['ATK', d.atk], ['DEF', d.def], [tr('Lực chiến', 'Power'), d.power],
      [tr('Giấy', 'Paper'), `${hp} / ${maxHp}`],
      [`${tr('Chí mạng', 'Critical hit')}%`, `${Math.round((Number(d.crit) || 0) * 100)}%`],
      [`${tr('Né', 'Dodge')}%`, `${Math.round((Number(d.dodge) || 0) * 100)}%`],
      [`${tr('Chắn bóng', 'Guard')}%`, `${Math.round(d.guard * 100)}%`],
      [`${tr('Bước thêm', 'Extra step')}%`, `${Math.round(d.moveChance * 100)}%`],
      ['EXP%', `${Math.round((d.expMult - 1) * 100)}%`],
      [`${tr('Vàng', 'Gold')}%`, `${Math.round((d.goldMult - 1) * 100)}%`],
      [tr('May', 'Luck'), d.lootLuck],
    ];
    return node('div', { class: 'rpg-derived' }, ...values.map(([label, value]) =>
      node('div', { class: 'rpg-derived-cell' }, node('span', {}, label), node('b', {}, String(value)))));
  }

  function weaponTrait(p) {
    if (typeof combatModule?.traitOf !== 'function') return null;
    const item = getItem(p.rpg.equip?.weapon);
    if (!item) return null;
    const raw = combatModule.traitOf(p);
    const trait = typeof raw === 'string' ? combatModule.TRAITS?.[raw] : raw;
    const traitName = trait?.name?.[lang()] || trait?.[lang()];
    if (typeof traitName !== 'string' || !traitName) return null;
    const desc = trait?.desc?.[lang()];
    return node('p', { class: 'rpg-weapon-trait' },
      `${tr('Vũ khí', 'Weapon')}: ${itemName(item)} · ${traitName}${desc ? ` · ${desc}` : ''}`);
  }

  function equipment(p) {
    const set = setInfo(p);
    const layout = ['weapon', 'head', 'amulet', 'offhand', 'body', 'relic', 'cloak', 'hands', 'ring', 'feet'];
    const area = node('div', { class: 'rpg-doll', 'aria-label': tr('Trang bị', 'Equipment') });
    area.append(node('div', { class: 'rpg-portrait', style: `--rpg-player:${p.color || '#b4532f'}` }, createPortrait(p.race, p.color)));
    for (const slot of layout) {
      const inst = p.rpg.equip[slot];
      const item = getItem(inst);
      const cell = button(item ? itemName(item) : SLOT_NAMES[lang()][slot], `rpg-equip rpg-slot-${slot}${item ? '' : ' empty'}`, () => {
        if (inst) showDetail(inst.uid);
      }, { 'aria-label': item ? `${SLOT_NAMES[lang()][slot]}: ${itemName(item)}. ${tr('Xem chi tiết', 'View details')}` : `${SLOT_NAMES[lang()][slot]}: ${tr('Trống', 'Empty')}`, disabled: item ? null : '' });
      cell.style.setProperty('--rpg-rarity', itemColor(item));
      if (item) {
        const contents = [iconEl(item, 38), node('span', { class: 'rpg-equip-name' }, itemName(item))];
        if (item.tier === set?.tier) {
          cell.style.position = 'relative';
          contents.push(setChip());
        }
        cell.replaceChildren(...contents);
      }
      else cell.replaceChildren(node('span', { class: 'rpg-equip-empty' }, '·'), node('span', {}, SLOT_NAMES[lang()][slot]));
      area.append(cell);
    }
    return area;
  }

  function setChip() {
    return node('span', {
      class: 'rpg-set-chip',
      style: 'position:absolute;z-index:2;top:3px;right:3px;width:auto;padding:1px 5px;border-radius:8px;background:#d9bd79;color:#382a1b;font-size:10px;font-weight:700;line-height:1.3;overflow:visible;text-overflow:clip;white-space:nowrap',
    }, tr('Bộ', 'Set'));
  }

  function setSummary(p) {
    const set = setInfo(p);
    if (!set) return null;
    const milestones = set.marks.map(({ n, pct, active }) => node('span', {
      class: `rpg-set-mark${active ? ' active' : ''}`,
      style: `padding:2px 6px;border-radius:8px;background:${active ? '#d9bd79' : 'rgba(58,41,28,.08)'};color:#382a1b;opacity:${active ? '1' : '0.48'};${active ? 'font-weight:700' : ''}`,
      'aria-label': tr(`${n} món: +${pct}% ATK và DEF${active ? ', đã đạt' : ''}`, `${n} items: +${pct}% ATK and DEF${active ? ', reached' : ''}`),
    }, `${n} · +${pct}%`));
    return node('div', { class: 'rpg-set-summary', 'aria-label': tr('Bộ trang bị', 'Equipment set') },
      node('strong', {}, `${set.name[lang()]} ${set.count}/10`),
      node('div', { class: 'rpg-set-marks', style: 'display:flex;gap:5px;flex-wrap:wrap;align-items:center' }, ...milestones));
  }

  function characterTab(p) {
    const race = RACES[p.race];
    const need = expToNext(p.rpg.level);
    const progress = Math.min(100, Math.round(p.rpg.exp / need * 100));
    const summary = node('section', { class: 'rpg-char-summary' },
      node('div', { class: 'rpg-race-name' }, race?.[lang() === 'en' ? 2 : 1] || tr('Lữ khách', 'Traveler')),
      node('div', { class: 'rpg-char-ident' },
        node('strong', {}, p.name || tr('Lữ khách', 'Traveler')),
        node('span', {}, tr(`Cấp ${p.rpg.level}`, `Level ${p.rpg.level}`))),
      node('div', { class: 'rpg-exp' },
        node('div', { class: 'rpg-exp-label' }, node('span', {}, 'EXP'), node('span', {}, `${p.rpg.exp} / ${need}`)),
        node('div', { class: 'rpg-exp-track', role: 'progressbar', 'aria-label': tr('Kinh nghiệm', 'Experience'), 'aria-valuenow': progress, 'aria-valuemin': '0', 'aria-valuemax': '100' },
          node('span', { style: `width:${progress}%` }))),
      node('div', { class: 'rpg-gold' }, node('span', {}, tr('Vàng', 'Gold')), node('b', {}, `◈ ${p.rpg.gold}`)));
    const character = node('div', { class: 'rpg-character-view' },
      node('div', { class: 'rpg-char-top' },
        node('div', { class: 'rpg-char-portrait', style: `--rpg-player:${p.color || '#b4532f'}` }, createPortrait(p.race, p.color)),
        summary),
      node('div', { class: 'rpg-points' }, tr(`Điểm chỉ số: ${p.rpg.points}`, `Stat points: ${p.rpg.points}`)),
      statLines(p),
      derivedStats(p),
      setSummary(p),
      weaponTrait(p),
      equipment(p));
    const detail = selectedUid ? inventoryItem(p, selectedUid) : null;
    return node('div', { class: `rpg-content rpg-character${detail ? ' has-detail' : ''}` }, character, detail);
  }

  function bagGrid(p) {
    const grid = node('div', { class: 'rpg-grid', 'aria-label': tr('Các món trong túi', 'Items in bag') });
    const set = setInfo(p);
    for (let i = 0; i < 24; i++) {
      const inst = p.rpg.bag[i];
      const item = getItem(inst);
      if (!inst || !item) {
        grid.append(node('div', { class: 'rpg-item-cell empty', 'aria-hidden': 'true' }));
        continue;
      }
      const cell = button(itemName(item), `rpg-item-cell${selectedUid === inst.uid ? ' selected' : ''}${item.rarity === 'mystic' ? ' shimmer' : ''}${item.rarity === 'legendary' ? ' legendary' : ''}`, () => {
        selectedUid = inst.uid; confirmKey = ''; refresh();
      }, { 'aria-label': `${itemName(item)}${inst.count > 1 ? ` ×${inst.count}` : ''}`, 'aria-pressed': selectedUid === inst.uid ? 'true' : 'false' });
      cell.style.setProperty('--rpg-rarity', itemColor(item));
      const contents = [iconEl(item, 48)];
      if (item.tier === set?.tier) contents.push(setChip());
      if (inst.count > 1) contents.push(node('span', { class: 'rpg-count' }, String(inst.count)));
      cell.replaceChildren(...contents);
      grid.append(cell);
    }
    return grid;
  }

  function kv(label, value, cls = '') {
    return node('div', { class: `rpg-kv ${cls}`.trim() }, node('span', {}, label), node('b', {}, value));
  }

  function effectLines(item) {
    const rows = [];
    for (const [key, amount] of Object.entries(item.bonus || {})) {
      if (amount) rows.push(kv(STAT_NAMES[lang()][key] || key, `+${amount}`));
    }
    for (const [key, amount] of Object.entries(item.fx || {})) {
      if (amount) rows.push(kv(FX_NAMES[key]?.[lang()] || key, `+${amount}%`));
    }
    return rows;
  }

  function detailActions(item, inst, source) {
    const p = currentPlayer();
    const owns = source === 'bag' || source === 'equip';
    const allowed = editable();
    const actions = node('div', { class: 'rpg-actions' });
    const runConfirm = (op, arg, key, label, danger = false, disabled = false) => {
      const armed = confirmKey === key;
      actions.append(button(armed ? tr('Bấm lần nữa để xác nhận', 'Press again to confirm') : label,
        danger ? 'rpg-action danger' : 'rpg-action',
        () => {
          if (!armed) { confirmKey = key; refresh(); return; }
          confirmKey = '';
          run(op, arg);
        }, { disabled: !allowed || disabled ? '' : null }));
    };
    if (source === 'bag' && item.slot !== 'use') {
      actions.append(button(tr('Mặc', 'Equip'), 'big rpg-action', () => run('equip', inst.uid), { disabled: !allowed || !canEquip(p, inst) ? '' : null }));
    }
    if (source === 'bag' && item.slot === 'use') {
      actions.append(button(tr('Dùng', 'Use'), 'big rpg-action', () => run('use', inst.uid), { disabled: !allowed ? '' : null }));
    }
    if (source === 'bag' && item.slot !== 'use') {
      const next = (inst.enh || 0) + 1;
      const cost = Math.round((Number(item.price) || 0) * 0.35 * next);
      const chance = next <= 3 ? 100 : next <= 6 ? 75 : next <= 8 ? 55 : 35;
      const odds = Math.min(100, chance + derived(p).stats.luk / 4);
      const oddsText = Number.isInteger(odds) ? odds : odds.toFixed(1);
      const label = `${tr('Nâng cấp', 'Enhance')} · ${cost} ◈ · ${tr('tỉ lệ', 'chance')} ${oddsText}%`;
      actions.append(button(label, 'rpg-action', () => run('enhance', inst.uid), { disabled: !allowed || next > 10 || p.rpg.gold < cost ? '' : null }));
    }
    if (source === 'bag') {
      const sell = atHaven(activePid);
      const sale = Math.round((Number(item.price) || 0) * 0.4 * (inst.count || 1));
      runConfirm('sell', inst.uid, `sell:${inst.uid}`,
        `${tr('Bán', 'Sell')} · ${sale} ◈${sell ? '' : ` · ${tr('chỉ ở ô nghỉ chân', 'haven only')}`}`, true, !sell);
      runConfirm('drop', inst.uid, `drop:${inst.uid}`, tr('Vứt bỏ', 'Discard'), true);
    }
    if (source === 'equip') {
      actions.append(button(tr('Gỡ', 'Unequip'), 'rpg-action', () => run('unequip', item.slot), { disabled: !allowed ? '' : null }));
    }
    if (source === 'shop') {
      const price = shopPrice(item, atHaven(activePid));
      actions.append(button(`${tr('Mua', 'Buy')} · ${price} ◈`, 'big rpg-action', () => run('buy', item.key), { disabled: !allowed || p.rpg.gold < price ? '' : null }));
    }
    return actions;
  }

  function inventoryItem(p, uid) {
    const inst = p.rpg.bag.find((entry) => entry.uid === uid);
    if (inst) {
      const item = getItem(inst);
      return item ? itemDetail(item, inst, 'bag') : null;
    }
    for (const slot of SLOTS) {
      const equipped = p.rpg.equip[slot];
      if (equipped?.uid !== uid) continue;
      const item = getItem(equipped);
      return item ? itemDetail(item, equipped, 'equip') : null;
    }
    return null;
  }

  function showDetail(uid) {
    selectedUid = uid;
    confirmKey = '';
    refresh();
  }

  function itemDetail(item, inst, source) {
    const p = currentPlayer();
    const rarity = RARITY[item.rarity];
    const power = itemPower(inst, p);
    const requirementsMet = item.slot === 'use' || canEquip(p, inst);
    const detail = node('aside', { class: `rpg-detail${item.rarity === 'legendary' ? ' legendary' : ''}${item.rarity === 'mystic' ? ' mystic' : ''}`, style: `--rpg-rarity:${itemColor(item)}`, 'aria-label': itemName(item) });
    const top = node('div', { class: 'rpg-detail-head' }, iconEl(item, 58),
      node('div', { class: 'rpg-detail-title' },
        node('h3', {}, itemName(item)),
        node('div', { class: 'rpg-item-meta' },
          node('span', { class: 'rpg-rarity' }, text(rarity)),
          node('span', {}, `${text(TIER_NAME[item.tier] || TIER_NAME[0])} · ${SLOT_NAMES[lang()][item.slot] || ''}`))));
    detail.append(top);
    if (item.slot !== 'use') {
      const required = node('div', { class: `rpg-requirement${requirementsMet ? '' : ' missing'}` },
        `${tr('Yêu cầu cấp', 'Level requirement')} ${item.lvl || 1}`,
        ...Object.entries(item.req || {}).map(([stat, value]) => ` · ${STAT_NAMES[lang()][stat]} ${value}`));
      detail.append(required);
      detail.append(node('div', { class: 'rpg-power' }, String(power.power), node('span', {}, tr('Sức mạnh', 'Power'))),
        node('div', { class: 'rpg-affinity' }, `${tr('Tương thích', 'Affinity')} ${power.affinity}%`));
      const grades = Object.entries(item.scale || {});
      if (grades.length) detail.append(node('div', { class: 'rpg-grades', 'aria-label': tr('Hạng tương thích', 'Scaling grades') }, ...grades.map(([stat, grade]) =>
        node('span', { style: `--rpg-grade:${GRADE_COLORS[grade] || '#887e70'}` }, `${STAT_NAMES[lang()][stat]} ${grade}`))));
      const current = p.rpg.equip[item.slot];
      if (current && current.uid !== inst.uid) {
        const comparison = compare(p, current, inst);
        detail.append(node('div', { class: `rpg-compare${comparison.delta >= 0 ? ' better' : ' worse'}` },
          `${tr('So với đang mặc', 'Compared with equipped')}  ${comparison.delta >= 0 ? '↑' : '↓'} ${comparison.delta > 0 ? '+' : ''}${comparison.delta}`));
      }
      if (inst.enh) detail.append(kv(tr('Nâng cấp', 'Enhancement'), `+${inst.enh}`));
    }
    const rows = effectLines(item);
    if (rows.length) detail.append(node('div', { class: 'rpg-bonuses' }, ...rows));
    detail.append(node('p', { class: 'rpg-lore' }, text(item.lore)));
    detail.append(detailActions(item, inst, source));
    return detail;
  }

  function bagTab(p) {
    const auto = button(tr('Tự trang bị', 'Auto-equip'), 'ghost rpg-auto', () => run('auto'), { disabled: !editable() ? '' : null });
    const left = node('section', { class: 'rpg-bag-area' },
      node('div', { class: 'rpg-section-head' }, node('h3', {}, tr('Túi đồ', 'Inventory')), node('span', {}, `${p.rpg.bag.length} / 24`), auto),
      bagGrid(p));
    const detail = selectedUid ? inventoryItem(p, selectedUid) : node('p', { class: 'rpg-empty-detail' }, tr('Chọn một món để xem chi tiết.', 'Choose an item to see its details.'));
    return node('div', { class: 'rpg-content rpg-bag' }, left, detail);
  }

  function shopTab(p) {
    const region = Math.max(0, Number(regionOf(activePid)) || 0);
    const stockKeys = shopStock(getState()?.seed, region);
    const keys = [...stockKeys, ...CONSUMABLES.map((item) => item.key)];
    const grid = node('div', { class: 'rpg-shop-grid', 'aria-label': tr('Hàng trong cửa tiệm', 'Shop stock') });
    keys.forEach((key) => {
      const item = ITEM_BY_KEY.get(key) || CONSUMABLE_BY_KEY.get(key);
      if (!item) return;
      const price = shopPrice(item, atHaven(activePid));
      const poor = p.rpg.gold < price;
      const cell = button('', `rpg-shop-item${selectedShopKey === key ? ' selected' : ''}${poor ? ' poor' : ''}${item.rarity === 'mystic' ? ' shimmer' : ''}${item.rarity === 'legendary' ? ' legendary' : ''}`,
        () => { selectedShopKey = key; confirmKey = ''; refresh(); },
        { 'aria-label': `${itemName(item)}, ${price} ${tr('vàng', 'gold')}`, 'aria-pressed': selectedShopKey === key ? 'true' : 'false', 'aria-disabled': poor ? 'true' : 'false' });
      cell.style.setProperty('--rpg-rarity', itemColor(item));
      cell.append(iconEl(item, 46), node('span', { class: 'rpg-shop-name' }, itemName(item)), node('b', { class: 'rpg-shop-price' }, `${price} ◈`));
      grid.append(cell);
    });
    const note = node('p', { class: 'rpg-shop-note' }, tr('Ô nghỉ chân: giá thường; ngoài đường: +25%.', 'At a haven: regular price; on the road: +25%.'));
    const item = selectedShopKey && (ITEM_BY_KEY.get(selectedShopKey) || CONSUMABLE_BY_KEY.get(selectedShopKey));
    const detail = item ? itemDetail(item, { uid: '', key: item.key, enh: 0 }, 'shop')
      : node('p', { class: 'rpg-empty-detail' }, tr('Chọn món muốn mua.', 'Choose an item to buy.'));
    return node('div', { class: 'rpg-content rpg-shop' }, node('section', { class: 'rpg-shop-area' }, note, grid), detail);
  }

  function content() {
    const p = currentPlayer();
    if (!p) return node('p', { class: 'rpg-empty-detail' }, tr('Chưa có người chơi.', 'No players are available.'));
    return activeTab === 'character' ? characterTab(p) : activeTab === 'bag' ? bagTab(p) : shopTab(p);
  }

  function refresh() {
    if (!dialog) return;
    dialog.replaceChildren(renderHeader(), renderTabs(), node('div', { class: 'rpg-body', 'data-rpg-body': '' }, content()));
  }

  async function run(op, arg) {
    const pid = activePid;
    if (!editable(pid)) return;
    try {
      const response = await act(pid, op, arg);
      if (!response?.ok) {
        const error = response?.error || 'action_failed';
        showMessage(ERROR_TEXT[error]?.[lang()] || tr('Không thể thực hiện thao tác.', 'That action could not be completed.'));
        return;
      }
      selectedUid = op === 'equip' || op === 'use' || op === 'drop' || op === 'sell' ? null : selectedUid;
      selectedShopKey = op === 'buy' ? null : selectedShopKey;
      refresh();
    } catch (error) {
      showMessage(ERROR_TEXT[error?.message]?.[lang()] || tr('Không thể thực hiện thao tác.', 'That action could not be completed.'));
    }
  }

  function showMessage(message) {
    if (!dialog) return;
    const body = dialog.querySelector('[data-rpg-body]');
    if (!body) return;
    let line = body.querySelector('.rpg-error');
    if (!line) { line = node('p', { class: 'rpg-error', role: 'status' }); body.prepend(line); }
    line.textContent = message;
  }

  function isOpen() { return !!mask; }

  function toast(pid, reward) {
    if (!document.body || !reward) return;
    if (!toastLayer) {
      toastLayer = node('div', { class: 'rpg-toasts', 'aria-live': 'polite', 'aria-relevant': 'additions' });
      document.body.append(toastLayer);
    }
    const p = playerAt(pid);
    const row = node('div', { class: 'rpg-toast', role: 'status' },
      node('span', { class: 'rpg-toast-player' }, p?.name || tr('Lữ khách', 'Traveler')),
      reward.exp ? node('b', {}, `+${reward.exp} EXP`) : null,
      reward.gold ? node('b', {}, `+${reward.gold} ◈`) : null);
    if (reward.loot) {
      const item = getItem(reward.loot);
      if (item) {
        row.append(iconEl(item, 34), node('span', { class: 'rpg-toast-loot', style: `--rpg-rarity:${itemColor(item)}` }, itemName(item)));
      }
    }
    if (reward.levels) row.append(node('strong', { class: 'rpg-toast-level' }, tr(`Lên cấp ${p?.rpg?.level || ''}! +${reward.levels * 3} điểm`, `Level up to ${p?.rpg?.level || ''}! +${reward.levels * 3} points`)));
    toastLayer.append(row);
    setTimeout(() => {
      row.classList.add('leaving');
      setTimeout(() => row.remove(), 220);
    }, 3500);
  }

  return { el, open, close, isOpen, refresh, toast };
}
