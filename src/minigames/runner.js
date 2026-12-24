// Chạy Cầu Giấy / Paper Bridge Dash
// Original papercraft arcade minigame for Chronicles of the Paper Ring

import {
  PALETTE,
  makeRng,
  perkOf,
  createPaperPattern,
  drawPaperRect,
  drawPaperPoly,
  setupCanvas,
  renderSpectator,
  drawPaperBanner,
  createReadyGate,
  playSfx,
  attachPointerControls,
  haptic,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 480;
const H = 400;
const DURATION = 35;
const PLAYER_X = 112;
const GROUND_Y = 316;

export default {
  id: 'runner',
  category: 'action',
  roles: ['trial', 'peril', 'trap', 'gate'],
  title: { vi: 'Chạy Cầu Giấy', en: 'Paper Bridge Dash' },
  subtitle: {
    vi: 'Nhảy qua gai, cúi tránh dơi, nhặt xu',
    en: 'Jump spikes, duck bats, collect coins',
  },
  controls: {
    vi: 'Giữ Space/↑ để nhảy cao · ↓ để cúi',
    en: 'Hold Space/↑ to jump higher · ↓ to duck',
  },
  controlsTouch: {
    vi: 'Giữ NHẢY hoặc giữ sân · giữ CÚI hoặc vuốt xuống',
    en: 'Hold JUMP or the field · hold DUCK or swipe down',
  },
  credit: 'Original papercraft arcade minigame for Chronicles of the Paper Ring',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = ['easy', 'normal', 'hard'].includes(opts.difficulty) ? opts.difficulty : 'normal';
    const rng = makeRng(opts.seed ?? 1313);
    const perk = perkOf(opts);
    const speed = (difficulty === 'easy' ? 254 : difficulty === 'hard' ? 326 : 288) * perk.slow;
    const initialHearts = Math.min(4, 2 + perk.life);
    const cutScale = difficulty === 'easy' ? 0.9 : difficulty === 'hard' ? 1.12 : 1;
    const cuts = [0.34, 0.57, 0.77, 0.91].map((n) => Math.min(0.99, n * cutScale));

    const ui = setupCanvas(container, W, H, {
      touchHint: '',
      touchButtons: [
        {
          side: 'left',
          label: isVi ? 'CÚI' : 'DUCK',
          ariaLabel: isVi ? 'Cúi xuống' : 'Duck',
          wide: true,
          onDown: () => { if (gate.live) duckHeld = true; },
          onUp: () => { duckHeld = false; },
        },
        {
          side: 'right',
          label: isVi ? 'NHẢY' : 'JUMP',
          ariaLabel: isVi ? 'Giữ để nhảy cao' : 'Hold to jump higher',
          primary: true,
          wide: true,
          onDown: () => pressJump(),
          onUp: () => releaseJump(),
        },
      ],
    });
    const { ctx, canvas, setHud, signal, destroy } = ui;
    const paper = createPaperPattern(ctx, '#e8d8ba');

    let elapsed = 0;
    let distance = 0;
    let timeLeft = DURATION;
    let hearts = initialHearts;
    let coins = 0;
    let score = 0;
    let totalCoins = 0;
    let tierCoinTarget = 0;
    let jumpY = 0;
    let jumpV = 0;
    let jumpHeld = false;
    let jumpHoldTime = 0;
    let duckHeld = false;
    let duckTimer = 0;
    let invulnerable = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    const obstacles = [];
    const pickups = [];
    let at = 560;
    let hazardIndex = 0;
    while (at < speed * DURATION + 700) {
      const roll = rng();
      const kind = roll < 0.39 ? 'spikes' : roll < 0.70 ? 'pit' : 'bat';
      obstacles.push({ at, kind, resolved: false });
      hazardIndex++;
      const bonusGroup = hazardIndex % 2 !== 0;
      if (!bonusGroup || rng() < perk.luck) {
        const groupAt = at + 150 + rng() * 105;
        const count = rng() < 0.55 ? 3 : 2;
        if (!bonusGroup) tierCoinTarget += count;
        for (let i = 0; i < count; i++) {
          pickups.push({
            at: groupAt + i * 36,
            y: GROUND_Y - 36 - rng() * 24,
            taken: false,
          });
        }
      }
      at += (difficulty === 'hard' ? 330 : difficulty === 'easy' ? 440 : 385) + rng() * 115;
    }
    totalCoins = pickups.length;

    const gate = createReadyGate(ui, { isVi });
    const pressJump = () => {
      if (!gate.live || finished) return;
      jumpHeld = true;
      if (jumpY <= 0.5 && jumpV === 0) {
        jumpV = 500;
        jumpHoldTime = 0;
        duckHeld = false;
        playSfx(opts, 'jump');
      }
    };
    const releaseJump = () => { jumpHeld = false; };

    const finish = () => {
      if (finished) return;
      finished = true;
      const survived = Math.min(1, elapsed / DURATION);
      const coinRatio = tierCoinTarget ? Math.min(1, coins / tierCoinTarget) : 0;
      const heartRatio = hearts / initialHearts;
      const ratio = Math.min(1, survived * 0.48 + coinRatio * 0.35 + heartRatio * 0.17);
      const tier = ratio < cuts[0] ? 'miss'
        : ratio < cuts[1] ? 'schooler'
          : ratio < cuts[2] ? 'rare'
            : ratio < cuts[3] || hearts !== initialHearts || coinRatio < 0.94 ? 'deep'
              : 'krillion';
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      const summary = isVi
        ? `Chạy ${Math.floor(elapsed)} giây, nhặt ${coins}/${totalCoins} xu, còn ${hearts} tim.`
        : `Ran ${Math.floor(elapsed)} s, collected ${coins}/${totalCoins} coins, ${hearts} hearts left.`;
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score: Math.round(score), summary });
      }, 600);
    };

    const hit = (obstacle) => {
      obstacle.resolved = true;
      if (invulnerable > 0) return;
      hearts--;
      score = Math.max(0, score - 18);
      invulnerable = 1.05;
      playSfx(opts, 'bad');
      haptic(20);
      if (hearts <= 0) finish();
    };

    window.addEventListener('keydown', (e) => {
      if (finished) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) pressJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        if (gate.live) duckHeld = true;
      }
    }, { signal });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') releaseJump();
      if (e.code === 'ArrowDown' || e.code === 'KeyS') duckHeld = false;
    }, { signal });

    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      swipeThreshold: 24,
      onDown: () => pressJump(),
      onUp: () => releaseJump(),
      onCancel: () => releaseJump(),
      onSwipe: (dir) => {
        if (dir === 'down' && gate.live) {
          duckTimer = 0.5;
          // The touch that started this swipe already began a jump: pull it straight back down,
          // otherwise the duck would expire in mid-air.
          if (jumpY > 0 || jumpV > 0) {
            jumpHeld = false;
            if (jumpY < 60 && jumpV > 0) { jumpY = 0; jumpV = 0; }
            else jumpV = Math.min(jumpV, -700);
          }
        }
      },
    });

    const drawRunner = () => {
      const lift = Math.max(0, jumpY);
      const crouching = (duckHeld || duckTimer > 0) && lift < 8;
      const blink = invulnerable > 0 && Math.floor(elapsed * 16) % 2 === 0;
      ctx.save();
      ctx.fillStyle = 'rgba(58,41,28,0.2)';
      ctx.beginPath();
      ctx.ellipse(PLAYER_X, GROUND_Y + 4, crouching ? 18 : 15, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!blink) {
        ctx.translate(PLAYER_X, GROUND_Y - lift);
        if (crouching) ctx.scale(1.15, 0.62);
        drawPaperPoly(ctx, [[-13, -5], [-10, -38], [0, -50], [11, -36], [14, -5]], PALETTE.teal, {
          lineWidth: 1.8, shadow: false,
        });
        drawPaperRect(ctx, -10, -62, 20, 20, PALETTE.paperLight, { radius: 8, lineWidth: 1.5, shadow: false });
        drawPaperPoly(ctx, [[-11, -57], [0, -73], [12, -57]], PALETTE.accent, { lineWidth: 1.5, shadow: false });
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(-5, -54, 2.5, 3);
        ctx.fillRect(3, -54, 2.5, 3);
        drawPaperRect(ctx, -11, -7, 8, 8, PALETTE.kraft, { lineWidth: 1, shadow: false });
        drawPaperRect(ctx, 3, -7, 8, 8, PALETTE.kraft, { lineWidth: 1, shadow: false });
      }
      ctx.restore();
    };

    const drawObstacle = (obstacle, x) => {
      if (obstacle.kind === 'spikes') {
        drawPaperPoly(ctx, [[x - 23, GROUND_Y], [x - 12, GROUND_Y - 42], [x - 2, GROUND_Y],
          [x + 7, GROUND_Y - 38], [x + 21, GROUND_Y]], PALETTE.accent, { lineWidth: 1.8 });
      } else if (obstacle.kind === 'pit') {
        drawPaperRect(ctx, x - 38, GROUND_Y - 1, 76, 25, '#49362b', { radius: 3, lineWidth: 1.5 });
        drawPaperPoly(ctx, [[x - 38, GROUND_Y], [x - 27, GROUND_Y + 12], [x - 15, GROUND_Y],
          [x, GROUND_Y + 13], [x + 15, GROUND_Y], [x + 28, GROUND_Y + 12], [x + 38, GROUND_Y]],
        PALETTE.ink, { lineWidth: 1.2, shadow: false });
      } else {
        ctx.save();
        ctx.translate(x, GROUND_Y - 54 + Math.sin(elapsed * 9 + obstacle.at) * 4);
        drawPaperPoly(ctx, [[0, 0], [-32, -15], [-22, 3], [-9, 8]], '#38302b', { lineWidth: 1.4 });
        drawPaperPoly(ctx, [[0, 0], [32, -15], [22, 3], [9, 8]], '#38302b', { lineWidth: 1.4 });
        drawPaperPoly(ctx, [[-8, -8], [0, -17], [9, -8], [7, 12], [-7, 12]], '#38302b', { lineWidth: 1.4 });
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(-4, -4, 2, 2);
        ctx.fillRect(3, -4, 2, 2);
        ctx.restore();
      }
    };

    const updateHud = () => {
      const perkChip = perkWords(isVi, { life: perk.life, slow: perk.slow < 1, luck: perk.luck > 0 });
      setHud([
        { label: isVi ? 'Xu' : 'Coins', value: `${coins}/${totalCoins}`, accent: true },
        { label: isVi ? 'Tim' : 'Hearts', value: '♥'.repeat(Math.max(0, hearts)), danger: hearts <= 1 },
        { label: isVi ? 'Cầu' : 'Bridge', value: `${Math.floor(distance / 100)} m` },
        { label: isVi ? 'Còn' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 6 },
        ...(perkChip ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perkChip, highlight: true }] : []),
      ]);
    };

    const loop = (ts) => {
      const dt = lastTs === null ? 0 : Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      gate.update(dt);
      if (gate.live && !finished) {
        elapsed += dt;
        timeLeft = Math.max(0, DURATION - elapsed);
        distance += speed * dt;
        score += dt * 3;
        invulnerable = Math.max(0, invulnerable - dt);
        duckTimer = Math.max(0, duckTimer - dt);

        // jumpY is the height above the ground (up is positive), jumpV the upward speed.
        if (jumpY > 0 || jumpV > 0) {
          if (jumpHeld && jumpHoldTime < 0.28) {
            jumpV += 470 * dt;
            jumpHoldTime += dt;
          }
          jumpY += jumpV * dt;
          jumpV -= 1450 * dt;
          if (jumpY <= 0) { jumpY = 0; jumpV = 0; }
        }

        for (const obstacle of obstacles) {
          if (obstacle.resolved) continue;
          const x = PLAYER_X + obstacle.at - distance;
          const half = obstacle.kind === 'pit' ? 41 : 31;
          if (x + half < PLAYER_X - 16) { obstacle.resolved = true; continue; }
          if (Math.abs(x - PLAYER_X) > half + 13) continue;
          const airborne = jumpY > (obstacle.kind === 'pit' ? 18 : 35);
          const ducking = (duckHeld || duckTimer > 0) && jumpY < 8;
          if ((obstacle.kind === 'spikes' || obstacle.kind === 'pit') ? !airborne
            : !airborne && !ducking) hit(obstacle);
        }

        for (const coin of pickups) {
          if (coin.taken) continue;
          const x = PLAYER_X + coin.at - distance;
          if (x < PLAYER_X - 26) { coin.taken = true; continue; }
          const playerCenter = GROUND_Y - 30 - jumpY;
          if (Math.abs(x - PLAYER_X) < 27 && Math.abs(coin.y - playerCenter) < 50) {
            coin.taken = true;
            coins++;
            score += 25;
            playSfx(opts, 'good');
          }
        }
        if (elapsed >= DURATION) finish();
      }

      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      drawPaperPoly(ctx, [[0, 0], [W, 0], [W, 220], [400, 208], [320, 225], [235, 206],
        [150, 222], [72, 207], [0, 220]], '#d7c19a', { lineWidth: 1.3, shadow: false });
      for (let i = 0; i < 6; i++) {
        const x = ((i * 103 - distance * 0.13) % (W + 70) + W + 70) % (W + 70) - 25;
        drawPaperPoly(ctx, [[x, 218], [x + 23, 169], [x + 48, 218]], i % 2 ? '#82906b' : '#71835f', {
          lineWidth: 1.2, shadow: false,
        });
      }
      drawPaperRect(ctx, 0, GROUND_Y, W, H - GROUND_Y, PALETTE.kraft, { lineWidth: 1.5, shadow: false });
      for (let i = 0; i < 12; i++) {
        const x = ((i * 48 - distance * 0.72) % (W + 48) + W + 48) % (W + 48) - 24;
        drawPaperRect(ctx, x, GROUND_Y + 5, 43, 26, i % 2 ? '#b89464' : '#d1b582', {
          radius: 2, lineWidth: 1, shadow: false,
        });
      }
      for (const coin of pickups) {
        if (coin.taken) continue;
        const x = PLAYER_X + coin.at - distance;
        if (x < -20 || x > W + 20) continue;
        drawPaperPoly(ctx, [[x, coin.y - 11], [x + 8, coin.y], [x, coin.y + 11], [x - 8, coin.y]],
          PALETTE.gold, { lineWidth: 1.4 });
        ctx.fillStyle = PALETTE.paperLight;
        ctx.fillRect(x - 1, coin.y - 5, 2, 10);
      }
      for (const obstacle of obstacles) {
        const x = PLAYER_X + obstacle.at - distance;
        if (x > -65 && x < W + 65) drawObstacle(obstacle, x);
      }
      drawRunner();
      if (!gate.live) gate.draw(ctx, W, H);
      else if (finished) drawPaperBanner(ctx, W, H,
        isVi ? 'Cầu đã hết!' : 'Bridge run over',
        isVi ? `${coins} xu · ${hearts} tim` : `${coins} coins · ${hearts} hearts`);
      updateHud();
      rafId = requestAnimationFrame(loop);
    };

    updateHud();
    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      destroy();
    };
  },
};
