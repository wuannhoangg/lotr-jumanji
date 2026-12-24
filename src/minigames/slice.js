import {
  PALETTE,
  makeRng,
  drawPaperRect,
  drawPaperPoly,
  setupCanvas,
  renderSpectator,
  drawPaperBanner,
  playSfx,
  attachPointerControls,
  createReadyGate,
  perkOf,
  haptic,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const WIDTH = 480;
const HEIGHT = 400;
const DURATION = 32;

const pointSegmentDistance = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

export default {
  id: 'slice',
  category: 'action',
  roles: ['trial', 'peril', 'trap'],
  title: { vi: 'Chém Giấy', en: 'Paper Slash' },
  subtitle: { vi: 'Chém hình giấy, tránh vết mực đen', en: 'Slice paper shapes; spare the black ink' },
  controls: { vi: 'Vuốt để chém · phím mũi tên và Space', en: 'Swipe to slash · arrow keys and Space' },
  controlsTouch: { vi: 'Vuốt qua hình giấy để chém', en: 'Swipe through paper shapes to slice' },
  credit: 'Original papercraft arcade minigame for Chronicles of the Paper Ring',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'easy' ? 'easy' : opts.difficulty === 'hard' ? 'hard' : 'normal';
    const rng = makeRng(opts.seed ?? 913);
    const perk = perkOf(opts);
    const spawnGap = difficulty === 'easy' ? 0.76 : difficulty === 'hard' ? 0.5 : 0.63;
    const speed = difficulty === 'easy' ? 0.9 : difficulty === 'hard' ? 1.15 : 1;
    const tierPower = difficulty === 'easy' ? 0.86 : difficulty === 'hard' ? 1.16 : 1;
    const tierCuts = [0.1, 0.27, 0.48, 0.72].map((cut) => Math.pow(cut, tierPower));
    const targetScore = 1000;

    const ui = setupCanvas(container, WIDTH, HEIGHT, { touchHint: '', cursor: 'crosshair' });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const shapes = [];
    const trail = [];
    const keys = new Set();
    let score = 0;
    let combo = 0;
    let bestCombo = 0;
    let sliced = 0;
    let missed = 0;
    let inkHits = 0;
    let lives = perk.life;
    let timeLeft = DURATION;
    let spawnTimer = 0.4;
    let elapsed = 0;
    let lastTs = null;
    let rafId = null;
    let finishTimer = null;
    let finished = false;
    let doneCalled = false;
    let lastHud = 0;
    let cursor = { x: WIDTH / 2, y: HEIGHT * 0.68 };
    let pointerLast = null;
    let flash = 0;
    const floaters = [];

    const makeShape = (ink = false) => {
      const radius = ink ? 18 : 20 + rng() * 8;
      const x = 36 + rng() * (WIDTH - 72);
      const shape = {
        x,
        y: HEIGHT + radius,
        vx: (rng() - 0.5) * 70 * speed,
        vy: -(250 + rng() * 95) * speed,
        gravity: 118 + rng() * 42,
        radius,
        rot: rng() * Math.PI * 2,
        spin: (rng() - 0.5) * 4,
        color: [PALETTE.accent, PALETTE.gold, PALETTE.teal, PALETTE.moss][Math.floor(rng() * 4)],
        ink,
        cut: false,
        cutAt: 0,
      };
      shapes.push(shape);
    };

    const slash = (ax, ay, bx, by) => {
      if (!gate.live || finished) return;
      const radius = 30 + perk.grace * 100;
      let cutSomething = false;
      for (const shape of shapes) {
        if (shape.cut) continue;
        if (pointSegmentDistance(shape.x, shape.y, ax, ay, bx, by) > radius + shape.radius) continue;
        shape.cut = true;
        shape.cutAt = elapsed;
        cutSomething = true;
        if (shape.ink) {
          inkHits += 1;
          haptic(20);
          floaters.push({ x: shape.x, y: shape.y, text: isVi ? 'MỰC!' : 'INK!', color: PALETTE.danger, life: 0.7 });
          if (lives > 0) {
            lives -= 1;
            flash = 0.3;
            playSfx(opts, 'tick');
          } else {
            score = Math.max(0, score - 35);
            combo = 0;
            flash = 0.7;
            playSfx(opts, 'bad');
          }
        } else {
          sliced += 1;
          combo += 1;
          bestCombo = Math.max(bestCombo, combo);
          const points = Math.round((12 + Math.min(12, (combo - 1) * 0.8)) * perk.gain);
          score += points;
          floaters.push({ x: shape.x, y: shape.y, text: `+${points}`, color: PALETTE.accent, life: 0.6 });
          playSfx(opts, combo >= 6 ? 'great' : 'good');
        }
      }
      if (!cutSomething) playSfx(opts, 'tick');
      trail.push({ ax, ay, bx, by, life: 0.22 });
    };

    attachPointerControls(canvas, {
      signal,
      width: WIDTH,
      height: HEIGHT,
      capture: true,
      onDown: (p) => { pointerLast = { x: p.x, y: p.y }; },
      onMove: (p) => {
        if (!pointerLast) return;
        if (Math.hypot(p.x - pointerLast.x, p.y - pointerLast.y) >= 5) {
          slash(pointerLast.x, pointerLast.y, p.x, p.y);
          pointerLast = { x: p.x, y: p.y };
        }
      },
      onUp: (p) => {
        if (pointerLast && Math.hypot(p.x - pointerLast.x, p.y - pointerLast.y) >= 5) {
          slash(pointerLast.x, pointerLast.y, p.x, p.y);
        }
        pointerLast = null;
      },
      onCancel: () => { pointerLast = null; },
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
        if (e.code === 'Space' && gate.live) {
          const fromX = cursor.x - 56;
          slash(fromX, cursor.y + 24, cursor.x + 56, cursor.y - 24);
        } else if (e.code !== 'Space') {
          keys.add(e.code);
        }
      }
    }, { signal });
    window.addEventListener('keyup', (e) => keys.delete(e.code), { signal });
    window.addEventListener('blur', () => keys.clear(), { signal });

    const finish = () => {
      if (finished) return;
      finished = true;
      const ratio = Math.min(1, score / targetScore);
      const cut = tierCuts.findIndex((v) => ratio < v);
      let tier = cut === 0 ? 'miss' : cut === 1 ? 'schooler' : cut === 2 ? 'rare' : cut === 3 ? 'deep' : 'krillion';
      if (tier === 'krillion' && (bestCombo < 18 || inkHits > 0 || sliced < 28)) tier = 'deep';
      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');
      const summary = isVi
        ? `Chém ${sliced} hình giấy, ${inkHits} vết mực · ${score} điểm.`
        : `Sliced ${sliced} paper shapes, hit ${inkHits} ink marks · ${score} pts.`;
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score, summary });
      }, 650);
    };

    const updateHud = () => {
      const items = [
        { label: isVi ? 'Điểm' : 'Score', value: score, accent: true },
        { label: isVi ? 'Liên tiếp' : 'Combo', value: `${combo}x`, highlight: combo >= 5 },
        { label: isVi ? 'Mực' : 'Ink', value: inkHits, danger: inkHits > 0 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 6 },
      ];
      const words = perkWords(isVi, { life: lives, grace: perk.grace > 0, gain: perk.gain > 1 });
      if (words) items.push({ label: isVi ? 'Trợ lực' : 'Perk', value: words, highlight: true });
      setHud(items);
    };

    const drawShape = (shape) => {
      const r = shape.radius;
      ctx.save();
      ctx.translate(shape.x, shape.y);
      ctx.rotate(shape.rot);
      ctx.scale(1.18, 1.18); // art only; the slash radius is already generous
      if (shape.ink) {
        drawPaperPoly(ctx, [[0, -r], [r * 0.62, -r * 0.4], [r, r * 0.6], [r * 0.2, r], [-r, r * 0.35], [-r * 0.55, -r * 0.4]], PALETTE.ink, {
          lineWidth: 2, shadowOffsetX: 2, shadowOffsetY: 3, shadowBlur: 4,
        });
        ctx.fillStyle = PALETTE.paperLight;
        ctx.beginPath();
        ctx.arc(-4, -2, 2.2, 0, Math.PI * 2);
        ctx.arc(5, 3, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawPaperPoly(ctx, [[0, -r], [r * 0.86, -r * 0.28], [r * 0.68, r * 0.8], [-r * 0.68, r * 0.8], [-r * 0.86, -r * 0.28]], shape.color, {
          lineWidth: 1.8, stitch: true, shadowOffsetX: 2, shadowOffsetY: 3, shadowBlur: 5,
        });
        drawPaperPoly(ctx, [[0, -r * 0.65], [r * 0.42, -r * 0.12], [0, r * 0.54], [-r * 0.42, -r * 0.12]], PALETTE.paperLight, {
          lineWidth: 1, shadow: false,
        });
      }
      ctx.restore();
    };

    const draw = () => {
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      drawPaperRect(ctx, 10, 10, WIDTH - 20, HEIGHT - 20, PALETTE.paper, {
        radius: 8, lineWidth: 1.2, shadow: false,
      });
      drawPaperPoly(ctx, [[0, 372], [WIDTH, 372], [WIDTH, 400], [0, 400]], PALETTE.kraft, {
        lineWidth: 1, shadow: false,
      });
      ctx.save();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.fillText(isVi ? 'GIẤY' : 'PAPER', 22, 32);
      ctx.textAlign = 'right';
      ctx.fillText(isVi ? 'MỰC ĐEN: ĐỪNG CHÉM' : 'BLACK INK: DO NOT SLICE', WIDTH - 22, 32);
      ctx.restore();

      for (const shape of shapes) {
        if (!shape.cut) drawShape(shape);
        else if (elapsed - shape.cutAt < 0.18) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - (elapsed - shape.cutAt) / 0.18);
          ctx.strokeStyle = shape.ink ? PALETTE.danger : PALETTE.gold;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(shape.x - 15, shape.y - 7);
          ctx.lineTo(shape.x + 15, shape.y + 7);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (const line of trail) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, line.life / 0.22);
        ctx.strokeStyle = PALETTE.paperLight;
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(line.ax, line.ay);
        ctx.lineTo(line.bx, line.by);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      for (const n of floaters) {
        ctx.globalAlpha = Math.min(1, n.life * 3);
        ctx.fillStyle = n.color;
        ctx.textAlign = 'center';
        ctx.font = `700 ${ui.fs(16)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.fillText(n.text, Math.max(30, Math.min(WIDTH - 30, n.x)), n.y - 24 - (0.7 - n.life) * 40);
      }
      ctx.globalAlpha = 1;
      if (flash > 0) {
        ctx.strokeStyle = `rgba(163,51,51,${Math.min(0.8, flash * 1.4)})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, WIDTH - 10, HEIGHT - 10);
      }

      if (gate.phase !== 'go') gate.draw(ctx, WIDTH, HEIGHT);
      else if (!finished) {
        ctx.save();
        ctx.strokeStyle = flash > 0 ? PALETTE.danger : PALETTE.accent;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cursor.x, cursor.y, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (finished) {
        drawPaperBanner(ctx, WIDTH, HEIGHT, isVi ? 'Hết giờ!' : "Time's up!", isVi ? `${score} điểm · ${sliced} hình giấy` : `${score} pts · ${sliced} shapes`);
      }
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      gate.update(dt);
      for (let i = floaters.length - 1; i >= 0; i--) {
        floaters[i].life -= dt;
        if (floaters[i].life <= 0) floaters.splice(i, 1);
      }

      if (gate.live && !finished) {
        elapsed += dt;
        timeLeft = Math.max(0, DURATION - elapsed);
        flash = Math.max(0, flash - dt);
        const moveSpeed = 250 * dt;
        if (keys.has('ArrowLeft')) cursor.x -= moveSpeed;
        if (keys.has('ArrowRight')) cursor.x += moveSpeed;
        if (keys.has('ArrowUp')) cursor.y -= moveSpeed;
        if (keys.has('ArrowDown')) cursor.y += moveSpeed;
        cursor.x = Math.max(18, Math.min(WIDTH - 18, cursor.x));
        cursor.y = Math.max(48, Math.min(HEIGHT - 24, cursor.y));

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          makeShape(rng() < 0.2);
          if (rng() < 0.28) makeShape(rng() < 0.17);
          spawnTimer += spawnGap * (0.78 + rng() * 0.45);
        }
        for (let i = shapes.length - 1; i >= 0; i--) {
          const shape = shapes[i];
          shape.x += shape.vx * dt;
          shape.y += shape.vy * dt;
          shape.vy += shape.gravity * dt;
          shape.rot += shape.spin * dt;
          if (shape.y > HEIGHT + 50 || shape.x < -60 || shape.x > WIDTH + 60) {
            if (!shape.cut && !shape.ink) {
              missed += 1;
              combo = 0;
            }
            shapes.splice(i, 1);
          } else if (shape.cut && elapsed - shape.cutAt > 0.2) {
            shapes.splice(i, 1);
          }
        }
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
        if (timeLeft <= 0) finish();
      } else if (finished) {
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
      }

      if (ts - lastHud >= 150) {
        updateHud();
        lastHud = ts;
      }
      draw();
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
