// The journey: 10 regions, each one a decision tree (see docs/DESIGN-V8C.md and board.js).
// segment = { len (>= 2 spaces), kind: 'path'|'safe'|'boon'|'peril'|'deadly', types? (space list, defaults per kind),
//             vi: {name, hint}, en: {name, hint}, then: [segment, ...] }.
// A segment with `then` splits after its last space (that space is a fork node, anywhere in the region).
// All leaves join one `join` space, followed by a 2-space `tail` (its last space of the last region is `doom`).
// Space types: start, path, trial (danger card + quiz), nazgul (rider blocks a pawn), trap (wait for 5 or 8),
// peril (whole fellowship answers), haven (rest: the Shadow eases), doom (the final space),
// boon (reward: rest, +2 steps, Shadow eases or a relic), deadly (one hard question: a fail is a fall),
// gate (Sacrifice Gate: one stays behind to hold it, or one tries a hard question to cross).
// Story in the game's own words (no text copied from books or films).
export const CHAPTERS = [
  {
    key: 'hills', biome: 'hills',
    vi: { name: 'Đồi Xanh', text: 'Đồi giấy nối nhau dưới nắng sớm. Xa xa có vài cửa tròn và khói bếp. Đường đá đi thẳng vào rừng; lối tắt ven suối thì tối và ẩm hơn.' },
    en: { name: 'Green Hills', text: 'Paper hills roll away under the early sun. Far off, round doors and chimney smoke. A stone road runs into the woods, and the short way by the stream is darker and damper.' },
    tree: {
      len: 2, kind: 'path', types: 'start path',
      vi: { name: 'Lối Làng', hint: 'Khởi hành' }, en: { name: 'Village Lane', hint: 'Setting out' },
      then: [
        { len: 6, kind: 'safe',
          vi: { name: 'Đường Lớn Đồi Xanh', hint: '' }, en: { name: 'Great Hill Road', hint: '' }, then: [] },
        { len: 7, kind: 'boon',
          vi: { name: 'Cánh Đồng Cỏ Mềm', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Soft Meadow', hint: 'Good: rest and reward' },
          then: [
            { len: 2, kind: 'safe',
              vi: { name: 'Bờ Suối Vắng', hint: 'An toàn, ngắn' }, en: { name: 'Quiet Stream', hint: 'Safe, short' }, then: [] },
            { len: 4, kind: 'peril',
              vi: { name: 'Hẻm Rễ Cây', hint: 'Có hại: bẫy và kẻ đuổi, thưởng cuối đường' }, en: { name: 'Root Hollow', hint: 'Harmful: traps and pursuers, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'path nazgul',
  },
  {
    key: 'oldwood', biome: 'oldwood',
    vi: { name: 'Rừng Già', text: 'Cây cổ thụ cắt từ bìa nâu sẫm mọc sát nhau thành từng bức tường, và rễ cây không ưa người lạ. Giữa rừng có ba lối rẽ. Lối ngắn nhất dẫn thẳng tới một cổng đá lạnh.' },
    en: { name: 'Old Forest', text: 'Ancient trees cut from dark brown card grow shoulder to shoulder into walls, and their roots do not trust strangers. Three paths leave the heart of the forest. The shortest one goes straight to a cold stone gate.' },
    tree: {
      len: 3, kind: 'path',
      vi: { name: 'Lối Mòn Rừng Già', hint: 'Trước ngã ba đầu tiên' }, en: { name: 'Old Forest Trail', hint: 'Before the first fork' },
      then: [
        { len: 7, kind: 'safe',
          vi: { name: 'Lối Mòn Trong Rừng', hint: '' }, en: { name: 'Forest Path', hint: '' },
          then: [
            { len: 2, kind: 'safe',
              vi: { name: 'Bờ Dương Xỉ', hint: 'An toàn, ngắn' }, en: { name: 'Fern Bank', hint: 'Safe, short' }, then: [] },
            { len: 4, kind: 'boon',
              vi: { name: 'Quán Trọ Bree', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Bree Inn', hint: 'Good: rest and reward' }, then: [] },
          ] },
        { len: 3, kind: 'peril',
          vi: { name: 'Rễ Già Quấn Chân', hint: 'Có hại: bẫy và bóng đen' }, en: { name: 'Tangled Roots', hint: 'Harmful: traps and shadows' },
          then: [
            { len: 4, kind: 'deadly',
              vi: { name: 'Hốc Cây Chết', hint: 'Tử: ngắn, thưởng lớn, có cổng hi sinh' }, en: { name: 'Dead Hollow', hint: 'Deadly: short, big reward, sacrifice gate' }, then: [] },
            { len: 2, kind: 'peril',
              vi: { name: 'Bụi Gai Đen', hint: 'Có hại: bẫy, thưởng cuối đường' }, en: { name: 'Black Bramble', hint: 'Harmful: traps, reward at the end' }, then: [] },
          ] },
        { len: 4, kind: 'boon',
          vi: { name: 'Lối Hoa Dại', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Wildflower Way', hint: 'Good: rest and reward' }, then: [] },
      ],
    },
    tail: 'path nazgul',
  },
  {
    key: 'windpeak', biome: 'windpeak',
    vi: { name: 'Đỉnh Gió', text: 'Gió lật trang trên sườn núi trơ trụi. Vòm đá cũ nghiêng vào trong mây. Một lối vòng qua thung lũng, lối kia leo thẳng lên vách đá.' },
    en: { name: 'Windward Peaks', text: 'Wind flips pages on the bare slopes, and old stone arches lean into the cloud. One road loops around through the valley. The other climbs straight up the cliff.' },
    tree: {
      len: 3, kind: 'path',
      vi: { name: 'Sườn Đỉnh Gió', hint: 'Trước ngã ba' }, en: { name: 'Windward Slope', hint: 'Before the fork' },
      then: [
        { len: 6, kind: 'safe',
          vi: { name: 'Sườn Đồi Phía Bắc', hint: '' }, en: { name: 'North Slope', hint: '' },
          then: [
            { len: 5, kind: 'safe',
              vi: { name: 'Thung Lũng Rivendell', hint: '' }, en: { name: 'Restful Valley', hint: '' }, then: [] },
            { len: 3, kind: 'boon',
              vi: { name: 'Vườn Đá Cổ', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Old Stone Garden', hint: 'Good: rest and reward' }, then: [] },
          ] },
        { len: 2, kind: 'peril',
          vi: { name: 'Vách Gió Rít', hint: 'Có hại: bẫy và kẻ đuổi' }, en: { name: 'Howling Ridge', hint: 'Harmful: traps and pursuers' },
          then: [
            { len: 3, kind: 'deadly',
              vi: { name: 'Vách Đá Dựng Đứng', hint: 'Tử: rất ngắn, thưởng lớn, có cổng hi sinh' }, en: { name: 'Sheer Cliff', hint: 'Deadly: short, big reward, sacrifice gate' }, then: [] },
            { len: 7, kind: 'peril',
              vi: { name: 'Đỉnh Gió Trơ Trụi', hint: 'Có hại: nhiều bẫy, thưởng cuối đường' }, en: { name: 'Bare Crest', hint: 'Harmful: many traps, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'haven path',
  },
  {
    key: 'mine', biome: 'mine',
    vi: { name: 'Mỏ Hầm Sâu', text: 'Tuyết giấy phủ kín đèo, cả nhóm phải chui xuống lòng đất. Trong mỏ, tinh thể phát sáng rọi từng vòm hang, và tiếng bước chân vọng lại rất lâu.' },
    en: { name: 'Deep Mines', text: 'Paper snow shuts the pass, so the group goes underground. In the mine, glowing crystals light each vault, and every footstep echoes for a long time.' },
    tree: {
      len: 2, kind: 'path',
      vi: { name: 'Cửa Hầm', hint: 'Trước ngã ba' }, en: { name: 'Mine Mouth', hint: 'Before the fork' },
      then: [
        { len: 6, kind: 'boon',
          vi: { name: 'Kho Bạc Lùn Bỏ Hoang', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Abandoned Treasury', hint: 'Good: rest and reward' },
          then: [
            { len: 5, kind: 'safe',
              vi: { name: 'Hầm Đá Lối Chính', hint: '' }, en: { name: 'Main Gallery', hint: '' }, then: [] },
            { len: 2, kind: 'boon',
              vi: { name: 'Suối Tinh Thể', hint: 'Có lợi: ngắn, được thưởng' }, en: { name: 'Crystal Spring', hint: 'Good: short, reward' }, then: [] },
          ] },
        { len: 4, kind: 'peril',
          vi: { name: 'Hành Lang Tiếng Vọng', hint: 'Có hại: tiếng vọng và bẫy' }, en: { name: 'Echo Hall', hint: 'Harmful: echoes and traps' },
          then: [
            { len: 3, kind: 'deadly',
              vi: { name: 'Cầu Khazad-dûm', hint: 'Tử: cầu hẹp, rất nguy hiểm, có cổng hi sinh' }, en: { name: 'Bridge of Kazad-dum', hint: 'Deadly: narrow bridge, sacrifice gate' }, then: [] },
            { len: 5, kind: 'peril',
              vi: { name: 'Hẻm Vực Sâu', hint: 'Có hại: bẫy và quái, thưởng cuối đường' }, en: { name: 'Deep Rift', hint: 'Harmful: traps and monsters, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'trial path',
  },
  {
    key: 'goldriver', biome: 'goldriver',
    vi: { name: 'Rừng Vàng', text: 'Thân cây bạc, tán lá vàng, bóng tối lùi lại một chút. Một dòng sông giấy trong veo chia rừng làm hai. Bên bến có vài chiếc thuyền nhỏ đang đợi.' },
    en: { name: 'Golden Woods', text: 'Silver trunks and golden leaves push the dark back a little. A clear paper river splits the wood in two, and a few small boats wait at the landing.' },
    tree: {
      len: 3, kind: 'path',
      vi: { name: 'Bìa Rừng Vàng', hint: 'Trước ngã ba' }, en: { name: 'Golden Fringe', hint: 'Before the fork' },
      then: [
        { len: 4, kind: 'safe',
          vi: { name: 'Đường Bạc Bên Rừng', hint: '' }, en: { name: 'Silver Trail', hint: '' },
          then: [
            { len: 7, kind: 'safe',
              vi: { name: 'Ven Sông Lặng', hint: 'An toàn, rất dài' }, en: { name: 'Still Riverbank', hint: 'Safe, very long' }, then: [] },
            { len: 3, kind: 'boon',
              vi: { name: 'Vườn Vàng', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Golden Grove', hint: 'Good: rest and reward' }, then: [] },
          ] },
        { len: 2, kind: 'boon',
          vi: { name: 'Bến Thuyền Lá', hint: 'Có lợi: nghỉ ngơi' }, en: { name: 'Leaf Landing', hint: 'Good: rest' },
          then: [
            { len: 4, kind: 'peril',
              vi: { name: 'Thuyền Xuôi Dòng', hint: 'Có hại: dòng nước và kẻ đuổi' }, en: { name: 'Downstream Boats', hint: 'Harmful: current and pursuers' }, then: [] },
            { len: 7, kind: 'safe',
              vi: { name: 'Lối Rừng Phía Đông', hint: '' }, en: { name: 'East Wood Road', hint: '' }, then: [] },
          ] },
      ],
    },
    tail: 'path nazgul',
  },
  {
    key: 'sky', biome: 'sky',
    vi: { name: 'Cao Nguyên Gió', text: 'Cỏ cao nguyên trải ra như tờ giấy vàng, từng đợt sóng cỏ gợn dưới mây. Ở đây ba con đường tách nhau, mỗi lối đi về một phía trời.' },
    en: { name: 'Highland Grass', text: 'Highland grass spreads out like a yellow sheet, with waves rolling under the cloud. Three roads split here, each heading toward a different sky.' },
    tree: {
      len: 2, kind: 'path',
      vi: { name: 'Chân Cao Nguyên', hint: 'Trước ngã ba' }, en: { name: 'Highland Foot', hint: 'Before the fork' },
      then: [
        { len: 7, kind: 'safe',
          vi: { name: 'Đồng Cỏ Vàng', hint: '' }, en: { name: 'Golden Plains', hint: '' },
          then: [
            { len: 5, kind: 'safe',
              vi: { name: 'Sườn Cỏ Cao', hint: '' }, en: { name: 'High Meadow', hint: '' }, then: [] },
            { len: 2, kind: 'boon',
              vi: { name: 'Trại Ngựa', hint: 'Có lợi: ngắn, được thưởng' }, en: { name: 'Horse Camp', hint: 'Good: short, reward' }, then: [] },
          ] },
        { len: 3, kind: 'peril',
          vi: { name: 'Rừng Biết Đi', hint: 'Có hại: cây cối và bẫy' }, en: { name: 'Walking Woods', hint: 'Harmful: trees and traps' },
          then: [
            { len: 3, kind: 'deadly',
              vi: { name: 'Hẻm Núi Trong Mưa', hint: 'Tử: ngắn, thưởng lớn, có cổng hi sinh' }, en: { name: 'Rainy Gorge', hint: 'Deadly: short, big reward, sacrifice gate' }, then: [] },
            { len: 5, kind: 'peril',
              vi: { name: 'Thung Trống Trận', hint: 'Có hại: bẫy và kẻ đuổi' }, en: { name: 'Drum Valley', hint: 'Harmful: traps and pursuers' }, then: [] },
          ] },
        { len: 6, kind: 'boon',
          vi: { name: 'Lối Ven Hồ', hint: 'Có lợi: nghỉ ngơi, đường dài' }, en: { name: 'Lakeside Way', hint: 'Good: rest, long road' }, then: [] },
      ],
    },
    tail: 'path trial',
  },
  {
    key: 'fen', biome: 'fen',
    vi: { name: 'Đầm Lầy Sương', text: 'Sương giấy phủ quá đầu gối. Những đốm sáng nhỏ lơ lửng trên mặt nước đen. Muốn qua đầm thì chọn bờ đất chắc, hoặc lối bùn có đèn dụ.' },
    en: { name: 'Misty Marsh', text: 'Paper mist reaches your knees. Little lights hang over black water. To cross, take the firm bank or the muddy path where the lamps wait.' },
    tree: {
      len: 3, kind: 'path',
      vi: { name: 'Bìa Đầm Lầy', hint: 'Trước ngã ba' }, en: { name: 'Marsh Edge', hint: 'Before the fork' },
      then: [
        { len: 5, kind: 'safe',
          vi: { name: 'Bờ Đất Chắc', hint: '' }, en: { name: 'Firm Bank', hint: '' },
          then: [
            { len: 6, kind: 'safe',
              vi: { name: 'Đường Đê Cũ', hint: 'An toàn, rất dài' }, en: { name: 'Old Dike', hint: 'Safe, very long' }, then: [] },
            { len: 3, kind: 'boon',
              vi: { name: 'Lều Người Dẫn Đường', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Guide Tent', hint: 'Good: rest and reward' }, then: [] },
          ] },
        { len: 2, kind: 'peril',
          vi: { name: 'Lối Đèn Dụ', hint: 'Có hại: bẫy lầy và kẻ đuổi' }, en: { name: 'Luring Lights', hint: 'Harmful: mire traps and pursuers' },
          then: [
            { len: 4, kind: 'deadly',
              vi: { name: 'Hố Lầy Sâu', hint: 'Tử: ngắn, thưởng lớn, có cổng hi sinh' }, en: { name: 'Deep Mire', hint: 'Deadly: short, big reward, sacrifice gate' }, then: [] },
            { len: 7, kind: 'peril',
              vi: { name: 'Đầm Lầy Chết', hint: 'Có hại: rất nhiều bẫy, thưởng cuối đường' }, en: { name: 'Dead Marsh', hint: 'Harmful: many traps, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'trap path',
  },
  {
    key: 'glass', biome: 'glass',
    vi: { name: 'Sa Mạc Thủy Tinh', text: 'Cát trắng lóe lên những mảnh thủy tinh giấy. Mỗi bước giẫm kêu răng rắc như trang sách khô. Khối kính khổng lồ phản chiếu bầu trời và che con đường phía trước.' },
    en: { name: 'Glass Desert', text: 'White sand glints with shards of paper glass. Every step crackles like a dry page. Huge glass blocks mirror the sky and hide the road ahead.' },
    tree: {
      len: 2, kind: 'path',
      vi: { name: 'Rìa Cát Trắng', hint: 'Trước ngã ba' }, en: { name: 'White Sand Rim', hint: 'Before the fork' },
      then: [
        { len: 4, kind: 'boon',
          vi: { name: 'Ốc Đảo Kính', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Glass Oasis', hint: 'Good: rest and reward' },
          then: [
            { len: 5, kind: 'safe',
              vi: { name: 'Đường Kính Vỡ', hint: '' }, en: { name: 'Broken Glass Road', hint: '' }, then: [] },
            { len: 8, kind: 'boon',
              vi: { name: 'Thư Viện Kính', hint: 'Có lợi: rất dài, thưởng lớn' }, en: { name: 'Glass Library', hint: 'Good: very long, big reward' }, then: [] },
          ] },
        { len: 3, kind: 'peril',
          vi: { name: 'Hẻm Kính Xoáy', hint: 'Có hại: tia sáng và bẫy' }, en: { name: 'Mirror Gully', hint: 'Harmful: beams and traps' },
          then: [
            { len: 4, kind: 'deadly',
              vi: { name: 'Giếng Kính Sâu', hint: 'Tử: ngắn, thưởng lớn, có cổng hi sinh' }, en: { name: 'Deep Glass Well', hint: 'Deadly: short, big reward, sacrifice gate' }, then: [] },
            { len: 7, kind: 'peril',
              vi: { name: 'Bão Cát Kính', hint: 'Có hại: bão và kẻ đuổi' }, en: { name: 'Glass Sandstorm', hint: 'Harmful: storm and pursuers' }, then: [] },
          ] },
      ],
    },
    tail: 'peril path',
  },
  {
    key: 'ice', biome: 'ice',
    vi: { name: 'Núi Tuyết', text: 'Tuyết rơi nặng như đá trên những rặng núi trắng. Hơi thở đông lại thành sương giấy. Lối mòn dài men theo sống núi; vết trượt ngắn thì dẫn vào hang băng tối.' },
    en: { name: 'Snowbound Peaks', text: 'Snow falls heavy as stone on white ridges, and breath freezes into paper frost. A long trail follows the crest. A short slide drops into a dark ice cave.' },
    tree: {
      len: 2, kind: 'path',
      vi: { name: 'Chân Núi Tuyết', hint: 'Trước ngã ba' }, en: { name: 'Snowfoot', hint: 'Before the fork' },
      then: [
        { len: 5, kind: 'safe',
          vi: { name: 'Sống Núi Dài', hint: '' }, en: { name: 'Long Ridge', hint: '' },
          then: [
            { len: 9, kind: 'safe',
              vi: { name: 'Đường Tuyết Bằng', hint: 'An toàn, rất dài' }, en: { name: 'Even Snow Road', hint: 'Safe, very long' }, then: [] },
            { len: 3, kind: 'boon',
              vi: { name: 'Lều Sưởi Ấm', hint: 'Có lợi: ngắn, nghỉ ngơi' }, en: { name: 'Warm Tent', hint: 'Good: short, rest' }, then: [] },
          ] },
        { len: 3, kind: 'peril',
          vi: { name: 'Vết Trượt Băng', hint: 'Có hại: bẫy và bóng đen' }, en: { name: 'Ice Slide', hint: 'Harmful: traps and shadows' },
          then: [
            { len: 6, kind: 'deadly',
              vi: { name: 'Hang Băng Đen', hint: 'Tử: dài, thưởng lớn, có cổng hi sinh' }, en: { name: 'Black Ice Cave', hint: 'Deadly: long, big reward, sacrifice gate' }, then: [] },
            { len: 4, kind: 'peril',
              vi: { name: 'Hẻm Tuyết Lở', hint: 'Có hại: bẫy, thưởng cuối đường' }, en: { name: 'Avalanche Cut', hint: 'Harmful: traps, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'path nazgul',
  },
  {
    key: 'volcano', biome: 'volcano',
    vi: { name: 'Núi Lửa', text: 'Mép giấy cháy sém, tro rơi như tuyết đen, núi gầm lên dưới chân. Ba con đường cuối cùng tách ra trước miệng núi, và lối tắt nhất chạy qua một cây cầu lửa.' },
    en: { name: 'Fire Mountain', text: 'Paper scorches at the edges, ash falls like black snow, and the mountain growls underfoot. The last three roads part before the crater. The shortest one crosses a bridge of fire.' },
    tree: {
      len: 3, kind: 'path',
      vi: { name: 'Sườn Tro', hint: 'Trước ngã ba cuối' }, en: { name: 'Ash Slope', hint: 'Before the last fork' },
      then: [
        { len: 4, kind: 'safe',
          vi: { name: 'Con Đường Đen', hint: '' }, en: { name: 'Black Road', hint: '' },
          then: [
            { len: 4, kind: 'safe',
              vi: { name: 'Vòng Qua Miệng Núi', hint: '' }, en: { name: 'Crater Rim', hint: '' }, then: [] },
            { len: 8, kind: 'boon',
              vi: { name: 'Hầm Trú Tro', hint: 'Có lợi: rất dài, thưởng lớn' }, en: { name: 'Ash Shelter', hint: 'Good: very long, big reward' }, then: [] },
          ] },
        { len: 2, kind: 'peril',
          vi: { name: 'Thung Lũng Tro', hint: 'Có hại: rất ngắn, bẫy và kẻ đuổi' }, en: { name: 'Ash Valley', hint: 'Harmful: very short, traps and pursuers' },
          then: [
            { len: 3, kind: 'deadly',
              vi: { name: 'Cầu Trên Miệng Lửa', hint: 'Tử: ngắn, thưởng lớn, có cổng hi sinh' }, en: { name: 'Bridge over the Fire', hint: 'Deadly: short, big reward, sacrifice gate' }, then: [] },
            { len: 6, kind: 'deadly',
              vi: { name: 'Hố Dung Nham', hint: 'Tử: dài, thưởng lớn, có cổng hi sinh' }, en: { name: 'Lava Pit', hint: 'Deadly: long, big reward, sacrifice gate' }, then: [] },
          ] },
        { len: 5, kind: 'boon',
          vi: { name: 'Bóng Tối Lùi Lại', hint: 'Có lợi: nghỉ ngơi, đường dài' }, en: { name: 'Shadow Pulls Back', hint: 'Good: rest, long road' },
          then: [
            { len: 2, kind: 'peril',
              vi: { name: 'Khe Nứt Lửa', hint: 'Có hại: ngắn, bẫy' }, en: { name: 'Fire Crack', hint: 'Harmful: short, traps' }, then: [] },
            { len: 5, kind: 'boon',
              vi: { name: 'Đền Tro Cũ', hint: 'Có lợi: đường dài, được thưởng' }, en: { name: 'Old Ash Shrine', hint: 'Good: long road, reward' }, then: [] },
          ] },
      ],
    },
    tail: 'peril doom',
  },
  {
    key: 'coast', biome: 'coast',
    vi: { name: 'Bờ Biển Tàn Tích', text: 'Sóng vỗ vào những con thuyền giấy đã mục, cát trắng lấp kín bến cũ. Đường ven bờ dài và dễ đi, nhưng vách đá phía trước có hang sóng ngầm.' },
    en: { name: 'Ruined Coast', text: 'Waves slap against old paper boats, and white sand has buried the harbour. The shore road is long and easy, but the cliffs ahead hide undertow caves.' },
    tree: {
      len: 3, kind: 'path',
      vi: { name: 'Bãi Đá Đầu Tiên', hint: 'Trước ngã ba đầu tiên' }, en: { name: 'First Shore', hint: 'Before the first fork' },
      then: [
        { len: 8, kind: 'safe',
          vi: { name: 'Lối Ven Biển', hint: '' }, en: { name: 'Shore Road', hint: '' },
          then: [
            { len: 2, kind: 'boon',
              vi: { name: 'Hốc Vỏ Sò', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Shell Cove', hint: 'Good: rest and reward' }, then: [] },
            { len: 5, kind: 'safe',
              vi: { name: 'Bãi Cát Mịn', hint: 'An toàn, ngắn' }, en: { name: 'Sand Bar', hint: 'Safe, short' }, then: [] },
          ] },
        { len: 4, kind: 'peril',
          vi: { name: 'Vách Đá Sóng Dữ', hint: 'Có hại: bẫy và bóng đen' }, en: { name: 'Surf Cliff', hint: 'Harmful: traps and shadows' },
          then: [
            { len: 2, kind: 'deadly',
              vi: { name: 'Hang Sóng Ngầm', hint: 'Tử: ngắn, thưởng lớn, có cổng hi sinh' }, en: { name: 'Undertow Cave', hint: 'Deadly: short, big reward, sacrifice gate' }, then: [] },
            { len: 6, kind: 'peril',
              vi: { name: 'Cầu Gỗ Trôi', hint: 'Có hại: bẫy, thưởng cuối đường' }, en: { name: 'Drift Bridge', hint: 'Harmful: traps, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'path nazgul',
  },
  {
    key: 'jungle', biome: 'jungle',
    vi: { name: 'Rừng Rậm Đá Rêu', text: 'Dây leo buông từ những tán cây dày như mái nhà, và tiếng chim lạ gọi nhau khắp nơi. Đền đá rêu nằm sâu trong rừng, nhưng có một hang rắn tối đen ở ngã ba.' },
    en: { name: 'Mossy Jungle', text: 'Vines hang from canopies as thick as roofs, and strange birds call to each other everywhere. A moss-grown shrine stands deep in the trees, but a dark snake den waits at the fork.' },
    tree: {
      len: 2, kind: 'path',
      vi: { name: 'Cửa Rừng Rậm', hint: 'Trước ngã ba đầu tiên' }, en: { name: 'Jungle Gate', hint: 'Before the first fork' },
      then: [
        { len: 5, kind: 'peril',
          vi: { name: 'Dây Leo Chằng Chịt', hint: 'Có hại: bẫy và bóng đen' }, en: { name: 'Vine Tangle', hint: 'Harmful: traps and shadows' },
          then: [
            { len: 2, kind: 'deadly',
              vi: { name: 'Hang Rắn Đen', hint: 'Tử: ngắn, thưởng lớn, có cổng hi sinh' }, en: { name: 'Black Snake Den', hint: 'Deadly: short, big reward, sacrifice gate' }, then: [] },
            { len: 9, kind: 'boon',
              vi: { name: 'Đền Đá Rêu', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Moss Shrine', hint: 'Good: rest and reward' }, then: [] },
          ] },
        { len: 9, kind: 'safe',
          vi: { name: 'Đường Mòn Xuyên Rừng', hint: '' }, en: { name: 'Canopy Trail', hint: '' }, then: [] },
      ],
    },
    tail: 'path nazgul',
  },
];

// Region catalogue by biome key (board.js picks keys from biomes.js; the same tree is varied by seed).
export const CHAPTER_BY_KEY = Object.fromEntries(CHAPTERS.map((c) => [c.key, c]));

// Generic branch names for the forest layout (board.js takes region-specific names from the trees above first, then these).
// kind -> [{ vi:{name,hint}, en:{name,hint} }]. A loop branch (see board.js) borrows a `safe` or `boon` name and hint on purpose.
const NM = (vn, vh, en, eh) => ({ vi: { name: vn, hint: vh }, en: { name: en, hint: eh } });
export const BRANCH_NAMES = {
  safe: [
    NM('Lối Suối Yên Tĩnh', '', 'Quiet Brook Road', ''), NM('Đường Mòn Ven Đồi', '', 'Hillside Track', ''),
    NM('Con Đường Của Gió', '', "Wind's Own Road", ''), NM('Lối Mòn Bướm Giấy', '', 'Paper Butterfly Trail', ''),
    NM('Bờ Suối Thấp', '', 'Low Brook Bank', ''), NM('Đường Vòng Xa', '', 'Far Bend', ''),
    NM('Lối Cũ Của Người Đưa Thư', '', "Postman's Old Lane", ''), NM('Hành Lang Rêu', '', 'Mossy Walk', ''),
    NM('Đường Cỏ Dài', '', 'Long Grass Way', ''), NM('Lối Đi Sương Sớm', '', 'Morning Mist Path', ''),
  ],
  boon: [
    NM('Vườn Nghỉ Chân', 'Có lợi: nghỉ ngơi, được thưởng', 'Resting Garden', 'Good: rest and reward'),
    NM('Bếp Lửa Bên Đường', 'Có lợi: nghỉ ngơi, được thưởng', 'Roadside Hearth', 'Good: rest and reward'),
    NM('Mái Hiên Dừng Chân', 'Có lợi: nghỉ ngơi', 'Shelter Eaves', 'Good: rest'),
    NM('Hiên Đèn Lồng', 'Có lợi: nghỉ ngơi, được thưởng', 'Lantern Porch', 'Good: rest and reward'),
    NM('Giếng Nước Mát', 'Có lợi: được thưởng', 'Cool Well', 'Good: reward'),
    NM('Quán Nhỏ Cuối Dốc', 'Có lợi: nghỉ ngơi, được thưởng', "Little Inn at the Slope's End", 'Good: rest and reward'),
  ],
  peril: [
    NM('Hẻm Gai', 'Có hại: bẫy và kẻ đuổi', 'Thorn Alley', 'Harmful: traps and pursuers'),
    NM('Đường Tắt Lắm Bẫy', 'Có hại: nhiều bẫy', 'Trapped Shortcut', 'Harmful: many traps'),
    NM('Khe Gió Rít', 'Có hại: bẫy và kẻ đuổi', 'Howling Gap', 'Harmful: traps and pursuers'),
    NM('Bãi Bùn Lầy', 'Có hại: bẫy, thưởng cuối đường', 'Mud Flats', 'Harmful: traps, reward at the end'),
    NM('Lối Sói Giấy', 'Có hại: kẻ đuổi', 'Paper Wolf Run', 'Harmful: pursuers'),
    NM('Dốc Đá Lở', 'Có hại: bẫy và quái', 'Scree Slope', 'Harmful: traps and monsters'),
    NM('Rãnh Tối', 'Có hại: nhiều thử thách', 'Dark Gully', 'Harmful: many trials'),
    NM('Cầu Gỗ Mục', 'Có hại: bẫy, thưởng cuối đường', 'Rotten Plank Bridge', 'Harmful: traps, reward at the end'),
  ],
  deadly: [
    NM('Vực Cắt Giấy', 'Tử: ngắn, thưởng lớn, có cổng hi sinh', 'Papercut Chasm', 'Deadly: short, big reward, sacrifice gate'),
    NM('Hố Bóng Tối', 'Tử: rất ngắn, thưởng lớn, có cổng hi sinh', 'Shadow Pit', 'Deadly: very short, big reward, sacrifice gate'),
    NM('Cầu Treo Mỏng', 'Tử: cầu hẹp, có cổng hi sinh', 'Thin Rope Bridge', 'Deadly: narrow bridge, sacrifice gate'),
    NM('Khe Đá Hẹp', 'Tử: ngắn, thưởng lớn, có cổng hi sinh', 'Narrow Rift', 'Deadly: short, big reward, sacrifice gate'),
    NM('Mép Vực', 'Tử: rất ngắn, có cổng hi sinh', 'Cliff Edge', 'Deadly: very short, sacrifice gate'),
  ],
};

// Danger cards, read when a pawn lands on a trial space (the board's "decoder" shows a sign and a number of steps).
export const DANGER = [
  { sign: 'eye', n: 2, vi: 'Mí mắt trên tháp hé ra một khe. Nó đang tìm ai còn chần chừ.', en: 'An eyelid cracks open on the tower. It is looking for whoever is still dawdling.' },
  { sign: 'rider', n: 2, vi: 'Vó ngựa đen gõ trên đường làng. Nấp sau gốc cây và đừng thở mạnh.', en: 'Black hooves on the village lane. Hide behind the roots and try not to breathe.' },
  { sign: 'web', n: 3, vi: 'Sợi tơ dính như hồ. Càng giãy thì càng siết.', en: 'The thread is sticky as paste. The harder you pull, the tighter it grips.' },
  { sign: 'wolf', n: 1, vi: 'Tiếng hú vọng xuống từ đồi tuyết. Bầy sói giấy đã ngửi thấy bạn.', en: 'A howl drifts down the snowy ridge. The paper wolves have caught your scent.' },
  { sign: 'fire', n: 3, vi: 'Lửa và bóng tối bốc lên dưới cây cầu hẹp. Chỉ một người được qua.', en: 'Fire and shadow rise under the narrow bridge. Only one of you may cross.' },
  { sign: 'storm', n: 1, vi: 'Gió núi xé mép trang. Tuyết rơi nặng như đá.', en: 'Mountain wind tears at the edge of the page. Snow falls heavy as stone.' },
  { sign: 'raven', n: 1, vi: 'Đàn quạ lượn vòng trên đầu. Chúng sẽ kể lại tất cả những gì đã thấy.', en: 'A flock of crows circles overhead. They will tell everything they saw.' },
  { sign: 'tree', n: 2, vi: 'Rễ cây tỉnh dậy và quấn lấy mắt cá chân.', en: 'The roots wake and wind around your ankles.' },
  { sign: 'orc', n: 2, vi: 'Trống trận vang dưới lòng đất, nhịp nào cũng gần hơn.', en: 'War drums sound under the earth, each beat closer than the last.' },
  { sign: 'water', n: 1, vi: 'Mặt hồ phẳng bỗng gợn sóng. Có gì đó dưới nước.', en: 'The still lake ripples. Something moves under the water.' },
  { sign: 'ring', n: 3, vi: 'Chiếc nhẫn giấy nặng dần và thì thầm rằng bạn nên đeo nó vào.', en: 'The paper ring grows heavy and murmurs that you should put it on.' },
  { sign: 'marsh', n: 2, vi: 'Đèn nhỏ dưới đầm lầy đang vẫy gọi. Đừng nhìn lâu.', en: 'Little lamps in the marsh beckon. Do not stare at them.' },
  { sign: 'wraith', n: 3, vi: 'Một lưỡi dao lạnh lóe lên trong bóng tối. Cái lạnh bò tới tận tim.', en: 'A cold blade flashes in the dark, and the chill creeps toward your heart.' },
  { sign: 'troll', n: 2, vi: 'Đất rung. Một gã khổng lồ bằng bìa cứng đứng chắn lối đi.', en: 'The ground shakes. A giant made of cardboard stands across the path.' },
  { sign: 'oliphaunt', n: 1, vi: 'Những ngọn tháp biết đi tiến về phía bạn, mỗi bước một tiếng sấm.', en: 'Walking towers march toward you, each step a roll of thunder.' },
  { sign: 'ash', n: 2, vi: 'Tro phủ kín trời. Nước đã cạn, đường còn dài.', en: 'Ash blots out the sky. The water is gone, and the road is long.' },
];

export const TEXT = {
  vi: {
    intro: 'Trên gác mái có một chiếc hộp gỗ cũ. Bên trong là bàn cờ giấy, một hạt xúc xắc tám mặt và mẩu giấy viết tay: “Đừng bắt đầu nếu không định đi tới cùng.”',
    win: (n) => `${n} thả chiếc nhẫn giấy vào miệng Núi Lửa. Trang sách bùng sáng, gió thổi bay mọi tấm bìa, và cả nhóm lại thấy mình ngồi quanh bàn học.`,
    lose: 'Mười vết mực đã lấp kín Lưới Bóng Tối. Con Mắt thấy cả nhóm, và cuốn sách khép lại. Chiếc hộp lại nằm im trên gác mái, đợi người chơi kế tiếp.',
    loopTitle: 'Con đường tự cuộn lại',
    loop: (n) => `${n} đi mãi theo con đường dài. Đến chỗ mép giấy cong lên, một gốc cây quen thuộc hiện ra: con đường đã tự gấp lại và đặt ${n} xuống nơi mình từng đứng. Quãng đường vừa đi thành công cốc.`,
  },
  en: {
    intro: 'In the attic sits an old wooden box. Inside: a paper board, an eight-sided die, and a note in handwriting: "Do not begin unless you mean to finish."',
    win: (n) => `${n} drops the paper ring into the mouth of the Fire Mountain. The page flares, the wind scatters every card, and the group finds itself back at the desk.`,
    lose: 'Ten ink marks fill the Shadow Grid. The Eye has found the whole group, and the book snaps shut. The box goes back to sleep in the attic, waiting for the next players.',
    loopTitle: 'The road folds back',
    loop: (n) => `${n} follows the long road until the paper edge curls up and a familiar tree stump appears: the road has folded itself back and set ${n} down where they once stood. All that way was for nothing.`,
  },
};
