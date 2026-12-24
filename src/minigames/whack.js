// Đập Yêu Tinh Hang Đá / Cavern Gob-Whack
// Original papercraft arcade minigame for lotr-jumanji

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
  vi: 'Chạm vào yêu tinh để đập',
  en: 'Tap the goblins to whack them',
};

const LOGICAL_W = 480;
const LOGICAL_H = 400;
const GAME_DURATION = 28;

export default {
  id: 'whack',
  category: 'action',
  roles: ['trap', 'trial', 'peril'],
  title: {
    vi: 'Đập Yêu Tinh Hang Đá',
    en: 'Cavern Gob-Whack',
  },
  subtitle: {
    vi: 'Đập yêu tinh, tránh Elf Đèn Lồng',
    en: 'Whack goblins, spare the Lantern-Elves',
  },
  controls: {
    vi: 'Bấm cửa sập hoặc phím 1–9',
    en: 'Click a trapdoor or press 1–9',
  },
  controlsTouch: CONTROLS_TOUCH,
  credit: 'Original papercraft arcade minigame for lotr-jumanji',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'hard' ? 'hard' : opts.difficulty === 'easy' ? 'easy' : 'normal';
    const rng = makeRng(opts.seed ?? 404);

    // Score that counts as ratio 1.0 (a flawless run scores ~1300 because of the
    // combo bonus, so the old 220 was reached after ~12 clean hits).
    const targetScore = 1000;
    const baseStayTime = difficulty === 'hard' ? 0.85 : difficulty === 'easy' ? 1.25 : 1.0;

    // Tier cut-offs (normal) in score/1000. Krillion also needs a long combo and
    // at most one lantern-elf hit, so button-mashing cannot reach it.
    // Easy/hard bend each cut-off by an exponent.
    const TIER_G = difficulty === 'hard' ? 0.8 : difficulty === 'easy' ? 1.25 : 1;
    const TIER_TH = [0.10, 0.25, 0.44, 0.70].map((t) => Math.pow(t, TIER_G));
    const tierOf = (ratio, krillionOk) => {
      const r = Number.isFinite(ratio) ? ratio : 0;
      if (r < TIER_TH[0]) return 'miss';
      if (r < TIER_TH[1]) return 'schooler';
      if (r < TIER_TH[2]) return 'rare';
      if (r < TIER_TH[3] || !krillionOk) return 'deep';
      return 'krillion';
    };
    const baseSpawnGap = difficulty === 'hard' ? 0.42 : difficulty === 'easy' ? 0.66 : 0.54;
    const maxConcurrent = difficulty === 'hard' ? 4 : difficulty === 'easy' ? 2 : 3;

    let started = false;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    let timeLeft = GAME_DURATION;
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let goblinsHit = 0;
    let elvesHit = 0;
    let spawnTimer = 0.35;

    // 3x3 cardboard trapdoor grid
    const holes = [];
    const cols = 3;
    const rows = 3;
    const cellW = 132;
    const cellH = 104;
    const gridX0 = (LOGICAL_W - cellW * cols) / 2;
    const gridY0 = 56;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        holes.push({
          idx: r * 3 + c,
          keyNum: r * 3 + c + 1,
          cx: gridX0 + c * cellW + cellW / 2,
          cy: gridY0 + r * cellH + cellH / 2 + 12,
          w: 98,
          h: 36,
          occupant: null, // null | 'goblin' | 'goldGoblin' | 'elf'
          timer: 0,
          maxTimer: 1,
          pop: 0, // 0..1 spring height
          bonkTimer: 0,
          whackFlash: 0,
        });
      }
    }

    const popups = [];
    const particles = [];

    const spawnParticles = (x, y, color, count = 8) => {
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const spd = 45 + rng() * 115;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 25,
          size: 3 + rng() * 4,
          rot: rng() * Math.PI,
          color,
          life: 0.4 + rng() * 0.2,
          maxLife: 0.6,
        });
      }
    };

    const addPopup = (x, y, text, color) => {
      popups.push({ x, y, text, color, life: 0.72, maxLife: 0.72 });
    };

    const whackHole = (idx) => {
      if (finished) return;
      if (!started) started = true;
      const h = holes[idx];
      if (!h) return;
      h.whackFlash = 0.22;

      if (!h.occupant || h.bonkTimer > 0) {
        combo = 0;
        playSfx(opts, 'tick');
        return;
      }

      if (h.occupant === 'elf') {
        score = Math.max(0, score - 15);
        combo = 0;
        elvesHit += 1;
        haptic(20);
        h.bonkTimer = 0.35;
        addPopup(h.cx, h.cy - 44, isVi ? '−15 TIÊN!' : '−15 ELF!', PALETTE.danger);
        spawnParticles(h.cx, h.cy - 28, PALETTE.teal, 10);
        playSfx(opts, 'bad');
      } else {
        const isGold = h.occupant === 'goldGoblin';
        combo += 1;
        if (combo > maxCombo) maxCombo = combo;
        const basePts = isGold ? 25 : 10;
        const comboBonus = Math.min(20, (combo - 1) * 2);
        const gained = basePts + comboBonus;
        score += gained;
        goblinsHit += 1;
        h.bonkTimer = 0.28;
        addPopup(h.cx, h.cy - 44, `+${gained}${combo >= 3 ? ` (${combo}x)` : ''}`, isGold ? PALETTE.gold : PALETTE.moss);
        spawnParticles(h.cx, h.cy - 28, isGold ? PALETTE.gold : PALETTE.accent, 10);
        playSfx(opts, isGold || combo >= 5 ? 'great' : 'good');
      }
    };

    const ui = setupCanvas(container, LOGICAL_W, LOGICAL_H, {
      touchHint: '',
    });
    const { ctx, canvas, setHud, signal } = ui;
    const bgPat = createPaperPattern(ctx, '#e9dcc6');

    const finishGame = () => {
      if (finished) return;
      finished = true;

      const ratio = Math.min(1, Math.max(0, score / targetScore));
      const tier = tierOf(ratio, maxCombo >= 12 && elvesHit <= 1);

      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');

      const summary = isVi
        ? `Đập ${goblinsHit} yêu tinh, đập nhầm ${elvesHit} tiên. ${score} điểm.`
        : `Whacked ${goblinsHit} goblins, ${elvesHit} elves by mistake. ${score} pts.`;

      finishTimer = setTimeout(() => {
        if (!doneCalled) {
          doneCalled = true;
          opts.done?.({ tier, score, summary });
        }
      }, 650);
    };

    // pointerdown on the canvas, one hit per finger (multi-touch friendly, no hover needed).
    attachPointerControls(canvas, {
      signal,
      width: LOGICAL_W,
      height: LOGICAL_H,
      capture: false,
      onDown: (p) => {
        if (finished) return;
        if (!started) {
          started = true;
          return;
        }
        let bestIdx = -1;
        let bestDist = 66;
        for (const h of holes) {
          const d = Math.hypot(p.x - h.cx, p.y - (h.cy - 14));
          if (d < bestDist) {
            bestDist = d;
            bestIdx = h.idx;
          }
        }
        if (bestIdx !== -1) whackHole(bestIdx);
      },
    });

    window.addEventListener('keydown', (e) => {
      if (finished) return;
      if (e.code === 'Space' && !started) {
        e.preventDefault();
        started = true;
        return;
      }
      const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (m) {
        e.preventDefault();
        whackHole(Number(m[1]) - 1);
      }
    }, { signal });

    const updateHud = () => {
      setHud([
        { label: isVi ? 'Điểm' : 'Score', value: score, accent: true },
        { label: 'Combo', value: `${combo}x`, highlight: combo >= 3 },
        { label: isVi ? 'Yêu tinh' : 'Goblins', value: goblinsHit },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 6 },
      ]);
    };

    const drawCharacter = (h) => {
      if (!h.occupant || h.pop <= 0.02) return;
      const lift = h.pop * 38;
      const cx = h.cx;
      const baseY = h.cy - 4;
      const headY = baseY - lift;

      ctx.save();
      // Clip to above trapdoor rim so characters emerge from inside
      ctx.beginPath();
      ctx.rect(cx - 56, baseY - 68, 112, 72);
      ctx.clip();

      if (h.occupant === 'elf') {
        // Friendly paper lantern-elf (teal cloak + golden halo + glowing lantern)
        drawPaperPoly(ctx, [
          [cx - 18, baseY + 8], [cx - 12, headY + 6], [cx + 12, headY + 6], [cx + 18, baseY + 8],
        ], PALETTE.teal, { lineWidth: 1.5, shadow: false });
        // Head
        drawPaperRect(ctx, cx - 12, headY - 12, 24, 22, PALETTE.paperLight, {
          radius: 9, lineWidth: 1.5, shadow: false,
        });
        // Elf pointy hat / halo
        drawPaperPoly(ctx, [
          [cx - 14, headY - 10], [cx, headY - 24], [cx + 14, headY - 10],
        ], PALETTE.gold, { lineWidth: 1.4, shadow: false });
        // Warm lantern held to the side
        ctx.fillStyle = PALETTE.gold;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx + 17, headY + 4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Gentle eyes
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(cx - 6, headY - 3, 3, 3);
        ctx.fillRect(cx + 3, headY - 3, 3, 3);
      } else {
        const isGold = h.occupant === 'goldGoblin';
        const bodyCol = isGold ? PALETTE.gold : PALETTE.accent;
        // Pointy cardboard goblin ears
        drawPaperPoly(ctx, [
          [cx - 14, headY - 2], [cx - 28, headY - 10], [cx - 14, headY + 6],
        ], bodyCol, { lineWidth: 1.4, shadow: false });
        drawPaperPoly(ctx, [
          [cx + 14, headY - 2], [cx + 28, headY - 10], [cx + 14, headY + 6],
        ], bodyCol, { lineWidth: 1.4, shadow: false });

        // Goblin torso & head
        drawPaperRect(ctx, cx - 17, headY - 13, 34, 42, bodyCol, {
          radius: 7, lineWidth: 1.6, shadow: false,
        });
        // Mischievous eyes
        ctx.fillStyle = PALETTE.paperLight;
        ctx.fillRect(cx - 9, headY - 4, 6, 5);
        ctx.fillRect(cx + 3, headY - 4, 6, 5);
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(cx - 7, headY - 3, 3, 3);
        ctx.fillRect(cx + 5, headY - 3, 3, 3);
        // Jagged grin
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - 8, headY + 7);
        ctx.lineTo(cx - 3, headY + 10);
        ctx.lineTo(cx, headY + 6);
        ctx.lineTo(cx + 3, headY + 10);
        ctx.lineTo(cx + 8, headY + 7);
        ctx.stroke();

        if (isGold) {
          drawPaperPoly(ctx, [
            [cx - 10, headY - 13], [cx - 7, headY - 22], [cx, headY - 16], [cx + 7, headY - 22], [cx + 10, headY - 13],
          ], PALETTE.paperLight, { lineWidth: 1.3, shadow: false });
        }
      }

      if (h.bonkTimer > 0) {
        // Dizzy paper stars
        ctx.fillStyle = PALETTE.gold;
        ctx.font = "700 14px 'Noto Serif Paper', Georgia, serif";
        ctx.textAlign = 'center';
        ctx.fillText('★ ★', cx, headY - 18);
      }

      ctx.restore();
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (started && !finished) {
        timeLeft = Math.max(0, timeLeft - dt);
        if (timeLeft <= 0) finishGame();

        const progress = 1 - timeLeft / GAME_DURATION;
        const speedMult = 1 + progress * 0.42;

        // Spawn occupants
        spawnTimer -= dt;
        const activeCount = holes.filter((h) => h.occupant !== null).length;
        if (spawnTimer <= 0 && activeCount < maxConcurrent) {
          const free = holes.filter((h) => h.occupant === null);
          if (free.length > 0) {
            const pick = free[Math.floor(rng() * free.length)];
            const roll = rng();
            pick.occupant = roll < 0.24 ? 'elf' : roll < 0.34 ? 'goldGoblin' : 'goblin';
            pick.maxTimer = (baseStayTime / speedMult) * (pick.occupant === 'goldGoblin' ? 0.78 : 1);
            pick.timer = pick.maxTimer;
            pick.pop = 0;
            pick.bonkTimer = 0;
          }
          spawnTimer = (baseSpawnGap / speedMult) * (0.75 + rng() * 0.5);
        }

        // Update holes
        for (const h of holes) {
          if (h.whackFlash > 0) h.whackFlash = Math.max(0, h.whackFlash - dt);
          if (!h.occupant) continue;

          if (h.bonkTimer > 0) {
            h.bonkTimer -= dt;
            h.pop = Math.max(0, h.pop - dt * 5.5);
            if (h.bonkTimer <= 0) {
              h.occupant = null;
              h.pop = 0;
            }
          } else {
            h.timer -= dt;
            const targetPop = h.timer > 0.16 ? 1 : 0;
            h.pop += (targetPop - h.pop) * Math.min(1, dt * 14);
            if (h.timer <= 0) {
              h.occupant = null;
              h.pop = 0;
            }
          }
        }
      }

      // Particles & popups
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 200 * dt;
        p.rot += 5 * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.y -= 30 * dt;
        p.life -= dt;
        if (p.life <= 0) popups.splice(i, 1);
      }

      // --- RENDER ---
      ctx.fillStyle = bgPat;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Cavern paper stalactites along top
      drawPaperPoly(ctx, [
        [0, 0], [LOGICAL_W, 0], [LOGICAL_W, 24], [430, 38], [380, 18], [320, 34],
        [260, 16], [200, 36], [135, 18], [72, 35], [22, 20], [0, 30],
      ], PALETTE.kraft, { lineWidth: 1.6, shadowOffsetX: 0, shadowOffsetY: 3, shadowBlur: 4 });

      // 3x3 trapdoors
      for (const h of holes) {
        // Dark cavern recess
        drawPaperRect(ctx, h.cx - h.w / 2, h.cy - h.h / 2, h.w, h.h, '#4a382b', {
          radius: 8, lineWidth: 1.8, shadow: false,
        });

        // Popping character
        drawCharacter(h);

        // Hinged cardboard trapdoor lip in front
        drawPaperRect(ctx, h.cx - h.w / 2 - 4, h.cy + 2, h.w + 8, 18, h.whackFlash > 0 ? PALETTE.gold : PALETTE.kraft, {
          radius: 4, lineWidth: 1.6, stitch: true, shadowOffsetX: 2, shadowOffsetY: 3, shadowBlur: 4,
        });

        // Keycap badge (1-9): keyboard only
        if (ui.isTouch) continue;
        ctx.save();
        ctx.fillStyle = PALETTE.ink;
        ctx.font = `700 ${ui.fs(11)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(h.keyNum), h.cx, h.cy + 11);
        ctx.restore();
      }

      // Particles
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8);
        ctx.restore();
      }

      // Floating score popups
      for (const p of popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = PALETTE.paperLight;
        ctx.lineWidth = 3;
        ctx.font = `700 ${ui.fs(14)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      if (!started && !finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          ui.isTouch ? (isVi ? 'Chạm để bắt đầu' : 'Tap to start') : (isVi ? 'Chạm hoặc nhấn 1–9 để bắt đầu' : 'Tap or press 1–9 to start'),
          isVi ? 'Yêu tinh +10 · Elf Đèn Lồng −15' : 'Goblin +10 · Lantern-Elf −15'
        );
      } else if (finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          isVi ? 'Hết giờ!' : 'Time\'s up!',
          isVi ? `Điểm: ${score} · Yêu tinh: ${goblinsHit}` : `Score: ${score} · Goblins: ${goblinsHit}`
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
