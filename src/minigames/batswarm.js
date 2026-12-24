// Adapted from Susam Pal (https://github.com/susam/invaders) Copyright (c) 2022-2023 Susam Pal, MIT License. Game logic reimplemented for Chronicles of the Paper Ring.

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
  tierFromThresholds,
  perkOf,
  haptic,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 520;
const H = 420;
const DURATION = 35;
const PLAYER_Y = H - 54;
const PLAYER_W = 42;
const BAT_COLS = 4;
const BAT_ROWS = 3;
const BAT_STEP_X = 57;
const BAT_STEP_Y = 34;
const TARGET_KILLS = 24;
const KEY_LEFT = new Set(['ArrowLeft', 'KeyA']);
const KEY_RIGHT = new Set(['ArrowRight', 'KeyD']);

export default {
  id: 'batswarm',
  category: 'action',
  roles: ['trial', 'peril', 'trap', 'gate'],
  title: { vi: 'Dẹp Bầy Dơi', en: 'Paper Bat Swarm' },
  subtitle: { vi: 'Bắn đàn dơi, né những giọt mực', en: 'Clear the paper bats, dodge falling ink' },
  controls: {
    vi: '← / → hoặc A / D để lướt · giữ Space để bắn',
    en: '← / → or A / D to move · hold Space to fire',
  },
  controlsTouch: {
    vi: 'Kéo trên sân để lướt và bắn, hoặc giữ ◀ ▶ và BẮN',
    en: 'Drag the field to move and shoot, or hold ◀ ▶ and FIRE',
  },
  howto: {
    goal: {
      vi: 'Dẹp đàn dơi giấy trước khi chúng tràn xuống.',
      en: 'Clear the paper bats before they swoop down.',
    },
    steps: [
      { vi: 'Lướt ngang và ngắm dưới đàn dơi.', en: 'Move sideways and line up beneath the bats.' },
      { vi: 'Bắn những mũi tên giấy khi chúng lướt qua.', en: 'Fire paper darts as they sweep by.' },
      { vi: 'Né giọt mực rơi và đừng để đàn dơi chạm bờ.', en: 'Dodge falling ink and keep the swarm from reaching the shore.' },
      { vi: 'Đàn mới sẽ đông và nhanh hơn; trụ đến hết giờ.', en: 'Each new flock grows quicker; hold on until time runs out.' },
    ],
    pc: {
      vi: '← / → hoặc A / D để lướt, giữ Space để bắn; bấm và kéo chuột để ngắm.',
      en: '← / → or A / D to move, hold Space to fire; click and drag to aim.',
    },
    touch: {
      vi: 'Kéo ngang ở đâu trên sân cũng lướt được và tự bắn khi còn giữ ngón · hoặc giữ ◀ ▶ và BẮN.',
      en: 'Drag sideways anywhere to move; it keeps firing while you hold · or use ◀ ▶ and FIRE.',
    },
    tiers: {
      vi: 'Bắn trúng nhiều, giữ chắc tay và tránh mọi giọt mực để đạt hạng cao.',
      en: 'Land your shots, keep steady, and dodge every ink drop for a high rank.',
    },
  },
  credit: 'Adapted from Andromeda Invaders by Susam Pal (MIT); gameplay and art reimplemented for Chronicles of the Paper Ring.',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'easy' ? 'easy' : opts.difficulty === 'hard' ? 'hard' : 'normal';
    const rng = makeRng(opts.seed ?? 404);
    const perk = perkOf(opts);
    const startingLives = 3 + perk.life;
    const tierExponent = difficulty === 'easy' ? 0.84 : difficulty === 'hard' ? 1.18 : 1;
    const tierCuts = [0.38, 0.56, 0.75, 0.91].map((cut) => Math.pow(cut, tierExponent));
    const touchButtons = [
      { side: 'left', dir: 'left', label: '◀', ariaLabel: isVi ? 'Lướt sang trái' : 'Move left', onDown: () => { leftHeld = true; }, onUp: () => { leftHeld = false; } },
      { side: 'left', dir: 'right', label: '▶', ariaLabel: isVi ? 'Lướt sang phải' : 'Move right', onDown: () => { rightHeld = true; }, onUp: () => { rightHeld = false; } },
      { side: 'right', label: isVi ? 'BẮN' : 'FIRE', ariaLabel: isVi ? 'Giữ để bắn' : 'Hold to fire', onDown: () => { fireHeld = true; }, onUp: () => { fireHeld = false; }, wide: true, primary: true },
    ];
    const ui = setupCanvas(container, W, H, {
      touchButtons,
      touchHint: isVi ? 'Kéo để lướt, né giọt mực' : 'Drag to move, dodge the ink',
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const stars = Array.from({ length: 44 }, () => ({
      x: rng() * W,
      y: 40 + rng() * (H - 100),
      r: 0.7 + rng() * 1.5,
      phase: rng() * Math.PI * 2,
    }));

    let playerX = W / 2;
    let aimX = playerX;
    let pointerAim = false;
    let leftHeld = false;
    let rightHeld = false;
    let fireHeld = false;
    let shotCooldown = 0;
    let timeLeft = DURATION;
    let elapsed = 0;
    let score = 0;
    let kills = 0;
    let shotsFired = 0;
    let shotsHit = 0;
    let hitsTaken = 0;
    let livesLeft = startingLives;
    let invulnerable = 0;
    let wave = 0;
    let formationX = 0;
    let formationY = 62;
    let direction = 1;
    let transition = 0;
    let bombTimer = 2.2;
    let finished = false;
    let doneCalled = false;
    let finishTimer = null;
    let rafId = null;
    let lastTs = null;
    let hudMemo = '';
    const darts = [];
    const inkDrops = [];
    const bonusStars = [];
    let bats = [];

    function startWave() {
      wave += 1;
      formationX = (W - ((BAT_COLS - 1) * BAT_STEP_X + 34)) / 2;
      formationY = 62;
      direction = rng() < 0.5 ? -1 : 1;
      bats = Array.from({ length: BAT_COLS * BAT_ROWS }, (_, index) => ({
        col: index % BAT_COLS,
        row: Math.floor(index / BAT_COLS),
        alive: true,
        flap: rng() * Math.PI * 2,
      }));
      bombTimer = Math.max(1.05, 2.35 - wave * 0.11) + rng() * 0.65;
    }

    function batPosition(bat) {
      return {
        x: formationX + bat.col * BAT_STEP_X,
        y: formationY + bat.row * BAT_STEP_Y,
      };
    }

    function shoot() {
      if (finished || !gate.live || shotCooldown > 0 || darts.length >= 4) return;
      darts.push({ x: playerX, y: PLAYER_Y - 17, vy: -360 });
      shotsFired += 1;
      shotCooldown = 0.36;
      playSfx(opts, 'shoot');
    }

    function damage() {
      if (invulnerable > 0 || finished) return;
      livesLeft = Math.max(0, livesLeft - 1);
      hitsTaken += 1;
      invulnerable = 1.15 + perk.grace * 1.5;
      playSfx(opts, 'bad');
      haptic(20);
      if (livesLeft <= 0) finishGame();
    }

    function finishGame() {
      if (finished) return;
      finished = true;
      const accuracy = shotsFired ? shotsHit / shotsFired : 0;
      const killRatio = Math.min(1, kills / TARGET_KILLS);
      const lifeRatio = livesLeft / startingLives;
      const ratio = 0.68 * killRatio + 0.20 * accuracy + 0.12 * lifeRatio;
      let tier = tierFromThresholds(ratio, tierCuts);
      if (tier === 'krillion' && (kills < TARGET_KILLS * 0.92 || accuracy < 0.44 || hitsTaken > 0)) tier = 'deep';
      const summary = isVi
        ? `Dẹp ${kills} con dơi, trúng ${shotsHit}/${shotsFired} mũi; mất ${hitsTaken} mạng.`
        : `Cleared ${kills} bats; ${shotsHit}/${shotsFired} darts hit; lost ${hitsTaken} lives.`;
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'krillion' || tier === 'deep' ? 'great' : 'good');
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score, summary });
      }, 650);
    }

    function setHudNow() {
      const precision = shotsFired ? `${Math.round((shotsHit / shotsFired) * 100)}%` : '—';
      const perks = perkWords(isVi, { life: perk.life, slow: perk.slow < 0.999, gain: perk.gain > 1, luck: perk.luck > 0, grace: perk.grace > 0 });
      const memo = `${wave}|${livesLeft}|${score}|${precision}|${Math.ceil(timeLeft)}|${perks}`;
      if (memo === hudMemo) return;
      hudMemo = memo;
      setHud([
        { label: isVi ? 'Đàn' : 'Flock', value: wave },
        { label: isVi ? 'Mạng' : 'Lives', value: `${livesLeft}/${startingLives}`, danger: livesLeft <= 1 },
        { label: isVi ? 'Điểm' : 'Score', value: score, accent: true },
        ...(shotsFired ? [{ label: isVi ? 'Trúng' : 'Aim', value: precision }] : []),
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.max(0, Math.ceil(timeLeft))} s` },
        ...(perks ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perks, highlight: true }] : []),
      ]);
    }

    function onKeyDown(e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || finished) return;
      if (KEY_LEFT.has(e.code)) {
        leftHeld = true;
        e.preventDefault();
      } else if (KEY_RIGHT.has(e.code)) {
        rightHeld = true;
        e.preventDefault();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        fireHeld = true;
        e.preventDefault();
      }
    }

    function onKeyUp(e) {
      if (KEY_LEFT.has(e.code)) leftHeld = false;
      else if (KEY_RIGHT.has(e.code)) rightHeld = false;
      else if (e.code === 'Space' || e.code === 'Enter') fireHeld = false;
    }
    window.addEventListener('keydown', onKeyDown, { signal });
    window.addEventListener('keyup', onKeyUp, { signal });

    // Mouse points at the spot; touch drags relative, so the finger never covers the archer.
    let dragFrom = 0;
    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      onDown(p) {
        pointerAim = true;
        dragFrom = playerX;
        aimX = p.type === 'mouse' ? p.x : playerX;
        fireHeld = true;
        shoot();
      },
      onMove(p) {
        if (pointerAim) aimX = p.type === 'mouse' ? p.x : Math.max(0, Math.min(W, dragFrom + p.dx * 1.2));
      },
      onUp() {
        pointerAim = false;
        fireHeld = false;
      },
      onCancel() {
        pointerAim = false;
        fireHeld = false;
      },
    });

    function update(dt) {
      gate.update(dt);
      if (!gate.live || finished) return;

      elapsed += dt;
      timeLeft = Math.max(0, DURATION - elapsed);
      shotCooldown = Math.max(0, shotCooldown - dt);
      invulnerable = Math.max(0, invulnerable - dt);
      if (pointerAim) {
        playerX += (aimX - playerX) * Math.min(1, dt * 13);
      } else {
        const move = Number(rightHeld) - Number(leftHeld);
        playerX += move * 270 * dt;
      }
      playerX = Math.max(PLAYER_W / 2 + 8, Math.min(W - PLAYER_W / 2 - 8, playerX));

      if (fireHeld) shoot();
      if (transition > 0) {
        transition -= dt;
        if (transition <= 0) startWave();
      } else {
        const speedScale = difficulty === 'hard' ? 1.18 : difficulty === 'easy' ? 0.87 : 1;
        const speed = (42 + Math.min(34, (wave - 1) * 8)) * speedScale / (1 + 1.6 * (1 - perk.slow));
        const aliveCount = bats.reduce((n, bat) => n + Number(bat.alive), 0);
        const formationWidth = (BAT_COLS - 1) * BAT_STEP_X + 34;
        formationX += direction * speed * dt;
        if (formationX < 16 || formationX + formationWidth > W - 16) {
          formationX = Math.max(16, Math.min(W - 16 - formationWidth, formationX));
          direction *= -1;
          formationY += 19;
        }

        if (aliveCount > 0) {
          bombTimer -= dt;
          if (bombTimer <= 0) {
            const shooters = bats.filter((bat) => bat.alive);
            if (shooters.length) {
              const shooter = shooters[Math.floor(rng() * shooters.length)];
              const pos = batPosition(shooter);
              inkDrops.push({ x: pos.x + 17, y: pos.y + 17, vy: 145 + Math.min(70, wave * 9) });
            }
            const fireScale = difficulty === 'hard' ? 0.83 : difficulty === 'easy' ? 1.2 : 1;
            bombTimer = Math.max(0.82, (2.35 - Math.min(0.9, wave * 0.10)) * fireScale) + rng() * 0.55;
          }
          const lowest = formationY + (BAT_ROWS - 1) * BAT_STEP_Y + 28;
          if (lowest >= PLAYER_Y - 42) {
            damage();
            formationY = 62;
          }
        } else if (transition <= 0) {
          transition = 0.9;
          playSfx(opts, 'great');
        }
      }

      for (let i = darts.length - 1; i >= 0; i--) {
        const dart = darts[i];
        dart.y += dart.vy * dt;
        if (dart.y < -16) {
          darts.splice(i, 1);
          continue;
        }
        let hit = false;
        for (const bat of bats) {
          if (!bat.alive) continue;
          const pos = batPosition(bat);
          if (dart.x >= pos.x - 3 && dart.x <= pos.x + 36 && dart.y >= pos.y - 7 && dart.y <= pos.y + 27) {
            bat.alive = false;
            hit = true;
            kills += 1;
            shotsHit += 1;
            score += Math.round((100 + (bat.row === 0 ? 20 : 0)) * perk.gain);
            if (rng() < 0.025 + perk.luck * 0.5) bonusStars.push({ x: pos.x + 17, y: pos.y + 10, vy: 72, life: 3 });
            playSfx(opts, 'good');
            break;
          }
        }
        if (hit) darts.splice(i, 1);
      }

      for (let i = inkDrops.length - 1; i >= 0; i--) {
        const drop = inkDrops[i];
        drop.y += drop.vy * dt;
        if (drop.y > PLAYER_Y - 4 && Math.abs(drop.x - playerX) < PLAYER_W * 0.53) {
          inkDrops.splice(i, 1);
          if (invulnerable <= 0) damage();
        } else if (drop.y > H + 12) {
          inkDrops.splice(i, 1);
        }
      }
      for (let i = bonusStars.length - 1; i >= 0; i--) {
        const star = bonusStars[i];
        star.y += star.vy * dt;
        star.life -= dt;
        if (Math.abs(star.x - playerX) < 27 && Math.abs(star.y - PLAYER_Y) < 30) {
          score += Math.round(75 * perk.gain);
          bonusStars.splice(i, 1);
        } else if (star.life <= 0 || star.y > H) {
          bonusStars.splice(i, 1);
        }
      }

      if (timeLeft <= 0 && !finished) finishGame();
    }

    function drawBat(bat, time) {
      const { x, y } = batPosition(bat);
      const flap = Math.sin(time * 10 + bat.flap) * 5;
      ctx.save();
      ctx.translate(x + 17, y + 12);
      drawPaperPoly(ctx, [[-3, 0], [-17, -10 - flap], [-12, 3], [-19, 10 + flap], [-5, 7], [0, 11], [5, 7], [19, 10 + flap], [12, 3], [17, -10 - flap], [3, 0]], bat.row === 0 ? PALETTE.accent : PALETTE.teal, { lineWidth: 1.4, shadowOffsetY: 2, shadowBlur: 2 });
      drawPaperPoly(ctx, [[-7, 0], [-4, -4], [0, -6], [4, -4], [7, 0], [5, 6], [0, 9], [-5, 6]], PALETTE.kraft, { lineWidth: 1.2, shadow: false });
      ctx.fillStyle = PALETTE.paperLight;
      ctx.beginPath();
      ctx.arc(-3, 0, 1.4, 0, Math.PI * 2);
      ctx.arc(3, 0, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawPlayer() {
      if (invulnerable > 0 && Math.floor(elapsed * 12) % 2 === 0) return;
      const x = playerX;
      ctx.save();
      ctx.translate(x, PLAYER_Y);
      drawPaperPoly(ctx, [[-22, 16], [-18, 4], [-8, 1], [-2, -13], [3, -13], [10, 2], [19, 5], [22, 16]], PALETTE.moss, { lineWidth: 2, shadowOffsetY: 3, shadowBlur: 3 });
      drawPaperRect(ctx, -8, 2, 16, 11, PALETTE.kraft, { radius: 3, lineWidth: 1, shadow: false });
      drawPaperPoly(ctx, [[-5, -12], [0, -19], [6, -12], [5, -8], [-4, -8]], PALETTE.paperLight, { lineWidth: 1.2, shadow: false });
      ctx.restore();
    }

    function draw(ts) {
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(0, 0, W, H);
      for (const star of stars) {
        ctx.globalAlpha = 0.35 + (Math.sin(elapsed * 1.5 + star.phase) + 1) * 0.12;
        ctx.fillStyle = PALETTE.kraft;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawPaperPoly(ctx, [[0, 0], [W, 0], [W, 34], [430, 29], [350, 39], [265, 28], [180, 39], [90, 29], [0, 36]], PALETTE.kraft, { lineWidth: 1.5, shadow: false });
      drawPaperRect(ctx, 22, 48, W - 44, H - 115, PALETTE.paperLight, { radius: 12, lineWidth: 2, shadowOffsetY: 4, shadowBlur: 5 });
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = 'rgba(58,41,28,0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(32, PLAYER_Y + 22);
      ctx.lineTo(W - 32, PLAYER_Y + 22);
      ctx.stroke();
      ctx.restore();

      for (const bat of bats) if (bat.alive) drawBat(bat, elapsed);
      for (const dart of darts) {
        drawPaperPoly(ctx, [[dart.x, dart.y - 8], [dart.x + 4, dart.y + 5], [dart.x, dart.y + 2], [dart.x - 4, dart.y + 5]], PALETTE.accent, { lineWidth: 1.1, shadow: false });
      }
      for (const drop of inkDrops) {
        ctx.fillStyle = PALETTE.ink;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y - 7);
        ctx.quadraticCurveTo(drop.x + 9, drop.y + 1, drop.x, drop.y + 8);
        ctx.quadraticCurveTo(drop.x - 9, drop.y + 1, drop.x, drop.y - 7);
        ctx.fill();
        ctx.strokeStyle = PALETTE.paperLight;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      for (const star of bonusStars) {
        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const radius = i % 2 ? 3 : 7;
          const angle = -Math.PI / 2 + i * Math.PI / 5;
          const x = star.x + Math.cos(angle) * radius;
          const y = star.y + Math.sin(angle) * radius;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      drawPlayer();
      for (let i = 0; i < livesLeft; i++) {
        const x = 33 + i * 19;
        drawPaperPoly(ctx, [[x, H - 12], [x - 6, H - 20], [x, H - 25], [x + 6, H - 20]], PALETTE.accent, { lineWidth: 0.8, shadow: false });
      }
      if (transition > 0) {
        ctx.fillStyle = PALETTE.moss;
        ctx.font = `700 ${ui.fs(17)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(isVi ? 'Đàn mới đang tới…' : 'Another flock approaches…', W / 2, H - 83);
      }
      if (!gate.live && !finished) gate.draw(ctx, W, H);
      if (finished) drawPaperBanner(ctx, W, H, isVi ? 'Đàn dơi đã tan' : 'The swarm is gone', `${kills} ${isVi ? 'con dơi' : 'bats'} · ${score} ${isVi ? 'điểm' : 'points'}`);
      setHudNow();
    }

    function loop(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      update(dt);
      draw(ts);
      if (!finished) rafId = requestAnimationFrame(loop);
    }

    startWave();
    setHudNow();
    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      ui.destroy();
    };
  },
};
