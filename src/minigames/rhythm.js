// Nhịp Búa Rèn Giấy / Forge Rhythm Hammer
// Adapted from ctbot000/rhythm-game (MIT License)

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
  isTouchDevice,
} from './paper_canvas.js';

const CONTROLS_TOUCH = {
  vi: 'Chạm làn hoặc nút 1–4 khi nốt tới vạch',
  en: 'Tap the lane or button 1–4 as the note hits the line',
};

const LOGICAL_W = 480;
const LOGICAL_H = 400;
const SONG_DURATION = 30;
const JUDGE_Y = 332;
const LANE_W = 86;
const LANE_X0 = (LOGICAL_W - LANE_W * 4) / 2;

const LANE_LABELS = ['D', 'F', 'J', 'K'];
const LANE_COLORS = [PALETTE.accent, PALETTE.gold, PALETTE.teal, PALETTE.moss];
const LANE_FREQS = [293.66, 349.23, 440.0, 523.25]; // D minor pentatonic forge chime
const LANE_KEYS = [
  { codes: ['KeyD', 'ArrowLeft'], keys: ['d', 'arrowleft'] },
  { codes: ['KeyF', 'ArrowDown'], keys: ['f', 'arrowdown'] },
  { codes: ['KeyJ', 'ArrowUp'], keys: ['j', 'arrowup'] },
  { codes: ['KeyK', 'ArrowRight'], keys: ['k', 'arrowright'] },
];

const PERFECT_WIN = 0.075;
const GOOD_WIN = 0.155;
const MISS_WIN = 0.18;

export default {
  id: 'rhythm',
  category: 'action',
  roles: ['trial', 'boon'],
  title: {
    vi: 'Nhịp Búa Rèn Giấy',
    en: 'Forge Rhythm Hammer',
  },
  subtitle: {
    vi: 'Gõ đúng nhịp trong 30 giây',
    en: 'Hit the beat for 30 s',
  },
  controls: {
    vi: 'D / F / J / K hoặc chạm đe',
    en: 'D / F / J / K or tap the anvils',
  },
  controlsTouch: CONTROLS_TOUCH,
  credit: 'Adapted from ctbot000/rhythm-game (MIT)',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'hard' ? 'hard' : opts.difficulty === 'easy' ? 'easy' : 'normal';
    const rng = makeRng(opts.seed ?? 303);
    const JUDGE = isVi
      ? { perfect: 'HOÀN HẢO!', good: 'TỐT', miss: 'TRƯỢT' }
      : { perfect: 'PERFECT!', good: 'GOOD', miss: 'MISS' };

    const bpm = difficulty === 'hard' ? 128 : difficulty === 'easy' ? 100 : 114;
    const secPerBeat = 60 / bpm;

    // Tier cut-offs on weighted accuracy (normal). Krillion also needs a near
    // unbroken chain, so it cannot come from scattered lucky hits.
    // Easy/hard bend each cut-off by an exponent.
    const TIER_G = difficulty === 'hard' ? 0.8 : difficulty === 'easy' ? 1.25 : 1;
    const TIER_TH = [0.58, 0.69, 0.78, 0.87].map((t) => Math.pow(t, TIER_G));
    const tierOf = (ratio, krillionOk) => {
      const r = Number.isFinite(ratio) ? ratio : 0;
      if (r < TIER_TH[0]) return 'miss';
      if (r < TIER_TH[1]) return 'schooler';
      if (r < TIER_TH[2]) return 'rare';
      if (r < TIER_TH[3] || !krillionOk) return 'deep';
      return 'krillion';
    };
    const travelTime = difficulty === 'hard' ? 1.25 : difficulty === 'easy' ? 1.65 : 1.45;

    // Generate deterministic 30s musical forge chart from seed
    const notes = [];
    const buildChart = () => {
      const startBeat = 3;
      const endTime = SONG_DURATION - 1.4;
      let beat = startBeat;
      let prevLane = Math.floor(rng() * 4);

      while (true) {
        const t = beat * secPerBeat;
        if (t > endTime) break;

        const barPos = beat % 4;
        const stepChance =
          barPos === 0 ? 0.96 : barPos === 2 ? 0.88 : difficulty === 'easy' ? 0.45 : 0.72;

        if (rng() < stepChance) {
          // Pick a musical adjacent or leaping lane
          let lane = (prevLane + (rng() < 0.65 ? (rng() < 0.5 ? 1 : 3) : 2)) % 4;
          if (rng() < 0.16) lane = prevLane;
          prevLane = lane;
          notes.push({ t, lane, state: 'idle' });

          // Occasional chord double-hit on downbeats for normal/hard
          if (difficulty !== 'easy' && barPos === 0 && rng() < (difficulty === 'hard' ? 0.36 : 0.18)) {
            const lane2 = (lane + 2) % 4;
            notes.push({ t, lane: lane2, state: 'idle' });
          }
        }

        // Occasional eighth-note syncopation on hard/normal
        if (difficulty !== 'easy' && rng() < (difficulty === 'hard' ? 0.34 : 0.14)) {
          const tHalf = (beat + 0.5) * secPerBeat;
          if (tHalf <= endTime) {
            const laneH = (prevLane + 1) % 4;
            prevLane = laneH;
            notes.push({ t: tHalf, lane: laneH, state: 'idle' });
          }
        }

        beat += 1;
      }

      notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
    };
    buildChart();

    // Safe WebAudio procedural beat/anvil synth (uses opts.music._fx/_blip when available, or own AudioContext)
    let ownAudioCtx = null;
    const ensureAudio = () => {
      if (opts.sound === false) return null;
      if (ownAudioCtx) {
        if (ownAudioCtx.state === 'suspended') {
          ownAudioCtx.resume().catch(() => {});
        }
        return ownAudioCtx;
      }
      try {
        const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (Ctx) {
          ownAudioCtx = new Ctx({ latencyHint: 'interactive' });
        }
      } catch {
        ownAudioCtx = null;
      }
      return ownAudioCtx;
    };

    const synthBeat = (isDownbeat) => {
      if (opts.sound === false) return;
      try {
        if (typeof opts?.music?._fx === 'function' && typeof opts?.music?._blip === 'function') {
          opts.music._fx((_c, t) =>
            opts.music._blip(isDownbeat ? 115 : 165, t, 0.08, 'triangle', isDownbeat ? 0.28 : 0.16, 55)
          );
          return;
        }
        const ac = ensureAudio();
        if (!ac || ac.state !== 'running') return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isDownbeat ? 130 : 185, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.085);
        gain.gain.setValueAtTime(isDownbeat ? 0.16 : 0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.1);
      } catch {
        // Ignore audio errors
      }
    };

    const synthHit = (lane, quality) => {
      if (opts.sound === false) return;
      const freq = LANE_FREQS[lane] || 392;
      try {
        if (typeof opts?.music?._fx === 'function' && typeof opts?.music?._blip === 'function') {
          opts.music._fx((_c, t) =>
            opts.music._blip(freq, t, 0.11, quality === 'PERFECT' ? 'triangle' : 'sine', 0.34, freq * 1.03)
          );
          return;
        }
        const ac = ensureAudio();
        if (!ac || ac.state !== 'running') return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = quality === 'PERFECT' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 0.1);
        gain.gain.setValueAtTime(quality === 'PERFECT' ? 0.18 : 0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      } catch {
        // Ignore audio errors
      }
    };

    let started = false;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    let songTime = 0;
    let lastBeatIdx = -1;
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    const counts = { PERFECT: 0, GOOD: 0, MISS: 0 };

    const laneFlash = [0, 0, 0, 0];
    const laneHeld = [false, false, false, false];
    const sparks = [];
    const popups = [];

    const addPopup = (text, color, lane = null) => {
      popups.push({
        text,
        color,
        x: lane === null ? LOGICAL_W / 2 : LANE_X0 + lane * LANE_W + LANE_W / 2,
        y: lane === null ? JUDGE_Y - 46 : JUDGE_Y - 24,
        life: 0.6,
        maxLife: 0.6,
      });
    };

    const addSparks = (lane, color, count = 8) => {
      const cx = LANE_X0 + lane * LANE_W + LANE_W / 2;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI + rng() * Math.PI;
        const spd = 65 + rng() * 130;
        sparks.push({
          x: cx,
          y: JUDGE_Y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          size: 3 + rng() * 3.5,
          color,
          life: 0.35 + rng() * 0.2,
          maxLife: 0.55,
        });
      }
    };

    const triggerLane = (lane) => {
      if (finished) return;
      ensureAudio();
      if (!started) {
        started = true;
      }
      laneFlash[lane] = 1;
      laneHeld[lane] = true;

      // Find closest unhit note in this lane within MISS_WIN
      let best = null;
      let bestErr = Infinity;
      for (const n of notes) {
        if (n.lane !== lane || n.state !== 'idle') continue;
        const err = Math.abs(n.t - songTime);
        if (err <= MISS_WIN && err < bestErr) {
          best = n;
          bestErr = err;
        }
      }

      if (!best) return;

      if (bestErr <= PERFECT_WIN) {
        best.state = 'hit';
        counts.PERFECT += 1;
        combo += 1;
        if (combo > maxCombo) maxCombo = combo;
        const mult = 1 + Math.min(1.5, Math.floor(combo / 10) * 0.25);
        score += Math.round(100 * mult);
        addPopup(JUDGE.perfect, PALETTE.gold, lane);
        addSparks(lane, PALETTE.gold, 10);
        synthHit(lane, 'PERFECT');
      } else if (bestErr <= GOOD_WIN) {
        best.state = 'hit';
        counts.GOOD += 1;
        combo += 1;
        if (combo > maxCombo) maxCombo = combo;
        const mult = 1 + Math.min(1.5, Math.floor(combo / 10) * 0.25);
        score += Math.round(60 * mult);
        addPopup(JUDGE.good, PALETTE.moss, lane);
        addSparks(lane, PALETTE.moss, 6);
        synthHit(lane, 'GOOD');
      } else {
        best.state = 'miss';
        counts.MISS += 1;
        combo = 0;
        addPopup(JUDGE.miss, PALETTE.danger, lane);
        playSfx(opts, 'bad');
      }
    };

    const releaseLane = (lane) => {
      laneHeld[lane] = false;
    };

    // Letters are keyboard keys; on a phone the lanes are simply numbered.
    const laneLabels = isTouchDevice() ? ['1', '2', '3', '4'] : LANE_LABELS;
    const ui = setupCanvas(container, LOGICAL_W, LOGICAL_H, {
      touchHint: '',
      touchButtons: laneLabels.map((lbl, idx) => ({
        side: idx < 2 ? 'left' : 'right',
        label: lbl,
        grow: true,
        ariaLabel: isVi ? `Làn ${lbl}` : `Anvil Lane ${lbl}`,
        primary: idx === 1 || idx === 2,
        onDown: () => triggerLane(idx),
        onUp: () => releaseLane(idx),
      })),
    });

    const { ctx, canvas, setHud, signal } = ui;
    const bgPat = createPaperPattern(ctx, '#efe4d2');

    const finishGame = () => {
      if (finished) return;
      finished = true;

      const totalNotes = Math.max(1, notes.length);
      const weightedHits = counts.PERFECT + counts.GOOD * 0.65;
      const accuracy = weightedHits / totalNotes;
      const ratio = Math.min(1, accuracy);
      const tier = tierOf(ratio, maxCombo >= totalNotes * 0.8);
      const accPct = Math.round(accuracy * 100);

      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');

      const summary = isVi
        ? `Chính xác ${accPct}% (${counts.PERFECT} Hoàn hảo, ${counts.GOOD} Tốt, ${counts.MISS} Trượt), chuỗi ${maxCombo}.`
        : `${accPct}% accuracy (${counts.PERFECT} Perfect, ${counts.GOOD} Good, ${counts.MISS} Miss), combo ${maxCombo}.`;

      finishTimer = setTimeout(() => {
        if (!doneCalled) {
          doneCalled = true;
          opts.done?.({ tier, score, summary });
        }
      }, 650);
    };

    const matchLaneKey = (e) => {
      const code = e.code || '';
      const key = (e.key || '').toLowerCase();
      for (let i = 0; i < 4; i++) {
        if (LANE_KEYS[i].codes.includes(code) || LANE_KEYS[i].keys.includes(key)) return i;
      }
      return -1;
    };

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Space' && !started && !finished) {
        e.preventDefault();
        ensureAudio();
        started = true;
        return;
      }
      const lane = matchLaneKey(e);
      if (lane !== -1) {
        e.preventDefault();
        triggerLane(lane);
      }
    }, { signal });

    window.addEventListener('keyup', (e) => {
      const lane = matchLaneKey(e);
      if (lane !== -1) releaseLane(lane);
    }, { signal });

    // Every finger is tracked on its own: pointerdown fires the lane under it at once (lowest
    // latency) and lifting that finger releases only that lane.
    const laneOfPointer = new Map();
    const liftPointer = (p) => {
      const lane = laneOfPointer.get(p.id);
      laneOfPointer.delete(p.id);
      if (lane === undefined) return;
      for (const l of laneOfPointer.values()) if (l === lane) return;
      releaseLane(lane);
    };
    attachPointerControls(canvas, {
      signal,
      width: LOGICAL_W,
      height: LOGICAL_H,
      onDown: (p) => {
        if (finished) return;
        if (!started) {
          ensureAudio();
          started = true;
        }
        const lane = Math.max(0, Math.min(3, Math.floor((p.x - LANE_X0) / LANE_W)));
        laneOfPointer.set(p.id, lane);
        triggerLane(lane);
      },
      onUp: liftPointer,
      onCancel: liftPointer,
    });

    const updateHud = () => {
      const judged = counts.PERFECT + counts.GOOD + counts.MISS;
      const acc = judged === 0 ? 100 : Math.round(((counts.PERFECT + counts.GOOD * 0.65) / judged) * 100);
      const timeLeft = Math.max(0, SONG_DURATION - songTime);
      setHud([
        { label: isVi ? 'Điểm' : 'Score', value: score, accent: true },
        { label: 'Combo', value: `${combo}x`, highlight: combo >= 5 },
        { label: isVi ? 'Chuẩn' : 'Accuracy', value: `${acc}%` },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 5 },
      ]);
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (started && !finished) {
        songTime += dt;

        // Procedural beat pulse
        const beatIdx = Math.floor(songTime / secPerBeat);
        if (beatIdx > lastBeatIdx && songTime < SONG_DURATION) {
          lastBeatIdx = beatIdx;
          synthBeat(beatIdx % 4 === 0);
        }

        // Auto-miss notes that fell past the judgment window
        for (const n of notes) {
          if (n.state === 'idle' && songTime - n.t > GOOD_WIN) {
            n.state = 'miss';
            counts.MISS += 1;
            combo = 0;
            addPopup(JUDGE.miss, PALETTE.danger, n.lane);
          }
        }

        if (songTime >= SONG_DURATION) {
          finishGame();
        }
      }

      for (let i = 0; i < 4; i++) {
        if (laneFlash[i] > 0) laneFlash[i] = Math.max(0, laneFlash[i] - dt * 5.2);
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 280 * dt;
        s.life -= dt;
        if (s.life <= 0) sparks.splice(i, 1);
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.y -= 28 * dt;
        p.life -= dt;
        if (p.life <= 0) popups.splice(i, 1);
      }

      // --- RENDER ---
      ctx.fillStyle = bgPat;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Warm forge glow along bottom
      const grad = ctx.createLinearGradient(0, JUDGE_Y - 50, 0, LOGICAL_H);
      grad.addColorStop(0, 'rgba(180,83,47,0)');
      grad.addColorStop(1, 'rgba(180,83,47,0.18)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, JUDGE_Y - 50, LOGICAL_W, LOGICAL_H - (JUDGE_Y - 50));

      // 4 parchment anvil lanes
      for (let i = 0; i < 4; i++) {
        const lx = LANE_X0 + i * LANE_W;
        drawPaperRect(ctx, lx + 3, 12, LANE_W - 6, LOGICAL_H - 24, i % 2 === 0 ? PALETTE.paperLight : PALETTE.paper, {
          radius: 6,
          lineWidth: 1.5,
          shadow: false,
        });

        if (laneFlash[i] > 0 || laneHeld[i]) {
          ctx.save();
          ctx.globalAlpha = Math.max(laneFlash[i] * 0.34, laneHeld[i] ? 0.18 : 0);
          ctx.fillStyle = LANE_COLORS[i];
          ctx.fillRect(lx + 5, 14, LANE_W - 10, LOGICAL_H - 28);
          ctx.restore();
        }
      }

      // Beat measure lines scrolling down
      const firstVisibleBeat = Math.max(0, Math.floor((songTime - 0.2) / secPerBeat));
      for (let b = firstVisibleBeat; b < firstVisibleBeat + 12; b++) {
        const bt = b * secPerBeat;
        const progress = 1 - (bt - songTime) / travelTime;
        if (progress < 0 || progress > 1.08) continue;
        const y = 20 + progress * (JUDGE_Y - 20);
        ctx.save();
        ctx.strokeStyle = b % 4 === 0 ? 'rgba(58,41,28,0.28)' : 'rgba(58,41,28,0.11)';
        ctx.lineWidth = b % 4 === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(LANE_X0 + 4, y);
        ctx.lineTo(LANE_X0 + LANE_W * 4 - 4, y);
        ctx.stroke();
        ctx.restore();
      }

      // Hammered-gold judgment bar
      drawPaperRect(ctx, LANE_X0 - 4, JUDGE_Y - 12, LANE_W * 4 + 8, 24, 'rgba(217,163,58,0.22)', {
        radius: 5,
        stroke: PALETTE.ink,
        lineWidth: 1.6,
        shadow: false,
      });

      // Anvil pads & key labels
      for (let i = 0; i < 4; i++) {
        const cx = LANE_X0 + i * LANE_W + LANE_W / 2;
        const pressed = laneHeld[i] || laneFlash[i] > 0.35;
        const py = JUDGE_Y + (pressed ? 2 : 0);
        drawPaperPoly(ctx, [
          [cx - 28, py - 9], [cx + 28, py - 9], [cx + 22, py + 9], [cx - 22, py + 9],
        ], pressed ? LANE_COLORS[i] : PALETTE.kraft, {
          lineWidth: 1.6,
          shadowOffsetX: 1.5,
          shadowOffsetY: pressed ? 1 : 2.5,
          shadowBlur: 3,
        });
        ctx.save();
        ctx.fillStyle = pressed ? PALETTE.paperLight : PALETTE.ink;
        ctx.font = `700 ${ui.fs(14)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(laneLabels[i], cx, py + 0.5);
        ctx.restore();
      }

      // Falling hot-iron rune notes
      for (const n of notes) {
        if (n.state !== 'idle') continue;
        const dtNote = n.t - songTime;
        if (dtNote > travelTime || dtNote < -GOOD_WIN) continue;
        const progress = 1 - dtNote / travelTime;
        const ny = 20 + progress * (JUDGE_Y - 20);
        const nx = LANE_X0 + n.lane * LANE_W + 12;
        const nw = LANE_W - 24;
        drawPaperRect(ctx, nx, ny - 10, nw, 20, LANE_COLORS[n.lane], {
          radius: 5,
          lineWidth: 1.7,
          stitch: true,
          shadowOffsetX: 2,
          shadowOffsetY: 2.5,
          shadowBlur: 4,
        });
      }

      // Sparks
      for (const s of sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
        ctx.restore();
      }

      // Judgment popups
      for (const p of popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = PALETTE.paperLight;
        ctx.lineWidth = 3;
        ctx.font = `700 ${ui.fs(13)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      // Big subtle combo watermark in center
      if (started && !finished && combo >= 3) {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = PALETTE.accent;
        ctx.font = "700 44px 'Noto Serif Paper', Georgia, serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${combo}x`, LOGICAL_W / 2, 130);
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
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          isVi ? 'Rèn xong!' : 'Forge done!',
          isVi ? `Điểm: ${score} · Chuỗi cao nhất: ${maxCombo}x` : `Score: ${score} · Best combo: ${maxCombo}x`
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
      if (ownAudioCtx) {
        try { ownAudioCtx.close(); } catch {}
        ownAudioCtx = null;
      }
      ui.destroy();
    };
  },
};
