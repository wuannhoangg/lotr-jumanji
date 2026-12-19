// FPS overlay and automatic quality for the 3D world (bản 11).
//
// Overlay: open the game with ?fps, or press F8 at any time (not while typing). It shows the frame rate of the last
// second, the average and the "1% low" (the slowest 1% of frames, i.e. the stutters) since it was opened, frame time,
// draw calls, triangles, pixel ratio and the quality step. window.__fps.summary() returns the same numbers, split by
// screen (board / stage / cine), for a bug report.
//
// Automatic quality: when the median frame time stays above the target (45 fps) for 2 seconds, the world steps down one
// level and waits 3 seconds before looking again. It never steps back up by itself (reload the page to start over).
//   step 1..n: pixel ratio -0.25 each time, down to 1.0
//   then:      depth-of-field samples 40 -> 20
//   then:      no MSAA in the post pass
//   last:      no post pass at all (same look as the light mode ◎)
// Turn it off with ?quality=fixed (or localStorage 'paperring.autoQuality' = '0').

import * as THREE from 'three';

const TARGET_MS = 1000 / 45, WINDOW_MS = 2000, COOLDOWN_MS = 3000, WARMUP_MS = 5000;

function autoQualityOn() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('quality') === 'fixed') return false;
    return localStorage.getItem('paperring.autoQuality') !== '0';
  } catch { return true; }
}

export class PerfMonitor {
  constructor(world) {
    this.world = world; this.r = world.renderer;
    this.r.info.autoReset = false;          // count every pass of a frame (scene + shadow + post), reset in beginFrame()
    this.auto = autoQualityOn();
    this.step = 0; this.log = []; this.tapCap = 0;
    this.t0 = performance.now(); this.lastCheck = this.t0 + WARMUP_MS; this.win = [];
    this.all = { board: [], stage: [], cine: [] };   // frame times (ms) since the overlay was opened, by screen
    this.last = performance.now();
    this.el = null; this.sec = []; this.secAt = this.last;
    const q = new URLSearchParams(location.search);
    if (q.has('fps')) this.show(true);
    addEventListener('keydown', (e) => {
      if (e.key !== 'F8') return;
      const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      e.preventDefault(); this.show(!this.el);
    }, { signal: world._ac?.signal });
    window.__fps = this;
  }
  beginFrame() { this.r.info.reset(); }
  endFrame() {
    const now = performance.now(), ms = now - this.last; this.last = now;
    if (document.visibilityState !== 'visible' || ms > 1000) return;   // a hidden tab or a long pause is not a frame
    this.win.push(ms); this.sec.push(ms);
    if (this.el) (this.all[this.world.mode] || this.all.board).push(ms);
    if (this.auto && now >= this.lastCheck + WINDOW_MS) this._check(now);
    if (this.el && now - this.secAt >= 500) this._draw(now);
  }
  _check(now) {
    const w = this.win.splice(0); this.lastCheck = now;
    if (w.length < 4) return;   // at 2 fps a 2 s window holds only 4 frames, and that is exactly when a step is needed
    const s = [...w].sort((a, b) => a - b), med = s[s.length >> 1];
    // far below the target (under 15 fps): two steps at once, so a weak machine gets playable within seconds
    if (med > TARGET_MS && this.stepDown()) { if (med > 3 * TARGET_MS) this.stepDown(); this.lastCheck = now + COOLDOWN_MS - WINDOW_MS; }
  }
  /** PaperPost.setSize recomputes the DOF sample count on every resize: put the cap of an earlier step back (World._resize calls this). */
  reapply() {
    const P = this.world.post;
    if (this.tapCap && P && P.dof.defines.TAPS > this.tapCap) { P.dof.defines.TAPS = this.tapCap; P.dof.needsUpdate = true; }
  }
  /** One quality step down. Returns false when nothing is left to lower. */
  stepDown() {
    const w = this.world, r = this.r, P = w.post, pr = r.getPixelRatio();
    let what = null;
    if (pr > 1.01) { r.setPixelRatio(Math.max(1, Math.round((pr - 0.25) * 4) / 4)); w._resize(); what = 'pr ' + r.getPixelRatio(); }
    else if (P && P.dof.defines.TAPS > 20) { this.tapCap = 20; this.reapply(); what = 'dof 20'; }
    else if (P && P.rtScene.samples > 0) { P.rtScene.samples = 0; P.rtScene.dispose(); what = 'msaa 0'; }
    else if (P) { w.post = null; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; what = 'no post'; }
    if (!what) return false;
    this.step++; this.log.push(what); console.info('[perf] quality step', this.step, what);
    return true;
  }
  show(on) {
    if (!on) { this.el?.remove(); this.el = null; return; }
    if (this.el) return;
    this.el = document.createElement('div');
    this.el.id = 'fpsOverlay';
    Object.assign(this.el.style, { position: 'fixed', left: '6px', bottom: '6px', zIndex: 9999, font: '12px/1.35 ui-monospace,monospace', color: '#fff', background: 'rgba(30,20,10,.72)', padding: '4px 7px', borderRadius: '5px', pointerEvents: 'none', whiteSpace: 'pre' });
    document.body.append(this.el);
    this.all = { board: [], stage: [], cine: [] }; this.sec = []; this.secAt = performance.now();
  }
  _stats(a) {
    if (!a.length) return null;
    const s = [...a].sort((x, y) => x - y), avg = a.reduce((x, y) => x + y, 0) / a.length;
    const low = s.slice(Math.floor(s.length * 0.99)), lowMs = low.reduce((x, y) => x + y, 0) / low.length;
    return { fps: +(1000 / avg).toFixed(1), low1: +(1000 / lowMs).toFixed(1), ms: +avg.toFixed(1), frames: a.length };
  }
  summary() {
    const out = { step: this.step, steps: this.log.slice(), pixelRatio: this.r.getPixelRatio(), post: !!this.world.post, size: [this.r.domElement.width, this.r.domElement.height] };
    const every = [].concat(...Object.values(this.all)); out.all = this._stats(every);
    for (const k of Object.keys(this.all)) out[k] = this._stats(this.all[k]);
    return out;
  }
  _draw(now) {
    const sec = this.sec.splice(0), dt = now - this.secAt; this.secAt = now;
    const cur = sec.length ? (sec.length * 1000) / dt : 0, all = this._stats([].concat(...Object.values(this.all))), i = this.r.info.render;
    this.el.textContent = `FPS ${cur.toFixed(0)}  TB ${all ? all.fps : '-'}  1% thấp ${all ? all.low1 : '-'}\n`
      + `${sec.length ? (dt / sec.length).toFixed(1) : '-'} ms · ${i.calls} lệnh vẽ · ${(i.triangles / 1000).toFixed(1)}k tam giác\n`
      + `pr ${this.r.getPixelRatio()} · ${this.world.post ? 'hậu kỳ' : 'nhẹ'} · mức ${this.step}${this.auto ? '' : ' (cố định)'} · ${this.r.info.memory.textures} texture`;
  }
}
