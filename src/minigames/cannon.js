import {
  PALETTE,
  makeRng,
  perkOf,
  setupCanvas,
  renderSpectator,
  drawPaperRect,
  drawPaperPoly,
  drawPaperBanner,
  createPaperPattern,
  createReadyGate,
  attachPointerControls,
  playSfx,
  tierFromThresholds,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 540;
const H = 400;
const DURATION = 30;
const MAX_SHOTS = 6;

const CONTROLS = {
  vi: 'Kéo lên/xuống chỉnh góc, trái/phải chỉnh lực; thả để bắn · ←→ góc · ↑↓ lực · Space bắn',
  en: 'Drag up/down for angle, left/right for power; release to fire · arrows aim · Space fires',
};

export default {
  id: 'cannon',
  category: 'action',
  roles: ['trial', 'peril', 'gate'],
  title: { vi: 'Pháo Giấy', en: 'Paper Cannon' },
  subtitle: { vi: 'Canh gió, phá tháp trong sáu phát', en: 'Read the wind and topple towers in six shots' },
  controls: CONTROLS,
  controlsTouch: {
    vi: 'Kéo để ngắm, thả ra là bắn, hoặc dùng ▲ ▼ − + và BẮN',
    en: 'Drag to aim and release to fire, or use ▲ ▼ − + and FIRE',
  },
  credit: 'Original papercraft arcade minigame for Chronicles of the Paper Ring',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'easy' ? 'easy' : opts.difficulty === 'hard' ? 'hard' : 'normal';
    const rng = makeRng(opts.seed ?? 613);
    const perk = perkOf(opts);
    const wind = (rng() * 2 - 1) * (difficulty === 'hard' ? 42 : difficulty === 'easy' ? 24 : 32);
    const blastRadius = (difficulty === 'easy' ? 46 : difficulty === 'hard' ? 34 : 40) * (1 + perk.luck * 1.5);
    const powerScale = difficulty === 'easy' ? 1.08 : difficulty === 'hard' ? 0.94 : 1;
    const tierCuts = difficulty === 'easy' ? [1, 3, 5, 7] : difficulty === 'hard' ? [3, 5, 7, 9] : [2, 4, 6, 8];

    const ui = setupCanvas(container, W, H, {
      touchHint: '',
      cursor: 'crosshair',
      touchButtons: [
        { side: 'left', dir: 'up', label: '▲', ariaLabel: isVi ? 'Nâng góc' : 'Raise angle', onDown: () => adjust(3, 0) },
        { side: 'left', dir: 'down', label: '▼', ariaLabel: isVi ? 'Hạ góc' : 'Lower angle', onDown: () => adjust(-3, 0) },
        { side: 'right', label: '−', ariaLabel: isVi ? 'Giảm lực' : 'Lower power', onDown: () => adjust(0, -4) },
        { side: 'right', label: '+', ariaLabel: isVi ? 'Tăng lực' : 'Raise power', onDown: () => adjust(0, 4) },
        { side: 'right', label: isVi ? 'BẮN' : 'FIRE', ariaLabel: isVi ? 'Bắn' : 'Fire', primary: true, onDown: fire },
      ],
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const paper = createPaperPattern(ctx, '#eee1cc');

    const targets = [];
    const towerXs = [302, 386, 470].map((x) => x + (rng() - 0.5) * 12);
    for (const x of towerXs) {
      targets.push({ kind: 'block', x, y: 334, w: 42, h: 31, hp: 2, maxHp: 2, alive: true });
      targets.push({ kind: 'block', x: x + (rng() - 0.5) * 7, y: 306, w: 38, h: 27, hp: 2, maxHp: 2, alive: true });
    }
    for (let i = 0; i < 3; i++) {
      targets.push({
        kind: 'imp',
        x: 326 + i * 64 + (rng() - 0.5) * 18,
        y: 355,
        w: 24,
        h: 30,
        hp: 1,
        maxHp: 1,
        alive: true,
      });
    }

    let angle = 33;
    let power = 72;
    let shots = 0;
    let destroyed = 0;
    let elapsed = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;
    let projectile = null;
    let explosion = null;
    let dragId = null;
    let dragOrigin = null;
    let aimLock = 0;

    const clampAim = () => {
      angle = Math.max(18, Math.min(78, angle));
      power = Math.max(38, Math.min(100, power));
    };

    function adjust(da, dp) {
      if (finished || shots >= MAX_SHOTS || projectile) return;
      angle += da;
      power += dp;
      clampAim();
    }

    const finish = () => {
      if (finished) return;
      finished = true;
      const minimum = difficulty === 'easy' ? 7 : difficulty === 'hard' ? 9 : 8;
      const earnsKrillion = destroyed >= minimum && shots <= (difficulty === 'easy' ? 5 : 4);
      const tier = earnsKrillion
        ? 'krillion'
        : tierFromThresholds(destroyed, [tierCuts[0], tierCuts[1], tierCuts[2], 10]);
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      const summary = isVi
        ? `Phá ${destroyed}/9 mục tiêu, dùng ${shots}/6 phát.`
        : `Toppled ${destroyed}/9 targets in ${shots}/6 shots.`;
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score: destroyed * 100 + Math.max(0, MAX_SHOTS - shots) * 10, summary });
      }, 550);
    };

    function fire() {
      if (finished || !gate.live || shots >= MAX_SHOTS || projectile || aimLock > 0) return;
      shots++;
      const rad = angle * Math.PI / 180;
      const speed = (155 + power * 2.15) * powerScale;
      projectile = {
        x: 64,
        y: 337,
        vx: Math.cos(rad) * speed,
        vy: -Math.sin(rad) * speed,
        trail: [],
      };
      playSfx(opts, 'shoot');
    }

    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      capture: true,
      onDown(p) {
        if (!gate.live || finished || shots >= MAX_SHOTS || projectile) return;
        dragId = p.id;
        dragOrigin = { x: p.x, y: p.y, angle, power };
      },
      onMove(p) {
        if (p.id !== dragId || !dragOrigin) return;
        angle = dragOrigin.angle + (dragOrigin.y - p.y) * 0.16;
        power = dragOrigin.power + (p.x - dragOrigin.x) * 0.12;
        clampAim();
      },
      onUp(p) {
        if (p.id !== dragId) return;
        // A plain tap on a phone must not waste one of the six shots: fire only after a real drag.
        const dragged = p.type === 'mouse' || p.travel > 10;
        dragId = null;
        dragOrigin = null;
        if (dragged) fire();
      },
      onCancel(p) {
        if (p.id === dragId) {
          dragId = null;
          dragOrigin = null;
        }
      },
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Spacebar'].includes(e.key) || e.code === 'Space') {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') adjust(-2, 0);
      else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') adjust(2, 0);
      else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') adjust(0, 3);
      else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') adjust(0, -3);
      else if (e.code === 'Space') fire();
    }, { signal });

    const explode = (x, y) => {
      explosion = { x, y, radius: blastRadius, time: 0.34 };
      const damage = 1.1 * perk.gain;
      for (const t of targets) {
        if (!t.alive) continue;
        const cx = Math.max(t.x - t.w / 2, Math.min(x, t.x + t.w / 2));
        const cy = Math.max(t.y - t.h / 2, Math.min(y, t.y + t.h / 2));
        const d = Math.hypot(cx - x, cy - y);
        if (d <= blastRadius) {
          t.hp -= damage * (1 - 0.25 * d / blastRadius);
          if (t.hp <= 0) {
            t.alive = false;
            destroyed++;
          }
        }
      }
      playSfx(opts, destroyed ? 'good' : 'tick');
      aimLock = 0.2;
    };

    const drawImp = (t) => {
      drawPaperPoly(ctx, [
        [t.x - 12, t.y - 5], [t.x - 17, t.y - 24], [t.x - 4, t.y - 17],
        [t.x + 3, t.y - 17], [t.x + 16, t.y - 24], [t.x + 12, t.y - 5],
        [t.x + 10, t.y + 13], [t.x - 10, t.y + 13],
      ], PALETTE.moss, { lineWidth: 1.5, shadowOffsetY: 2 });
      ctx.fillStyle = PALETTE.paperLight;
      ctx.fillRect(t.x - 6, t.y - 12, 4, 4);
      ctx.fillRect(t.x + 2, t.y - 12, 4, 4);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(t.x - 5, t.y - 11, 2, 3);
      ctx.fillRect(t.x + 3, t.y - 11, 2, 3);
    };

    const drawAim = () => {
      const rad = angle * Math.PI / 180;
      const speed = (155 + power * 2.15) * powerScale;
      const range = 1 + perk.grace * 1.8;
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(58,41,28,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = i * 0.055 * range;
        const x = 64 + Math.cos(rad) * speed * t + wind * t * t * 0.5;
        const y = 337 - Math.sin(rad) * speed * t + 0.5 * 235 * t * t;
        if (y > 372 || x > W - 8) break;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    const updateHud = () => setHud([
      { label: isVi ? 'Mục tiêu' : 'Targets', value: `${destroyed}/9`, accent: true },
      { label: isVi ? 'Phát' : 'Shots', value: `${shots}/${MAX_SHOTS}` },
      { label: isVi ? 'Góc' : 'Angle', value: `${Math.round(angle)}°` },
      { label: isVi ? 'Lực' : 'Power', value: `${Math.round(power)}%` },
      { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(DURATION - elapsed)} s`, danger: elapsed >= DURATION - 6 },
    ]);

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      gate.update(dt);
      if (gate.live && !finished) {
        elapsed += dt;
        aimLock = Math.max(0, aimLock - dt);
        if (projectile) {
          projectile.trail.push({ x: projectile.x, y: projectile.y });
          if (projectile.trail.length > 10) projectile.trail.shift();
          projectile.vx += wind * dt;
          projectile.vy += 235 * dt;
          projectile.x += projectile.vx * dt;
          projectile.y += projectile.vy * dt;
          const hitGround = projectile.y >= 354;
          const hitTarget = targets.some((t) => t.alive
            && projectile.x >= t.x - t.w / 2 - 3 && projectile.x <= t.x + t.w / 2 + 3
            && projectile.y >= t.y - t.h / 2 - 3 && projectile.y <= t.y + t.h / 2 + 3);
          if (hitGround || hitTarget || projectile.x > W + 10 || projectile.y > H + 10) {
            explode(projectile.x, projectile.y);
            projectile = null;
          }
        }
        if (explosion) {
          explosion.time -= dt;
          if (explosion.time <= 0) explosion = null;
        }
        if (elapsed >= DURATION || (shots >= MAX_SHOTS && !projectile && elapsed >= 25)) finish();
      }

      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      drawPaperPoly(ctx, [[0, 0], [W, 0], [W, 32], [455, 25], [390, 34], [325, 22], [250, 32], [175, 22], [90, 34], [0, 26]], PALETTE.kraft, { lineWidth: 1.5 });

      // Hills and firing ground
      drawPaperPoly(ctx, [[0, 354], [80, 340], [158, 350], [230, 339], [300, 350], [385, 340], [470, 352], [W, 338], [W, H], [0, H]], '#b6a17f', { lineWidth: 1.2, shadow: false });
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 355);
      ctx.lineTo(W, 355);
      ctx.stroke();

      // Wind pennant
      const windFs = ui.fs(12);
      const windText = `${isVi ? 'Gió' : 'Wind'} ${wind >= 0 ? '→' : '←'} ${Math.abs(Math.round(wind))}`;
      ctx.font = `700 ${windFs}px 'Noto Serif Paper', Georgia, serif`;
      const windW = ctx.measureText(windText).width + 20;
      drawPaperRect(ctx, 270 - windW / 2, 42, windW, windFs + 12, PALETTE.paperLight, { radius: 4, lineWidth: 1.2, shadow: false });
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.fillText(windText, 270, 45 + windFs);

      for (const t of targets) {
        if (!t.alive) continue;
        if (t.kind === 'imp') drawImp(t);
        else {
          const hpColor = t.hp < 1 ? '#d9a33a' : PALETTE.kraft;
          drawPaperRect(ctx, t.x - t.w / 2, t.y - t.h / 2, t.w, t.h, hpColor, { radius: 3, lineWidth: 1.5, stitch: true, shadowOffsetY: 2, shadowBlur: 3 });
          ctx.strokeStyle = 'rgba(58,41,28,0.35)';
          ctx.beginPath();
          ctx.moveTo(t.x, t.y - t.h / 2 + 4);
          ctx.lineTo(t.x, t.y + t.h / 2 - 4);
          ctx.stroke();
        }
      }

      // Paper cannon body
      ctx.save();
      ctx.translate(64, 337);
      ctx.rotate(-angle * Math.PI / 180);
      drawPaperRect(ctx, -8, -9, 54, 18, PALETTE.teal, { radius: 5, lineWidth: 2, shadowOffsetY: 2 });
      ctx.restore();
      drawPaperRect(ctx, 34, 340, 48, 16, PALETTE.kraft, { radius: 5, lineWidth: 1.5, shadowOffsetY: 2 });
      drawPaperRect(ctx, 48, 354, 10, 9, PALETTE.ink, { radius: 2, lineWidth: 1, shadow: false });
      drawPaperRect(ctx, 72, 354, 10, 9, PALETTE.ink, { radius: 2, lineWidth: 1, shadow: false });

      if (explosion) {
        const pulse = 1 - explosion.time / 0.34;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - pulse);
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, blastRadius * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(217,163,58,0.3)';
        ctx.fill();
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      if (projectile) {
        for (let i = 0; i < projectile.trail.length; i++) {
          const p = projectile.trail[i];
          ctx.globalAlpha = (i + 1) / projectile.trail.length * 0.55;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fillStyle = PALETTE.accent;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(projectile.x, projectile.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.accent;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();
      } else if (gate.live && shots < MAX_SHOTS && !finished) {
        drawAim();
      }

      // Visible active perk indicators
      const perkText = perkWords(isVi, { gain: perk.gain > 1, grace: perk.grace > 0, luck: perk.luck > 0 });
      if (perkText) {
        const size = ui.fs(11);
        ctx.font = `700 ${size}px 'Noto Serif Paper', Georgia, serif`;
        const chipW = Math.min(230, ctx.measureText(perkText).width + 16);
        drawPaperRect(ctx, 12, 50 + ui.fs(12), chipW, size + 12, PALETTE.paperLight, { radius: 5, lineWidth: 1, shadow: false });
        ctx.fillStyle = PALETTE.ink;
        ctx.textAlign = 'center';
        ctx.fillText(perkText, 12 + chipW / 2, 53 + ui.fs(12) + size, chipW - 8);
      }

      if (!gate.live && !finished) gate.draw(ctx, W, H);
      else if (finished) {
        drawPaperBanner(ctx, W, H, isVi ? 'Hết giờ!' : "Time's up!", isVi ? `Phá ${destroyed}/9 mục tiêu` : `${destroyed}/9 targets toppled`);
      } else if (shots >= MAX_SHOTS && !projectile) {
        drawPaperBanner(ctx, W, H, isVi ? 'Đã bắn hết!' : 'No shots left', isVi ? `${destroyed}/9 mục tiêu` : `${destroyed}/9 targets`);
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
