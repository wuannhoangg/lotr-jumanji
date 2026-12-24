// Vượt Thác Sông Dữ / Raging River Rapids
// Original papercraft river-runner minigame for lotr-jumanji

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
  vi: 'Kéo ngang để chuyển làn',
  en: 'Drag sideways to change lane',
};

const LOGICAL_W = 480;
const LOGICAL_H = 400;
const GAME_DURATION = 30;
const BANK_W = 84;
const RIVER_W = LOGICAL_W - BANK_W * 2;
const LANE_W = RIVER_W / 3;
const LANE_CENTERS = [
  BANK_W + LANE_W * 0.5,
  BANK_W + LANE_W * 1.5,
  BANK_W + LANE_W * 2.5,
];
const BOAT_Y = 316;

export default {
  id: 'raft',
  category: 'action',
  roles: ['peril', 'trial', 'boon'],
  title: {
    vi: 'Vượt Thác Sông Dữ',
    en: 'Raging River Rapids',
  },
  subtitle: {
    vi: 'Né đá và xoáy nước, nhặt lá vàng',
    en: 'Dodge rocks and whirlpools, grab golden leaves',
  },
  controls: {
    vi: 'Trái/Phải hoặc A/D: chuyển làn',
    en: 'Left/Right or A/D: change lane',
  },
  controlsTouch: CONTROLS_TOUCH,
  credit: 'Original papercraft river-runner minigame for lotr-jumanji',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'hard' ? 'hard' : opts.difficulty === 'easy' ? 'easy' : 'normal';
    const rng = makeRng(opts.seed ?? 505);

    const baseScroll = difficulty === 'hard' ? 262 : difficulty === 'easy' ? 185 : 235;
    const baseSpawnGap = difficulty === 'hard' ? 0.5 : difficulty === 'easy' ? 0.8 : 0.58;
    const twoHazardChance = difficulty === 'hard' ? 0.7 : difficulty === 'easy' ? 0.4 : 0.64;

    // Tier cut-offs (normal). Dodging alone gives free points, so the ratio is
    // dominated by the share of leaves actually grabbed and by hull hearts left;
    // krillion needs an unhit run (3 hearts) with ~all leaves taken.
    // Easy/hard bend each cut-off by an exponent.
    const TIER_G = difficulty === 'hard' ? 0.8 : difficulty === 'easy' ? 1.25 : 1;
    const TIER_TH = [0.66, 0.80, 0.90, 0.97].map((t) => Math.pow(t, TIER_G));
    const tierOf = (ratio, krillionOk) => {
      const r = Number.isFinite(ratio) ? ratio : 0;
      if (r < TIER_TH[0]) return 'miss';
      if (r < TIER_TH[1]) return 'schooler';
      if (r < TIER_TH[2]) return 'rare';
      if (r < TIER_TH[3] || !krillionOk) return 'deep';
      return 'krillion';
    };
    let leavesSpawned = 0;

    let started = false;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    let timeLeft = GAME_DURATION;
    let elapsed = 0;
    let hearts = 3;
    let leaves = 0;
    let score = 0;
    let invulnTimer = 0;
    let scrollOffset = 0;
    let spawnTimer = 0.55;

    let targetLane = 1;
    let boatX = LANE_CENTERS[1];
    let boatTilt = 0;

    // Objects: { lane, x, y, kind: 'rock' | 'whirlpool' | 'leaf', rot, collected }
    const items = [];
    const ripples = [];
    const particles = [];

    // Pre-generate decorative riverbank pine trees
    const bankTrees = [];
    for (let i = 0; i < 12; i++) {
      bankTrees.push({
        side: i % 2 === 0 ? 'left' : 'right',
        x: i % 2 === 0 ? 18 + rng() * (BANK_W - 42) : LOGICAL_W - BANK_W + 18 + rng() * (BANK_W - 42),
        y: (i / 12) * (LOGICAL_H + 60),
        scale: 0.8 + rng() * 0.45,
      });
    }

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
          life: 0.45 + rng() * 0.2,
          maxLife: 0.65,
        });
      }
    };

    const steer = (dir) => {
      if (finished) return;
      if (!started) started = true;
      const next = Math.max(0, Math.min(2, targetLane + dir));
      if (next !== targetLane) {
        targetLane = next;
        boatTilt = dir * 0.28;
        playSfx(opts, 'tick');
      }
    };

    const ui = setupCanvas(container, LOGICAL_W, LOGICAL_H, {
      touchHint: '',
      touchButtons: [
        {
          side: 'left',
          dir: 'left',
          label: isVi ? '◀ TRÁI' : '◀ LEFT',
          ariaLabel: isVi ? 'Lái trái' : 'Steer Left',
          wide: true,
          onDown: () => steer(-1),
        },
        {
          side: 'right',
          dir: 'right',
          label: isVi ? 'PHẢI ▶' : 'RIGHT ▶',
          ariaLabel: isVi ? 'Lái phải' : 'Steer Right',
          wide: true,
          onDown: () => steer(1),
        },
      ],
    });

    const { ctx, canvas, setHud, signal } = ui;
    const bankPat = createPaperPattern(ctx, '#e2d3b5');

    const finishGame = (survived) => {
      if (finished) return;
      finished = true;

      const survRatio = elapsed / GAME_DURATION;
      // Leaves still upstream of the boat when the run ends do not count against the player.
      const unreached = items.filter((it) => it.kind === 'leaf' && !it.collected && it.y < BOAT_Y - 26).length;
      const leafPool = Math.max(8, leavesSpawned - unreached);
      const leafRatio = Math.min(1, leaves / leafPool);
      const heartRatio = Math.max(0, hearts) / 3;
      const ratio = Math.min(1, survRatio * 0.2 + leafRatio * 0.5 + heartRatio * 0.3);
      const tier = tierOf(ratio, survived && hearts >= 3);
      const finalScore = Math.round(elapsed * 8) + leaves * 25 + hearts * 50 + (survived ? 60 : 0);

      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');

      const summary = isVi
        ? (survived
          ? `Qua thác rồi! ${leaves} lá vàng, còn ${hearts}/3 tim.`
          : `Giữ được thuyền ${Math.round(elapsed)}/${GAME_DURATION} giây, ${leaves} lá vàng.`)
        : (survived
          ? `Rapids cleared! ${leaves} golden leaves, ${hearts}/3 hearts left.`
          : `Lasted ${Math.round(elapsed)}/${GAME_DURATION} s, ${leaves} golden leaves.`);

      finishTimer = setTimeout(() => {
        if (!doneCalled) {
          doneCalled = true;
          opts.done?.({ tier, score: finalScore, summary });
        }
      }, 650);
    };

    window.addEventListener('keydown', (e) => {
      if (finished) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        steer(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        steer(1);
      } else if (e.code === 'Space' && !started) {
        e.preventDefault();
        started = true;
      }
    }, { signal });

    const goToLaneAt = (lx) => {
      if (lx < BANK_W + LANE_W) {
        if (targetLane !== 0) { boatTilt = -0.26; targetLane = 0; playSfx(opts, 'tick'); }
      } else if (lx > BANK_W + LANE_W * 2) {
        if (targetLane !== 2) { boatTilt = 0.26; targetLane = 2; playSfx(opts, 'tick'); }
      } else {
        if (targetLane !== 1) { boatTilt = targetLane < 1 ? 0.24 : -0.24; targetLane = 1; playSfx(opts, 'tick'); }
      }
    };

    // Tap a lane to jump there; keep the finger down and slide to follow it lane by lane.
    let laneId = null;
    const endLane = (p) => { if (p.id === laneId) laneId = null; };
    attachPointerControls(canvas, {
      signal,
      width: LOGICAL_W,
      height: LOGICAL_H,
      onDown: (p) => {
        if (finished || laneId !== null) return;
        if (!started) {
          started = true;
          goToLaneAt(p.x);
          return;
        }
        laneId = p.id;
        goToLaneAt(p.x);
      },
      onMove: (p) => {
        if (finished || p.id !== laneId) return;
        goToLaneAt(p.x);
      },
      onUp: endLane,
      onCancel: endLane,
    });

    const updateHud = () => {
      setHud([
        { label: isVi ? 'Lá vàng' : 'Leaves', value: leaves, highlight: true },
        { label: isVi ? 'Điểm' : 'Score', value: Math.round(elapsed * 8) + leaves * 25, accent: true },
        { label: isVi ? 'Thuyền' : 'Hull', value: '♥'.repeat(Math.max(0, hearts)) || '0', danger: hearts <= 1 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 5 },
      ]);
    };

    const spawnRow = () => {
      // Choose 1 or 2 hazard lanes (never all 3 so a passable lane is guaranteed!)
      const lanes = [0, 1, 2];
      // Fisher-Yates shuffle with seeded rng
      for (let i = lanes.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
      }

      const hazardCount = rng() < twoHazardChance ? 2 : 1;
      for (let i = 0; i < hazardCount; i++) {
        const lane = lanes[i];
        items.push({
          lane,
          x: LANE_CENTERS[lane],
          y: -36,
          kind: rng() < 0.58 ? 'rock' : 'whirlpool',
          rot: rng() * Math.PI * 2,
          collected: false,
        });
      }

      // Place a golden leaf in the safe lane frequently
      if (rng() < 0.68) {
        leavesSpawned += 1;
        const safeLane = lanes[hazardCount];
        items.push({
          lane: safeLane,
          x: LANE_CENTERS[safeLane],
          y: -36,
          kind: 'leaf',
          rot: rng() * Math.PI * 2,
          collected: false,
        });
      }
    };

    const drawBoat = () => {
      if (invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 0) return;
      ctx.save();
      ctx.translate(boatX, BOAT_Y);
      ctx.rotate(boatTilt);

      // Folded origami paper boat
      drawPaperPoly(ctx, [
        [0, -24], [17, 6], [11, 22], [-11, 22], [-17, 6],
      ], PALETTE.paperLight, {
        lineWidth: 2,
        crease: [[0, -24], [0, 22]],
        shadowOffsetX: 3,
        shadowOffsetY: 4,
      });
      // Center folded sail ridge
      drawPaperPoly(ctx, [
        [0, -14], [10, 6], [0, 12], [-10, 6],
      ], PALETTE.kraft, { lineWidth: 1.3, shadow: false });
      ctx.restore();
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const speed = baseScroll * (1 + (elapsed / GAME_DURATION) * 0.35);

      if (started && !finished) {
        elapsed = Math.min(GAME_DURATION, elapsed + dt);
        timeLeft = Math.max(0, GAME_DURATION - elapsed);
        if (timeLeft <= 0) finishGame(true);

        if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);

        scrollOffset = (scrollOffset + speed * dt) % 48;

        // Smooth lane steering
        const goalX = LANE_CENTERS[targetLane];
        boatX += (goalX - boatX) * Math.min(1, dt * 15);
        boatTilt *= Math.pow(0.04, dt);

        // Wake ripples
        if (rng() < dt * 14) {
          ripples.push({ x: boatX + (rng() - 0.5) * 14, y: BOAT_Y + 20, r: 3, life: 0.45 });
        }

        // Riverbank trees scroll
        for (const tr of bankTrees) {
          tr.y += speed * dt * 0.85;
          if (tr.y > LOGICAL_H + 34) {
            tr.y = -34;
          }
        }

        // Spawn obstacles & golden leaves
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnRow();
          const ramp = 1 + (elapsed / GAME_DURATION) * 0.28;
          spawnTimer = (baseSpawnGap / ramp) * (0.85 + rng() * 0.3);
        }

        // Update items & collisions
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += speed * dt;
          if (it.kind === 'whirlpool') it.rot += 4.2 * dt;
          if (it.kind === 'leaf') it.rot += 2.2 * dt;

          if (!it.collected && Math.abs(it.y - BOAT_Y) < 26 && Math.abs(it.x - boatX) < 28) {
            if (it.kind === 'leaf') {
              it.collected = true;
              leaves += 1;
              score += 25;
              spawnBurst(it.x, it.y, PALETTE.gold, 8);
              playSfx(opts, 'good');
              items.splice(i, 1);
              continue;
            } else if (invulnTimer <= 0) {
              it.collected = true;
              hearts -= 1;
              invulnTimer = 1.25;
              haptic(20);
              spawnBurst(boatX, BOAT_Y, PALETTE.accent, 12);
              playSfx(opts, 'bad');
              if (hearts <= 0) {
                finishGame(false);
              }
            }
          }

          if (it.y > LOGICAL_H + 40) {
            items.splice(i, 1);
          }
        }
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.y += speed * dt * 0.55;
        rp.r += 16 * dt;
        rp.life -= dt;
        if (rp.life <= 0) ripples.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += 5 * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      // --- RENDER ---
      // River parchment-teal water
      ctx.fillStyle = '#d7e5e4';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Rushing white-water foam streaks
      ctx.save();
      ctx.strokeStyle = 'rgba(255,250,240,0.68)';
      ctx.lineWidth = 2;
      for (let lane = 0; lane < 3; lane++) {
        const cx = LANE_CENTERS[lane];
        for (let y = -48 + scrollOffset; y < LOGICAL_H + 48; y += 48) {
          ctx.beginPath();
          ctx.moveTo(cx - 18, y);
          ctx.lineTo(cx - 18, y + 18);
          ctx.moveTo(cx + 16, y + 20);
          ctx.lineTo(cx + 16, y + 34);
          ctx.stroke();
        }
      }
      // Subtle dashed lane dividers
      ctx.strokeStyle = 'rgba(47,93,110,0.25)';
      ctx.setLineDash([8, 8]);
      for (let d = 1; d <= 2; d++) {
        const dx = BANK_W + LANE_W * d;
        ctx.beginPath();
        ctx.moveTo(dx, 0);
        ctx.lineTo(dx, LOGICAL_H);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      // Left & right parchment riverbanks
      drawPaperRect(ctx, -4, -4, BANK_W + 4, LOGICAL_H + 8, bankPat, {
        radius: 0, lineWidth: 2, shadowOffsetX: 3, shadowOffsetY: 0, shadowBlur: 5,
      });
      drawPaperRect(ctx, LOGICAL_W - BANK_W, -4, BANK_W + 4, LOGICAL_H + 8, bankPat, {
        radius: 0, lineWidth: 2, shadowOffsetX: -3, shadowOffsetY: 0, shadowBlur: 5,
      });

      // Papercraft pines on banks
      for (const tr of bankTrees) {
        const s = tr.scale;
        drawPaperPoly(ctx, [
          [tr.x, tr.y - 16 * s], [tr.x + 13 * s, tr.y + 10 * s], [tr.x - 13 * s, tr.y + 10 * s],
        ], PALETTE.moss, { lineWidth: 1.4, shadowOffsetX: 2, shadowOffsetY: 2.5, shadowBlur: 3 });
      }

      // Boat wake ripples
      for (const rp of ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.life / 0.45) * 0.55;
        ctx.strokeStyle = PALETTE.paperLight;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Obstacles & Golden Leaves
      for (const it of items) {
        if (it.kind === 'rock') {
          drawPaperPoly(ctx, [
            [it.x - 22, it.y + 10], [it.x - 16, it.y - 12], [it.x + 4, it.y - 18],
            [it.x + 22, it.y - 4], [it.x + 16, it.y + 14], [it.x - 8, it.y + 16],
          ], '#78685a', {
            lineWidth: 1.8,
            crease: [[it.x - 10, it.y - 8], [it.x + 12, it.y + 8]],
            shadowOffsetX: 2.5,
            shadowOffsetY: 3.5,
          });
        } else if (it.kind === 'whirlpool') {
          ctx.save();
          ctx.translate(it.x, it.y);
          ctx.rotate(it.rot);
          ctx.strokeStyle = PALETTE.teal;
          ctx.lineWidth = 2.4;
          for (let arm = 0; arm < 3; arm++) {
            ctx.rotate((Math.PI * 2) / 3);
            ctx.beginPath();
            ctx.arc(6, 0, 14, 0, Math.PI * 1.15);
            ctx.stroke();
          }
          ctx.fillStyle = PALETTE.ink;
          ctx.beginPath();
          ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (it.kind === 'leaf') {
          ctx.save();
          ctx.translate(it.x, it.y);
          ctx.rotate(it.rot);
          drawPaperPoly(ctx, [
            [0, -14], [10, -2], [6, 12], [0, 8], [-6, 12], [-10, -2],
          ], PALETTE.gold, { lineWidth: 1.5, crease: [[0, -14], [0, 8]], shadowOffsetX: 2, shadowOffsetY: 2 });
          ctx.restore();
        }
      }

      // Folded-paper boat
      drawBoat();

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
          isVi ? 'Chạm để bắt đầu' : 'Tap to start',
          isVi ? '30 giây' : '30 s'
        );
      } else if (finished) {
        const survived = hearts > 0 && elapsed >= GAME_DURATION - 0.1;
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          isVi ? (survived ? 'Qua thác rồi!' : 'Thuyền hỏng rồi!') : (survived ? 'Rapids Conquered!' : 'Hull Breached!'),
          isVi ? `Lá vàng: ${leaves} · Sống sót ${Math.round(elapsed)} s` : `Leaves: ${leaves} · Survived ${Math.round(elapsed)} s`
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
