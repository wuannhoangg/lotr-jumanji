// Tuyết Lở Đỉnh Gió / Windpeak Avalanche
// Adapted from basicallydan/skifree.js (MIT License)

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
  createReadyGate,
  haptic,
} from './paper_canvas.js';

const CONTROLS_TOUCH = {
  vi: 'Kéo ngang để lái, chạm NHẢY hoặc vuốt lên',
  en: 'Drag sideways to steer, tap JUMP or swipe up',
};

const LOGICAL_W = 480;
const LOGICAL_H = 420;
const RUN_DURATION = 28; // seconds
const PLAYER_Y = 148;

export default {
  id: 'ski',
  category: 'action',
  roles: ['peril', 'trap', 'gate'],
  title: {
    vi: 'Tuyết Lở Đỉnh Gió',
    en: 'Windpeak Avalanche',
  },
  subtitle: {
    vi: 'Né cây và đá, thoát khỏi quái thú trong 28 giây',
    en: 'Dodge pines and rocks, outrun the beast for 28 s',
  },
  controls: {
    vi: 'Trái/Phải hoặc A/D: lái. Space: nhảy',
    en: 'Left/Right or A/D: steer. Space: jump',
  },
  controlsTouch: CONTROLS_TOUCH,
  credit: 'Adapted from basicallydan/skifree.js (MIT)',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'hard' ? 'hard' : opts.difficulty === 'easy' ? 'easy' : 'normal';
    const rng = makeRng(opts.seed ?? 108);

    const baseSpeed = difficulty === 'hard' ? 235 : difficulty === 'easy' ? 185 : 210;
    const spawnInterval = difficulty === 'hard' ? 0.29 : difficulty === 'easy' ? 0.42 : 0.33;
    const beastSpawnTime = difficulty === 'hard' ? 4.5 : difficulty === 'easy' ? 7.5 : 6.0;
    const speedRamp = difficulty === 'hard' ? 5.0 : difficulty === 'easy' ? 3.2 : 4.2; // px/s gained per second
    const beastAdvance = difficulty === 'hard' ? 30 : difficulty === 'easy' ? 16 : 24; // px/s closing speed
    const doubleChance = difficulty === 'hard' ? 0.28 : difficulty === 'easy' ? 0.1 : 0.2; // paired obstacles
    // Survivor score = lives*2 + min(ramps, RAMP_CAP). Cuts = [schooler, rare, deep, krillion].
    // Normal krillion = no damage at all AND 7+ ramps cleared. Dying early is a miss.
    const RAMP_CAP = 8;
    const tierCuts = difficulty === 'hard' ? [2, 7, 11, 14]
      : difficulty === 'easy' ? [2, 5, 8, 11]
        : [2, 6, 9, 13];
    const deathMissBelow = difficulty === 'hard' ? 0.8 : difficulty === 'easy' ? 0.55 : 0.7; // fraction of run

    const input = { left: false, right: false, dragX: null };

    const triggerJumpBoost = () => {
      if (finished || stunTimer > 0 || !gate.live) return;
      if (jumpTimer <= 0 && boostCooldown <= 0) {
        jumpTimer = 0.62;
        boostTimer = 0.85;
        boostCooldown = 2.4;
        playSfx(opts, 'jump');
      }
    };

    const ui = setupCanvas(container, LOGICAL_W, LOGICAL_H, {
      touchHint: '',
      touchButtons: [
        { side: 'left', dir: 'left', label: '◀', ariaLabel: isVi ? 'Lái trái' : 'Steer Left', onDown: () => { input.left = true; }, onUp: () => { input.left = false; } },
        { side: 'left', dir: 'right', label: '▶', ariaLabel: isVi ? 'Lái phải' : 'Steer Right', onDown: () => { input.right = true; }, onUp: () => { input.right = false; } },
        { side: 'right', label: isVi ? 'NHẢY' : 'JUMP', ariaLabel: isVi ? 'Nhảy hoặc tăng tốc' : 'Jump or Boost', wide: true, primary: true, onDown: triggerJumpBoost },
      ],
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const snowPaper = createPaperPattern(ctx, '#f9f5ec');

    // Player state
    let px = LOGICAL_W / 2;
    let vx = 0;
    let lives = 3;
    let elapsed = 0;
    let distance = 0; // metres
    let rampsHit = 0;
    let jumpTimer = 0;
    let boostTimer = 0;
    let boostCooldown = 0;
    let stunTimer = 0;
    let invulnTimer = 0;

    // Trail tracks
    const tracks = [];
    // Terrain objects: { kind: 'smallTree'|'tallTree'|'rock'|'ramp'|'snow', x, y, r, used }
    const objects = [];
    let spawnAcc = 0;

    // Falling paper snowflakes
    const flakes = Array.from({ length: 28 }, () => ({
      x: rng() * LOGICAL_W,
      y: rng() * LOGICAL_H,
      s: 2 + rng() * 3,
      vy: 30 + rng() * 45,
      vx: -18 + rng() * 36,
    }));

    // Black-origami Fell Beast / Snow-troll (adapted from SkiFree Monster)
    const beast = {
      active: false,
      x: LOGICAL_W / 2,
      y: -60,
      wingPhase: 0,
      retreatTimer: 0,
    };

    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    // Seed initial obstacles ahead on slope
    const spawnObstacle = (yPos) => {
      // Weighted drop rates adapted from SkiFree (smallTree:4, tallTree:2, rock:2, ramp:1.5, snow:1)
      const roll = rng() * 10.5;
      let kind = 'smallTree';
      let r = 14;
      if (roll < 3.6) { kind = 'smallTree'; r = 13; }
      else if (roll < 5.6) { kind = 'tallTree'; r = 16; }
      else if (roll < 7.6) { kind = 'rock'; r = 14; }
      else if (roll < 9.3) { kind = 'ramp'; r = 18; }
      else { kind = 'snow'; r = 20; }

      const x = 28 + rng() * (LOGICAL_W - 56);
      objects.push({ kind, x, y: yPos, r, used: false });
    };

    for (let y = 260; y <= LOGICAL_H + 40; y += 52) {
      spawnObstacle(y);
    }

    const finishGame = (survived) => {
      if (finished) return;
      finished = true;

      const timeRatio = Math.min(1, elapsed / RUN_DURATION);
      let tier;
      if (!survived || lives <= 0) {
        tier = timeRatio >= deathMissBelow ? 'schooler' : 'miss';
      } else {
        tier = tierFromThresholds(Math.max(0, lives) * 2 + Math.min(RAMP_CAP, rampsHit), tierCuts);
      }
      const score = Math.round(distance * 2 + rampsHit * 60 + lives * 80);

      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');

      const summary = isVi
        ? `Trượt ${Math.round(distance)}m (${Math.min(RUN_DURATION, Math.round(elapsed))}/${RUN_DURATION} s), nhảy qua ${rampsHit} dốc.`
        : `Skied ${Math.round(distance)}m (${Math.min(RUN_DURATION, Math.round(elapsed))}/${RUN_DURATION} s), cleared ${rampsHit} jump ramps.`;

      finishTimer = setTimeout(() => {
        if (!doneCalled) {
          doneCalled = true;
          opts.done?.({ tier, score, summary });
        }
      }, 550);
    };

    // Keyboard & pointer controls
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); input.left = true; }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); input.right = true; }
      else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); triggerJumpBoost(); }
    }, { signal });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = false;
    }, { signal });

    // Mouse steers toward the cursor; touch drags relative to the sled. A swipe up jumps/boosts.
    let dragId = null;
    let dragFrom = 0;
    const endDrag = (p) => { if (p.id === dragId) { dragId = null; input.dragX = null; } };
    attachPointerControls(canvas, {
      signal,
      width: LOGICAL_W,
      height: LOGICAL_H,
      onDown: (p) => { dragId = p.id; dragFrom = px; input.dragX = p.type === 'mouse' ? p.x : px; },
      onMove: (p) => { if (p.id === dragId) input.dragX = p.type === 'mouse' ? p.x : dragFrom + p.dx * 1.3; },
      onUp: endDrag,
      onCancel: endDrag,
      onSwipe: (dir) => { if (dir === 'up') triggerJumpBoost(); },
    });

    const drawPine = (x, y, tall) => {
      const h = tall ? 40 : 28;
      const w = tall ? 24 : 18;
      // Trunk
      drawPaperRect(ctx, x - 3, y - 4, 6, 10, '#6e4d33', { radius: 1, lineWidth: 1.2, shadow: false });
      // Folded triangular tiers
      drawPaperPoly(ctx, [[x, y - h], [x + w * 0.65, y - 4], [x - w * 0.65, y - 4]], '#466e3a', {
        lineWidth: 1.5,
        crease: [[x, y - h], [x, y - 4]],
      });
      if (tall) {
        drawPaperPoly(ctx, [[x, y - h - 6], [x + w * 0.48, y - h * 0.42], [x - w * 0.48, y - h * 0.42]], PALETTE.moss, {
          lineWidth: 1.4,
          shadow: false,
        });
      }
      // Snow cap
      drawPaperPoly(ctx, [[x, y - h - (tall ? 6 : 0)], [x + 6, y - h + (tall ? 5 : 10)], [x - 6, y - h + (tall ? 5 : 10)]], PALETTE.paperLight, {
        stroke: PALETTE.ink,
        lineWidth: 1,
        shadow: false,
      });
    };

    const drawRock = (x, y) => {
      drawPaperPoly(
        ctx,
        [[x - 14, y + 6], [x - 10, y - 8], [x + 2, y - 12], [x + 14, y - 3], [x + 11, y + 8]],
        '#8c857b',
        { lineWidth: 1.6, crease: [[x - 2, y - 10], [x + 3, y + 7]] }
      );
    };

    const drawRamp = (x, y) => {
      drawPaperRect(ctx, x - 18, y - 7, 36, 14, PALETTE.gold, { radius: 3, lineWidth: 1.6 });
      ctx.save();
      ctx.fillStyle = PALETTE.accent;
      ctx.fillRect(x - 14, y - 5, 6, 10);
      ctx.fillRect(x - 2, y - 5, 6, 10);
      ctx.fillRect(x + 10, y - 5, 5, 10);
      ctx.restore();
    };

    const drawSled = () => {
      const airHeight = jumpTimer > 0 ? Math.sin((jumpTimer / 0.85) * Math.PI) * 26 : 0;
      const lean = Math.max(-0.42, Math.min(0.42, vx / 290));
      const blink = invulnTimer > 0 && Math.floor(elapsed * 16) % 2 === 0;

      // Ground shadow
      ctx.save();
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(px, PLAYER_Y + 12, 13 - airHeight * 0.12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (blink) return;

      ctx.save();
      ctx.translate(px, PLAYER_Y - airHeight);
      ctx.rotate(lean);

      // Sled runners
      drawPaperRect(ctx, -11, -12, 4, 24, PALETTE.kraft, { radius: 2, lineWidth: 1.2, shadow: false });
      drawPaperRect(ctx, 7, -12, 4, 24, PALETTE.kraft, { radius: 2, lineWidth: 1.2, shadow: false });
      // Sled deck
      drawPaperPoly(ctx, [[0, 14], [10, 6], [9, -12], [-9, -12], [-10, 6]], stunTimer > 0 ? PALETTE.danger : PALETTE.accent, {
        lineWidth: 1.7,
        shadow: false,
      });
      // Cloaked Fellowship rider (origami hood)
      drawPaperPoly(ctx, [[0, -10], [8, 4], [-8, 4]], PALETTE.teal, { lineWidth: 1.5, shadow: false });
      ctx.fillStyle = PALETTE.paperLight;
      ctx.beginPath();
      ctx.arc(0, -4, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Boost flame/wind ribbons
      if (boostTimer > 0) {
        drawPaperPoly(ctx, [[-4, -14], [0, -25], [4, -14]], PALETTE.gold, { lineWidth: 1.1, shadow: false });
      }
      ctx.restore();
    };

    const drawFellBeast = () => {
      if (!beast.active) return;
      const flap = Math.sin(beast.wingPhase) * 14;
      const bx = beast.x;
      const by = beast.y;
      ctx.save();
      // Shadow under beast
      ctx.fillStyle = 'rgba(30,22,18,0.22)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 26, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Left & right jagged black-origami wings
      drawPaperPoly(
        ctx,
        [[bx, by], [bx - 36, by - 14 + flap], [bx - 24, by + 10 + flap * 0.4], [bx - 10, by + 6]],
        '#25201e',
        { stroke: PALETTE.ink, lineWidth: 1.6, crease: [[bx, by], [bx - 24, by + 2 + flap * 0.5]] }
      );
      drawPaperPoly(
        ctx,
        [[bx, by], [bx + 36, by - 14 + flap], [bx + 24, by + 10 + flap * 0.4], [bx + 10, by + 6]],
        '#25201e',
        { stroke: PALETTE.ink, lineWidth: 1.6, crease: [[bx, by], [bx + 24, by + 2 + flap * 0.5]] }
      );
      // Angular body & neck
      drawPaperPoly(ctx, [[bx, by + 22], [bx + 9, by - 4], [bx, by - 18], [bx - 9, by - 4]], '#332c28', {
        stroke: PALETTE.ink,
        lineWidth: 1.6,
      });
      // Glowing ember eyes
      ctx.fillStyle = PALETTE.danger;
      ctx.beginPath();
      ctx.arc(bx - 3, by + 10, 2.2, 0, Math.PI * 2);
      ctx.arc(bx + 3, by + 10, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const updateHud = () => {
      const timeLeft = Math.max(0, RUN_DURATION - elapsed);
      const hearts = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
      setHud([
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, highlight: timeLeft <= 5 },
        { label: isVi ? 'Xa' : 'Dist', value: `${Math.round(distance)}m` },
        { label: isVi ? 'Dốc' : 'Ramps', value: rampsHit },
        { label: isVi ? 'Mạng' : 'Lives', value: hearts, danger: lives <= 1 },
      ]);
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      gate.update(dt);
      if (!finished && gate.live) {
        elapsed += dt;
        if (elapsed >= RUN_DURATION) {
          finishGame(true);
        }

        if (jumpTimer > 0) jumpTimer = Math.max(0, jumpTimer - dt);
        if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
        if (boostCooldown > 0) boostCooldown = Math.max(0, boostCooldown - dt);
        if (stunTimer > 0) stunTimer = Math.max(0, stunTimer - dt);
        if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);

        // Steering
        let steer = 0;
        if (input.left) steer -= 1;
        if (input.right) steer += 1;
        if (steer === 0 && input.dragX !== null) {
          const diff = input.dragX - px;
          if (Math.abs(diff) > 8) steer = Math.max(-1, Math.min(1, diff / 60));
        }

        const targetVx = steer * 245;
        vx += (targetVx - vx) * Math.min(1, dt * 11);
        px = Math.max(22, Math.min(LOGICAL_W - 22, px + vx * dt));

        // Downhill speed
        let speedY = baseSpeed + elapsed * speedRamp;
        if (boostTimer > 0) speedY *= 1.38;
        if (jumpTimer > 0) speedY *= 1.18;
        if (stunTimer > 0) speedY *= 0.35;

        // Thick snow slow check
        if (jumpTimer <= 0) {
          for (const o of objects) {
            if (o.kind === 'snow' && Math.hypot(o.x - px, o.y - PLAYER_Y) < o.r + 10) {
              speedY *= 0.68;
              break;
            }
          }
        }

        distance += (speedY * dt) / 14;

        // Ski tracks
        if (jumpTimer <= 0) {
          tracks.push({ x: px, y: PLAYER_Y });
        }
        for (let i = tracks.length - 1; i >= 0; i--) {
          tracks[i].y -= speedY * dt;
          if (tracks[i].y < -10) tracks.splice(i, 1);
        }

        // Spawn & move obstacles
        spawnAcc += dt;
        if (spawnAcc >= spawnInterval) {
          spawnAcc -= spawnInterval;
          spawnObstacle(LOGICAL_H + 36);
          if (rng() < doubleChance) spawnObstacle(LOGICAL_H + 36 + 6 + rng() * 14); // a second one right behind
        }

        for (let i = objects.length - 1; i >= 0; i--) {
          const o = objects[i];
          o.y -= speedY * dt;
          if (o.y < -50) {
            objects.splice(i, 1);
            continue;
          }

          if (o.used) continue;
          const dist = Math.hypot(o.x - px, o.y - PLAYER_Y);

          if (o.kind === 'ramp' && dist < o.r + 10 && jumpTimer <= 0) {
            o.used = true;
            rampsHit += 1;
            jumpTimer = 0.85;
            boostTimer = 0.9;
            playSfx(opts, 'good');
          } else if ((o.kind === 'smallTree' || o.kind === 'tallTree' || o.kind === 'rock') && jumpTimer <= 0 && invulnTimer <= 0) {
            if (dist < o.r + 7) {
              o.used = true;
              haptic(20);
              lives -= 1;
              stunTimer = 0.6;
              invulnTimer = 1.25;
              playSfx(opts, 'bad');
              if (lives <= 0) {
                finishGame(false);
              }
            }
          }
        }

        // Fell Beast pursuit (adapted from SkiFree monster chase)
        if (!beast.active && elapsed >= beastSpawnTime) {
          beast.active = true;
          beast.x = px + (rng() < 0.5 ? -80 : 80);
          beast.y = -40;
        }
        if (beast.active) {
          beast.wingPhase += dt * 11;
          if (beast.retreatTimer > 0) {
            beast.retreatTimer -= dt;
            beast.y -= 130 * dt;
          } else {
            const dx = px - beast.x;
            beast.x += Math.max(-135, Math.min(135, dx * 2.4)) * dt;
            // Closes in when player is slow/stunned; falls back slightly when boosting
            const relativeAdvance = (stunTimer > 0 ? 115 : boostTimer > 0 ? -95 : beastAdvance) * dt;
            beast.y = Math.max(-35, Math.min(PLAYER_Y + 4, beast.y + relativeAdvance));

            if (invulnTimer <= 0 && jumpTimer <= 0 && Math.hypot(beast.x - px, beast.y - PLAYER_Y) < 24) {
              haptic(20);
              lives -= 1;
              invulnTimer = 1.4;
              stunTimer = 0.45;
              beast.retreatTimer = 1.8;
              playSfx(opts, 'bad');
              if (lives <= 0) {
                finishGame(false);
              }
            }
          }
        }
      }

      // Snowflakes
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += f.vx * dt;
        if (f.y > LOGICAL_H) { f.y = -4; f.x = rng() * LOGICAL_W; }
        if (f.x < 0) f.x = LOGICAL_W;
        if (f.x > LOGICAL_W) f.x = 0;
      }

      // Render
      ctx.fillStyle = snowPaper;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Mountain contour bands
      ctx.save();
      ctx.strokeStyle = 'rgba(201,169,122,0.32)';
      ctx.lineWidth = 1.2;
      const offset = (distance * 14) % 70;
      for (let y = -offset; y < LOGICAL_H + 40; y += 70) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.quadraticCurveTo(LOGICAL_W * 0.5, y + 18, LOGICAL_W, y);
        ctx.stroke();
      }
      ctx.restore();

      // Ski tracks
      if (tracks.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(47,93,110,0.28)';
        ctx.lineWidth = 1.6;
        for (const off of [-8, 8]) {
          ctx.beginPath();
          for (let i = 0; i < tracks.length; i++) {
            const t = tracks[i];
            if (i === 0) ctx.moveTo(t.x + off, t.y);
            else ctx.lineTo(t.x + off, t.y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // Thick snow patches & ramps underneath
      for (const o of objects) {
        if (o.kind === 'snow') {
          ctx.save();
          ctx.fillStyle = 'rgba(201,169,122,0.28)';
          ctx.beginPath();
          ctx.ellipse(o.x, o.y, o.r, o.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (o.kind === 'ramp') {
          drawRamp(o.x, o.y);
        }
      }

      // Trees & boulders
      for (const o of objects) {
        if (o.kind === 'smallTree') drawPine(o.x, o.y, false);
        else if (o.kind === 'tallTree') drawPine(o.x, o.y, true);
        else if (o.kind === 'rock') drawRock(o.x, o.y);
      }

      drawSled();
      drawFellBeast();

      // Snowflakes
      ctx.fillStyle = 'rgba(255,250,240,0.85)';
      for (const f of flakes) {
        ctx.fillRect(f.x, f.y, f.s, f.s);
      }

      // Boost cooldown bar at bottom-left
      const readyFrac = 1 - Math.min(1, boostCooldown / 2.4);
      drawPaperRect(ctx, 12, LOGICAL_H - 26, 96, 14, PALETTE.paperLight, { radius: 4, lineWidth: 1.2, shadow: false });
      ctx.fillStyle = readyFrac >= 1 ? PALETTE.moss : PALETTE.gold;
      ctx.fillRect(14, LOGICAL_H - 24, 92 * readyFrac, 10);

      if (finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          isVi ? (lives > 0 ? 'Thoát khỏi Đỉnh Gió!' : 'Bị tuyết lở vùi lấp!') : (lives > 0 ? 'Escaped the Windpeak!' : 'Caught in the Avalanche!'),
          isVi ? `Quãng đường: ${Math.round(distance)}m · Dốc nhảy: ${rampsHit}` : `Distance: ${Math.round(distance)}m · Ramps: ${rampsHit}`
        );
      }

      if (!finished) gate.draw(ctx, LOGICAL_W, LOGICAL_H);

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
