// Đại Bàng Qua Núi Lửa / Eagle over Fire Mountain
// Adapted from pyforgedev/flappy-bird (flappyBird.js, MIT License)

import {
  PALETTE,
  makeRng,
  createPaperPattern,
  drawPaperRect,
  drawPaperPoly,
  setupCanvas,
  renderSpectator,
  tierFromThresholds,
  drawPaperBanner,
  playSfx,
  haptic,
} from './paper_canvas.js';

const CONTROLS_TOUCH = {
  vi: 'Chạm để vỗ cánh',
  en: 'Tap to flap',
};

const LOGICAL_W = 480;
const LOGICAL_H = 400;
const GROUND_H = 42;
const EAGLE_X = 112;
const EAGLE_R = 13;

export default {
  id: 'eagle',
  category: 'action',
  roles: ['peril', 'gate', 'trial'],
  title: {
    vi: 'Đại Bàng Qua Núi Lửa',
    en: 'Eagle over Fire Mountain',
  },
  subtitle: {
    vi: 'Bay qua các cổng tháp đá',
    en: 'Fly through the tower gates',
  },
  controls: {
    vi: 'Chạm, bấm chuột hoặc Space: vỗ cánh',
    en: 'Tap, click or Space: flap',
  },
  controlsTouch: CONTROLS_TOUCH,
  credit: 'Adapted from pyforgedev/flappy-bird (MIT)',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'hard' ? 'hard' : opts.difficulty === 'easy' ? 'easy' : 'normal';
    const rng = makeRng(opts.seed ?? 99);

    // Target gates scale 8-12; 2-hit feather shield on easy/normal!
    const targetGates = difficulty === 'hard' ? 12 : difficulty === 'easy' ? 8 : 10;
    // Gates passed for [schooler, rare, deep, krillion]; schooler == targetGates (HUD goal).
    // Normal krillion = 30 gates (~45 s of flapping, scroll speeds up 22%), the run ends 4 gates later.
    const tierCuts = difficulty === 'hard' ? [12, 17, 23, 30]
      : difficulty === 'easy' ? [8, 12, 17, 24]
        : [10, 15, 21, 30];
    const maxGates = tierCuts[3] + 4;
    const scrollSpeed = difficulty === 'hard' ? 156 : difficulty === 'easy' ? 128 : 142;
    const gapSize = difficulty === 'hard' ? 112 : difficulty === 'easy' ? 136 : 124;
    const spireW = 54;
    const gravity = 690;
    const flapVel = -255;

    let shields = difficulty === 'hard' ? 0 : 2;
    let started = false;
    let passed = 0;
    let eagleY = (LOGICAL_H - GROUND_H) * 0.45;
    let eagleVy = 0;
    let eagleAngle = 0;
    let wingAnim = 0;
    let invulnTimer = 0;
    let idleTime = 0;

    // Spire gates: { x, gapTop, scored, spawned }
    const gates = [];
    const feathers = [];
    const holeDeltaMax = 105;
    let nextSpacing = 195;

    const spawnGate = (xPos, prevGapTop) => {
      const minTop = 44;
      const maxTop = LOGICAL_H - GROUND_H - gapSize - 44;
      let gapTop;
      if (prevGapTop === null) {
        gapTop = minTop + rng() * (maxTop - minTop);
      } else {
        gapTop = prevGapTop + (rng() * 2 - 1) * holeDeltaMax;
        gapTop = Math.max(minTop, Math.min(maxTop, gapTop));
      }
      gates.push({ x: xPos, gapTop, scored: false, spawned: false });
    };
    spawnGate(LOGICAL_W + 40, null);

    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    const shedFeathers = (count) => {
      for (let i = 0; i < count; i++) {
        feathers.push({
          x: EAGLE_X,
          y: eagleY,
          vx: -40 - rng() * 65,
          vy: -60 + rng() * 120,
          rot: rng() * Math.PI,
          life: 0.9,
        });
      }
    };

    const doFlap = () => {
      if (finished) return;
      if (!started) started = true;
      eagleVy = flapVel;
      eagleAngle = -0.45;
      wingAnim = 1;
      playSfx(opts, 'jump');
    };

    const ui = setupCanvas(container, LOGICAL_W, LOGICAL_H, {
      touchHint: '',
      touchButtons: [
        { side: 'right', label: isVi ? 'VỖ CÁNH' : 'FLAP', ariaLabel: isVi ? 'Vỗ cánh' : 'Flap Wings', grow: true, primary: true, onDown: doFlap },
      ],
    });
    const { ctx, canvas, setHud, signal } = ui;
    const skyPat = createPaperPattern(ctx, '#f2e4d0');

    const finishGame = (clearedAll) => {
      if (finished) return;
      finished = true;

      const tier = tierFromThresholds(passed, tierCuts);
      const score = passed * 100 + shields * 50 + (clearedAll ? 120 : 0);

      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');

      const summary = isVi
        ? `Vượt ${passed}/${targetGates} cổng tháp đá (còn ${shields} lông vũ bảo hộ).`
        : `Cleared ${passed}/${targetGates} tower gates (${shields} shield feathers left).`;

      finishTimer = setTimeout(() => {
        if (!doneCalled) {
          doneCalled = true;
          opts.done?.({ tier, score, summary });
        }
      }, 600);
    };

    const handleHit = () => {
      if (invulnTimer > 0 || finished) return;
      haptic(20);
      if (shields > 0) {
        shields -= 1;
        invulnTimer = 1.15;
        eagleVy = flapVel * 0.72;
        shedFeathers(8);
        playSfx(opts, 'bad');
      } else {
        shedFeathers(12);
        finishGame(false);
      }
    };

    // Input listeners
    // pointerdown (not click) for the lowest latency; every finger flaps, so tapping with two
    // thumbs works. Mouse right/middle buttons are ignored.
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button > 0) return;
      e.preventDefault();
      doFlap();
    }, { signal });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        doFlap();
      }
    }, { signal });

    const drawTopSpire = (x, h) => {
      if (h <= 0) return;
      // Jagged black-cardstock spire hanging from top
      drawPaperPoly(
        ctx,
        [
          [x, 0],
          [x + spireW, 0],
          [x + spireW - 4, h - 18],
          [x + spireW - 10, h],
          [x + spireW * 0.5, h - 10],
          [x + 10, h],
          [x + 4, h - 18],
        ],
        '#292321',
        { stroke: PALETTE.ink, lineWidth: 1.8, crease: [[x + spireW * 0.5, 0], [x + spireW * 0.5, h - 10]] }
      );
      // Glowing Eye accent near spire tip
      if (h > 36) {
        ctx.fillStyle = PALETTE.accent;
        ctx.beginPath();
        ctx.ellipse(x + spireW * 0.5, h - 22, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath();
        ctx.arc(x + spireW * 0.5, h - 22, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawBottomLavaPlume = (x, topY) => {
      const floorY = LOGICAL_H - GROUND_H;
      if (topY >= floorY) return;
      // Jagged obsidian base + lava plume crown
      drawPaperPoly(
        ctx,
        [
          [x - 3, floorY],
          [x + 6, topY + 14],
          [x + spireW * 0.28, topY],
          [x + spireW * 0.5, topY + 12],
          [x + spireW * 0.74, topY + 2],
          [x + spireW - 4, topY + 16],
          [x + spireW + 3, floorY],
        ],
        PALETTE.accent,
        { stroke: PALETTE.ink, lineWidth: 1.8, crease: [[x + spireW * 0.5, topY + 12], [x + spireW * 0.5, floorY]] }
      );
      // Inner molten gold highlight
      drawPaperPoly(
        ctx,
        [
          [x + 12, floorY],
          [x + spireW * 0.5, topY + 20],
          [x + spireW - 12, floorY],
        ],
        PALETTE.gold,
        { stroke: 'transparent', lineWidth: 0, shadow: false }
      );
    };

    const drawEagle = () => {
      const blink = invulnTimer > 0 && Math.floor(idleTime * 18) % 2 === 0;
      if (blink) return;

      ctx.save();
      ctx.translate(EAGLE_X, eagleY);
      ctx.rotate(eagleAngle);

      // Subtle shield halo when feather shield is active
      if (shields > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(217,163,58,0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const wingY = -12 + (1 - wingAnim) * 16;
      // Far wing
      drawPaperPoly(ctx, [[-4, -2], [-18, wingY - 6], [6, -6]], PALETTE.kraft, { lineWidth: 1.4, shadow: false });
      // Origami body
      drawPaperPoly(ctx, [[-18, 2], [4, -7], [18, 0], [4, 7]], PALETTE.paperLight, {
        lineWidth: 1.7,
        crease: [[-18, 2], [18, 0]],
      });
      // Near wing
      drawPaperPoly(ctx, [[-6, 1], [-14, wingY], [8, 2]], PALETTE.gold, { lineWidth: 1.5, shadow: false });
      // Beak & eye
      drawPaperPoly(ctx, [[15, -2], [23, 1], [15, 4]], PALETTE.accent, { lineWidth: 1.2, shadow: false });
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(10, -2, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const updateHud = () => {
      const featherStr = shields > 0 ? '🪶'.repeat(shields) : '0';
      setHud([
        { label: isVi ? 'Cổng' : 'Gates', value: `${passed}/${targetGates}`, highlight: passed >= targetGates },
        { label: isVi ? 'Lông vũ' : 'Feathers', value: featherStr, danger: shields === 0 },
      ]);
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      idleTime += dt;
      wingAnim = Math.max(0, wingAnim - dt * 3.8);
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);

      if (!finished) {
        if (!started) {
          eagleY = (LOGICAL_H - GROUND_H) * 0.45 + Math.sin(idleTime * 3.5) * 7;
          eagleAngle = 0;
        } else {
          eagleVy += gravity * dt;
          eagleY += eagleVy * dt;
          eagleAngle += (Math.min(1.1, eagleVy / 320) - eagleAngle) * Math.min(1, dt * 10);

          if (eagleY - EAGLE_R < 0) {
            eagleY = EAGLE_R;
            eagleVy = 0;
          }
          if (eagleY + EAGLE_R >= LOGICAL_H - GROUND_H) {
            eagleY = LOGICAL_H - GROUND_H - EAGLE_R;
            handleHit();
          }

          for (let i = gates.length - 1; i >= 0; i--) {
            const g = gates[i];
            g.x -= scrollSpeed * (1 + Math.min(0.22, passed * 0.0075)) * dt;

            if (!g.spawned && g.x <= LOGICAL_W - nextSpacing) {
              g.spawned = true;
              nextSpacing = 175 + rng() * 55;
              spawnGate(LOGICAL_W + 24, g.gapTop);
            }

            if (!g.scored && g.x + spireW < EAGLE_X - EAGLE_R) {
              g.scored = true;
              passed += 1;
              playSfx(opts, passed >= targetGates ? 'great' : 'good');
              if (passed >= maxGates) {
                finishGame(true);
              }
            }

            // AABB vs circle hitbox with slight forgiveness
            const hitX = EAGLE_X + EAGLE_R - 3 >= g.x && EAGLE_X - EAGLE_R + 3 <= g.x + spireW;
            const hitY = eagleY - EAGLE_R + 3 <= g.gapTop || eagleY + EAGLE_R - 3 >= g.gapTop + gapSize;
            if (hitX && hitY) {
              handleHit();
            }

            if (g.x + spireW < -20) {
              gates.splice(i, 1);
            }
          }
        }
      }

      for (let i = feathers.length - 1; i >= 0; i--) {
        const f = feathers[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 120 * dt;
        f.rot += 4 * dt;
        f.life -= dt;
        if (f.life <= 0) feathers.splice(i, 1);
      }

      // Render ember parchment sky
      ctx.fillStyle = skyPat;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Distant Mount Doom silhouette
      drawPaperPoly(
        ctx,
        [[0, LOGICAL_H - GROUND_H], [80, 260], [170, 290], [275, 190], [320, 190], [410, 285], [LOGICAL_W, 250], [LOGICAL_W, LOGICAL_H - GROUND_H]],
        'rgba(180,83,47,0.16)',
        { stroke: 'rgba(58,41,28,0.2)', lineWidth: 1.2, shadow: false }
      );

      for (const g of gates) {
        drawTopSpire(g.x, g.gapTop);
        drawBottomLavaPlume(g.x, g.gapTop + gapSize);
      }

      // Volcanic cardstock floor
      drawPaperRect(ctx, -2, LOGICAL_H - GROUND_H, LOGICAL_W + 4, GROUND_H + 2, '#3a2b24', {
        radius: 0,
        lineWidth: 2,
        shadow: false,
      });
      ctx.fillStyle = PALETTE.accent;
      ctx.fillRect(0, LOGICAL_H - GROUND_H, LOGICAL_W, 5);

      // Shed feathers
      for (const f of feathers) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life / 0.9);
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        drawPaperPoly(ctx, [[-7, 0], [0, -3], [7, 0], [0, 3]], PALETTE.gold, { lineWidth: 1, shadow: false });
        ctx.restore();
      }

      drawEagle();

      if (!started && !finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          ui.isTouch ? (isVi ? 'Chạm để bay' : 'Tap to fly') : (isVi ? 'Chạm / Space để bay' : 'Tap or Space to fly'),
          isVi ? `Mục tiêu: ${targetGates} cổng tháp đá` : `Target: ${targetGates} tower gates`
        );
      } else if (finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          isVi ? (passed >= targetGates ? 'Bay qua Núi Lửa rồi!' : 'Chuyến bay kết thúc!') : (passed >= targetGates ? 'Soared past Fire Mountain!' : 'Flight ended!'),
          isVi ? `Đã vượt: ${passed}/${targetGates} cổng` : `Gates cleared: ${passed}/${targetGates}`
        );
      }

      updateHud();
      rafId = requestAnimationFrame(loop);
    };

    updateHud();
    rafId = requestAnimationFrame(loop);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      ui.destroy();
    };
  },
};
