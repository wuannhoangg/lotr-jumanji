import {
  derived, itemPower, canEquip, shopStock, shopPrice, expToNext, setInfo, hpOf,
  effectText, BAG_TOOLS,
} from './core.js';
import {
  STATS, STAT_NAMES, RARITY, SLOTS, SLOT_NAMES, BAG_MAX,
  ITEM_BY_KEY, CONSUMABLES, CONSUMABLE_BY_KEY,
} from './data.js';
import { iconEl, RARITY_COLORS } from './icons.js';
import * as combat from './combat.js';
import { attachPeek, closePeek, peekHint, peekSeen } from './peek.js';
import {
  el as node, itemOf as getItem, itemCard, termCard, diffList, reqRows, bonusRows, itemHead, traitLine,
  missingText, num,
} from './itemview.js';

const NS = 'http://www.w3.org/2000/svg';
const RACES = {
  hobbit: ['hobbit', 'Hobbit', 'Hobbit'], elf: ['elf', 'Elf', 'Elf'],
  dwarf: ['dwarf', 'Người lùn', 'Dwarf'], wizard: ['wizard', 'Pháp sư', 'Wizard'],
  orc: ['orc', 'Orc', 'Orc'], foxkin: ['foxkin', 'Hồ tộc', 'Foxkin'],
  ravenkin: ['ravenkin', 'Ô nha tộc', 'Ravenkin'], treefolk: ['treefolk', 'Mộc nhân', 'Treefolk'],
};
const ERROR_TEXT = {
  not_enough_gold: { vi: 'Chưa đủ vàng.', en: 'Not enough gold.' },
  bag_full: { vi: 'Túi đã đầy.', en: 'Your bag is full.' },
  requirements_not_met: { vi: 'Chưa đủ điều kiện trang bị.', en: 'Requirements are not met.' },
  not_haven: { vi: 'Chỉ bán được ở ô nghỉ chân.', en: 'Items can only be sold at a haven.' },
  max_enhancement: { vi: 'Món đồ đã đạt mức nâng tối đa.', en: 'This item is fully enhanced.' },
  no_points: { vi: 'Không còn điểm chỉ số.', en: 'No stat points remain.' },
  timeout: { vi: 'Máy chủ chưa trả lời, thử lại.', en: 'The host has not answered, try again.' },
};

function svg(tag, attrs = {}, ...kids) {
  const out = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) out.setAttribute(key, String(value));
  for (const child of kids) out.append(child);
  return out;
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
  return svg('svg', { viewBox: '0 0 64 64', role: 'img', 'aria-label': RACES[race]?.[1] || 'Character' }, group);
}

const lockIcon = () => svg('svg', { viewBox: '0 0 16 16', class: 'rpg-lock', 'aria-hidden': 'true' },
  svg('path', { d: 'M5 7V5a3 3 0 0 1 6 0v2', fill: 'none', stroke: '#3a291c', 'stroke-width': '2' }),
  svg('rect', { x: '3', y: '7', width: '10', height: '7', rx: '1.5', fill: '#3a291c' }));

export function createRpgUI({ getState, getLang, mySeats, canAct, act, atHaven, regionOf }) {
  const lang = () => getLang() === 'en' ? 'en' : 'vi';
  const tr = (vi, en) => lang() === 'en' ? en : vi;
  const itemName = (item) => item?.name?.[lang()] || item?.name?.vi || '';
  const itemColor = (item) => RARITY_COLORS?.[item?.rarity]?.color || RARITY[item?.rarity]?.color || '#887e70';
  const button = (label, cls = 'ghost', onClick, attrs = {}) =>
    node('button', { type: 'button', class: cls, 'aria-label': label, onclick: onClick, ...attrs }, label);
  const openButton = button(tr('Túi đồ', 'Inventory'), 'ghost rpg-open', () => open(), { id: 'rpgBtn', title: tr('Nhân vật và túi đồ (C)', 'Character and inventory (C)') });
  openButton.replaceChildren(svg('svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { d: 'M9 10V7a7 7 0 0 1 14 0v3M7 10h18l2 18H5z', fill: '#c9a97a', stroke: '#3a291c', 'stroke-width': '2', 'stroke-linejoin': 'round' }),
    svg('path', { d: 'M12 17v2a4 4 0 0 0 8 0v-2', fill: 'none', stroke: '#3a291c', 'stroke-width': '2', 'stroke-linecap': 'round' }),
    svg('path', { d: 'M8 13h16', stroke: '#f6efe2', 'stroke-width': '2' })));

  let mask = null, dialog = null, activePid = 0, activeTab = 'character';
  let selectedUid = null, selectedShopKey = null, selectedSlot = null;
  let filter = 'all', sortByPower = false;
  let confirmKey = '', notice = null;
  let previousFocus = null, toastLayer = null;
  let closeWaiters = [];
  const seen = new Set();   // `${pid}:${uid}` of bag items the player has already looked at
  let seeded = false;

  const playerAt = (pid) => getState()?.players?.[pid];
  const currentPlayer = () => playerAt(activePid);
  const editable = (pid = activePid) => !!canAct(pid);
  const seenKey = (uid) => `${activePid}:${uid}`;
  const markSeen = () => { for (const inst of currentPlayer()?.rpg?.bag || []) seen.add(seenKey(inst.uid)); };
  const clearSelection = () => { selectedUid = selectedShopKey = selectedSlot = null; confirmKey = ''; notice = null; };

  function close() {
    if (!mask) return;
    markSeen();
    closePeek();
    document.removeEventListener('keydown', onKey, true);
    mask.remove();
    mask = dialog = null;
    if (previousFocus?.isConnected) previousFocus.focus();
    const waiting = closeWaiters; closeWaiters = [];
    for (const done of waiting) done();
  }
  /** Resolves when the dialog is closed (at once when it is not open). */
  const whenClosed = () => mask ? new Promise((done) => closeWaiters.push(done)) : Promise.resolve();

  function onKey(event) {
    if (!mask) return;
    if (event.key === 'Escape') {
      event.preventDefault(); event.stopPropagation();
      if (selectedUid || selectedShopKey || selectedSlot) { clearSelection(); refresh(); } else close();
      return;
    }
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

  function open(pid, { tab } = {}) {
    if (!document.body) return;
    if (mask) {
      if (pid != null) activePid = pid;
      if (tab) { activeTab = tab; clearSelection(); }
      refresh();
      return;
    }
    const seats = mySeats() || [];
    activePid = pid ?? seats[0] ?? 0;
    activeTab = tab || 'character';
    clearSelection();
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

  // ---------------------------------------------------------------- header and tabs
  function renderHeader(p) {
    const players = getState()?.players || [];
    const seats = mySeats() || [];
    const head = node('header', { class: 'rpg-head' });
    head.append(node('h2', { class: 'rpg-head-title' }, tr('Hành trang', 'Satchel')));
    const own = players.map((q, pid) => [q, pid]).filter(([, pid]) => !seats.length || seats.includes(pid));
    if (own.length > 1) {
      const picker = node('div', { class: 'rpg-seats', role: 'group', 'aria-label': tr('Chọn người chơi', 'Choose player') });
      for (const [q, pid] of own) {
        const chip = button(q.name || tr(`Người chơi ${pid + 1}`, `Player ${pid + 1}`), `rpg-seat${pid === activePid ? ' on' : ''}`, () => {
          markSeen(); activePid = pid; clearSelection(); refresh();
        }, { 'aria-pressed': pid === activePid ? 'true' : 'false', 'data-k': `seat-${pid}` });
        chip.style.setProperty('--rpg-player', q.color || '#b4532f');
        picker.append(chip);
      }
      head.append(picker);
    }
    if (p) head.append(node('div', { class: 'rpg-goldchip', 'aria-label': `${tr('Vàng', 'Gold')} ${p.rpg.gold}` },
      node('span', { 'aria-hidden': 'true' }, '◈'), node('b', {}, String(p.rpg.gold))));
    const x = button(tr('Đóng', 'Close'), 'ghost rpg-close', close, { 'data-autofocus': '', title: tr('Đóng cửa sổ', 'Close window') });
    x.replaceChildren(svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
      svg('path', { d: 'm5 5 14 14M19 5 5 19', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.5', 'stroke-linecap': 'round' })));
    head.append(x);
    return head;
  }

  const TABS = () => [['character', tr('Nhân vật', 'Character')], ['bag', tr('Túi đồ', 'Inventory')], ['shop', tr('Cửa hàng', 'Shop')]];
  function setTab(key) {
    if (activeTab === 'bag') markSeen();
    activeTab = key; clearSelection(); refresh();
  }

  function renderTabs() {
    const tabs = node('nav', { class: 'rpg-tabs', role: 'tablist', 'aria-label': tr('Mục hành trang', 'Satchel sections') });
    for (const [key, label] of TABS()) {
      tabs.append(button(label, `rpg-tab${activeTab === key ? ' on' : ''}`, () => setTab(key),
        { role: 'tab', 'aria-selected': activeTab === key ? 'true' : 'false', tabindex: activeTab === key ? '0' : '-1', 'data-k': `tab-${key}` }));
    }
    tabs.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const order = TABS().map(([key]) => key);
      setTab(order[(order.indexOf(activeTab) + (event.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length]);
      dialog.querySelector('.rpg-tab.on')?.focus();
    });
    return tabs;
  }

  // ---------------------------------------------------------------- shared pieces
  const card = (item, inst, extra = {}) => () => itemCard({ item, inst, p: currentPlayer(), st: getState(), lang: lang(), ...extra });
  const hintLine = () => peekSeen() ? null : node('p', { class: 'rpg-peek-hint' }, peekHint(lang()));

  /** A small focusable box for a stat: hold / hover / Tab shows what it means. */
  function term(key, cls, value, ...kids) {
    const box = node('div', { class: `rpg-term ${cls}`, tabindex: '0', 'data-k': `term-${key}` }, ...kids);
    return attachPeek(box, () => termCard(key, lang(), value));
  }

  const isUpgrade = (p, inst, item) => item.slot !== 'use' && canEquip(p, inst) &&
    (!p.rpg.equip[item.slot] || itemPower(inst, p).power > itemPower(p.rpg.equip[item.slot], p).power);

  function itemCell(p, inst, item, set) {
    const locked = item.slot !== 'use' && !canEquip(p, inst);
    const up = isUpgrade(p, inst, item);
    const fresh = !seen.has(seenKey(inst.uid));
    const extra = [up ? tr('mạnh hơn món đang mặc', 'better than worn') : '', locked ? tr('chưa đủ điều kiện', 'requirements not met') : '', fresh ? tr('mới', 'new') : ''].filter(Boolean).join(', ');
    const cell = button(itemName(item), `rpg-item-cell${selectedUid === inst.uid ? ' selected' : ''}${locked ? ' locked' : ''}${item.rarity === 'mystic' ? ' shimmer' : ''}${item.rarity === 'legendary' ? ' legendary' : ''}`, () => {
      selectedUid = inst.uid; selectedSlot = null; confirmKey = ''; notice = null; seen.add(seenKey(inst.uid)); refresh();
    }, { 'aria-label': `${itemName(item)}${inst.count > 1 ? ` ×${inst.count}` : ''}${extra ? `, ${extra}` : ''}`, 'aria-pressed': selectedUid === inst.uid ? 'true' : 'false', 'data-k': `bag-${inst.uid}` });
    cell.style.setProperty('--rpg-rarity', itemColor(item));
    cell.replaceChildren(iconEl(item, 48));
    if (up) cell.append(node('span', { class: 'rpg-badge up', 'aria-hidden': 'true' }, '▲'));
    if (locked) cell.append(node('span', { class: 'rpg-badge lock' }, lockIcon()));
    if (fresh) cell.append(node('span', { class: 'rpg-badge new', 'aria-hidden': 'true' }));
    if (item.slot !== 'use' && item.tier === set?.tier) cell.append(node('span', { class: 'rpg-set-chip' }, tr('Bộ', 'Set')));
    if (inst.count > 1) cell.append(node('span', { class: 'rpg-count' }, String(inst.count)));
    return attachPeek(cell, card(item, inst));
  }

  // ---------------------------------------------------------------- character tab
  function equipment(p) {
    const set = setInfo(p);
    const layout = ['weapon', 'head', 'amulet', 'offhand', 'body', 'relic', 'cloak', 'hands', 'ring', 'feet'];
    const area = node('div', { class: 'rpg-doll', 'aria-label': tr('Trang bị', 'Equipment') });
    area.append(node('div', { class: 'rpg-portrait', style: `--rpg-player:${p.color || '#b4532f'}` }, createPortrait(p.race, p.color)));
    for (const slot of layout) {
      const inst = p.rpg.equip[slot];
      const item = getItem(inst);
      const better = p.rpg.bag.some((entry) => { const it = getItem(entry); return it && it.slot === slot && isUpgrade(p, entry, it); });
      const cell = button('', `rpg-equip rpg-slot-${slot}${item ? '' : ' empty'}${selectedSlot === slot ? ' selected' : ''}`, () => {
        selectedSlot = slot; selectedUid = null; confirmKey = ''; notice = null; refresh();
      }, {
        'aria-label': `${SLOT_NAMES[lang()][slot]}: ${item ? itemName(item) : tr('Trống', 'Empty')}${better ? tr('. Trong túi có món mạnh hơn', '. A better one is in the bag') : ''}`,
        'aria-pressed': selectedSlot === slot ? 'true' : 'false', 'data-k': `slot-${slot}`,
      });
      cell.style.setProperty('--rpg-rarity', item ? itemColor(item) : 'rgba(58,41,28,.3)');
      if (item) cell.append(iconEl(item, 36));
      cell.append(node('span', { class: 'rpg-equip-name' }, item ? itemName(item) : SLOT_NAMES[lang()][slot]));
      if (better) cell.append(node('span', { class: 'rpg-badge up', 'aria-hidden': 'true' }, '▲'));
      if (item && item.tier === set?.tier) cell.append(node('span', { class: 'rpg-set-chip' }, tr('Bộ', 'Set')));
      if (item) attachPeek(cell, card(item, inst));
      area.append(cell);
    }
    return area;
  }

  function setSummary(p) {
    const set = setInfo(p);
    if (!set) return null;
    const marks = set.marks.map(({ n, pct, active }) => node('span', {
      class: `rpg-set-mark${active ? ' active' : ''}`,
      'aria-label': tr(`${n} món: +${pct}% ATK và DEF${active ? ', đã đạt' : ''}`, `${n} items: +${pct}% ATK and DEF${active ? ', reached' : ''}`),
    }, tr(`${active ? '✓ ' : ''}${n} món: +${pct}%`, `${active ? '✓ ' : ''}${n} pieces: +${pct}%`)));
    return node('div', { class: 'rpg-set-summary', 'aria-label': tr('Bộ trang bị', 'Equipment set') },
      node('strong', {}, `${set.name[lang()]} ${set.count}/10`),
      node('div', { class: 'rpg-set-marks' }, ...marks));
  }

  function autoButton(p) {
    const can = SLOTS.some((slot) => p.rpg.bag.some((inst) => { const it = getItem(inst); return it && it.slot === slot && isUpgrade(p, inst, it); }));
    return button(can ? tr('Tự trang bị', 'Auto-equip') : tr('Đã mặc đồ tốt nhất', 'Best gear is on'), 'ghost rpg-auto', () => run('auto'),
      { disabled: !editable() || !can ? '' : null, title: tr('Mặc món mạnh nhất cho từng ô', 'Wear the strongest piece in every slot'), 'data-k': 'auto' });
  }

  function characterTab(p) {
    const race = RACES[p.race];
    const need = expToNext(p.rpg.level);
    const progress = Math.min(100, Math.round(p.rpg.exp / need * 100));
    const d = derived(p);
    const hp = hpOf(p);
    const summary = node('section', { class: 'rpg-char-top' },
      node('div', { class: 'rpg-char-summary' },
        node('div', { class: 'rpg-char-ident' },
          node('strong', {}, p.name || tr('Lữ khách', 'Traveler')),
          node('span', {}, `${race?.[lang() === 'en' ? 2 : 1] || ''} · ${tr(`Cấp ${p.rpg.level}`, `Level ${p.rpg.level}`)}`)),
        node('div', { class: 'rpg-exp' },
          node('div', { class: 'rpg-exp-label' }, node('span', {}, 'EXP'), node('span', {}, `${p.rpg.exp} / ${need}`)),
          node('div', { class: 'rpg-exp-track', role: 'progressbar', 'aria-label': tr('Kinh nghiệm', 'Experience'), 'aria-valuenow': progress, 'aria-valuemin': '0', 'aria-valuemax': '100' },
            node('span', { style: `width:${progress}%` })))),
      term('maxHp', 'rpg-hp', `${hp} / ${d.maxHp}`, node('span', {}, tr('Giấy', 'Paper')), node('b', {}, `${hp} / ${d.maxHp}`)));

    const points = p.rpg.points;
    const stats = node('div', { class: 'rpg-stats' }, ...STATS.map((stat) => {
      const base = p.rpg.stats[stat] || 0;
      const bonus = (d.stats[stat] || base) - base;
      const value = bonus ? `${base} + ${bonus}` : String(base);
      return node('div', { class: 'rpg-stat' },
        term(stat, 'rpg-stat-name', value, node('span', {}, STAT_NAMES[lang()][stat]), node('b', {}, value)),
        editable() && points > 0 && base < 99
          ? button('+', 'rpg-plus', () => run('stat', stat), { 'aria-label': tr(`Cộng ${STAT_NAMES.vi[stat]}`, `Add ${STAT_NAMES.en[stat]}`), 'data-k': `plus-${stat}` })
          : null);
    }));

    const values = [
      ['atk', 'ATK', d.atk], ['def', 'DEF', d.def], ['power', tr('Lực chiến', 'Power'), num(d.power, lang())],
      ['crit', tr('Chí mạng', 'Critical'), `${num(d.crit * 100, lang())}%`],
      ['dodge', tr('Né', 'Dodge'), `${num(d.dodge * 100, lang())}%`],
      ['guard', tr('Chắn bóng', 'Guard'), `${num(d.guard * 100, lang())}%`],
      ['move', tr('Bước thêm', 'Extra step'), `${num(d.moveChance * 100, lang())}%`],
      ['exp', 'EXP', `+${num((d.expMult - 1) * 100, lang())}%`],
      ['gold', tr('Vàng', 'Gold'), `+${num((d.goldMult - 1) * 100, lang())}%`],
      ['luck', tr('May', 'Luck'), num(d.lootLuck, lang())],
    ];
    const derivedGrid = node('div', { class: 'rpg-derived' }, ...values.map(([key, label, value]) =>
      term(key, 'rpg-derived-cell', value, node('span', {}, label), node('b', {}, String(value)))));

    const weapon = getItem(p.rpg.equip.weapon);
    const trait = weapon ? combat.traitOf(p) : null;

    return node('div', { class: 'rpg-content rpg-character' },
      node('section', { class: 'rpg-char-gear' }, summary,
        node('div', { class: 'rpg-section-head' }, node('h3', {}, tr('Đang mặc', 'Worn')), autoButton(p)),
        node('p', { class: 'rpg-tip' }, tr('Chạm một ô để đổi món.', 'Tap a slot to change its piece.')),
        hintLine(), equipment(p), setSummary(p),
        trait ? node('p', { class: 'rpg-weapon-trait' }, `${itemName(weapon)}. ${trait[lang()]}: ${trait.desc[lang()]}`) : null),
      node('section', { class: 'rpg-char-numbers' },
        node('div', { class: 'rpg-points' }, points
          ? tr(`Còn ${points} điểm chỉ số, bấm + để cộng`, `${points} stat points left, press + to spend`)
          : tr('Lên cấp để có thêm điểm chỉ số', 'Level up for more stat points')),
        stats, derivedGrid));
  }

  // ---------------------------------------------------------------- bag tab
  function bagTab(p) {
    const set = setInfo(p);
    const items = p.rpg.bag.map((inst) => [inst, getItem(inst)]).filter(([, item]) => item);
    let shown = items.filter(([, item]) => filter === 'all' || (filter === 'use') === (item.slot === 'use'));
    if (sortByPower) {
      const score = ([inst, item]) => item.slot === 'use' ? -1 : itemPower(inst, p).power;
      shown = [...shown].sort((a, b) => score(b) - score(a));
    }
    const chips = node('div', { class: 'rpg-filters', role: 'group', 'aria-label': tr('Lọc túi đồ', 'Filter the bag') },
      [['all', tr('Tất cả', 'All')], ['gear', tr('Trang bị', 'Gear')], ['use', tr('Vật phẩm', 'Items')]].map(([key, label]) =>
        button(label, `rpg-chip${filter === key ? ' on' : ''}`, () => { filter = key; clearSelection(); refresh(); }, { 'aria-pressed': filter === key ? 'true' : 'false', 'data-k': `filter-${key}` })),
      button(tr('Mạnh trước', 'Strongest first'), `rpg-chip rpg-sort${sortByPower ? ' on' : ''}`, () => { sortByPower = !sortByPower; refresh(); }, { 'aria-pressed': sortByPower ? 'true' : 'false', 'data-k': 'sort' }));
    const grid = node('div', { class: 'rpg-grid', 'aria-label': tr('Các món trong túi', 'Items in bag') });
    for (const [inst, item] of shown) grid.append(itemCell(p, inst, item, set));
    if (filter === 'all') for (let i = shown.length; i < BAG_MAX; i++) grid.append(node('div', { class: 'rpg-item-cell empty', 'aria-hidden': 'true' }));
    return node('div', { class: 'rpg-content rpg-bag' },
      node('section', { class: 'rpg-bag-area' },
        node('div', { class: 'rpg-section-head' }, node('h3', {}, `${tr('Túi', 'Bag')} ${p.rpg.bag.length}/${BAG_MAX}`), autoButton(p)),
        chips, hintLine(), grid,
        shown.length || filter === 'all' ? null : node('p', { class: 'rpg-empty-detail' }, filter === 'use'
          ? tr('Chưa có vật phẩm nào. Có bán ở Cửa hàng.', 'No items yet. The shop sells them.')
          : tr('Chưa có trang bị nào trong túi.', 'No gear in the bag yet.'))));
  }

  // ---------------------------------------------------------------- shop tab
  const owned = (p, key) => p.rpg.bag.filter((inst) => inst.key === key).reduce((sum, inst) => sum + (inst.count || 1), 0) +
    SLOTS.filter((slot) => p.rpg.equip[slot]?.key === key).length;
  const bagFull = (p, item) => p.rpg.bag.length >= BAG_MAX && !(item.slot === 'use' && p.rpg.bag.some((inst) => inst.key === item.key && inst.count));

  function shopCell(p, item) {
    const price = shopPrice(item, atHaven(activePid));
    const poor = p.rpg.gold < price;
    const have = owned(p, item.key);
    const cell = button('', `rpg-shop-item${selectedShopKey === item.key ? ' selected' : ''}${poor ? ' poor' : ''}`,
      () => { selectedShopKey = item.key; confirmKey = ''; notice = null; refresh(); },
      { 'aria-label': `${itemName(item)}, ${price} ${tr('vàng', 'gold')}${poor ? tr(`, thiếu ${price - p.rpg.gold}`, `, ${price - p.rpg.gold} short`) : ''}${have ? tr(`, đang có ${have}`, `, you own ${have}`) : ''}`, 'aria-pressed': selectedShopKey === item.key ? 'true' : 'false', 'data-k': `shop-${item.key}` });
    cell.style.setProperty('--rpg-rarity', itemColor(item));
    cell.append(iconEl(item, 44), node('span', { class: 'rpg-shop-name' }, itemName(item)),
      node('span', { class: 'rpg-shop-short' }, effectText(item, p, getState()).short[lang()]),
      node('b', { class: 'rpg-shop-price' }, `${price} ◈`));
    if (poor) cell.append(node('span', { class: 'rpg-shop-lack' }, tr(`thiếu ${price - p.rpg.gold}`, `${price - p.rpg.gold} short`)));
    if (have) cell.append(node('span', { class: 'rpg-shop-own' }, tr(`Có ${have}`, `Own ${have}`)));
    return attachPeek(cell, card(item, { key: item.key, enh: 0 }));
  }

  function shopTab(p) {
    const region = Math.max(0, Number(regionOf(activePid)) || 0);
    const stock = shopStock(getState()?.seed, region).map((key) => ITEM_BY_KEY.get(key)).filter((item) => item && item.slot !== 'use');
    const group = (title, items) => [node('h3', { class: 'rpg-shop-head' }, title),
      node('div', { class: 'rpg-shop-grid' }, ...items.map((item) => shopCell(p, item)))];
    return node('div', { class: 'rpg-content rpg-shop' }, node('section', { class: 'rpg-shop-area' },
      node('p', { class: 'rpg-shop-note' }, atHaven(activePid)
        ? tr('Bạn đang ở chỗ nghỉ: giá thường, bán được đồ.', 'You are at a haven: regular prices, and you can sell.')
        : tr('Đang trên đường: giá đắt hơn 25%, chưa bán được đồ.', 'On the road: 25% dearer, and no selling.')),
      hintLine(),
      group(tr('Vật phẩm', 'Items'), CONSUMABLES),
      group(tr('Trang bị', 'Gear'), stock)));
  }

  // ---------------------------------------------------------------- detail sheet
  function sheet(label, body, actions, color) {
    const x = button(tr('Đóng chi tiết', 'Close details'), 'ghost rpg-detail-close', () => { clearSelection(); refresh(); }, { 'data-k': 'detail-close' });
    x.replaceChildren('×');
    return node('aside', { class: 'rpg-detail', style: `--rpg-rarity:${color || '#887e70'}`, 'aria-label': label },
      x, node('div', { class: 'rpg-detail-scroll' }, body),
      actions ? node('div', { class: 'rpg-actions' }, actions) : null);
  }

  function itemDetail(p, inst, source) {
    const item = source === 'shop' ? inst.item : getItem(inst);
    if (!item) return null;
    const l = lang();
    const st = getState();
    const info = effectText(source === 'shop' ? item : inst, p, st);
    const body = [itemHead(item, source === 'shop' ? null : inst, l, 48)];
    const actions = [];
    const why = [];
    const allowed = editable();
    if (!allowed) why.push(tr('Đây không phải nhân vật của máy này.', 'This character belongs to another device.'));
    const act2 = (label, cls, fn, disabled, k) => actions.push(button(label, cls, fn, { disabled: disabled || !allowed ? '' : null, 'data-k': k }));
    const confirmFirst = (key, run_) => { if (confirmKey !== key) { confirmKey = key; refresh(); return; } confirmKey = ''; run_(); };

    if (item.slot === 'use') {
      body.push(node('p', { class: 'rpg-effect' }, info.text[l]));
      body.push(info.useless
        ? node('p', { class: 'rpg-why' }, `${tr('Dùng lúc này không có tác dụng', 'No effect right now')}: ${info.useless[l]}`)
        : node('p', { class: 'rpg-when' }, info.when[l]));
    } else {
      const power = itemPower(inst, p);
      body.push(node('p', { class: 'rpg-effect' }, info.short[l], power.affinity ? node('small', {}, tr(` (chỉ số của bạn góp +${power.affinity}%)`, ` (+${power.affinity}% from your stats)`)) : null));
      const rows = bonusRows(item, l);
      if (rows) body.push(rows);
      const trait = traitLine(item, l);
      if (trait) body.push(trait);
      const worn = p.rpg.equip[item.slot];
      if (source !== 'equip') {
        const other = getItem(worn);
        body.push(node('p', { class: 'rpg-versus' }, other ? tr(`Nếu mặc thay ${itemName(other)}:`, `Worn instead of ${itemName(other)}:`) : tr('Ô này đang trống:', 'This slot is empty:')), diffList(p, inst, l));
      }
      const reqs = reqRows(p, inst, l);
      if (reqs) body.push(reqs);
      if (!canEquip(p, inst)) body.push(node('p', { class: 'rpg-why' }, tr('Chưa đủ điều kiện: món này chỉ còn 60% sức và chưa mặc được.', 'Requirements not met: it would give 60% of its strength and cannot be worn yet.')));
    }
    const scales = Object.entries(item.scale || {});
    if (scales.length) body.push(node('p', { class: 'rpg-grades' }, tr('Hợp với: ', 'Scales with: '), scales.map(([stat, grade]) => `${STAT_NAMES[l][stat]} ${grade}`).join(', ')));
    body.push(node('p', { class: 'rpg-lore' }, item.lore[l]));

    if (source === 'bag' && item.slot === 'use') {
      const armed = confirmKey === `use:${inst.uid}`;
      act2(info.useless ? (armed ? tr('Bấm lần nữa để vẫn dùng', 'Press again to use anyway') : tr('Dùng cũng không có tác dụng', 'Using it does nothing')) : tr('Dùng', 'Use'),
        info.useless ? 'rpg-action' : 'big rpg-action',
        () => (info.useless ? confirmFirst(`use:${inst.uid}`, () => run('use', inst.uid)) : run('use', inst.uid)), false, 'use');
    }
    if (source === 'bag' && item.slot !== 'use') {
      const missing = missingText(p, inst, l);
      if (missing) why.push(`${tr('Chưa mặc được', 'Cannot wear yet')}: ${missing}.`);
      act2(tr('Mặc', 'Equip'), 'big rpg-action', () => run('equip', inst.uid), !canEquip(p, inst), 'equip');
    }
    if (source === 'equip') {
      const full = p.rpg.bag.length >= BAG_MAX;
      if (full) why.push(tr('Túi đầy nên chưa gỡ được.', 'The bag is full, so it cannot come off.'));
      act2(tr('Gỡ', 'Unequip'), 'rpg-action', () => run('unequip', item.slot), full, 'unequip');
    }
    if (source === 'bag' && item.slot !== 'use') {
      const enh = inst.enh || 0, next = enh + 1;
      if (next <= 10) {
        const cost = Math.round((Number(item.price) || 0) * 0.35 * next);
        const base = next <= 3 ? 100 : next <= 6 ? 75 : next <= 8 ? 55 : 35;
        const odds = num(Math.min(100, base + derived(p).stats.luk / 4), l);
        const after = itemPower({ ...inst, enh: next }, p).power;
        body.push(node('p', { class: 'rpg-enhance' }, tr(
          `Nâng cấp +${next}: sức ${itemPower(inst, p).power} → ${after}, giá ${cost} ◈, tỉ lệ ${odds}%. Hỏng thì mất vàng, món đồ vẫn còn nguyên mức +${enh}.`,
          `Enhance to +${next}: strength ${itemPower(inst, p).power} → ${after}, ${cost} ◈, ${odds}% chance. If it fails the gold is gone and the item stays at +${enh}.`)));
        const poor = p.rpg.gold < cost;
        if (poor) why.push(tr(`Nâng cấp: thiếu ${cost - p.rpg.gold} ◈.`, `Enhance: ${cost - p.rpg.gold} ◈ short.`));
        act2(`${tr('Nâng cấp', 'Enhance')} · ${cost} ◈`, 'rpg-action', () => run('enhance', inst.uid), poor, 'enhance');
      } else why.push(tr('Đã nâng tối đa (+10).', 'Fully enhanced (+10).'));
    }
    if (source === 'bag') {
      const canSell = atHaven(activePid);
      const sale = Math.round((Number(item.price) || 0) * 0.4 * (inst.count || 1));
      const named = `${itemName(item)}${inst.enh ? ` +${inst.enh}` : ''}${inst.count > 1 ? ` ×${inst.count}` : ''}`;
      const selling = confirmKey === `sell:${inst.uid}`, dropping = confirmKey === `drop:${inst.uid}`;
      if (!canSell) why.push(tr('Chỉ bán được ở ô nghỉ chân.', 'Selling works only at a haven.'));
      if (selling) why.push(tr(`Bán ${named} lấy ${sale} ◈? Không lấy lại được.`, `Sell ${named} for ${sale} ◈? It cannot be undone.`));
      if (dropping) why.push(tr(`Vứt ${named}? Món đồ sẽ mất hẳn.`, `Discard ${named}? It will be gone for good.`));
      act2(selling ? tr('Xác nhận bán', 'Confirm sale') : `${tr('Bán', 'Sell')} · ${sale} ◈`, 'rpg-action danger', () => confirmFirst(`sell:${inst.uid}`, () => run('sell', inst.uid)), !canSell, 'sell');
      act2(dropping ? tr('Xác nhận vứt', 'Confirm discard') : tr('Vứt bỏ', 'Discard'), 'rpg-action danger', () => confirmFirst(`drop:${inst.uid}`, () => run('drop', inst.uid)), false, 'drop');
    }
    if (source === 'shop') {
      const price = shopPrice(item, atHaven(activePid));
      const have = owned(p, item.key);
      const full = bagFull(p, item);
      body.push(node('p', { class: 'rpg-when' }, tr(`Bạn đang có: ${have}. Vàng: ${p.rpg.gold} ◈.`, `You own: ${have}. Gold: ${p.rpg.gold} ◈.`)));
      if (p.rpg.gold < price) why.push(tr(`Thiếu ${price - p.rpg.gold} ◈.`, `${price - p.rpg.gold} ◈ short.`));
      if (full) why.push(tr('Túi đã đầy.', 'Your bag is full.'));
      act2(`${tr('Mua', 'Buy')} · ${price} ◈`, 'big rpg-action', () => run('buy', item.key), p.rpg.gold < price || full, 'buy');
    }
    if (why.length) body.push(node('div', { class: 'rpg-why-list', role: 'status' }, why.map((line) => node('p', { class: 'rpg-why' }, line))));
    return sheet(itemName(item), body, actions, itemColor(item));
  }

  /** The bag items that fit one slot, best first, with what each would change. */
  function slotPicker(p, slot) {
    const l = lang();
    const inst = p.rpg.equip[slot];
    const worn = getItem(inst);
    const allowed = editable();
    const body = [node('h3', { class: 'rpg-picker-title' }, SLOT_NAMES[l][slot])];
    if (worn) {
      const row = button('', 'rpg-pick-main', () => { selectedUid = inst.uid; confirmKey = ''; refresh(); }, { 'aria-label': `${tr('Đang mặc', 'Worn')}: ${itemName(worn)}. ${tr('Xem chi tiết', 'View details')}`, 'data-k': 'worn' });
      row.append(iconEl(worn, 36), node('span', { class: 'rpg-pick-text' }, node('strong', {}, `${itemName(worn)}${inst.enh ? ` +${inst.enh}` : ''}`), node('span', {}, `${tr('Đang mặc', 'Worn')} · ${effectText(inst, p).short[l]}`)));
      body.push(node('div', { class: 'rpg-pick worn' }, attachPeek(row, card(worn, inst)),
        button(tr('Gỡ', 'Unequip'), 'rpg-pick-go', () => run('unequip', slot), { disabled: !allowed || p.rpg.bag.length >= BAG_MAX ? '' : null, 'data-k': 'pick-off' })));
    }
    const list = p.rpg.bag.map((entry) => [entry, getItem(entry)]).filter(([, item]) => item && item.slot === slot)
      .sort((a, b) => (canEquip(p, b[0]) - canEquip(p, a[0])) || (itemPower(b[0], p).power - itemPower(a[0], p).power));
    if (!list.length) {
      body.push(node('p', { class: 'rpg-when' }, tr('Trong túi chưa có món nào cho ô này. Đồ rơi sau trận hoặc mua ở Cửa hàng.', 'Nothing in the bag fits this slot. Gear drops after fights or is sold in the shop.')));
    }
    for (const [entry, item] of list) {
      const missing = missingText(p, entry, l);
      const row = button('', 'rpg-pick-main', () => { selectedUid = entry.uid; confirmKey = ''; seen.add(seenKey(entry.uid)); refresh(); }, { 'aria-label': `${itemName(item)}. ${tr('Xem chi tiết', 'View details')}`, 'data-k': `pick-${entry.uid}` });
      row.append(iconEl(item, 36), node('span', { class: 'rpg-pick-text' },
        node('strong', {}, `${itemName(item)}${entry.enh ? ` +${entry.enh}` : ''}`),
        missing ? node('span', { class: 'rpg-why' }, missing) : diffList(p, entry, l, 3)));
      body.push(node('div', { class: 'rpg-pick' }, attachPeek(row, card(item, entry)),
        button(tr('Mặc', 'Equip'), 'big rpg-pick-go', () => run('equip', entry.uid), { disabled: !allowed || missing ? '' : null, 'data-k': `go-${entry.uid}` })));
    }
    return sheet(SLOT_NAMES[l][slot], body, null, worn ? itemColor(worn) : '#b99a6a');
  }

  function detailFor(p) {
    if (selectedUid) {
      const inst = p.rpg.bag.find((entry) => entry.uid === selectedUid);
      if (inst) return itemDetail(p, inst, 'bag');
      const slot = SLOTS.find((s) => p.rpg.equip[s]?.uid === selectedUid);
      if (slot) return itemDetail(p, p.rpg.equip[slot], 'equip');
      selectedUid = null;
    }
    if (activeTab === 'shop') {
      const item = selectedShopKey && (ITEM_BY_KEY.get(selectedShopKey) || CONSUMABLE_BY_KEY.get(selectedShopKey));
      return item ? itemDetail(p, { uid: '', key: item.key, enh: 0, item }, 'shop') : null;
    }
    if (activeTab === 'character' && selectedSlot) return slotPicker(p, selectedSlot);
    return null;
  }

  function emptySide(p) {
    if (!p) return null;
    const text = activeTab === 'bag' ? tr('Chọn một món để xem chi tiết.', 'Choose an item to see its details.')
      : activeTab === 'shop' ? tr('Chọn món muốn mua.', 'Choose an item to buy.') : null;
    return text ? node('aside', { class: 'rpg-detail placeholder' }, node('p', { class: 'rpg-empty-detail' }, text)) : null;
  }

  function refresh() {
    if (!seeded) {   // what is already in the bags when the game starts or is resumed is not "new"
      const players = getState()?.players;
      if (players) { seeded = true; players.forEach((q, pid) => (q.rpg?.bag || []).forEach((inst) => seen.add(`${pid}:${inst.uid}`))); }
    }
    if (!dialog) return;
    closePeek();
    const p = currentPlayer();
    const oldBody = dialog.querySelector('[data-rpg-body]');
    const keepScroll = oldBody?.dataset.view === `${activeTab}:${activePid}` ? oldBody.scrollTop : 0;
    const oldDetail = dialog.querySelector('.rpg-detail-scroll');
    const detailKey = `${selectedUid}|${selectedShopKey}|${selectedSlot}`;
    const detailScroll = dialog.dataset.detail === detailKey ? oldDetail?.scrollTop || 0 : 0;
    const focusKey = dialog.contains(document.activeElement) ? document.activeElement?.dataset?.k : null;

    const content = !p ? node('p', { class: 'rpg-empty-detail' }, tr('Chưa có người chơi.', 'No players are available.'))
      : activeTab === 'character' ? characterTab(p) : activeTab === 'bag' ? bagTab(p) : shopTab(p);
    const body = node('div', { class: 'rpg-body', 'data-rpg-body': '', 'data-view': `${activeTab}:${activePid}` }, content);
    const detail = p ? detailFor(p) : null;
    const main = node('div', { class: `rpg-main tab-${activeTab}${detail ? ' has-detail' : ''}` }, body, detail || emptySide(p));
    dialog.replaceChildren(renderHeader(p), renderTabs(), main);
    if (notice) dialog.append(node('p', { class: `rpg-notice${notice.bad ? ' bad' : ''}`, role: 'status' }, notice.text));
    dialog.dataset.detail = detailKey;
    body.scrollTop = keepScroll;
    if (detail) {
      detail.querySelector('.rpg-detail-scroll').scrollTop = detailScroll;
      body.querySelector('.selected')?.scrollIntoView?.({ block: 'nearest' });
    }
    if (focusKey) dialog.querySelector(`[data-k="${focusKey}"]`)?.focus({ preventScroll: true });
    else if (!dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true });
  }

  let noticeTimer = 0;
  function showMessage(text, bad = false) {
    notice = { text, bad };
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice = null; dialog?.querySelector('.rpg-notice')?.remove(); }, 3500);
  }

  async function run(op, arg) {
    const pid = activePid;
    if (!editable(pid)) return;
    const before = BAG_TOOLS.snapshot(getState(), pid);
    const usedUid = op === 'use' ? arg : null;
    const usedItem = getItem(playerAt(pid)?.rpg?.bag?.find((inst) => inst.uid === arg));
    try {
      const response = await act(pid, op, arg);
      if (!response?.ok) {
        showMessage(ERROR_TEXT[response?.error]?.[lang()] || tr('Không thể thực hiện thao tác.', 'That action could not be completed.'), true);
        refresh();
        return;
      }
      const after = BAG_TOOLS.snapshot(getState(), pid);
      if (['equip', 'use', 'drop', 'sell', 'unequip'].includes(op)) {
        const stillThere = usedUid && playerAt(pid)?.rpg?.bag?.some((inst) => inst.uid === usedUid);
        if (!stillThere) selectedUid = null;
      }
      if (op === 'use' && usedItem) showMessage(BAG_TOOLS.usedMessage(usedItem, before, after)[lang()]);
      else if (op === 'buy') showMessage(tr('Đã mua, món đồ nằm trong túi.', 'Bought; it is in your bag.'));
      else if (op === 'enhance') {
        const ok = response.result?.ok ?? after.enhSum > before.enhSum;
        showMessage(ok ? tr('Nâng cấp thành công.', 'Enhancement succeeded.') : tr('Nâng cấp hỏng, món đồ vẫn như cũ.', 'Enhancement failed; the item is unchanged.'), !ok);
      }
      refresh();
    } catch (error) {
      showMessage(ERROR_TEXT[error?.message]?.[lang()] || tr('Không thể thực hiện thao tác.', 'That action could not be completed.'), true);
      refresh();
    }
  }

  function isOpen() { return !!mask; }

  // ---------------------------------------------------------------- toasts
  function addToast(row, ms = 3500) {
    if (!toastLayer) {
      toastLayer = node('div', { class: 'rpg-toasts', 'aria-live': 'polite', 'aria-relevant': 'additions' });
      document.body.append(toastLayer);
    }
    // phones: right under the HUD card, so it never lies over the buttons of the panel
    if (document.documentElement.dataset.device === 'phone') {
      const hud = document.querySelector('#hud')?.firstElementChild?.getBoundingClientRect?.();
      const wide = document.querySelector('#panel.open.mg-wide');
      toastLayer.style.top = wide || !hud?.height ? '' : `${Math.round(hud.bottom + 6)}px`;
    } else toastLayer.style.top = '';
    toastLayer.append(row);
    while (toastLayer.children.length > 3) toastLayer.firstElementChild.remove();
    setTimeout(() => {
      row.classList.add('leaving');
      setTimeout(() => row.remove(), 220);
    }, ms);
  }

  function toast(pid, reward) {
    if (!document.body || !reward) return;
    const p = playerAt(pid);
    const row = node('div', { class: 'rpg-toast', role: 'status' },
      node('span', { class: 'rpg-toast-player' }, p?.name || tr('Lữ khách', 'Traveler')),
      reward.exp ? node('b', {}, `+${reward.exp} EXP`) : null,
      reward.gold ? node('b', {}, `+${reward.gold} ◈`) : null);
    if (reward.loot) {
      const item = getItem(reward.loot);
      if (item) {
        const loot = node('span', { class: 'rpg-toast-item', tabindex: '0', style: `--rpg-rarity:${itemColor(item)}` },
          iconEl(item, 30), node('span', { class: 'rpg-toast-loot' }, itemName(item)));
        row.append(attachPeek(loot, () => itemCard({ item, inst: reward.loot, p: playerAt(pid), st: getState(), lang: lang() })));
      }
    }
    if (reward.levels) row.append(node('strong', { class: 'rpg-toast-level' }, tr(`Lên cấp ${p?.rpg?.level || ''}! +${reward.levels * 3} điểm`, `Level up to ${p?.rpg?.level || ''}! +${reward.levels * 3} points`)));
    addToast(row, reward.loot || reward.levels ? 4500 : 3500);
  }

  /** A one-line note about one player, in the same stack as the rewards. */
  function note(pid, text) {
    if (!document.body) return;
    addToast(node('div', { class: 'rpg-toast', role: 'status' },
      node('span', { class: 'rpg-toast-player' }, playerAt(pid)?.name || ''),
      node('span', { class: 'rpg-toast-loot' }, text)));
  }

  return { el: openButton, open, close, isOpen, refresh, toast, note, whenClosed };
}
