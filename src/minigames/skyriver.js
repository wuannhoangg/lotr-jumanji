// Adapted from LittleJS Arcade (https://github.com/KilledByAPixel/LittleJSArcade/blob/main/games/riverStrike.html) Copyright (c) 2026 Frank Force, MIT License. Game logic reimplemented for Chronicles of the Paper Ring.

import {
  PALETTE,
  makeRng,
  drawPaperRect,
  drawPaperPoly,
  setupCanvas,
  createReadyGate,
  renderSpectator,
  drawPaperBanner,
  playSfx,
  attachPointerControls,
  perkOf,
  tierFromThresholds,
  haptic,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 480;
const H = 520;
const RUN_SECONDS = 35;
const PLAYER_Y = 414;
const SEGMENT = 84;
const BASE_SPEED = 104;
const SCORE_CUTS = [130, 300, 500, 760];

export default {
  id: 'skyriver',
  category: 'action',
  roles: ['trial', 'peril', 'trap', 'gate'],
  title: { vi: 'Bay Dọc Sông Giấy', en: 'Paper River Flight' },
  subtitle: { vi: 'Né bờ, bắn thuyền địch, nhặt nhiên liệu', en: 'Dodge the banks, sink boats, and collect fuel' },
  controls: {
    vi: '←/→ hoặc A/D: lái · ↑/↓: tăng/giảm tốc · Space: bắn',
    en: '←/→ or A/D: steer · ↑/↓: speed · Space: fire',
  },
  controlsTouch: {
    vi: 'Kéo ngang để lái · giữ BẮN · ▲▼ chỉnh tốc',
    en: 'Drag sideways to steer · hold FIRE · ▲▼ for speed',
  },
  credit: 'Papercraft adaptation of River Strike, LittleJS Arcade (MIT); game logic reimplemented.',
  howto: {
    goal: { vi: 'Bay hết dòng sông, bắn thuyền địch và gom nhiên liệu.', en: 'Fly the river, shoot enemy boats, and collect fuel.' },
    steps: [
      { vi: 'Lái trong lòng sông, tránh bờ và đảo đá.', en: 'Stay in the river and avoid the banks and islands.' },
      { vi: 'Bắn thuyền giấy để ghi điểm.', en: 'Shoot the paper boats to score.' },
      { vi: 'Lướt qua thùng vàng để tiếp nhiên liệu.', en: 'Fly over golden crates to refuel.' },
      { vi: 'Giữ thân tàu nguyên vẹn đến cuối dòng.', en: 'Keep your craft intact until the river ends.' },
    ],
    pc: { vi: '←/→ hoặc A/D: lái · ↑/↓: chỉnh tốc · Space: bắn', en: '←/→ or A/D: steer · ↑/↓: speed · Space: shoot' },
    touch: { vi: 'Kéo ngang trên sân để lái (hoặc ◀ ▶) · giữ BẮN · giữ ▲ ▼ để tăng, giảm tốc', en: 'Drag sideways to steer (or ◀ ▶) · hold FIRE · hold ▲ ▼ to speed up or slow down' },
    tiers: { vi: 'Bắn trúng nhiều mục tiêu, nhặt nhiên liệu và không va chạm.', en: 'Hit targets, collect fuel, and avoid collisions.' },
  },

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'easy' ? 'easy' : opts.difficulty === 'hard' ? 'hard' : 'normal';
    const rng = makeRng(opts.seed ?? 404);
    const perk = perkOf(opts);
    const cuts = SCORE_CUTS.map((cut) => Math.round(cut * (difficulty === 'easy' ? 0.84 : difficulty === 'hard' ? 1.16 : 1)));
    const touch = { left: false, right: false, fire: false, slower: false, faster: false };
    const touchButtons = [
      {
        side: 'left',
        dir: 'left',
        label: '◀',
        ariaLabel: isVi ? 'Lái sang trái' : 'Steer left',
        onDown: () => { touch.left = true; },
        onUp: () => { touch.left = false; },
      },
      {
        side: 'left',
        dir: 'right',
        label: '▶',
        ariaLabel: isVi ? 'Lái sang phải' : 'Steer right',
        onDown: () => { touch.right = true; },
        onUp: () => { touch.right = false; },
      },
      {
        side: 'left',
        dir: 'down',
        label: '▼',
        ariaLabel: isVi ? 'Giảm tốc' : 'Slow down',
        onDown: () => { touch.slower = true; },
        onUp: () => { touch.slower = false; },
      },
      {
        side: 'left',
        dir: 'up',
        label: '▲',
        ariaLabel: isVi ? 'Tăng tốc' : 'Speed up',
        onDown: () => { touch.faster = true; },
        onUp: () => { touch.faster = false; },
      },
      {
        side: 'right',
        label: isVi ? 'BẮN' : 'FIRE',
        ariaLabel: isVi ? 'Giữ để bắn' : 'Hold to fire',
        onDown: () => { touch.fire = true; fire(); },
        onUp: () => { touch.fire = false; },
        wide: true,
        primary: true,
      },
    ];
    const ui = setupCanvas(container, W, H, {
      touchButtons,
      touchHint: isVi ? 'Tránh bờ · nhặt thùng vàng' : 'Mind the banks · grab gold crates',
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const river = [{ y: 0, center: W / 2, width: 286 }];
    const objects = [];
    const bullets = [];
    const keys = new Set();
    let playerX = W / 2;
    let cameraCenter = W / 2;
    let speed = 1;
    let distance = 0;
    let spawnY = 250;
    let elapsed = 0;
    let timeLeft = RUN_SECONDS;
    let fuel = 76;
    let score = 0;
    let sunk = 0;
    let hits = 0;
    let hull = 2 + perk.life;
    let invulnerable = 0;
    let finishReason = '';
    let shotCooldown = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;
    let dragStartX = null;

    function ensureRiver(y) {
      while (river[river.length - 1].y < y) {
        const prev = river[river.length - 1];
        const width = Math.max(238, Math.min(322, prev.width + (rng() - 0.5) * 25));
        const margin = width / 2 + 28;
        const center = Math.max(margin, Math.min(W - margin, prev.center + (rng() - 0.5) * 96));
        river.push({ y: prev.y + SEGMENT, center, width });
      }
    }

    function riverAt(y) {
      const index = Math.max(0, Math.floor(y / SEGMENT));
      ensureRiver((index + 1) * SEGMENT);
      const a = river[index];
      const b = river[index + 1];
      const raw = Math.max(0, Math.min(1, (y - a.y) / SEGMENT));
      const t = raw * raw * (3 - 2 * raw);
      return {
        center: a.center + (b.center - a.center) * t,
        width: a.width + (b.width - a.width) * t,
      };
    }

    function toScreenX(x) {
      return x - cameraCenter + W / 2;
    }

    function addObject(type, y, x, extra = {}) {
      objects.push({
        type,
        x,
        y,
        w: type === 'boat' ? 38 : type === 'island' ? 46 : 34,
        h: type === 'boat' ? 25 : type === 'island' ? 34 : 24,
        alive: true,
        ...extra,
      });
    }

    function ensureObjects(yMax) {
      while (spawnY < yMax) {
        const bank = riverAt(spawnY);
        const safeWidth = bank.width * 0.7;
        const x = bank.center + (rng() - 0.5) * safeWidth;
        const roll = rng();
        addObject(roll < 0.66 ? 'boat' : 'island', spawnY, x);
        if (rng() < 0.29 + perk.luck * 0.7) {
          const fuelY = spawnY + 68;
          const fuelBank = riverAt(fuelY);
          addObject('fuel', fuelY, fuelBank.center + (rng() - 0.5) * fuelBank.width * 0.48);
        }
        spawnY += 216 + rng() * 36;
      }
    }

    function addScore(points) {
      score += Math.round(points * perk.gain);
    }

    function fire() {
      if (!gate.live || finished || shotCooldown > 0) return;
      shotCooldown = 0.32;
      bullets.push({ x: playerX, y: PLAYER_Y - 15, vy: 450 });
      playSfx(opts, 'shoot');
    }

    function finishGame(reason = '') {
      if (finished) return;
      finished = true;
      finishReason = reason;
      let tier = tierFromThresholds(score, cuts);
      if (tier === 'krillion' && (elapsed < RUN_SECONDS * 0.92 || hits > 0)) tier = 'deep';
      if (reason === 'fuel' && tier !== 'miss') {
        const order = ['miss', 'schooler', 'rare', 'deep', 'krillion'];
        tier = order[Math.max(0, order.indexOf(tier) - 1)];
      }
      const summary = isVi
        ? `Bắn hạ ${sunk} mục tiêu, ${score} điểm, va chạm ${hits} lần.`
        : `${sunk} targets sunk, ${score} points, ${hits} collisions.`;
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score, summary });
      }, 650);
    }

    function takeHit() {
      if (invulnerable > 0 || finished) return;
      hits += 1;
      hull -= 1;
      invulnerable = 1.45;
      fuel = Math.max(0, fuel - 10);
      playerX = W / 2;
      playSfx(opts, 'bad');
      haptic(20);
      if (hull <= 0) finishGame('collision');
    }

    function onKeyDown(e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const code = e.code;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'].includes(code)) {
        e.preventDefault();
        keys.add(code);
      }
    }

    function onKeyUp(e) {
      keys.delete(e.code);
    }
    window.addEventListener('keydown', onKeyDown, { signal });
    window.addEventListener('keyup', onKeyUp, { signal });

    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      onDown: (p) => {
        if (!gate.live) return;
        dragStartX = playerX;
        fire();
      },
      onMove: (p) => {
        if (!gate.live || dragStartX === null) return;
        playerX = dragStartX + p.dx;
      },
      onUp: () => { dragStartX = null; },
      onCancel: () => { dragStartX = null; },
      onTap: fire,
    });

    function updateHud() {
      const perkLabel = perkWords(isVi, { life: perk.life, slow: perk.slow < 0.999, gain: perk.gain > 1, luck: perk.luck > 0 });
      setHud([
        { label: isVi ? 'Điểm' : 'Score', value: score, accent: true },
        { label: isVi ? 'Nhiên liệu' : 'Fuel', value: `${Math.ceil(fuel)}%`, danger: fuel < 22 },
        { label: isVi ? 'Thân' : 'Hull', value: '♥'.repeat(Math.max(0, hull)), danger: hull <= 1 },
        { label: isVi ? 'Hạ' : 'Sunk', value: sunk },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 6 },
        ...(perkLabel ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perkLabel, highlight: true }] : []),
      ]);
    }

    function drawRiver() {
      ctx.fillStyle = '#42613b';
      ctx.fillRect(0, 0, W, H);
      const left = [];
      const right = [];
      const step = 12;
      for (let y = -step; y <= H + step; y += step) {
        const bank = riverAt(distance + (PLAYER_Y - y));
        left.push([toScreenX(bank.center - bank.width / 2), y]);
        right.push([toScreenX(bank.center + bank.width / 2), y]);
      }
      drawPaperPoly(ctx, [...left, ...right.slice().reverse()], '#6b9b9a', { lineWidth: 0, shadow: false });
      ctx.strokeStyle = '#c9a97a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      left.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
      ctx.beginPath();
      right.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,240,0.42)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 13; i++) {
        const y = ((i * 43 + distance * 0.55) % (H + 25)) - 12;
        const bank = riverAt(distance + (PLAYER_Y - y));
        const x = toScreenX(bank.center + Math.sin(i * 3.7) * bank.width * 0.28);
        ctx.beginPath();
        ctx.moveTo(x - 9, y);
        ctx.lineTo(x + 7, y + 3);
        ctx.stroke();
      }
    }

    function drawBoat(o, y) {
      drawPaperPoly(ctx, [
        [o.x - o.w / 2, y - o.h / 2], [o.x + o.w / 2, y - o.h / 2],
        [o.x + o.w / 2 - 7, y + o.h / 2], [o.x - o.w / 2 + 7, y + o.h / 2],
      ], PALETTE.accent, { lineWidth: 2, shadowOffsetY: 3, shadowBlur: 3 });
      drawPaperRect(ctx, o.x - 8, y - 10, 16, 9, PALETTE.paperLight, { radius: 2, lineWidth: 1, shadow: false });
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(o.x - 4, y - 8, 2, 2);
      ctx.fillRect(o.x + 2, y - 8, 2, 2);
    }

    function drawIsland(o, y) {
      drawPaperPoly(ctx, [
        [o.x - o.w / 2, y + 8], [o.x - o.w / 2 + 4, y - 8], [o.x - 8, y - o.h / 2],
        [o.x + 7, y - o.h / 2 + 4], [o.x + o.w / 2, y - 5], [o.x + o.w / 2 - 5, y + 9],
      ], '#657b43', { lineWidth: 2, shadowOffsetY: 3, shadowBlur: 3 });
      drawPaperPoly(ctx, [[o.x - 9, y - 8], [o.x, y - 22], [o.x + 11, y - 8]], PALETTE.moss, { lineWidth: 1.5, shadow: false });
    }

    function drawFuel(o, y) {
      drawPaperRect(ctx, o.x - 14, y - 10, 28, 20, PALETTE.gold, { radius: 3, lineWidth: 2, shadowOffsetY: 2, shadowBlur: 2 });
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(o.x - 3, y - 6, 6, 12);
      ctx.fillRect(o.x - 7, y - 2, 14, 4);
    }

    function drawPlayer() {
      if (invulnerable > 0 && Math.floor(elapsed * 12) % 2) return;
      ctx.save();
      ctx.translate(playerX, PLAYER_Y);
      drawPaperPoly(ctx, [[0, -25], [-11, 12], [0, 7], [11, 12]], PALETTE.paperLight, { lineWidth: 2, shadowOffsetY: 3, shadowBlur: 3 });
      drawPaperPoly(ctx, [[-7, 0], [-32, 13], [-25, 17], [0, 11], [25, 17], [32, 13], [7, 0]], PALETTE.kraft, { lineWidth: 2, shadowOffsetY: 2, shadowBlur: 2 });
      drawPaperRect(ctx, -4, -12, 8, 12, PALETTE.teal, { radius: 3, lineWidth: 1, shadow: false });
      ctx.restore();
    }

    function update(dt) {
      gate.update(dt);
      if (!gate.live || finished) return;

      elapsed += dt;
      timeLeft = Math.max(0, RUN_SECONDS - elapsed);
      invulnerable = Math.max(0, invulnerable - dt);
      shotCooldown = Math.max(0, shotCooldown - dt);

      const steer = (touch.right || keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0)
        - (touch.left || keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
      const faster = touch.faster || keys.has('ArrowUp') || keys.has('KeyW');
      const slower = touch.slower || keys.has('ArrowDown') || keys.has('KeyS');
      speed = Math.max(0.78, Math.min(1.24, speed + (faster ? 0.72 : slower ? -0.78 : (1 - speed) * 1.4) * dt));
      if (dragStartX === null) playerX += steer * 230 * dt;
      playerX = Math.max(20, Math.min(W - 20, playerX));

      const flow = BASE_SPEED * speed * perk.slow;
      distance += flow * dt;
      cameraCenter = riverAt(distance).center;
      fuel = Math.max(0, fuel - 1.72 * speed * perk.slow * dt);
      ensureObjects(distance + H + 280);

      if (touch.fire || keys.has('Space')) fire();
      for (const bullet of bullets) bullet.y -= bullet.vy * dt;

      for (const o of objects) {
        if (!o.alive) continue;
        const sy = PLAYER_Y - (o.y - distance);
        const screenX = toScreenX(o.x);
        if (o.type === 'fuel' && Math.abs(sy - PLAYER_Y) < 24 && Math.abs(screenX - playerX) < 27) {
          o.alive = false;
          fuel = Math.min(100, fuel + 31 + perk.luck * 80);
          addScore(22);
          playSfx(opts, 'good');
          continue;
        }
        if (o.type !== 'fuel' && sy > PLAYER_Y - 22 && sy < PLAYER_Y + 18
          && Math.abs(screenX - playerX) < o.w * 0.38 + 14) {
          o.alive = false;
          takeHit();
        }
      }

      for (const bullet of bullets) {
        if (bullet.dead) continue;
        const target = objects.find((o) => o.alive && o.type !== 'fuel'
          && Math.abs((PLAYER_Y - (o.y - distance)) - bullet.y) < o.h / 2 + 4
          && Math.abs(toScreenX(o.x) - bullet.x) < o.w / 2 + 3);
        if (target) {
          target.alive = false;
          bullet.dead = true;
          sunk += 1;
          addScore(target.type === 'boat' ? 50 : 34);
          playSfx(opts, 'good');
        }
      }
      bullets.splice(0, bullets.length, ...bullets.filter((b) => !b.dead && b.y > -20));
      objects.splice(0, objects.length, ...objects.filter((o) => o.alive && o.y - distance > -80));

      const banks = riverAt(distance);
      if (playerX < W / 2 - banks.width / 2 + 16 || playerX > W / 2 + banks.width / 2 - 16) takeHit();
      if (fuel <= 0) finishGame('fuel');
      else if (timeLeft <= 0) finishGame('time');
    }

    function draw() {
      drawRiver();
      for (const o of objects) {
        const y = PLAYER_Y - (o.y - distance);
        if (y < -40 || y > H + 40) continue;
        const screenObject = { ...o, x: toScreenX(o.x) };
        if (o.type === 'boat') drawBoat(screenObject, y);
        else if (o.type === 'island') drawIsland(screenObject, y);
        else drawFuel(screenObject, y);
      }
      for (const b of bullets) {
        drawPaperRect(ctx, b.x - 2, b.y - 7, 4, 14, PALETTE.paperLight, { radius: 2, lineWidth: 1, shadow: false });
      }
      drawPlayer();
      if (!gate.live && !finished) gate.draw(ctx, W, H);
      if (finished) {
        const title = isVi
          ? (finishReason === 'fuel' ? 'Hết nhiên liệu!' : finishReason === 'collision' ? 'Tàu giấy trúng đòn!' : 'Vượt hết dòng sông!')
          : (finishReason === 'fuel' ? 'Out of fuel!' : finishReason === 'collision' ? 'Craft damaged!' : 'River cleared!');
        drawPaperBanner(ctx, W, H, title, isVi ? `${score} điểm · ${sunk} mục tiêu` : `${score} points · ${sunk} targets`);
      }
      updateHud();
    }

    function loop(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      update(dt);
      draw();
      if (!finished) rafId = requestAnimationFrame(loop);
    }

    updateHud();
    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      ui.destroy();
    };
  },
};
