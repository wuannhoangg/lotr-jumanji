import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { ITEM_BY_KEY } from './data.js';

const D = P2.draw2;
const TIER_COLORS = ['#896b50', '#89978e', '#5d8eae', '#9270b1', '#d2a13c', '#c94d73'];
const GEAR_SCALE = 0.72;
let PAPER = null;

export function setGearPaper(paper) { PAPER = paper; }

const poly = (g, ink, color, points) => { g.fillStyle = ink(color); D.poly(g, points); };
const rect = (g, ink, color, x, y, w, h, r = 0) => { g.fillStyle = ink(color); D.rect(g, x, y, w, h, r); };

function gearDrawing(item, main, accent) {
  const shape = item.icon?.shape || '';
  const wood = '#78502f', metal = '#e7dfc9', dark = '#44372e';
  return (g, ink) => {
    g.fillStyle = ink(main);
    if (item.slot === 'weapon') {
      rect(g, ink, wood, -0.07, 0, 0.14, 0.48, 0.04);
      rect(g, ink, accent, -0.19, 0.42, 0.38, 0.07, 0.025);
      if (shape === 'greatsword') poly(g, ink, main, [[-0.08, 0.46], [-0.27, 0.56], [-0.2, 1.15], [0, 1.42], [0.2, 1.15], [0.27, 0.56], [0.08, 0.46]]);
      else if (shape === 'dagger' || shape === 'claw') {
        poly(g, ink, main, [[-0.07, 0.46], [-0.19, 0.58], [-0.11, 1.13], [0, 1.34], [0.11, 1.13], [0.19, 0.58], [0.07, 0.46]]);
        if (shape === 'claw') {
          for (const x of [-0.2, 0, 0.2]) poly(g, ink, accent, [[x - 0.035, 0.18], [x + 0.035, 0.18], [x + 0.045, 0.66], [x, 0.94], [x - 0.06, 0.66]]);
        }
      } else if (shape === 'axe' || shape === 'greataxe') {
        const s = shape === 'greataxe' ? 1.25 : 1;
        poly(g, ink, main, [[0.02, 0.55], [0.1, 0.92 * s], [0.43 * s, 1.12 * s], [0.54 * s, 0.9], [0.37 * s, 0.61], [0.12, 0.48]]);
        poly(g, ink, accent, [[0.15, 0.66], [0.4 * s, 0.93], [0.32 * s, 0.76]]);
      } else if (shape === 'hammer') {
        rect(g, ink, main, -0.3, 0.86, 0.6, 0.33, 0.08);
        poly(g, ink, accent, [[-0.22, 1.2], [0.2, 1.2], [0.13, 1.34], [-0.14, 1.34]]);
      } else if (shape === 'spear') {
        poly(g, ink, main, [[-0.12, 0.97], [0, 1.48], [0.12, 0.97], [0, 0.79]]);
        rect(g, ink, accent, -0.12, 0.88, 0.24, 0.07);
      } else if (shape === 'bow') {
        poly(g, ink, main, [[-0.08, 0.13], [-0.28, 0.37], [-0.31, 0.8], [-0.2, 1.18], [0, 1.4], [0.2, 1.18], [0.31, 0.8], [0.28, 0.37], [0.08, 0.13], [0.18, 0.42], [0.2, 0.8], [0.14, 1.08], [0, 1.24], [-0.14, 1.08], [-0.2, 0.8], [-0.18, 0.42]]);
        rect(g, ink, metal, -0.015, 0.18, 0.03, 1.1);
      } else if (shape === 'crossbow') {
        rect(g, ink, wood, -0.31, 0.78, 0.62, 0.12, 0.035);
        poly(g, ink, main, [[-0.31, 0.83], [-0.46, 1.08], [-0.4, 1.14], [-0.1, 0.9], [0, 0.94], [0.1, 0.9], [0.4, 1.14], [0.46, 1.08], [0.31, 0.83]]);
        rect(g, ink, metal, -0.02, 0.84, 0.04, 0.5);
      } else if (shape === 'staff' || shape === 'wand') {
        rect(g, ink, wood, shape === 'wand' ? -0.035 : -0.075, 0.05, shape === 'wand' ? 0.07 : 0.15, shape === 'wand' ? 0.93 : 1.23, 0.035);
        if (shape === 'staff') poly(g, ink, accent, [[-0.2, 1.23], [-0.11, 1.48], [0, 1.58], [0.11, 1.48], [0.2, 1.23], [0, 1.31]]);
        else poly(g, ink, accent, [[-0.11, 1.02], [0, 1.23], [0.11, 1.02], [0, 0.93]]);
      } else if (shape === 'tome') {
        poly(g, ink, main, [[-0.28, 0.1], [0, 0.18], [0.28, 0.1], [0.28, 0.83], [0, 0.9], [-0.28, 0.83]]);
        rect(g, ink, accent, -0.025, 0.18, 0.05, 0.67);
        poly(g, ink, metal, [[-0.18, 0.58], [0, 0.72], [0.18, 0.58], [0, 0.42]]);
      } else if (shape === 'bell') {
        poly(g, ink, main, [[-0.09, 0.34], [-0.13, 0.76], [-0.26, 0.98], [0.26, 0.98], [0.13, 0.76], [0.09, 0.34]]);
        rect(g, ink, accent, -0.11, 1, 0.22, 0.08, 0.03);
        rect(g, ink, metal, -0.2, 0.52, 0.4, 0.055);
      } else if (shape === 'whip') {
        poly(g, ink, wood, [[-0.08, 0], [0.08, 0], [0.12, 0.27], [0.05, 0.4], [0.23, 0.61], [0.18, 0.7], [-0.02, 0.48], [-0.04, 0.34]]);
        poly(g, ink, main, [[0.08, 0.25], [0.27, 0.51], [0.29, 0.84], [0.19, 1.14], [0.13, 1.1], [0.22, 0.81], [0.2, 0.57], [0.02, 0.32]]);
      } else if (shape === 'fan') {
        poly(g, ink, wood, [[-0.035, 0.12], [0.035, 0.12], [0.08, 0.62], [-0.08, 0.62]]);
        poly(g, ink, main, [[0, 0.55], [-0.42, 1.12], [-0.3, 1.3], [0, 1.18], [0.3, 1.3], [0.42, 1.12]]);
        for (const x of [-0.25, 0, 0.25]) rect(g, ink, accent, x - 0.018, 0.86, 0.036, 0.36);
      } else {
        poly(g, ink, main, [[-0.08, 0.46], [-0.18, 0.61], [-0.1, 1.1], [0, 1.37], [0.1, 1.1], [0.18, 0.61], [0.08, 0.46]]);
        poly(g, ink, accent, [[-0.1, 0.45], [0.1, 0.45], [0.07, 0.58], [-0.07, 0.58]]);
      }
      if (['sword', 'greatsword', 'dagger'].includes(shape)) {
        poly(g, ink, metal, [[-0.055, 0.57], [-0.02, 0.58], [-0.02, 1.05], [0, 1.27], [-0.09, 1.05]]);
        rect(g, ink, accent, -0.18, 0.46, 0.36, 0.07, 0.025);
      }
    } else if (item.slot === 'offhand') {
      if (shape === 'lantern') {
        poly(g, ink, accent, [[-0.16, 0.95], [-0.16, 0.38], [0, 0.2], [0.16, 0.38], [0.16, 0.95]]);
        rect(g, ink, main, -0.23, 0.31, 0.46, 0.08, 0.03);
        rect(g, ink, main, -0.23, 0.95, 0.46, 0.08, 0.03);
        poly(g, ink, main, [[-0.13, 0.98], [-0.1, 1.16], [0.1, 1.16], [0.13, 0.98]]);
        poly(g, ink, '#ffd978', [[-0.04, 0.46], [0, 0.78], [0.05, 0.46], [0, 0.36]]);
      } else {
        const w = shape === 'shield_tower' ? 0.56 : shape === 'shield_small' ? 0.39 : 0.48;
        const h = shape === 'shield_tower' ? 0.92 : 0.75;
        poly(g, ink, main, [[-w / 2, h], [w / 2, h], [w * 0.47, h * 0.42], [0, 0], [-w * 0.47, h * 0.42]]);
        poly(g, ink, accent, [[-w * 0.32, h * 0.82], [w * 0.32, h * 0.82], [w * 0.27, h * 0.45], [0, h * 0.12], [-w * 0.27, h * 0.45]]);
        rect(g, ink, metal, -0.025, h * 0.18, 0.05, h * 0.65);
      }
    } else if (item.slot === 'head') {
      if (shape === 'hat_cloth') {
        poly(g, ink, main, [[-0.34, 0.18], [-0.3, 0.31], [-0.18, 0.35], [-0.14, 0.7], [0, 1.02], [0.14, 0.7], [0.18, 0.35], [0.3, 0.31], [0.34, 0.18]]);
        rect(g, ink, accent, -0.3, 0.31, 0.6, 0.08, 0.03);
      } else if (shape === 'cap_leather') {
        poly(g, ink, main, [[-0.32, 0.22], [-0.28, 0.57], [-0.14, 0.79], [0.1, 0.83], [0.29, 0.64], [0.34, 0.21], [0, 0.34]]);
        poly(g, ink, accent, [[0, 0.35], [0.35, 0.22], [0.2, 0.13], [-0.22, 0.16]]);
      } else {
        poly(g, ink, main, [[-0.34, 0.18], [-0.3, 0.62], [-0.2, 0.83], [-0.12, 0.96], [0, 0.9], [0.12, 0.96], [0.2, 0.83], [0.3, 0.62], [0.34, 0.18]]);
        rect(g, ink, accent, -0.31, 0.2, 0.62, 0.1, 0.03);
        rect(g, ink, dark, -0.04, 0.37, 0.08, 0.4, 0.02);
      }
    } else if (item.slot === 'cloak') {
      poly(g, ink, main, [[-0.2, 1.03], [0.2, 1.03], [0.31, 0.78], [0.38, 0.1], [0.19, 0.22], [0, 0.08], [-0.19, 0.22], [-0.38, 0.1], [-0.31, 0.78]]);
      poly(g, ink, accent, [[-0.12, 0.83], [0, 0.68], [0.12, 0.83], [0.19, 0.19], [0, 0.31], [-0.19, 0.19]]);
      rect(g, ink, metal, -0.1, 0.91, 0.2, 0.07, 0.03);
    } else if (item.slot === 'body') {
      poly(g, ink, main, [[-0.24, 0.88], [-0.42, 0.74], [-0.32, 0.52], [-0.27, 0.08], [0.27, 0.08], [0.32, 0.52], [0.42, 0.74], [0.24, 0.88], [0.12, 0.66], [-0.12, 0.66]]);
      poly(g, ink, accent, [[-0.1, 0.65], [0.1, 0.65], [0.24, 0.08], [-0.24, 0.08]]);
      rect(g, ink, metal, -0.28, 0.45, 0.56, 0.055);
      for (const y of [0.33, 0.2]) rect(g, ink, accent, -0.035, y, 0.07, 0.04, 0.015);
    } else if (item.slot === 'hands') {
      poly(g, ink, main, [[-0.16, 0], [0.16, 0], [0.18, 0.22], [0.13, 0.5], [0.21, 0.7], [0.14, 0.83], [0.07, 0.74], [0, 0.9], [-0.07, 0.75], [-0.15, 0.82], [-0.19, 0.68], [-0.13, 0.46]]);
      rect(g, ink, accent, -0.17, 0.19, 0.34, 0.1, 0.025);
    } else if (item.slot === 'feet') {
      poly(g, ink, main, [[-0.18, 0.07], [0.17, 0.07], [0.2, 0.28], [0.12, 0.62], [0.08, 0.78], [-0.11, 0.78], [-0.15, 0.55]]);
      poly(g, ink, accent, [[-0.17, 0.06], [0.19, 0.06], [0.21, 0.18], [-0.18, 0.18]]);
      rect(g, ink, metal, -0.14, 0.34, 0.28, 0.06, 0.02);
    } else if (item.slot === 'ring' || item.slot === 'amulet') {
      D.ell(g, 0, 0.44, 0.22, 0.28);
      D.ell(g, 0, 0.44, 0.1, 0.15);
      poly(g, ink, accent, [[-0.13, 0.75], [0, 0.97], [0.13, 0.75], [0, 0.66]]);
      if (item.slot === 'amulet') {
        poly(g, ink, main, [[-0.18, 0.87], [0.18, 0.87], [0.14, 0.2], [0, 0.06], [-0.14, 0.2]]);
        rect(g, ink, metal, -0.025, 0.76, 0.05, 0.27);
      }
    } else if (item.slot === 'relic') {
      if (shape.includes('chalice')) {
        poly(g, ink, main, [[-0.24, 0.85], [0.24, 0.85], [0.16, 0.43], [0.08, 0.35], [0.08, 0.15], [0.2, 0.11], [0.2, 0.04], [-0.2, 0.04], [-0.2, 0.11], [-0.08, 0.15], [-0.08, 0.35], [-0.16, 0.43]]);
      } else if (shape.includes('hourglass')) {
        poly(g, ink, main, [[-0.22, 1], [0.22, 1], [0.18, 0.82], [0.05, 0.58], [0.18, 0.34], [0.22, 0.12], [-0.22, 0.12], [-0.18, 0.34], [-0.05, 0.58], [-0.18, 0.82]]);
        rect(g, ink, accent, -0.27, 0.94, 0.54, 0.1, 0.025); rect(g, ink, accent, -0.27, 0.08, 0.54, 0.1, 0.025);
      } else if (shape.includes('feather')) {
        poly(g, ink, main, [[-0.15, 0.08], [-0.06, 0.59], [-0.29, 1.08], [-0.05, 1.22], [0.26, 0.93], [0.16, 0.48], [0.08, 0.13]]);
        rect(g, ink, accent, -0.015, 0.18, 0.03, 0.85);
      } else if (shape.includes('snowflake') || shape.includes('star')) {
        poly(g, ink, main, [[0, 1.25], [0.14, 0.77], [0.5, 1.02], [0.25, 0.62], [0.68, 0.53], [0.25, 0.42], [0.48, 0.04], [0.12, 0.3], [0, 0], [-0.12, 0.3], [-0.48, 0.04], [-0.25, 0.42], [-0.68, 0.53], [-0.25, 0.62], [-0.5, 1.02], [-0.14, 0.77]]);
      } else if (shape.includes('mirror')) {
        poly(g, ink, main, [[-0.31, 0.1], [-0.31, 0.8], [0, 1.1], [0.31, 0.8], [0.31, 0.1]]);
        poly(g, ink, accent, [[-0.2, 0.2], [-0.2, 0.76], [0, 0.94], [0.2, 0.76], [0.2, 0.2]]);
        rect(g, ink, wood, -0.08, 0, 0.16, 0.14, 0.025);
      } else if (shape.includes('seed')) {
        poly(g, ink, main, [[0, 0.02], [-0.34, 0.35], [-0.23, 0.82], [0, 1.12], [0.23, 0.82], [0.34, 0.35]]);
        poly(g, ink, accent, [[0, 0.12], [0.04, 0.78], [0.24, 0.92], [0.14, 0.55]]);
      } else if (shape.includes('orb')) {
        D.ell(g, 0, 0.61, 0.37, 0.43); 
        poly(g, ink, accent, [[-0.12, 0.83], [-0.02, 0.99], [0.1, 0.81], [0.02, 0.67]]);
        rect(g, ink, metal, -0.23, 0.13, 0.46, 0.07, 0.02);
      } else if (shape.includes('key')) {
        D.ell(g, 0, 0.99, 0.21, 0.21);
        D.ell(g, 0, 0.99, 0.09, 0.1);
        rect(g, ink, main, -0.045, 0.17, 0.09, 0.68);
        rect(g, ink, accent, -0.04, 0.2, 0.28, 0.08);
      } else if (shape.includes('scroll')) {
        rect(g, ink, main, -0.23, 0.19, 0.46, 0.74, 0.06);
        rect(g, ink, accent, -0.28, 0.16, 0.56, 0.11, 0.04);
        rect(g, ink, accent, -0.28, 0.85, 0.56, 0.11, 0.04);
        for (const y of [0.43, 0.56, 0.69]) rect(g, ink, dark, -0.14, y, 0.28, 0.025);
      } else {
        poly(g, ink, main, [[-0.25, 0.12], [0.25, 0.12], [0.25, 0.65], [0.12, 0.9], [0, 1.18], [-0.12, 0.9], [-0.25, 0.65]]);
        poly(g, ink, accent, [[-0.13, 0.52], [0, 0.76], [0.13, 0.52], [0, 0.3]]);
      }
    }
  };
}

function dimensions(item) {
  if (item.slot === 'weapon') return { w: 1.25, h: 1.7 };
  if (item.slot === 'offhand') return { w: 1.1, h: 1.3 };
  if (item.slot === 'head') return { w: 1.05, h: 1.25 };
  if (item.slot === 'cloak') return { w: 1.15, h: 1.3 };
  if (item.slot === 'body') return { w: 1, h: 1 };
  if (item.slot === 'hands' || item.slot === 'feet') return { w: 0.8, h: 1 };
  return { w: 1.3, h: 1.45 };
}

function addPaperCard(parent, item, color, accent, name, size) {
  const [pts, paint] = P2.drawnPiece(gearDrawing(item, color, accent), { ...size, res: 28, name });
  const mesh = makeCard(pts, {
    paint, paper: PAPER, pxPerUnit: 48, back: 'mirror', seed: item.tier * 37 + item.icon?.hue || 1,
    thickness: 0.045, edgeWidth: 0.035, effects: 0,
  });
  parent.add(mesh);
  return mesh;
}

function anchorFor(item) {
  if (item.slot === 'weapon') return 'rightHand';
  if (item.slot === 'offhand') return 'leftHand';
  if (item.slot === 'head') return 'head';
  if (item.slot === 'cloak') return 'back';
  if (item.slot === 'body') return 'body';
  if (item.slot === 'hands') return 'rightHand';
  if (item.slot === 'feet') return 'rightFoot';
  if (item.slot === 'relic') return 'relic';
  if (item.slot === 'ring') return 'leftHand';
  if (item.slot === 'amulet') return 'body';
  return null;
}

function headlessGear(item) {
  const shape = new THREE.Shape();
  const w = item.slot === 'weapon' ? 0.22 : 0.34;
  const h = item.slot === 'weapon' ? 1.15 : 0.82;
  shape.moveTo(-w, 0); shape.lineTo(w, 0); shape.lineTo(w * 0.82, h * 0.72);
  shape.lineTo(0, h); shape.lineTo(-w * 0.82, h * 0.72); shape.closePath();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color: TIER_COLORS[Math.max(0, Math.min(5, Number(item.tier) || 0))], side: THREE.DoubleSide }),
  ));
  group.scale.setScalar(GEAR_SCALE);
  return group;
}

export function buildGear(item) {
  if (!item || typeof item.key !== 'string' || !ITEM_BY_KEY.has(item.key)) throw new Error('unknown_gear');
  if (!PAPER && typeof document === 'undefined') return headlessGear(item);
  if (!PAPER) throw new Error('gear_paper_unavailable');
  const group = new THREE.Group();
  const tier = Math.max(0, Math.min(5, Number(item.tier) || 0));
  const color = TIER_COLORS[tier];
  const accent = new THREE.Color().setHSL(((Number(item.icon?.hue) || 35) % 360) / 360, 0.48, 0.68).getStyle();
  const dims = dimensions(item);
  addPaperCard(group, item, color, accent, item.key, dims);
  group.scale.setScalar(GEAR_SCALE);
  group.userData.sharedPaper = PAPER;
  group.userData.slot = item.slot;

  if (item.rarity === 'legendary') {
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.57, 20),
      new THREE.MeshBasicMaterial({ color: '#f5cb58', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
    );
    aura.position.set(0, 0.65, -0.06);
    group.add(aura);
  } else if (item.rarity === 'mystic') {
    const particleMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const particles = [];
    for (let i = 0; i < 3; i++) {
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), particleMat);
      group.add(mesh); particles.push(mesh);
    }
    group.userData.particles = particles;
  }
  return group;
}

function disposeGear(group) {
  const shared = new Set([group.userData.sharedPaper?.map, group.userData.sharedPaper?.normalMap].filter(Boolean));
  const disposedTextures = new Set();
  group.traverse((node) => {
    node.geometry?.dispose?.();
    const mats = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
    for (const mat of mats) {
      for (const value of Object.values(mat)) {
        if (value?.isTexture && !shared.has(value) && !disposedTextures.has(value)) {
          disposedTextures.add(value); value.dispose();
        }
      }
      mat.dispose();
    }
  });
}

function gearEntry(inst, slot) {
  if (!inst || typeof inst.key !== 'string') return null;
  const item = ITEM_BY_KEY.get(inst.key);
  return item?.slot === slot ? { inst, item, signature: `${inst.uid ?? ''}:${item.key}:${Math.max(0, Number(inst.enh) || 0)}` } : null;
}

export function applyGear(heroGroup, equip = {}) {
  const anchors = heroGroup?.userData?.anchors;
  if (!heroGroup?.isObject3D || !anchors) return;
  const cache = heroGroup.userData.gearCache ||= new Map();
  const slots = ['weapon', 'offhand', 'head', 'body', 'hands', 'feet', 'cloak', 'relic', 'ring', 'amulet'];
  for (const slot of slots) {
    const next = gearEntry(equip?.[slot], slot);
    const prev = cache.get(slot);
    if (prev?.signature === next?.signature) continue;
    if (prev) {
      prev.anchor.remove(prev.group);
      disposeGear(prev.group);
      cache.delete(slot);
    }
    if (!next) continue;
    const anchorName = anchorFor(next.item);
    let target = anchors[anchorName];
    if (slot === 'relic' && !target) {
      target = new THREE.Group();
      target.position.set(0.78, 2.12, 0.18);
      heroGroup.add(target);
      anchors.relic = target;
    }
    if (!target) continue;
    const group = buildGear(next.item);
    if (slot === 'weapon') group.rotation.z = 0.16;
    if (slot === 'offhand') group.rotation.z = -0.1;
    if (slot === 'head') group.position.set(0, 0.02, 0);
    if (slot === 'cloak') group.position.set(0, 0.05, -0.02);
    if (slot === 'body') group.position.set(0, -0.35, 0.02);
    if (slot === 'hands') group.scale.multiplyScalar(0.5);
    if (slot === 'feet') group.scale.multiplyScalar(0.55);
    if (slot === 'relic') group.scale.multiplyScalar(0.55);
    if (slot === 'ring') { group.scale.multiplyScalar(0.28); group.position.set(-0.15, 0.1, 0.12); }
    if (slot === 'amulet') { group.scale.multiplyScalar(0.38); group.position.set(0, -0.3, 0.18); }
    target.add(group);
    cache.set(slot, { signature: next.signature, anchor: target, group });
  }
  const pieces = [...cache.values()];
  heroGroup.userData.gearTick = (dt, t) => {
    for (const { group } of pieces) {
      if (group.userData.slot === 'relic') {
        group.position.y = 0.08 * Math.sin(t * 1.4);
        group.rotation.y = t * 0.45;
      }
      const particles = group.userData.particles;
      if (particles) particles.forEach((particle, i) => {
        const a = t * 1.3 + i * Math.PI * 2 / particles.length;
        particle.position.set(Math.cos(a) * 0.52, 0.66 + Math.sin(a * 1.1) * 0.42, 0.12);
      });
    }
  };
  for (const { group } of pieces) group.visible = !heroGroup.userData.fallen;
}
