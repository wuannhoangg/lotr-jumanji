// Adapted from LittleJS Arcade Speedway (https://github.com/KilledByAPixel/LittleJSArcade) Copyright (c) 2026 Frank Force, MIT License. Game logic reimplemented for Chronicles of the Paper Ring.

import {
  PALETTE,
  makeRng,
  drawPaperRect,
  drawPaperPoly,
  drawPaperBanner,
  setupCanvas,
  createReadyGate,
  renderSpectator,
  playSfx,
  attachPointerControls,
  perkOf,
  haptic,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 520;
const H = 420;
const DURATION = 35;
const PLAYER_Y = 350;

export default {
  id: 'speedway',
  category: 'action',
  roles: ['trial', 'peril', 'trap', 'gate'],
  title: { vi: 'Đua Xe Giấy', en: 'Paper Speedway' },
  subtitle: { vi: 'Lách xe, vượt đối thủ, chạm mốc đích', en: 'Dodge traffic and race to the finish' },
  controls: {
    vi: '←/→ hoặc A/D: đổi làn · giữ ↑/W: ga · ↓/S: phanh',
    en: '←/→ or A/D: change lanes · hold ↑/W: gas · ↓/S: brake',
  },
  controlsTouch: {
    vi: 'Kéo ngang để lái hoặc chạm ◀ ▶, giữ GA để tăng tốc',
    en: 'Drag to steer or tap ◀ ▶; hold GAS to speed up',
  },
  credit: 'Adapted from LittleJS Arcade Speedway (MIT); original papercraft adaptation',
  howto: {
    goal: {
      vi: 'Vượt xe trên đường đua và chạm mốc trước khi hết giờ.',
      en: 'Pass rival cars and reach the finish before time runs out.',
    },
    steps: [
      { vi: 'Giữ ga để tăng tốc.', en: 'Hold the gas to build speed.' },
      { vi: 'Lái sang bên để vượt xe; đừng va chạm.', en: 'Steer around rivals to pass without crashing.' },
      { vi: 'Giữ nhịp nhanh để chạm mốc đích.', en: 'Keep your pace up to reach the finish.' },
    ],
    pc: {
      vi: '←/→ hoặc A/D: đổi làn · ↑/W: ga · ↓/S: phanh · rê chuột: lái, giữ chuột trái: ga',
      en: '←/→ or A/D: change lanes · ↑/W: gas · ↓/S: brake · move mouse to steer, hold left button for gas',
    },
    touch: {
      vi: 'Kéo ngang trên đường để lái, hoặc chạm ◀ ▶ để đổi làn · giữ GA để tăng tốc, PHANH để giảm',
      en: 'Drag sideways on the road to steer, or tap ◀ ▶ to change lanes · hold GAS, BRAKE to slow',
    },
    tiers: {
      vi: 'Vượt nhiều xe, về đích nhanh và giữ nguyên tim để đạt hạng cao.',
      en: 'Pass rivals, finish quickly, and keep your hearts for a high rank.',
    },
  },

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'easy' || opts.difficulty === 'hard' ? opts.difficulty : 'normal';
    const rng = makeRng(opts.seed ?? 1414);
    const perk = perkOf(opts);
    const targetDistance = difficulty === 'easy' ? 6300 : difficulty === 'hard' ? 8500 : 7400;
    const startLives = Math.min(5, 3 + perk.life);
    const cuts = (difficulty === 'easy' ? [0.51, 0.68, 0.83, 0.97]
      : difficulty === 'hard' ? [0.62, 0.79, 0.92, 0.995]
        : [0.56, 0.73, 0.88, 0.985]);
    const touch = { gas: false, brake: false };
    const touchButtons = [
      { side: 'left', dir: 'left', label: '◀', ariaLabel: isVi ? 'Lái sang trái' : 'Steer left', grow: true, onDown: () => changeLane(-1) },
      { side: 'left', dir: 'right', label: '▶', ariaLabel: isVi ? 'Lái sang phải' : 'Steer right', grow: true, onDown: () => changeLane(1) },
      { side: 'right', label: isVi ? 'PHANH' : 'BRAKE', ariaLabel: isVi ? 'Phanh' : 'Brake', grow: true, onDown: () => { touch.brake = true; }, onUp: () => { touch.brake = false; } },
      { side: 'right', label: isVi ? 'GA' : 'GAS', ariaLabel: isVi ? 'Tăng tốc' : 'Accelerate', grow: true, primary: true, onDown: () => { touch.gas = true; }, onUp: () => { touch.gas = false; } },
    ];
    const ui = setupCanvas(container, W, H, {
      touchButtons,
      touchHint: isVi ? 'Lách qua xe, đừng rời mặt đường' : 'Dodge rivals and stay on the road',
      cursor: 'crosshair',
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const keys = new Set();
    const rivals = [];
    let elapsed = 0;
    let distance = 0;
    let speed = 0.28;
    let playerX = 0;
    let laneTarget = 0;   // keyboard steering: the lane (x0.72) the car is moving to
    let mouseTarget = null;
    let mouseHeld = false;
    let pulseGas = 0;
    let spawnIn = 0.45;
    let lives = startLives;
    let crashes = 0;
    let overtakes = 0;
    let score = 0;
    let invulnerable = 0;
    let crashFlash = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;
    let hudTimer = 0;

    const changeLane = (direction) => {
      // A button or key press takes the wheel back from the last mouse or finger position.
      if (!mouseHeld) mouseTarget = null;
      const lane = Math.round(laneTarget / 0.72);
      laneTarget = Math.max(-1, Math.min(1, lane + direction)) * 0.72;
    };

    const targetX = (x) => Math.max(-0.88, Math.min(0.88, ((x / W) - 0.5) * 1.76));
    const finish = (reached = false) => {
      if (finished) return;
      finished = true;
      const progress = Math.min(1, distance / targetDistance);
      const passRate = Math.min(1, overtakes / 18);
      const heartRate = lives / startLives;
      const ratio = Math.min(1, progress * 0.66 + passRate * 0.25 + heartRate * 0.09);
      const tierIndex = cuts.findIndex((cut) => ratio < cut);
      let tier = tierIndex === -1 ? 'krillion' : ['schooler', 'rare', 'deep', 'krillion'][tierIndex - 1] || 'miss';
      if (tier === 'krillion' && (crashes > 0 || !reached || overtakes < 16)) tier = 'deep';
      const ending = reached ? (isVi ? 'Về đích' : 'Finished')
        : lives <= 0 ? (isVi ? 'Hết tim' : 'Out of hearts')
          : (isVi ? 'Hết giờ' : 'Time up');
      const summary = isVi
        ? `${ending} · vượt ${overtakes} xe, còn ${lives} tim.`
        : `${ending} · passed ${overtakes} cars, ${lives} hearts left.`;
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      finishTimer = setTimeout(() => {
        finishTimer = null;
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score: Math.round(score), summary });
      }, 650);
    };

    const keyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'].includes(e.code)) {
        e.preventDefault();
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { changeLane(-1); return; }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { changeLane(1); return; }
        keys.add(e.code);
      }
    };
    const keyUp = (e) => keys.delete(e.code);
    window.addEventListener('keydown', keyDown, { signal });
    window.addEventListener('keyup', keyUp, { signal });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const box = canvas.getBoundingClientRect();
      mouseTarget = targetX((e.clientX - box.left) / box.width * W);
    }, { signal });
    canvas.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && !mouseHeld) mouseTarget = null;
    }, { signal });
    let dragFrom = null;
    const endDrag = (e) => {
      if (e.pointerType === 'mouse') { mouseHeld = false; return; }
      if (dragFrom === null) return;
      dragFrom = null;
      mouseTarget = null;
      laneTarget = Math.round(Math.max(-0.72, Math.min(0.72, playerX)) / 0.72) * 0.72;
    };
    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      onDown: (p, e) => {
        if (e.pointerType === 'mouse') {
          mouseHeld = true;
          mouseTarget = targetX(p.x);
        }
      },
      // Touch steers by relative drag, so the finger never covers the car.
      onMove: (p, e) => {
        if (e.pointerType === 'mouse') {
          if (mouseHeld) mouseTarget = targetX(p.x);
        } else if (p.travel > 6) {
          if (dragFrom === null) dragFrom = playerX;
          mouseTarget = Math.max(-0.88, Math.min(0.88, dragFrom + (p.dx / W) * 2.6));
        }
      },
      onUp: (p, e) => endDrag(e),
      onCancel: (p, e) => endDrag(e),
      onTap: (p, e) => {
        if (e.pointerType !== 'mouse') {
          changeLane(p.x < W / 2 ? -1 : 1);
          pulseGas = 0.35;
        }
      },
    });

    const spawnRival = () => {
      const lane = Math.round(rng() * 2) - 1;
      rivals.push({
        z: 390 + rng() * 300,
        lane,
        speed: 0.42 + rng() * 0.22,
        wobble: rng() * Math.PI * 2,
        color: [PALETTE.accent, PALETTE.teal, PALETTE.moss, '#8a5b88'][Math.floor(rng() * 4)],
        bonus: rng() < 0.1 + perk.luck,
        touched: false,
      });
    };

    const drawCar = (x, y, w, h, color, player = false, bonus = false) => {
      ctx.save();
      ctx.fillStyle = 'rgba(58,41,28,0.24)';
      ctx.beginPath();
      ctx.ellipse(x, y + h * 0.46, w * 0.58, h * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      drawPaperPoly(ctx, [
        [x - w * 0.42, y + h * 0.48], [x - w * 0.5, y + h * 0.06],
        [x - w * 0.29, y - h * 0.48], [x + w * 0.29, y - h * 0.48],
        [x + w * 0.5, y + h * 0.06], [x + w * 0.42, y + h * 0.48],
      ], color, { lineWidth: 2, shadow: false });
      drawPaperPoly(ctx, [
        [x - w * 0.27, y - h * 0.13], [x - w * 0.19, y - h * 0.36],
        [x + w * 0.19, y - h * 0.36], [x + w * 0.27, y - h * 0.13],
      ], PALETTE.paperLight, { lineWidth: 1.3, shadow: false });
      drawPaperRect(ctx, x - w * 0.45, y + h * 0.2, w * 0.2, h * 0.17, PALETTE.ink, { radius: 2, lineWidth: 0, shadow: false });
      drawPaperRect(ctx, x + w * 0.25, y + h * 0.2, w * 0.2, h * 0.17, PALETTE.ink, { radius: 2, lineWidth: 0, shadow: false });
      if (player) {
        drawPaperRect(ctx, x - w * 0.34, y + h * 0.27, w * 0.18, h * 0.1, PALETTE.gold, { radius: 2, lineWidth: 0, shadow: false });
        drawPaperRect(ctx, x + w * 0.16, y + h * 0.27, w * 0.18, h * 0.1, PALETTE.gold, { radius: 2, lineWidth: 0, shadow: false });
      }
      if (bonus) {
        ctx.fillStyle = PALETTE.gold;
        ctx.font = `700 ${Math.max(12, w * 0.24)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText('✦', x, y - h * 0.58);
      }
      ctx.restore();
    };

    const drawRoad = () => {
      ctx.fillStyle = '#dce4ca';
      ctx.fillRect(0, 0, W, H);
      const bend = Math.sin(distance * 0.00072) * 0.58;
      const horizon = 88;
      const tp = (PLAYER_Y - horizon) / (H - horizon);            // road row under the player's car
      const centerAt = (t) => W / 2 + bend * (t - tp) * 90;      // the camera follows the road: centre is W/2 at the car
      const topCenter = centerAt(0);
      drawPaperPoly(ctx, [[0, 52], [176, 67], [240, 56], [340, 70], [520, 48], [520, horizon], [0, horizon]], '#b6c8a4', { shadow: false, lineWidth: 0 });
      drawPaperPoly(ctx, [[0, 74], [92, 58], [178, 78], [269, 54], [367, 77], [452, 60], [520, 74], [520, horizon], [0, horizon]], '#8ca27d', { shadow: false, lineWidth: 0 });
      ctx.fillStyle = '#e3ca82';
      ctx.beginPath();
      ctx.arc(435, 45, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8ea86f';
      ctx.fillRect(0, horizon, W, H - horizon);

      for (let i = 0; i < 26; i++) {
        const t0 = i / 26;
        const t1 = (i + 1) / 26;
        const y0 = horizon + t0 * (H - horizon);
        const y1 = horizon + t1 * (H - horizon);
        const c0 = centerAt(t0);
        const c1 = centerAt(t1);
        const hw0 = 58 + t0 * 170;
        const hw1 = 58 + t1 * 170;
        const stripe = (i + Math.floor(distance / 48)) % 2 === 0;
        drawPaperPoly(ctx, [[c0 - hw0 - 10, y0], [c0 - hw0, y0], [c1 - hw1, y1], [c1 - hw1 - 10, y1]], stripe ? PALETTE.paperLight : PALETTE.accent, { shadow: false, lineWidth: 0 });
        drawPaperPoly(ctx, [[c0 + hw0, y0], [c0 + hw0 + 10, y0], [c1 + hw1 + 10, y1], [c1 + hw1, y1]], stripe ? PALETTE.paperLight : PALETTE.accent, { shadow: false, lineWidth: 0 });
        drawPaperPoly(ctx, [[c0 - hw0, y0], [c0 + hw0, y0], [c1 + hw1, y1], [c1 - hw1, y1]], i % 2 ? '#665f56' : '#70685d', { shadow: false, lineWidth: 0 });
        const dash = (i + Math.floor(distance / 34)) % 4 < 2;
        if (dash) {
          for (const laneMark of [-1 / 3, 1 / 3]) {
            const x0 = c0 + hw0 * laneMark;
            const x1 = c1 + hw1 * laneMark;
            const mw0 = 1 + t0 * 2.2;
            const mw1 = 1 + t1 * 2.2;
            drawPaperPoly(ctx, [[x0 - mw0, y0], [x0 + mw0, y0], [x1 + mw1, y1], [x1 - mw1, y1]], '#eee4cd', { shadow: false, lineWidth: 0 });
          }
        }
        if (i % 5 === 0 && i > 0) {
          const treeScale = 0.3 + t1 * 0.7;
          const side = i % 2 ? -1 : 1;
          const tx = c1 + side * (hw1 + 26 * treeScale);
          drawPaperPoly(ctx, [[tx, y1], [tx - 10 * treeScale, y1 - 25 * treeScale], [tx, y1 - 49 * treeScale], [tx + 11 * treeScale, y1 - 25 * treeScale]], PALETTE.moss, { shadow: false, lineWidth: 1 });
          drawPaperRect(ctx, tx - 2 * treeScale, y1 - 8 * treeScale, 4 * treeScale, 9 * treeScale, PALETTE.kraft, { lineWidth: 0, shadow: false });
        }
      }
      return { bend, horizon, topCenter, tp, centerAt };
    };

    const draw = (dt) => {
      const road = drawRoad();
      const halfAtPlayer = 58 + road.tp * 170;
      const playerY = PLAYER_Y + Math.sin(elapsed * 17) * Math.min(2, speed * 2);
      const playerScreenX = road.centerAt(road.tp) + playerX * halfAtPlayer * 0.72;
      rivals.sort((a, b) => b.z - a.z);
      for (const rival of rivals) {
        const p = Math.max(0, Math.min(1, 1 - rival.z / 690));
        const y = road.horizon + p * p * (PLAYER_Y - road.horizon + 20);
        const rowT = (y - road.horizon) / (H - road.horizon);     // same row maths as the road polygons
        const halfRoad = 58 + rowT * 170;
        const x = road.centerAt(rowT) + rival.lane * halfRoad * 0.72;
        const size = 9 + p * 29;
        drawCar(x, y, size, size * 1.36, rival.color, false, rival.bonus);
      }
      if (invulnerable <= 0 || Math.floor(elapsed * 12) % 2 === 0) {
        drawCar(playerScreenX, playerY, 48, 65, PALETTE.teal, true);
      }
      if (crashFlash > 0) {
        ctx.fillStyle = `rgba(163,51,51,${Math.min(0.18, crashFlash * 0.08)})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${ui.fs(13)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(isVi ? 'ĐÍCH' : 'FINISH', W / 2, 24);
      const progress = Math.min(1, distance / targetDistance);
      drawPaperRect(ctx, 140, 32, 240, 9, '#e4d7bf', { radius: 4, lineWidth: 1, shadow: false });
      drawPaperRect(ctx, 141, 33, 238 * progress, 7, progress >= 1 ? PALETTE.gold : PALETTE.teal, { radius: 3, lineWidth: 0, shadow: false });
      if (!gate.live && !finished) gate.draw(ctx, W, H);
      if (finished) {
        const title = distance >= targetDistance ? (isVi ? 'Về đích!' : 'Finish!')
          : lives <= 0 ? (isVi ? 'Hết tim!' : 'Out of hearts')
            : (isVi ? 'Hết giờ' : 'Time up');
        drawPaperBanner(ctx, W, H, title, `${overtakes} ${isVi ? 'xe đã vượt' : 'cars passed'}`);
      }
    };

    const updateHud = () => {
      const perks = perkWords(isVi, { life: perk.life, slow: perk.slow < 0.999, luck: perk.luck > 0 });
      setHud([
        { label: isVi ? 'Đích' : 'Goal', value: `${Math.min(100, Math.floor(distance / targetDistance * 100))}%`, accent: true },
        { label: isVi ? 'Vượt' : 'Pass', value: overtakes },
        { label: isVi ? 'Tim' : 'HP', value: '♥'.repeat(Math.max(0, lives)) || '0', danger: lives <= 1 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.max(0, Math.ceil(DURATION - elapsed))} s` },
        ...(perks ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perks, highlight: true }] : []),
      ]);
    };

    const crash = () => {
      if (invulnerable > 0 || lives <= 0) return;
      lives -= 1;
      crashes += 1;
      invulnerable = 1.25;
      crashFlash = 0.4;
      haptic(20);
      speed *= 0.62;
      score = Math.max(0, score - 80);
      playSfx(opts, 'bad');
      if (lives <= 0) finish(false);
    };

    const tick = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      gate.update(dt);
      if (gate.live && !finished) {
        elapsed += dt;
        invulnerable = Math.max(0, invulnerable - dt);
        crashFlash = Math.max(0, crashFlash - dt);
        pulseGas = Math.max(0, pulseGas - dt);
        const gas = touch.gas || mouseHeld || pulseGas > 0 || keys.has('ArrowUp') || keys.has('KeyW') || keys.has('Space');
        const brake = touch.brake || keys.has('ArrowDown') || keys.has('KeyS');
        if (mouseTarget !== null) { playerX += (mouseTarget - playerX) * Math.min(1, dt * 5.2); laneTarget = Math.round(Math.max(-0.72, Math.min(0.72, playerX)) / 0.72) * 0.72; }
        else playerX += (laneTarget - playerX) * Math.min(1, dt * 11);
        playerX = Math.max(-1.04, Math.min(1.04, playerX));
        speed += (gas ? 0.78 : -0.055) * dt;
        if (brake) speed -= 1.25 * dt;
        if (Math.abs(playerX) > 0.91) speed -= 0.24 * dt;
        speed = Math.max(0.06, Math.min(1, speed));
        const playerSpeed = 112 + speed * 158;
        distance += playerSpeed * dt;
        score += playerSpeed * dt * (Math.abs(playerX) > 0.91 ? 0.56 : 1);

        spawnIn -= dt;
        if (spawnIn <= 0) {
          spawnRival();
          const baseGap = difficulty === 'hard' ? 0.78 : difficulty === 'easy' ? 1.18 : 0.96;
          spawnIn = baseGap + rng() * 0.5;
        }
        for (let i = rivals.length - 1; i >= 0; i--) {
          const rival = rivals[i];
          rival.wobble += dt * (0.6 + rival.speed);
          const rivalLane = rival.lane + Math.sin(rival.wobble) * 0.035;
          rival.z -= Math.max(58, playerSpeed - rival.speed * 145 * perk.slow) * dt;
          if (!rival.touched && rival.z <= 20 && rival.z > -5) {
            rival.touched = true;
            if (Math.abs(playerX - rivalLane * 0.72) < 0.29) crash();
          }
          if (rival.z <= -15) {
            rivals.splice(i, 1);
            overtakes += 1;
            score += rival.bonus ? 205 : 125;
            playSfx(opts, 'good');
          }
        }
        hudTimer -= dt;
        if (hudTimer <= 0) {
          updateHud();
          hudTimer = 0.12;
        }
        if (distance >= targetDistance) finish(true);
        else if (elapsed >= DURATION) finish(false);
      }
      draw(dt);
      if (!finished || finishTimer !== null) rafId = requestAnimationFrame(tick);
    };

    updateHud();
    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      keys.clear();
      ui.destroy();
    };
  },
};
