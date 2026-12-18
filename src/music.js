// Nhạc nền và âm báo sinh bằng WebAudio (không file âm thanh, không API). Nối vào master của PaperSound nên nút ♪ tắt chung.
// Mỗi chương một âm giai + nhịp riêng; Bóng Tối (shadow) càng cao thì thêm tiếng ù trầm và nhịp trống.
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// root = nốt gốc (MIDI), scale = các bậc nửa cung, prog = chuỗi hợp âm theo bậc, bpm tính theo nốt móc đơn (2 nốt / nhịp)
const THEMES = [
  { key: 'shire',      root: 60, scale: [0, 2, 4, 7, 9],            prog: [0, 3, 1, 4], bpm: 96, density: 0.55, wave: 'triangle', drum: 0 },
  { key: 'forest',     root: 62, scale: [0, 2, 3, 5, 7, 9, 10],    prog: [0, 3, 5, 4], bpm: 78, density: 0.42, wave: 'triangle', drum: 0 },
  { key: 'weathertop', root: 57, scale: [0, 2, 3, 5, 7, 8, 10],    prog: [0, 5, 3, 6], bpm: 66, density: 0.32, wave: 'sine',     drum: 1 },
  { key: 'moria',      root: 52, scale: [0, 1, 3, 5, 7, 8, 10],    prog: [0, 1, 0, 5], bpm: 56, density: 0.26, wave: 'sine',     drum: 2 },
  { key: 'lorien',     root: 65, scale: [0, 2, 4, 6, 7, 9, 11],    prog: [0, 4, 1, 5], bpm: 62, density: 0.4,  wave: 'sine',     drum: 0 },
  { key: 'rohan',      root: 57, scale: [0, 2, 4, 5, 7, 9, 10],    prog: [0, 6, 3, 0], bpm: 104, density: 0.5, wave: 'triangle', drum: 2 },
  { key: 'gondor',     root: 55, scale: [0, 2, 4, 5, 7, 9, 11],    prog: [0, 5, 3, 4], bpm: 72, density: 0.45, wave: 'triangle', drum: 1 },
  { key: 'mordor',     root: 50, scale: [0, 1, 4, 5, 7, 8, 10],    prog: [0, 1, 0, 4], bpm: 60, density: 0.3,  wave: 'sawtooth', drum: 2 },
];

export class Music {
  constructor(sound) {
    this.s = sound; this.ci = 0; this.shadow = 0; this.playing = false; this.beat = 0; this.nextT = 0; this.timer = null;
    this.rand = rng(1234); this.out = null; this.volume = 0.8;
  }
  get ctx() { return this.s.ctx; }
  _ensure() {
    const ctx = this.ctx; if (!ctx || this.out) return !!this.out;
    this.out = ctx.createGain(); this.out.gain.value = 0;
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 2600;
    this.out.connect(this.lp); this.lp.connect(this.s.chain.master);
    // âm báo đi riêng, không qua bộ lọc nhạc
    this.fx = ctx.createGain(); this.fx.gain.value = 0.5; this.fx.connect(this.s.chain.master);
    return true;
  }
  start() {
    if (this.playing || !this.ctx || !this._ensure()) return;
    this.playing = true; this.nextT = this.ctx.currentTime + 0.25;
    this.out.gain.setTargetAtTime(0.3 * this.volume, this.ctx.currentTime, 1.5);
    this.timer = setInterval(() => this._tick(), 120);
  }
  stop() { clearInterval(this.timer); this.timer = null; this.playing = false; if (this.out) this.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); }
  setChapter(ci) { ci = Math.max(0, Math.min(THEMES.length - 1, ci | 0)); if (ci === this.ci) return; this.ci = ci; this.beat = 0; this.rand = rng(1234 + ci * 77); }
  setShadow(n) { this.shadow = n | 0; }
  _tick() {
    const ctx = this.ctx; if (!ctx) return;
    if (ctx.state !== 'running') { this.nextT = ctx.currentTime + 0.25; return; }
    const th = THEMES[this.ci], dt = 60 / th.bpm / 2;
    if (this.nextT < ctx.currentTime - 1) this.nextT = ctx.currentTime + 0.1;
    while (this.nextT < ctx.currentTime + 0.7) { this._step(this.nextT, th); this.nextT += dt; this.beat++; }
  }
  _deg(th, d, oct = 0) { const n = th.scale.length; return th.root + th.scale[((d % n) + n) % n] + 12 * (Math.floor(d / n) + oct); }
  _step(t, th) {
    const step = this.beat % 32, bar = Math.floor(step / 8) % 4, ch = th.prog[bar], r = this.rand, tense = this.shadow >= 6;
    const dt = 60 / th.bpm / 2;
    if (step % 8 === 0) {
      for (const k of [0, 2, 4]) this._pad(mtof(this._deg(th, ch + k, -1)), t, dt * 8.5, 0.5);
      this._tone(mtof(this._deg(th, ch, -2)), t, dt * 3.5, 'sine', 0.9, 0.02);
      if (tense || th.key === 'mordor' || th.key === 'moria') this._pad(mtof(th.root - 24 + (tense ? 1 : 0)), t, dt * 8.5, 0.35);
    }
    const hit = step % 2 === 0 ? th.density : th.density * 0.35;
    if (r() < hit) {
      const tone = r() < 0.6 ? [0, 2, 4][Math.floor(r() * 3)] + ch : Math.floor(r() * th.scale.length * 1.5);
      this._tone(mtof(this._deg(th, tone, 1)), t, dt * (1.2 + r() * 2), th.wave, 0.5 + r() * 0.3, 0.008);
    }
    const drum = th.drum + (tense ? 1 : 0);
    if (drum >= 1 && step % 8 === 0) this._kick(t, 0.9);
    if (drum >= 2 && (step % 8 === 4 || (drum >= 3 && step % 4 === 2))) this._kick(t, 0.55, 70);
  }
  _tone(f, t, dur, type, gain, attack) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * 0.5, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.3);
  }
  _pad(f, t, dur, gain) {
    const ctx = this.ctx;
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * 0.12, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); lp.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  _kick(t, gain, f0 = 95) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.35);
  }

  // ---------- âm báo ----------
  _fx(fn) { const ctx = this.ctx; if (!ctx || ctx.state !== 'running' || this.s.muted || !this._ensure()) return; fn(ctx, ctx.currentTime + 0.02); }
  _blip(f, t, dur, type = 'triangle', gain = 0.6, f1 = null) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + dur + 0.02);
  }
  /** xúc xắc lăn: chuỗi tiếng gõ gỗ thưa dần */
  dice() { this._fx((ctx, t) => { let at = t; for (let i = 0; i < 9; i++) { this._blip(300 + Math.random() * 260, at, 0.05, 'square', 0.45 - i * 0.03, 120); at += 0.045 + i * 0.012; } }); }
  /** trả lời tốt: nốt đi lên, hạng càng hiếm càng nhiều nốt (tier 0..5) */
  good(tier = 3) { this._fx((ctx, t) => { const n = Math.min(5, 2 + Math.max(0, tier - 2)); for (let i = 0; i < n; i++) this._blip(mtof(72 + [0, 4, 7, 12, 16][i]), t + i * 0.085, 0.35, 'triangle', 0.55); }); }
  bad() { this._fx((ctx, t) => { this._blip(mtof(55), t, 0.5, 'sawtooth', 0.6, mtof(48)); this._blip(mtof(54), t + 0.02, 0.5, 'sawtooth', 0.5, mtof(46)); }); }
  /** Bóng Tối dâng: tiếng chiêng trầm */
  shadowUp() { this._fx((ctx, t) => { this._blip(66, t, 1.6, 'sine', 0.9, 52); this._blip(99, t, 1.1, 'sine', 0.35, 70); this._blip(mtof(49), t + 0.02, 1.4, 'sawtooth', 0.12); }); }
  win() { this._fx((ctx, t) => { [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => this._blip(mtof(60 + s), t + i * 0.14, 0.7, 'triangle', 0.3)); }); }
  lose() { this._fx((ctx, t) => { [7, 3, 0, -5].forEach((s, i) => this._blip(mtof(60 + s), t + i * 0.28, 0.9, 'sine', 0.3)); }); }
  /** tiếng gõ gỗ/giấy gọn cho nước đi đố vui & đếm ngược */
  tick() { this._fx((ctx, t) => { this._blip(980, t, 0.032, 'triangle', 0.34, 420); this._blip(1680, t + 0.004, 0.018, 'sine', 0.16, 720); }); }
  /** tiếng va chạm gọn kèm âm vang nhẹ cho minigame (bắn cung, rắn, xếp gạch, trượt tuyết) */
  hit() { this._fx((ctx, t) => { this._blip(190, t, 0.09, 'sine', 0.55, 62); this._blip(540, t + 0.01, 0.12, 'triangle', 0.32, 320); }); }
  /** hợp âm 4 nốt ấm áp khi hoàn thành thử thách minigame */
  questDone() { this._fx((ctx, t) => { [0, 4, 7, 12].forEach((s, i) => this._blip(mtof(64 + s), t + i * 0.075, 0.52, 'triangle', 0.36)); }); }
}
export const THEME_COUNT = THEMES.length;
