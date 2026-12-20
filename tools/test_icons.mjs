import assert from 'node:assert/strict';
import { iconSVG, SHAPES } from '../src/rpg/icons.js';

const RARITIES = ['common', 'fine', 'rare', 'epic', 'legendary', 'mystic'];
const MATERIALS = ['#8a5a34', '#7d8a96', '#3f78b5', '#7a4fc2', '#c8921a', '#c2336e'];
const allowed = new Set(['svg', 'defs', 'filter', 'feDropShadow', 'g', 'path', 'polygon', 'circle']);
const FULL_COVERAGE = new Set([
  'hammer', 'spear', 'dagger', 'axe', 'greataxe', 'wand', 'crossbow', 'fan', 'claw',
  'gloves', 'gauntlets', 'boots_soft', 'boots_iron', 'cloak_short', 'cloak_long',
  'relic_horn', 'seed', 'mirror', 'relic_bell',
]);

function assertWellFormed(svg) {
  assert.ok(svg.length > 0, 'SVG không được để trống');
  assert.match(svg, /<svg\b[^>]*\bviewBox="0 0 64 64"/, 'SVG cần đúng khung nhìn');
  const tags = svg.match(/<\/?[A-Za-z][^>]*>/g) || [];
  assert.equal(tags.join(''), svg, 'SVG không được chứa chữ ngoài thẻ');
  const stack = [];
  for (const tag of tags) {
    const match = /^<(\/)?([A-Za-z][A-Za-z0-9]*)(?:\s+[^<>]*?)?(\/?)>$/.exec(tag);
    assert.ok(match, `Thẻ SVG không hợp lệ: ${tag}`);
    const [, closing, name, selfClosing] = match;
    assert.ok(allowed.has(name), `Thẻ SVG không được phép: ${name}`);
    if (closing) {
      assert.equal(stack.pop(), name, `Thẻ đóng không khớp: ${name}`);
    } else if (!selfClosing) {
      stack.push(name);
    }
  }
  assert.deepEqual(stack, [], 'SVG còn thẻ chưa đóng');
}

function assertViewBoxCoverage(svg, shape, minimum = 44.8) {
  const coordinates = [];
  for (const [, value] of svg.matchAll(/(?:points|d)="([^"]*)"/g)) {
    const numbers = value.match(/-?\d*\.?\d+/g)?.map(Number) || [];
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      coordinates.push([numbers[i], numbers[i + 1]]);
    }
  }
  for (const [, cx, cy, radius] of svg.matchAll(/<circle\b[^>]*\bcx="([^"]+)"[^>]*\bcy="([^"]+)"[^>]*\br="([^"]+)"/g)) {
    const x = Number(cx);
    const y = Number(cy);
    const r = Number(radius);
    coordinates.push([x - r, y - r], [x + r, y + r]);
  }
  assert.ok(coordinates.length > 0, `${shape} cần có hình học để đo`);
  const xs = coordinates.map(([x]) => x);
  const ys = coordinates.map(([, y]) => y);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  assert.ok(width >= minimum, `${shape} chỉ rộng ${width.toFixed(1)} đơn vị`);
  assert.ok(height >= minimum, `${shape} chỉ cao ${height.toFixed(1)} đơn vị`);
}

assert.equal(SHAPES.length, 56, 'Danh sách cần đủ 56 hình');
assert.equal(new Set(SHAPES).size, SHAPES.length, 'Tên hình không được trùng');
for (const [tier, rarity] of RARITIES.entries()) {
  for (const shape of SHAPES) {
    const svg = iconSVG({ icon: { shape, hue: 212, accent: 32 }, rarity, tier }, 96);
    assertWellFormed(svg);
    assertViewBoxCoverage(svg, shape, FULL_COVERAGE.has(shape) ? 48 : 44.8);
    assert.ok(svg.includes(MATERIALS[tier]), `${shape} bậc ${tier} cần dùng màu chất liệu tương ứng`);
  }
}
assertWellFormed(iconSVG({ icon: { shape: 'unlisted_shape' }, rarity: 'mystic' }));
assert.ok(iconSVG({ icon: { shape: 'sword' }, rarity: 'epic' }).includes(MATERIALS[3]), 'Thiếu bậc thì suy ra từ độ hiếm');
assert.ok(iconSVG({ icon: { shape: 'sword' }, rarity: 'common', tier: 5 }).includes(MATERIALS[5]), 'Bậc có sẵn phải được ưu tiên');
assert.ok(iconSVG({ icon: { shape: 'sword' }, name: { vi: '</svg><script>' } }).includes('&lt;/svg&gt;&lt;script&gt;'), 'Nhãn cần được thoát ký tự XML');
console.log(`Đã kiểm tra ${SHAPES.length} hình × ${RARITIES.length} độ hiếm, kích thước hình và hình thay thế.`);
