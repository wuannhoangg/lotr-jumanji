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
  createTouchButtons,
  perkOf,
  haptic,
  isTouchDevice,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 520;
const H = 420;
const ROUNDS = 8;
const ROUND_SECONDS = 3.5;
const STANCES = ['high', 'middle', 'low'];
const KEYS = {
  ArrowUp: 'high', KeyW: 'high', Digit1: 'high',
  ArrowRight: 'middle', KeyD: 'middle', Digit2: 'middle',
  ArrowDown: 'low', KeyS: 'low', Digit3: 'low',
};

export default {
  id: 'parry',
  category: 'action',
  roles: ['trial', 'peril', 'gate'],
  title: { vi: 'Tỷ Kiếm Giấy', en: 'Paper Fencing' },
  subtitle: { vi: 'Đỡ đúng thế, phản công thật nhanh', en: 'Parry the right line, then counter' },
  controls: {
    vi: '↑ / → / ↓ để đỡ · Space hoặc Enter để phản công',
    en: '↑ / → / ↓ to parry · Space or Enter to counter',
  },
  controlsTouch: {
    vi: 'Chạm hoặc vuốt đúng thế đỡ, rồi chạm ĐÁNH',
    en: 'Tap or swipe the matching parry, then STRIKE',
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
    const lives = perk.life;
    const cues = Array.from({ length: ROUNDS }, () => STANCES[Math.floor(rng() * STANCES.length)]);
    const touchButtons = [
      { side: 'left', label: isVi ? '↑ CAO' : '↑ HIGH', ariaLabel: isVi ? 'Đỡ cao' : 'Parry high', onDown: () => parry('high') },
      { side: 'left', label: isVi ? '→ GIỮA' : '→ MIDDLE', ariaLabel: isVi ? 'Đỡ giữa' : 'Parry middle', onDown: () => parry('middle') },
      { side: 'left', label: isVi ? '↓ THẤP' : '↓ LOW', ariaLabel: isVi ? 'Đỡ thấp' : 'Parry low', onDown: () => parry('low') },
      { side: 'right', label: isVi ? 'ĐÁNH' : 'STRIKE', ariaLabel: isVi ? 'Đánh phản công' : 'Strike back', onDown: counter, grow: true, primary: true },
    ];
    // Phones get the DOM buttons only, so the canvas drops its own row of buttons.
    const touchUi = isTouchDevice();
    const viewH = touchUi ? 318 : H;
    const ui = setupCanvas(container, W, viewH, {
      touchButtons,
      touchHint: isVi ? 'Vuốt ↑ → ↓ để đỡ, chạm sân để phản công' : 'Swipe ↑ → ↓ to parry, tap to strike',
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    let round = 0;
    let phase = 'tell';
    let tellTotal = tellDuration(0);
    let phaseLeft = tellTotal;
    let roundElapsed = 0;
    let elapsed = 0;
    let successes = 0;
    let faults = 0;
    let livesLeft = lives;
    let score = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    function tellDuration(index) {
      const progress = index / Math.max(1, ROUNDS - 1);
      const diff = difficulty === 'easy' ? 1.12 : difficulty === 'hard' ? 0.86 : 1;
      return Math.max(1.2, 1.32 - progress * 0.12) * diff * (2 - perk.slow);
    }

    function takeFault() {
      haptic(20);
      faults += 1;
      if (livesLeft > 0) livesLeft -= 1;
      playSfx(opts, 'bad');
    }

    function parry(stance) {
      if (finished || !gate.live || phase !== 'guard') return;
      if (stance === cues[round]) {
        phase = 'counter';
        phaseLeft = 0.78;
        playSfx(opts, 'good');
      } else {
        takeFault();
        phase = 'hit';
        phaseLeft = 0.62;
      }
    }

    function counter() {
      if (finished || !gate.live || phase !== 'counter') return;
      successes += 1;
      score = successes * 125;
      phase = 'rest';
      playSfx(opts, 'great');
    }

    function finishGame() {
      if (finished) return;
      finished = true;
      const ratio = score / (ROUNDS * 125);
      const exponent = difficulty === 'easy' ? 1.15 : difficulty === 'hard' ? 0.86 : 1;
      const cuts = [0.25, 0.50, 0.75, 0.98].map((cut) => Math.pow(cut, exponent));
      let tier = 'miss';
      for (let i = 0; i < cuts.length; i++) {
        if (ratio >= cuts[i]) tier = ['schooler', 'rare', 'deep', 'krillion'][i];
      }
      if (tier === 'krillion' && (successes !== ROUNDS || faults !== 0)) tier = 'deep';
      const summary = isVi
        ? `Phản công ${successes}/${ROUNDS} đợt, mắc ${faults} lỗi.`
        : `Countered ${successes}/${ROUNDS} rounds with ${faults} mistakes.`;
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score, summary });
      }, 650);
    }

    function onKey(e) {
      if (finished || !gate.live || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const stance = KEYS[e.code];
      if (stance) {
        e.preventDefault();
        parry(stance);
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        counter();
      }
    }
    window.addEventListener('keydown', onKey, { signal });

    attachPointerControls(canvas, {
      signal,
      width: W,
      height: viewH,
      onSwipe: (dir) => {
        const stance = dir === 'up' ? 'high' : dir === 'right' ? 'middle' : dir === 'down' ? 'low' : null;
        if (stance) parry(stance);
      },
      onTap: (p) => {
        if (phase === 'counter') {
          counter();
        } else if (!touchUi && p.y > 320) {
          if (p.x < W / 3) parry('high');
          else if (p.x < (W * 2) / 3) parry('middle');
          else parry('low');
        }
      },
    });

    function updateHud() {
      const perkLabel = perkWords(isVi, { life: livesLeft, slow: perk.slow < 0.999, grace: perk.grace > 0 });
      setHud([
        { label: isVi ? 'Đợt' : 'Round', value: `${Math.min(round + 1, ROUNDS)}/${ROUNDS}` },
        { label: isVi ? 'Điểm' : 'Score', value: score, accent: true },
        { label: isVi ? 'Lỗi' : 'Faults', value: faults },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.max(0, Math.ceil(ROUNDS * ROUND_SECONDS - elapsed))} s` },
        ...(perkLabel ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perkLabel, highlight: true }] : []),
      ]);
    }

    function drawFencer(x, y, facing, color, stance) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing, 1);
      drawPaperPoly(ctx, [[-19, 20], [0, -6], [19, 20]], color, { lineWidth: 2, shadow: false });
      drawPaperRect(ctx, -11, -32, 22, 24, PALETTE.paperLight, { radius: 8, lineWidth: 1.6, shadow: false });
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(2, -24, 3, 3);
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, -2);
      ctx.lineTo(stance === 'high' ? 35 : 25, stance === 'high' ? -32 : stance === 'low' ? 15 : -3);
      ctx.stroke();
      ctx.restore();
    }

    function drawWarning(stance, x, y, alpha = 1) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = PALETTE.danger;
      ctx.fillStyle = PALETTE.danger;
      ctx.lineWidth = 5;
      ctx.beginPath();
      if (stance === 'high') {
        ctx.moveTo(x - 26, y + 20); ctx.lineTo(x + 24, y - 25);
        ctx.lineTo(x + 9, y - 25); ctx.moveTo(x + 24, y - 25); ctx.lineTo(x + 24, y - 10);
      } else if (stance === 'middle') {
        ctx.moveTo(x - 30, y); ctx.lineTo(x + 27, y);
        ctx.lineTo(x + 13, y - 13); ctx.moveTo(x + 27, y); ctx.lineTo(x + 13, y + 13);
      } else {
        ctx.moveTo(x - 25, y - 20); ctx.lineTo(x + 25, y + 20);
        ctx.lineTo(x + 9, y + 20); ctx.moveTo(x + 25, y + 20); ctx.lineTo(x + 25, y + 4);
      }
      ctx.stroke();
      ctx.restore();
    }

    function draw(tsDt) {
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(0, 0, W, viewH);
      drawPaperPoly(ctx, [[0, 0], [W, 0], [W, 34], [430, 28], [345, 39], [270, 27], [180, 39], [90, 27], [0, 36]], PALETTE.kraft, { lineWidth: 1.5, shadow: false });
      drawPaperRect(ctx, 32, 46, W - 64, 250, PALETTE.paperLight, { radius: 12, lineWidth: 2, shadowOffsetY: 4, shadowBlur: 5 });
      drawFencer(166, 192, 1, PALETTE.teal, 'middle');
      drawFencer(355, 192, -1, PALETTE.accent, cues[Math.min(round, ROUNDS - 1)]);

      const target = cues[Math.min(round, ROUNDS - 1)];
      const pos = target === 'high' ? { x: 254, y: 121 } : target === 'middle' ? { x: 254, y: 185 } : { x: 254, y: 247 };
      if (phase === 'tell') {
        drawWarning(target, pos.x, pos.y, 0.62 + 0.38 * Math.min(1, phaseLeft / 0.5));
        ctx.fillStyle = PALETTE.ink;
        ctx.font = `700 ${ui.fs(20)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        const label = target === 'high' ? (isVi ? 'ĐỊCH ĐÁNH CAO!' : 'HIGH STRIKE!') : target === 'middle' ? (isVi ? 'ĐỊCH ĐÁNH GIỮA!' : 'MIDDLE STRIKE!') : (isVi ? 'ĐỊCH ĐÁNH THẤP!' : 'LOW STRIKE!');
        ctx.fillText(label, W / 2, 78);
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(W / 2, 272, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, phaseLeft / tellTotal));
        ctx.stroke();
      } else if (phase === 'guard') {
        drawWarning(target, pos.x, pos.y, 1);
        ctx.fillStyle = PALETTE.danger;
        ctx.font = `700 ${ui.fs(20)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(isVi ? 'ĐỠ NGAY!' : 'PARRY NOW', W / 2, 293);
      } else if (phase === 'counter') {
        ctx.fillStyle = PALETTE.moss;
        ctx.font = `700 ${ui.fs(20)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(isVi ? 'ĐỠ ĐƯỢC! PHẢN CÔNG!' : 'PARRY! STRIKE BACK!', W / 2, 293);
      } else if (phase === 'hit') {
        ctx.fillStyle = PALETTE.danger;
        ctx.font = `700 ${ui.fs(22)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(isVi ? 'BỊ TRÚNG!' : 'HIT!', W / 2, 293);
      } else if (phase === 'rest' && round < ROUNDS - 1) {
        ctx.fillStyle = PALETTE.moss;
        ctx.font = `700 ${ui.fs(18)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(isVi ? 'Giữ thế…' : 'Hold your stance…', W / 2, 78);
      }

      if (touchUi) {
        // The thumb buttons under the canvas are the controls.
      } else if (phase === 'counter') {
        drawPaperRect(ctx, 90, 326, 340, 58, Math.sin(elapsed * 18) > 0 ? PALETTE.gold : PALETTE.kraft, { radius: 8, lineWidth: 1.5, shadowOffsetY: 3, shadowBlur: 3 });
        ctx.fillStyle = PALETTE.ink;
        ctx.font = "700 16px 'Noto Serif Paper', Georgia, serif";
        ctx.textAlign = 'center';
        ctx.fillText(isVi ? 'ĐÁNH · Space / Enter' : 'STRIKE · Space / Enter', W / 2, 361);
      } else {
        for (let i = 0; i < 3; i++) {
          const x = 30 + i * 156;
          drawPaperRect(ctx, x, 326, 144, 58, phase === 'guard' ? PALETTE.gold : PALETTE.kraft, { radius: 8, lineWidth: 1.5, shadowOffsetY: 3, shadowBlur: 3 });
          ctx.fillStyle = PALETTE.ink;
          ctx.font = "700 16px 'Noto Serif Paper', Georgia, serif";
          ctx.textAlign = 'center';
          ctx.fillText(isVi ? ['↑ ĐỠ CAO · 1', '→ ĐỠ GIỮA · 2', '↓ ĐỠ THẤP · 3'][i] : ['↑ PARRY HIGH · 1', '→ PARRY MID · 2', '↓ PARRY LOW · 3'][i], x + 72, 361);
        }
      }
      if (!gate.live && !finished) gate.draw(ctx, W, viewH);
      if (finished) drawPaperBanner(ctx, W, viewH, isVi ? 'Trận đấu kết thúc' : 'Match complete', `${successes}/${ROUNDS}`);
      updateHud();
    }

    function loop(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      if (gate.live && !finished) {
        elapsed += dt;
        roundElapsed += dt;
        gate.update(dt);
        phaseLeft -= dt;
        if (phase === 'tell' && phaseLeft <= 0) {
          phase = 'guard';
          phaseLeft = 0.58 + perk.grace * 2.2;
        } else if (phase === 'guard' && phaseLeft <= 0) {
          takeFault();
          phase = 'rest';
        } else if (phase === 'counter' && phaseLeft <= 0) {
          takeFault();
          phase = 'hit';
          phaseLeft = 0.62;
        } else if (phase === 'hit' && phaseLeft <= 0) {
          phase = 'rest';
        }
        if (roundElapsed >= ROUND_SECONDS) {
          if (round === ROUNDS - 1) {
            finishGame();
          } else {
            round += 1;
            roundElapsed -= ROUND_SECONDS;
            phase = 'tell';
            tellTotal = tellDuration(round);
            phaseLeft = tellTotal;
          }
        }
      } else if (!gate.live && !finished) {
        gate.update(dt);
      }
      draw(dt);
      if (!finished) rafId = requestAnimationFrame(loop);
    }

    updateHud();
    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      ui.destroy();
    };
  },
};
