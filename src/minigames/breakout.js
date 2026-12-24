// Phá Gạch / Brick Breaker
// Adapted from jakesgordon/javascript-breakout (breakout.js, MIT License)

import {
  PALETTE,
  makeRng,
  createPaperPattern,
  drawPaperRect,
  drawPaperPoly,
  setupCanvas,
  renderSpectator,
  drawPaperBanner,
  playSfx,
  attachAxisDrag,
  canvasPoint,
  haptic,
} from './paper_canvas.js';

const CONTROLS_TOUCH = {
  vi: 'Kéo để dịch khiên, chạm để phóng bóng',
  en: 'Drag to move, tap to launch',
};

const LOGICAL_W = 480;
const LOGICAL_H = 400;
const GAME_DURATION = 50;

export default {
  id: 'breakout',
  category: 'action',
  roles: ['trial', 'boon', 'gate'],
  title: {
    vi: 'Phá Gạch',
    en: 'Brick Breaker',
  },
  subtitle: {
    vi: 'Phá hết tường gạch trong 50 giây',
    en: 'Break the whole wall in 50 s',
  },
  controls: {
    vi: 'Chuột hoặc Trái/Phải (A/D): dịch khiên. Space: phóng bóng',
    en: 'Mouse or Left/Right (A/D): move. Space: launch',
  },
  controlsTouch: CONTROLS_TOUCH,
  credit: 'Adapted from jakesgordon/javascript-breakout (MIT)',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'hard' ? 'hard' : opts.difficulty === 'easy' ? 'easy' : 'normal';
    const rng = makeRng(opts.seed ?? 202);

    const baseBallSpeed = difficulty === 'hard' ? 275 : difficulty === 'easy' ? 215 : 245;
    const maxBallSpeed = baseBallSpeed + 95;

    // Tier cut-offs (normal). The 50 s clock is the real limit: a typical player
    // breaks ~27/40 bricks, so clearing the wall is rare and only a clear that
    // keeps >= 2 balls reaches krillion. Easy/hard bend each cut-off by an exponent.
    const TIER_G = difficulty === 'hard' ? 0.8 : difficulty === 'easy' ? 1.25 : 1;
    const TIER_TH = [0.62, 0.72, 0.78, 0.945].map((t) => Math.pow(t, TIER_G));
    const tierOf = (ratio, krillionOk) => {
      const r = Number.isFinite(ratio) ? ratio : 0;
      if (r < TIER_TH[0]) return 'miss';
      if (r < TIER_TH[1]) return 'schooler';
      if (r < TIER_TH[2]) return 'rare';
      if (r < TIER_TH[3] || !krillionOk) return 'deep';
      return 'krillion';
    };
    const basePaddleW = difficulty === 'hard' ? 76 : difficulty === 'easy' ? 104 : 88;

    let started = false;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    let timeLeft = GAME_DURATION;
    let ballsLeft = 3;
    let score = 0;
    let wideTimer = 0;

    const paddle = {
      x: LOGICAL_W / 2,
      y: LOGICAL_H - 30,
      w: basePaddleW,
      h: 14,
      speed: 320,
    };

    const ball = {
      x: LOGICAL_W / 2,
      y: paddle.y - 14,
      vx: 0,
      vy: 0,
      r: 7.5,
      speed: baseBallSpeed,
      attached: true,
      trail: [],
    };

    const keys = { left: false, right: false };

    // Build 5 rows x 8 cols layered cardboard brick wall
    const ROWS = 5;
    const COLS = 8;
    const brickGap = 5;
    const marginX = 24;
    const brickW = (LOGICAL_W - marginX * 2 - brickGap * (COLS - 1)) / COLS;
    const brickH = 20;
    const wallTop = 44;

    const rowColors = [PALETTE.gold, PALETTE.accent, PALETTE.teal, PALETTE.moss, PALETTE.kraft];
    const rowScores = [25, 20, 15, 12, 10];
    const bricks = [];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const hp = r === 0 ? 2 : 1;
        bricks.push({
          x: marginX + c * (brickW + brickGap),
          y: wallTop + r * (brickH + brickGap),
          w: brickW,
          h: brickH,
          hp,
          maxHp: hp,
          color: rowColors[r],
          pts: rowScores[r],
          alive: true,
        });
      }
    }

    const totalBricks = bricks.length;
    let bricksBroken = 0;
    const drops = [];
    const particles = [];

    const spawnShards = (x, y, color, count = 7) => {
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const spd = 45 + rng() * 110;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3 + rng() * 4,
          rot: rng() * Math.PI,
          color,
          life: 0.45 + rng() * 0.2,
          maxLife: 0.65,
        });
      }
    };

    const launchBall = () => {
      if (finished) return;
      if (!started) started = true;
      if (!ball.attached) return;
      const angle = -Math.PI / 2 + (rng() - 0.5) * 0.72;
      ball.speed = baseBallSpeed;
      ball.vx = Math.cos(angle) * ball.speed;
      ball.vy = Math.sin(angle) * ball.speed;
      ball.attached = false;
      playSfx(opts, 'jump');
    };

    const ui = setupCanvas(container, LOGICAL_W, LOGICAL_H, {
      touchHint: '',
      touchButtons: [
        {
          side: 'left',
          dir: 'left',
          label: '◀',
          ariaLabel: isVi ? 'Sang trái' : 'Move Left',
          onDown: () => { if (!started) started = true; keys.left = true; },
          onUp: () => { keys.left = false; },
        },
        {
          side: 'left',
          dir: 'right',
          label: '▶',
          ariaLabel: isVi ? 'Sang phải' : 'Move Right',
          onDown: () => { if (!started) started = true; keys.right = true; },
          onUp: () => { keys.right = false; },
        },
        {
          side: 'right',
          label: isVi ? 'PHÓNG BÓNG' : 'LAUNCH',
          ariaLabel: isVi ? 'Phóng bóng' : 'Launch Ball',
          primary: true,
          wide: true,
          onDown: launchBall,
        },
      ],
    });

    const { ctx, canvas, setHud, signal } = ui;
    const bgPat = createPaperPattern(ctx, PALETTE.paper);

    const finishGame = (cleared) => {
      if (finished) return;
      finished = true;

      const breakRatio = bricksBroken / totalBricks;
      const ratio = Math.min(1, breakRatio * 0.85 + (ballsLeft / 3) * 0.15);
      const tier = tierOf(ratio, cleared && ballsLeft >= 2);
      const finalScore = score + ballsLeft * 60 + (cleared ? Math.round(timeLeft * 6) + 120 : 0);

      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');

      const summary = isVi
        ? (cleared
          ? `Phá sạch ${totalBricks} viên gạch, còn ${Math.ceil(timeLeft)} giây.`
          : `Phá được ${bricksBroken}/${totalBricks} viên gạch (${finalScore} điểm).`)
        : (cleared
          ? `Cleared all ${totalBricks} bricks, ${Math.ceil(timeLeft)} s left.`
          : `Broke ${bricksBroken}/${totalBricks} bricks (${finalScore} pts).`);

      finishTimer = setTimeout(() => {
        if (!doneCalled) {
          doneCalled = true;
          opts.done?.({ tier, score: finalScore, summary });
        }
      }, 650);
    };

    const setPaddleX = (lx) => {
      const half = paddle.w / 2;
      paddle.x = Math.max(half + 6, Math.min(LOGICAL_W - half - 6, lx));
    };

    // Mouse: the shield follows the cursor. Touch/pen: relative drag (shield moves by the
    // finger's travel, so the finger can rest above it). Touching launches the ball.
    attachAxisDrag(canvas, {
      signal,
      width: LOGICAL_W,
      height: LOGICAL_H,
      axis: 'x',
      relative: 'touch',
      getValue: () => paddle.x,
      onStart: (p) => {
        if (finished) return;
        if (p.type === 'mouse') setPaddleX(p.x);
        launchBall();
      },
      onChange: (v) => { if (!finished) setPaddleX(v); },
    });

    canvas.addEventListener('pointermove', (e) => {
      if (finished || e.pointerType !== 'mouse') return;
      setPaddleX(canvasPoint(canvas, e, LOGICAL_W, LOGICAL_H).x);
    }, { signal });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        if (!started) started = true;
        keys.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        if (!started) started = true;
        keys.right = true;
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        launchBall();
      }
    }, { signal });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    }, { signal });

    const updateHud = () => {
      setHud([
        { label: isVi ? 'Gạch' : 'Bricks', value: `${bricksBroken}/${totalBricks}`, highlight: true },
        { label: isVi ? 'Điểm' : 'Score', value: score, accent: true },
        { label: isVi ? 'Bóng' : 'Balls', value: '●'.repeat(Math.max(0, ballsLeft)) || '0', danger: ballsLeft <= 1 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 8 },
      ]);
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (started && !finished) {
        timeLeft = Math.max(0, timeLeft - dt);
        if (timeLeft <= 0) finishGame(false);

        if (wideTimer > 0) {
          wideTimer = Math.max(0, wideTimer - dt);
          paddle.w = wideTimer > 0 ? Math.min(142, basePaddleW * 1.45) : basePaddleW;
        }

        if (keys.left) paddle.x -= paddle.speed * dt;
        if (keys.right) paddle.x += paddle.speed * dt;
        const half = paddle.w / 2;
        paddle.x = Math.max(half + 6, Math.min(LOGICAL_W - half - 6, paddle.x));

        if (ball.attached) {
          ball.x = paddle.x;
          ball.y = paddle.y - paddle.h / 2 - ball.r - 1;
        } else {
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;

          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 8) ball.trail.shift();

          // Wall bounces
          if (ball.x - ball.r < 6) {
            ball.x = 6 + ball.r;
            ball.vx = Math.abs(ball.vx);
            playSfx(opts, 'tick');
          } else if (ball.x + ball.r > LOGICAL_W - 6) {
            ball.x = LOGICAL_W - 6 - ball.r;
            ball.vx = -Math.abs(ball.vx);
            playSfx(opts, 'tick');
          }
          if (ball.y - ball.r < 6) {
            ball.y = 6 + ball.r;
            ball.vy = Math.abs(ball.vy);
            playSfx(opts, 'tick');
          }

          // Paddle collision
          if (
            ball.vy > 0 &&
            ball.y + ball.r >= paddle.y - paddle.h / 2 &&
            ball.y - ball.r <= paddle.y + paddle.h / 2 &&
            ball.x >= paddle.x - half - ball.r * 0.5 &&
            ball.x <= paddle.x + half + ball.r * 0.5
          ) {
            const rel = Math.max(-1, Math.min(1, (ball.x - paddle.x) / half));
            const bounceAngle = rel * (Math.PI * 0.36); // max ~65 deg
            ball.vx = Math.sin(bounceAngle) * ball.speed;
            ball.vy = -Math.cos(bounceAngle) * ball.speed;
            ball.y = paddle.y - paddle.h / 2 - ball.r - 0.5;
            playSfx(opts, 'jump');
          }

          // Brick collisions
          for (const br of bricks) {
            if (!br.alive) continue;
            const closestX = Math.max(br.x, Math.min(ball.x, br.x + br.w));
            const closestY = Math.max(br.y, Math.min(ball.y, br.y + br.h));
            const dx = ball.x - closestX;
            const dy = ball.y - closestY;
            if (dx * dx + dy * dy <= ball.r * ball.r) {
              if (Math.abs(dx) > Math.abs(dy)) ball.vx = -ball.vx;
              else ball.vy = -ball.vy;

              br.hp -= 1;
              if (br.hp <= 0) {
                br.alive = false;
                bricksBroken += 1;
                score += br.pts;
                spawnShards(br.x + br.w / 2, br.y + br.h / 2, br.color, 8);
                // Decay speed curve adapted from jakesgordon/javascript-breakout
                ball.speed += 7 * (1 - ball.speed / maxBallSpeed);
                const mag = Math.hypot(ball.vx, ball.vy) || 1;
                ball.vx = (ball.vx / mag) * ball.speed;
                ball.vy = (ball.vy / mag) * ball.speed;
                playSfx(opts, 'good');

                // Occasional power-up drop
                if (rng() < 0.22) {
                  drops.push({
                    x: br.x + br.w / 2,
                    y: br.y + br.h / 2,
                    vy: 112,
                    kind: rng() < 0.52 ? 'wide' : 'bonus',
                  });
                }

                if (bricksBroken >= totalBricks) {
                  finishGame(true);
                }
              } else {
                spawnShards(br.x + br.w / 2, br.y + br.h / 2, PALETTE.paperLight, 4);
                playSfx(opts, 'tick');
              }
              break;
            }
          }

          // Missed ball at bottom
          if (ball.y - ball.r > LOGICAL_H + 10) {
            ballsLeft -= 1;
            ball.trail.length = 0;
            playSfx(opts, 'bad');
            haptic(20);
            if (ballsLeft <= 0) {
              finishGame(false);
            } else {
              ball.attached = true;
              ball.vx = 0;
              ball.vy = 0;
            }
          }
        }

        // Update power-up drops
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.y += d.vy * dt;
          if (
            d.y + 10 >= paddle.y - paddle.h / 2 &&
            d.y - 10 <= paddle.y + paddle.h / 2 &&
            Math.abs(d.x - paddle.x) <= half + 10
          ) {
            if (d.kind === 'wide') {
              wideTimer = 8.5;
              paddle.w = Math.min(142, basePaddleW * 1.45);
            } else {
              score += 50;
            }
            spawnShards(d.x, d.y, PALETTE.gold, 8);
            playSfx(opts, 'great');
            drops.splice(i, 1);
          } else if (d.y > LOGICAL_H + 16) {
            drops.splice(i, 1);
          }
        }
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 170 * dt;
        p.rot += 5 * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      // --- RENDER ---
      ctx.fillStyle = bgPat;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Decorative parchment frame inner border
      ctx.save();
      ctx.strokeStyle = 'rgba(58,41,28,0.22)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(6, 6, LOGICAL_W - 12, LOGICAL_H - 12);
      ctx.restore();

      // Bricks
      for (const br of bricks) {
        if (!br.alive) continue;
        drawPaperRect(ctx, br.x, br.y, br.w, br.h, br.color, {
          radius: 3,
          lineWidth: 1.5,
          stitch: br.hp > 1,
          shadowOffsetX: 2,
          shadowOffsetY: 2.5,
          shadowBlur: 3,
        });
        if (br.maxHp === 2 && br.hp === 1) {
          // Cracked paper seam
          ctx.save();
          ctx.strokeStyle = PALETTE.ink;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(br.x + br.w * 0.35, br.y + 2);
          ctx.lineTo(br.x + br.w * 0.5, br.y + br.h * 0.55);
          ctx.lineTo(br.x + br.w * 0.65, br.y + br.h - 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Power-up drops
      for (const d of drops) {
        const fill = d.kind === 'wide' ? PALETTE.teal : PALETTE.gold;
        drawPaperPoly(ctx, [
          [d.x, d.y - 16], [d.x + 18, d.y], [d.x, d.y + 16], [d.x - 18, d.y],
        ], fill, { lineWidth: 1.5, shadowOffsetX: 1.5, shadowOffsetY: 2, shadowBlur: 3 });
        ctx.save();
        ctx.fillStyle = PALETTE.paperLight;
        ctx.font = `700 ${ui.fs(10)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.kind === 'wide' ? '↔' : '+50', d.x, d.y + 0.5, 30);
        ctx.restore();
      }

      // Papercraft shield paddle
      const px = paddle.x - paddle.w / 2;
      const py = paddle.y - paddle.h / 2;
      drawPaperRect(ctx, px, py, paddle.w, paddle.h, wideTimer > 0 ? PALETTE.teal : PALETTE.paperLight, {
        radius: 6,
        lineWidth: 2,
        stitch: true,
        shadowOffsetX: 2,
        shadowOffsetY: 3.5,
      });
      // Center shield boss
      ctx.save();
      ctx.fillStyle = PALETTE.gold;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(paddle.x, paddle.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Orb trail
      for (let i = 0; i < ball.trail.length; i++) {
        const t = ball.trail[i];
        const a = ((i + 1) / ball.trail.length) * 0.35;
        ctx.fillStyle = `rgba(217,163,58,${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, ball.r * (0.45 + (i / ball.trail.length) * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing ball
      ctx.save();
      ctx.shadowColor = 'rgba(217,163,58,0.65)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = PALETTE.gold;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.paperLight;
      ctx.beginPath();
      ctx.arc(ball.x - 2.2, ball.y - 2.2, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Particles
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.75);
        ctx.restore();
      }

      if (!started && !finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          ui.isTouch ? (isVi ? 'Chạm để phóng bóng' : 'Tap to launch') : (isVi ? 'Chạm hoặc Space để phóng bóng' : 'Tap or Space to launch'),
          isVi ? `${totalBricks} viên gạch · 50 giây` : `${totalBricks} bricks · 50 s`
        );
      } else if (finished) {
        const cleared = bricksBroken >= totalBricks;
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          isVi ? (cleared ? 'Phá sạch tường rồi!' : 'Hết lượt rồi') : (cleared ? 'Wall cleared!' : 'Out of balls'),
          isVi ? `Phá được ${bricksBroken}/${totalBricks} gạch · ${score} điểm` : `${bricksBroken}/${totalBricks} bricks · ${score} pts`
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
