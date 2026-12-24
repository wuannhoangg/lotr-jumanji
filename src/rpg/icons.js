const NS = 'http://www.w3.org/2000/svg';
const PAPER = '#f8efdc';
const RARITY_KEYS = ['common', 'fine', 'rare', 'epic', 'legendary', 'mystic'];

export const SHAPES = [
  'sword', 'greatsword', 'dagger', 'axe', 'greataxe', 'hammer', 'spear', 'bow',
  'crossbow', 'staff', 'wand', 'tome', 'bell', 'whip', 'fan', 'claw',
  'shield_round', 'shield_tower', 'shield_small', 'lantern',
  'hat_cloth', 'cap_leather', 'helm_iron',
  'robe', 'armor_leather', 'armor_plate',
  'gloves', 'gauntlets', 'boots_soft', 'boots_iron',
  'cloak_short', 'cloak_long',
  'ring_plain', 'ring_gem', 'ring_band',
  'amulet_round', 'amulet_drop', 'amulet_charm',
  'chalice', 'relic_lamp', 'hourglass', 'feather', 'relic_bell', 'orb', 'key',
  'scroll', 'crown_shard', 'snowflake', 'seed', 'mirror', 'relic_horn', 'relic_star',
  'lamp_oil', 'cake', 'charm_clover', 'flask', 'glue_bottle', 'dew_leaf',
];

export const RARITY_COLORS = {
  common: { color: '#8a5a34', glow: '#c28a52' },
  fine: { color: '#7d8a96', glow: '#b4c0cb' },
  rare: { color: '#3f78b5', glow: '#7db4e8' },
  epic: { color: '#7a4fc2', glow: '#b28cf0' },
  legendary: { color: '#c8921a', glow: '#f5cf5a' },
  mystic: { color: '#c2336e', glow: '#ff7fb0' },
};

const MATERIALS = [
  ['#8a5a34', '#c28a52'],
  ['#7d8a96', '#b4c0cb'],
  ['#3f78b5', '#7db4e8'],
  ['#7a4fc2', '#b28cf0'],
  ['#c8921a', '#f5cf5a'],
  ['#c2336e', '#ff7fb0'],
];
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const h = (n) => Math.round(n * 100) / 100;
const pointString = (points) => points.map(([x, y]) => `${h(x)},${h(y)}`).join(' ');
const polygon = (points, fill, extra = '') =>
  `<polygon points="${pointString(points)}" fill="${fill}"${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
const strokePath = (d, color, width = 1, opacity = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;
const circle = (cx, cy, r, fill, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${extra}/>`;
const edge = ` stroke="${PAPER}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;

function tint(hex, amount) {
  const channels = hex.match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16));
  return `#${channels.map((channel) =>
    clamp(Math.round(channel * (1 + amount)), 0, 255).toString(16).padStart(2, '0')).join('')}`;
}

function splitPolygon(points, side, axis) {
  const value = ([x, y]) => axis === 'diagonal' ? x + y - 64 : x - 32;
  const result = [];
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const av = value(a) * side;
    const bv = value(b) * side;
    if (av <= 0) result.push(a);
    if ((av < 0 && bv > 0) || (av > 0 && bv < 0)) {
      const t = av / (av - bv);
      result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return result;
}

function foldPoly(points, axis, light, dark) {
  const halves = [splitPolygon(points, -1, axis), splitPolygon(points, 1, axis)]
    .filter((half) => half.length >= 3);
  const seam = axis === 'diagonal' ? 'M8 56 L56 8' : 'M32 7 L32 57';
  return halves.map((half, index) => polygon(half, index ? dark : light, edge)).join('') +
    strokePath(seam, tint(dark, -.18), .8, .58);
}

function solid(points, fill, extra = edge) {
  return polygon(points, fill, extra);
}

function accentGem(cx, cy, radius, c) {
  const r = radius;
  const pts = [
    [cx - r, cy - r * .34], [cx - r * .52, cy - r], [cx + r * .52, cy - r],
    [cx + r, cy - r * .34], [cx + r * .72, cy + r * .66], [cx, cy + r],
    [cx - r * .72, cy + r * .66],
  ];
  return polygon(pts, c.accent, edge) +
    polygon([[cx - r, cy - r * .34], [cx - r * .52, cy - r], [cx, cy], [cx - r * .72, cy + r * .66]], c.accentLight, ' opacity=".9"') +
    polygon([[cx, cy], [cx + r, cy - r * .34], [cx + r * .72, cy + r * .66], [cx, cy + r]], c.accentDark, ' opacity=".8"') +
    strokePath(`M${h(cx - r * .52)} ${h(cy - r)} L${cx} ${cy} L${h(cx + r * .52)} ${h(cy - r)}`, PAPER, .7, .8);
}

function diagonalPoint(t, across = 0, along = 0) {
  return [14 + 36 * t + (across + along) * .707, 50 - 36 * t + (across - along) * .707];
}

function diagonalBar(t0, t1, width) {
  return [diagonalPoint(t0, -width / 2), diagonalPoint(t1, -width / 2),
    diagonalPoint(t1, width / 2), diagonalPoint(t0, width / 2)];
}

function diagonalBlade(t0, t1, width, c, curve = 0) {
  const stations = [[0, .58], [.18, .83], [.48, 1], [.72, .82], [.9, .48], [1, 0]];
  const side = (sign) => stations.map(([progress, factor]) =>
    diagonalPoint(t0 + (t1 - t0) * progress,
      curve * Math.sin(progress * Math.PI) + sign * width * factor / 2));
  const points = [...side(-1), ...side(1).reverse()];
  return foldPoly(points, 'diagonal', c.base, c.fold) +
    strokePath(`M${diagonalPoint(t0 + .07 * (t1 - t0)).join(' ')} L${diagonalPoint(t1 - .04 * (t1 - t0)).join(' ')}`,
      c.materialLight, 1.15, .95) +
    strokePath(`M${diagonalPoint(t0 + .1 * (t1 - t0), -1.5).join(' ')} L${diagonalPoint(t1 - .18 * (t1 - t0), -1.5).join(' ')}`,
      c.fold, .9, .8);
}

function crossguard(t, span, thickness, c, winged = false) {
  const shape = winged
    ? [[-span / 2, 0], [-span * .34, -thickness / 2], [-span * .18, -thickness / 2],
      [0, -thickness], [span * .18, -thickness / 2], [span * .34, -thickness / 2],
      [span / 2, 0], [span * .34, thickness / 2], [span * .18, thickness / 2],
      [0, thickness], [-span * .18, thickness / 2], [-span * .34, thickness / 2]]
    : [[-span / 2, -thickness / 2], [span / 2, -thickness / 2],
      [span / 2, thickness / 2], [-span / 2, thickness / 2]];
  return foldPoly(shape.map(([across, along]) => diagonalPoint(t, across, along)),
    'diagonal', c.accent, c.accentDark);
}

function axialBox(t, length, width) {
  return [
    diagonalPoint(t, -width / 2, -length / 2),
    diagonalPoint(t, width / 2, -length / 2),
    diagonalPoint(t, width / 2, length / 2),
    diagonalPoint(t, -width / 2, length / 2),
  ];
}

function grip(t0, t1, width, c) {
  const wraps = [];
  for (let t = t0 + .055; t < t1; t += .09) {
    wraps.push(strokePath(`M${diagonalPoint(t, -width * .43).join(' ')} L${diagonalPoint(t, width * .43).join(' ')}`,
      c.materialLight, 1.1, .9));
  }
  return foldPoly(diagonalBar(t0, t1, width), 'diagonal', c.accent, c.accentDark) + wraps.join('');
}

function pommel(c, radius = 4.8) {
  return circle(...diagonalPoint(.025), radius, c.accent, edge) +
    circle(...diagonalPoint(.025, -.8), radius * .43, c.accentLight);
}

function weapon(name, c) {
  const shaft = foldPoly(diagonalBar(.03, 1.03, name === 'greataxe' || name === 'greatsword' ? 7 : 4), 'diagonal', c.base, c.fold);
  if (name === 'dagger') {
    const guardT = .43;
    const blade = diagonalBlade(.47, .91, 13, c, 3.2);
    const guard = crossguard(guardT, 20, 4, c, true);
    return grip(.04, guardT - .025, 7, c) + blade + guard +
      strokePath(`M${diagonalPoint(.5, -2).join(' ')} Q${diagonalPoint(.7, -4).join(' ')} ${diagonalPoint(.87, -1).join(' ')}`,
        c.materialLight, 1.5) +
      strokePath(`M${diagonalPoint(.5, 2).join(' ')} Q${diagonalPoint(.7, 4).join(' ')} ${diagonalPoint(.86, 2).join(' ')}`,
        c.fold, 1.1) +
      strokePath(`M${diagonalPoint(.12, -2).join(' ')} L${diagonalPoint(.39, -2).join(' ')} M${diagonalPoint(.12, 2).join(' ')} L${diagonalPoint(.39, 2).join(' ')}`,
        c.materialLight, 1.2) +
      accentGem(...diagonalPoint(.12), 4, c) + pommel(c, 3.6);
  }
  if (name === 'sword' || name === 'greatsword') {
    const mighty = name === 'greatsword';
    const guardT = mighty ? .28 : .34;
    const gripEnd = guardT - .035;
    const start = guardT + .015;
    const blade = diagonalBlade(start, mighty ? 1.18 : 1.12, mighty ? 15 : 11, c, .35);
    const guard = crossguard(guardT, mighty ? 32 : 26, 4, c, mighty);
    const guardEnds = [-1, 1].map((side) =>
      circle(...diagonalPoint(guardT, side * (mighty ? 14.5 : 11.5)), 2.2, c.accentLight,
        ` stroke="${c.accentDark}" stroke-width="1"`)).join('');
    return grip(.035, gripEnd, mighty ? 8 : 7, c) + blade + guard +
      strokePath(`M${diagonalPoint(guardT - .03).join(' ')} L${diagonalPoint(guardT + .08).join(' ')}`,
        c.materialLight, 2.2) + guardEnds + pommel(c, mighty ? 5.5 : 4.8);
  }
  if (name === 'spear') {
    const pole = foldPoly(diagonalBar(-.17, 1.12, 4), 'diagonal', c.base, c.fold);
    const blade = diagonalBlade(.64, 1.16, 15, c, .8);
    const collar = crossguard(.64, 10, 4, c);
    return pole + blade + collar +
      strokePath(`M${diagonalPoint(.69).join(' ')} L${diagonalPoint(1.11).join(' ')}`,
        c.materialLight, 1.5) +
      strokePath(`M${diagonalPoint(.72, -2.3).join(' ')} L${diagonalPoint(1.02, -2.3).join(' ')}`,
        c.fold, 1.1) +
      solid(axialBox(.65, 8, 8), c.accent) +
      strokePath(`M${diagonalPoint(.61, -2).join(' ')} L${diagonalPoint(.53, -7).join(' ')} L${diagonalPoint(.69, -3).join(' ')} M${diagonalPoint(.61, 2).join(' ')} L${diagonalPoint(.53, 7).join(' ')} L${diagonalPoint(.69, 3).join(' ')}`,
        c.accentLight, 1.7) +
      grip(.06, .25, 4, c) + pommel(c, 4.2);
  }
  if (name === 'axe' || name === 'greataxe') {
    const double = name === 'greataxe';
    const pole = foldPoly(diagonalBar(double ? -.2 : -.16, double ? 1.2 : 1.12, 5),
      'diagonal', c.base, c.fold);
    const crescent = (t, side, scale) => {
      const points = [[2, -13], [11, -16], [21, -14], [28, -8], [31, 0], [29, 9],
        [24, 15], [15, 17], [5, 13], [13, 8], [18, 2], [15, -5], [8, -9]]
        .map(([across, along]) => diagonalPoint(t, side * across * scale, along * scale));
      return foldPoly(points, 'diagonal', c.materialLight, c.base) +
        strokePath(`M${diagonalPoint(t, side * 10 * scale, -14 * scale).join(' ')} Q${diagonalPoint(t, side * 30 * scale, -10 * scale).join(' ')} ${diagonalPoint(t, side * 31 * scale, 0).join(' ')} Q${diagonalPoint(t, side * 29 * scale, 12 * scale).join(' ')} ${diagonalPoint(t, side * 24 * scale, 15 * scale).join(' ')}`,
          PAPER, 1.8, .95) +
        strokePath(`M${diagonalPoint(t, side * 7 * scale, -8 * scale).join(' ')} Q${diagonalPoint(t, side * 18 * scale, -1 * scale).join(' ')} ${diagonalPoint(t, side * 15 * scale, 8 * scale).join(' ')}`,
          c.materialLight, 1.3, .95);
    };
    const blades = double
      ? crescent(.72, -1, 1.08) + crescent(.72, 1, 1.08)
      : crescent(.87, 1, 1);
    return pole + blades +
      solid(axialBox(double ? .72 : .87, 11, 12), c.accent) +
      circle(...diagonalPoint(double ? .72 : .87, -4), 2.6, c.materialLight, ` stroke="${c.accentDark}" stroke-width="1"`) +
      circle(...diagonalPoint(double ? .72 : .87, 4), 2.6, c.materialLight, ` stroke="${c.accentDark}" stroke-width="1"`) +
      grip(.05, .24, 5, c) + pommel(c, 4.5);
  }
  if (name === 'hammer') {
    const pole = foldPoly(diagonalBar(-.17, 1.12, 5), 'diagonal', c.base, c.fold);
    const head = axialBox(.87, 20, 30);
    return pole + foldPoly(head, 'diagonal', c.materialLight, c.base) +
      solid(axialBox(.87, 5, 33), c.accent) +
      solid(axialBox(.87, 4, 25), c.fold) +
      [-1, 1].flatMap((side) => [-1, 1].map((along) =>
        circle(...diagonalPoint(.87, side * 13, along * 7), 2.1, c.materialLight,
          ` stroke="${c.accentDark}" stroke-width="1"`))).join('') +
      strokePath(`M${diagonalPoint(.87, -14, -8).join(' ')} L${diagonalPoint(.87, 14, -8).join(' ')} M${diagonalPoint(.87, -14, 8).join(' ')} L${diagonalPoint(.87, 14, 8).join(' ')}`,
        c.materialLight, 1.2) +
      grip(.1, .3, 5, c) + pommel(c, 4.5);
  }
  if (name === 'bow') {
    const limb = [[39, 5], [48, 10], [46, 18], [40, 25], [30, 31], [20, 33],
      [8, 32], [20, 29], [30, 22], [37, 14], [39, 8], [35, 9], [34, 15],
      [27, 23], [17, 29], [6, 32], [17, 36], [27, 41], [36, 49], [35, 56],
      [39, 61], [48, 56], [46, 49], [40, 42], [30, 36], [20, 34], [8, 32]];
    return foldPoly(limb, 'vertical', c.base, c.fold) +
      strokePath('M39 6 L39 60', c.materialLight, 1.4) +
      strokePath('M55 11 L55 51', c.accentDark, 3.8) +
      strokePath('M55 11 L55 51', c.accentLight, 1.2) +
      polygon([[55, 5], [50, 14], [55, 12], [60, 14]], c.accent, edge) +
      polygon([[55, 51], [49, 57], [55, 55], [59, 59]], c.materialLight, edge) +
      polygon([[55, 51], [50, 54], [55, 53], [58, 56]], c.accentDark, edge) +
      strokePath('M39 8 L55 11 M39 58 L55 51', c.materialLight, 1);
  }
  if (name === 'crossbow') {
    const limbs = [[5, 24], [8, 15], [17, 17], [27, 25], [32, 29], [37, 25],
      [47, 17], [56, 15], [59, 24], [49, 32], [40, 36], [32, 37], [24, 36], [15, 32]];
    const stock = foldPoly([[27, 58], [22, 54], [27, 38], [27, 17], [32, 8],
      [37, 17], [37, 38], [42, 54], [37, 59], [32, 48]], 'vertical', c.base, c.fold);
    return stock + foldPoly(limbs, 'vertical', c.materialLight, c.base) +
      strokePath('M6 22 Q32 42 58 22', c.accentDark, 4) +
      strokePath('M6 22 Q32 42 58 22', c.accentLight, 1.4) +
      polygon([[30, 7], [34, 7], [34, 24], [32, 29], [30, 24]], c.materialLight, edge) +
      polygon([[32, 7], [29, 13], [32, 12], [35, 13]], c.accent, edge) +
      solid([[25, 30], [39, 30], [39, 35], [25, 35]], c.accent) +
      strokePath('M27 32 L37 32 M28 35 L36 35 M31 37 L32 44', c.materialLight, 1.4);
  }
  if (name === 'staff') {
    const pole = foldPoly(diagonalBar(-.16, 1.14, 5), 'diagonal', c.base, c.fold);
    const coil = strokePath('M43 18 C34 9 39 2 49 3 C62 3 65 15 58 22 C52 29 40 25 40 16 C40 8 48 6 54 11 C59 16 54 21 49 19',
      c.accentDark, 5.2) +
      strokePath('M43 18 C34 9 39 2 49 3 C62 3 65 15 58 22 C52 29 40 25 40 16 C40 8 48 6 54 11 C59 16 54 21 49 19',
        c.accentLight, 2.1);
    return pole + grip(.12, .36, 5, c) +
      circle(51, 13, 10, c.accentDark, edge) +
      circle(51, 13, 7.8, c.accent, ` stroke="${PAPER}" stroke-width="1.3"`) +
      circle(51, 13, 5.8, c.accentLight, ` opacity=".78"`) +
      coil + strokePath('M46 16 Q41 7 49 4 M49 7 Q54 12 50 17', '#fff8e9', 1.5) +
      pommel(c, 4.2);
  }
  if (name === 'wand') {
    const star = [[50, 2], [56, 13], [63, 14], [57, 21], [59, 30], [50, 25],
      [41, 30], [43, 21], [37, 14], [44, 13]];
    return foldPoly(diagonalBar(-.15, .78, 4), 'diagonal', c.base, c.fold) +
      grip(-.08, .16, 4, c) +
      foldPoly(star, 'diagonal', c.accent, c.accentDark) +
      polygon([[50, 6], [55, 14], [60, 15], [55, 21], [57, 27], [50, 23],
        [43, 27], [45, 21], [40, 15], [46, 14]], c.accentLight, ' opacity=".82"') +
      accentGem(50, 16, 5.4, c) +
      circle(50, 16, 12, 'none', ` stroke="${c.materialLight}" stroke-width="1.6"`);
  }
  if (name === 'whip') {
    const coil = 'M19 48 C8 45 5 35 11 27 C17 19 29 17 38 22 C48 27 50 38 43 45 C37 51 27 49 23 43 C19 37 22 30 28 28 C34 26 39 30 39 35 C39 39 35 42 32 40 C29 38 31 35 33 35 C35 35 35 37 34 38';
    const lash = 'M18 48 C10 54 6 58 4 61 M18 48 C26 57 39 59 49 53 C58 47 61 36 57 27 C54 19 48 16 43 17';
    return grip(-.12, .18, 7, c) +
      strokePath(coil, PAPER, 7.2) +
      strokePath(coil, c.base, 4.2) +
      strokePath('M12 30 Q18 20 29 20 M43 31 Q47 39 40 45 M22 44 Q27 48 33 47', c.materialLight, 1.3) +
      strokePath(lash, PAPER, 7) +
      strokePath(lash, c.base, 4) +
      strokePath('M25 53 Q39 57 49 48 Q57 40 54 31', c.materialLight, 1.2) +
      pommel(c, 4.4);
  }
  return shaft + crossguard(.38, 22, 5, c) +
    diagonalBlade(.42, 1.02, 12, c) + accentGem(...diagonalPoint(.93), 4, c) + pommel(c);
}

function shield(name, c) {
  const shapes = {
    shield_round: [[32, 5], [43, 10], [58, 10], [56, 35], [49, 48], [32, 60], [15, 48], [8, 35], [6, 10], [21, 10]],
    shield_tower: [[7, 7], [57, 7], [55, 36], [46, 49], [32, 59], [18, 49], [9, 36]],
    shield_small: [[32, 7], [44, 12], [57, 11], [54, 37], [46, 49], [32, 59], [18, 49], [10, 37], [7, 11], [20, 12]],
  };
  const points = shapes[name];
  const motif = name === 'shield_round'
    ? polygon([[32, 18], [36, 27], [47, 29], [39, 36], [42, 47], [32, 41], [22, 47], [25, 36], [17, 29], [28, 27]], c.accent, edge) + accentGem(32, 32, 5, c)
    : name === 'shield_tower'
      ? solid([[32, 15], [35, 28], [47, 30], [38, 36], [41, 48], [32, 42], [23, 48], [26, 36], [17, 30], [29, 28]], c.accent) +
        strokePath('M15 23 L49 23 M13 39 L47 39', PAPER, 1.2, .85)
      : polygon([[14, 21], [28, 21], [28, 50], [18, 42]], c.accent, edge) +
        polygon([[36, 21], [50, 21], [46, 42], [36, 50]], c.accentDark, edge) +
        accentGem(32, 34, 5, c);
  return foldPoly(points, 'vertical', c.base, c.fold) +
    foldPoly([[14, 15], [32, 18], [50, 15], [47, 20], [32, 23], [17, 20]], 'vertical', c.materialLight, c.base) +
    motif + strokePath('M32 16 L32 53', c.fold, 1, .7);
}

function armor(name, c) {
  const forms = {
    hat_cloth: [[10, 44], [17, 39], [19, 28], [25, 14], [32, 8], [39, 14], [45, 28], [47, 39], [55, 44], [54, 52], [10, 52]],
    cap_leather: [[10, 41], [14, 27], [24, 16], [36, 13], [47, 20], [51, 34], [59, 42], [56, 49], [9, 49]],
    helm_iron: [[11, 43], [11, 28], [15, 16], [25, 8], [39, 8], [49, 17], [53, 29], [53, 43], [45, 48], [42, 35], [22, 35], [19, 48]],
    robe: [[18, 10], [28, 15], [36, 15], [46, 10], [61, 20], [51, 34], [57, 47], [53, 59], [11, 59], [7, 47], [13, 34], [3, 20]],
    armor_leather: [[20, 9], [28, 13], [36, 13], [44, 9], [57, 16], [48, 28], [45, 47], [19, 47], [16, 28], [7, 16]],
    armor_plate: [[18, 8], [28, 13], [36, 13], [46, 8], [59, 13], [60, 25], [51, 31], [49, 48], [55, 57], [9, 57], [15, 48], [13, 31], [4, 25], [5, 13]],
    gloves: [[18, 36], [15, 18], [20, 12], [25, 29], [27, 5], [33, 5], [35, 29],
      [39, 7], [45, 11], [43, 31], [50, 25], [58, 28], [60, 34], [55, 44],
      [47, 53], [22, 53], [8, 45], [8, 38]],
    gauntlets: [[17, 38], [11, 28], [12, 17], [19, 11], [26, 29], [26, 5], [34, 5],
      [37, 29], [43, 8], [51, 13], [49, 30], [56, 25], [62, 31], [58, 41],
      [49, 54], [21, 57], [10, 48]],
    boots_soft: [[8, 14], [35, 14], [37, 30], [42, 37], [54, 42], [61, 49], [59, 55],
      [53, 59], [10, 59], [6, 55], [8, 49], [19, 43], [24, 36], [25, 30]],
    boots_iron: [[16, 5], [39, 5], [42, 30], [48, 37], [56, 41], [62, 49], [61, 55],
      [56, 60], [7, 60], [4, 56], [7, 51], [20, 47], [26, 40], [26, 33]],
    cloak_short: [[20, 10], [28, 14], [36, 14], [44, 10], [59, 18], [51, 29],
      [57, 39], [52, 46], [44, 43], [38, 48], [32, 44], [26, 48], [19, 43],
      [12, 46], [7, 39], [13, 29], [5, 18]],
    cloak_long: [[17, 7], [25, 12], [32, 18], [39, 12], [47, 7], [60, 17],
      [53, 35], [60, 60], [48, 57], [40, 62], [32, 56], [24, 62], [16, 57],
      [4, 60], [11, 35], [4, 17]],
  };
  const points = forms[name];
  let details = '';
  if (name === 'hat_cloth') {
    details = foldPoly([[26, 15], [32, 11], [38, 15], [43, 39], [32, 42], [21, 39]], 'vertical', c.materialLight, c.base) +
      solid([[10, 41], [32, 37], [55, 41], [55, 49], [32, 53], [10, 49]], c.accent) +
      accentGem(32, 45, 3.5, c);
  } else if (name === 'cap_leather') {
    details = foldPoly([[15, 39], [22, 23], [34, 16], [45, 25], [49, 40]], 'vertical', c.materialLight, c.base) +
      solid([[12, 39], [36, 36], [57, 40], [59, 46], [15, 50]], c.accent) +
      circle(26, 31, 1.7, c.materialLight) + circle(39, 31, 1.7, c.materialLight);
  } else if (name === 'helm_iron') {
    details = foldPoly([[18, 29], [21, 17], [32, 11], [43, 17], [47, 29], [42, 36], [22, 36]], 'vertical', c.materialLight, c.base) +
      solid([[16, 34], [48, 34], [52, 43], [43, 48], [21, 48], [12, 43]], c.base) +
      strokePath('M20 39 L44 39 M23 44 L41 44 M32 12 L32 34', c.fold, 1.15, .8) +
      polygon([[12, 23], [4, 17], [8, 30], [15, 33]], c.base, edge) +
      polygon([[52, 23], [60, 17], [56, 30], [49, 33]], c.base, edge) +
      circle(17, 42, 1.3, c.materialLight) + circle(47, 42, 1.3, c.materialLight);
  } else if (name === 'robe') {
    details = foldPoly([[25, 17], [32, 20], [39, 17], [43, 42], [39, 53], [32, 57], [25, 53], [21, 42]],
      'vertical', c.materialLight, c.base) +
      solid([[4, 21], [15, 27], [24, 29], [22, 37], [12, 34], [6, 29]], c.base) +
      solid([[60, 21], [49, 27], [40, 29], [42, 37], [52, 34], [58, 29]], c.base) +
      solid([[17, 32], [47, 32], [43, 38], [21, 38]], c.accent) +
      accentGem(32, 35, 3.7, c) +
      strokePath('M18 45 L25 51 M46 45 L39 51 M28 42 L27 54 M36 42 L37 54', c.materialLight, 1.4);
  } else if (name === 'armor_leather') {
    details = foldPoly([[27, 17], [32, 19], [37, 17], [42, 44], [32, 41], [22, 44]],
      'vertical', c.materialLight, c.base) +
      solid([[12, 17], [21, 19], [28, 36], [22, 39], [14, 29]], c.accent) +
      strokePath('M16 19 L42 42', c.materialLight, 3.3) +
      strokePath('M18 24 L23 27 M22 31 L27 34 M37 34 L42 31 M35 40 L40 37', c.accentLight, 1.25) +
      solid([[18, 40], [46, 40], [45, 46], [19, 46]], c.accent) +
      solid([[27, 40], [37, 40], [37, 46], [27, 46]], c.materialLight) +
      circle(32, 43, 1.8, c.accentDark);
  } else if (name === 'armor_plate') {
    details = solid([[4, 15], [12, 10], [22, 13], [24, 23], [17, 30], [7, 26]], c.materialLight) +
      solid([[60, 15], [52, 10], [42, 13], [40, 23], [47, 30], [57, 26]], c.materialLight) +
      foldPoly([[24, 17], [32, 20], [40, 17], [45, 36], [40, 43], [32, 46], [24, 43], [19, 36]],
        'vertical', c.materialLight, c.base) +
      solid([[20, 30], [32, 34], [44, 30], [42, 38], [32, 42], [22, 38]], c.accent) +
      solid([[16, 44], [48, 44], [54, 57], [44, 55], [39, 59], [32, 55], [25, 59], [20, 55], [10, 57]], c.base) +
      strokePath('M18 48 L46 48 M20 53 L44 53 M25 45 L24 56 M32 45 L32 55 M39 45 L40 56',
        c.materialLight, 1.5) +
      circle(14, 21, 2.2, c.accent) + circle(50, 21, 2.2, c.accent) + accentGem(32, 26, 3.8, c);
  } else if (name === 'gloves') {
    details = foldPoly([[12, 38], [20, 34], [49, 32], [55, 38], [50, 47], [20, 50], [11, 45]],
      'vertical', c.accent, c.accentDark) +
      [ [[18, 17], [23, 15], [27, 31], [22, 34]],
        [[27, 8], [33, 8], [35, 31], [28, 32]],
        [[39, 10], [44, 13], [42, 32], [36, 32]],
        [[50, 28], [57, 29], [53, 37], [47, 36]] ]
        .map((finger) => foldPoly(finger, 'vertical', c.materialLight, c.base)).join('') +
      foldPoly([[12, 34], [17, 31], [27, 40], [23, 45], [17, 42]],
        'diagonal', c.materialLight, c.base) +
      strokePath('M20 39 L47 36 M21 44 L45 41 M24 18 L26 29 M31 12 L32 28 M41 15 L40 29',
        c.accentLight, 1.5) +
      circle(18, 42, 1.5, c.materialLight) + circle(47, 40, 1.5, c.materialLight);
  } else if (name === 'gauntlets') {
    details = foldPoly([[9, 41], [18, 36], [52, 34], [58, 41], [53, 50], [19, 54], [9, 48]],
        'vertical', c.accent, c.accentDark) +
      foldPoly([[17, 19], [24, 13], [30, 30], [24, 36]], 'vertical', c.materialLight, c.base) +
      foldPoly([[27, 9], [35, 8], [38, 31], [29, 33]], 'vertical', c.materialLight, c.base) +
      foldPoly([[42, 12], [50, 17], [47, 34], [38, 33]], 'vertical', c.materialLight, c.base) +
      foldPoly([[15, 32], [32, 26], [50, 32], [47, 42], [32, 46], [18, 42]],
        'vertical', c.base, c.fold) +
      solid([[17, 30], [32, 25], [48, 30], [44, 35], [32, 38], [20, 35]], c.accent) +
      strokePath('M20 18 L26 28 M31 12 L32 25 M45 17 L40 28 M17 44 L50 40 M22 33 L42 32',
        c.materialLight, 1.8) +
      polygon([[18, 18], [13, 8], [24, 14], [27, 23]], c.accent, edge) +
      polygon([[44, 19], [53, 10], [50, 22], [43, 27]], c.accent, edge) +
      [ [25, 13], [34, 12], [45, 17], [23, 33], [33, 31], [43, 33] ]
        .map(([x, y]) => polygon([[x - 3, y], [x, y - 5], [x + 3, y], [x + 2, y + 3], [x - 2, y + 3]], c.accentLight, edge)).join('') +
      circle(20, 46, 1.8, c.materialLight) + circle(47, 43, 1.8, c.materialLight);
  } else if (name === 'boots_soft' || name === 'boots_iron') {
    if (name === 'boots_soft') {
      details = foldPoly([[12, 17], [31, 17], [33, 34], [39, 41], [54, 45],
        [59, 51], [57, 56], [11, 56], [9, 52], [17, 46], [23, 39], [22, 31]],
      'vertical', c.base, c.fold) +
        solid([[11, 53], [33, 53], [57, 51], [58, 55], [54, 59], [10, 59], [7, 56]], c.accentDark) +
        strokePath('M23 31 L33 37 M22 36 L34 42 M20 41 L34 46 M18 46 L32 50',
          c.materialLight, 2) +
        strokePath('M20 35 L31 33 M19 40 L30 38', c.accentLight, 1.2) +
        circle(22, 35, 1.6, c.accent) + circle(20, 41, 1.6, c.accent);
    } else {
      details = foldPoly([[15, 8], [39, 8], [42, 31], [48, 38], [56, 43],
        [62, 50], [62, 56], [56, 60], [8, 60], [5, 56], [11, 51], [20, 46],
        [26, 39], [25, 31]],
      'vertical', c.materialLight, c.base) +
        solid([[8, 52], [35, 52], [61, 49], [62, 56], [57, 61], [8, 61], [4, 57]], c.accentDark) +
        solid([[15, 12], [39, 12], [40, 20], [16, 20]], c.accent) +
        solid([[17, 23], [41, 23], [43, 29], [18, 29]], c.base) +
        polygon([[26, 33], [39, 31], [39, 39], [31, 42], [25, 38]], c.accent, edge) +
        strokePath('M19 11 L36 11 M17 19 L39 19 M18 25 L39 25 M13 54 L56 53',
          c.materialLight, 1.7) +
        [ [18, 16], [36, 16], [20, 26], [38, 26], [47, 48], [54, 48] ]
          .map(([x, y]) => circle(x, y, 1.8, c.accentLight, ` stroke="${c.accentDark}" stroke-width="1"`)).join('');
    }
  } else if (name === 'cloak_short') {
    details = solid([[19, 19], [27, 23], [32, 24], [37, 23], [45, 19], [50, 30],
        [45, 40], [39, 46], [33, 42], [27, 46], [20, 40], [14, 30]], c.accent) +
      foldPoly([[20, 25], [31, 29], [32, 42], [27, 45], [20, 39], [16, 30]],
        'vertical', c.materialLight, c.base) +
      foldPoly([[44, 25], [33, 29], [32, 42], [37, 45], [44, 39], [48, 30]],
        'vertical', c.base, c.fold) +
      strokePath('M23 30 L25 41 M41 30 L39 41 M15 30 L21 32 M49 30 L43 32',
        c.materialLight, 1.6) +
      accentGem(32, 22, 8.5, c) +
      circle(32, 22, 2, c.materialLight);
  } else {
    details = foldPoly([[19, 16], [25, 12], [32, 19], [39, 12], [45, 16], [50, 32],
      [54, 56], [45, 61], [38, 58], [32, 62], [25, 58], [18, 61], [10, 56],
      [14, 32]],
      'vertical', c.materialLight, c.base) +
      solid([[22, 17], [32, 22], [42, 17], [39, 29], [32, 34], [25, 29]], c.accent) +
      accentGem(32, 23, 4.2, c) +
      strokePath('M18 34 Q24 44 20 57 M25 34 Q30 45 28 59 M39 34 Q34 45 36 59 M46 34 Q40 44 44 57 M32 33 L32 61',
        c.materialLight, 2) +
      strokePath('M13 50 L20 55 M51 50 L44 55', c.accentLight, 1.8);
  }
  return foldPoly(points, 'vertical', c.base, c.fold) + details +
    strokePath('M32 10 L32 54', c.fold, .75, .48);
}

function accessories(name, c) {
  if (name.startsWith('shield_')) return shield(name, c);
  if (name.startsWith('ring_')) {
    const outer = [[32, 7], [43, 10], [52, 20], [56, 32], [52, 44], [43, 54], [32, 58], [21, 54], [12, 44], [8, 32], [12, 20], [21, 10]];
    const hole = [[32, 18], [40, 20], [45, 27], [46, 34], [42, 42], [36, 47], [28, 47], [22, 42], [18, 34], [19, 27], [24, 20]];
    let art = foldPoly(outer, 'vertical', c.base, c.fold) +
      polygon(hole, '#fff8e9', ` stroke="${PAPER}" stroke-width="2.2" stroke-linejoin="round"`) +
      strokePath('M12 25 Q32 17 52 25 M12 40 Q32 48 52 40', c.materialLight, 2);
    if (name === 'ring_gem') art += accentGem(32, 14, 9, c);
    if (name === 'ring_band') art += strokePath('M17 31 Q32 37 47 31', c.accent, 3);
    return art;
  }
  if (name.startsWith('amulet_')) {
    const chain = strokePath('M19 22 Q7 11 22 7 Q32 3 42 7 Q57 11 45 22', c.base, 5) +
      strokePath('M19 22 Q7 11 22 7 Q32 3 42 7 Q57 11 45 22', c.materialLight, 2.3) +
      [[15, 13], [20, 8], [27, 6], [36, 6], [44, 8], [50, 13]].map(([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="1.7" fill="none" stroke="${c.materialLight}" stroke-width="1.35"/>`).join('');
    const pendant = name === 'amulet_round'
      ? [[32, 20], [48, 23], [56, 37], [50, 52], [32, 59], [14, 52], [8, 37], [16, 23]]
      : name === 'amulet_drop'
        ? [[32, 18], [46, 31], [56, 42], [50, 53], [32, 59], [14, 53], [8, 42], [18, 31]]
        : [[24, 19], [40, 19], [56, 28], [56, 53], [8, 53], [8, 28]];
    let detail = foldPoly(pendant, 'vertical', c.base, c.fold);
    if (name === 'amulet_charm') {
      detail += polygon([[32, 27], [36, 35], [45, 36], [38, 42], [40, 51], [32, 46], [24, 51], [26, 42], [19, 36], [28, 35]], c.accent, edge);
    } else {
      detail += circle(32, 39, 9, c.accent, edge) + accentGem(32, 38, 6, c);
    }
    return chain + detail;
  }
  if (name === 'lantern') {
    return strokePath('M22 17 Q14 5 26 5 L38 5 Q50 5 42 17', c.base, 3.8) +
      foldPoly([[20, 14], [44, 14], [55, 23], [51, 48], [43, 55], [21, 55], [13, 48], [9, 23]],
        'vertical', c.base, c.fold) +
      solid([[15, 20], [49, 20], [46, 26], [18, 26]], c.accent) +
      solid([[11, 45], [53, 45], [48, 51], [16, 51]], c.accent) +
      polygon([[19, 26], [45, 26], [43, 44], [21, 44]], c.materialLight,
        ` stroke="${PAPER}" stroke-width="1.8" stroke-linejoin="round"`) +
      accentGem(32, 35, 6.5, c) +
      strokePath('M13 22 L20 47 M51 22 L44 47 M32 26 L32 44', c.base, 2.2);
  }
  return '';
}

function bell(name, c) {
  const clapper = name === 'relic_bell';
  if (clapper) {
    return strokePath('M23 17 C20 4 44 4 41 17', c.accentDark, 7) +
      strokePath('M23 17 C20 4 44 4 41 17', c.accentLight, 2) +
      foldPoly([[20, 17], [25, 12], [39, 12], [44, 17], [46, 34], [57, 43],
        [61, 52], [56, 58], [8, 58], [3, 52], [7, 43], [18, 34]],
      'vertical', c.materialLight, c.base) +
      solid([[7, 43], [32, 39], [57, 43], [61, 51], [56, 57], [8, 57], [3, 51]], c.accent) +
      foldPoly([[16, 23], [32, 18], [48, 23], [45, 37], [32, 42], [19, 37]],
        'vertical', c.accentLight, c.accentDark) +
      accentGem(32, 30, 8, c) +
      strokePath('M15 45 Q32 51 49 45 M32 41 L32 56', c.materialLight, 2) +
      solid([[28, 54], [36, 54], [39, 60], [25, 60]], c.accentDark) +
      circle(32, 59, 3.2, c.accent, edge) +
      strokePath('M6 31 Q1 35 5 39 M58 31 Q63 35 59 39', c.accentLight, 2.2);
  }
  return strokePath(clapper
      ? 'M27 16 C22 5 42 5 37 16'
      : 'M28 16 C24 7 40 7 36 16', c.accentDark, 5) +
    strokePath(clapper
      ? 'M27 16 C22 5 42 5 37 16'
      : 'M28 16 C24 7 40 7 36 16', c.accentLight, 1.8) +
    foldPoly(clapper
      ? [[24, 16], [27, 12], [32, 10], [37, 12], [40, 16], [43, 31], [55, 42],
        [59, 49], [55, 55], [47, 58], [17, 58], [9, 55], [5, 49], [9, 42], [21, 31]]
      : [[25, 17], [28, 12], [32, 10], [36, 12], [39, 17], [43, 31], [54, 41],
        [58, 48], [54, 54], [47, 56], [17, 56], [10, 54], [6, 48], [10, 41], [21, 31]],
      'vertical', c.base, c.fold) +
    foldPoly(clapper
      ? [[6, 45], [58, 45], [54, 54], [10, 54]]
      : [[7, 44], [57, 44], [53, 52], [11, 52]],
      'vertical', c.accent, c.accentDark) +
    strokePath(clapper
      ? 'M13 44 Q32 49 51 44 M32 15 L32 45 M19 23 L23 42 M45 23 L41 42'
      : 'M14 43 Q32 48 50 43 M32 15 L32 44 M20 24 L23 41 M44 24 L41 41',
      c.materialLight, clapper ? 1.8 : 1.5) +
    (clapper
      ? accentGem(32, 32, 5.2, c) +
        strokePath('M32 52 L32 59', c.accentDark, 3) +
        circle(32, 60, 3.2, c.accent, edge) +
        strokePath('M19 18 L14 23 M45 18 L50 23', c.accentLight, 1.6)
      : strokePath('M32 52 L32 58', c.accentDark, 3) +
        circle(32, 59, 3.2, c.accent, edge) +
        strokePath('M18 18 L22 21 M46 18 L42 21', c.accentLight, 1.4));
}

function relic(name, c) {
  if (name === 'mirror') {
    const rim = [[32, 4], [46, 7], [56, 17], [61, 31], [57, 44], [48, 52],
      [40, 54], [38, 60], [32, 63], [26, 60], [24, 54], [16, 52], [7, 44],
      [3, 31], [8, 17], [18, 7]];
    const glass = [[32, 11], [44, 14], [52, 23], [56, 32], [52, 42], [44, 48],
      [32, 51], [20, 48], [12, 42], [8, 32], [12, 23], [20, 14]];
    return foldPoly(rim, 'vertical', c.base, c.fold) +
      foldPoly(glass, 'diagonal', c.materialLight, c.base) +
      polygon([[18, 19], [27, 14], [22, 30], [14, 38]], '#fff8e9',
        ` stroke="${PAPER}" stroke-width="1.8" stroke-linejoin="round"`) +
      polygon([[42, 16], [49, 21], [31, 46], [25, 44]], c.accentLight,
        ` stroke="${PAPER}" stroke-width="1.4" stroke-linejoin="round" opacity=".85"`) +
      accentGem(32, 32, 3.5, c) +
      foldPoly([[27, 52], [37, 52], [39, 59], [32, 63], [25, 59]],
        'vertical', c.accent, c.accentDark) +
      strokePath('M28 56 L36 56 M27 60 L37 60', c.materialLight, 1.4);
  }
  if (name === 'tome' || name === 'scroll') {
    const book = name === 'tome'
      ? [[8, 15], [21, 10], [32, 16], [43, 10], [56, 15], [55, 51], [42, 47], [32, 53], [21, 47], [9, 51]]
      : [[7, 8], [57, 8], [57, 53], [48, 59], [38, 53], [7, 53]];
    return foldPoly(book, 'vertical', c.base, c.fold) +
      strokePath(name === 'tome' ? 'M14 23 Q23 18 29 24 M14 31 Q23 26 29 32 M36 24 Q43 18 50 23 M36 32 Q43 26 50 31 M32 18 L32 48' : 'M22 22 L43 22 M22 30 L43 30 M22 38 L39 38', c.materialLight, 1.7) +
      (name === 'tome' ? polygon([[27, 34], [37, 34], [37, 43], [32, 40], [27, 43]], c.accent, edge) :
        solid([[7, 10], [57, 10], [57, 17], [32, 21], [7, 17]], c.accent) +
        solid([[7, 46], [32, 50], [57, 46], [57, 53], [48, 59], [38, 53], [7, 53]], c.accent));
  }
  if (name === 'chalice') {
    return foldPoly([[7, 9], [57, 9], [53, 27], [47, 37], [37, 43], [37, 49], [56, 52], [58, 58], [6, 58], [8, 52], [27, 49], [27, 43], [17, 37], [11, 27]], 'vertical', c.base, c.fold) +
      solid([[6, 9], [58, 9], [55, 16], [9, 16]], c.accent) +
      strokePath('M19 24 Q32 32 45 24 M21 54 L43 54', c.materialLight, 2) +
      accentGem(32, 29, 5, c);
  }
  if (name === 'relic_lamp') {
    return strokePath('M26 17 Q16 10 21 5 Q26 1 32 7 Q38 1 43 5 Q48 10 38 17',
      c.accent, 3.4) +
      solid([[25, 16], [39, 16], [45, 23], [42, 29], [22, 29], [19, 23]], c.accent) +
      foldPoly([[22, 27], [42, 27], [46, 46], [41, 52], [23, 52], [18, 46]],
        'vertical', c.base, c.fold) +
      polygon([[25, 30], [39, 30], [38, 45], [26, 45]], c.materialLight,
        ` stroke="${PAPER}" stroke-width="1.8" stroke-linejoin="round"`) +
      accentGem(32, 37, 5.8, c) +
      solid([[10, 45], [54, 45], [59, 51], [55, 57], [9, 57], [5, 51]], c.accentDark) +
      strokePath('M22 26 L24 47 M42 26 L40 47 M32 28 L32 47', c.materialLight, 2);
  }
  if (name === 'hourglass') {
    return foldPoly([[7, 7], [57, 7], [55, 15], [38, 29], [55, 43], [57, 57], [7, 57], [9, 43], [26, 29], [9, 15]], 'vertical', c.base, c.fold) +
      solid([[8, 9], [56, 9], [53, 15], [11, 15]], c.accent) +
      solid([[8, 49], [56, 49], [56, 57], [8, 57]], c.accent) +
      polygon([[23, 39], [41, 39], [48, 48], [16, 48]], c.materialLight, edge) +
      polygon([[29, 28], [35, 28], [32, 34]], c.accent, edge) +
      strokePath('M12 12 L52 12 M12 53 L52 53', PAPER, 1.1);
  }
  if (name === 'feather') {
    return foldPoly([[8, 48], [12, 28], [24, 12], [44, 6], [57, 8], [55, 28], [43, 46], [23, 56], [12, 57]], 'diagonal', c.base, c.fold) +
      strokePath('M12 55 Q31 31 53 9 M22 43 L17 28 M29 35 L24 20 M36 27 L34 14 M26 39 L43 42 M34 29 L48 31', c.accent, 1.8) +
      strokePath('M14 52 Q31 29 49 12', c.materialLight, 1.1);
  }
  if (name === 'orb') {
    const points = [[32, 6], [45, 9], [55, 20], [59, 32], [55, 45], [45, 55],
      [32, 59], [19, 55], [9, 45], [5, 32], [9, 19], [19, 9]];
    return foldPoly(points, 'vertical', c.base, c.fold) +
      foldPoly([[32, 13], [45, 21], [49, 34], [42, 46], [32, 51], [20, 45],
        [15, 33], [19, 21]], 'diagonal', c.accent, c.accentDark) +
      accentGem(32, 31, 8, c) + strokePath('M17 22 Q24 12 35 13', PAPER, 1.4);
  }
  if (name === 'key') {
    return foldPoly([[39, 6], [49, 7], [57, 15], [59, 26], [54, 36], [45, 41], [37, 39], [30, 33], [8, 53], [5, 47], [13, 39], [9, 35], [15, 29], [20, 34], [27, 27], [29, 18]], 'diagonal', c.base, c.fold) +
      circle(44, 22, 7.5, c.accent, edge) + circle(44, 22, 3, '#fff8e9') +
      strokePath('M19 40 L24 45 M14 45 L19 50', c.materialLight, 2);
  }
  if (name === 'crown_shard') {
    return foldPoly([[7, 31], [17, 35], [21, 11], [32, 29], [45, 6], [48, 34],
      [58, 39], [53, 55], [10, 55], [6, 40], [16, 37]], 'vertical', c.base, c.fold) +
      solid([[10, 43], [54, 43], [51, 52], [13, 52]], c.accent) +
      accentGem(32, 39, 5.8, c) +
      strokePath('M19 34 L23 18 M39 31 L46 13', c.materialLight, 2);
  }
  if (name === 'snowflake' || name === 'relic_star') {
    const points = name === 'snowflake'
      ? [[29, 5], [35, 5], [35, 24], [49, 10], [54, 15], [40, 29], [59, 29], [59, 35], [40, 35], [54, 49], [49, 54], [35, 40], [35, 59], [29, 59], [29, 40], [15, 54], [10, 49], [24, 35], [5, 35], [5, 29], [24, 29], [10, 15], [15, 10], [29, 24]]
      : [[32, 5], [40, 22], [59, 23], [44, 36], [50, 57], [32, 45], [14, 57], [20, 36], [5, 23], [24, 22]];
    return foldPoly(points, 'vertical', c.materialLight, c.base) +
      (name === 'snowflake'
        ? accentGem(32, 32, 6, c) + strokePath('M12 12 L20 20 M52 12 L44 20 M12 52 L20 44 M52 52 L44 44', PAPER, 1.5)
        : accentGem(32, 31, 6, c) + strokePath('M24 22 L32 27 L40 22', PAPER, 1.5));
  }
  if (name === 'seed') {
    return foldPoly([[32, 10], [43, 19], [52, 31], [58, 42], [57, 51], [49, 58],
      [39, 61], [25, 61], [15, 57], [7, 50], [6, 41], [12, 29], [21, 17]],
      'diagonal', c.base, c.fold) +
      strokePath('M18 53 Q23 38 32 29 Q41 19 44 11', c.materialLight, 2) +
      foldPoly([[28, 34], [19, 28], [14, 17], [25, 21], [33, 30]], 'diagonal', c.accent, c.accentDark) +
      foldPoly([[34, 29], [42, 18], [55, 14], [51, 27], [39, 34]], 'diagonal', c.accentLight, c.accentDark) +
      strokePath('M21 49 Q34 39 48 31 M25 43 L18 37 M32 37 L39 39 M38 31 L33 25',
        '#fff8e9', 1.8) +
      circle(23, 53, 2.2, c.accent, edge);
  }
  if (name === 'relic_horn') {
    return foldPoly([[4, 8], [14, 4], [23, 9], [28, 19], [37, 28], [49, 35],
      [59, 40], [62, 47], [58, 55], [50, 60], [41, 57], [32, 49], [24, 39],
      [16, 28], [8, 18]], 'diagonal', c.base, c.fold) +
      foldPoly([[7, 8], [15, 4], [24, 9], [26, 16], [19, 22], [10, 19], [4, 14]],
        'vertical', c.accent, c.accentDark) +
      solid([[7, 9], [17, 7], [23, 12], [19, 18], [11, 16]], c.materialLight) +
      foldPoly([[48, 34], [59, 38], [63, 46], [60, 55], [52, 60], [42, 56],
        [49, 49], [54, 44]], 'vertical', c.accent, c.accentDark) +
      solid([[51, 39], [59, 42], [60, 48], [55, 53], [49, 49]], c.fold) +
      strokePath('M16 17 Q27 27 36 37 Q45 47 53 53', c.materialLight, 2) +
      strokePath('M23 24 L18 32 M32 33 L26 41 M41 42 L35 50', c.accentLight, 3.6) +
      strokePath('M23 24 L18 32 M32 33 L26 41 M41 42 L35 50', c.accentDark, 1.5);
  }
  return polygon([[32, 5], [40, 23], [59, 24], [44, 37], [49, 58], [32, 46], [15, 58], [20, 37], [5, 24], [24, 23]], c.base, edge) +
    polygon([[32, 10], [37, 26], [53, 27], [40, 37], [44, 52], [32, 43], [20, 52], [24, 37], [11, 27], [27, 26]], c.materialLight, edge) +
    polygon([[32, 17], [37, 28], [48, 29], [40, 36], [43, 47], [32, 41], [22, 47], [25, 36], [17, 29], [28, 28]], c.accent, edge) +
    accentGem(32, 32, 5, c);
}

function consumable(name, c) {
  if (name === 'lamp_oil') {
    // a small oil lamp: foot, round oil belly, glass chimney with a flame, a handle
    return strokePath('M45 40 Q59 37 56 47 Q53 55 43 52', c.base, 4.5) +
      foldPoly([[21, 37], [43, 37], [50, 45], [46, 53], [18, 53], [14, 45]], 'vertical', c.base, c.fold) +
      foldPoly([[20, 53], [44, 53], [50, 61], [14, 61]], 'vertical', c.accent, c.accentDark) +
      solid([[26, 14], [38, 14], [36, 20], [42, 28], [38, 37], [26, 37], [22, 28], [28, 20]], '#fff4cf') +
      path('M32 17 Q40 28 32 34 Q24 28 32 17 Z', '#f0a02c') + path('M32 24 Q36 30 32 33 Q28 30 32 24 Z', '#ffe27a') +
      solid([[24, 34], [40, 34], [40, 40], [24, 40]], c.accentDark) +
      strokePath('M32 4 L32 10 M19 10 L23 15 M45 10 L41 15', '#e59a2a', 2.4);
  }
  if (name === 'flask') {
    // a flat water flask with a cap, a cord and a blue water drop
    return strokePath('M22 16 Q6 18 11 34', c.accentDark, 2.6) +
      foldPoly([[26, 14], [38, 14], [38, 19], [50, 27], [54, 41], [49, 54], [38, 61], [26, 61], [15, 54], [10, 41], [14, 27], [26, 19]], 'vertical', c.base, c.fold) +
      solid([[24, 4], [40, 4], [40, 14], [24, 14]], c.accentDark) +
      solid([[21, 27], [43, 27], [46, 41], [42, 52], [22, 52], [18, 41]], PAPER) +
      path('M32 30 Q42 42 39 46 Q36 51 32 51 Q28 51 25 46 Q22 42 32 30 Z', '#4b93c9') +
      circle(29, 43, 2, '#e6f5ff') + strokePath('M27 9 L37 9', c.materialLight, 1.6);
  }
  if (name === 'glue_bottle') {
    // a squeeze glue bottle: pointed nozzle, shoulders, label with two torn halves joined
    return solid([[29, 3], [35, 3], [38, 15], [26, 15]], c.accent) +
      solid([[22, 15], [42, 15], [42, 23], [22, 23]], c.accentDark) +
      foldPoly([[22, 23], [42, 23], [50, 31], [50, 56], [45, 61], [19, 61], [14, 56], [14, 31]], 'vertical', '#f3e7c8', '#e0cda2') +
      solid([[16, 34], [48, 34], [48, 52], [16, 52]], c.accent) +
      polygon([[20, 37], [31, 37], [28, 41], [32, 44], [29, 49], [20, 49]], PAPER) +
      polygon([[34, 37], [44, 37], [44, 49], [33, 49], [36, 44], [32, 41]], PAPER) +
      strokePath('M54 14 Q59 22 54 25 Q49 22 54 14', c.base, 2.4) + strokePath('M25 18 L25 21 M32 18 L32 21 M39 18 L39 21', c.materialLight, 1.4);
  }
  if (name === 'dew_leaf') {
    // one big drop resting on a leaf
    return foldPoly([[5, 46], [15, 34], [31, 34], [47, 30], [60, 22], [58, 39], [49, 52], [34, 60], [17, 58]], 'diagonal', '#86a85a', '#66893f') +
      strokePath('M6 52 Q26 50 57 25', '#e8f0cf', 1.8) + strokePath('M22 49 L25 57 M36 43 L43 52 M30 46 L22 38', '#e8f0cf', 1.2) +
      path('M29 5 Q45 27 42 36 Q39 46 29 46 Q19 46 16 36 Q13 27 29 5 Z', '#6fb4e0', edge) +
      path('M29 14 Q38 29 36 35 Q33 41 29 41 Z', '#a9d8f2') + circle(23, 32, 3, '#ffffff') +
      strokePath('M52 7 L52 17 M47 12 L57 12 M5 46 L2 56', c.base, 2.6);
  }
  if (name === 'cake') {
    return foldPoly([[5, 31], [17, 27], [21, 17], [30, 20], [34, 15], [43, 21], [48, 27], [59, 31], [58, 54], [6, 54]], 'vertical', c.base, c.fold) +
      solid([[5, 35], [32, 32], [59, 35], [57, 43], [7, 43]], c.accent) +
      solid([[7, 46], [32, 50], [57, 46], [57, 54], [7, 54]], c.materialLight) +
      circle(23, 26, 2.4, c.accentDark, edge) + circle(40, 27, 2.4, c.accentDark, edge) +
      strokePath('M17 39 L47 39 M17 50 L47 50', PAPER, 1.2);
  }
  return foldPoly([[27, 31], [16, 32], [10, 24], [12, 15], [21, 13], [28, 20], [32, 9], [42, 8], [48, 16], [44, 25], [54, 23], [59, 31], [55, 40], [43, 42], [37, 37], [35, 55], [29, 59], [25, 53]], 'vertical', c.base, c.fold) +
    foldPoly([[25, 21], [20, 17], [16, 19], [18, 24], [26, 28], [31, 23], [34, 16], [40, 14], [42, 19], [38, 25], [34, 30], [45, 29], [51, 27], [54, 31], [50, 36], [41, 35], [33, 31], [32, 51]], 'vertical', c.accent, c.accentDark) +
    accentGem(32, 30, 3, c);
}

function drawShape(name, c) {
  if (['sword', 'greatsword', 'dagger', 'axe', 'greataxe', 'hammer', 'spear', 'bow', 'crossbow', 'staff', 'wand', 'whip'].includes(name)) {
    return weapon(name, c);
  }
  if (['shield_round', 'shield_tower', 'shield_small', 'lantern', 'ring_plain', 'ring_gem', 'ring_band', 'amulet_round', 'amulet_drop', 'amulet_charm'].includes(name)) {
    return accessories(name, c);
  }
  if (['hat_cloth', 'cap_leather', 'helm_iron', 'robe', 'armor_leather', 'armor_plate', 'gloves', 'gauntlets', 'boots_soft', 'boots_iron', 'cloak_short', 'cloak_long'].includes(name)) {
    return armor(name, c);
  }
  if (name === 'bell' || name === 'relic_bell') return bell(name, c);
  if (['tome', 'scroll', 'chalice', 'relic_lamp', 'hourglass', 'feather', 'orb', 'mirror', 'key', 'crown_shard', 'snowflake', 'seed', 'relic_horn', 'relic_star'].includes(name)) {
    return relic(name, c);
  }
  if (['lamp_oil', 'flask', 'glue_bottle', 'dew_leaf', 'cake', 'charm_clover'].includes(name)) return consumable(name, c);
  if (name === 'fan') {
    return foldPoly([[32, 38], [5, 15], [6, 8], [13, 5], [28, 29], [21, 4], [29, 3],
      [33, 29], [38, 4], [46, 6], [38, 30], [54, 9], [61, 14], [37, 40],
      [37, 55], [32, 61], [27, 55], [27, 40]], 'vertical', c.base, c.fold) +
      polygon([[32, 38], [12, 12], [19, 9], [31, 34]], c.materialLight, edge) +
      polygon([[32, 38], [27, 7], [34, 7], [33, 35]], c.accent, edge) +
      polygon([[32, 38], [43, 9], [51, 12], [34, 37]], c.accentDark, edge) +
      strokePath('M32 38 L9 12 M32 38 L27 7 M32 38 L43 9 M32 38 L57 14', c.materialLight, 1.6) +
      foldPoly([[27, 39], [37, 39], [38, 56], [32, 61], [26, 56]], 'vertical', c.accent, c.accentDark) +
      accentGem(32, 39, 4, c);
  }
  if (name === 'claw') {
    const palm = foldPoly([[18, 30], [27, 25], [38, 26], [47, 33], [44, 45],
      [39, 54], [31, 60], [22, 53], [17, 43]], 'vertical', c.base, c.fold);
    const claws = [
      [[21, 33], [13, 27], [7, 13], [9, 6], [16, 9], [27, 27], [30, 35]],
      [[28, 30], [26, 19], [27, 7], [33, 2], [39, 7], [37, 24], [36, 34]],
      [[37, 32], [43, 22], [53, 14], [60, 16], [61, 24], [48, 37], [42, 42]],
    ];
    return palm + claws.map((points) => foldPoly(points, 'diagonal', c.materialLight, c.base)).join('') +
      solid([[20, 38], [34, 34], [46, 39], [43, 48], [31, 53], [20, 47]], c.accent) +
      accentGem(32, 42, 4.2, c) +
      strokePath('M12 12 L19 26 M32 8 L33 25 M55 20 L44 34', c.materialLight, 1.6);
  }
  return polygon([[12, 12], [52, 12], [52, 52], [12, 52]], c.base, edge) +
    polygon([[32, 12], [52, 12], [52, 52], [32, 52]], c.fold, edge) +
    strokePath('M32 12 L32 52', tint(c.fold, -.18), .8, .58);
}

const SHAPE_DRAW = Object.fromEntries(SHAPES.map((name) => [name, (colors) => drawShape(name, colors)]));
const RELIC_SHAPES = new Set([
  'chalice', 'relic_lamp', 'hourglass', 'feather', 'relic_bell', 'orb', 'key',
  'scroll', 'crown_shard', 'snowflake', 'seed', 'mirror', 'relic_horn', 'relic_star',
]);
const escapeXml = (value) => String(value).replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[ch]));

function palette(item, rarity) {
  const tierFromItem = Number.isInteger(item?.tier) && item.tier >= 0 && item.tier <= 5
    ? item.tier
    : -1;
  const tierFromRarity = RARITY_KEYS.indexOf(rarity);
  const tier = tierFromItem >= 0 ? tierFromItem : Math.max(0, tierFromRarity);
  const [base, materialLight] = MATERIALS[tier];
  const icon = item?.icon && typeof item.icon === 'object' ? item.icon : {};
  const hue = Number.isFinite(Number(icon.hue)) ? Number(icon.hue) : 34;
  const accentHue = Number.isFinite(Number(icon.accent)) ? Number(icon.accent) : hue + 34;
  const colorAt = (value, lightness) =>
    `hsl(${((value % 360) + 360) % 360} 68% ${lightness}%)`;
  const accent = colorAt(hue, 56);
  const accentLight = colorAt(accentHue, 72);
  const accentDark = colorAt(hue, 39);
  return {
    base,
    fold: tint(base, -.14),
    materialLight,
    accent,
    accentLight,
    accentDark,
    tier,
  };
}

function shadowArt(art) {
  return art.replace(/\b(fill|stroke)="([^"]*)"/g, (whole, attr, value) =>
    value === 'none' ? whole : `${attr}="#000000"`);
}

export function iconSVG(item, size = 48) {
  const icon = item?.icon && typeof item.icon === 'object' ? item.icon : {};
  const shape = SHAPE_DRAW[icon.shape] ? icon.shape : null;
  const rarity = RARITY_KEYS.includes(item?.rarity) ? item.rarity : 'common';
  const colors = palette(item, rarity);
  const art = shape ? SHAPE_DRAW[shape](colors) : drawShape('unknown', colors);
  const label = item?.name?.vi || item?.name?.en || shape || 'biểu tượng chưa rõ';
  const shimmer = rarity === 'legendary' || rarity === 'mystic';
  const aura = shimmer || RELIC_SHAPES.has(shape);
  const glow = aura
    ? `<circle cx="32" cy="32" r="29" fill="${MATERIALS[colors.tier][1]}" opacity="${shimmer ? '.14' : '.09'}"/>`
    : '';
  const sparks = shimmer
    ? `<polygon points="9,9 11,15 17,17 11,19 9,25 7,19 1,17 7,15" fill="${MATERIALS[colors.tier][1]}" opacity=".95"/><polygon points="55,39 57,45 63,47 57,49 55,55 53,49 47,47 53,45" fill="${MATERIALS[colors.tier][1]}" opacity=".95"/>`
    : '';
  const dimension = clamp(Number(size) || 48, 1, 512);
  return `<svg xmlns="${NS}" width="${dimension}" height="${dimension}" viewBox="0 0 64 64" role="img" aria-label="${escapeXml(label)}" data-rarity="${rarity}">${glow}<g transform="translate(2 2)" opacity=".22">${shadowArt(art)}</g><g${shimmer ? ' class="shimmer"' : ''}>${art}</g>${sparks}</svg>`;
}

export function iconEl(item, size = 48) {
  const svg = iconSVG(item, size);
  const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
  if (parsed.querySelector('parsererror')) throw new Error('SVG biểu tượng RPG không hợp lệ');
  return document.importNode(parsed.documentElement, true);
}
