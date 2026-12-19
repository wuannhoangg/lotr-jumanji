// The journey: 12 regions, each one a decision tree (see docs/DESIGN-V8C.md and board.js).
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
    vi: { name: 'Đồi Xanh', text: 'Những ngọn đồi giấy gối lên nhau dưới nắng sớm. Xa xa, vài ô cửa tròn và một làn khói bếp lững lờ, như thể trên đời chưa từng có chuyện gì đáng lo.' },
    en: { name: 'Green Hills', text: 'Paper hills roll away under the early sun. Far off, round doors and chimney smoke.' },
    tree: {
      len: 2, kind: 'path', types: 'start path',
      vi: { name: 'Lối Làng', hint: 'Khởi hành' }, en: { name: 'Village Lane', hint: 'Setting out' },
      then: [
        { len: 6, kind: 'safe',
          vi: { name: 'Đường Lớn Đồi Xanh', hint: '' }, en: { name: 'Great Hill Road', hint: '' }, then: [] },
        { len: 7, kind: 'boon',
          vi: { name: 'Cánh Đồng Cỏ Mềm', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Soft Meadow', hint: 'Helpful: rest and reward' },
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
    vi: { name: 'Rừng Già', text: 'Cổ thụ bìa nâu sẫm đứng san sát như một bức tường, và rễ của chúng, xưa nay vẫn thế, chẳng ưa gì kẻ lạ mặt.' },
    en: { name: 'Old Forest', text: 'Ancient trees of dark brown card grow shoulder to shoulder into walls, and their roots distrust strangers.' },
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
              vi: { name: 'Quán Trọ Bree', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Bree Inn', hint: 'Helpful: rest and reward' }, then: [] },
          ] },
        { len: 3, kind: 'peril',
          vi: { name: 'Rễ Già Quấn Chân', hint: 'Có hại: bẫy và bóng đen' }, en: { name: 'Tangled Roots', hint: 'Harmful: traps and dark shapes' },
          then: [
            { len: 4, kind: 'deadly',
              vi: { name: 'Hốc Cây Chết', hint: 'Tử Địa: ngắn, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Dead Hollow', hint: 'Deadly: short, big reward, Sacrifice Gate' }, then: [] },
            { len: 2, kind: 'peril',
              vi: { name: 'Bụi Gai Đen', hint: 'Có hại: bẫy, thưởng cuối đường' }, en: { name: 'Black Bramble', hint: 'Harmful: traps, reward at the end' }, then: [] },
          ] },
        { len: 4, kind: 'boon',
          vi: { name: 'Lối Hoa Dại', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Wildflower Way', hint: 'Helpful: rest and reward' }, then: [] },
      ],
    },
    tail: 'path nazgul',
  },
  {
    key: 'windpeak', biome: 'windpeak',
    vi: { name: 'Đỉnh Gió', text: 'Gió lật từng trang trên sườn núi trơ trụi. Vòm đá cũ nghiêng mình vào mây, lặng lẽ như đã đứng đó từ thuở xa xưa.' },
    en: { name: 'Windward Peaks', text: 'Wind flips pages on the bare slopes, and old stone arches lean into the cloud.' },
    tree: {
      len: 3, kind: 'path',
      vi: { name: 'Sườn Đỉnh Gió', hint: 'Trước ngã ba' }, en: { name: 'Windward Slope', hint: 'Before the fork' },
      then: [
        { len: 6, kind: 'safe',
          vi: { name: 'Sườn Đồi Phía Bắc', hint: '' }, en: { name: 'North Slope', hint: '' },
          then: [
            { len: 5, kind: 'safe',
              vi: { name: 'Thung Lũng Rivendell', hint: '' }, en: { name: 'Rivendell Valley', hint: '' }, then: [] },
            { len: 3, kind: 'boon',
              vi: { name: 'Vườn Đá Cổ', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Old Stone Garden', hint: 'Helpful: rest and reward' }, then: [] },
          ] },
        { len: 2, kind: 'peril',
          vi: { name: 'Vách Gió Rít', hint: 'Có hại: bẫy và kẻ đuổi' }, en: { name: 'Howling Ridge', hint: 'Harmful: traps and pursuers' },
          then: [
            { len: 3, kind: 'deadly',
              vi: { name: 'Vách Đá Dựng Đứng', hint: 'Tử Địa: rất ngắn, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Sheer Cliff', hint: 'Deadly: short, big reward, Sacrifice Gate' }, then: [] },
            { len: 7, kind: 'peril',
              vi: { name: 'Đỉnh Gió Trơ Trụi', hint: 'Có hại: nhiều bẫy, thưởng cuối đường' }, en: { name: 'Bare Crest', hint: 'Harmful: many traps, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'haven path',
  },
  {
    key: 'mine', biome: 'mine',
    vi: { name: 'Mỏ Hầm Sâu', text: 'Tuyết giấy lấp kín đèo, cả đoàn đành chui xuống lòng đất. Tinh thể phát sáng soi từng vòm hang, và tiếng bước chân cứ vọng mãi, vọng mãi, như có ai đi theo sau.' },
    en: { name: 'Deep Mines', text: 'Paper snow shuts the pass, so the group goes underground. Glowing crystals light each vault, and footsteps echo long.' },
    tree: {
      len: 2, kind: 'path',
      vi: { name: 'Cửa Hầm', hint: 'Trước ngã ba' }, en: { name: 'Mine Mouth', hint: 'Before the fork' },
      then: [
        { len: 6, kind: 'boon',
          vi: { name: 'Kho Bạc Lùn Bỏ Hoang', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Abandoned Treasury', hint: 'Helpful: rest and reward' },
          then: [
            { len: 5, kind: 'safe',
              vi: { name: 'Hầm Đá Lối Chính', hint: '' }, en: { name: 'Main Gallery', hint: '' }, then: [] },
            { len: 2, kind: 'boon',
              vi: { name: 'Suối Tinh Thể', hint: 'Có lợi: ngắn, được thưởng' }, en: { name: 'Crystal Spring', hint: 'Helpful: short, reward' }, then: [] },
          ] },
        { len: 4, kind: 'peril',
          vi: { name: 'Hành Lang Tiếng Vọng', hint: 'Có hại: tiếng vọng và bẫy' }, en: { name: 'Echo Hall', hint: 'Harmful: echoes and traps' },
          then: [
            { len: 3, kind: 'deadly',
              vi: { name: 'Cầu Khazad-dûm', hint: 'Tử Địa: cầu hẹp, rất nguy hiểm, có Cổng Hi Sinh' }, en: { name: 'Khazad-dûm Bridge', hint: 'Deadly: narrow bridge, Sacrifice Gate' }, then: [] },
            { len: 5, kind: 'peril',
              vi: { name: 'Hẻm Vực Sâu', hint: 'Có hại: bẫy và quái, thưởng cuối đường' }, en: { name: 'Deep Rift', hint: 'Harmful: traps and monsters, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'trial path',
  },
  {
    key: 'goldriver', biome: 'goldriver',
    vi: { name: 'Rừng Vàng', text: 'Thân cây bạc, tán lá vàng, và ở nơi này bóng tối phải lùi lại một bước. Một dòng sông giấy trong vắt chia khu rừng làm đôi.' },
    en: { name: 'Golden Woods', text: 'Silver trunks and golden leaves push the dark back a little. A clear paper river splits the wood in two.' },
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
              vi: { name: 'Vườn Vàng', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Golden Grove', hint: 'Helpful: rest and reward' }, then: [] },
          ] },
        { len: 2, kind: 'boon',
          vi: { name: 'Bến Thuyền Lá', hint: 'Có lợi: nghỉ ngơi' }, en: { name: 'Leaf Landing', hint: 'Helpful: rest' },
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
    vi: { name: 'Đảo Trời', text: 'Những hòn đảo giấy lơ lửng giữa trời, níu lấy nhau bằng những chiếc cầu dây mảnh như sợi chỉ.' },
    en: { name: 'Sky Isles', text: 'Paper islands float among the clouds, linked by rope bridges.' },
    tree: {
      len: 2, kind: 'path',
      vi: { name: 'Mép Đảo Đầu', hint: 'Trước ngã ba' }, en: { name: 'First Isle Edge', hint: 'Before the fork' },
      then: [
        { len: 7, kind: 'safe',
          vi: { name: 'Cầu Dây Dài', hint: '' }, en: { name: 'Long Rope Bridge', hint: '' },
          then: [
            { len: 5, kind: 'safe',
              vi: { name: 'Đảo Mây Cao', hint: '' }, en: { name: 'High Cloud Isle', hint: '' }, then: [] },
            { len: 2, kind: 'boon',
              vi: { name: 'Đảo Nghỉ Chân', hint: 'Có lợi: ngắn, được thưởng' }, en: { name: 'Rest Isle', hint: 'Helpful: short, reward' }, then: [] },
          ] },
        { len: 3, kind: 'peril',
          vi: { name: 'Đảo Cây Giấy', hint: 'Có hại: cây cối và bẫy' }, en: { name: 'Paper Tree Isle', hint: 'Harmful: trees and traps' },
          then: [
            { len: 3, kind: 'deadly',
              vi: { name: 'Khe Mây Mưa', hint: 'Tử Địa: ngắn, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Rain Cloud Gap', hint: 'Deadly: short, big reward, Sacrifice Gate' }, then: [] },
            { len: 5, kind: 'peril',
              vi: { name: 'Đảo Trống Gió', hint: 'Có hại: bẫy và kẻ đuổi' }, en: { name: 'Wind Drum Isle', hint: 'Harmful: traps and pursuers' }, then: [] },
          ] },
        { len: 6, kind: 'boon',
          vi: { name: 'Lối Ven Mây', hint: 'Có lợi: nghỉ ngơi, đường dài' }, en: { name: 'Cloudside Way', hint: 'Helpful: rest, long road' }, then: [] },
      ],
    },
    tail: 'path trial',
  },
  {
    key: 'fen', biome: 'fen',
    vi: { name: 'Đầm Lầy Sương', text: 'Sương giấy dâng quá đầu gối. Trên mặt nước đen, những đốm sáng nhỏ lửng lơ, chập chờn như mời gọi.' },
    en: { name: 'Misty Marsh', text: 'Paper mist reaches your knees. Little lights hang over black water.' },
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
              vi: { name: 'Lều Người Dẫn Đường', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Guide Tent', hint: 'Helpful: rest and reward' }, then: [] },
          ] },
        { len: 2, kind: 'peril',
          vi: { name: 'Lối Đèn Dụ', hint: 'Có hại: bẫy lầy và kẻ đuổi' }, en: { name: 'Luring Lights', hint: 'Harmful: mire traps and pursuers' },
          then: [
            { len: 4, kind: 'deadly',
              vi: { name: 'Hố Lầy Sâu', hint: 'Tử Địa: ngắn, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Deep Mire', hint: 'Deadly: short, big reward, Sacrifice Gate' }, then: [] },
            { len: 7, kind: 'peril',
              vi: { name: 'Đầm Lầy Chết', hint: 'Có hại: rất nhiều bẫy, thưởng cuối đường' }, en: { name: 'Dead Marsh', hint: 'Harmful: many traps, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'trap path',
  },
  {
    key: 'glass', biome: 'glass',
    vi: { name: 'Sa Mạc Thủy Tinh', text: 'Cát trắng lấp lánh những mảnh thủy tinh giấy. Mỗi bước chân lại kêu răng rắc, như ai đang giở một trang sách đã khô giòn.' },
    en: { name: 'Glass Desert', text: 'White sand glints with shards of paper glass. Every step crackles like a dry page.' },
    tree: {
      len: 2, kind: 'path',
      vi: { name: 'Rìa Cát Trắng', hint: 'Trước ngã ba' }, en: { name: 'White Sand Rim', hint: 'Before the fork' },
      then: [
        { len: 4, kind: 'boon',
          vi: { name: 'Ốc Đảo Kính', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Glass Oasis', hint: 'Helpful: rest and reward' },
          then: [
            { len: 5, kind: 'safe',
              vi: { name: 'Đường Kính Vỡ', hint: '' }, en: { name: 'Broken Glass Road', hint: '' }, then: [] },
            { len: 8, kind: 'boon',
              vi: { name: 'Thư Viện Kính', hint: 'Có lợi: rất dài, thưởng lớn' }, en: { name: 'Glass Library', hint: 'Helpful: very long, big reward' }, then: [] },
          ] },
        { len: 3, kind: 'peril',
          vi: { name: 'Hẻm Kính Xoáy', hint: 'Có hại: tia sáng và bẫy' }, en: { name: 'Mirror Gully', hint: 'Harmful: beams and traps' },
          then: [
            { len: 4, kind: 'deadly',
              vi: { name: 'Giếng Kính Sâu', hint: 'Tử Địa: ngắn, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Deep Glass Well', hint: 'Deadly: short, big reward, Sacrifice Gate' }, then: [] },
            { len: 7, kind: 'peril',
              vi: { name: 'Bão Cát Kính', hint: 'Có hại: bão và kẻ đuổi' }, en: { name: 'Glass Sandstorm', hint: 'Harmful: storm and pursuers' }, then: [] },
          ] },
      ],
    },
    tail: 'peril path',
  },
  {
    key: 'ice', biome: 'ice',
    vi: { name: 'Núi Tuyết', text: 'Tuyết rơi nặng như đá trên những rặng núi trắng. Hơi thở vừa ra khỏi miệng đã đông lại thành sương giấy.' },
    en: { name: 'Snowbound Peaks', text: 'Snow falls heavy as stone on white ridges, and breath freezes into paper frost.' },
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
              vi: { name: 'Lều Sưởi Ấm', hint: 'Có lợi: ngắn, nghỉ ngơi' }, en: { name: 'Warm Tent', hint: 'Helpful: short, rest' }, then: [] },
          ] },
        { len: 3, kind: 'peril',
          vi: { name: 'Vết Trượt Băng', hint: 'Có hại: bẫy và bóng đen' }, en: { name: 'Ice Slide', hint: 'Harmful: traps and dark shapes' },
          then: [
            { len: 6, kind: 'deadly',
              vi: { name: 'Hang Băng Đen', hint: 'Tử Địa: dài, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Black Ice Cave', hint: 'Deadly: long, big reward, Sacrifice Gate' }, then: [] },
            { len: 4, kind: 'peril',
              vi: { name: 'Hẻm Tuyết Lở', hint: 'Có hại: bẫy, thưởng cuối đường' }, en: { name: 'Avalanche Cut', hint: 'Harmful: traps, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'path nazgul',
  },
  {
    key: 'volcano', biome: 'volcano',
    vi: { name: 'Núi Lửa', text: 'Mép giấy cháy sém, tro rơi như tuyết đen, và dưới chân, ngọn núi gầm gừ như một con thú vừa bị đánh thức.' },
    en: { name: 'Fire Mountain', text: 'Paper scorches at the edges, ash falls like black snow, and the mountain growls underfoot.' },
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
              vi: { name: 'Hầm Trú Tro', hint: 'Có lợi: rất dài, thưởng lớn' }, en: { name: 'Ash Shelter', hint: 'Helpful: very long, big reward' }, then: [] },
          ] },
        { len: 2, kind: 'peril',
          vi: { name: 'Thung Lũng Tro', hint: 'Có hại: rất ngắn, bẫy và kẻ đuổi' }, en: { name: 'Ash Valley', hint: 'Harmful: very short, traps and pursuers' },
          then: [
            { len: 3, kind: 'deadly',
              vi: { name: 'Cầu Trên Miệng Lửa', hint: 'Tử Địa: ngắn, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Bridge over the Fire', hint: 'Deadly: short, big reward, Sacrifice Gate' }, then: [] },
            { len: 6, kind: 'deadly',
              vi: { name: 'Hố Dung Nham', hint: 'Tử Địa: dài, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Lava Pit', hint: 'Deadly: long, big reward, Sacrifice Gate' }, then: [] },
          ] },
        { len: 5, kind: 'boon',
          vi: { name: 'Bóng Tối Lùi Lại', hint: 'Có lợi: nghỉ ngơi, đường dài' }, en: { name: 'Shadow Pulls Back', hint: 'Helpful: rest, long road' },
          then: [
            { len: 2, kind: 'peril',
              vi: { name: 'Khe Nứt Lửa', hint: 'Có hại: ngắn, bẫy' }, en: { name: 'Fire Crack', hint: 'Harmful: short, traps' }, then: [] },
            { len: 5, kind: 'boon',
              vi: { name: 'Đền Tro Cũ', hint: 'Có lợi: đường dài, được thưởng' }, en: { name: 'Old Ash Shrine', hint: 'Helpful: long road, reward' }, then: [] },
          ] },
      ],
    },
    tail: 'peril doom',
  },
  {
    key: 'coast', biome: 'coast',
    vi: { name: 'Bờ Biển Tàn Tích', text: 'Sóng vỗ vào những con thuyền giấy đã mục, và cát trắng đã lấp kín bến cũ tự bao giờ.' },
    en: { name: 'Ruined Coast', text: 'Waves slap against old paper boats, and white sand has buried the harbor.' },
    tree: {
      len: 3, kind: 'path',
      vi: { name: 'Bãi Đá Đầu Tiên', hint: 'Trước ngã ba đầu tiên' }, en: { name: 'First Shore', hint: 'Before the first fork' },
      then: [
        { len: 8, kind: 'safe',
          vi: { name: 'Lối Ven Biển', hint: '' }, en: { name: 'Shore Road', hint: '' },
          then: [
            { len: 2, kind: 'boon',
              vi: { name: 'Hốc Vỏ Sò', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Shell Cove', hint: 'Helpful: rest and reward' }, then: [] },
            { len: 5, kind: 'safe',
              vi: { name: 'Bãi Cát Mịn', hint: 'An toàn, ngắn' }, en: { name: 'Sand Bar', hint: 'Safe, short' }, then: [] },
          ] },
        { len: 4, kind: 'peril',
          vi: { name: 'Vách Đá Sóng Dữ', hint: 'Có hại: bẫy và bóng đen' }, en: { name: 'Surf Cliff', hint: 'Harmful: traps and dark shapes' },
          then: [
            { len: 2, kind: 'deadly',
              vi: { name: 'Hang Sóng Ngầm', hint: 'Tử Địa: ngắn, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Undertow Cave', hint: 'Deadly: short, big reward, Sacrifice Gate' }, then: [] },
            { len: 6, kind: 'peril',
              vi: { name: 'Cầu Gỗ Trôi', hint: 'Có hại: bẫy, thưởng cuối đường' }, en: { name: 'Drift Bridge', hint: 'Harmful: traps, reward at the end' }, then: [] },
          ] },
      ],
    },
    tail: 'path nazgul',
  },
  {
    key: 'jungle', biome: 'jungle',
    vi: { name: 'Rừng Rậm Đá Rêu', text: 'Dây leo buông xuống từ những tán cây dày như mái nhà. Khắp nơi, tiếng chim lạ gọi nhau, chẳng rõ là chào đón hay báo động.' },
    en: { name: 'Mossy Jungle', text: 'Vines hang from canopies as thick as roofs, and strange birds call to each other everywhere.' },
    tree: {
      len: 2, kind: 'path',
      vi: { name: 'Cửa Rừng Rậm', hint: 'Trước ngã ba đầu tiên' }, en: { name: 'Jungle Gate', hint: 'Before the first fork' },
      then: [
        { len: 5, kind: 'peril',
          vi: { name: 'Dây Leo Chằng Chịt', hint: 'Có hại: bẫy và bóng đen' }, en: { name: 'Vine Tangle', hint: 'Harmful: traps and dark shapes' },
          then: [
            { len: 2, kind: 'deadly',
              vi: { name: 'Hang Rắn Đen', hint: 'Tử Địa: ngắn, thưởng lớn, có Cổng Hi Sinh' }, en: { name: 'Black Snake Den', hint: 'Deadly: short, big reward, Sacrifice Gate' }, then: [] },
            { len: 9, kind: 'boon',
              vi: { name: 'Đền Đá Rêu', hint: 'Có lợi: nghỉ ngơi, được thưởng' }, en: { name: 'Moss Shrine', hint: 'Helpful: rest and reward' }, then: [] },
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
    NM('Vườn Nghỉ Chân', 'Có lợi: nghỉ ngơi, được thưởng', 'Resting Garden', 'Helpful: rest and reward'),
    NM('Bếp Lửa Bên Đường', 'Có lợi: nghỉ ngơi, được thưởng', 'Roadside Hearth', 'Helpful: rest and reward'),
    NM('Mái Hiên Dừng Chân', 'Có lợi: nghỉ ngơi', 'Rest Eaves', 'Helpful: rest'),
    NM('Hiên Đèn Lồng', 'Có lợi: nghỉ ngơi, được thưởng', 'Lantern Porch', 'Helpful: rest and reward'),
    NM('Giếng Nước Mát', 'Có lợi: được thưởng', 'Cool Well', 'Helpful: reward'),
    NM('Quán Nhỏ Cuối Dốc', 'Có lợi: nghỉ ngơi, được thưởng', "Inn at Slope's End", 'Helpful: rest and reward'),
  ],
  peril: [
    NM('Hẻm Gai', 'Có hại: bẫy và kẻ đuổi', 'Thorn Alley', 'Harmful: traps and pursuers'),
    NM('Đường Tắt Lắm Bẫy', 'Có hại: nhiều bẫy', 'Trapped Shortcut', 'Harmful: many traps'),
    NM('Khe Gió Rít', 'Có hại: bẫy và kẻ đuổi', 'Howling Gap', 'Harmful: traps and pursuers'),
    NM('Bãi Bùn Lầy', 'Có hại: bẫy, thưởng cuối đường', 'Mud Flats', 'Harmful: traps, reward at the end'),
    NM('Lối Sói Giấy', 'Có hại: kẻ đuổi', 'Paper Wolf Run', 'Harmful: pursuers'),
    NM('Dốc Đá Lở', 'Có hại: bẫy và quái', 'Scree Slope', 'Harmful: traps and monsters'),
    NM('Rãnh Tối', 'Có hại: nhiều thử thách', 'Dark Gully', 'Harmful: many dangers'),
    NM('Cầu Gỗ Mục', 'Có hại: bẫy, thưởng cuối đường', 'Rotten Plank Bridge', 'Harmful: traps, reward at the end'),
  ],
  deadly: [
    NM('Vực Cắt Giấy', 'Tử Địa: ngắn, thưởng lớn, có Cổng Hi Sinh', 'Papercut Chasm', 'Deadly: short, big reward, Sacrifice Gate'),
    NM('Hố Bóng Tối', 'Tử Địa: rất ngắn, thưởng lớn, có Cổng Hi Sinh', 'Shadow Pit', 'Deadly: very short, big reward, Sacrifice Gate'),
    NM('Cầu Treo Mỏng', 'Tử Địa: cầu hẹp, có Cổng Hi Sinh', 'Thin Rope Bridge', 'Deadly: narrow bridge, Sacrifice Gate'),
    NM('Khe Đá Hẹp', 'Tử Địa: ngắn, thưởng lớn, có Cổng Hi Sinh', 'Narrow Rift', 'Deadly: short, big reward, Sacrifice Gate'),
    NM('Mép Vực', 'Tử Địa: rất ngắn, có Cổng Hi Sinh', 'Cliff Edge', 'Deadly: very short, Sacrifice Gate'),
  ],
};

// Danger cards, read when a pawn lands on a trial space (the board's "decoder" shows a sign and a number of steps).
export const DANGER = [
  { sign: 'eye', n: 2, vi: 'Trên ngọn tháp, một mí mắt hé mở, dò tìm kẻ nào còn chần chừ.', en: 'An eyelid cracks open on the tower, looking for whoever dawdles.' },
  { sign: 'rider', n: 2, vi: 'Tiếng vó ngựa đen gõ dọc đường làng. Ai nấy nép sau gốc cây, nín thở.', en: 'Black hooves knock on the lane; everyone holds their breath behind the roots.' },
  { sign: 'web', n: 3, vi: 'Tơ nhện dính như hồ, càng vùng vẫy lại càng siết chặt.', en: 'Sticky as paste, the thread tightens the harder you pull.' },
  { sign: 'wolf', n: 1, vi: 'Tiếng hú vọng xuống từ đồi tuyết. Bầy sói giấy đã đánh hơi thấy bạn.', en: 'A howl drifts down the snowy ridge; the paper wolves have your scent.' },
  { sign: 'fire', n: 3, vi: 'Dưới chân cây cầu hẹp, lửa và bóng tối cùng cuộn lên.', en: 'Fire and shadow rise under the narrow bridge.' },
  { sign: 'storm', n: 1, vi: 'Gió núi xé toạc mép trang, tuyết quất vào mặt rát như roi.', en: 'Mountain wind tears at the page edge and flings snow in your face.' },
  { sign: 'raven', n: 1, vi: 'Đàn quạ lượn vòng trên đầu. Chẳng điều gì thoát khỏi mắt chúng.', en: 'Crows circle overhead, seeing everything.' },
  { sign: 'tree', n: 2, vi: 'Rễ cây thức giấc và quấn chặt lấy cổ chân.', en: 'The roots wake and wind around your ankles.' },
  { sign: 'orc', n: 2, vi: 'Dưới lòng đất, trống trận dồn từng hồi. Mỗi nhịp lại gần thêm một chút.', en: 'War drums sound under the earth, each beat closer than the last.' },
  { sign: 'water', n: 1, vi: 'Mặt hồ đang phẳng lặng bỗng gợn sóng. Có thứ gì đó đang cựa mình dưới nước.', en: 'The still lake ripples; something moves below.' },
  { sign: 'ring', n: 3, vi: 'Chiếc nhẫn giấy mỗi lúc một nặng thêm, và nó thì thầm rằng bạn nên đeo nó vào, chỉ một lát thôi.', en: 'The paper ring grows heavy and murmurs that you should put it on.' },
  { sign: 'marsh', n: 2, vi: 'Dưới đầm lầy, những ngọn đèn nhỏ vẫy gọi. Đừng nhìn chúng lâu.', en: 'Little lamps in the marsh beckon; do not stare.' },
  { sign: 'wraith', n: 3, vi: 'Một lưỡi dao lóe lên trong bóng tối, và cái lạnh cứ thế bò dần tới tim.', en: 'A cold blade flashes in the dark; the chill creeps to your heart.' },
  { sign: 'troll', n: 2, vi: 'Mặt đất rung chuyển. Một gã khổng lồ bằng bìa cứng sừng sững chắn ngang lối đi.', en: 'The ground shakes; a cardboard giant stands across the path.' },
  { sign: 'oliphaunt', n: 1, vi: 'Những ngọn tháp biết đi đang tiến về phía bạn, mỗi bước chân là một tiếng sấm.', en: 'Walking towers march toward you, each step a roll of thunder.' },
  { sign: 'ash', n: 2, vi: 'Tro phủ kín trời, nước đã cạn, mà đường thì vẫn còn dài.', en: 'Ash blots out the sky; the water is gone and the road is long.' },
];

export const TEXT = {
  vi: {
    intro: 'Trên gác mái có một chiếc hộp gỗ cũ phủ bụi. Bên trong là một bàn cờ giấy, kèm mẩu giấy viết tay nét chữ run run: “Chớ bắt đầu, nếu không định đi tới cùng.”',
    win: (n) => `${n} thả chiếc nhẫn giấy vào miệng Núi Lửa. Trang sách bùng sáng, gió cuốn bay hết thảy những tấm bìa, và khi mọi thứ lặng đi, cả đoàn thấy mình lại ngồi quanh chiếc bàn học như chưa từng rời đi.`,
    lose: 'Mười vết mực đã lấp kín Lưới Bóng Tối. Nguyệt Nhãn nhìn thấu cả đoàn. Cuốn sách khép lại, và chiếc hộp lại nằm im trên gác mái, chờ những kẻ tò mò tiếp theo.',
    loopTitle: 'Con đường tự cuộn lại',
    loop: (n) => `Mép giấy cong lên, và một gốc cây quen thuộc hiện ra: ${n} đã quay về đúng chỗ cũ. Bao nhiêu bước đường vừa qua, rốt cuộc chẳng đi đến đâu.`,
  },
  en: {
    intro: 'In the attic sits an old wooden box with a paper board and a handwritten note: “Do not begin unless you mean to finish.”',
    win: (n) => `${n} drops the paper ring into the mouth of Fire Mountain. The page flares, the wind scatters every card, and the group finds itself back at the desk.`,
    lose: 'Ten ink marks fill the Shadow Grid. The Eye has found the whole group; the book snaps shut and the box waits for the next players.',
    loopTitle: 'The road folds back',
    loop: (n) => `The paper edge curls up and a familiar stump appears: ${n} stands where they stood before. All that way was for nothing.`,
  },
};
