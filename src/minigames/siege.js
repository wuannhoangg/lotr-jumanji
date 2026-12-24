// Phòng Thủ Tường Thành / Citadel Siege
// Adapted from dwmkerr/spaceinvaders (js/spaceinvaders.js, MIT License)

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
  attachPointerControls,
  haptic,
} from './paper_canvas.js';

const CONTROLS_TOUCH = {
  vi: 'Kéo ngang để dời máy bắn, chạm để bắn',
  en: 'Drag sideways to move, tap to fire',
};

const LOGICAL_W = 480;
const LOGICAL_H = 400;
const WALL_Y = 344;
const GAME_DURATION = 45;

export default {
  id: 'siege',
  category: 'action',
  roles: ['peril', 'trial', 'gate'],
  title: {
    vi: 'Phòng Thủ Tường Thành',
    en: 'Citadel Siege',
  },
  subtitle: {
    vi: 'Đẩy lùi hai đợt quân địch',
    en: 'Repel two waves of invaders',
  },
  controls: {
    vi: 'Trái/Phải hoặc A/D: di chuyển. Space: bắn',
    en: 'Left/Right or A/D: move. Space: fire',
  },
  controlsTouch: CONTROLS_TOUCH,
  credit: 'Adapted from dwmkerr/spaceinvaders (MIT)',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'hard' ? 'hard' : opts.difficulty === 'easy' ? 'easy' : 'normal';
    const rng = makeRng(opts.seed ?? 101);

    const baseInvaderSpeed = difficulty === 'hard' ? 42 : difficulty === 'easy' ? 28 : 34;
    const baseBombRate = difficulty === 'hard' ? 0.58 : difficulty === 'easy' ? 0.32 : 0.44;
    const bombSpeed = difficulty === 'hard' ? 148 : difficulty === 'easy' ? 108 : 128;
    const boltCooldown = difficulty === 'hard' ? 0.28 : 0.24;

    // Tier cut-offs (normal). Winning needs both waves cleared inside 45s; only a
    // win that keeps >= 2 lives reaches krillion. Easy/hard bend each cut-off by an exponent.
    const TIER_G = difficulty === 'hard' ? 0.8 : difficulty === 'easy' ? 1.25 : 1;
    const TIER_TH = [0.30, 0.46, 0.59, 0.95].map((t) => Math.pow(t, TIER_G));
    const tierOf = (ratio, krillionOk) => {
      const r = Number.isFinite(ratio) ? ratio : 0;
      if (r < TIER_TH[0]) return 'miss';
      if (r < TIER_TH[1]) return 'schooler';
      if (r < TIER_TH[2]) return 'rare';
      if (r < TIER_TH[3] || !krillionOk) return 'deep';
      return 'krillion';
    };

    let started = false;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    let timeLeft = GAME_DURATION;
    let lives = 3;
    let score = 0;
    let wave = 1;
    let totalInvadersSpawned = 0;
    let totalDestroyed = 0;
    let waveBannerTimer = 0;
    let invulnTimer = 0;
    let fireTimer = 0;
    let autoFire = false;

    const player = {
      x: LOGICAL_W / 2,
      y: WALL_Y - 12,
      w: 38,
      h: 22,
      speed: 235,
    };

    const keys = { left: false, right: false, fire: false };
    let pointerActive = false;

    // 3 destructible white-cardboard merlon shields
    const shields = [108, 240, 372].map((cx) => ({
      x: cx - 26,
      y: WALL_Y - 52,
      w: 52,
      h: 14,
      hp: 4,
      maxHp: 4,
    }));

    const invaders = [];
    const bolts = [];
    const bombs = [];
    const particles = [];

    let invaderDir = 1;
    let invaderStepAnim = 0;

    const spawnWave = (waveNum) => {
      invaders.length = 0;
      bombs.length = 0;
      const rows = 3;
      const cols = waveNum === 1 ? 6 : 7;
      const spacingX = waveNum === 1 ? 56 : 50;
      const spacingY = 34;
      const startX = (LOGICAL_W - (cols - 1) * spacingX) / 2;
      const startY = 50;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          invaders.push({
            x: startX + c * spacingX,
            y: startY + r * spacingY,
            w: 28,
            h: 20,
            row: r,
            col: c,
            pts: r === 0 ? 25 : r === 1 ? 15 : 10,
            color: r === 0 ? PALETTE.accent : r === 1 ? '#5c4636' : PALETTE.teal,
            alive: true,
          });
          totalInvadersSpawned += 1;
        }
      }
      invaderDir = 1;
      waveBannerTimer = 1.2;
    };

    spawnWave(1);

    const spawnBurst = (x, y, color, count = 8) => {
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const spd = 40 + rng() * 110;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3 + rng() * 4,
          rot: rng() * Math.PI,
          color,
          life: 0.45 + rng() * 0.25,
          maxLife: 0.7,
        });
      }
    };

    const fireBolt = () => {
      if (finished || fireTimer > 0) return;
      if (!started) started = true;
      bolts.push({
        x: player.x,
        y: player.y - 16,
        vy: -360,
        w: 5,
        h: 16,
      });
      fireTimer = boltCooldown;
      playSfx(opts, 'shoot');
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
          label: isVi ? 'BẮN' : 'FIRE',
          ariaLabel: isVi ? 'Bắn' : 'Fire Bolt',
          primary: true,
          wide: true,
          onDown: () => { if (!started) started = true; keys.fire = true; fireBolt(); },
          onUp: () => { keys.fire = false; },
        },
        {
          side: 'right',
          label: isVi ? 'TỰ BẮN' : 'AUTO',
          ariaLabel: isVi ? 'Bật tắt tự bắn' : 'Toggle Auto Fire',
          onDown: (e) => {
            if (!started) started = true;
            autoFire = !autoFire;
            if (e?.currentTarget) {
              e.currentTarget.style.background = autoFire ? PALETTE.moss : PALETTE.kraft;
              e.currentTarget.style.color = autoFire ? PALETTE.paperLight : PALETTE.ink;
            }
          },
        },
      ],
    });

    const { ctx, canvas, setHud, signal } = ui;
    const skyPat = createPaperPattern(ctx, '#efe6d5');

    const finishGame = (victory) => {
      if (finished) return;
      finished = true;

      const totalPossible = 18 + 21; // 2 waves: 3x6 + 3x7 = 39
      const destroyRatio = totalDestroyed / totalPossible;
      const lifeBonus = (lives / 3) * 0.12;
      const winBonus = victory ? 0.16 : 0;
      const ratio = Math.min(1, destroyRatio * 0.72 + lifeBonus + winBonus);
      const tier = tierOf(ratio, victory && lives >= 2);
      const finalScore = score + lives * 60 + (victory ? Math.round(timeLeft * 6) + 120 : 0);

      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');

      const summary = isVi
        ? (victory
          ? `Giữ được thành! Hạ ${totalDestroyed}/${totalPossible} quân địch, còn ${lives} tim.`
          : `Hạ ${totalDestroyed}/${totalPossible} quân địch, dừng ở Đợt ${wave}/2.`)
        : (victory
          ? `Held the wall! Defeated ${totalDestroyed}/${totalPossible}, ${lives} lives left.`
          : `Defeated ${totalDestroyed}/${totalPossible} invaders on Wave ${wave}/2.`);

      finishTimer = setTimeout(() => {
        if (!doneCalled) {
          doneCalled = true;
          opts.done?.({ tier, score: finalScore, summary });
        }
      }, 650);
    };

    const onKeyDown = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        if (!started) started = true;
        keys.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        if (!started) started = true;
        keys.right = true;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!started) started = true;
        keys.fire = true;
        fireBolt();
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
      else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keys.fire = false;
    };

    const movePlayerToX = (lx) => {
      player.x = Math.max(28, Math.min(LOGICAL_W - 28, lx));
    };

    // The first finger on the board slides the ballista and fires on touch-down; extra
    // fingers are ignored (the thumb buttons are separate pointers).
    let moveId = null;
    let dragFrom = 0;
    const endMove = (p) => { if (p.id === moveId) { moveId = null; pointerActive = false; } };
    attachPointerControls(canvas, {
      signal,
      width: LOGICAL_W,
      height: LOGICAL_H,
      onDown: (p) => {
        if (finished || moveId !== null) return;
        if (!started) started = true;
        moveId = p.id;
        pointerActive = true;
        // Mouse jumps to the cursor; touch drags relative so the finger never hides the ballista.
        dragFrom = player.x;
        if (p.type === 'mouse') movePlayerToX(p.x);
        fireBolt();
      },
      onMove: (p) => {
        if (!pointerActive || finished || p.id !== moveId) return;
        movePlayerToX(p.type === 'mouse' ? p.x : dragFrom + p.dx * 1.2);
      },
      onUp: endMove,
      onCancel: endMove,
    });
    window.addEventListener('keydown', onKeyDown, { signal });
    window.addEventListener('keyup', onKeyUp, { signal });

    const updateHud = () => {
      setHud([
        { label: isVi ? 'Đợt' : 'Wave', value: `${wave}/2`, highlight: true },
        { label: isVi ? 'Điểm' : 'Score', value: score, accent: true },
        { label: isVi ? 'Tim' : 'Lives', value: '♥'.repeat(Math.max(0, lives)) || '0', danger: lives <= 1 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 8 },
      ]);
    };

    const drawInvader = (inv) => {
      const sway = Math.sin(invaderStepAnim * 6 + inv.col * 0.6) * 1.5;
      const cx = inv.x;
      const cy = inv.y + sway;
      if (inv.row === 0) {
        // Orc archer crown cutout
        drawPaperPoly(ctx, [
          [cx - 13, cy + 8], [cx - 11, cy - 6], [cx - 5, cy - 2],
          [cx, cy - 10], [cx + 5, cy - 2], [cx + 11, cy - 6], [cx + 13, cy + 8],
        ], inv.color, { lineWidth: 1.5, shadowOffsetX: 2, shadowOffsetY: 2.5, shadowBlur: 3 });
      } else if (inv.row === 1) {
        // Goblin raider diamond-helm
        drawPaperPoly(ctx, [
          [cx, cy - 10], [cx + 14, cy - 1], [cx + 10, cy + 9],
          [cx - 10, cy + 9], [cx - 14, cy - 1],
        ], inv.color, { lineWidth: 1.5, shadowOffsetX: 2, shadowOffsetY: 2.5, shadowBlur: 3 });
      } else {
        // Cardboard shield-bearer
        drawPaperRect(ctx, cx - 13, cy - 9, 26, 18, inv.color, {
          radius: 4, lineWidth: 1.5, shadowOffsetX: 2, shadowOffsetY: 2.5, shadowBlur: 3,
        });
      }
      // Glowing paper eyes
      ctx.fillStyle = PALETTE.paperLight;
      ctx.fillRect(cx - 6, cy - 2, 4, 3);
      ctx.fillRect(cx + 2, cy - 2, 4, 3);
    };

    const drawBallista = () => {
      if (invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 0) return;
      const cx = player.x;
      const cy = player.y;

      // Crossbow arms
      drawPaperPoly(ctx, [
        [cx - 22, cy + 2], [cx, cy - 8], [cx + 22, cy + 2], [cx + 18, cy + 6], [cx, cy - 2], [cx - 18, cy + 6],
      ], PALETTE.kraft, { lineWidth: 1.6, shadowOffsetX: 2, shadowOffsetY: 3 });

      // Ballista carriage
      drawPaperRect(ctx, cx - 10, cy - 6, 20, 18, PALETTE.paperLight, {
        radius: 3, lineWidth: 1.8, shadowOffsetX: 2, shadowOffsetY: 3,
      });

      // Loaded bolt tip
      drawPaperPoly(ctx, [
        [cx, cy - 17], [cx + 4, cy - 7], [cx - 4, cy - 7],
      ], PALETTE.accent, { lineWidth: 1.3, shadow: false });
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (started && !finished) {
        timeLeft = Math.max(0, timeLeft - dt);
        if (timeLeft <= 0) {
          finishGame(false);
        }

        if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
        if (fireTimer > 0) fireTimer = Math.max(0, fireTimer - dt);
        if (waveBannerTimer > 0) waveBannerTimer = Math.max(0, waveBannerTimer - dt);

        // Player movement
        if (keys.left) player.x -= player.speed * dt;
        if (keys.right) player.x += player.speed * dt;
        player.x = Math.max(28, Math.min(LOGICAL_W - 28, player.x));

        if ((keys.fire || autoFire) && fireTimer <= 0) {
          fireBolt();
        }

        // Update bolts
        for (let i = bolts.length - 1; i >= 0; i--) {
          const b = bolts[i];
          b.y += b.vy * dt;
          if (b.y < -20) {
            bolts.splice(i, 1);
          }
        }

        // Invader march (speed scales up as invaders are eliminated, like spaceinvaders.js)
        const aliveInvaders = invaders.filter((inv) => inv.alive);
        if (aliveInvaders.length === 0) {
          if (wave === 1) {
            score += 100;
            wave = 2;
            playSfx(opts, 'great');
            spawnWave(2);
          } else {
            score += 150;
            finishGame(true);
          }
        } else {
          invaderStepAnim += dt;
          const waveMult = wave === 2 ? 1.24 : 1.0;
          const speedBoost = 1 + (1 - aliveInvaders.length / invaders.length) * 1.15;
          const vx = baseInvaderSpeed * waveMult * speedBoost * invaderDir;

          let hitEdge = false;
          for (const inv of aliveInvaders) {
            inv.x += vx * dt;
            if ((invaderDir > 0 && inv.x > LOGICAL_W - 26) || (invaderDir < 0 && inv.x < 26)) {
              hitEdge = true;
            }
          }

          if (hitEdge) {
            invaderDir *= -1;
            for (const inv of aliveInvaders) {
              inv.y += 16;
              if (inv.y + inv.h / 2 >= WALL_Y - 56) {
                finishGame(false);
                break;
              }
            }
          }
          const roundOver = finished;

          // Bottom-most invaders in each column can drop bombs
          const bottomByCol = new Map();
          for (const inv of aliveInvaders) {
            const cur = bottomByCol.get(inv.col);
            if (!cur || inv.row > cur.row) bottomByCol.set(inv.col, inv);
          }
          const rate = baseBombRate * (wave === 2 ? 1.25 : 1.0);
          for (const shooter of bottomByCol.values()) {
            if (roundOver) break;
            if (rng() < rate * dt) {
              bombs.push({
                x: shooter.x,
                y: shooter.y + 12,
                vy: bombSpeed + rng() * 28,
                r: 5,
              });
            }
          }
        }

        // Bolt vs Invaders & Shields
        for (let i = bolts.length - 1; i >= 0; i--) {
          const b = bolts[i];
          let consumed = false;

          for (const inv of invaders) {
            if (!inv.alive) continue;
            if (Math.abs(b.x - inv.x) < inv.w * 0.56 && Math.abs(b.y - inv.y) < inv.h * 0.65) {
              inv.alive = false;
              totalDestroyed += 1;
              score += inv.pts;
              spawnBurst(inv.x, inv.y, inv.color, 9);
              playSfx(opts, 'tick');
              consumed = true;
              break;
            }
          }

          if (consumed) bolts.splice(i, 1);
        }

        // Update bombs & check collisions
        for (let i = bombs.length - 1; i >= 0; i--) {
          const bm = bombs[i];
          bm.y += bm.vy * dt;
          if (bm.y > WALL_Y + 12) {
            bombs.splice(i, 1);
            continue;
          }

          // Bomb vs Merlon shields
          let hitShield = false;
          for (const sh of shields) {
            if (sh.hp > 0 && bm.x >= sh.x - 4 && bm.x <= sh.x + sh.w + 4 && bm.y >= sh.y && bm.y <= sh.y + sh.h) {
              sh.hp -= 1;
              spawnBurst(bm.x, bm.y, PALETTE.paperLight, 6);
              bombs.splice(i, 1);
              hitShield = true;
              break;
            }
          }
          if (hitShield) continue;

          // Bomb vs Ballista
          if (
            invulnTimer <= 0 &&
            Math.abs(bm.x - player.x) < player.w * 0.48 &&
            Math.abs(bm.y - player.y) < player.h * 0.65
          ) {
            bombs.splice(i, 1);
            lives -= 1;
            invulnTimer = 1.25;
            haptic(20);
            spawnBurst(player.x, player.y, PALETTE.accent, 12);
            playSfx(opts, 'bad');
            if (lives <= 0) {
              finishGame(false);
            }
          }
        }
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 150 * dt;
        p.rot += 5 * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      // --- RENDER ---
      ctx.fillStyle = skyPat;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Distant parchment mountain range
      drawPaperPoly(ctx, [
        [0, WALL_Y], [70, 250], [150, 290], [235, 220], [320, 275], [410, 235], [LOGICAL_W, 270], [LOGICAL_W, WALL_Y],
      ], 'rgba(201,169,122,0.22)', { stroke: 'rgba(58,41,28,0.18)', lineWidth: 1.2, shadow: false });

      // White cardboard Citadel battlements along the bottom
      drawPaperRect(ctx, -2, WALL_Y, LOGICAL_W + 4, LOGICAL_H - WALL_Y + 4, PALETTE.paperLight, {
        radius: 0, lineWidth: 2, shadow: false,
      });
      for (let bx = 8; bx < LOGICAL_W; bx += 42) {
        drawPaperRect(ctx, bx, WALL_Y - 10, 24, 12, PALETTE.paperLight, {
          radius: 2, lineWidth: 1.5, shadowOffsetX: 1, shadowOffsetY: 2, shadowBlur: 2,
        });
      }

      // Merlon shields
      for (const sh of shields) {
        if (sh.hp <= 0) continue;
        const alpha = 0.45 + (sh.hp / sh.maxHp) * 0.55;
        ctx.save();
        ctx.globalAlpha = alpha;
        drawPaperRect(ctx, sh.x, sh.y, sh.w, sh.h, PALETTE.paperLight, {
          radius: 3, lineWidth: 1.6, stitch: sh.hp > 2,
        });
        ctx.restore();
      }

      // Invaders
      for (const inv of invaders) {
        if (inv.alive) drawInvader(inv);
      }

      // Paper bolts
      for (const b of bolts) {
        drawPaperPoly(ctx, [
          [b.x, b.y - 9], [b.x + 3.5, b.y + 6], [b.x, b.y + 3], [b.x - 3.5, b.y + 6],
        ], PALETTE.gold, { lineWidth: 1.2, shadow: false });
      }

      // Enemy bombs
      for (const bm of bombs) {
        drawPaperPoly(ctx, [
          [bm.x, bm.y - 6], [bm.x + 6, bm.y], [bm.x, bm.y + 6], [bm.x - 6, bm.y],
        ], PALETTE.danger, { lineWidth: 1.3, shadowOffsetX: 1, shadowOffsetY: 2, shadowBlur: 2 });
      }

      // Ballista
      drawBallista();

      // Particles
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        ctx.restore();
      }

      if (!started && !finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          ui.isTouch ? (isVi ? 'Chạm để bắt đầu' : 'Tap to start') : (isVi ? 'Space hoặc chạm để bắt đầu' : 'Space or tap to start'),
          isVi ? '2 đợt · 45 giây' : '2 waves · 45 s'
        );
      } else if (waveBannerTimer > 0 && !finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H - 120,
          isVi ? `Đợt ${wave}/2` : `Wave ${wave}/2`
        );
      } else if (finished) {
        const won = lives > 0 && totalDestroyed >= 39;
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          isVi ? (won ? 'Thành vẫn vững!' : 'Thành đã thất thủ!') : (won ? 'Citadel Held!' : 'Citadel Fell!'),
          isVi ? `Hạ ${totalDestroyed}/39 quân địch · ${score} điểm` : `${totalDestroyed}/39 defeated · ${score} pts`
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
