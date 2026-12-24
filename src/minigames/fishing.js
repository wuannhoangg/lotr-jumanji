import {
  PALETTE,
  makeRng,
  createPaperPattern,
  drawPaperRect,
  drawPaperPoly,
  setupCanvas,
  renderSpectator,
  tierFromThresholds,
  drawPaperBanner,
  playSfx,
  attachPointerControls,
  createReadyGate,
  perkOf,
  haptic,
} from './paper_canvas.js';

const WIDTH = 480;
const HEIGHT = 400;
const DURATION = 40;
const CATCH_TARGET = 8;
const FISH_NAMES = {
  common: [
    { vi: 'Cá Vây Đỏ', en: 'Redfin' },
    { vi: 'Cá Bạc', en: 'Silverfish' },
    { vi: 'Cá Đốm', en: 'Spotted Fish' },
  ],
  rare: [
    { vi: 'Cá Sao', en: 'Starfish' },
    { vi: 'Cá Ánh Vàng', en: 'Golden Glow' },
  ],
};
const TOUCH = {
  vi: 'Giữ nút Cuộn để kéo căng dây, thả ra để chùng dây',
  en: 'Hold Reel to tighten the line; release to ease it',
};

export default {
  id: 'fishing',
  category: 'action',
  roles: ['trial', 'boon', 'trap'],
  title: {
    vi: 'Câu Cá Giấy',
    en: 'Paper Angler',
  },
  subtitle: {
    vi: 'Giữ chấm trong vùng xanh khi cá giật',
    en: 'Keep the marker in the green zone as fish pull',
  },
  controls: {
    vi: 'Giữ chuột hoặc Space để cuộn, thả ra để chùng dây',
    en: 'Hold the mouse button or Space to reel; release to ease the line',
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
    const rng = makeRng(opts.seed ?? 513);
    const perk = perkOf(opts);
    const thresholds = difficulty === 'easy' ? [100, 200, 400, 600]
      : difficulty === 'hard' ? [150, 350, 550, 800]
        : [100, 300, 500, 700];
    const pullScale = difficulty === 'easy' ? 0.82 : difficulty === 'hard' ? 1.18 : 1;
    const zoneHalf = 12 + perk.grace * 30;
    let spareLives = perk.life;
    let timeLeft = DURATION;
    let elapsed = 0;
    let tension = 50;
    let caught = 0;
    let rareCaught = 0;
    let escapes = 0;
    let lineSaves = 0;
    let score = 0;
    let reeling = false;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;
    let fish = null;
    let nextBite = 0.8;
    let pullOffset = 0;
    let nextJerk = 0;
    let brokenTime = 0;
    let notice = '';
    let noticeTime = 0;
    let hintTime = 5;

    const ui = setupCanvas(container, WIDTH, HEIGHT, {
      touchHint: '',
      touchButtons: [{
        side: 'right',
        label: isVi ? 'Cuộn' : 'Reel',
        ariaLabel: isVi ? 'Giữ để cuộn dây câu' : 'Hold to reel in',
        primary: true,
        wide: true,
        onDown: () => { if (gate.live && !finished) reeling = true; },
        onUp: () => { reeling = false; },
      }],
    });
    const { ctx, canvas, setHud, signal } = ui;
    const paper = createPaperPattern(ctx, PALETTE.paper);
    const gate = createReadyGate(ui, {
      isVi,
      onGo: () => { reeling = false; },
    });

    const setNotice = (text, duration = 2) => {
      notice = text;
      noticeTime = duration;
    };

    const startFish = () => {
      const rare = rng() < 0.08 + perk.luck * 0.42;
      const names = FISH_NAMES[rare ? 'rare' : 'common'];
      fish = {
        rare,
        name: names[Math.floor(rng() * names.length)][isVi ? 'vi' : 'en'],
        phase: rng() * Math.PI * 2,
        fightTime: 0,
        progress: 0,
        required: rare ? 3.1 : 2.45,
        escapeAfter: rare ? 10 : 8.5,
      };
      nextJerk = 0.55 + rng() * 0.55;
      pullOffset = 0;
      brokenTime = 0;
      tension = 50;
      if (rare) setNotice(isVi ? `Cá hiếm cắn câu: ${fish.name}!` : `Rare fish on the line: ${fish.name}!`);
      playSfx(opts, 'tick');
    };

    const finishGame = () => {
      if (finished) return;
      finished = true;
      reeling = false;
      let tier = tierFromThresholds(score, thresholds);
      if (tier === 'krillion' && (caught < 8 || escapes > 0 || lineSaves > 0)) tier = 'deep';
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      const summary = isVi
        ? `Câu được ${caught} con, trong đó có ${rareCaught} cá hiếm. ${score} điểm.`
        : `Caught ${caught} fish, including ${rareCaught} rare. ${score} points.`;
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score, summary });
      }, 550);
    };

    const loseFish = () => {
      if (!fish) return;
      haptic(20);
      if (spareLives > 0) {
        spareLives--;
        lineSaves++;
        fish.progress *= 0.55;
        brokenTime = 0;
        tension = 50;
        pullOffset = 0;
        setNotice(isVi ? 'Đứt dây! Dây dự phòng cứu được cá!' : 'Line snapped! A spare line saved the catch!');
        playSfx(opts, 'good');
      } else {
        escapes++;
        fish = null;
        nextBite = 0.65 + rng() * 0.45;
        tension = 50;
        setNotice(isVi ? 'Đứt dây! Cá thoát!' : 'Line snapped! Fish escaped!');
        playSfx(opts, 'bad');
      }
    };

    const escapeFish = () => {
      if (!fish) return;
      escapes++;
      fish = null;
      nextBite = 0.65 + rng() * 0.45;
      tension = 50;
      setNotice(isVi ? 'Cá thoát!' : 'The fish got away!');
      playSfx(opts, 'bad');
    };

    const landFish = () => {
      if (!fish) return;
      const { rare: wasRare, name } = fish;
      caught++;
      if (wasRare) rareCaught++;
      score += wasRare ? 160 : 100;
      fish = null;
      nextBite = 0.45 + rng() * 0.4;
      tension = 50;
      setNotice(isVi
        ? `${wasRare ? 'Được cá hiếm!' : 'Được cá!'} ${name} · ${caught}/${CATCH_TARGET}`
        : `${wasRare ? 'Rare catch!' : 'Caught fish!'} ${name} · ${caught}/${CATCH_TARGET}`);
      playSfx(opts, wasRare ? 'great' : 'good');
    };

    attachPointerControls(canvas, {
      signal,
      width: WIDTH,
      height: HEIGHT,
      capture: true,
      onDown: () => { if (gate.live && !finished) reeling = true; },
      onUp: () => { reeling = false; },
      onCancel: () => { reeling = false; },
    });

    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || e.repeat) return;
      e.preventDefault();
      if (gate.live && !finished) reeling = true;
    }, { signal });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') reeling = false;
    }, { signal });
    window.addEventListener('blur', () => { reeling = false; }, { signal });

    const updateHud = () => {
      const perkChip = [
        spareLives > 0 ? (isVi ? 'dây dự phòng' : 'spare line') : '',
        perk.grace > 0 ? (isVi ? 'vùng xanh rộng' : 'wider zone') : '',
        perk.luck > 0 ? (isVi ? 'dễ gặp cá hiếm' : 'more rare fish') : '',
      ].filter(Boolean).join(', ');
      setHud([
        { label: isVi ? 'Cá' : 'Fish', value: `${caught}/${CATCH_TARGET}`, accent: true },
        { label: isVi ? 'Điểm' : 'Score', value: score },
        { label: isVi ? 'Dây' : 'Line', value: `${Math.round(tension)}%`, danger: tension > 86 || tension < 14 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 8 },
        ...(perkChip ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perkChip, highlight: true }] : []),
      ]);
    };

    const drawFish = (x, y, rare, scale = 1) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const color = rare ? PALETTE.gold : PALETTE.teal;
      drawPaperPoly(ctx, [[-34, 0], [-57, -17], [-55, 17]], PALETTE.accent, { lineWidth: 2, shadow: false });
      drawPaperPoly(ctx, [[-10, -9], [0, -27], [13, -9]], color, { lineWidth: 1.7, shadow: false });
      drawPaperPoly(ctx, [[-7, 9], [5, 24], [14, 8]], color, { lineWidth: 1.7, shadow: false });
      drawPaperRect(ctx, -38, -16, 76, 32, color, {
        radius: 15,
        lineWidth: 2,
        shadowOffsetX: 2,
        shadowOffsetY: 3,
      });
      ctx.fillStyle = PALETTE.paperLight;
      ctx.beginPath();
      ctx.arc(20, -4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(22, -4, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawScene = () => {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      drawPaperPoly(ctx, [[0, 0], [WIDTH, 0], [WIDTH, 82], [350, 72], [260, 88], [130, 70], [0, 84]],
        PALETTE.kraft, { lineWidth: 1.5, shadow: false });
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${ui.fs(13)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(isVi ? 'VÙNG CÂU' : 'FISHING GROUNDS', WIDTH / 2, 39);

      const waveTop = 218 + Math.sin(elapsed * 1.8) * 4;
      drawPaperPoly(ctx, [[0, waveTop], [55, waveTop - 8], [112, waveTop + 3], [174, waveTop - 7],
        [236, waveTop + 4], [298, waveTop - 8], [362, waveTop + 3], [424, waveTop - 7],
        [WIDTH, waveTop], [WIDTH, HEIGHT], [0, HEIGHT]], '#b6d2ce', { lineWidth: 2, shadow: false });
      drawPaperPoly(ctx, [[0, waveTop + 54], [75, waveTop + 47], [156, waveTop + 60],
        [244, waveTop + 48], [330, waveTop + 60], [410, waveTop + 47],
        [WIDTH, waveTop + 56], [WIDTH, HEIGHT], [0, HEIGHT]], '#8bb7b4',
      { lineWidth: 1.4, shadow: false });
      for (let i = 0; i < 7; i++) {
        const x = 35 + i * 68 + Math.sin(elapsed * 1.4 + i) * 8;
        const y = waveTop + 18 + (i % 3) * 34;
        ctx.strokeStyle = 'rgba(255,250,240,0.68)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 15, y);
        ctx.quadraticCurveTo(x, y - 5, x + 15, y);
        ctx.stroke();
      }

      drawPaperRect(ctx, 55, 102, 370, 28, PALETTE.paperLight, { radius: 7, lineWidth: 1.5, shadow: false });
      const zoneCenter = fish ? 50 + Math.sin(fish.fightTime * 1.55 + fish.phase) * 11 + pullOffset * 0.55 : 50;
      const barX = 64;
      const barW = 352;
      const zoneW = (zoneHalf * 2 / 100) * barW;
      const centerX = barX + zoneCenter / 100 * barW;
      drawPaperRect(ctx, centerX - zoneW / 2, 107, zoneW, 18, PALETTE.moss,
        { radius: 4, lineWidth: 1, shadow: false });
      ctx.fillStyle = PALETTE.accent;
      const markerX = barX + Math.max(0, Math.min(100, tension)) / 100 * barW;
      ctx.beginPath();
      ctx.moveTo(markerX, 100);
      ctx.lineTo(markerX - 7, 94);
      ctx.lineTo(markerX + 7, 94);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.fillText(isVi ? 'Giữ chấm trong vùng xanh' : 'Keep the marker in the green', WIDTH / 2, 154, WIDTH - 20);
      if (hintTime > 0 && !(noticeTime > 0 && notice)) {
        ctx.fillStyle = PALETTE.accent;
        ctx.font = `700 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.fillText(isVi ? 'Giữ để cuộn, thả để chùng' : 'Hold to reel, release to ease', WIDTH / 2, 206, WIDTH - 20);
      }

      drawPaperRect(ctx, 92, 175, 296, 12, PALETTE.paperLight, { radius: 5, lineWidth: 1.4, shadow: false });
      if (fish) {
        drawPaperRect(ctx, 94, 177, 292 * Math.min(1, fish.progress / fish.required), 8,
          fish.rare ? PALETTE.gold : PALETTE.teal, { radius: 3, lineWidth: 0, shadow: false });
        const fx = 240 + Math.sin(fish.fightTime * 2.1 + fish.phase) * 74;
        const fy = waveTop + 69 + Math.cos(fish.fightTime * 2.8 + fish.phase) * 10;
        drawFish(fx, fy, fish.rare, fish.rare ? 1.08 : 0.9);
        if (fish.rare) {
          ctx.fillStyle = PALETTE.gold;
          ctx.font = `700 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
          ctx.fillText(isVi ? 'CÁ HIẾM' : 'RARE', fx, fy - 35);
        }
      } else {
        ctx.fillStyle = PALETTE.ink;
        ctx.font = `600 ${ui.fs(14)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.fillText(isVi ? 'Mồi đang chờ cá...' : 'Waiting for a bite...', WIDTH / 2, waveTop + 88);
      }

      const rodX = 75;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(rodX, 76);
      ctx.lineTo(rodX + 90, 177);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.paperLight;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rodX + 90, 177);
      ctx.quadraticCurveTo(145, 196, fish ? 240 + Math.sin(fish.fightTime * 2.1 + fish.phase) * 74 : 240, waveTop + 50);
      ctx.stroke();

      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.fillText(reeling ? (isVi ? 'Đang cuộn ↑' : 'Reeling ↑') : (isVi ? 'Đang chùng ↓' : 'Line easing ↓'), 24, 371);
      if (noticeTime > 0 && notice) {
        drawPaperRect(ctx, 14, 190, WIDTH - 28, ui.fs(13) + 14, PALETTE.paperLight, {
          radius: 7,
          lineWidth: 1.5,
          shadowOffsetY: 2,
          shadowBlur: 3,
        });
        ctx.textAlign = 'center';
        ctx.fillStyle = /thoát|đứt|escaped|snapped/i.test(notice) ? PALETTE.danger : PALETTE.accent;
        ctx.font = `700 ${ui.fs(13)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.fillText(notice, WIDTH / 2, 195 + ui.fs(13), WIDTH - 40);
      }
      if (finished) {
        drawPaperBanner(ctx, WIDTH, HEIGHT,
          isVi ? 'Hết giờ!' : "Time's up!",
          isVi ? `${caught} cá · ${score} điểm` : `${caught} fish · ${score} points`);
      }
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.06, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += dt;
      gate.update(dt);
      if (gate.live && !finished) {
        hintTime = Math.max(0, hintTime - dt);
        timeLeft = Math.max(0, timeLeft - dt);
        if (timeLeft <= 0) {
          finishGame();
        } else if (fish) {
          fish.fightTime += dt;
          if (reeling) tension += dt * 30;
          else tension -= dt * 25;
          tension = Math.max(0, Math.min(100, tension));
          pullOffset *= Math.max(0, 1 - dt * 1.15);
          nextJerk -= dt;
          if (nextJerk <= 0) {
            const direction = rng() < 0.52 ? 1 : -1;
            const strength = (fish.rare ? 27 : 19) * pullScale * (0.75 + rng() * 0.5);
            pullOffset = Math.max(-35, Math.min(35, pullOffset + direction * strength));
            nextJerk = (fish.rare ? 0.68 : 0.95) + rng() * (fish.rare ? 0.55 : 0.8);
          }
          const center = 50 + Math.sin(fish.fightTime * 1.55 + fish.phase) * 11 + pullOffset * 0.55;
          const safe = Math.abs(tension - center) <= zoneHalf;
          if (safe) fish.progress += dt;
          else fish.progress = Math.max(0, fish.progress - dt * 0.2);
          if (tension > 96 || tension < 4) brokenTime += dt;
          else brokenTime = Math.max(0, brokenTime - dt * 2);
          if (brokenTime >= 0.42) loseFish();
          else if (fish && fish.progress >= fish.required) landFish();
          else if (fish && fish.fightTime >= fish.escapeAfter && fish.progress < fish.required * 0.4) escapeFish();
        } else {
          nextBite -= dt;
          tension += (50 - tension) * Math.min(1, dt * 2);
          if (nextBite <= 0) startFish();
        }
        noticeTime = Math.max(0, noticeTime - dt);
      }

      updateHud();
      drawScene();
      if (!finished) gate.draw(ctx, WIDTH, HEIGHT);
      rafId = requestAnimationFrame(loop);
    };

    updateHud();
    drawScene();
    gate.draw(ctx, WIDTH, HEIGHT);
    rafId = requestAnimationFrame(loop);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      ui.destroy();
    };
  },
};
