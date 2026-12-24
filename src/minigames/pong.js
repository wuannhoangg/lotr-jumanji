// Adapted from LittleJS Arcade Pong (https://github.com/KilledByAPixel/LittleJSArcade) Copyright (c) 2026 Frank Force, MIT License. Game logic reimplemented for Chronicles of the Paper Ring.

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
const H = 400;
const GAME_SECONDS = 35;
const WIN_SCORE = 5;
const PADDLE_X = 38;
const PADDLE_W = 16;
const PADDLE_H = 84;
const BALL_R = 9;
const WALL_Y = 166;
const MAX_BALL_SPEED = 510;

export default {
  id: 'pong',
  category: 'action',
  roles: ['trial', 'peril', 'trap', 'gate'],
  title: { vi: 'Bóng Bàn Giấy', en: 'Paper Pong' },
  subtitle: { vi: 'Đỡ bóng, nhắm góc, ghi điểm', en: 'Return the ball and aim your shots' },
  controls: {
    vi: '↑ / ↓ hoặc W / S để di chuyển · Chuột kéo vợt',
    en: '↑ / ↓ or W / S to move · Move the mouse to guide your paddle',
  },
  controlsTouch: {
    vi: 'Kéo trên sân hoặc chạm nút LÊN / XUỐNG',
    en: 'Drag on the court or tap UP / DOWN',
  },
  credit: 'Adapted from LittleJS Arcade Pong (MIT); gameplay reimplemented as an original papercraft minigame.',
  howto: {
    goal: {
      vi: 'Đỡ bóng qua vợt quái giấy, ghi nhiều điểm hơn trước khi hết giờ.',
      en: 'Return the ball past the paper monster and score more before time runs out.',
    },
    steps: [
      { vi: 'Di chuyển vợt giấy để đón bóng.', en: 'Move your paper paddle into the ball’s path.' },
      { vi: 'Đỡ bóng gần mép vợt để đổi hướng mạnh hơn.', en: 'Hit near a paddle edge to change the ball’s angle.' },
      { vi: 'Bóng nhanh dần sau mỗi lần chạm vợt.', en: 'The ball speeds up after each paddle hit.' },
      { vi: 'Đạt 5 điểm hoặc dẫn trước khi hết 35 giây.', en: 'Reach 5 points or lead when the 35-second timer ends.' },
    ],
    pc: {
      vi: '↑ / ↓ hoặc W / S: di chuyển · Chuột: đưa vợt theo con trỏ',
      en: '↑ / ↓ or W / S: move · Mouse: guide the paddle with the cursor',
    },
    touch: {
      vi: 'Kéo dọc sân hoặc chạm nút LÊN / XUỐNG bên dưới',
      en: 'Drag vertically on the court or tap UP / DOWN below',
    },
    tiers: {
      vi: 'Dẫn điểm để lên hạng; Krillion cần thắng gần như trọn vẹn.',
      en: 'Lead to earn a tier; Krillion requires an almost flawless win.',
    },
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
    const basePaddleH = PADDLE_H * (1 + perk.grace * 1.4);
    const aiSpeed = difficulty === 'easy' ? 165 : difficulty === 'hard' ? 285 : 215;
    const aiError = difficulty === 'easy' ? 100 : difficulty === 'hard' ? 52 : 74;
    const touchButtons = [
      {
        side: 'left',
        dir: 'up',
        label: isVi ? '▲ LÊN' : '▲ UP',
        ariaLabel: isVi ? 'Di chuyển vợt lên' : 'Move paddle up',
        onDown: () => { input.pointerY = null; input.up = true; },
        onUp: () => { input.up = false; },
      },
      {
        side: 'left',
        dir: 'down',
        label: isVi ? '▼ XUỐNG' : '▼ DOWN',
        ariaLabel: isVi ? 'Di chuyển vợt xuống' : 'Move paddle down',
        onDown: () => { input.pointerY = null; input.down = true; },
        onUp: () => { input.down = false; },
      },
    ];
    const ui = setupCanvas(container, W, H, {
      touchButtons,
      touchHint: isVi ? 'Kéo vợt theo đường bóng' : 'Guide your paddle into the ball’s path',
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const player = { y: 0, vy: 0 };
    const rival = { y: 0, vy: 0 };
    const ball = { x: W / 2, y: 0, vx: 0, vy: 0, spin: 0 };
    const input = { up: false, down: false, pointerY: null };
    let playerScore = 0;
    let rivalScore = 0;
    let livesLeft = perk.life;
    let timeLeft = GAME_SECONDS;
    let serveLeft = 0;
    let serveDirection = 1;
    let aiErrorOffset = 0;
    let rallyHits = 0;
    let lastTs = null;
    let rafId = null;
    let finishTimer = null;
    let finished = false;
    let doneCalled = false;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const paddleLimit = (height) => H / 2 - height / 2 - 31;
    const playerPaddleH = () => basePaddleH;
    const rivalPaddleH = () => PADDLE_H;

    function serve(direction) {
      ball.x = W / 2;
      ball.y = 0;
      ball.vx = 0;
      ball.vy = 0;
      ball.spin = 0;
      serveDirection = direction;
      serveLeft = 0.62;
      aiErrorOffset = (rng() * 2 - 1) * aiError;
      rival.y = clamp(rival.y, -paddleLimit(rivalPaddleH()), paddleLimit(rivalPaddleH()));
    }

    function launchBall() {
      const vertical = (rng() * 2 - 1) * 0.22;
      const speed = 268;
      ball.vx = serveDirection * speed * Math.cos(vertical);
      ball.vy = speed * Math.sin(vertical);
      rallyHits = 0;
      playSfx(opts, 'shoot');
    }

    function foldedY(y) {
      const limit = WALL_Y - BALL_R;
      const span = limit * 2;
      let folded = ((y + limit) % (span * 2) + span * 2) % (span * 2);
      if (folded > span) folded = span * 2 - folded;
      return folded - limit;
    }

    function predictRivalY() {
      if (ball.vx <= 0) return 0;
      const targetX = W - PADDLE_X - PADDLE_W / 2 - BALL_R;
      const travel = Math.max(0, (targetX - ball.x) / ball.vx);
      return foldedY(ball.y + ball.vy * travel) + aiErrorOffset;
    }

    function movePaddles(dt) {
      const previousY = player.y;
      const limit = paddleLimit(playerPaddleH());
      if (input.pointerY !== null) {
        const difference = input.pointerY - player.y;
        const step = 510 * dt;
        player.y += clamp(difference, -step, step);
      } else {
        const direction = Number(input.down) - Number(input.up);
        player.y += direction * 430 * dt;
      }
      player.y = clamp(player.y, -limit, limit);
      player.vy = dt > 0 ? (player.y - previousY) / dt : 0;

      const previousRivalY = rival.y;
      const target = predictRivalY();
      const maxStep = aiSpeed * dt;
      rival.y += clamp(target - rival.y, -maxStep, maxStep);
      rival.y = clamp(rival.y, -paddleLimit(rivalPaddleH()), paddleLimit(rivalPaddleH()));
      rival.vy = dt > 0 ? (rival.y - previousRivalY) / dt : 0;
    }

    function scorePoint(forPlayer) {
      if (forPlayer) {
        playerScore += 1;
        playSfx(opts, 'good');
        serve(1);
      } else if (livesLeft > 0) {
        livesLeft -= 1;
        playSfx(opts, 'great');
        serve(-1);
      } else {
        rivalScore += 1;
        playSfx(opts, 'bad');
        haptic(20);
        serve(-1);
      }
      if (playerScore >= WIN_SCORE || rivalScore >= WIN_SCORE) finishGame();
    }

    function bounceOff(paddle, dirX, height) {
      const offset = clamp((ball.y - paddle.y) / (height / 2 + BALL_R), -1, 1);
      const angle = offset * 1.08;
      const speed = Math.min(MAX_BALL_SPEED, Math.hypot(ball.vx, ball.vy) + 24);
      ball.vx = dirX * Math.cos(angle) * speed;
      ball.vy = Math.sin(angle) * speed;
      ball.spin = clamp(-paddle.vy * 0.0015 * dirX, -1.35, 1.35);
      ball.x = dirX > 0 ? PADDLE_X + PADDLE_W / 2 + BALL_R : W - PADDLE_X - PADDLE_W / 2 - BALL_R;
      rallyHits += 1;
      playSfx(opts, 'tick');
    }

    function finishGame() {
      if (finished) return;
      finished = true;
      const margin = playerScore - rivalScore;
      const cuts = difficulty === 'easy' ? [-1, 1, 2, 4]
        : difficulty === 'hard' ? [1, 2, 3, 4]
          : [0, 1, 2, 4];
      let tier = margin < cuts[0] ? 'miss'
        : margin < cuts[1] ? 'schooler'
          : margin < cuts[2] ? 'rare'
            : margin < cuts[3] ? 'deep'
              : 'krillion';
      if (tier === 'krillion' && (playerScore < WIN_SCORE || rivalScore > 1)) tier = 'deep';
      const summary = isVi
        ? `${playerScore > rivalScore ? 'Thắng' : playerScore === rivalScore ? 'Hòa' : 'Thua'} ${playerScore}–${rivalScore}.`
        : `${playerScore > rivalScore ? 'Won' : playerScore === rivalScore ? 'Drew' : 'Lost'} ${playerScore}–${rivalScore}.`;
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score: playerScore, summary });
      }, 700);
    }

    function onKeyDown(event) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'ArrowUp' || event.code === 'KeyW') {
        event.preventDefault();
        input.pointerY = null;
        input.up = true;
      } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        event.preventDefault();
        input.pointerY = null;
        input.down = true;
      }
    }
    function onKeyUp(event) {
      if (event.code === 'ArrowUp' || event.code === 'KeyW') input.up = false;
      if (event.code === 'ArrowDown' || event.code === 'KeyS') input.down = false;
    }
    function onPointerMove(event) {
      if (event.pointerType === 'mouse') {
        const rect = canvas.getBoundingClientRect();
        input.pointerY = ((event.clientY - rect.top) / rect.height) * H - H / 2;
      }
    }
    function clearInput() {
      input.up = false;
      input.down = false;
    }
    window.addEventListener('keydown', onKeyDown, { signal });
    window.addEventListener('keyup', onKeyUp, { signal });
    window.addEventListener('blur', clearInput, { signal });
    canvas.addEventListener('pointermove', onPointerMove, { signal });
    let dragBase = 0;
    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      // Mouse: paddle goes to the cursor. Touch: relative drag, so the finger never covers the paddle.
      onDown: (point) => {
        if (point.type === 'mouse') input.pointerY = point.y - H / 2;
        else dragBase = player.y;
      },
      onMove: (point) => {
        if (point.type === 'mouse') return;
        const limit = paddleLimit(playerPaddleH());
        input.pointerY = clamp(dragBase + point.dy * 1.25, -limit, limit);
      },
    });

    function drawPaddle(x, y, height, color, monster = false) {
      ctx.save();
      ctx.translate(x, H / 2 + y);
      if (monster) {
        drawPaperPoly(ctx, [[-7, -height / 2 + 10], [-17, -height / 2 - 4], [-4, -height / 2 + 2]], PALETTE.accent, { lineWidth: 1.4, shadow: false });
        drawPaperPoly(ctx, [[7, -height / 2 + 10], [17, -height / 2 - 4], [4, -height / 2 + 2]], PALETTE.accent, { lineWidth: 1.4, shadow: false });
      }
      drawPaperRect(ctx, -PADDLE_W / 2, -height / 2, PADDLE_W, height, color, {
        radius: 5, lineWidth: 2, shadowOffsetY: 3, shadowBlur: 4, stitch: true,
      });
      if (monster) {
        ctx.fillStyle = PALETTE.paperLight;
        ctx.fillRect(-5, -height / 2 + 16, 3, 5);
        ctx.fillRect(2, -height / 2 + 16, 3, 5);
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(-4, -height / 2 + 17, 2, 3);
        ctx.fillRect(3, -height / 2 + 17, 2, 3);
      } else {
        drawPaperPoly(ctx, [[-5, -height / 2 + 12], [0, -height / 2 + 5], [5, -height / 2 + 12]], PALETTE.paperLight, { lineWidth: 1, shadow: false });
      }
      ctx.restore();
    }

    function updateHud() {
      const perks = perkWords(isVi, { life: livesLeft, slow: perk.slow < 0.999, grace: perk.grace > 0 });
      setHud([
        { label: isVi ? 'Bạn' : 'You', value: playerScore, accent: true },
        { label: isVi ? 'Quái' : 'Monster', value: rivalScore },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 6 },
        ...(perks ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perks, highlight: true }] : []),
      ]);
    }

    function draw() {
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(0, 0, W, H);
      drawPaperPoly(ctx, [[0, 0], [W, 0], [W, 38], [438, 31], [350, 42], [258, 31], [168, 42], [78, 31], [0, 39]], PALETTE.kraft, { lineWidth: 1.5, shadow: false });
      drawPaperRect(ctx, 19, 51, W - 38, H - 83, PALETTE.paperLight, { radius: 10, lineWidth: 2, shadowOffsetY: 3, shadowBlur: 5 });

      ctx.save();
      ctx.strokeStyle = 'rgba(58,41,28,0.42)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 60);
      ctx.lineTo(W / 2, H - 37);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(58,41,28,0.25)';
      ctx.beginPath();
      ctx.arc(W / 2, H / 2 + 5, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = "700 40px 'Noto Serif Paper', Georgia, serif";
      ctx.fillStyle = PALETTE.teal;
      ctx.fillText(String(playerScore), W / 2 - 38, 72);
      ctx.fillStyle = PALETTE.accent;
      ctx.fillText(String(rivalScore), W / 2 + 38, 72);
      ctx.restore();

      drawPaddle(PADDLE_X, player.y, playerPaddleH(), PALETTE.teal);
      drawPaddle(W - PADDLE_X, rival.y, rivalPaddleH(), PALETTE.accent, true);

      if (serveLeft > 0 && !finished) {
        ctx.save();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ball.x, H / 2 + ball.y, 14 + (0.62 - serveLeft) * 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(ball.x, H / 2 + ball.y);
        ctx.rotate(Math.atan2(ball.vy, ball.vx) * 0.16);
        const r = BALL_R * 1.3;
        drawPaperPoly(ctx, [[0, -r], [r, 0], [0, r], [-r, 0]], PALETTE.gold, { lineWidth: 1.8, shadowOffsetY: 2, shadowBlur: 3 });
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(isVi ? `Chạm vợt: ${rallyHits}` : `Rally hits: ${rallyHits}`, W / 2, H - 16);
      ctx.restore();

      if (!gate.live && !finished) gate.draw(ctx, W, H);
      if (finished) {
        const result = playerScore > rivalScore ? (isVi ? 'Bạn thắng!' : 'You win!')
          : playerScore === rivalScore ? (isVi ? 'Hòa điểm' : 'Draw')
            : (isVi ? 'Quái giấy thắng' : 'The monster wins');
        drawPaperBanner(ctx, W, H, result, `${playerScore} : ${rivalScore}`);
      }
      updateHud();
    }

    function update(dt) {
      gate.update(dt);
      if (!gate.live || finished) return;

      timeLeft = Math.max(0, timeLeft - dt);
      movePaddles(dt);
      if (serveLeft > 0) {
        serveLeft = Math.max(0, serveLeft - dt);
        if (serveLeft === 0) launchBall();
      } else {
        const gameDt = dt * perk.slow;
        ball.x += ball.vx * gameDt;
        ball.y += ball.vy * gameDt;
        if (ball.spin) {
          const angle = ball.spin * gameDt;
          const vx = ball.vx * Math.cos(angle) - ball.vy * Math.sin(angle);
          ball.vy = ball.vx * Math.sin(angle) + ball.vy * Math.cos(angle);
          ball.vx = vx;
          ball.spin *= Math.exp(-1.35 * gameDt);
        }

        if (ball.y < -WALL_Y + BALL_R) {
          ball.y = -WALL_Y + BALL_R;
          ball.vy = Math.abs(ball.vy);
          playSfx(opts, 'tick');
        } else if (ball.y > WALL_Y - BALL_R) {
          ball.y = WALL_Y - BALL_R;
          ball.vy = -Math.abs(ball.vy);
          playSfx(opts, 'tick');
        }

        const pHalf = playerPaddleH() / 2;
        const rHalf = rivalPaddleH() / 2;
        if (ball.vx < 0 && ball.x - BALL_R <= PADDLE_X + PADDLE_W / 2
          && ball.x > PADDLE_X - PADDLE_W / 2
          && Math.abs(ball.y - player.y) <= pHalf + BALL_R) {
          bounceOff(player, 1, playerPaddleH());
        } else if (ball.vx > 0 && ball.x + BALL_R >= W - PADDLE_X - PADDLE_W / 2
          && ball.x < W - PADDLE_X + PADDLE_W / 2
          && Math.abs(ball.y - rival.y) <= rHalf + BALL_R) {
          bounceOff(rival, -1, rivalPaddleH());
        }

        if (ball.x < -BALL_R) scorePoint(false);
        else if (ball.x > W + BALL_R) scorePoint(true);
      }

      if (timeLeft <= 0 && !finished) finishGame();
    }

    function loop(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = clamp((ts - lastTs) / 1000, 0, 0.05);
      lastTs = ts;
      update(dt);
      draw();
      if (!finished) rafId = requestAnimationFrame(loop);
    }

    serve(1);
    updateHud();
    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      ui.destroy();
    };
  },
};
