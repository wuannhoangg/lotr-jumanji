// Adapted from Bolides (https://github.com/nichosta/bolides) Copyright (c) 2016 Nicholas Costa, MIT License. Game logic reimplemented for Chronicles of the Paper Ring.
import {
  PALETTE,
  makeRng,
  drawPaperPoly,
  drawPaperRect,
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
const TURN_KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'thrust', KeyW: 'thrust',
  Space: 'fire', Enter: 'fire',
};

export default {
  id: 'meteor',
  category: 'action',
  roles: ['trial', 'peril', 'trap', 'gate'],
  title: { vi: 'Bão Thiên Thạch Giấy', en: 'Paper Meteor Storm' },
  subtitle: { vi: 'Xoay tàu, bắn vỡ thiên thạch', en: 'Turn, fire, and split the meteors' },
  controls: {
    vi: '← / → hoặc A / D: xoay · ↑ / W: tiến · Space: bắn',
    en: '← / → or A / D: turn · ↑ / W: thrust · Space: fire',
  },
  controlsTouch: {
    vi: 'Giữ các nút xoay, TIẾN, BẮN; giữ trên sân cũng bắn',
    en: 'Hold the turn, THRUST and FIRE buttons; holding the field also fires',
  },
  credit: 'Original papercraft arcade minigame for Chronicles of the Paper Ring',
  howto: {
    goal: {
      vi: 'Bắn vỡ thiên thạch thành những mảnh nhỏ và giữ tàu an toàn.',
      en: 'Split the meteors into small pieces and keep your ship safe.',
    },
    steps: [
      { vi: 'Xoay tàu để ngắm về phía thiên thạch.', en: 'Turn your ship to face a meteor.' },
      { vi: 'Tiến để đổi hướng, rồi giữ nút bắn.', en: 'Thrust to steer, then hold fire.' },
      { vi: 'Bắn hết mảnh nhỏ trước khi đồng hồ cạn.', en: 'Clear the small fragments before time runs out.' },
    ],
    pc: { vi: '← / →: xoay · ↑: tiến · Space: bắn', en: '← / →: turn · ↑: thrust · Space: fire' },
    touch: { vi: 'Giữ ↶ ↷ để xoay, TIẾN để bay, BẮN hoặc giữ trên sân để bắn', en: 'Hold ↶ ↷ to turn, THRUST to fly, FIRE or hold the field to shoot' },
    tiers: { vi: 'Phá nhiều thiên thạch và tránh va chạm để lên hạng.', en: 'Break many meteors and avoid collisions for a higher rank.' },
  },

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'easy' ? 'easy' : opts.difficulty === 'hard' ? 'hard' : 'normal';
    const rng = makeRng(opts.seed ?? 404);
    const perk = perkOf(opts);
    const held = { left: false, right: false, thrust: false, fire: false };
    const touchButtons = [
      { side: 'left', dir: 'left', label: '↶', ariaLabel: isVi ? 'Xoay trái' : 'Turn left', onDown: () => { held.left = true; }, onUp: () => { held.left = false; } },
      { side: 'left', dir: 'right', label: '↷', ariaLabel: isVi ? 'Xoay phải' : 'Turn right', onDown: () => { held.right = true; }, onUp: () => { held.right = false; } },
      { side: 'right', label: isVi ? 'TIẾN' : 'THRUST', ariaLabel: isVi ? 'Tiến' : 'Thrust', onDown: () => { held.thrust = true; }, onUp: () => { held.thrust = false; } },
      { side: 'right', label: isVi ? 'BẮN' : 'FIRE', ariaLabel: isVi ? 'Bắn' : 'Fire', onDown: () => { held.fire = true; }, onUp: () => { held.fire = false; }, primary: true },
    ];
    const ui = setupCanvas(container, W, H, {
      touchButtons,
      touchHint: isVi ? 'Xoay · tiến · giữ BẮN' : 'Turn · thrust · hold FIRE',
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, angle: 0, radius: 11, invulnerable: 1.5 };
    const stars = Array.from({ length: 34 }, () => ({ x: rng() * W, y: rng() * H, r: 0.6 + rng() * 1.2 }));
    let rocks = [];
    let bullets = [];
    let elapsed = 0;
    let score = 0;
    let hits = 0;
    let lives = 2 + perk.life;
    let fireWait = 0;
    let spawnWait = 2.4;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    const speedScale = (difficulty === 'easy' ? 0.9 : difficulty === 'hard' ? 1.13 : 1) * perk.slow;
    const rockRadius = (size) => size === 3 ? 27 : size === 2 ? 17 : 10;

    function makeRock(x, y, size, vx, vy) {
      const radius = rockRadius(size);
      const sides = 8 + Math.floor(rng() * 4);
      const shape = Array.from({ length: sides }, (_, i) => {
        const angle = i * Math.PI * 2 / sides;
        const r = radius * (0.74 + rng() * 0.36);
        return [Math.cos(angle) * r, Math.sin(angle) * r];
      });
      return { x, y, vx, vy, size, radius, angle: rng() * Math.PI * 2, spin: (rng() - 0.5) * 1.2, shape };
    }

    function edgeRock(size) {
      const side = Math.floor(rng() * 4);
      const x = side < 2 ? (side === 0 ? -24 : W + 24) : rng() * W;
      const y = side >= 2 ? (side === 2 ? -24 : H + 24) : rng() * H;
      const angle = Math.atan2(H / 2 - y, W / 2 - x) + (rng() - 0.5) * 1.25;
      const speed = (37 + rng() * 27) * speedScale;
      return makeRock(x, y, size, Math.cos(angle) * speed, Math.sin(angle) * speed);
    }

    function spawnInitial() {
      for (let i = 0; i < 4; i++) rocks.push(edgeRock(3));
    }

    function fire() {
      if (fireWait > 0 || bullets.length >= 5 || !gate.live || finished) return;
      const noseX = ship.x + Math.sin(ship.angle) * 15;
      const noseY = ship.y - Math.cos(ship.angle) * 15;
      bullets.push({
        x: noseX, y: noseY,
        vx: ship.vx + Math.sin(ship.angle) * 285,
        vy: ship.vy - Math.cos(ship.angle) * 285,
        life: 1.3,
      });
      fireWait = 0.24;
      playSfx(opts, 'shot');
    }

    function onKeyDown(event) {
      const action = TURN_KEYS[event.code];
      if (!action || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      held[action] = true;
      event.preventDefault();
    }
    function onKeyUp(event) {
      const action = TURN_KEYS[event.code];
      if (action) held[action] = false;
    }
    function clearHeld() {
      for (const key of Object.keys(held)) held[key] = false;
    }
    window.addEventListener('keydown', onKeyDown, { signal });
    window.addEventListener('keyup', onKeyUp, { signal });
    window.addEventListener('blur', clearHeld, { signal });

    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      onDown: (p) => { if (p.type !== 'mouse') { held.fire = true; fire(); } },
      onUp: (p) => { if (p.type !== 'mouse') held.fire = false; },
      onCancel: (p) => { if (p.type !== 'mouse') held.fire = false; },
      onTap: (p) => { if (p.type === 'mouse') fire(); },
    });

    function finishGame() {
      if (finished) return;
      finished = true;
      const cuts = difficulty === 'easy' ? [5, 9, 14, 21] : difficulty === 'hard' ? [7, 12, 19, 27] : [6, 10, 16, 24];
      let tier = 'miss';
      for (let i = 0; i < cuts.length; i++) {
        if (score >= cuts[i]) tier = ['schooler', 'rare', 'deep', 'krillion'][i];
      }
      if (tier === 'krillion' && (hits > 0 || elapsed < DURATION)) tier = 'deep';
      const summary = isVi
        ? `Phá ${Math.floor(score)} mảnh, va chạm ${hits} lần.`
        : `Broke ${Math.floor(score)} fragments, hit ${hits} times.`;
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score: Math.floor(score), summary });
      }, 650);
    }

    function wrap(obj) {
      if (obj.x < -24) obj.x = W + 24;
      else if (obj.x > W + 24) obj.x = -24;
      if (obj.y < -24) obj.y = H + 24;
      else if (obj.y > H + 24) obj.y = -24;
    }

    function splitRock(rock) {
      const index = rocks.indexOf(rock);
      if (index < 0) return;
      rocks.splice(index, 1);
      score += perk.gain + (rng() < perk.luck ? 0.5 : 0);
      playSfx(opts, 'good');
      if (rock.size <= 1) return;
      const nextSize = rock.size - 1;
      for (let i = 0; i < 2; i++) {
        const angle = rng() * Math.PI * 2;
        const speed = (48 + rng() * 34) * speedScale;
        rocks.push(makeRock(
          rock.x + Math.cos(angle) * 5,
          rock.y + Math.sin(angle) * 5,
          nextSize,
          rock.vx * 0.35 + Math.cos(angle) * speed,
          rock.vy * 0.35 + Math.sin(angle) * speed,
        ));
      }
    }

    function update(dt) {
      elapsed = Math.min(DURATION, elapsed + dt);
      fireWait = Math.max(0, fireWait - dt);
      ship.invulnerable = Math.max(0, ship.invulnerable - dt);

      if (held.left) ship.angle -= 3.8 * dt;
      if (held.right) ship.angle += 3.8 * dt;
      if (held.thrust) {
        ship.vx += Math.sin(ship.angle) * 105 * dt;
        ship.vy -= Math.cos(ship.angle) * 105 * dt;
      }
      const velocity = Math.hypot(ship.vx, ship.vy);
      if (velocity > 128) {
        ship.vx *= 128 / velocity;
        ship.vy *= 128 / velocity;
      }
      ship.x += ship.vx * dt;
      ship.y += ship.vy * dt;
      ship.vx *= Math.pow(0.984, dt * 60);
      ship.vy *= Math.pow(0.984, dt * 60);
      wrap(ship);

      if (held.fire) fire();
      for (const bullet of bullets) {
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        bullet.life -= dt;
        wrap(bullet);
      }
      bullets = bullets.filter((bullet) => bullet.life > 0);

      for (const rock of rocks) {
        rock.x += rock.vx * dt;
        rock.y += rock.vy * dt;
        rock.angle += rock.spin * dt;
        wrap(rock);
      }

      for (const bullet of bullets) {
        const rock = rocks.find((candidate) => {
          const dx = Math.abs(candidate.x - bullet.x);
          const dy = Math.abs(candidate.y - bullet.y);
          return Math.hypot(Math.min(dx, W - dx), Math.min(dy, H - dy)) < candidate.radius + 3;
        });
        if (rock) {
          bullet.life = 0;
          splitRock(rock);
        }
      }
      bullets = bullets.filter((bullet) => bullet.life > 0);

      if (ship.invulnerable <= 0) {
        const bodyRadius = ship.radius * (1 - perk.grace * 1.6);
        const collided = rocks.some((rock) => {
          const dx = Math.abs(rock.x - ship.x);
          const dy = Math.abs(rock.y - ship.y);
          return Math.hypot(Math.min(dx, W - dx), Math.min(dy, H - dy)) < rock.radius * 0.72 + bodyRadius;
        });
        if (collided) {
          hits += 1;
          lives -= 1;
          ship.x = W / 2;
          ship.y = H / 2;
          ship.vx = 0;
          ship.vy = 0;
          ship.invulnerable = 1.05 + perk.grace * 4;
          playSfx(opts, 'bad');
          haptic(20);
          if (lives <= 0) finishGame();
        }
      }

      spawnWait -= dt;
      if (spawnWait <= 0 && rocks.length < 10 && elapsed < DURATION - 3) {
        rocks.push(edgeRock(rng() < 0.24 ? 2 : 3));
        spawnWait = Math.max(1.6, 3.1 - elapsed / DURATION * 1.1) / speedScale;
      }
      if (elapsed >= DURATION) finishGame();
    }

    function drawRock(rock) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.angle);
      drawPaperPoly(ctx, rock.shape, rock.size === 1 ? PALETTE.kraft : '#b99b76', {
        lineWidth: 2,
        shadowOffsetY: 2,
        shadowBlur: 2,
      });
      ctx.beginPath();
      ctx.moveTo(-rock.radius * 0.34, -rock.radius * 0.16);
      ctx.lineTo(rock.radius * 0.08, -rock.radius * 0.37);
      ctx.lineTo(rock.radius * 0.34, -rock.radius * 0.02);
      ctx.strokeStyle = 'rgba(58,41,28,0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    function drawShip() {
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.angle);
      if (ship.invulnerable > 0 && Math.floor(elapsed * 12) % 2 === 0) ctx.globalAlpha = 0.48;
      if (held.thrust && gate.live) {
        const flame = 24 + Math.sin(elapsed * 42) * 3;
        drawPaperPoly(ctx, [[-5, 10], [0, flame], [5, 10]], PALETTE.accent, { lineWidth: 1.2, shadow: false });
      }
      drawPaperPoly(ctx, [[0, -17], [-12, 12], [0, 7], [12, 12]], PALETTE.paperLight, { lineWidth: 2.2, shadowOffsetY: 2, shadowBlur: 2 });
      drawPaperPoly(ctx, [[0, -11], [-3, 5], [0, 3], [3, 5]], PALETTE.teal, { lineWidth: 1, shadow: false });
      ctx.restore();
    }

    function draw() {
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(0, 0, W, H);
      for (const star of stars) {
        ctx.fillStyle = 'rgba(58,41,28,0.30)';
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      drawPaperRect(ctx, 9, 9, W - 18, H - 18, 'rgba(255,250,240,0.35)', {
        radius: 8, lineWidth: 1.5, shadow: false, stitch: true,
      });
      for (const rock of rocks) drawRock(rock);
      for (const bullet of bullets) {
        drawPaperPoly(ctx, [[bullet.x, bullet.y - 5], [bullet.x + 3, bullet.y], [bullet.x, bullet.y + 5], [bullet.x - 3, bullet.y]], PALETTE.accent, { lineWidth: 1, shadow: false });
      }
      if (lives > 0) drawShip();

      const perkTags = perkWords(isVi, { life: perk.life, slow: perk.slow < 0.999, grace: perk.grace > 0, gain: perk.gain > 1, luck: perk.luck > 0 });
      setHud([
        { label: isVi ? 'Mảnh vỡ' : 'Fragments', value: Math.floor(score), accent: true },
        { label: isVi ? 'Tim' : 'Lives', value: '♥'.repeat(Math.max(0, lives)), danger: lives <= 1 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.max(0, Math.ceil(DURATION - elapsed))} s` },
        ...(perkTags ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perkTags, highlight: true }] : []),
      ]);
      if (!gate.live && !finished) gate.draw(ctx, W, H);
      if (finished) drawPaperBanner(ctx, W, H, isVi ? 'Bão đã tan' : 'Storm cleared', `${Math.floor(score)} · ${isVi ? 'mảnh vỡ' : 'fragments'}`);
    }

    function loop(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      gate.update(dt);
      if (gate.live && !finished) update(dt);
      else if (!gate.live && !finished) {
        if (rocks.length === 0) spawnInitial();
      }
      draw();
      if (!finished) rafId = requestAnimationFrame(loop);
    }

    setHud([{ label: isVi ? 'Mảnh vỡ' : 'Fragments', value: 0 }, { label: isVi ? 'Giờ' : 'Time', value: `${DURATION} s` }]);
    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      clearHeld();
      ui.destroy();
    };
  },
};
