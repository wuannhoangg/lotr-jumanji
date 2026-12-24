// Đấu Trường Giấy / Paper Arena
// Original papercraft arcade minigame for Chronicles of the Paper Ring

import {
  PALETTE,
  makeRng,
  createPaperPattern,
  drawPaperRect,
  drawPaperPoly,
  drawPaperBanner,
  setupCanvas,
  renderSpectator,
  createReadyGate,
  attachPointerControls,
  tierFromThresholds,
  playSfx,
  perkOf,
  haptic,
} from './paper_canvas.js';
import { perkWords } from './howto.js';

const W = 520;
const H = 390;
const DURATION = 32;

const TOUCH = {
  vi: 'Kéo trên sân hoặc giữ nút mũi tên; nhân vật tự đánh kẻ gần nhất',
  en: 'Drag the field or hold the arrows; your fighter strikes nearby foes',
};

const UPGRADE_POOL = [
  { id: 'edge', vi: 'Lưỡi sắc', en: 'Sharper edge', noteVi: 'Đòn đánh mạnh hơn', noteEn: 'Stronger strikes' },
  { id: 'swift', vi: 'Chân nhanh', en: 'Swift feet', noteVi: 'Di chuyển nhanh hơn', noteEn: 'Move faster' },
  { id: 'reach', vi: 'Kiếm dài', en: 'Longer blade', noteVi: 'Tầm đánh xa hơn', noteEn: 'Longer attack reach' },
  { id: 'heart', vi: 'Tim bền', en: 'Stout heart', noteVi: 'Hồi máu và tăng máu tối đa', noteEn: 'Heal and raise max health' },
  { id: 'rhythm', vi: 'Nhịp tay', en: 'Quick rhythm', noteVi: 'Đánh nhanh hơn', noteEn: 'Attack more often' },
];

export default {
  id: 'brawl',
  category: 'action',
  roles: ['trial', 'peril', 'gate'],
  title: { vi: 'Đấu Trường Giấy', en: 'Paper Arena' },
  subtitle: {
    vi: 'Di chuyển, tự đánh kẻ gần nhất, nhặt ngọc chọn nâng cấp',
    en: 'Move, auto-strike nearby foes, and collect gems for upgrades',
  },
  controls: {
    vi: 'WASD hoặc phím mũi tên để di chuyển. Đòn đánh tự động.',
    en: 'WASD or arrow keys to move. Attacks are automatic.',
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
    const rng = makeRng(opts.seed ?? 813);
    const perk = perkOf(opts);
    const tierCuts = difficulty === 'easy' ? [400, 1000, 1800, 2750]
      : difficulty === 'hard' ? [650, 1450, 2350, 3300]
        : [500, 1200, 2050, 3100];
    const maxHealth = 100 + perk.life * 18;
    const player = {
      x: W / 2,
      y: H / 2,
      health: maxHealth,
      invulnerable: 0,
      attackWait: 0,
      facing: 1,
      speed: 146,
      damage: 1,
      reach: 46,
      attackRate: 0.52,
    };
    const enemies = [];
    const gems = [];
    const keys = { left: false, right: false, up: false, down: false };
    let score = 0;
    let kills = 0;
    let collected = 0;
    let upgrades = 0;
    let remaining = DURATION;
    let spawnWait = 0.6;
    let choose = null;
    let chooseWait = 0;
    let finished = false;
    let doneCalled = false;
    let rafId = null;
    let finishTimer = null;
    let lastTs = null;

    const ui = setupCanvas(container, W, H, {
      cursor: 'crosshair',
      touchHint: isVi ? 'Kéo để chạy · tự đánh kẻ gần' : 'Drag to run · auto-strike',
      touchButtons: [
        { side: 'left', dir: 'left', label: '←', ariaLabel: isVi ? 'Sang trái' : 'Move left', onDown: () => { keys.left = true; }, onUp: () => { keys.left = false; } },
        { side: 'left', dir: 'up', label: '↑', ariaLabel: isVi ? 'Đi lên' : 'Move up', onDown: () => { keys.up = true; }, onUp: () => { keys.up = false; } },
        { side: 'left', dir: 'down', label: '↓', ariaLabel: isVi ? 'Đi xuống' : 'Move down', onDown: () => { keys.down = true; }, onUp: () => { keys.down = false; } },
        { side: 'left', dir: 'right', label: '→', ariaLabel: isVi ? 'Sang phải' : 'Move right', onDown: () => { keys.right = true; }, onUp: () => { keys.right = false; } },
      ],
    });
    const { ctx, canvas, setHud, signal } = ui;
    const paper = createPaperPattern(ctx, '#eee2cc');
    const gate = createReadyGate(ui, { isVi });
    const floaters = [];
    let stick = null; // floating joystick: origin follows the finger when pulled past 48 units
    // Decoration only, with its own seed so the enemy sequence stays the same.
    const decoRng = makeRng(77);
    const tufts = Array.from({ length: 26 }, () => ({ x: 30 + decoRng() * (W - 60), y: 60 + decoRng() * (H - 90), s: 4 + decoRng() * 5 }));

    const finishGame = () => {
      if (finished) return;
      finished = true;
      const survived = DURATION - remaining;
      score += Math.floor(survived * 10);
      const tier = tierFromThresholds(score, tierCuts);
      playSfx(opts, tier === 'miss' ? 'bad' : tier === 'krillion' || tier === 'deep' ? 'great' : 'good');
      const summary = isVi
        ? `Hạ ${kills} quân, sống ${Math.floor(survived)} giây. ${score} điểm.`
        : `${kills} foes defeated, survived ${Math.floor(survived)}s. ${score} pts.`;
      finishTimer = setTimeout(() => {
        if (doneCalled) return;
        doneCalled = true;
        opts.done?.({ tier, score, summary });
      }, 500);
    };

    const spawnEnemy = () => {
      if (enemies.length >= 13) return;
      const side = Math.floor(rng() * 4);
      const x = side === 0 ? -16 : side === 1 ? W + 16 : rng() * W;
      const y = side === 2 ? -16 : side === 3 ? H + 16 : rng() * H;
      const heavy = rng() < 0.2;
      const progress = 1 - remaining / DURATION;
      enemies.push({
        x, y,
        hp: heavy ? 3 : 1,
        maxHp: heavy ? 3 : 1,
        radius: heavy ? 15 : 11,
        speed: (heavy ? 26 : 35 + rng() * 10) * (1 + progress * 0.2) * perk.slow,
        hitWait: 0,
        heavy,
        wobble: rng() * Math.PI * 2,
      });
    };

    const chooseUpgrade = () => {
      const pool = UPGRADE_POOL.slice();
      const options = [];
      while (options.length < 3 && pool.length) {
        options.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
      }
      choose = options;
      chooseWait = 3;
    };

    const applyUpgrade = (index) => {
      if (!choose || !choose[index]) return;
      const picked = choose[index].id;
      if (picked === 'edge') player.damage += 0.55;
      else if (picked === 'swift') player.speed += 19;
      else if (picked === 'reach') player.reach += 11;
      else if (picked === 'heart') {
        player.health = Math.min(maxHealth + upgrades * 8, player.health + 30);
      } else if (picked === 'rhythm') player.attackRate = Math.max(0.25, player.attackRate - 0.08);
      upgrades += 1;
      choose = null;
      chooseWait = 0;
      playSfx(opts, 'good');
    };

    const damagePlayer = (enemy) => {
      if (player.invulnerable > 0) return;
      player.health -= difficulty === 'hard' ? 15 : difficulty === 'easy' ? 9 : 12;
      player.invulnerable = 0.78;
      haptic(20);
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      player.x = Math.max(18, Math.min(W - 18, player.x + (dx / d) * 22));
      player.y = Math.max(42, Math.min(H - 18, player.y + (dy / d) * 22));
      playSfx(opts, 'bad');
      if (player.health <= 0) finishGame();
    };

    const attack = () => {
      if (player.attackWait > 0 || finished || choose) return;
      let target = null;
      let best = player.reach;
      for (const enemy of enemies) {
        const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
        if (distance < best) {
          target = enemy;
          best = distance;
        }
      }
      if (!target) return;
      player.attackWait = player.attackRate;
      target.hp -= player.damage * perk.gain;
      target.hitWait = 0.13;
      if (target.hp <= 0) {
        const at = enemies.indexOf(target);
        if (at >= 0) enemies.splice(at, 1);
        kills += 1;
        score += target.heavy ? 150 : 100;
        floaters.push({ x: target.x, y: target.y - 14, text: `+${target.heavy ? 150 : 100}`, life: 0.7 });
        const dropChance = Math.min(0.86, 0.48 + perk.luck);
        if (rng() < dropChance) gems.push({ x: target.x, y: target.y, spin: rng() * 6.28 });
        playSfx(opts, 'great');
      } else playSfx(opts, 'tick');
    };

    const pickCardAt = (x, y) => {
      if (!choose) return;
      const cardW = 154;
      const gap = 10;
      const left = (W - cardW * 3 - gap * 2) / 2;
      for (let i = 0; i < 3; i++) {
        const cx = left + i * (cardW + gap);
        if (x >= cx && x <= cx + cardW && y >= 150 && y <= 330) {
          applyUpgrade(i);
          return;
        }
      }
    };

    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      onDown: (p) => {
        if (choose) pickCardAt(p.x, p.y);
        else if (p.type !== 'mouse') stick = { id: p.id, ox: p.x, oy: p.y, x: p.x, y: p.y };
      },
      onMove: (p) => {
        if (!stick || p.id !== stick.id) return;
        stick.x = p.x;
        stick.y = p.y;
        const len = Math.hypot(p.x - stick.ox, p.y - stick.oy);
        if (len > 48) {
          stick.ox = p.x - ((p.x - stick.ox) / len) * 48;
          stick.oy = p.y - ((p.y - stick.oy) / len) * 48;
        }
      },
      onUp: (p) => { if (stick && p.id === stick.id) stick = null; },
      onCancel: (p) => { if (stick && p.id === stick.id) stick = null; },
    });

    const keyDirection = (key, value) => {
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') keys.left = value;
      else if (key === 'ArrowRight' || key === 'd' || key === 'D') keys.right = value;
      else if (key === 'ArrowUp' || key === 'w' || key === 'W') keys.up = value;
      else if (key === 'ArrowDown' || key === 's' || key === 'S') keys.down = value;
      else return false;
      return true;
    };
    window.addEventListener('keydown', (e) => {
      if (keyDirection(e.key, true)) e.preventDefault();
      if (choose && /^[1-3]$/.test(e.key)) {
        e.preventDefault();
        applyUpgrade(Number(e.key) - 1);
      }
    }, { signal });
    window.addEventListener('keyup', (e) => { keyDirection(e.key, false); }, { signal });
    window.addEventListener('blur', () => {
      for (const key of Object.keys(keys)) keys[key] = false;
    }, { signal });

    const updateHud = () => {
      setHud([
        { label: isVi ? 'Điểm' : 'Score', value: score + (finished ? 0 : Math.floor((DURATION - remaining) * 10)), accent: true },
        { label: isVi ? 'Máu' : 'HP', value: `${Math.max(0, Math.ceil(player.health))}/${maxHealth}`, danger: player.health <= maxHealth * 0.3 },
        { label: isVi ? 'Hạ' : 'KOs', value: kills },
        { label: isVi ? 'Ngọc' : 'Gems', value: `${collected % 3}/3` },
        { label: isVi ? 'Còn' : 'Time', value: `${Math.ceil(remaining)} s`, danger: remaining <= 6 },
      ]);
    };

    const drawFighter = (x, y, color, size, faceRight = true, blink = false) => {
      ctx.save();
      if (blink) ctx.globalAlpha = 0.48;
      drawPaperPoly(ctx, [[x, y - size], [x + size * 0.72, y], [x, y + size], [x - size * 0.72, y]], color, {
        lineWidth: 1.5, shadow: false,
      });
      drawPaperRect(ctx, x - size * 0.46, y - size * 0.62, size * 0.92, size * 0.86, PALETTE.paperLight, {
        radius: 5, lineWidth: 1.2, shadow: false,
      });
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(x + (faceRight ? 2 : -5), y - size * 0.35, 3, 3);
      drawPaperPoly(ctx, faceRight
        ? [[x + size * 0.44, y - size * 0.35], [x + size * 1.25, y - size * 0.8], [x + size * 0.75, y + size * 0.05]]
        : [[x - size * 0.44, y - size * 0.35], [x - size * 1.25, y - size * 0.8], [x - size * 0.75, y + size * 0.05]],
      PALETTE.kraft, { lineWidth: 1.2, shadow: false });
      ctx.restore();
    };

    const drawScene = () => {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      for (let x = 20; x < W; x += 40) {
        for (let y = 42; y < H; y += 40) {
          ctx.fillStyle = 'rgba(58,41,28,0.11)';
          ctx.beginPath();
          ctx.arc(x, y, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      drawPaperRect(ctx, 10, 38, W - 20, H - 48, 'rgba(201,169,122,0.15)', {
        radius: 8, lineWidth: 1.4, shadow: false,
      });
      ctx.strokeStyle = 'rgba(58,41,28,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2 + 14, 150, 104, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(90,138,58,0.45)';
      for (const t of tufts) {
        ctx.beginPath();
        ctx.moveTo(t.x - t.s, t.y - t.s);
        ctx.lineTo(t.x, t.y);
        ctx.lineTo(t.x, t.y - t.s * 1.5);
        ctx.moveTo(t.x, t.y);
        ctx.lineTo(t.x + t.s, t.y - t.s);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 ${ui.fs(11)}px 'Noto Serif Paper', Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.fillText(isVi ? 'ĐẤU TRƯỜNG' : 'ARENA', 14, 28);

      for (const gem of gems) {
        gem.spin += 0.04;
        const bob = Math.sin(gem.spin) * 2;
        drawPaperPoly(ctx, [
          [gem.x, gem.y - 7 + bob], [gem.x + 7, gem.y + bob],
          [gem.x, gem.y + 7 + bob], [gem.x - 7, gem.y + bob],
        ], PALETTE.teal, { lineWidth: 1.2, shadow: false });
      }

      for (const enemy of enemies) {
        const color = enemy.heavy ? PALETTE.accent : PALETTE.moss;
        drawFighter(enemy.x, enemy.y, color, enemy.radius * 1.6, player.x >= enemy.x, enemy.hitWait > 0);
        if (enemy.maxHp > 1) {
          drawPaperRect(ctx, enemy.x - 14, enemy.y - 31, 28, 4, PALETTE.paperLight, { radius: 2, shadow: false });
          ctx.fillStyle = PALETTE.danger;
          ctx.fillRect(enemy.x - 13, enemy.y - 30, 26 * (enemy.hp / enemy.maxHp), 2);
        }
      }

      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(47,93,110,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.reach, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      drawFighter(player.x, player.y, PALETTE.teal, 25, player.facing > 0, player.invulnerable > 0);
      if (player.attackWait > player.attackRate - 0.14) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x + player.facing * 12, player.y, player.reach * 0.55, -0.75, 0.75);
        ctx.stroke();
      }

      for (const n of floaters) {
        ctx.globalAlpha = Math.min(1, n.life * 2);
        ctx.fillStyle = PALETTE.accent;
        ctx.font = `700 ${ui.fs(14)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(n.text, n.x, n.y);
      }
      ctx.globalAlpha = 1;

      if (player.invulnerable > 0.5) {
        ctx.strokeStyle = 'rgba(163,51,51,0.6)';
        ctx.lineWidth = 8;
        ctx.strokeRect(14, 42, W - 28, H - 56);
      }
      if (stick && !choose) {
        ctx.strokeStyle = 'rgba(58,41,28,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(stick.ox, stick.oy, 48, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(180,83,47,0.55)';
        ctx.beginPath();
        ctx.arc(stick.x, stick.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      const perkText = perkWords(isVi, { life: perk.life, gain: perk.gain > 1, slow: perk.slow < 1, luck: perk.luck > 0 });
      if (perkText) {
        const size = ui.fs(11);
        ctx.font = `700 ${size}px 'Noto Serif Paper', Georgia, serif`;
        const chipW = Math.min(W - 180, ctx.measureText(perkText).width + 18);
        drawPaperRect(ctx, W - chipW - 10, 6, chipW, size + 12, PALETTE.paperLight, { radius: 5, lineWidth: 1, shadow: false });
        ctx.fillStyle = PALETTE.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(perkText, W - chipW / 2 - 10, 12 + size / 2, chipW - 10);
        ctx.textBaseline = 'alphabetic';
      }

      if (choose) {
        ctx.fillStyle = 'rgba(58,41,28,0.48)';
        ctx.fillRect(0, 38, W, H - 48);
        ctx.fillStyle = PALETTE.paperLight;
        ctx.textAlign = 'center';
        ctx.font = `700 ${ui.fs(18)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.fillText(isVi ? 'Chọn một nâng cấp' : 'Choose an upgrade', W / 2, 92);
        ctx.font = `600 ${ui.fs(12)}px 'Noto Serif Paper', Georgia, serif`;
        ctx.fillText(ui.isTouch ? (isVi ? 'Chạm một thẻ' : 'Tap a card') : (isVi ? 'Chạm thẻ hoặc nhấn phím 1–3' : 'Tap a card or press 1–3'), W / 2, 130);
        const cardW = 154;
        const gap = 10;
        const left = (W - cardW * 3 - gap * 2) / 2;
        const wrap = (text, x, y, lineH) => {
          let line = '';
          for (const word of text.split(' ')) {
            const next = line ? `${line} ${word}` : word;
            if (line && ctx.measureText(next).width > cardW - 14) {
              ctx.fillText(line, x, y, cardW - 10);
              y += lineH;
              line = word;
            } else line = next;
          }
          ctx.fillText(line, x, y, cardW - 10);
          return y + lineH;
        };
        choose.forEach((item, i) => {
          const x = left + i * (cardW + gap);
          drawPaperRect(ctx, x, 150, cardW, 180, i === 1 ? '#f8e9c8' : PALETTE.paperLight, {
            radius: 8, lineWidth: 2, shadowOffsetX: 2, shadowOffsetY: 3, shadowBlur: 4,
          });
          ctx.fillStyle = PALETTE.accent;
          ctx.textAlign = 'center';
          const title = ui.fs(13);
          ctx.font = `700 ${title}px 'Noto Serif Paper', Georgia, serif`;
          const y = wrap(item[isVi ? 'vi' : 'en'], x + cardW / 2, 150 + title + 8, title + 3);
          ctx.fillStyle = PALETTE.ink;
          const note = ui.fs(12);
          ctx.font = `600 ${note}px 'Noto Serif Paper', Georgia, serif`;
          wrap(item[isVi ? 'noteVi' : 'noteEn'], x + cardW / 2, y + 8, note + 3);
        });
      }

      if (finished) {
        drawPaperBanner(ctx, W, H, isVi ? 'Trận đấu kết thúc' : 'Battle over',
          isVi ? `${kills} quân · ${score} điểm` : `${kills} foes · ${score} pts`);
      } else if (!gate.live) gate.draw(ctx, W, H);
    };

    const loop = (ts) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      gate.update(dt);

      if (gate.live && !finished) {
        if (choose) {
          chooseWait -= dt;
          if (chooseWait <= 0) applyUpgrade(Math.floor(rng() * choose.length));
        } else {
          remaining = Math.max(0, remaining - dt);
          player.invulnerable = Math.max(0, player.invulnerable - dt);
          player.attackWait = Math.max(0, player.attackWait - dt);

          let dx = Number(keys.right) - Number(keys.left);
          let dy = Number(keys.down) - Number(keys.up);
          if (!dx && !dy && stick && Math.hypot(stick.x - stick.ox, stick.y - stick.oy) > 8) {
            dx = stick.x - stick.ox;
            dy = stick.y - stick.oy;
          }
          const mag = Math.hypot(dx, dy) || 1;
          dx /= mag;
          dy /= mag;
          player.x = Math.max(22, Math.min(W - 22, player.x + dx * player.speed * dt));
          player.y = Math.max(48, Math.min(H - 18, player.y + dy * player.speed * dt));
          if (dx) player.facing = Math.sign(dx);

          spawnWait -= dt;
          if (spawnWait <= 0) {
            spawnEnemy();
            const progress = 1 - remaining / DURATION;
            spawnWait = Math.max(0.48, (1.22 - progress * 0.5) * (difficulty === 'hard' ? 0.86 : difficulty === 'easy' ? 1.12 : 1));
          }

          for (const enemy of enemies) {
            enemy.hitWait = Math.max(0, enemy.hitWait - dt);
            const ex = player.x - enemy.x;
            const ey = player.y - enemy.y;
            const distance = Math.max(1, Math.hypot(ex, ey));
            if (distance > enemy.radius + 13) {
              enemy.x += (ex / distance) * enemy.speed * dt;
              enemy.y += (ey / distance) * enemy.speed * dt;
            } else damagePlayer(enemy);
          }
          attack();

          for (let i = gems.length - 1; i >= 0; i--) {
            const gem = gems[i];
            if (Math.hypot(gem.x - player.x, gem.y - player.y) < 24) {
              gems.splice(i, 1);
              collected += 1;
              score += 25;
              playSfx(opts, 'good');
              if (collected % 3 === 0 && upgrades < 3) { chooseUpgrade(); break; }
            }
          }
          if (remaining <= 0 || player.health <= 0) finishGame();
        }
      }

      for (let i = floaters.length - 1; i >= 0; i--) {
        floaters[i].y -= 30 * dt;
        floaters[i].life -= dt;
        if (floaters[i].life <= 0) floaters.splice(i, 1);
      }
      updateHud();
      drawScene();
      if (!doneCalled) rafId = requestAnimationFrame(loop);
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
