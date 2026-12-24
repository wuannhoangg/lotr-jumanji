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
  playSfx,
  haptic,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 500;
const H = 400;
const DURATION = 30;
const GOAL = 21;
const BLOCK_H = 24;
const ROWS_SHOWN = 11; // older layers scroll off the bottom

const CONTROLS = {
  vi: 'Bấm hoặc nhấn Space để thả khối; canh cho khít',
  en: 'Click or press Space to drop; line it up neatly',
};

export default {
  id: 'stack',
  category: 'action',
  roles: ['trial', 'peril', 'trap'],
  title: { vi: 'Xếp Tháp Giấy', en: 'Paper Tower' },
  subtitle: { vi: 'Canh nhịp, xếp tháp thật cao', en: 'Find the rhythm and build high' },
  controls: CONTROLS,
  controlsTouch: {
    vi: 'Chạm để thả khối',
    en: 'Tap to drop a block',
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
    const tierCuts = difficulty === 'easy'
      ? [0.30, 0.50, 0.66, 0.85]
      : difficulty === 'hard'
        ? [0.42, 0.62, 0.80, 0.96]
        : [0.35, 0.56, 0.74, 0.92];
    const perfectCut = Math.max(0.82, 0.96 - perk.grace * 0.55);
    const colors = [PALETTE.accent, PALETTE.teal, PALETTE.moss, PALETTE.gold, PALETTE.kraft];

    let tower = [{ x: (W - 320) / 2, w: 320, color: PALETTE.kraft }];
    let movingX = 22;
    let direction = rng() < 0.5 ? 1 : -1;
    let elapsed = 0;
    let score = 0;
    let perfects = 0;
    let savedMiss = false;
    let tightFlash = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    const ui = setupCanvas(container, W, H, {
      touchHint: '',
      cursor: 'pointer',
      touchButtons: [{
        label: isVi ? 'THẢ' : 'DROP',
        ariaLabel: isVi ? 'Thả khối giấy' : 'Drop paper block',
        side: 'right',
        primary: true,
        onDown: dropBlock,
      }],
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const paper = createPaperPattern(ctx, '#eee1cc');

    const finish = () => {
      if (finished) return;
      finished = true;
      const ratio = Math.min(1, score / GOAL);
      const exponent = difficulty === 'easy' ? 0.82 : difficulty === 'hard' ? 1.22 : 1;
      const adjusted = Math.pow(Math.max(0, ratio), exponent);
      const tier = adjusted < tierCuts[0] ? 'miss'
        : adjusted < tierCuts[1] ? 'schooler'
          : adjusted < tierCuts[2] ? 'rare'
            : adjusted < tierCuts[3] || tower.length - 1 < GOAL || perfects < 15 ? 'deep'
              : 'krillion';
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      const height = tower.length - 1;
      const summary = isVi
        ? `Xếp ${height} tầng, ${perfects} lần vừa khít.`
        : `Built ${height} layers with ${perfects} tight drops.`;
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score: Math.round(score * 100), summary });
      }, 500);
    };

    function dropBlock() {
      if (finished || !gate.live) return;
      const top = tower[tower.length - 1];
      const width = top.w;
      const left = Math.max(top.x, movingX);
      const right = Math.min(top.x + width, movingX + width);
      const overlap = right - left;

      if (overlap <= 0) {
        if (perk.life > 0 && !savedMiss) {
          savedMiss = true;
          tower.push({ x: top.x, w: top.w, color: colors[tower.length % colors.length], rescued: true });
          score += 0.35;
          playSfx(opts, 'good');
        } else {
          playSfx(opts, 'bad');
          haptic(20);
          finish();
          return;
        }
      } else {
        const precision = Math.min(1, overlap / width);
        const effective = Math.min(1, precision + perk.grace * 0.5);
        if (effective >= perfectCut) {
          perfects++;
          tightFlash = 0.7;
        }
        score += effective;
        tower.push({
          x: left,
          w: overlap,
          color: colors[tower.length % colors.length],
        });
        playSfx(opts, effective >= perfectCut ? 'great' : 'good');
        if (overlap < 12) {
          finish();
          return;
        }
      }

      movingX = 22;
      direction = rng() < 0.5 ? 1 : -1;
    }

    canvas.addEventListener('pointerdown', dropBlock, { signal });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        dropBlock();
      }
    }, { signal });

    const perkLabel = perkWords(isVi, { grace: perk.grace > 0, life: perk.life, slow: perk.slow < 1 });

    const updateHud = () => {
      setHud([
        { label: isVi ? 'Tầng' : 'Layers', value: tower.length - 1, accent: true },
        { label: isVi ? 'Điểm' : 'Score', value: Math.round(score * 100) },
        { label: isVi ? 'Khít' : 'Tight', value: perfects, highlight: perfects >= 5 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(DURATION - elapsed)} s`, danger: elapsed >= DURATION - 6 },
      ]);
    };

    const drawBlock = (x, y, w, color, rescued = false) => {
      drawPaperRect(ctx, x, y, w, BLOCK_H, color, {
        radius: 2,
        lineWidth: 1.4,
        shadowOffsetX: 2,
        shadowOffsetY: 3,
        shadowBlur: 3,
      });
      ctx.strokeStyle = rescued ? PALETTE.gold : 'rgba(58,41,28,0.2)';
      ctx.lineWidth = rescued ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x + 5, y + 4);
      ctx.lineTo(x + Math.max(5, w - 5), y + 4);
      ctx.stroke();
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      gate.update(dt);
      tightFlash = Math.max(0, tightFlash - dt);

      if (gate.live && !finished) {
        elapsed = Math.min(DURATION, elapsed + dt);
        const top = tower[tower.length - 1];
        const travel = Math.max(1, W - 44 - top.w);
        const speed = (155 + Math.min(110, tower.length * 4)) * perk.slow;
        movingX += direction * speed * dt;
        if (movingX <= 22) {
          movingX = 22;
          direction = 1;
        } else if (movingX >= 22 + travel) {
          movingX = 22 + travel;
          direction = -1;
        }
        if (elapsed >= DURATION) finish();
      }

      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      drawPaperPoly(ctx, [[0, 0], [W, 0], [W, 31], [425, 42], [350, 28], [265, 40], [180, 27], [90, 39], [0, 28]], PALETTE.kraft, {
        lineWidth: 1.4,
        shadowOffsetY: 2,
      });
      ctx.fillStyle = 'rgba(90,138,58,0.12)';
      ctx.fillRect(0, H - 34, W, 34);
      drawPaperRect(ctx, 22, H - 38, W - 44, 8, PALETTE.kraft, { radius: 2, lineWidth: 1.3, shadow: false });

      const firstVisible = Math.max(0, tower.length - ROWS_SHOWN);
      for (let i = firstVisible; i < tower.length; i++) {
        const y = H - 52 - (i - firstVisible) * BLOCK_H;
        const block = tower[i];
        drawBlock(block.x, y, block.w, block.color, block.rescued);
      }
      if (!finished) {
        const y = H - 52 - (tower.length - firstVisible) * BLOCK_H;
        const top = tower[tower.length - 1];
        drawBlock(movingX, y, top.w, PALETTE.paperLight);
        ctx.strokeStyle = PALETTE.ink;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(top.x, y + BLOCK_H + 2);
        ctx.lineTo(top.x + top.w, y + BLOCK_H + 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (perkLabel) {
        const size = ui.fs(11);
        ctx.font = `700 ${size}px 'Noto Serif Paper', Georgia, serif`;
        const chipW = Math.min(W - 40, ctx.measureText(perkLabel).width + 18);
        drawPaperRect(ctx, W - chipW - 10, 43, chipW, size + 12, PALETTE.paperLight, {
          radius: 8,
          lineWidth: 1.2,
          shadow: false,
        });
        ctx.fillStyle = PALETTE.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(perkLabel, W - chipW / 2 - 10, 49 + size / 2, chipW - 10);
      }
      if (tightFlash > 0 && !finished) {
        ctx.globalAlpha = Math.min(1, tightFlash * 2);
        ctx.fillStyle = PALETTE.accent;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${ui.fs(22)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.fillText(isVi ? 'KHÍT!' : 'TIGHT!', W / 2, 62 + ui.fs(22) / 2);
        ctx.globalAlpha = 1;
      }

      if (!gate.live) gate.draw(ctx, W, H);
      else if (finished) {
        drawPaperBanner(
          ctx,
          W,
          H,
          isVi ? 'Tháp đã dừng' : 'Tower complete',
          isVi ? `${tower.length - 1} tầng · ${perfects} lần khít` : `${tower.length - 1} layers · ${perfects} tight drops`,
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
