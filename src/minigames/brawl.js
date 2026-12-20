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
} from './paper_canvas.js';

const W = 520;
const H = 390;
const DURATION = 32;

const TOUCH = {
  vi: 'Dùng các nút hướng để di chuyển, nhân vật tự đánh kẻ gần nhất',
  en: 'Move with the direction buttons; your fighter attacks nearby foes',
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
      touchHint: TOUCH[isVi ? 'vi' : 'en'],
      touchButtons: [
        { label: '←', ariaLabel: isVi ? 'Sang trái' : 'Move left', onDown: () => { keys.left = true; }, onUp: () => { keys.left = false; } },
        { label: '↑', ariaLabel: isVi ? 'Đi lên' : 'Move up', onDown: () => { keys.up = true; }, onUp: () => { keys.up = false; } },
        { label: '↓', ariaLabel: isVi ? 'Đi xuống' : 'Move down', onDown: () => { keys.down = true; }, onUp: () => { keys.down = false; } },
        { label: '→', ariaLabel: isVi ? 'Sang phải' : 'Move right', onDown: () => { keys.right = true; }, onUp: () => { keys.right = false; } },
      ],
    });
    const { ctx, canvas, setHud, signal } = ui;
    const paper = createPaperPattern(ctx, '#eee2cc');
    const gate = createReadyGate(ui, { isVi });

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
        const dropChance = Math.min(0.86, 0.48 + perk.luck);
        if (rng() < dropChance) gems.push({ x: target.x, y: target.y, spin: rng() * 6.28 });
        playSfx(opts, 'great');
      } else playSfx(opts, 'tick');
    };

    const pickCardAt = (x, y) => {
      if (!choose) return;
      const cardW = 146;
      const gap = 12;
      const left = (W - cardW * 3 - gap * 2) / 2;
      for (let i = 0; i < 3; i++) {
        const cx = left + i * (cardW + gap);
        if (x >= cx && x <= cx + cardW && y >= 145 && y <= 270) {
          applyUpgrade(i);
          return;
        }
      }
    };

    attachPointerControls(canvas, {
      signal,
      width: W,
      height: H,
      onDown: (p) => pickCardAt(p.x, p.y),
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
        { label: isVi ? 'Hạ gục' : 'KOs', value: kills },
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
      ctx.fillStyle = PALETTE.ink;
      ctx.font = "700 11px 'Noto Serif Paper', Georgia, serif";
      ctx.textAlign = 'left';
      ctx.fillText(isVi ? 'ĐẤU TRƯỜNG' : 'ARENA', 20, 28);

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
        drawFighter(enemy.x, enemy.y, color, enemy.radius, player.x >= enemy.x, enemy.hitWait > 0);
        if (enemy.maxHp > 1) {
          drawPaperRect(ctx, enemy.x - 14, enemy.y - 23, 28, 4, PALETTE.paperLight, { radius: 2, shadow: false });
          ctx.fillStyle = PALETTE.danger;
          ctx.fillRect(enemy.x - 13, enemy.y - 22, 26 * (enemy.hp / enemy.maxHp), 2);
        }
      }

      drawFighter(player.x, player.y, PALETTE.teal, 13, player.facing > 0, player.invulnerable > 0);
      if (player.attackWait > player.attackRate - 0.14) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x + player.facing * 12, player.y, player.reach * 0.55, -0.75, 0.75);
        ctx.stroke();
      }

      const bars = [
        { text: perk.life ? `♥+${perk.life}` : '', active: perk.life > 0 },
        { text: perk.gain > 1 ? `⚔×${perk.gain.toFixed(2)}` : '', active: perk.gain > 1 },
        { text: perk.slow < 1 ? `⏱−${Math.round((1 - perk.slow) * 100)}%` : '', active: perk.slow < 1 },
        { text: perk.luck ? `✦+${Math.round(perk.luck * 100)}%` : '', active: perk.luck > 0 },
      ].filter((item) => item.active);
      if (bars.length) {
        const text = bars.map((item) => item.text).join('  ');
        drawPaperRect(ctx, W - 190, 8, 178, 25, PALETTE.paperLight, { radius: 5, lineWidth: 1, shadow: false });
        ctx.fillStyle = PALETTE.ink;
        ctx.font = "700 11px 'Noto Serif Paper', Georgia, serif";
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, W - 20, 20, 162);
        ctx.textBaseline = 'alphabetic';
      }

      if (choose) {
        ctx.fillStyle = 'rgba(58,41,28,0.48)';
        ctx.fillRect(0, 38, W, H - 48);
        ctx.fillStyle = PALETTE.paperLight;
        ctx.textAlign = 'center';
        ctx.font = "700 18px 'Noto Serif Paper', Georgia, serif";
        ctx.fillText(isVi ? 'Chọn một nâng cấp' : 'Choose an upgrade', W / 2, 112);
        ctx.font = "12px 'Noto Serif Paper', Georgia, serif";
        ctx.fillText(isVi ? 'Chạm thẻ hoặc nhấn phím 1–3' : 'Tap a card or press 1–3', W / 2, 132);
        const cardW = 146;
        const gap = 12;
        const left = (W - cardW * 3 - gap * 2) / 2;
        choose.forEach((item, i) => {
          const x = left + i * (cardW + gap);
          drawPaperRect(ctx, x, 146, cardW, 120, i === 1 ? '#f8e9c8' : PALETTE.paperLight, {
            radius: 8, lineWidth: 2, shadowOffsetX: 2, shadowOffsetY: 3, shadowBlur: 4,
          });
          ctx.fillStyle = PALETTE.accent;
          ctx.font = "700 13px 'Noto Serif Paper', Georgia, serif";
          ctx.textAlign = 'center';
          ctx.fillText(`${i + 1}. ${item[isVi ? 'vi' : 'en']}`, x + cardW / 2, 184, cardW - 12);
          ctx.fillStyle = PALETTE.ink;
          ctx.font = "12px 'Noto Serif Paper', Georgia, serif";
          ctx.fillText(item[isVi ? 'noteVi' : 'noteEn'], x + cardW / 2, 216, cardW - 16);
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
