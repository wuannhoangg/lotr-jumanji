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
  perkOf,
  haptic,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 520;
const H = 420;
const DURATION = 35;
const FIELD = { left: 28, right: W - 28, top: 50, bottom: H - 24 };
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

export default {
  id: 'dodge',
  category: 'action',
  roles: ['trial', 'trap', 'gate'],
  title: { vi: 'Mưa Tên', en: 'Arrow Rain' },
  subtitle: { vi: 'Né tên, tránh cầu lửa, nhặt sao', en: 'Dodge arrows and fireballs; gather stars' },
  controls: {
    vi: 'Kéo chuột hoặc dùng phím mũi tên / WASD',
    en: 'Drag to move or use the arrow keys / WASD',
  },
  controlsTouch: {
    vi: 'Kéo ở đâu trên sân cũng được, hoặc dùng nút mũi tên',
    en: 'Drag anywhere on the field, or use the arrow buttons',
  },
  credit: 'Original papercraft arcade minigame for Chronicles of the Paper Ring',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'easy' ? 'easy' : opts.difficulty === 'hard' ? 'hard' : 'normal';
    const rng = makeRng(opts.seed ?? 404);
    const perk = perkOf(opts);
    const held = { left: false, right: false, up: false, down: false };
    const touchKeys = (dir, down) => { held[dir] = down; };
    const touchButtons = [
      { side: 'left', dir: 'left', label: '←', ariaLabel: isVi ? 'Đi trái' : 'Move left', onDown: () => touchKeys('left', true), onUp: () => touchKeys('left', false) },
      { side: 'left', dir: 'up', label: '↑', ariaLabel: isVi ? 'Đi lên' : 'Move up', onDown: () => touchKeys('up', true), onUp: () => touchKeys('up', false) },
      { side: 'left', dir: 'down', label: '↓', ariaLabel: isVi ? 'Đi xuống' : 'Move down', onDown: () => touchKeys('down', true), onUp: () => touchKeys('down', false) },
      { side: 'left', dir: 'right', label: '→', ariaLabel: isVi ? 'Đi phải' : 'Move right', onDown: () => touchKeys('right', true), onUp: () => touchKeys('right', false) },
    ];
    const ui = setupCanvas(container, W, H, {
      touchButtons,
      touchHint: isVi ? 'Kéo để né · lướt qua sao để nhặt' : 'Drag to dodge · sweep up stars',
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const player = { x: W / 2, y: H - 70, r: 11 };
    let pointer = null;
    let hazards = [];
    let stars = [];
    let elapsed = 0;
    let timeLeft = DURATION;
    let spawnClock = 0.45;
    let starClock = 1.1;
    let hits = 0;
    let collected = 0;
    let invulnerable = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    const maxHits = 2 + perk.life;
    const hitRadius = player.r * (1 - perk.grace * 0.7);
    const speedFactor = difficulty === 'hard' ? 1.13 : difficulty === 'easy' ? 0.9 : 1;
    const velocityFactor = speedFactor * perk.slow;
    const tierCuts = [0.42, 0.61, 0.80, 0.97].map((cut) => (
      Math.pow(cut, difficulty === 'easy' ? 1.22 : difficulty === 'hard' ? 0.82 : 1)
    ));

    const spawnVolley = (progress) => {
      const speed = (105 + progress * 58) * velocityFactor;
      const count = 3 + Math.floor(progress * 2);
      const pattern = Math.floor(rng() * 3);
      if (pattern === 0) {
        const safeLane = Math.floor(rng() * 5);
        for (let lane = 0; lane < 5; lane++) {
          if (lane === safeLane || (count < 4 && lane % 2 === 1)) continue;
          hazards.push({
            x: FIELD.left + 38 + lane * ((FIELD.right - FIELD.left - 76) / 4),
            y: FIELD.top - 18 - rng() * 34,
            vx: (rng() - 0.5) * 24,
            vy: speed,
            r: 9,
            kind: 'arrow',
            angle: Math.PI / 2,
          });
        }
      } else if (pattern === 1) {
        const rowY = FIELD.top + 55 + rng() * 100;
        const fromLeft = rng() < 0.5;
        for (let i = 0; i < count; i++) {
          const direction = fromLeft ? 1 : -1;
          hazards.push({
            x: fromLeft ? FIELD.left - 20 - i * 18 : FIELD.right + 20 + i * 18,
            y: rowY + (i - count / 2) * 36,
            vx: direction * speed * (0.9 + rng() * 0.22),
            vy: (rng() - 0.5) * 28,
            r: 12,
            kind: 'fire',
            angle: 0,
          });
        }
      } else {
        const center = FIELD.left + 45 + rng() * (FIELD.right - FIELD.left - 90);
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) / 2) * 34;
          const vx = offset * (0.65 + progress * 0.3);
          hazards.push({
            x: center + offset,
            y: FIELD.top - 20 - rng() * 22,
            vx,
            vy: speed * (0.9 + rng() * 0.18),
            r: 8,
            kind: 'arrow',
            angle: Math.atan2(speed, vx),
          });
        }
      }
    };

    const finishGame = () => {
      if (finished) return;
      finished = true;
      timeLeft = Math.max(0, timeLeft);
      const survival = elapsed / DURATION;
      const ratio = Math.min(1, Math.max(0, survival * 0.68 + Math.min(1, collected / 10) * 0.32));
      let tier = 'miss';
      for (let i = 0; i < tierCuts.length; i++) {
        if (ratio >= tierCuts[i]) tier = ['schooler', 'rare', 'deep', 'krillion'][i];
      }
      if (tier === 'krillion' && (hits > 0 || collected < 10 || elapsed < DURATION)) tier = 'deep';
      const score = Math.round(ratio * 1000);
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      const summary = isVi
        ? `Né ${Math.max(0, Math.floor(elapsed))} giây, nhặt ${collected} sao, trúng ${hits} lần.`
        : `Dodged for ${Math.max(0, Math.floor(elapsed))}s, gathered ${collected} stars, hit ${hits} times.`;
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score, summary });
      }, 650);
    };

    // Mouse: the runner goes to the cursor. Touch: relative drag from anywhere, so the finger
    // never covers the runner or the incoming arrows.
    let last = null;
    const follow = (p) => {
      if (p.type === 'mouse') {
        player.x = p.x;
        player.y = p.y;
      } else if (last) {
        player.x = Math.max(FIELD.left + player.r, Math.min(FIELD.right - player.r, player.x + (p.x - last.x) * 1.25));
        player.y = Math.max(FIELD.top + player.r, Math.min(FIELD.bottom - player.r, player.y + (p.y - last.y) * 1.25));
      }
      last = { x: p.x, y: p.y };
    };
    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      onDown(p) {
        if (!gate.live || finished) return;
        pointer = p.id;
        last = null;
        follow(p);
      },
      onMove(p) {
        if (p.id === pointer && gate.live && !finished) follow(p);
      },
      onUp(p) { if (p.id === pointer) pointer = null; },
      onCancel(p) { if (p.id === pointer) pointer = null; },
    });

    window.addEventListener('keydown', (event) => {
      const dir = KEYS[event.code];
      if (!dir || event.repeat) return;
      held[dir] = true;
      event.preventDefault();
    }, { signal });
    window.addEventListener('keyup', (event) => {
      const dir = KEYS[event.code];
      if (dir) held[dir] = false;
    }, { signal });
    window.addEventListener('blur', () => {
      for (const dir of Object.keys(held)) held[dir] = false;
      pointer = null;
    }, { signal });

    const drawStar = (x, y, radius, rotation = 0) => {
      const points = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? radius : radius * 0.46;
        const a = rotation - Math.PI / 2 + i * Math.PI / 5;
        points.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
      }
      drawPaperPoly(ctx, points, PALETTE.gold, { lineWidth: 1.5, shadow: false });
    };

    const drawHazard = (hazard) => {
      ctx.save();
      ctx.translate(hazard.x, hazard.y);
      if (hazard.kind === 'arrow') {
        ctx.rotate(hazard.angle);
        drawPaperPoly(ctx, [[0, -16], [6, 2], [2, 0], [2, 13], [-2, 13], [-2, 0], [-6, 2]], PALETTE.ink, {
          lineWidth: 1.4, shadow: false,
        });
        drawPaperPoly(ctx, [[0, -16], [-3, -8], [3, -8]], PALETTE.danger, { lineWidth: 1, shadow: false });
      } else {
        ctx.fillStyle = PALETTE.danger;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, hazard.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath();
        ctx.arc(-3, -3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.paperLight;
        ctx.fillRect(2, 1, 3, 3);
      }
      ctx.restore();
    };

    const drawPlayer = () => {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.scale(1.45, 1.45); // art only; the hit radius is unchanged
      if (invulnerable > 0 && Math.floor(invulnerable * 12) % 2 === 0) ctx.globalAlpha = 0.5;
      ctx.strokeStyle = PALETTE.teal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-11, 0, 8, 5, -0.3, 0, Math.PI * 2);
      ctx.ellipse(11, 0, 8, 5, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.paperLight;
      ctx.fill();
      ctx.stroke();
      drawPaperPoly(ctx, [[0, -7], [-8, 13], [0, 10], [8, 13]], PALETTE.teal, {
        lineWidth: 1.6, shadow: false,
      });
      ctx.fillStyle = PALETTE.paperLight;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -9, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(-2, -10, 1.5, 2);
      ctx.fillRect(2, -10, 1.5, 2);
      ctx.restore();
    };

    const updateHud = () => {
      setHud([
        { label: isVi ? 'Điểm' : 'Score', value: Math.round((elapsed / DURATION * 0.68 + Math.min(1, collected / 10) * 0.32) * 1000), accent: true },
        { label: isVi ? 'Sao' : 'Stars', value: `${collected}/10`, highlight: collected >= 8 },
        { label: isVi ? 'Tim' : 'Hearts', value: '♥'.repeat(Math.max(0, maxHits - hits)), danger: hits >= maxHits - 1 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 7 },
      ]);
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      gate.update(dt);

      if (gate.live && !finished) {
        elapsed = Math.min(DURATION, elapsed + dt);
        timeLeft = Math.max(0, DURATION - elapsed);
        invulnerable = Math.max(0, invulnerable - dt);

        const dx = Number(held.right) - Number(held.left);
        const dy = Number(held.down) - Number(held.up);
        if (dx || dy) {
          const length = Math.hypot(dx, dy) || 1;
          const speed = 245 * (1 - perk.grace * 0.12);
          player.x += dx / length * speed * dt;
          player.y += dy / length * speed * dt;
        }
        player.x = Math.max(FIELD.left + player.r, Math.min(FIELD.right - player.r, player.x));
        player.y = Math.max(FIELD.top + player.r, Math.min(FIELD.bottom - player.r, player.y));

        const progress = elapsed / DURATION;
        spawnClock -= dt;
        if (spawnClock <= 0) {
          spawnVolley(progress);
          spawnClock = Math.max(0.62, 1.34 - progress * 0.58) * (0.82 + rng() * 0.34);
        }
        starClock -= dt;
        if (starClock <= 0) {
          stars.push({
            x: FIELD.left + 28 + rng() * (FIELD.right - FIELD.left - 56),
            y: FIELD.top + 35 + rng() * (FIELD.bottom - FIELD.top - 70),
            life: 2.55,
            phase: rng() * Math.PI * 2,
          });
          starClock = 2.25 + rng() * 0.85;
        }

        for (let i = hazards.length - 1; i >= 0; i--) {
          const hazard = hazards[i];
          hazard.x += hazard.vx * dt;
          hazard.y += hazard.vy * dt;
          if (hazard.kind === 'arrow') hazard.angle = Math.atan2(hazard.vy, hazard.vx) + Math.PI / 2;
          if (hazard.x < FIELD.left - 45 || hazard.x > FIELD.right + 45 ||
              hazard.y < FIELD.top - 55 || hazard.y > FIELD.bottom + 45) {
            hazards.splice(i, 1);
            continue;
          }
          const reach = hitRadius + hazard.r;
          if (Math.hypot(player.x - hazard.x, player.y - hazard.y) < reach) {
            hazards.splice(i, 1);
            if (invulnerable <= 0) {
              hits++;
              invulnerable = 0.9;
              playSfx(opts, 'bad');
              haptic(20);
              if (hits >= maxHits) finishGame();
            }
          }
        }

        for (let i = stars.length - 1; i >= 0; i--) {
          const star = stars[i];
          star.life -= dt;
          star.phase += dt * 3.5;
          if (star.life <= 0) {
            stars.splice(i, 1);
          } else if (Math.hypot(player.x - star.x, player.y - star.y) < player.r + 13) {
            stars.splice(i, 1);
            collected++;
            playSfx(opts, collected % 4 === 0 ? 'great' : 'good');
          }
        }
        if (elapsed >= DURATION) finishGame();
      }

      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(0, 0, W, H);
      drawPaperRect(ctx, FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top, '#eadfc9', {
        radius: 5, lineWidth: 2, shadow: false,
      });
      ctx.save();
      ctx.beginPath();
      ctx.rect(FIELD.left + 2, FIELD.top + 2, FIELD.right - FIELD.left - 4, FIELD.bottom - FIELD.top - 4);
      ctx.clip();
      ctx.strokeStyle = 'rgba(90,65,43,0.12)';
      ctx.lineWidth = 1;
      for (let x = FIELD.left + 24; x < FIELD.right; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, FIELD.top);
        ctx.lineTo(x, FIELD.bottom);
        ctx.stroke();
      }
      for (let y = FIELD.top + 24; y < FIELD.bottom; y += 48) {
        ctx.beginPath();
        ctx.moveTo(FIELD.left, y);
        ctx.lineTo(FIELD.right, y);
        ctx.stroke();
      }
      for (const star of stars) {
        ctx.globalAlpha = Math.min(1, star.life);
        drawStar(star.x, star.y, 10 + Math.sin(star.phase) * 1.5, star.phase * 0.25);
      }
      ctx.globalAlpha = 1;
      for (const hazard of hazards) drawHazard(hazard);
      drawPlayer();
      ctx.restore();

      const perkText = perkWords(isVi, { life: perk.life, grace: perk.grace > 0, slow: perk.slow < 1 });
      if (perkText) {
        const size = ui.fs(11);
        ctx.font = `700 ${size}px 'Noto Serif Paper', Georgia, serif`;
        const chipW = Math.min(W - 40, ctx.measureText(perkText).width + 18);
        drawPaperRect(ctx, 10, 8, chipW, size + 13, PALETTE.paperLight, { radius: 5, lineWidth: 1.2, shadow: false });
        ctx.fillStyle = PALETTE.ink;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(perkText, 19, 15 + size / 2, chipW - 14);
      }

      if (!gate.live) gate.draw(ctx, W, H);
      else if (finished) {
        drawPaperBanner(
          ctx, W, H,
          isVi ? 'Mưa tên đã tan' : 'The rain has passed',
          isVi ? `${collected} sao · ${hits} lần trúng` : `${collected} stars · ${hits} hits`,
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
