// Eight paper-hero races (src/heroes.js builds the figures). Each has one passive skill that main.js / rules.js
// apply; nothing to press. effect: hobbit/wizard via ownShadow, elf hint, dwarf stone skin, orc step, and the three
// v8 effects trapImmune (foxkin), riderImmune (ravenkin), gateBonus (treefolk). Keys are stored in saves, do not rename.
export const RACES = {
  hobbit: {
    key: 'hobbit', color: '#6b8f3a',
    vi: { name: 'Hobbit', skill: 'Nhỏ bé', desc: 'Mỗi lần câu trả lời của bạn làm Bóng Tối tăng thì tăng ít hơn 1 (không xuống dưới 0). Trong nhóm có Hobbit thì Hobbit cầm nhẫn ngay từ đầu.' },
    en: { name: 'Hobbit', skill: 'Small', desc: 'Your own misses add 1 less Shadow (never below 0). A Hobbit starts with the ring.' },
  },
  elf: {
    key: 'elf', color: '#4a8fa8',
    vi: { name: 'Elf', skill: 'Mắt Elf', desc: 'Trang trả lời hiện chữ cái đầu và số chữ của một đáp án đúng hạng Cá bầy hoặc Hiếm.' },
    en: { name: 'Elf', skill: 'Elven eyes', desc: 'The answer page shows the first letter and word count of one correct Schooler or Rare answer.' },
  },
  dwarf: {
    key: 'dwarf', color: '#8a5a3c',
    vi: { name: 'Lùn', skill: 'Da đá', desc: 'Lần đầu trong ván trượt ở ô Tử Địa, bạn không ngã, chỉ tăng 1 Bóng Tối.' },
    en: { name: 'Dwarf', skill: 'Stone skin', desc: 'The first time you fail a Deadly space in a game you do not fall; only Shadow +1.' },
  },
  wizard: {
    key: 'wizard', color: '#6d4fa0',
    vi: { name: 'Pháp sư', skill: 'Ánh sáng', desc: 'Trả lời hạng Hiếm trở lên thì Bóng Tối giảm thêm 1.' },
    en: { name: 'Wizard', skill: 'Light', desc: 'A Rare or better answer lowers Shadow 1 more.' },
  },
  orc: {
    key: 'orc', color: '#8c2f2f',
    vi: { name: 'Orc', skill: 'Sức trâu', desc: 'Mỗi lần tung xúc xắc, bạn đi thêm 1 bước, trừ khi như vậy sẽ vượt ô cuối.' },
    en: { name: 'Orc', skill: 'Brute strength', desc: 'Every roll moves one extra step (unless that would overshoot the last space).' },
  },
  foxkin: {
    key: 'foxkin', color: '#c8602c', effect: 'trapImmune',
    vi: { name: 'Tàn Vĩ Hồ Tộc', skill: 'Đuôi tàn', desc: 'Bẫy không giữ chân được bạn: ô Bẫy không khiến bạn mất lượt.' },
    en: { name: 'Brokentail Foxkin', skill: 'Broken tails', desc: 'Traps cannot hold you: a Trap never costs you a turn.' },
  },
  ravenkin: {
    key: 'ravenkin', color: '#5a3f78', effect: 'riderImmune',
    vi: { name: 'Ô Nha Tộc', skill: 'Màng lượn', desc: 'Bạn lượn qua kỵ sĩ đen được. Hắc Kỵ Sĩ và các kỵ sĩ khác không chặn đường bạn.' },
    en: { name: 'Ravenkin', skill: 'Gliding membrane', desc: 'Glide past the riders: no rider blocks your path.' },
  },
  treefolk: {
    key: 'treefolk', color: '#5e7040', effect: 'gateBonus',
    vi: { name: 'Tịch Căn Mộc Nhân', skill: 'Rễ sâu', desc: 'Khi có người hi sinh ở Cổng Hi Sinh, cả nhóm giảm thêm 1 Bóng Tối.' },
    en: { name: 'Hushroot Treefolk', skill: 'Deep roots', desc: 'A sacrifice at a Gate lowers Shadow by 1 more for the whole group.' },
  },
};
export const RACE_KEYS = Object.keys(RACES);
/** Default race for seat i: each seat gets a different race while there are enough races. */
export const defaultRace = (i) => RACE_KEYS[i % RACE_KEYS.length];
export const raceOf = (key) => RACES[key] || RACES[RACE_KEYS[0]];
/** Passive effect key of a race, or null (hobbit/wizard/elf/dwarf/orc are handled by race key in main.js). */
export const effectOf = (key) => raceOf(key).effect || null;
