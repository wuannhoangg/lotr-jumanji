import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { register } from 'node:module';

const threeUrl = new URL('../vendor/three/three.module.js', import.meta.url).href;
const paperUrl = new URL('../vendor/papercraft/', import.meta.url).href;
const loader = `export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'three') return { url: ${JSON.stringify(threeUrl)}, shortCircuit: true };
  if (specifier.startsWith('papercraft/')) return { url: new URL(specifier.slice(11), ${JSON.stringify(paperUrl)}).href, shortCircuit: true };
  return nextResolve(specifier, context);
}`;
register(`data:text/javascript,${encodeURIComponent(loader)}`, import.meta.url);
const [THREE, { ITEMS }, { applyGear, buildGear }] = await Promise.all([
  import('../vendor/three/three.module.js'),
  import('../src/rpg/data.js'),
  import('../src/rpg/gear3d.js'),
]);

const checked = spawnSync(process.execPath, ['--check', 'src/rpg/gear3d.js'], { encoding: 'utf8' });
assert.equal(checked.status, 0, checked.stderr || checked.stdout);

const slots = new Set(['weapon', 'offhand', 'head', 'body', 'hands', 'feet', 'cloak', 'relic', 'ring', 'amulet']);
const drawable = ITEMS.filter((item) => slots.has(item.slot));
assert.ok(drawable.length > 100, 'phải bao phủ dữ liệu trang bị');
for (const item of drawable) {
  const mesh = buildGear(item);
  assert.ok(mesh instanceof THREE.Group, `${item.key} dựng được`);
  assert.ok(mesh.children.length > 0, `${item.key} có hình giấy`);
}

const hero = new THREE.Group();
hero.userData.anchors = Object.fromEntries(['rightHand', 'leftHand', 'head', 'back', 'body', 'leftFoot', 'rightFoot'].map((name) => [name, new THREE.Group()]));
for (const anchor of Object.values(hero.userData.anchors)) hero.add(anchor);
const equip = Object.fromEntries([...slots].map((slot) => {
  const item = drawable.find((candidate) => candidate.slot === slot);
  return [slot, item ? { uid: `test-${item.key}`, key: item.key, enh: 0 } : null];
}));
applyGear(hero, equip);
const cached = hero.userData.gearCache.get('weapon').group;
applyGear(hero, equip);
assert.equal(hero.userData.gearCache.get('weapon').group, cached, 'không dựng lại cùng món');
hero.userData.fallen = true;
applyGear(hero, equip);
assert.equal(hero.userData.gearCache.get('weapon').group.visible, false, 'ẩn trang bị khi nhân vật gục');
const changed = { ...equip, weapon: { uid: 'new', key: drawable.find((item) => item.slot === 'weapon' && item.key !== equip.weapon.key).key, enh: 1 } };
applyGear(hero, changed);
assert.notEqual(hero.userData.gearCache.get('weapon').group, cached, 'thay món sẽ dựng lại');

console.log(`Đã kiểm tra ${drawable.length} món; bộ nhớ giả lập Node không cần document.`);
