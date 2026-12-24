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
  createReadyGate,
  tierFromThresholds,
  perkOf,
  haptic,
} from './paper_canvas.js';

const WIDTH = 480;
const HEIGHT = 380;
const DURATION = 34;
const TOUCH = {
  vi: 'Chạm luân phiên hai đầu dây; giữ Gồng khi có cảnh báo',
  en: 'Alternate the rope ends; hold Brace when warned',
};

export default {
  id: 'tug',
  category: 'action',
  roles: ['trial', 'peril', 'trap', 'gate'],
  title: {
    vi: 'Kéo Co Giấy',
    en: 'Paper Rope Tug',
  },
  subtitle: {
    vi: 'Kéo luân phiên, gồng đúng nhịp quái giật',
    en: 'Alternate pulls and brace when the paper beast jerks',
  },
  controls: {
    vi: 'A/D hoặc ←/→ kéo luân phiên; giữ Space để gồng khi báo hiệu',
    en: 'A/D or ←/→ to alternate pulls; hold Space to brace on the warning',
  },
  controlsTouch: TOUCH,
  credit: 'Original papercraft arcade minigame for Chronicles of the Paper Ring',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'easy' ? 'easy' : opts.difficulty === 'hard' ? 'hard' : 'normal';
    const rng = makeRng(opts.seed ?? 1310);
    const perk = perkOf(opts);
    const thresholds = difficulty === 'easy' ? [140, 330, 530, 760]
      : difficulty === 'hard' ? [240, 470, 700, 930]
        : [180, 390, 610, 820];
    const warningDuration = (difficulty === 'easy' ? 1.08 : difficulty === 'hard' ? 0.76 : 0.92)
      + perk.grace * 1.1;

    let timeLeft = DURATION;
    let elapsed = 0;
    let progress = 0;
    let fatigue = 0;
    let spareLives = perk.life;
    let lastSide = -1;
    let pullReady = 0;
    let pullChain = 0;
    let bestChain = 0;
    let goodPulls = 0;
    let badPulls = 0;
    let braceHits = 0;
    let braceMisses = 0;
    let exhaustionCount = 0;
    let jerkIn = 2.8;
    let warning = false;
    let warningStarted = 0;
    let bracing = false;
    let braceStarted = -Infinity;
    let notice = '';
    let noticeTime = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    const ui = setupCanvas(container, WIDTH, HEIGHT, {
      touchHint: '',
      touchButtons: [
        {
          side: 'left',
          dir: 'left',
          label: isVi ? '← Kéo' : '← Pull',
          ariaLabel: isVi ? 'Kéo bên trái' : 'Pull left',
          onDown: () => pull(0),
        },
        {
          side: 'right',
          label: isVi ? 'Gồng' : 'Brace',
          ariaLabel: isVi ? 'Giữ để gồng' : 'Hold to brace',
          primary: true,
          onDown: () => startBrace(),
          onUp: () => stopBrace(),
        },
        {
          side: 'right',
          dir: 'right',
          label: isVi ? 'Kéo →' : 'Pull →',
          ariaLabel: isVi ? 'Kéo bên phải' : 'Pull right',
          onDown: () => pull(1),
        },
      ],
    });
    const { ctx, canvas, setHud, signal } = ui;
    const paper = createPaperPattern(ctx, PALETTE.paper);
    const gate = createReadyGate(ui, { isVi });

    const setNotice = (text) => {
      notice = text;
      noticeTime = 1.05;
    };

    const startBrace = () => {
      if (finished || bracing) return;
      bracing = true;
      braceStarted = elapsed;
    };

    const stopBrace = () => {
      bracing = false;
    };

    const pull = (side) => {
      if (!gate.live || finished || pullReady > 0) return;
      pullReady = 0.24;
      if (side === lastSide) {
        badPulls++;
        pullChain = 0;
        progress = Math.max(0, progress - 0.9);
        fatigue = Math.min(100, fatigue + 6);
        setNotice(isVi ? 'Đổi bên để kéo!' : 'Switch sides to pull!');
        playSfx(opts, 'tick');
        return;
      }

      lastSide = side;
      goodPulls++;
      pullChain++;
      bestChain = Math.max(bestChain, pullChain);
      progress = Math.min(100, progress + 1.4 * perk.gain);
      fatigue = Math.min(100, fatigue + 3.9);
      playSfx(opts, pullChain >= 8 ? 'great' : 'good');
    };

    const finishGame = () => {
      if (finished) return;
      finished = true;
      stopBrace();

      const score = Math.max(0, Math.round(
        progress * 4.8 + braceHits * 25 + bestChain * 3 - badPulls * 8 - exhaustionCount * 25
      ));
      let tier = tierFromThresholds(score, thresholds);
      const totalJerks = braceHits + braceMisses;
      const nearPerfect = totalJerks >= 7
        && braceHits / totalJerks >= 0.9
        && progress >= 88
        && bestChain >= 20
        && badPulls <= 1
        && exhaustionCount === 0;
      if (tier === 'krillion' && !nearPerfect) tier = 'deep';

      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      const summary = isVi
        ? `Kéo được ${Math.round(progress)}%, đỡ ${braceHits} cú giật. ${score} điểm.`
        : `Pulled ${Math.round(progress)}%, braced ${braceHits} jerks. ${score} points.`;
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score, summary });
      }, 550);
    };

    const handleJerk = () => {
      const heldInTime = bracing
        && braceStarted >= warningStarted
        && elapsed - braceStarted >= 0.18;
      if (heldInTime) {
        braceHits++;
        fatigue = Math.max(0, fatigue - 13);
        setNotice(isVi ? 'Đỡ được cú giật!' : 'Brace held!');
        playSfx(opts, 'great');
      } else {
        braceMisses++;
        haptic(20);
        progress = Math.max(0, progress - 8);
        fatigue = Math.min(100, fatigue + 13);
        setNotice(isVi ? 'Quái giật mạnh!' : 'The beast yanks hard!');
        playSfx(opts, 'bad');
      }
      warning = false;
      stopBrace();
      const pace = difficulty === 'easy' ? 1.12 : difficulty === 'hard' ? 0.9 : 1;
      jerkIn = (3.15 + rng() * 0.8) * pace;
    };

    const exhaust = () => {
      exhaustionCount++;
      pullChain = 0;
      if (spareLives > 0) {
        spareLives--;
        fatigue = 48;
        progress = Math.max(0, progress - 8);
        setNotice(isVi ? 'Mạng dự phòng giữ được dây!' : 'A spare life saved the rope!');
        playSfx(opts, 'good');
      } else {
        progress = Math.max(0, progress - 12);
        setNotice(isVi ? 'Kiệt sức, bị kéo ngã!' : 'Exhausted and dragged down!');
        finishGame();
      }
    };

    attachPointerControls(canvas, {
      signal,
      width: WIDTH,
      height: HEIGHT,
      capture: true,
      onDown: (p) => {
        if (p.y > 260) return;
        if (p.x < WIDTH * 0.34) pull(0);
        else if (p.x > WIDTH * 0.66) pull(1);
        else startBrace();
      },
      onUp: stopBrace,
      onCancel: stopBrace,
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Space') {
        e.preventDefault();
        startBrace();
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        e.preventDefault();
        pull(0);
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        e.preventDefault();
        pull(1);
      }
    }, { signal });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') stopBrace();
    }, { signal });
    window.addEventListener('blur', stopBrace, { signal });

    const updateHud = () => {
      const perkChip = [
        spareLives > 0 ? (isVi ? 'mạng dự phòng' : 'spare life') : '',
        perk.gain > 1 ? (isVi ? 'kéo khỏe' : 'stronger pull') : '',
        perk.grace > 0 ? (isVi ? 'gồng dễ' : 'easy brace') : '',
      ].filter(Boolean).join(', ');
      setHud([
        { label: isVi ? 'Kéo' : 'Tug', value: `${Math.round(progress)}%`, accent: true },
        { label: isVi ? 'Gồng' : 'Braces', value: `${braceHits}/${braceHits + braceMisses}` },
        { label: isVi ? 'Mỏi' : 'Strain', value: `${Math.round(fatigue)}%`, danger: fatigue >= 75 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 7 },
        ...(perkChip ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perkChip, highlight: true }] : []),
      ]);
    };

    const drawBeast = (x, y, scale = 1) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      drawPaperPoly(ctx, [[-34, -26], [-23, -52], [-8, -31], [8, -31], [25, -53], [35, -22]], PALETTE.accent, { lineWidth: 2 });
      drawPaperRect(ctx, -35, -32, 70, 64, PALETTE.kraft, { radius: 15, lineWidth: 2 });
      ctx.fillStyle = PALETTE.paperLight;
      ctx.fillRect(-18, -12, 9, 10);
      ctx.fillRect(9, -12, 9, 10);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(-15, -9, 4, 5);
      ctx.fillRect(12, -9, 4, 5);
      drawPaperPoly(ctx, [[-13, 9], [-7, 17], [-1, 9], [5, 17], [12, 9]], PALETTE.paperLight, { lineWidth: 1.2, shadow: false });
      ctx.restore();
    };

    const drawScene = () => {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      drawPaperPoly(ctx, [[0, 0], [WIDTH, 0], [WIDTH, 68], [365, 58], [248, 72], [116, 56], [0, 70]],
        PALETTE.kraft, { lineWidth: 1.5, shadow: false });

      const ropeY = 210;
      const center = WIDTH / 2;
      const tugShift = (progress - 50) * 1.35;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(44, ropeY);
      ctx.lineTo(WIDTH - 44, ropeY);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(44, ropeY);
      ctx.lineTo(WIDTH - 44, ropeY);
      ctx.stroke();

      drawPaperRect(ctx, center + tugShift - 7, ropeY - 18, 14, 36, PALETTE.danger, { radius: 3, shadow: false });
      drawBeast(64 + tugShift * 0.35, ropeY - 66, 0.82);
      drawPaperRect(ctx, WIDTH - 64 + tugShift * 0.35 - 15, ropeY - 72, 30, 48, PALETTE.teal, { radius: 9, shadow: false });
      drawPaperPoly(ctx, [
        [WIDTH - 79 + tugShift * 0.35, ropeY - 69],
        [WIDTH - 70 + tugShift * 0.35, ropeY - 91],
        [WIDTH - 58 + tugShift * 0.35, ropeY - 70],
      ], PALETTE.teal, { lineWidth: 1.4, shadow: false });
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(WIDTH - 69 + tugShift * 0.35, ropeY - 60, 2.5, 0, Math.PI * 2);
      ctx.fill();

      drawPaperRect(ctx, 48, 278, WIDTH - 96, 17, PALETTE.paperLight, { radius: 6, shadow: false });
      const fillW = (WIDTH - 100) * Math.max(0, Math.min(1, progress / 100));
      drawPaperRect(ctx, 50, 280, fillW, 13, progress >= 80 ? PALETTE.gold : PALETTE.moss, {
        radius: 4, lineWidth: 1, shadow: false,
      });

      const fatigueW = (WIDTH - 100) * fatigue / 100;
      drawPaperRect(ctx, 50, 310, WIDTH - 100, 8, PALETTE.paperLight, { radius: 3, shadow: false });
      drawPaperRect(ctx, 50, 310, fatigueW, 8, fatigue >= 75 ? PALETTE.danger : PALETTE.accent, {
        radius: 3, lineWidth: 1, shadow: false,
      });
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.fillText(isVi ? 'Sức kéo' : 'Pull', 50, 272);
      ctx.fillText(isVi ? 'Kiệt sức' : 'Strain', 50, 336);

      // On-canvas coach: which side to pull next, and what to do when the beast warns.
      ctx.textAlign = 'center';
      ctx.font = `700 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.fillStyle = PALETTE.ink;
      if (!finished && gate.live) {
        const nextLeft = lastSide !== 0;
        const keyHint = document.documentElement.dataset.input !== 'touch';
        const nextName = nextLeft ? (isVi ? '← TRÁI' : '← LEFT') + (keyHint ? ' (A)' : '') : (isVi ? 'PHẢI →' : 'RIGHT →') + (keyHint ? ' (D)' : '');
        if (warning) {
          ctx.fillStyle = PALETTE.danger;
          ctx.fillText(isVi ? 'Quái sắp giật! GIỮ nút Gồng' : 'The beast will yank! HOLD Brace', WIDTH / 2, 353, WIDTH - 20);
          ctx.fillText(ui.isTouch ? (isVi ? 'cho tới khi nó giật' : 'until it yanks')
            : (isVi ? '(Space hoặc giữa màn hình) tới khi nó giật' : '(Space or screen centre) until it yanks'), WIDTH / 2, 355 + ui.fs(12), WIDTH - 20);
        } else {
          ctx.fillText((isVi ? 'Kéo xen kẽ. Lần tới: ' : 'Take turns. Next: ') + nextName, WIDTH / 2, 356, WIDTH - 20);
        }
      }

      if (warning) {
        const remaining = Math.max(0, jerkIn / warningDuration);
        drawPaperRect(ctx, 132, 82, WIDTH - 264, 44, PALETTE.gold, { radius: 8, lineWidth: 2 });
        ctx.fillStyle = PALETTE.ink;
        ctx.font = `700 ${ui.fs(18)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(isVi ? 'GỒNG!' : 'BRACE!', WIDTH / 2, 102);
        ctx.fillStyle = PALETTE.danger;
        ctx.fillRect(148, 112, (WIDTH - 296) * Math.min(1, remaining), 5);
      } else if (noticeTime > 0) {
        ctx.fillStyle = PALETTE.ink;
        ctx.font = `700 ${ui.fs(14)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(notice, WIDTH / 2, 105);
      }

      if (finished) {
        drawPaperBanner(ctx, WIDTH, HEIGHT,
          isVi ? (progress >= 100 ? 'Thắng dây kéo!' : 'Hết sức!') : (progress >= 100 ? 'Rope won!' : 'Exhausted!'),
          isVi ? `Lực kéo: ${Math.round(progress)}%` : `Pull: ${Math.round(progress)}%`);
      } else if (!gate.live) {
        gate.draw(ctx, WIDTH, HEIGHT);
      }
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      gate.update(dt);

      if (gate.live && !finished) {
        elapsed += dt;
        timeLeft = Math.max(0, timeLeft - dt);
        pullReady = Math.max(0, pullReady - dt);
        fatigue = Math.max(0, fatigue - dt * 11.5);
        jerkIn -= dt;
        if (!warning && jerkIn <= warningDuration) {
          warning = true;
          warningStarted = elapsed;
        }
        if (jerkIn <= 0) handleJerk();
        if (fatigue >= 100 && !finished) exhaust();
        if (progress >= 100 || timeLeft <= 0) finishGame();
      }

      noticeTime = Math.max(0, noticeTime - dt);
      drawScene();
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
