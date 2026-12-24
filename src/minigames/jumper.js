// Nhảy Mây / Cloud Hopper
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
  attachAxisDrag,
  haptic,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 480;
const H = 400;
const DURATION = 35;
const PLAYER_R = 14;
const GROUND_Y = H - 38;

export default {
  id: 'jumper',
  category: 'action',
  roles: ['trial', 'peril', 'gate'],
  title: { vi: 'Nhảy Mây', en: 'Cloud Hopper' },
  subtitle: {
    vi: 'Nảy lên cao, né dơi và mây vỡ',
    en: 'Bounce higher, dodge bats and crumbling clouds',
  },
  controls: {
    vi: '← → hoặc A/D để nghiêng · kéo để lái',
    en: '← → or A/D to steer · drag to guide',
  },
  controlsTouch: {
    vi: 'Kéo ngang hoặc giữ ◀ ▶ để lái',
    en: 'Drag sideways or hold ◀ ▶ to steer',
  },
  credit: 'Original papercraft arcade minigame for Chronicles of the Paper Ring',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = ['easy', 'normal', 'hard'].includes(opts.difficulty) ? opts.difficulty : 'normal';
    const rng = makeRng(opts.seed ?? 1317);
    const perk = perkOf(opts);
    const startHearts = 2 + perk.life;
    const cuts = (difficulty === 'easy'
      ? [220, 650, 1140, 1740]
      : difficulty === 'hard'
        ? [280, 820, 1450, 2200]
        : [250, 740, 1300, 1980]);
    const gravity = 1280;
    const moveSpeed = 270;
    const gapRange = difficulty === 'easy' ? [72, 94] : difficulty === 'hard' ? [91, 112] : [80, 101];
    const springChance = Math.min(0.27, 0.12 + perk.luck);

    const ui = setupCanvas(container, W, H, {
      touchHint: '',
      touchButtons: [
        {
          side: 'left',
          dir: 'left',
          label: '◀',
          ariaLabel: isVi ? 'Nghiêng sang trái' : 'Steer left',
          wide: true,
          onDown: () => { if (gate.live) moveDir = -1; },
          onUp: () => { if (moveDir < 0) moveDir = 0; },
        },
        {
          side: 'right',
          dir: 'right',
          label: '▶',
          ariaLabel: isVi ? 'Nghiêng sang phải' : 'Steer right',
          wide: true,
          onDown: () => { if (gate.live) moveDir = 1; },
          onUp: () => { if (moveDir > 0) moveDir = 0; },
        },
      ],
    });
    const { ctx, canvas, setHud, signal, destroy } = ui;
    const paper = createPaperPattern(ctx, '#e8dcc5');

    let playerX = W / 2;
    let playerY = GROUND_Y - 22;
    let previousY = playerY;
    let velocityY = 0;
    let moveDir = 0;
    let pointerX = null;
    let cameraY = 0;
    let elapsed = 0;
    let timeLeft = DURATION;
    let maxHeight = 0;
    let hearts = startHearts;
    let hits = 0;
    let landings = 0;
    let invulnerable = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;
    let nextCloudY = GROUND_Y;
    let lastCloudX = playerX;
    let nextBatY = GROUND_Y - 220;

    const clouds = [{
      x: playerX,
      y: GROUND_Y,
      kind: 'base',
      width: 96,
      broken: false,
      crumble: 0,
    }];
    const bats = [];

    const addClouds = () => {
      while (nextCloudY > cameraY - H - 130) {
        const [minGap, maxGap] = gapRange;
        nextCloudY -= minGap + rng() * (maxGap - minGap);
        lastCloudX = Math.max(48, Math.min(W - 48, lastCloudX + (rng() * 2 - 1) * 112));
        const roll = rng();
        const kind = roll < springChance ? 'spring' : roll < springChance + 0.36 ? 'crumble' : 'cloud';
        clouds.push({
          x: lastCloudX,
          y: nextCloudY,
          kind,
          width: kind === 'crumble' ? 72 : 80,
          broken: false,
          crumble: 0,
        });
      }
      while (nextBatY > cameraY - H - 150) {
        bats.push({
          x: 70 + rng() * (W - 140),
          y: nextBatY,
          phase: rng() * Math.PI * 2,
          speed: 1.5 + rng() * 1.1,
          span: 45 + rng() * 65,
          hit: false,
        });
        nextBatY -= (difficulty === 'hard' ? 260 : 310) + rng() * 120;
      }
    };

    const gate = createReadyGate(ui, {
      isVi,
      onGo: () => {
        velocityY = -565;
        playSfx(opts, 'jump');
      },
    });

    const finish = (fell = false) => {
      if (finished) return;
      finished = true;
      let tier = maxHeight < cuts[0] ? 'miss'
        : maxHeight < cuts[1] ? 'schooler'
          : maxHeight < cuts[2] ? 'rare'
            : maxHeight < cuts[3] ? 'deep'
              : 'krillion';
      if (tier === 'krillion' && (hits > 0 || hearts !== startHearts || fell || timeLeft > 0)) tier = 'deep';
      if (fell && (tier === 'deep' || tier === 'krillion')) tier = 'rare';
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      const summary = isVi
        ? `Lên ${Math.floor(maxHeight)} mây, chạm ${landings} lần, còn ${hearts} tim.`
        : `Climbed ${Math.floor(maxHeight)} clouds, landed ${landings} times, ${hearts} hearts left.`;
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score: Math.round(maxHeight), summary });
      }, 600);
    };

    const takeHit = () => {
      if (invulnerable > 0 || finished) return;
      haptic(20);
      hits++;
      hearts--;
      invulnerable = 1.15;
      velocityY = Math.min(velocityY, -150);
      playSfx(opts, 'bad');
      if (hearts <= 0) finish(true);
    };

    const rescueFall = () => {
      if (hearts <= 1) {
        finish(true);
        return;
      }
      hearts--;
      hits++;
      haptic(20);
      invulnerable = 1.15;
      const rescueY = cameraY + H - 105;
      playerY = rescueY - PLAYER_R;
      previousY = playerY;
      velocityY = -565;
      clouds.push({
        x: playerX,
        y: rescueY,
        kind: 'cloud',
        width: 92,
        broken: false,
        crumble: 0,
      });
      playSfx(opts, 'good');
    };

    const keyDown = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        if (gate.live) moveDir = -1;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        if (gate.live) moveDir = 1;
      }
    };
    const keyUp = (e) => {
      if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && moveDir < 0) moveDir = 0;
      if ((e.code === 'ArrowRight' || e.code === 'KeyD') && moveDir > 0) moveDir = 0;
    };
    window.addEventListener('keydown', keyDown, { signal });
    window.addEventListener('keyup', keyUp, { signal });

    attachAxisDrag(canvas, {
      signal,
      width: W,
      height: H,
      axis: 'x',
      relative: 'touch',
      getValue: () => playerX,
      onChange: (value) => {
        if (gate.live) pointerX = Math.max(PLAYER_R + 4, Math.min(W - PLAYER_R - 4, value));
      },
      onEnd: () => { pointerX = null; },
    });

    const updateHud = () => {
      const perkChip = perkWords(isVi, { life: perk.life, slow: perk.slow < 1, luck: perk.luck > 0 });
      setHud([
        { label: isVi ? 'Độ cao' : 'Height', value: `${Math.floor(maxHeight)} m`, accent: true },
        { label: isVi ? 'Tim' : 'Hearts', value: '♥'.repeat(Math.max(0, hearts)), danger: hearts <= 1 },
        { label: isVi ? 'Còn' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 6 },
        ...(perkChip ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perkChip, highlight: true }] : []),
      ]);
    };

    const drawCloud = (cloud, screenY) => {
      const x = cloud.x;
      const width = cloud.width;
      const color = cloud.kind === 'spring' ? PALETTE.gold : cloud.kind === 'crumble' ? '#a88c64' : PALETTE.paperLight;
      drawPaperPoly(ctx, [
        [x - width / 2, screenY + 9], [x - width / 2 + 5, screenY + 1],
        [x - width / 3, screenY - 5], [x - width / 5, screenY - 12],
        [x - 3, screenY - 8], [x + width / 7, screenY - 16],
        [x + width / 3, screenY - 10], [x + width / 2 - 4, screenY - 1],
        [x + width / 2, screenY + 9],
      ], color, { lineWidth: 1.5, shadow: true, shadowOffsetY: 3 });
      if (cloud.kind === 'spring') {
        drawPaperPoly(ctx, [[x - 9, screenY - 13], [x - 4, screenY - 20], [x, screenY - 13],
          [x + 5, screenY - 20], [x + 10, screenY - 13]], PALETTE.accent, { lineWidth: 1.3, shadow: false });
      } else if (cloud.kind === 'crumble') {
        ctx.strokeStyle = '#5b4a36';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x - 4, screenY - 12);
        ctx.lineTo(x - 9, screenY - 4);
        ctx.lineTo(x - 2, screenY + 1);
        ctx.lineTo(x - 8, screenY + 9);
        ctx.moveTo(x + 14, screenY - 9);
        ctx.lineTo(x + 8, screenY - 2);
        ctx.lineTo(x + 15, screenY + 4);
        ctx.stroke();
      }
    };

    // Falling scraps of a cloud that just broke.
    const drawCrumbs = (cloud, screenY) => {
      const k = 1 - cloud.fade / 0.45;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k);
      for (let i = 0; i < 5; i++) {
        const px = cloud.x + (i - 2) * 15 + (i % 2 ? 4 : -4) * k;
        const py = screenY + k * (46 + i * 9);
        drawPaperPoly(ctx, [[px - 7, py], [px + 2, py - 6], [px + 8, py + 1], [px - 1, py + 6]],
          '#b9a17c', { lineWidth: 1.2, shadow: false });
      }
      ctx.restore();
    };

    const drawBat = (bat, screenY, x) => {
      ctx.save();
      ctx.translate(x, screenY + Math.sin(elapsed * 5 + bat.phase) * 3);
      drawPaperPoly(ctx, [[0, 0], [-24, -13], [-18, 3], [-7, 8]], '#42362e', { lineWidth: 1.3, shadow: false });
      drawPaperPoly(ctx, [[0, 0], [24, -13], [18, 3], [7, 8]], '#42362e', { lineWidth: 1.3, shadow: false });
      drawPaperPoly(ctx, [[-7, -7], [0, -13], [7, -7], [6, 9], [-6, 9]], '#42362e', { lineWidth: 1.3, shadow: false });
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(-3, -4, 2, 2);
      ctx.fillRect(2, -4, 2, 2);
      ctx.restore();
    };

    const drawPlayer = () => {
      const blink = invulnerable > 0 && Math.floor(elapsed * 15) % 2 === 0;
      if (blink) return;
      const y = playerY - cameraY;
      ctx.save();
      ctx.fillStyle = 'rgba(58,41,28,0.18)';
      ctx.beginPath();
      ctx.ellipse(playerX, y + 22, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      drawPaperPoly(ctx, [[playerX - 12, y + 17], [playerX - 9, y - 5], [playerX, y - 17],
        [playerX + 10, y - 4], [playerX + 13, y + 17]], PALETTE.teal, { lineWidth: 1.6, shadow: true });
      drawPaperRect(ctx, playerX - 9, y - 30, 18, 19, PALETTE.paperLight, { radius: 7, lineWidth: 1.4, shadow: false });
      drawPaperPoly(ctx, [[playerX - 11, y - 27], [playerX, y - 40], [playerX + 11, y - 27]],
        PALETTE.accent, { lineWidth: 1.3, shadow: false });
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(playerX - 4, y - 23, 2, 2.5);
      ctx.fillRect(playerX + 3, y - 23, 2, 2.5);
      ctx.restore();
    };

    const loop = (ts) => {
      const dt = lastTs === null ? 0 : Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      gate.update(dt);

      if (gate.live && !finished) {
        elapsed += dt;
        timeLeft = Math.max(0, DURATION - elapsed);
        invulnerable = Math.max(0, invulnerable - dt);
        if (pointerX !== null) playerX += (pointerX - playerX) * Math.min(1, dt * 18);
        else playerX += moveDir * moveSpeed * dt;
        playerX = Math.max(PLAYER_R + 4, Math.min(W - PLAYER_R - 4, playerX));

        previousY = playerY;
        velocityY += gravity * dt;
        playerY += velocityY * dt;
        if (playerX < PLAYER_R) playerX = PLAYER_R;
        if (playerX > W - PLAYER_R) playerX = W - PLAYER_R;

        for (const cloud of clouds) {
          if (cloud.fade > 0) cloud.fade = Math.max(0, cloud.fade - dt);
          const wasAbove = previousY + PLAYER_R <= cloud.y;
          const crossed = playerY + PLAYER_R >= cloud.y;
          if (!cloud.broken && velocityY > 0 && wasAbove && crossed
            && Math.abs(playerX - cloud.x) < cloud.width / 2 + PLAYER_R - 2) {
            playerY = cloud.y - PLAYER_R;
            velocityY = cloud.kind === 'spring' ? -735 : -565;
            // A cracked cloud gives way at once: one bounce and it is gone.
            if (cloud.kind === 'crumble') { cloud.broken = true; cloud.fade = 0.45; }
            landings++;
            playSfx(opts, cloud.kind === 'crumble' ? 'bad' : cloud.kind === 'spring' ? 'great' : 'jump');
            break;
          }
        }

        cameraY = Math.min(cameraY, playerY - 170);
        maxHeight = Math.max(maxHeight, GROUND_Y - playerY);
        addClouds();
        for (const bat of bats) {
          const bx = bat.x + Math.sin(elapsed * bat.speed + bat.phase) * bat.span;
          if (!bat.hit && invulnerable <= 0 && Math.abs(playerY - bat.y) < 23 && Math.abs(playerX - bx) < 25) {
            bat.hit = true;
            takeHit();
          }
        }
        for (let i = clouds.length - 1; i >= 0; i--) {
          if (clouds[i].y - cameraY > H + 100) clouds.splice(i, 1);
        }
        for (let i = bats.length - 1; i >= 0; i--) {
          if (bats[i].y - cameraY > H + 100) bats.splice(i, 1);
        }
        if (playerY - cameraY > H + 58) rescueFall();
        if (timeLeft <= 0) finish();
      }

      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      drawPaperPoly(ctx, [[0, 0], [W, 0], [W, 108], [397, 98], [315, 112], [229, 98],
        [144, 113], [64, 99], [0, 110]], '#d7c19a', { lineWidth: 1.2, shadow: false });
      for (let i = 0; i < 7; i++) {
        const x = ((i * 91 + cameraY * 0.12) % (W + 70) + W + 70) % (W + 70) - 25;
        drawPaperPoly(ctx, [[x, 118], [x + 24, 79], [x + 49, 118]], i % 2 ? '#82906b' : '#71835f', {
          lineWidth: 1, shadow: false,
        });
      }
      for (const cloud of clouds) {
        const screenY = cloud.y - cameraY;
        if (!cloud.broken && screenY > -30 && screenY < H + 35) drawCloud(cloud, screenY);
        else if (cloud.fade > 0) drawCrumbs(cloud, screenY);
      }
      for (const bat of bats) {
        const screenY = bat.y - cameraY;
        if (screenY > -30 && screenY < H + 30) {
          const bx = bat.x + Math.sin(elapsed * bat.speed + bat.phase) * bat.span;
          drawBat(bat, screenY, bx);
        }
      }
      if (gate.live) drawPlayer();
      if (!gate.live) gate.draw(ctx, W, H);
      else if (finished) {
        drawPaperBanner(ctx, W, H,
          isVi ? 'Đường mây khép lại' : 'The cloud trail ends',
          isVi ? `Độ cao ${Math.floor(maxHeight)} · ${landings} lần đáp` : `Height ${Math.floor(maxHeight)} · ${landings} landings`);
      }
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
