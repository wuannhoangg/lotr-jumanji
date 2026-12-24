// Xà Đèn Rừng Gai / Thornwood Lantern Serpent
// Adapted from DoctorLai/SnakeGame (snake/js/engine.js, MIT License)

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
  haptic,
} from './paper_canvas.js';

const CONTROLS_TOUCH = {
  vi: 'Vuốt hoặc chạm mũi tên để đổi hướng',
  en: 'Swipe or tap an arrow to turn',
};

const GRID = 20;
const COLS = 22;
const ROWS = 20;
const LOGICAL_W = COLS * GRID;
const LOGICAL_H = ROWS * GRID;
const TIME_LIMIT = 45;

const DIRS = {
  LEFT: { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 },
  UP: { dx: 0, dy: -1 },
  DOWN: { dx: 0, dy: 1 },
};

function keyToDir(key) {
  switch (key) {
    case 'ArrowLeft': case 'a': case 'A': return DIRS.LEFT;
    case 'ArrowRight': case 'd': case 'D': return DIRS.RIGHT;
    case 'ArrowUp': case 'w': case 'W': return DIRS.UP;
    case 'ArrowDown': case 's': case 'S': return DIRS.DOWN;
    default: return null;
  }
}

function buildLabyrinthWalls(difficulty) {
  const walls = [];
  if (difficulty === 'hard') {
    // Four symmetric cardboard pillars well clear of center spawn
    const spots = [
      [5, 4], [6, 4], [5, 5],
      [COLS - 6, 4], [COLS - 7, 4], [COLS - 6, 5],
      [5, ROWS - 5], [6, ROWS - 5], [5, ROWS - 6],
      [COLS - 6, ROWS - 5], [COLS - 7, ROWS - 5], [COLS - 6, ROWS - 6],
    ];
    for (const [x, y] of spots) walls.push({ x, y });
  } else if (difficulty === 'normal') {
    const spots = [[5, 5], [COLS - 6, 5], [5, ROWS - 6], [COLS - 6, ROWS - 6]];
    for (const [x, y] of spots) walls.push({ x, y });
  }
  return walls;
}

function placePhial(rng, occupied) {
  for (let tries = 0; tries < 800; tries++) {
    const x = 1 + Math.floor(rng() * (COLS - 2));
    const y = 1 + Math.floor(rng() * (ROWS - 2));
    if (!occupied.some((c) => c.x === x && c.y === y)) {
      return { x, y };
    }
  }
  return { x: Math.floor(COLS / 2), y: Math.floor(ROWS / 2) };
}

export default {
  id: 'snake',
  category: 'action',
  roles: ['trial', 'peril', 'boon'],
  title: {
    vi: 'Xà Đèn Rừng Gai',
    en: 'Thornwood Lantern Serpent',
  },
  subtitle: {
    vi: 'Nhặt đủ Bình Ánh Sáng trước khi hết giờ',
    en: 'Gather all Light Vials before time runs out',
  },
  controls: {
    vi: 'Mũi tên / WASD: đổi hướng',
    en: 'Arrows / WASD: turn',
  },
  controlsTouch: CONTROLS_TOUCH,
  credit: 'Adapted from DoctorLai/SnakeGame (MIT)',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = opts.difficulty === 'hard' ? 'hard' : opts.difficulty === 'easy' ? 'easy' : 'normal';
    const target = difficulty === 'hard' ? 10 : difficulty === 'easy' ? 6 : 8;
    const baseTickMs = difficulty === 'hard' ? 108 : difficulty === 'easy' ? 150 : 124;
    // Vials needed for [schooler, rare, deep, krillion]; schooler == target. Krillion means a
    // near-flawless 45s run (about 1.9 s per vial with a 28-cell snake and no crash).
    const tierCuts = difficulty === 'hard' ? [10, 16, 22, 28]
      : difficulty === 'easy' ? [6, 10, 14, 18]
        : [8, 13, 18, 24];
    const rng = makeRng(opts.seed ?? 42);

    const walls = buildLabyrinthWalls(difficulty);
    const startDir = rng() < 0.5 ? DIRS.RIGHT : DIRS.DOWN;
    const startX = Math.floor(COLS / 2);
    const startY = Math.floor(ROWS / 2);

    const snake = {
      dx: startDir.dx,
      dy: startDir.dy,
      cells: [
        { x: startX, y: startY },
        { x: startX - startDir.dx, y: startY - startDir.dy },
        { x: startX - startDir.dx * 2, y: startY - startDir.dy * 2 },
        { x: startX - startDir.dx * 3, y: startY - startDir.dy * 3 },
      ],
      maxCells: 4,
    };

    const dirQueue = [];
    const queueDir = (d) => {
      if (!d) return;
      const ref = dirQueue.length > 0 ? dirQueue[dirQueue.length - 1] : { dx: snake.dx, dy: snake.dy };
      if (d.dx === -ref.dx && d.dy === -ref.dy) return;
      if (d.dx === ref.dx && d.dy === ref.dy) return;
      if (dirQueue.length < 2) dirQueue.push(d);
    };

    const ui = setupCanvas(container, LOGICAL_W, LOGICAL_H, {
      touchHint: '',
      touchButtons: [
        { side: 'left', dir: 'left', label: '◀', ariaLabel: isVi ? 'Trái' : 'Left', onDown: () => queueDir(DIRS.LEFT) },
        { side: 'left', dir: 'up', label: '▲', ariaLabel: isVi ? 'Lên' : 'Up', onDown: () => queueDir(DIRS.UP) },
        { side: 'left', dir: 'down', label: '▼', ariaLabel: isVi ? 'Xuống' : 'Down', onDown: () => queueDir(DIRS.DOWN) },
        { side: 'left', dir: 'right', label: '▶', ariaLabel: isVi ? 'Phải' : 'Right', onDown: () => queueDir(DIRS.RIGHT) },
      ],
    });
    const { ctx, canvas, setHud, signal } = ui;
    // The snake only moves once the player has tapped and the 3-2-1 count is over; queued
    // swipes from the waiting phase are dropped so the first move is deliberate.
    const gate = createReadyGate(ui, { isVi, onGo: () => { dirQueue.length = 0; } });
    const paperPat = createPaperPattern(ctx, PALETTE.paper);

    let phial = placePhial(rng, [...snake.cells, ...walls]);
    let collected = 0;
    let timeLeft = TIME_LIMIT;
    let accum = 0;
    let elapsed = 0;
    let finished = false;
    let doneCalled = false;
    let endReason = '';
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;
    const sparkles = [];

    const computeTickMs = () => {
      // Speed up gently as the wyrm grows (adapted from SnakeEngine.computeSpeed)
      const bonus = Math.min(36, Math.floor((snake.cells.length - 4) * 2.4));
      return Math.max(78, baseTickMs - bonus);
    };

    const finishGame = (reason) => {
      if (finished) return;
      finished = true;
      endReason = reason;
      if (reason !== 'time') haptic(20);

      const tier = tierFromThresholds(collected, tierCuts);
      const score = Math.round(collected * 100 + Math.max(0, timeLeft) * 2);

      if (tier === 'miss') playSfx(opts, 'bad');
      else playSfx(opts, tier === 'krillion' || tier === 'deep' ? 'great' : 'good');

      const summary = isVi
        ? `Nhặt được ${collected}/${target} Bình Ánh Sáng (${reason === 'time' ? 'hết giờ' : 'chạm chướng ngại'}).`
        : `Gathered ${collected}/${target} Light Vials (${reason === 'time' ? 'time up' : 'collision'}).`;

      finishTimer = setTimeout(() => {
        if (!doneCalled) {
          doneCalled = true;
          opts.done?.({ tier, score, summary });
        }
      }, 550);
    };

    const step = () => {
      if (dirQueue.length > 0) {
        const next = dirQueue.shift();
        snake.dx = next.dx;
        snake.dy = next.dy;
      }

      const head = snake.cells[0];
      const nx = head.x + snake.dx;
      const ny = head.y + snake.dy;

      // Outer cardboard walls (cell 0 and COLS-1 / ROWS-1 are border walls? No, 0..COLS-1 is playable inside outer frame)
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
        finishGame('wall');
        return;
      }
      if (walls.some((w) => w.x === nx && w.y === ny)) {
        finishGame('wall');
        return;
      }

      // Check self collision (ignore tail tip if not growing this tick)
      const willEat = nx === phial.x && ny === phial.y;
      const checkLen = willEat ? snake.cells.length : snake.cells.length - 1;
      for (let i = 0; i < checkLen; i++) {
        if (snake.cells[i].x === nx && snake.cells[i].y === ny) {
          finishGame('self');
          return;
        }
      }

      snake.cells.unshift({ x: nx, y: ny });
      if (willEat) {
        snake.maxCells += 1;
        collected += 1;
        playSfx(opts, 'good');
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8 + rng() * 0.4;
          sparkles.push({
            x: (nx + 0.5) * GRID,
            y: (ny + 0.5) * GRID,
            vx: Math.cos(ang) * (35 + rng() * 35),
            vy: Math.sin(ang) * (35 + rng() * 35),
            life: 0.45,
          });
        }
        phial = placePhial(rng, [...snake.cells, ...walls]);
      } else if (snake.cells.length > snake.maxCells) {
        snake.cells.pop();
      }
    };

    // Keyboard & swipe listeners
    window.addEventListener('keydown', (e) => {
      const d = keyToDir(e.key);
      if (d) {
        e.preventDefault();
        queueDir(d);
      }
    }, { signal });

    // Swipe turns the moment the finger has travelled ~24px (no need to lift), and one long
    // drag can chain several turns. A plain tap does nothing.
    const SWIPE_DIRS = { left: DIRS.LEFT, right: DIRS.RIGHT, up: DIRS.UP, down: DIRS.DOWN };
    attachPointerControls(canvas, {
      signal,
      width: LOGICAL_W,
      height: LOGICAL_H,
      swipeThreshold: 18,
      onSwipe: (dir) => queueDir(SWIPE_DIRS[dir]),
    });

    const drawScene = () => {
      ctx.fillStyle = paperPat;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle parchment grid lines
      ctx.save();
      ctx.strokeStyle = 'rgba(58,41,28,0.08)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * GRID, 0);
        ctx.lineTo(c * GRID, LOGICAL_H);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * GRID);
        ctx.lineTo(LOGICAL_W, r * GRID);
        ctx.stroke();
      }
      ctx.restore();

      // Cardboard labyrinth frame corners
      drawPaperPoly(ctx, [[0, 0], [30, 0], [0, 30]], PALETTE.kraft, { shadow: false, lineWidth: 1.2 });
      drawPaperPoly(ctx, [[LOGICAL_W, 0], [LOGICAL_W - 30, 0], [LOGICAL_W, 30]], PALETTE.kraft, { shadow: false, lineWidth: 1.2 });
      drawPaperPoly(ctx, [[0, LOGICAL_H], [30, LOGICAL_H], [0, LOGICAL_H - 30]], PALETTE.kraft, { shadow: false, lineWidth: 1.2 });
      drawPaperPoly(ctx, [[LOGICAL_W, LOGICAL_H], [LOGICAL_W - 30, LOGICAL_H], [LOGICAL_W, LOGICAL_H - 30]], PALETTE.kraft, { shadow: false, lineWidth: 1.2 });

      // Inner cardboard walls
      for (const w of walls) {
        drawPaperRect(ctx, w.x * GRID + 1, w.y * GRID + 1, GRID - 2, GRID - 2, PALETTE.kraft, {
          radius: 3,
          lineWidth: 1.6,
          stitch: true,
        });
      }

      // Glowing light vial
      const px = (phial.x + 0.5) * GRID;
      const py = (phial.y + 0.5) * GRID;
      const pulse = 1 + Math.sin(elapsed * 6) * 0.14;
      ctx.save();
      const grad = ctx.createRadialGradient(px, py, 2, px, py, 16 * pulse);
      grad.addColorStop(0, 'rgba(255,250,240,0.95)');
      grad.addColorStop(0.5, 'rgba(217,163,58,0.45)');
      grad.addColorStop(1, 'rgba(217,163,58,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, 16 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawPaperPoly(
        ctx,
        [
          [px, py - 8],
          [px + 6, py - 1],
          [px + 4, py + 7],
          [px - 4, py + 7],
          [px - 6, py - 1],
        ],
        PALETTE.paperLight,
        { stroke: PALETTE.teal, lineWidth: 1.6, shadowOffsetX: 1.5, shadowOffsetY: 2 }
      );
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(px, py + 1, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Lantern-rope wyrm body (tail -> head)
      for (let i = snake.cells.length - 1; i >= 0; i--) {
        const c = snake.cells[i];
        const cx = c.x * GRID;
        const cy = c.y * GRID;
        if (i === 0) {
          // Folded paper wyrm head
          drawPaperRect(ctx, cx + 1, cy + 1, GRID - 2, GRID - 2, PALETTE.moss, {
            radius: 6,
            lineWidth: 1.8,
            shadowOffsetX: 2,
            shadowOffsetY: 3,
          });
          // Eyes
          const ex1 = cx + GRID * 0.5 + snake.dx * 3 - snake.dy * 4;
          const ey1 = cy + GRID * 0.5 + snake.dy * 3 - snake.dx * 4;
          const ex2 = cx + GRID * 0.5 + snake.dx * 3 + snake.dy * 4;
          const ey2 = cy + GRID * 0.5 + snake.dy * 3 + snake.dx * 4;
          ctx.fillStyle = PALETTE.gold;
          ctx.beginPath();
          ctx.arc(ex1, ey1, 2.3, 0, Math.PI * 2);
          ctx.arc(ex2, ey2, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = PALETTE.ink;
          ctx.beginPath();
          ctx.arc(ex1, ey1, 1.1, 0, Math.PI * 2);
          ctx.arc(ex2, ey2, 1.1, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const isLanternNode = i % 3 === 0;
          const fill = isLanternNode ? PALETTE.gold : (i % 2 === 0 ? PALETTE.moss : '#6e9b4a');
          const inset = i === snake.cells.length - 1 ? 3.5 : 2;
          drawPaperRect(ctx, cx + inset, cy + inset, GRID - inset * 2, GRID - inset * 2, fill, {
            radius: 5,
            lineWidth: 1.4,
            shadowOffsetX: 1.5,
            shadowOffsetY: 2.5,
            shadowBlur: 3,
          });
        }
      }

      // Sparkles
      for (const s of sparkles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life / 0.45);
        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (finished) {
        drawPaperBanner(
          ctx,
          LOGICAL_W,
          LOGICAL_H,
          isVi ? (collected >= target ? 'Ra khỏi mê cung!' : 'Dừng bước!') : (collected >= target ? 'Labyrinth Cleared!' : 'Game over'),
          isVi ? `Bình Ánh Sáng: ${collected}/${target}` : `Vials: ${collected}/${target}`
        );
      }
    };

    const updateHud = () => {
      setHud([
        { label: isVi ? 'Bình sáng' : 'Vials', value: `${collected}/${target}`, highlight: collected >= target },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 8 },
      ]);
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.08);
      lastTs = ts;
      elapsed += dt;

      for (let i = sparkles.length - 1; i >= 0; i--) {
        sparkles[i].x += sparkles[i].vx * dt;
        sparkles[i].y += sparkles[i].vy * dt;
        sparkles[i].life -= dt;
        if (sparkles[i].life <= 0) sparkles.splice(i, 1);
      }

      gate.update(dt);
      if (!finished && gate.live) {
        timeLeft = Math.max(0, timeLeft - dt);
        if (timeLeft <= 0) {
          finishGame('time');
        } else {
          accum += dt * 1000;
          const tickMs = computeTickMs();
          while (accum >= tickMs && !finished) {
            accum -= tickMs;
            step();
          }
        }
      }

      updateHud();
      drawScene();
      if (!finished) gate.draw(ctx, LOGICAL_W, LOGICAL_H);
      rafId = requestAnimationFrame(loop);
    };

    updateHud();
    drawScene();
    gate.draw(ctx, LOGICAL_W, LOGICAL_H);
    rafId = requestAnimationFrame(loop);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      ui.destroy();
    };
  },
};
