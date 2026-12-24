// Cung Thủ Hẻm Đá / Stonegate Archery
// Adapted from Adnan-Toky/archery-game (js/main.js, MIT License)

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
  attachPointerControls,
  canvasPoint,
} from './paper_canvas.js';

const CONTROLS_TOUCH = {
  vi: 'Giữ để kéo cung, thả để bắn. ▲▼ chỉnh góc',
  en: 'Hold to draw, release to shoot. ▲▼ adjust aim',
};

const LOGICAL_W = 520;
const LOGICAL_H = 360;
const TOTAL_ARROWS = 7;
const BOW_X = 76;
const BOW_Y = 215;
const SHIELD_X = LOGICAL_W - 72;
const GRAVITY = 420;

export default {
  id: 'archery',
  category: 'action',
  roles: ['trial', 'gate', 'boon'],
  title: {
    vi: 'Cung Thủ Hẻm Đá',
    en: 'Stonegate Archery',
  },
  subtitle: {
    vi: 'Bắn trúng khiên di động, có 7 mũi tên',
    en: 'Hit the moving shields with 7 arrows',
  },
  controls: {
    vi: 'Chuột hoặc Lên/Xuống: ngắm. Giữ Space: kéo cung, thả: bắn',
    en: 'Mouse or Up/Down: aim. Hold Space to draw, release to shoot',
  },
  controlsTouch: CONTROLS_TOUCH,
  credit: 'Adapted from Adnan-Toky/archery-game (MIT)',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'hard' ? 'hard' : opts.difficulty === 'easy' ? 'easy' : 'normal';
    const rng = makeRng(opts.seed ?? 77);

    const shieldSpeedBase = difficulty === 'hard' ? 118 : difficulty === 'easy' ? 68 : 92;
    const windRange = difficulty === 'hard' ? 120 : difficulty === 'easy' ? 55 : 85;
    // Points (7 arrows, 10/20/30 per ring, max 210) for [schooler, rare, deep, krillion].
    // Normal krillion = 120+: roughly 3 bullseyes and every other arrow in the inner ring.
    const tierCuts = difficulty === 'hard' ? [56, 80, 106, 140]
      : difficulty === 'easy' ? [34, 49, 66, 90]
        : [45, 65, 88, 120];

    let arrowsLeft = TOTAL_ARROWS;
    let totalScore = 0;
    let bullseyes = 0;
    let hits = 0;

    // Bow aiming & charging
    let aimAngle = -0.34; // radians (-0.85 to +0.25)
    let charging = false;
    let power = 0; // 0..1
    let powerDir = 1;
    const keys = { up: false, down: false };

    // Wind (horizontal acceleration px/s^2)
    let wind = 0;
    const rollWind = () => {
      wind = Math.round((rng() * 2 - 1) * windRange);
    };
    rollWind();

    // Moving cardboard shield
    const shield = {
      y: LOGICAL_H * 0.52,
      vy: shieldSpeedBase * (rng() < 0.5 ? 1 : -1),
      outerR: 48,
      innerR: 28,
      bullR: 12,
    };

    // Active flying arrow & stuck arrows (which ride with shield like archery-game's moveArrowWithBoard)
    let flyingArrow = null;
    const stuckArrows = [];
    const popups = [];
    const confetti = [];

    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    const startCharge = () => {
      if (finished || flyingArrow || arrowsLeft <= 0) return;
      charging = true;
      power = 0.2;
      powerDir = 1;
    };

    const releaseArrow = () => {
      if (!charging || finished || flyingArrow || arrowsLeft <= 0) return;
      charging = false;
      arrowsLeft -= 1;
      const speed = 340 + power * 430;
      flyingArrow = {
        x: BOW_X + Math.cos(aimAngle) * 18,
        y: BOW_Y + Math.sin(aimAngle) * 18,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        angle: aimAngle,
      };
      power = 0;
      playSfx(opts, 'shoot');
    };

    const ui = setupCanvas(container, LOGICAL_W, LOGICAL_H, {
      cursor: 'crosshair',
      touchHint: '',
      touchButtons: [
        { side: 'left', dir: 'up', label: '▲', ariaLabel: isVi ? 'Ngắm lên' : 'Aim Up', onDown: () => { keys.up = true; }, onUp: () => { keys.up = false; } },
        { side: 'left', dir: 'down', label: '▼', ariaLabel: isVi ? 'Ngắm xuống' : 'Aim Down', onDown: () => { keys.down = true; }, onUp: () => { keys.down = false; } },
        { side: 'right', label: isVi ? 'GIỮ & THẢ BẮN' : 'HOLD & FIRE', ariaLabel: isVi ? 'Giương và thả cung' : 'Draw and Fire Bow', wide: true, primary: true, onDown: startCharge, onUp: releaseArrow },
      ],
    });
    const { ctx, canvas, setHud, signal } = ui;
    const paperPat = createPaperPattern(ctx, PALETTE.paper);

    const finishGame = () => {
      if (finished) return;
      finished = true;

      const tier = tierFromThresholds(totalScore, tierCuts);

      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');

      const summary = isVi
        ? `Ghi ${totalScore} điểm (${hits}/${TOTAL_ARROWS} trúng, ${bullseyes} hồng tâm).`
        : `Scored ${totalScore} pts (${hits}/${TOTAL_ARROWS} hits, ${bullseyes} bullseyes).`;

      finishTimer = setTimeout(() => {
        if (!doneCalled) {
          doneCalled = true;
          opts.done?.({ tier, score: totalScore, summary });
        }
      }, 650);
    };

    const spawnBurst = (x, y, count, color) => {
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const spd = 45 + rng() * 110;
        confetti.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          life: 0.75,
          color: i % 2 === 0 ? color : PALETTE.paperLight,
        });
      }
    };

    // Input listeners
    const aimAt = (mx, my) => {
      const ang = Math.atan2(my - BOW_Y, Math.max(30, mx - BOW_X));
      aimAngle = Math.max(-0.92, Math.min(0.28, ang));
    };

    // Mouse keeps its hover-aim; touch/pen only aim while a finger is down (no hover needed).
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const pt = canvasPoint(canvas, e, LOGICAL_W, LOGICAL_H);
      aimAt(pt.x, pt.y);
    }, { signal });

    // One finger aims and draws; lifting it shoots, a cancelled touch (system gesture) does not.
    // Touch aims by sliding up/down from wherever the finger lands, so it never covers the target.
    let chargeId = null;
    let aimStart = 0;
    attachPointerControls(canvas, {
      signal,
      width: LOGICAL_W,
      height: LOGICAL_H,
      onDown: (p) => {
        if (chargeId !== null) return;
        chargeId = p.id;
        if (p.type === 'mouse') aimAt(p.x, p.y);
        else aimStart = aimAngle;
        startCharge();
      },
      onMove: (p) => {
        if (p.id !== chargeId) return;
        if (p.type === 'mouse') aimAt(p.x, p.y);
        else aimAngle = Math.max(-0.92, Math.min(0.28, aimStart + p.dy * 0.005));
      },
      onUp: (p) => {
        if (p.id !== chargeId) return;
        chargeId = null;
        if (charging) releaseArrow();
      },
      onCancel: (p) => {
        if (p.id !== chargeId) return;
        chargeId = null;
        charging = false;
        power = 0;
      },
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.up = true; }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.down = true; }
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat && !charging) startCharge();
      }
    }, { signal });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
      else if (e.key === ' ' || e.key === 'Enter') {
        if (charging) releaseArrow();
      }
    }, { signal });

    const drawArrowShape = (x, y, angle) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      // Shaft
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      // Paper fletching
      drawPaperPoly(ctx, [[-26, 0], [-18, -5], [-14, 0], [-18, 5]], PALETTE.accent, { lineWidth: 1, shadow: false });
      // Steel-paper arrowhead
      drawPaperPoly(ctx, [[12, -4], [21, 0], [12, 4]], PALETTE.teal, { lineWidth: 1.1, shadow: false });
      ctx.restore();
    };

    const drawScene = () => {
      ctx.fillStyle = paperPat;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Distant paper mountain ridge (Hornburg)
      drawPaperPoly(
        ctx,
        [[0, LOGICAL_H], [0, 260], [90, 210], [190, 248], [310, 195], [430, 238], [LOGICAL_W, 205], [LOGICAL_W, LOGICAL_H]],
        'rgba(201,169,122,0.28)',
        { stroke: 'rgba(58,41,28,0.25)', lineWidth: 1.2, shadow: false }
      );

      // Stone gate battlement tower on left
      drawPaperRect(ctx, 8, BOW_Y + 26, 98, LOGICAL_H - BOW_Y - 26, PALETTE.kraft, { radius: 2, stitch: true });
      for (let mx = 12; mx <= 84; mx += 24) {
        drawPaperRect(ctx, mx, BOW_Y + 12, 16, 16, PALETTE.kraft, { radius: 1, shadow: false });
      }

      // Wind pennant at top center
      const wx = LOGICAL_W / 2;
      const windFs = ui.fs(12.5);
      const windStr = wind === 0 ? '0' : `${wind > 0 ? '→' : '←'} ${(Math.abs(wind) / 30).toFixed(1)}`;
      ctx.save();
      ctx.fillStyle = Math.abs(wind) > 65 ? PALETTE.accent : PALETTE.teal;
      ctx.font = `700 ${windFs}px 'Noto Serif Paper', 'Noto Serif', Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const windText = `${isVi ? 'Gió' : 'Wind'}: ${windStr}`;
      const pennantW = Math.max(132, ctx.measureText(windText).width + 24);
      drawPaperRect(ctx, wx - pennantW / 2, 8, pennantW, windFs + 16, PALETTE.paperLight, { radius: 6, lineWidth: 1.4, shadowOffsetX: 2, shadowOffsetY: 2 });
      ctx.fillStyle = Math.abs(wind) > 65 ? PALETTE.accent : PALETTE.teal;
      ctx.fillText(windText, wx, 16 + windFs / 2);
      ctx.restore();

      // Cardboard shield target
      const sy = shield.y;
      // Stand post
      drawPaperRect(ctx, SHIELD_X + 4, sy - shield.outerR - 6, 10, shield.outerR * 2 + 12, PALETTE.kraft, { radius: 2, lineWidth: 1.4 });
      // Outer ring (10 pts)
      ctx.save();
      ctx.shadowColor = PALETTE.shadow;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 4;
      ctx.shadowBlur = 5;
      ctx.fillStyle = '#4a3d36';
      ctx.beginPath();
      ctx.ellipse(SHIELD_X, sy, 16, shield.outerR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner ring (20 pts)
      ctx.fillStyle = PALETTE.paperLight;
      ctx.beginPath();
      ctx.ellipse(SHIELD_X - 2, sy, 11, shield.innerR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Bullseye (30 pts)
      ctx.fillStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.ellipse(SHIELD_X - 3, sy, 6, shield.bullR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Stuck arrows moving with shield
      for (const sa of stuckArrows) {
        drawArrowShape(SHIELD_X - 12, shield.y + sa.dy, sa.angle);
      }

      // Bow & twine string
      const pull = charging ? power * 18 : 0;
      ctx.save();
      ctx.translate(BOW_X, BOW_Y);
      ctx.rotate(aimAngle);
      // Bow limbs
      ctx.strokeStyle = '#6b4226';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-8, 0, 34, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      // Twine string
      const topX = -8 + Math.cos(-Math.PI * 0.42) * 34;
      const topY = Math.sin(-Math.PI * 0.42) * 34;
      const botX = -8 + Math.cos(Math.PI * 0.42) * 34;
      const botY = Math.sin(Math.PI * 0.42) * 34;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.lineTo(topX - 6 - pull, 0);
      ctx.lineTo(botX, botY);
      ctx.stroke();
      ctx.restore();

      // Nocked arrow when ready
      if (!flyingArrow && arrowsLeft > 0) {
        drawArrowShape(
          BOW_X + Math.cos(aimAngle) * (14 - pull),
          BOW_Y + Math.sin(aimAngle) * (14 - pull),
          aimAngle
        );

        // Short dotted trajectory preview near bow
        const previewSpd = 340 + (charging ? power : 0.55) * 430;
        const pvx = Math.cos(aimAngle) * previewSpd;
        const pvy = Math.sin(aimAngle) * previewSpd;
        ctx.save();
        ctx.fillStyle = 'rgba(58,41,28,0.42)';
        for (let step = 1; step <= 5; step++) {
          const t = step * 0.065;
          const dx = BOW_X + Math.cos(aimAngle) * 18 + pvx * t + 0.5 * wind * t * t;
          const dy = BOW_Y + Math.sin(aimAngle) * 18 + pvy * t + 0.5 * GRAVITY * t * t;
          ctx.beginPath();
          ctx.arc(dx, dy, 2.3 - step * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Flying arrow
      if (flyingArrow) {
        drawArrowShape(flyingArrow.x, flyingArrow.y, flyingArrow.angle);
      }

      // Power gauge bar under bow
      drawPaperRect(ctx, 18, LOGICAL_H - 28, 124, 15, PALETTE.paperLight, { radius: 4, lineWidth: 1.4, shadow: false });
      ctx.fillStyle = power > 0.8 ? PALETTE.accent : PALETTE.gold;
      ctx.fillRect(20, LOGICAL_H - 26, 120 * power, 11);

      // Confetti
      for (const c of confetti) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, c.life / 0.75);
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x - 2.5, c.y - 2.5, 5, 5);
        ctx.restore();
      }

      // Score popups
      for (const p of popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / 1.0);
        ctx.fillStyle = p.color;
        ctx.font = `700 ${ui.fs(16)}px 'Noto Serif Paper', 'Noto Serif', Georgia, serif`;
        ctx.textAlign = 'center';
        const half = ctx.measureText(p.text).width / 2 + 6;
        ctx.fillText(p.text, Math.max(half, Math.min(LOGICAL_W - half, p.x)), p.y);
        ctx.restore();
      }

      if (finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          isVi ? 'Hết tên rồi!' : 'Quiver Empty!',
          isVi ? `Điểm: ${totalScore} · Hồng tâm: ${bullseyes}` : `Score: ${totalScore} · Bullseyes: ${bullseyes}`
        );
      }
    };

    const updateHud = () => {
      setHud([
        { label: isVi ? 'Điểm' : 'Score', value: totalScore, highlight: totalScore >= tierCuts[1] },
        { label: isVi ? 'Mũi tên' : 'Arrows', value: `${arrowsLeft}/${TOTAL_ARROWS}`, danger: arrowsLeft <= 1 && !finished },
        { label: isVi ? 'Hồng tâm' : 'Bullseyes', value: bullseyes },
      ]);
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      if (!finished) {
        if (keys.up) aimAngle = Math.max(-0.92, aimAngle - 1.05 * dt);
        if (keys.down) aimAngle = Math.min(0.28, aimAngle + 1.05 * dt);

        if (charging) {
          power += powerDir * 1.15 * dt;
          if (power >= 1) { power = 1; powerDir = -1; }
          else if (power <= 0.12) { power = 0.12; powerDir = 1; }
        }

        // Move shield smoothly
        shield.y += shield.vy * dt;
        const minY = 66 + shield.outerR * 0.65;
        const maxY = LOGICAL_H - 28 - shield.outerR * 0.65;
        if (shield.y <= minY) { shield.y = minY; shield.vy = Math.abs(shield.vy); }
        else if (shield.y >= maxY) { shield.y = maxY; shield.vy = -Math.abs(shield.vy); }

        // Update flying arrow
        if (flyingArrow) {
          flyingArrow.vx += wind * dt;
          flyingArrow.vy += GRAVITY * dt;
          flyingArrow.x += flyingArrow.vx * dt;
          flyingArrow.y += flyingArrow.vy * dt;
          flyingArrow.angle = Math.atan2(flyingArrow.vy, flyingArrow.vx);

          const tipX = flyingArrow.x + Math.cos(flyingArrow.angle) * 18;
          const tipY = flyingArrow.y + Math.sin(flyingArrow.angle) * 18;

          // Check hit at shield plane
          if (tipX >= SHIELD_X - 10 && tipX <= SHIELD_X + 26) {
            const dy = tipY - shield.y;
            const ady = Math.abs(dy);
            if (ady <= shield.outerR) {
              let pts = 10;
              let col = PALETTE.teal;
              let tag = '+10';
              if (ady <= shield.bullR) {
                pts = 30;
                col = PALETTE.accent;
                tag = isVi ? '+30 HỒNG TÂM!' : '+30 BULLSEYE!';
                bullseyes += 1;
                spawnBurst(SHIELD_X - 6, tipY, 18, PALETTE.gold);
                playSfx(opts, 'great');
              } else if (ady <= shield.innerR) {
                pts = 20;
                col = PALETTE.moss;
                tag = '+20';
                spawnBurst(SHIELD_X - 6, tipY, 8, PALETTE.moss);
                playSfx(opts, 'good');
              } else {
                playSfx(opts, 'tick');
              }
              totalScore += pts;
              hits += 1;
              stuckArrows.push({ dy, angle: flyingArrow.angle * 0.4 });
              popups.push({ x: SHIELD_X - 38, y: tipY - 12, text: tag, color: col, life: 1.0 });
              flyingArrow = null;

              // Gently step up shield speed & shift wind for next shot
              shield.vy *= 1.05;
              if (arrowsLeft <= 0) finishGame();
              else rollWind();
            }
          }

          // Out of bounds miss
          if (flyingArrow && (flyingArrow.x > LOGICAL_W + 40 || flyingArrow.y > LOGICAL_H + 40 || flyingArrow.x < -40)) {
            popups.push({ x: LOGICAL_W - 95, y: 120, text: isVi ? 'Trượt!' : 'Miss!', color: PALETTE.danger, life: 0.9 });
            playSfx(opts, 'bad');
            flyingArrow = null;
            if (arrowsLeft <= 0) finishGame();
            else rollWind();
          }
        }
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].y -= 28 * dt;
        popups[i].life -= dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }
      for (let i = confetti.length - 1; i >= 0; i--) {
        confetti[i].x += confetti[i].vx * dt;
        confetti[i].y += confetti[i].vy * dt;
        confetti[i].vy += 220 * dt;
        confetti[i].life -= dt;
        if (confetti[i].life <= 0) confetti.splice(i, 1);
      }

      updateHud();
      drawScene();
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
