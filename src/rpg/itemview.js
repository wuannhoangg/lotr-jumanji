// What an item (or a stat) says about itself: used by the peek card, the bag's detail sheet and the duel item bar.
import { effectText, requirementList, statDiff } from './core.js';
import { STATS, STAT_NAMES, STAT_HELP, RARITY, SLOT_NAMES, TIER_NAME, ITEM_BY_KEY, CONSUMABLE_BY_KEY } from './data.js';
import { TRAITS } from './combat.js';
import { iconEl } from './icons.js';

export function el(tag, attrs = {}, ...kids) {
  const out = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') out.className = value;
    else if (key.startsWith('on')) out.addEventListener(key.slice(2), value);
    else if (value != null) out.setAttribute(key, String(value));
  }
  for (const child of kids.flat()) if (child != null && child !== false) out.append(child.nodeType ? child : document.createTextNode(String(child)));
  return out;
}

export const itemOf = (inst) => inst && (ITEM_BY_KEY.get(inst.key) || CONSUMABLE_BY_KEY.get(inst.key));
export const rarityColor = (item) => RARITY[item?.rarity]?.color || '#887e70';
/** A number without silly decimals, with the Vietnamese comma. */
export const num = (value, lang) => {
  const text = String(Math.round((Number(value) || 0) * 10) / 10);
  return lang === 'en' ? text : text.replace('.', ',');
};
export const statLabel = (key, lang) => STAT_NAMES[lang][key] || STAT_HELP[key]?.name?.[lang] || key;

export function reqText(rows, lang) {
  return rows.map((row) => `${row.key === 'level' ? (lang === 'en' ? 'level' : 'cấp') : statLabel(row.key, lang)} ${row.need}`).join(', ');
}

/** "Cần cấp 8, Sức 13" for what is still missing; '' when the player meets everything. */
export function missingText(p, inst, lang) {
  const rows = requirementList(p, inst).filter((row) => !row.ok);
  return rows.length ? `${lang === 'en' ? 'Needs' : 'Cần'} ${reqText(rows, lang)}` : '';
}

/** Requirement chips: met (✓) and missing (✗), each with what the player has. */
export function reqRows(p, inst, lang) {
  const rows = requirementList(p, inst);
  if (!rows.length) return null;
  return el('div', { class: 'rpg-reqs' }, rows.map((row) => el('span', { class: row.ok ? 'ok' : 'missing' },
    `${row.ok ? '✓' : '✗'} ${row.key === 'level' ? (lang === 'en' ? 'Level' : 'Cấp') : statLabel(row.key, lang)} ${row.need}${row.ok ? '' : ` (${lang === 'en' ? 'you' : 'bạn'} ${row.have})`}`)));
}

/** Per-stat difference against what is worn in that slot: arrow, sign and colour. */
export function diffList(p, inst, lang, limit = 12) {
  const rows = statDiff(p, inst);
  if (!rows.length) return el('div', { class: 'rpg-diffs same' }, el('span', {}, lang === 'en' ? 'No change if worn.' : 'Mặc vào không đổi chỉ số.'));
  return el('div', { class: 'rpg-diffs' }, rows.slice(0, limit).map((row) => el('span', { class: row.delta > 0 ? 'up' : 'down' },
    `${row.delta > 0 ? '▲' : '▼'} ${statLabel(row.key, lang)} ${row.delta > 0 ? '+' : '−'}${num(Math.abs(row.delta), lang)}${row.pct ? '%' : ''}`)));
}

export function bonusRows(item, lang) {
  const rows = [];
  for (const [key, amount] of Object.entries(item.bonus || {})) if (amount) rows.push(`${statLabel(key, lang)} +${amount}`);
  for (const [key, amount] of Object.entries(item.fx || {})) {
    if (!amount) continue;
    const name = key === 'exp' ? 'EXP' : STAT_HELP[key]?.name?.[lang] || key;
    rows.push(`${name} +${amount}%`);
  }
  return rows.length ? el('div', { class: 'rpg-bonuses' }, rows.map((row) => el('span', {}, row))) : null;
}

export function itemHead(item, inst, lang, size = 44) {
  const tier = item.slot === 'use' ? '' : `${TIER_NAME[item.tier]?.[lang] || ''} · `;
  return el('div', { class: 'rpg-card-head' }, iconEl(item, size),
    el('div', { class: 'rpg-card-title' },
      el('strong', {}, item.name[lang], inst?.enh ? ` +${inst.enh}` : '', inst?.count > 1 ? ` ×${inst.count}` : ''),
      el('span', {}, el('b', { class: 'rpg-rarity' }, RARITY[item.rarity]?.[lang] || ''), ` · ${tier}${SLOT_NAMES[lang][item.slot] || ''}`)));
}

export function traitLine(item, lang) {
  const trait = item.slot === 'weapon' || item.slot === 'offhand' ? TRAITS[item.type] : null;
  return trait ? el('p', { class: 'rpg-trait' }, el('b', {}, `${trait[lang]}: `), trait.desc[lang]) : null;
}

/** The whole card of an item for this player. `compare`: also show the difference against what is worn. */
export function itemCard({ item, inst, p, st, lang, compare = true }) {
  const info = effectText(inst?.key ? inst : item, p, st);
  const box = el('div', { class: 'rpg-card', style: `--rpg-rarity:${rarityColor(item)}` }, itemHead(item, inst, lang));
  if (item.slot === 'use') {
    box.append(el('p', { class: 'rpg-effect' }, info.text[lang]));
    if (info.useless) box.append(el('p', { class: 'rpg-why' }, `${lang === 'en' ? 'No effect now' : 'Dùng lúc này không có tác dụng'}: ${info.useless[lang]}`));
    else box.append(el('p', { class: 'rpg-when' }, info.when[lang]));
    return box;
  }
  box.append(el('p', { class: 'rpg-effect' }, info.short[lang]));
  const bonus = bonusRows(item, lang);
  if (bonus) box.append(bonus);
  const trait = traitLine(item, lang);
  if (trait) box.append(trait);
  if (p && compare) {
    const worn = p.rpg.equip[item.slot];
    if (inst?.uid && worn?.uid === inst.uid) box.append(el('p', { class: 'rpg-when' }, lang === 'en' ? 'You are wearing this.' : 'Bạn đang mặc món này.'));
    else {
      const other = itemOf(worn);
      box.append(el('p', { class: 'rpg-versus' }, other
        ? `${lang === 'en' ? 'Instead of' : 'So với'} ${other.name[lang]}:`
        : (lang === 'en' ? 'The slot is empty:' : 'Ô đang trống:')), diffList(p, inst, lang, 8));
    }
    const reqs = reqRows(p, inst, lang);
    if (reqs) box.append(reqs);
  }
  return box;
}

/** A stat or a derived value in plain words. */
export function termCard(key, lang, value = '') {
  const help = STAT_HELP[key];
  if (!help) return null;
  const name = STATS.includes(key) ? STAT_NAMES[lang][key] : help.name[lang];
  return el('div', { class: 'rpg-card' },
    el('div', { class: 'rpg-card-head' }, el('div', { class: 'rpg-card-title' }, el('strong', {}, value === '' ? name : `${name}: ${value}`))),
    el('p', { class: 'rpg-effect' }, help[lang]));
}

export function textCard(title, ...lines) {
  return el('div', { class: 'rpg-card' },
    el('div', { class: 'rpg-card-head' }, el('div', { class: 'rpg-card-title' }, el('strong', {}, title))),
    lines.filter(Boolean).map((line) => el('p', { class: 'rpg-effect' }, line)));
}
