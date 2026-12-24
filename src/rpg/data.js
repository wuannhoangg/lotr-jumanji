export const STATS = ['str', 'dex', 'int', 'wis', 'vit', 'luk'];

export const STAT_NAMES = {
  vi: { str: 'Sức', dex: 'Khéo', int: 'Trí', wis: 'Tâm', vit: 'Bền', luk: 'May' },
  en: { str: 'Strength', dex: 'Dexterity', int: 'Intellect', wis: 'Wisdom', vit: 'Vitality', luk: 'Luck' }
};

/** Một câu giải thích cho mỗi chỉ số (thẻ xem nhanh). Số trong câu phải khớp core.js / combat.js. */
const STAT_NAMES_OF = (key) => ({ vi: STAT_NAMES.vi[key], en: STAT_NAMES.en[key] });
export const STAT_HELP = {
  str: { name: STAT_NAMES_OF('str'), vi: 'Làm mạnh thêm vũ khí và đồ có hạng Sức.', en: 'Strengthens weapons and gear that scale with Strength.' },
  dex: { name: STAT_NAMES_OF('dex'), vi: 'Mỗi điểm thêm 0,4% Né và 0,5% Bước thêm. Làm mạnh đồ có hạng Khéo.', en: 'Each point adds 0.4% Dodge and 0.5% Extra step. Strengthens Dexterity gear.' },
  int: { name: STAT_NAMES_OF('int'), vi: 'Làm mạnh đồ có hạng Trí. Cầm Trượng thì Trí cộng thẳng vào sát thương.', en: 'Strengthens Intellect gear. With a staff it also adds straight to damage.' },
  wis: { name: STAT_NAMES_OF('wis'), vi: 'Mỗi điểm thêm 1% EXP nhận được. Làm mạnh đồ có hạng Tâm.', en: 'Each point gives 1% more EXP. Strengthens Wisdom gear.' },
  vit: { name: STAT_NAMES_OF('vit'), vi: 'Mỗi điểm thêm 4 Giấy tối đa, cứ 3 điểm thêm 1 DEF. Làm mạnh đồ có hạng Bền.', en: 'Each point adds 4 max Paper, every 3 points 1 DEF. Strengthens Vitality gear.' },
  luk: { name: STAT_NAMES_OF('luk'), vi: 'Mỗi điểm thêm 0,5% Chí mạng và vàng; đồ rơi dễ và hiếm hơn.', en: 'Each point adds 0.5% critical hit and gold; drops are more frequent and rarer.' },
  atk: { name: { vi: 'ATK', en: 'ATK' }, vi: 'Phần đánh: một nửa cấp cộng sức vũ khí đang mặc.', en: 'Attack: half your level plus the strength of your weapon.' },
  def: { name: { vi: 'DEF', en: 'DEF' }, vi: 'Phần đỡ: bớt Giấy mất khi quái đánh trả và tăng Chắn bóng.', en: 'Defence: less Paper lost when the creature strikes back, and more Shadow guard.' },
  power: { name: { vi: 'Lực chiến', en: 'Power' }, vi: 'ATK + 0,8 × DEF + 2 × cấp. Sát thương mỗi đòn trong trận tính từ số này.', en: 'ATK + 0.8 × DEF + 2 × level. Your damage in a duel comes from this.' },
  maxHp: { name: { vi: 'Giấy', en: 'Paper' }, vi: 'Máu của bạn trong trận; hết Giấy là thua. Mỗi lượt hồi 10%, tới chỗ nghỉ thì đầy.', en: 'Your health in a duel; at zero you lose. Regains 10% each turn and fills at a haven.' },
  crit: { name: { vi: 'Chí mạng', en: 'Critical hit' }, vi: 'Cơ hội một đòn gây gấp đôi sát thương (tối đa 40%).', en: 'Chance for a blow to deal double damage (40% at most).' },
  dodge: { name: { vi: 'Né', en: 'Dodge' }, vi: 'Cơ hội né hẳn đòn quái (trong trận tối đa 25%), giúp né cả bẫy.', en: 'Chance to avoid a blow entirely (25% at most in duels); also helps against traps.' },
  guard: { name: { vi: 'Chắn bóng', en: 'Shadow guard' }, vi: 'Khi Bóng Tối sắp tăng vì bạn, đây là cơ hội bớt được 1.', en: 'When you are about to add Shadow, the chance to add 1 less.' },
  move: { name: { vi: 'Bước thêm', en: 'Extra step' }, vi: 'Cơ hội đi thêm 1 ô sau khi tung xúc xắc.', en: 'Chance to walk 1 extra space after rolling.' },
  exp: { name: { vi: 'EXP', en: 'EXP' }, vi: 'Kinh nghiệm nhận thêm sau mỗi sự kiện. Đủ EXP thì lên cấp, được 3 điểm chỉ số.', en: 'Extra experience after each event. A level gives 3 stat points.' },
  gold: { name: { vi: 'Vàng', en: 'Gold' }, vi: 'Vàng nhận thêm sau mỗi sự kiện.', en: 'Extra gold after each event.' },
  luck: { name: { vi: 'May', en: 'Luck' }, vi: 'Đồ rơi dễ hơn và hiếm hơn.', en: 'Drops are more frequent and rarer.' },
};

export const RACE_BASE = {
  hobbit: { luk: 2, dex: 1 },
  elf: { dex: 2, int: 1 },
  dwarf: { vit: 2, str: 2 },
  wizard: { int: 3, wis: 1 },
  orc: { str: 3, vit: 1 },
  foxkin: { dex: 2, luk: 2 },
  ravenkin: { wis: 2, dex: 1, int: 1 },
  treefolk: { vit: 3, wis: 1 }
};

export const GRADE = { S: 1, A: 0.8, B: 0.6, C: 0.4, D: 0.2, E: 0.1 };

export const RARITY_KEYS = ['common', 'fine', 'rare', 'epic', 'legendary', 'mystic'];
export const RARITY = {
  common: { vi: 'Phàm', en: 'Common', mult: 1, bonusLines: 0, color: '#887e70' },
  fine: { vi: 'Tinh', en: 'Fine', mult: 1.35, bonusLines: 1, color: '#73a66c' },
  rare: { vi: 'Hiếm', en: 'Rare', mult: 1.8, bonusLines: 2, color: '#609bd2' },
  epic: { vi: 'Sử Thi', en: 'Epic', mult: 2.4, bonusLines: 3, color: '#a27bd0' },
  legendary: { vi: 'Huyền Thoại', en: 'Legendary', mult: 3.2, bonusLines: 3, color: '#e0a84e' },
  mystic: { vi: 'Thần Bí', en: 'Mystic', mult: 4.2, bonusLines: 4, color: '#e17da9' }
};

export const SLOTS = ['weapon', 'offhand', 'head', 'body', 'hands', 'feet', 'cloak', 'ring', 'amulet', 'relic'];
export const SLOT_NAMES = {
  vi: {
    weapon: 'Vũ khí', offhand: 'Tay phụ', head: 'Mũ', body: 'Áo', hands: 'Găng',
    feet: 'Giày', cloak: 'Choàng', ring: 'Nhẫn', amulet: 'Dây chuyền', relic: 'Thánh vật', use: 'Tiêu hao'
  },
  en: {
    weapon: 'Weapon', offhand: 'Off-hand', head: 'Head', body: 'Body', hands: 'Hands',
    feet: 'Feet', cloak: 'Cloak', ring: 'Ring', amulet: 'Amulet', relic: 'Relic', use: 'Consumable'
  }
};
export const BAG_MAX = 24;
export const MAX_LEVEL = 30;

const TIER_LEVELS = [1, 4, 8, 13, 19, 26];
const BASE_MULT = [1, 1.7, 2.6, 3.8, 5.4, 7.5];
export const TIER_NAME = [
  { vi: 'Mộc', en: 'Woodland' },
  { vi: 'Lá non', en: 'Verdant' },
  { vi: 'Sương', en: 'Mistbound' },
  { vi: 'Trăng', en: 'Moonlit' },
  { vi: 'Sao', en: 'Starlit' },
  { vi: 'Nguyệt', en: 'Mythic' }
];
const TIER_LORE = [
  { vi: 'Một người thợ lành nghề gửi vào đây chút ấm tay.', en: 'A patient craftsperson left a little warmth in its making.' },
  { vi: 'Nó khẽ ngân khi đường xa mở lối.', en: 'It hums softly when a distant path opens.' },
  { vi: 'Sương sớm đọng lại, chẳng chịu tan trên mặt giấy.', en: 'Morning mist lingers upon its paper-bright surface.' },
  { vi: 'Ánh trăng dẫn nó qua những miền lặng gió.', en: 'Moonlight guided it across quiet, windless lands.' },
  { vi: 'Một ngôi sao xa đã gửi lời chúc lành.', en: 'A faraway star has left it a gentle blessing.' },
  { vi: 'Chuyện cổ kể rằng nó thức dậy dưới trời đầy sao.', en: 'Old tales say it awoke beneath a sky of stars.' }
];

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function family(key, type, slot, shape, scale, base0, nameVi, nameEn, loreVi, loreEn) {
  return { key, type: key, category: type, slot, shape, scale, base0, name: { vi: nameVi, en: nameEn }, lore: { vi: loreVi, en: loreEn } };
}

const FAMILIES = [
  family('sword', 'weapon', 'weapon', 'sword', { str: 'A', dex: 'C' }, 12, 'Kiếm', 'Sword', 'lưỡi thép mảnh', 'a slender steel edge'),
  family('greatsword', 'weapon', 'weapon', 'greatsword', { str: 'S' }, 17, 'Trường kiếm', 'Greatsword', 'lưỡi kiếm rộng', 'a broad blade'),
  family('dagger', 'weapon', 'weapon', 'dagger', { dex: 'A', luk: 'C' }, 9, 'Dao găm', 'Dagger', 'mũi dao nhanh nhẹn', 'a nimble point'),
  family('axe', 'weapon', 'weapon', 'axe', { str: 'A', vit: 'D' }, 13, 'Rìu', 'Axe', 'lưỡi rìu nặng tay', 'a steadfast axe-head'),
  family('greataxe', 'weapon', 'weapon', 'greataxe', { str: 'S', vit: 'C' }, 17, 'Đại phủ', 'Greataxe', 'lưỡi rìu rộng như cánh cửa', 'an axe-head broad as a door'),
  family('hammer', 'weapon', 'weapon', 'hammer', { str: 'A', vit: 'B' }, 14, 'Búa chiến', 'War Hammer', 'đầu búa rèn từ đá núi', 'a hammer forged from mountain stone'),
  family('spear', 'weapon', 'weapon', 'spear', { str: 'B', dex: 'B' }, 11, 'Giáo', 'Spear', 'mũi giáo thẳng như nhành sậy', 'a spear point straight as a reed'),
  family('bow', 'weapon', 'weapon', 'bow', { dex: 'A', wis: 'C' }, 10, 'Cung', 'Bow', 'cánh cung cong như trăng non', 'a bow curved like a new moon'),
  family('crossbow', 'weapon', 'weapon', 'crossbow', { dex: 'B', int: 'C' }, 12, 'Nỏ', 'Crossbow', 'dây nỏ căng tiếng gió', 'a bowstring tuned to the wind'),
  family('staff', 'weapon', 'weapon', 'staff', { int: 'A', wis: 'B' }, 10, 'Trượng', 'Staff', 'thân gỗ giữ tiếng thì thầm', 'wood that keeps a whisper'),
  family('wand', 'weapon', 'weapon', 'wand', { int: 'S' }, 8, 'Đũa phép', 'Wand', 'nhành cây nhỏ còn vương phép lành', 'a small branch touched by kind magic'),
  family('tome', 'weapon', 'weapon', 'tome', { int: 'B', wis: 'A' }, 9, 'Sách phép', 'Spell Tome', 'trang giấy thơm mùi cỏ dại', 'pages scented with wild herbs'),
  family('bell', 'weapon', 'weapon', 'bell', { wis: 'S', luk: 'C' }, 8, 'Chuông ngân', 'Tuning Bell', 'tiếng chuông gọi bình minh', 'a chime that calls the dawn'),
  family('whip', 'weapon', 'weapon', 'whip', { dex: 'A', str: 'C' }, 10, 'Roi mây', 'Vine Whip', 'sợi roi mềm như dây leo', 'a lash supple as a climbing vine'),
  family('fan', 'weapon', 'weapon', 'fan', { dex: 'B', int: 'B' }, 8, 'Quạt giấy', 'Paper Fan', 'nếp quạt giấu một cơn gió', 'folds that shelter a little breeze'),
  family('claw', 'weapon', 'weapon', 'claw', { dex: 'A', luk: 'B' }, 11, 'Móng vuốt', 'Claw Blades', 'vệt sáng cong nơi đầu ngón', 'curved glimmers at the fingertips'),

  family('shield_round', 'offhand', 'offhand', 'shield_round', { vit: 'A' }, 9, 'Khiên tròn', 'Round Shield', 'mặt khiên tròn như chiếc lá', 'a shield round as a leaf'),
  family('shield_tower', 'offhand', 'offhand', 'shield_tower', { vit: 'S', str: 'D' }, 13, 'Khiên thành', 'Tower Shield', 'tấm chắn vững như vách đá', 'a barrier firm as a cliff'),
  family('shield_small', 'offhand', 'offhand', 'shield_small', { dex: 'B', vit: 'C' }, 7, 'Khiên nhỏ', 'Buckler', 'chiếc khiên nhẹ bên tay', 'a light shield close at hand'),
  family('lantern', 'offhand', 'offhand', 'lantern', { wis: 'A', luk: 'B' }, 6, 'Đèn lồng', 'Lantern', 'ngọn đèn giữ một đốm bình yên', 'a lamp keeping one peaceful spark'),

  family('hat_cloth', 'armor', 'head', 'hat_cloth', { wis: 'B', int: 'C' }, 5, 'Nón vải', 'Cloth Hat', 'vành nón che giọt sương', 'a brim that shelters dewdrops'),
  family('cap_leather', 'armor', 'head', 'cap_leather', { dex: 'B', vit: 'C' }, 7, 'Mũ da', 'Leather Cap', 'mũ da mềm còn mùi thông', 'soft leather carrying a pine scent'),
  family('helm_iron', 'armor', 'head', 'helm_iron', { vit: 'A', str: 'D' }, 11, 'Mũ sắt', 'Iron Helm', 'mũ sắt điểm một đường chỉ bạc', 'an iron helm stitched with silver'),
  family('robe', 'armor', 'body', 'robe', { int: 'B', wis: 'A' }, 7, 'Áo choàng vải', 'Cloth Robe', 'nếp áo nhẹ như mây thấp', 'cloth light as a low cloud'),
  family('armor_leather', 'armor', 'body', 'armor_leather', { dex: 'A' }, 9, 'Giáp da', 'Leather Armor', 'lớp da dẻo dai qua mưa rừng', 'supple leather weathered by forest rain'),
  family('armor_plate', 'armor', 'body', 'armor_plate', { vit: 'A', str: 'B' }, 13, 'Giáp lá', 'Leaf Plate', 'những phiến giáp xếp như lá', 'plates layered like leaves'),
  family('gloves', 'armor', 'hands', 'gloves', { dex: 'B', int: 'C' }, 5, 'Găng vải', 'Cloth Gloves', 'đôi găng ấm qua sương', 'warm gloves for misty mornings'),
  family('gauntlets', 'armor', 'hands', 'gauntlets', { str: 'B', vit: 'C' }, 8, 'Găng sắt', 'Iron Gauntlets', 'đốt găng khắc hình cành non', 'gauntlets engraved with young branches'),
  family('boots_soft', 'armor', 'feet', 'boots_soft', { dex: 'A', luk: 'C' }, 6, 'Giày mềm', 'Soft Boots', 'đế giày bước khẽ trên rêu', 'soles that tread softly on moss'),
  family('boots_iron', 'armor', 'feet', 'boots_iron', { vit: 'B', str: 'C' }, 9, 'Giày sắt', 'Iron Boots', 'đôi giày vững qua đường đá', 'boots steady on stony paths'),
  family('cloak_short', 'armor', 'cloak', 'cloak_short', { dex: 'B', wis: 'C' }, 6, 'Áo choàng ngắn', 'Short Cloak', 'tà áo hứng chút gió lành', 'a hem that catches a kind breeze'),
  family('cloak_long', 'armor', 'cloak', 'cloak_long', { wis: 'A', vit: 'C' }, 8, 'Áo choàng dài', 'Long Cloak', 'vạt áo như bóng cây hiền', 'a hem like a kindly tree-shadow'),
  family('ring_plain', 'jewelry', 'ring', 'ring_plain', { luk: 'B', vit: 'C' }, 2, 'Nhẫn trơn', 'Plain Ring', 'vòng bạc giản dị', 'a simple silver band'),
  family('ring_gem', 'jewelry', 'ring', 'ring_gem', { int: 'B', luk: 'A' }, 3, 'Nhẫn đá', 'Gem Ring', 'viên đá nhỏ đón ánh ban mai', 'a small stone catching morning light'),
  family('ring_band', 'jewelry', 'ring', 'ring_band', { str: 'C', vit: 'B' }, 3, 'Nhẫn kết', 'Braided Ring', 'vòng kim loại đan như dây leo', 'metal braided like a climbing vine'),
  family('amulet_round', 'jewelry', 'amulet', 'amulet_round', { wis: 'B', vit: 'C' }, 3, 'Dây chuyền tròn', 'Round Amulet', 'mặt dây giữ hơi ấm', 'a pendant that holds a little warmth'),
  family('amulet_drop', 'jewelry', 'amulet', 'amulet_drop', { int: 'B', wis: 'A' }, 3, 'Dây chuyền giọt sương', 'Dewdrop Amulet', 'giọt đá trong như nước suối', 'a clear stone like spring water'),
  family('amulet_charm', 'jewelry', 'amulet', 'amulet_charm', { luk: 'A', dex: 'C' }, 2, 'Dây chuyền bùa nhỏ', 'Little Charm Amulet', 'mặt bùa hình chiếc lá', 'a charm shaped like a leaf')
];

const RARITY_FX = ['guard', 'move', 'exp', 'gold', 'luck'];
const BONUS_ORDER = ['str', 'dex', 'int', 'wis', 'vit', 'luk'];

function rollsFor(key, lines, tier) {
  const bonus = {};
  const fx = {};
  const usedBonus = new Set();
  const usedFx = new Set();
  for (let i = 0; i < lines; i++) {
    const h = hash(`${key}:${i}`);
    const useFx = (h & 1) === 1;
    if (useFx) {
      let n = (h >>> 1) % RARITY_FX.length;
      while (usedFx.has(RARITY_FX[n]) && usedFx.size < RARITY_FX.length) n = (n + 1) % RARITY_FX.length;
      const stat = RARITY_FX[n];
      usedFx.add(stat);
      fx[stat] = 1 + tier + ((h >>> 9) % 3);
    } else {
      let n = (h >>> 1) % BONUS_ORDER.length;
      while (usedBonus.has(BONUS_ORDER[n]) && usedBonus.size < BONUS_ORDER.length) n = (n + 1) % BONUS_ORDER.length;
      const stat = BONUS_ORDER[n];
      usedBonus.add(stat);
      bonus[stat] = 1 + Math.floor(tier / 2) + ((h >>> 9) % 2);
    }
  }
  return { bonus, fx };
}

function makeFamilyItem(f, tier) {
  const key = `${f.key}_${tier}`;
  const rarity = RARITY_KEYS[tier];
  const { bonus, fx } = rollsFor(key, RARITY[rarity].bonusLines, tier);
  const mainStat = Object.keys(f.scale)[0];
  return {
    key,
    name: { vi: `${f.name.vi} ${TIER_NAME[tier].vi}`, en: `${TIER_NAME[tier].en} ${f.name.en}` },
    lore: {
      vi: `${f.lore.vi}; ${TIER_LORE[tier].vi}`,
      en: `${f.lore.en}; ${TIER_LORE[tier].en}`
    },
    slot: f.slot,
    type: f.type,
    tier,
    rarity,
    lvl: TIER_LEVELS[tier],
    base: { [f.slot === 'weapon' || f.slot === 'offhand' ? (f.slot === 'offhand' && f.shape === 'lantern' ? 'def' : f.slot === 'offhand' ? 'def' : 'atk') : 'def']: Math.round(f.base0 * BASE_MULT[tier]) },
    scale: { ...f.scale },
    req: mainStat ? { [mainStat]: Math.round(5 + tier * 4) } : {},
    bonus,
    fx,
    price: Math.round(10 * 2.2 ** tier * (1 + TIER_LEVELS[tier] / 10)),
    shop: tier <= 1,
    icon: { shape: f.shape, hue: hash(`${f.key}:${tier}`) % 360, accent: (hash(`${f.key}:accent:${tier}`) >>> 8) % 360 }
  };
}

const FAMILY_ITEMS = FAMILIES.flatMap(f => RARITY_KEYS.map((_, tier) => makeFamilyItem(f, tier)));

const RELIC_DATA = [
  ['chalice', 'Chén bình minh', 'Dawn Chalice', 'chiếc chén giữ một vệt nắng non', 'a chalice holding a thread of young sunlight', { exp: 12, guard: 5 }],
  ['relic_lamp', 'Đèn hiền triền', 'Hearthlight Lamp', 'ngọn đèn nhỏ không sợ gió xa', 'a small lamp unafraid of distant winds', { guard: 12, luck: 5 }],
  ['hourglass', 'Đồng hồ cát', 'Hourglass of Still Hours', 'cát bạc rơi chậm giữa hai nhịp tim', 'silver sand falling slowly between heartbeats', { move: 12, exp: 6 }],
  ['feather', 'Lông vũ gió sớm', 'Dawnwind Feather', 'chiếc lông vũ từng bay qua mây', 'a feather that once crossed the clouds', { move: 14, luck: 5 }],
  ['relic_bell', 'Chuông gọi mưa', 'Raincalling Bell', 'tiếng ngân gọi mưa về đồng cỏ', 'a chime that calls rain to the meadow', { guard: 8, exp: 8 }],
  ['orb', 'Quả cầu thủy tinh', 'Glass Orb', 'mặt cầu soi lối về nhà', 'a sphere that reflects the way home', { exp: 12, gold: 6 }],
  ['key', 'Chìa khóa rêu xanh', 'Mossbound Key', 'chiếc chìa khóa mở một cánh cửa tử tế', 'a key that opens a kindly door', { gold: 12, luck: 7 }],
  ['scroll', 'Cuộn giấy cổ', 'Ancient Scroll', 'mực cũ kể chuyện bằng giọng dịu dàng', 'old ink telling its story in a gentle voice', { exp: 14, gold: 5 }],
  ['crown_shard', 'Mảnh vương miện lá', 'Leaf-Crown Shard', 'mảnh vương miện nhẹ như một chiếc lá', 'a crown fragment light as a leaf', { guard: 10, luck: 8 }],
  ['snowflake', 'Bông tuyết bất tan', 'Everlasting Snowflake', 'bông tuyết nằm yên trong lòng bàn tay', 'a snowflake resting in an open palm', { guard: 14, move: 5 }],
  ['seed', 'Hạt giống xanh', 'Green Seed', 'hạt giống nhỏ mơ về khu vườn rộng', 'a small seed dreaming of a wide garden', { exp: 10, gold: 8 }],
  ['mirror', 'Gương giấy', 'Paper Mirror', 'tấm gương phản chiếu điều tốt lành', 'a mirror reflecting what is kind', { guard: 9, move: 6, luck: 5 }],
  ['relic_horn', 'Tù và cỏ non', 'Younggrass Horn', 'tiếng tù và vang xa mà không làm ai sợ', 'a far-carrying horn that frightens no one', { move: 8, gold: 7, luck: 5 }],
  ['relic_star', 'Ngôi sao bỏ túi', 'Pocket Star', 'ánh sao bé xíu sưởi ấm đêm dài', 'a tiny star warming the long night', { exp: 10, guard: 8, gold: 6 }]
];

const RELICS = RELIC_DATA.map(([shape, nameVi, nameEn, loreVi, loreEn, fxBase], i) => {
  const tier = 2 + (i % 4);
  const rarity = RARITY_KEYS[tier];
  const key = `relic_${shape}`;
  const bonus = {};
  const fx = { ...fxBase };
  for (const [k, v] of Object.entries(fx)) fx[k] = v + Math.floor(i / 7);
  const bonusStats = [BONUS_ORDER[i % 6], BONUS_ORDER[(i + 2) % 6]];
  bonus[bonusStats[0]] = 2 + tier;
  if (tier >= 4) bonus[bonusStats[1]] = 1 + tier;
  return {
    key, name: { vi: nameVi, en: nameEn }, lore: { vi: loreVi, en: loreEn },
    slot: 'relic', type: 'relic', tier, rarity, lvl: TIER_LEVELS[tier],
    scale: {}, req: {}, bonus, fx, price: Math.round(10 * 2.2 ** tier * (1 + TIER_LEVELS[tier] / 10)),
    shop: false, icon: { shape, hue: hash(key) % 360, accent: (hash(`${key}:accent`) >>> 8) % 360 }
  };
});

const CONSUMABLE_DATA = [
  { key: 'oil_lamp', name: { vi: 'Dầu đèn', en: 'Lantern Oil' }, lore: { vi: 'Một giọt dầu xua bớt Bóng tối.', en: 'A drop of oil turns back a little Shadow.' }, effect: 'oil', price: 25, shape: 'lamp_oil' },
  { key: 'paper_cake', name: { vi: 'Bánh giấy', en: 'Paper Cake' }, lore: { vi: 'Chiếc bánh ngọt ngào tiếp thêm kinh nghiệm.', en: 'A sweet little cake brings fresh experience.' }, effect: 'cake', price: 45, shape: 'cake' },
  { key: 'clover_charm', name: { vi: 'Bùa may', en: 'Clover Charm' }, lore: { vi: 'Cỏ bốn lá hứa hẹn món quà Hiếm trở lên.', en: 'A four-leaf charm promises a Rare find or better.' }, effect: 'clover', price: 70, shape: 'charm_clover' },
  { key: 'spring_water', name: { vi: 'Nước suối', en: 'Spring Water' }, lore: { vi: 'Ngụm nước mát từ khe đá, uống xong thấy nhẹ người.', en: 'A cool sip from a rock spring lightens the heart.' }, effect: 'spring', price: 90, shape: 'flask' },
  { key: 'paper_glue', name: { vi: 'Keo dán giấy', en: 'Paper Glue' }, lore: { vi: 'Một lớp keo trong khép lại những nếp rách.', en: 'A clear layer of glue mends the torn folds.' }, effect: 'glue', price: 35, shape: 'glue_bottle' },
  { key: 'morning_dew', name: { vi: 'Sương mai', en: 'Morning Dew' }, lore: { vi: 'Giọt sương lành làm dịu những vết xước.', en: 'A kind dewdrop soothes the little scratches.' }, effect: 'dew', price: 20, shape: 'dew_leaf' }
];

const CONSUMABLE_ITEMS = CONSUMABLE_DATA.map((data, i) => ({
  ...data,
  slot: 'use',
  type: 'consumable',
  tier: 0,
  rarity: 'common',
  lvl: 1,
  scale: {},
  req: {},
  bonus: {},
  fx: {},
  shop: true,
  icon: { shape: data.shape, hue: hash(data.key) % 360, accent: (hash(`${data.key}:accent`) >>> 8) % 360 }
}));

export const CONSUMABLES = CONSUMABLE_ITEMS;
export const CONSUMABLE_BY_KEY = new Map(CONSUMABLES.map(item => [item.key, item]));
export const ITEMS = [...FAMILY_ITEMS, ...RELICS, ...CONSUMABLES];
export const ITEM_BY_KEY = new Map(ITEMS.map(item => [item.key, item]));
