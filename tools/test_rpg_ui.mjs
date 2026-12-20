import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const source = await readFile(new URL('../src/rpg/ui.js', import.meta.url), 'utf8');
assert.match(source, /export function createRpgUI/);
assert.equal(typeof globalThis.document, 'undefined');
const { createRpgUI } = await import('../src/rpg/ui.js');
assert.equal(typeof createRpgUI, 'function');

let JSDOM;
try {
  ({ JSDOM } = await import('jsdom'));
} catch {
  console.log('jsdom chưa cài; đã kiểm cú pháp và import không cần DOM.');
  process.exit(0);
}

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
const { newRpg, addItem } = await import('../src/rpg/core.js');
const player = { id: 0, name: 'Thử', race: 'elf', color: '#537f70', rpg: newRpg('elf') };
player.rpg.level = 8;
player.rpg.gold = 500;
player.rpg.points = 1;
addItem(player, 'sword_0');
const state = { seed: 12, players: [player] };
const ui = createRpgUI({
  getState: () => state, getLang: () => 'vi', mySeats: () => [0],
  canAct: () => true, atHaven: () => true, regionOf: () => 0,
  act: async () => ({ ok: true }),
});
document.body.append(ui.el);
ui.open(0);
assert.equal(ui.isOpen(), true);
assert.ok(document.querySelector('[role="dialog"]'));
ui.close();
assert.equal(ui.isOpen(), false);
dom.window.close();
console.log('Kiểm thử giao diện RPG đạt.');
