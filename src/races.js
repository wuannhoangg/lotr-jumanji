// Eight paper-hero races (src/heroes.js builds the figures). Each has one passive skill that main.js / rules.js
// apply; nothing to press. effect: hobbit/wizard via ownShadow, elf hint, dwarf stone skin, orc step, and the three
// v8 effects trapImmune (foxkin), riderImmune (ravenkin), gateBonus (treefolk). Keys are stored in saves, do not rename.
export const RACES = {
  hobbit: {
    key: 'hobbit', color: '#6b8f3a',
    vi: { name: 'Người Hobbit', skill: 'Nhỏ bé', desc: 'Bóng Tối do chính câu trả lời của bạn sinh ra được giảm 1 (không xuống dưới 0). Có Hobbit trong nhóm thì Hobbit mang nhẫn lúc đầu.' },
    en: { name: 'Hobbit', skill: 'Small', desc: 'Shadow that your own answers would add is reduced by 1 (never below 0). A Hobbit starts carrying the ring.' },
  },
  elf: {
    key: 'elf', color: '#4a8fa8',
    vi: { name: 'Người Elf', skill: 'Mắt Elf', desc: 'Trang trả lời hiện chữ cái đầu và số chữ của một đáp án đúng hạng Cá bầy hoặc Hiếm.' },
    en: { name: 'Elf', skill: 'Elven eyes', desc: 'The answer page shows the first letter and word count of one correct answer of rank Schooler or Rare.' },
  },
  dwarf: {
    key: 'dwarf', color: '#8a5a3c',
    vi: { name: 'Người Lùn', skill: 'Da đá', desc: 'Lần đầu trong ván trượt ở ô Tử Địa thì không ngã, chỉ bị Bóng Tối +1.' },
    en: { name: 'Dwarf', skill: 'Stone skin', desc: 'The first time you fail a Deadly space in a game you do not fall; only Shadow +1.' },
  },
  wizard: {
    key: 'wizard', color: '#6d4fa0',
    vi: { name: 'Pháp sư', skill: 'Ánh sáng', desc: 'Trả lời hạng Hiếm trở lên thì Bóng Tối giảm thêm 1.' },
    en: { name: 'Wizard', skill: 'Light', desc: 'Answering rank Rare or better also lowers the Shadow by 1 more.' },
  },
  orc: {
    key: 'orc', color: '#8c2f2f',
    vi: { name: 'Người Orc', skill: 'Sức trâu', desc: 'Mỗi lần tung xúc xắc được cộng 1 bước (trừ khi vượt ô cuối).' },
    en: { name: 'Orc', skill: 'Brute strength', desc: 'Every roll moves one extra step (unless that would overshoot the last space).' },
  },
  foxkin: {
    key: 'foxkin', color: '#c8602c', effect: 'trapImmune',
    vi: { name: 'Tàn Vĩ Hồ Tộc', skill: 'Đuôi tàn', desc: 'Bẫy không giữ chân được bạn. Ô Bẫy không khiến bạn mất một lượt.' },
    en: { name: 'Brokentail Foxkin', skill: 'Broken tails', desc: 'Traps cannot hold you: a Trap space never keeps you back a turn.' },
  },
  ravenkin: {
    key: 'ravenkin', color: '#5a3f78', effect: 'riderImmune',
    vi: { name: 'Ô Nha Tộc', skill: 'Màng lượn', desc: 'Bạn lượn qua được kỵ sĩ bóng đen. Nazgûl và các kỵ sĩ khác không chặn đường bạn.' },
    en: { name: 'Ravenkin', skill: 'Gliding membrane', desc: 'Glide past the riders: a Nazgûl or rider never blocks your path.' },
  },
  treefolk: {
    key: 'treefolk', color: '#5e7040', effect: 'gateBonus',
    vi: { name: 'Tịch Căn Mộc Nhân', skill: 'Rễ sâu', desc: 'Khi có người hi sinh ở Cổng, Bóng Tối giảm thêm 1 cho cả đội.' },
    en: { name: 'Hushroot Treefolk', skill: 'Deep roots', desc: 'A sacrifice at a Gate lowers Shadow by 1 more for the whole party.' },
  },
};
export const RACE_KEYS = Object.keys(RACES);
/** Default race for seat i: each seat gets a different race while there are enough races. */
export const defaultRace = (i) => RACE_KEYS[i % RACE_KEYS.length];
export const raceOf = (key) => RACES[key] || RACES[RACE_KEYS[0]];
/** Passive effect key of a race, or null (hobbit/wizard/elf/dwarf/orc are handled by race key in main.js). */
export const effectOf = (key) => raceOf(key).effect || null;
