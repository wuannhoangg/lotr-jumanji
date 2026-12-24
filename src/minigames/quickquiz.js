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
  isTouchDevice,
} from './paper_canvas.js';
import { perkWords } from './howto.js';
import { gridView } from '../spectate.js';
import triviaEn from '../data/trivia_en.js';
import triviaVi from '../data/trivia_vi.js';

const W = 360;
const H = 480;
const QUESTION_COUNT = 7;
const ROUND_SECONDS = 12;
const FEEDBACK_SECONDS = 1.15;
const TIERS = ['miss', 'schooler', 'rare', 'deep', 'krillion'];

function shuffle(items, rng) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(word).width > maxWidth) {
      if (line) lines.push(line);
      line = '';
      let part = '';
      for (const char of word) {
        if (part && ctx.measureText(part + char).width > maxWidth) {
          lines.push(part);
          part = char;
        } else part += char;
      }
      line = part;
      continue;
    }
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export default {
  id: 'quickquiz',
  category: 'quiz',
  roles: ['trial', 'peril', 'boon', 'trap', 'gate'],
  title: { vi: 'Đố Nhanh Giấy', en: 'Paper Quick Quiz' },
  subtitle: { vi: 'Bảy câu hỏi, trả lời thật nhanh', en: 'Seven questions, answer fast' },
  controls: {
    vi: 'Chọn đáp án hoặc nhấn phím 1 đến 4',
    en: 'Choose an answer or press 1 to 4',
  },
  controlsTouch: {
    vi: 'Chạm vào đáp án',
    en: 'Tap an answer',
  },
  credit: 'Trivia questions from Open Trivia Database; original game by Chronicles of the Paper Ring',

  mount(container, opts = {}) {
    if (!opts.live) {
      renderSpectator(container, this, opts.lang);
      return () => {};
    }

    const isVi = opts.lang !== 'en';
    const difficulty = ['easy', 'normal', 'hard'].includes(opts.difficulty) ? opts.difficulty : 'normal';
    const rng = makeRng(opts.seed ?? 404);
    const perk = perkOf(opts);
    const source = isVi && Array.isArray(triviaVi) && triviaVi.length ? triviaVi : triviaEn;
    const rows = source.filter((q) =>
      q && typeof q.q === 'string' && typeof q.a === 'string' &&
      Array.isArray(q.w) && q.w.length >= 3 && typeof q.d === 'string');
    const pool = difficulty === 'easy'
      ? rows.filter((q) => q.d === 'e')
      : difficulty === 'hard'
        ? rows.filter((q) => q.d === 'm' || q.d === 'h')
        : rows.filter((q) => q.d === 'e' || q.d === 'm');
    const selected = shuffle(pool.length >= QUESTION_COUNT ? pool : rows, rng).slice(0, QUESTION_COUNT);
    const rounds = selected.map((q) => ({
      q: q.q,
      a: q.a,
      choices: shuffle([q.a, ...q.w.slice(0, 3)].map((text, i) => ({ text, correct: i === 0 })), rng),
    }));

    // Phones show the four answers as DOM buttons; the canvas then holds only the question.
    const touchUi = isTouchDevice();
    const viewH = touchUi ? 252 : H;
    const ui = setupCanvas(container, W, viewH, {
      touchLayout: 'answers',
      touchButtons: Array.from({ length: 4 }, (_, i) => ({
        label: `${i + 1}. ${isVi ? 'Đáp án' : 'Answer'} ${i + 1}`,
        ariaLabel: `${isVi ? 'Đáp án' : 'Answer'} ${i + 1}`,
        grow: true,
        onDown: () => answer(i),
      })),
      touchHint: '',
    });
    const { ctx, canvas, setHud, signal } = ui;
    const gate = createReadyGate(ui, { isVi });
    const baseTime = ROUND_SECONDS + perk.grace * 12;
    let index = 0;
    let score = 0;
    let correctCount = 0;
    let streak = 0;
    let bestStreak = 0;
    let livesLeft = perk.life;
    let timeLeft = baseTime;
    let answerElapsed = 0;
    let feedbackLeft = 0;
    let feedback = null;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;
    let luckRound = Math.floor(rng() * QUESTION_COUNT);
    let luckChoice = -1;

    function current() {
      return rounds[Math.min(index, QUESTION_COUNT - 1)];
    }

    function removeLuckOption(roundIndex) {
      if (perk.luck <= 0 || roundIndex !== luckRound) return -1;
      const wrong = current().choices
        .map((choice, i) => choice.correct ? -1 : i)
        .filter((i) => i >= 0);
      luckChoice = wrong[Math.floor(rng() * wrong.length)] ?? -1;
      return luckChoice;
    }

    function watchState() {
      const g = gridView(2, 2, 1);
      current().choices.forEach((choice, i) => {
        g.t[i] = String(i + 1);
        g.k[i] = choice.correct && feedback ? 7 : feedback?.pick === i ? 9 : 1;
      });
      return {
        g: [g],
        h: [
          { label: isVi ? 'Câu' : 'Question', value: `${Math.min(index + 1, QUESTION_COUNT)}/${QUESTION_COUNT}` },
          { label: isVi ? 'Điểm' : 'Score', value: score },
        ],
        n: feedback
          ? (feedback.ok
            ? (isVi ? 'Đúng!' : 'Correct!')
            : `${isVi ? 'Đáp án đúng:' : 'Correct answer:'} ${current().a}`)
          : current().q,
      };
    }

    function notifyWatchers() {
      opts.watch?.(watchState);
    }

    function updateHud() {
      const perkLabel = perkWords(isVi, { life: livesLeft, grace: perk.grace > 0, luck: perk.luck > 0, gain: perk.gain > 1 });
      setHud([
        { label: isVi ? 'Câu' : 'Question', value: `${Math.min(index + 1, QUESTION_COUNT)}/${QUESTION_COUNT}` },
        { label: isVi ? 'Điểm' : 'Score', value: score, accent: true },
        { label: isVi ? 'Chuỗi' : 'Streak', value: `${streak}x`, highlight: streak >= 2 },
        { label: isVi ? 'Giờ' : 'Time', value: `${Math.ceil(timeLeft)} s`, danger: timeLeft <= 4 },
        ...(perkLabel ? [{ label: isVi ? 'Trợ lực' : 'Perk', value: perkLabel, highlight: true }] : []),
      ]);
    }

    function finishGame() {
      if (finished) return;
      finished = true;
      const cuts = difficulty === 'easy' ? [2, 4, 5] : difficulty === 'hard' ? [4, 5, 6] : [3, 5, 6];
      let tier = correctCount >= cuts[0] ? 'schooler' : 'miss';
      if (correctCount >= cuts[1]) tier = 'rare';
      if (correctCount >= cuts[2]) tier = 'deep';
      if (correctCount === QUESTION_COUNT && answerElapsed <= 36) tier = 'krillion';
      if (correctCount === QUESTION_COUNT && answerElapsed > 36) tier = 'deep';
      const summary = isVi
        ? `Đúng ${correctCount}/${QUESTION_COUNT} câu, chuỗi tốt nhất ${bestStreak}.`
        : `${correctCount}/${QUESTION_COUNT} correct; best streak ${bestStreak}.`;
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'deep' || tier === 'krillion' ? 'great' : 'good');
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score, summary });
      }, 350);
      notifyWatchers();
    }

    function advance() {
      if (finished) return;
      if (index >= QUESTION_COUNT - 1) {
        finishGame();
        return;
      }
      index += 1;
      timeLeft = baseTime;
      feedback = null;
      feedbackLeft = 0;
      luckChoice = removeLuckOption(index);
      updateHud();
      notifyWatchers();
    }

    function answer(choiceIndex, timedOut = false) {
      if (!gate.live || finished || feedback || (!timedOut && (choiceIndex < 0 || choiceIndex > 3))) return;
      const round = current();
      const choice = timedOut ? null : round.choices[choiceIndex];
      if (!timedOut && (!choice || choiceIndex === luckChoice)) return;
      const ok = !timedOut && choice.correct;
      if (ok) {
        correctCount += 1;
        streak += 1;
        bestStreak = Math.max(bestStreak, streak);
        score += Math.round((100 + Math.ceil(timeLeft) * 4 + Math.min(40, streak * 5)) * perk.gain);
        playSfx(opts, 'good');
      } else {
        if (livesLeft > 0) livesLeft -= 1;
        else streak = 0;
        playSfx(opts, 'bad');
      }
      feedback = { ok, pick: timedOut ? -1 : choiceIndex, timedOut };
      feedbackLeft = FEEDBACK_SECONDS;
      updateHud();
      notifyWatchers();
    }
    if (perk.luck > 0) luckChoice = removeLuckOption(0);
    if (ui.touchEl) {
      const buttons = [...ui.touchEl.querySelectorAll('button')];
      buttons.forEach((button, i) => {
        Object.assign(button.style, {
          flex: '1 1 calc(50% - 5px)',
          minWidth: '0',
          whiteSpace: 'normal',
          textAlign: 'left',
          justifyContent: 'flex-start',
          height: 'auto',
          minHeight: '52px',
          padding: '7px 10px',
          lineHeight: '1.2',
        });
        button.textContent = `${i + 1}. ${rounds[0].choices[i].text}`;
      });
    }

    attachPointerControls(canvas, {
      signal,
      width: W,
      height: viewH,
      onTap: (p) => {
        if (touchUi || p.y < 195 || p.y > 448) return;
        const col = p.x < W / 2 ? 0 : 1;
        const row = p.y < 321 ? 0 : 1;
        answer(row * 2 + col);
      },
    });

    function onKey(e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-4]$/.test(e.key)) return;
      e.preventDefault();
      answer(Number(e.key) - 1);
    }
    window.addEventListener('keydown', onKey, { signal });

    function drawText(text, x, y, maxWidth, maxHeight, color, align = 'left') {
      let size = ui.fs(15);
      const smallest = ui.fs(11);
      let lines = [];
      for (;;) {
        ctx.font = `700 ${size}px 'Noto Serif Paper', 'Noto Serif', Georgia, serif`;
        lines = wrapText(ctx, text, maxWidth);
        if (lines.length * (size + 3) <= maxHeight || size - 1 < smallest) break;
        size -= 1;
      }
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      const lineHeight = size + 3;
      const visible = lines.slice(0, Math.max(1, Math.floor(maxHeight / lineHeight)));
      const startY = y - ((visible.length - 1) * lineHeight) / 2;
      visible.forEach((line, i) => ctx.fillText(line, x, startY + i * lineHeight, maxWidth));
    }

    function draw(tsDt) {
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(0, 0, W, viewH);
      drawPaperPoly(ctx, [[0, 0], [W, 0], [W, 31], [300, 25], [235, 34], [160, 25], [80, 34], [0, 26]], PALETTE.kraft, { lineWidth: 1.4, shadow: false });
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.fillText(isVi ? 'ĐỐ NHANH GIẤY' : 'PAPER QUICK QUIZ', 15, 50);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.min(index + 1, QUESTION_COUNT)} / ${QUESTION_COUNT}`, W - 15, 50);

      const boxH = touchUi ? 118 : 93;
      drawPaperRect(ctx, 12, 63, W - 24, boxH, PALETTE.paperLight, { radius: 8, lineWidth: 1.5, shadowOffsetY: 2, shadowBlur: 3 });
      drawText(current().q, W / 2, 63 + boxH / 2, W - 36, boxH - 12, PALETTE.ink, 'center');

      const barY = 71 + boxH;
      drawPaperRect(ctx, 16, barY, W - 32, 10, PALETTE.kraft, { radius: 5, lineWidth: 1, shadow: false });
      drawPaperRect(ctx, 16, barY, (W - 32) * Math.max(0, Math.min(1, timeLeft / baseTime)), 10,
        timeLeft <= 4 ? PALETTE.danger : PALETTE.moss, { radius: 5, lineWidth: 0, shadow: false });

      const options = current().choices;
      for (let i = 0; !touchUi && i < options.length; i++) {
        const x = i % 2 === 0 ? 12 : 186;
        const y = i < 2 ? 190 : 318;
        const choice = options[i];
        const removed = i === luckChoice && !feedback;
        let fill = PALETTE.paperLight;
        let ink = PALETTE.ink;
        if (feedback && choice.correct) { fill = '#dce8c9'; ink = PALETTE.moss; }
        else if (feedback?.pick === i) { fill = '#f1d8ce'; ink = PALETTE.danger; }
        else if (removed) { fill = '#e6ded2'; ink = '#817668'; }
        drawPaperRect(ctx, x, y, 162, 116, fill, { radius: 8, lineWidth: 1.5, shadowOffsetY: 2, shadowBlur: 3 });
        ctx.fillStyle = ink;
        ctx.font = "700 14px 'Noto Serif Paper', Georgia, serif";
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${i + 1}.`, x + 10, y + 18);
        drawText(choice.text, x + 27, y + 61, 125, 91, ink);
        if (removed) {
          ctx.strokeStyle = PALETTE.danger;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 10, y + 58);
          ctx.lineTo(x + 151, y + 58);
          ctx.stroke();
        }
      }

      if (feedback) {
        const label = feedback.ok
          ? `${isVi ? 'ĐÚNG!' : 'CORRECT!'}${streak > 1 ? ` · ${streak}x` : ''}`
          : feedback.timedOut
            ? (isVi ? `HẾT GIỜ · Đáp án: ${current().a}` : `TIME · Answer: ${current().a}`)
            : (isVi ? `SAI · Đáp án: ${current().a}` : `WRONG · Answer: ${current().a}`);
        ctx.fillStyle = feedback.ok ? PALETTE.moss : PALETTE.danger;
        if (touchUi) {
          drawText(label, W / 2, (barY + 10 + viewH) / 2, W - 24, viewH - barY - 14, ctx.fillStyle, 'center');
        } else {
          ctx.font = `700 ${ui.fs(13)}px 'Noto Serif Paper', Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, W / 2, 457, W - 24);
        }
      }

      if (!gate.live && !finished) gate.draw(ctx, W, viewH);
      if (finished) drawPaperBanner(ctx, W, viewH, isVi ? 'Hết câu hỏi!' : 'Quiz complete', `${correctCount}/${QUESTION_COUNT} · ${score}`);
      updateHud();
    }

    function loop(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      gate.update(dt);
      if (gate.live && !finished) {
        if (feedback) {
          feedbackLeft -= dt;
          if (feedbackLeft <= 0) advance();
        } else {
          timeLeft = Math.max(0, timeLeft - dt);
          answerElapsed += dt;
          if (timeLeft <= 0) answer(-1, true);
        }
      }
      draw(dt);
      if (!finished) rafId = requestAnimationFrame(loop);
    }

    if (ui.touchEl) {
      const updateTouchLabels = () => {
        [...ui.touchEl.querySelectorAll('button')].forEach((button, i) => {
          button.textContent = `${i + 1}. ${current().choices[i].text}`;
          button.disabled = Boolean(feedback) || i === luckChoice;
          button.style.opacity = i === luckChoice ? '0.5' : '';
          button.style.textDecoration = i === luckChoice ? 'line-through' : '';
          // The buttons are the only answer cards on a phone, so they carry the right/wrong colours.
          const right = feedback && current().choices[i].correct;
          const wrong = feedback && !right && feedback.pick === i;
          button.style.background = right ? '#dce8c9' : wrong ? '#f1d8ce' : PALETTE.kraft;
          if (right || wrong) button.textContent = `${right ? '✓' : '✕'} ${current().choices[i].text}`;
        });
      };
      const originalUpdateHud = updateHud;
      updateHud = () => {
        originalUpdateHud();
        updateTouchLabels();
      };
    }

    updateHud();
    notifyWatchers();
    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (finishTimer !== null) clearTimeout(finishTimer);
      ui.destroy();
    };
  },
};
