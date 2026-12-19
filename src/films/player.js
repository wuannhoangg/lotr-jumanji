// Chạy một phim giấy 3D trên renderer của game (không tạo thêm WebGL context).
// Cách làm: tạm giữ vòng lặp vẽ của World (renderer.setAnimationLoop(null)), vẽ cảnh RIÊNG của phim (kit.scene + kit.camera) bằng
// cùng renderer, rồi dọn sạch (dispose) và trả vòng lặp của World như cũ. Phim không thêm gì vào world.scene.
// Bỏ qua: chạm/click, Space, Enter, Esc, nút Bỏ qua (cảm ứng). Không sửa world.js, main.js, cinematic.js.
import * as THREE from 'three';
import { filmDef } from './index.js';

/** Hằng số chỉnh được. speed nhân tốc độ chung (còn có ?speed=N của game); fade tính bằng giây thật. */
export const FILM_TUNING = { speed: 1, fadeIn: 0.7, fadeOut: 0.7, captionFrom: 0.5, captionLen: 2.8, maxFov: 70, fovCurve: 0.65, maxDt: 1 };

const GROUPS = {
  story: () => import('./scenes_story.js'),
  biome: () => import('./scenes_biome.js'),
  fx: () => import('./scenes_fx.js'),
  race: () => import('./scenes_race.js'),
  boss: () => import('./bossfight.js'),
};
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };

let active = null;       // điều khiển đang chạy (hoặc Promise đang nạp)
let styled = false;
function ensureStyle() {
  if (styled) return; styled = true;
  const s = document.createElement('style');
  s.textContent = `
#film{position:fixed;inset:0;z-index:60;cursor:pointer;overflow:hidden;font-family:'Noto Serif Paper','Times New Roman',Georgia,serif;transition:opacity .4s}
#film.out{opacity:0;pointer-events:none}
#film .bar{position:absolute;left:0;right:0;background:#050403;height:0}
#film .top{top:0}#film .bot{bottom:0}
#film .fade{position:absolute;inset:0;opacity:1;pointer-events:none;background:#000}
#film .sub{position:absolute;left:8%;right:8%;bottom:13vh;text-align:center;color:#f6ecd4;background:rgba(18,12,6,.62);padding:.45em 1em;border-radius:6px;text-shadow:0 1px 3px #000;transition:opacity .35s;opacity:0;pointer-events:none;font-size:clamp(16px,2.1vw,24px);line-height:1.35}
#film .sub.on{opacity:1}
#film .hint{position:absolute;right:2vw;bottom:1.4vh;font-size:12px;color:#9c8c70}
#film .hint .t{display:none}
#film .skip{display:none;position:absolute;z-index:2;top:calc(10px + env(safe-area-inset-top,0px));right:calc(10px + env(safe-area-inset-right,0px));min-width:44px;min-height:44px;padding:0 18px;align-items:center;justify-content:center;font:600 16px/1 'Noto Serif Paper','Times New Roman',Georgia,serif;color:#f6ecd4;background:rgba(18,12,6,.72);border:1px solid rgba(246,236,212,.55);border-radius:22px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
html[data-input="touch"] #film .skip{display:inline-flex}
html[data-input="touch"] #film .hint{right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));font-size:14px;color:#cdbd9c}
html[data-input="touch"] #film .hint .m{display:none}
html[data-input="touch"] #film .hint .t{display:inline}`;
  document.head.appendChild(s);
}
function makeOverlay(lang) {
  ensureStyle();
  const en = lang === 'en';
  const el = document.createElement('div'); el.id = 'film'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', en ? 'Paper film' : 'Phim giấy');
  el.innerHTML = '<div class="bar top"></div><div class="bar bot"></div><div class="fade"></div><div class="sub"></div><div class="hint"><span class="m"></span><span class="t"></span></div><button type="button" class="skip"></button>';
  document.body.appendChild(el);
  document.body.classList.add('cine-on');   // styles.css ẩn HUD, bảng trả lời, lời dẫn khi phim chạy
  const [top, bot] = el.querySelectorAll('.bar'), fade = el.querySelector('.fade'), sub = el.querySelector('.sub');
  const skipBtn = el.querySelector('.skip');
  skipBtn.textContent = en ? 'Skip' : 'Bỏ qua'; skipBtn.setAttribute('aria-label', en ? 'Skip film' : 'Bỏ qua phim');
  el.querySelector('.hint .m').textContent = en ? 'Click or Space to skip' : 'Bấm hoặc Space để bỏ qua';
  el.querySelector('.hint .t').textContent = en ? 'Tap Skip' : 'Chạm Bỏ qua';
  return {
    el, skipBtn,
    bars(v) { const h = `${(v * 9).toFixed(2)}vh`; top.style.height = h; bot.style.height = h; },
    fade(a) { fade.style.opacity = String(clamp01(a)); },
    caption(text) { if (!text) sub.classList.remove('on'); else { sub.textContent = text; sub.classList.add('on'); } },
    // another film may already have taken the screen (a second film right after this one): keep cine-on for it
    remove() { el.remove(); if (!document.querySelector('#film:not(.out)')) document.body.classList.remove('cine-on'); },
  };
}

const isPhone = () => window.__device?.device === 'phone';
/** Chế độ nhẹ: điện thoại hoặc world.lowfx. */
export const filmLite = (world) => !!world?.lowfx || isPhone();

function urlSpeed() {
  try { const v = +new URLSearchParams(location.search).get('speed'); return v > 0 ? Math.min(20, Math.max(0.1, v)) : 1; } catch { return 1; }
}

/**
 * Nạp và bắt đầu phim; trả về điều khiển { id, done (Promise), skip(), seek(t) (khi manual), getT(), errors[], stats }.
 * opts: lang ('vi'|'en'), names (không dùng, dành cho phụ đề sau này), skippable (mặc định true), speed (nhân tốc độ),
 *       short (bản rút gọn theo def.short), range ([từ, đến] giây nguồn, ghi đè), caption (mặc định true: hiện tên phim đầu phim),
 *       signal (AbortSignal: huỷ = bỏ qua), manual (không tự chạy, dùng seek(t) để chụp khung).
 */
export async function startFilm(world, id, opts = {}) {
  const def = filmDef(id);
  if (!def) return null;
  if (active) return active.ctl || null;
  const lang = opts.lang === 'en' ? 'en' : 'vi';
  const token = {}; active = token;
  let kit, mod;
  try {
    [kit, mod] = await Promise.all([import('./kit.js'), GROUPS[def.group]()]);
  } catch (e) { active = null; console.error('film load', id, e); return null; }
  const builder = def.group === 'boss' ? () => mod.buildBossFilm(world, def.n) : mod['build' + String(def.id).padStart(2, '0')];
  if (!builder) { active = null; return null; }

  const renderer = world.renderer;
  const lite = filmLite(world);
  const saved = {
    mode: world.mode, tone: renderer.toneMapping, expo: renderer.toneMappingExposure, pr: renderer.getPixelRatio(),
    shadow: renderer.shadowMap.enabled, shadowType: renderer.shadowMap.type, target: renderer.getRenderTarget(),
  };
  const range = opts.range || (opts.short ? def.short : def.range) || [0, kit.DURATION];
  const rate = Math.max(0.1, (opts.speed || 1) * FILM_TUNING.speed * urlSpeed() * (opts.short && def.shortRate ? def.shortRate : 1));
  const realLen = (range[1] - range[0]) / rate;
  const skippable = opts.skippable !== false;

  const ctl = { id: def.id, errors: [], done: null, skip: () => finish(true), seek: null, getT: () => t, stats: {}, buildMs: 0, playMs: 0, kit };
  let resolveDone; ctl.done = new Promise((r) => { resolveDone = r; });
  token.ctl = ctl;
  let t = range[0], ended = false, elapsed = 0, built = false;
  const startedAt = performance.now();
  const ov = makeOverlay(lang);
  const caption = opts.caption !== false ? def.title[lang] : '';

  // ---- thiết lập renderer cho phim ----
  world.mode = 'cine';
  renderer.setAnimationLoop(null);
  renderer.setRenderTarget(null);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(saved.pr, lite ? 1.5 : 2));
  kit.Q.lite = lite; kit.Q.shadows = !world.lowfx; kit.Q.shadowMap = lite ? 512 : 1024; kit.Q.density = lite ? 0.6 : 1;
  kit.CLOCK.t = t;

  const fitCamera = () => {
    const cv = world.canvas, w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight, aspect = w / h;
    const cam = kit.camera, base = cam.userData.baseFov || 28, ref = 16 / 9;
    let fov = base;
    if (aspect < ref) {   // màn dọc: mở góc nhìn một phần để vẫn thấy cả cảnh (không mở hết, tránh méo)
      const f = Math.pow(ref / aspect, FILM_TUNING.fovCurve);
      fov = Math.min(FILM_TUNING.maxFov, 2 * Math.atan(Math.tan(base * Math.PI / 360) * f) * 180 / Math.PI);
    }
    if (cam.aspect !== aspect || cam.fov !== fov) { cam.aspect = aspect; cam.fov = fov; cam.updateProjectionMatrix(); }
  };

  const drawFrame = () => {
    kit.CLOCK.t = t;
    kit.withRaw(() => kit.ST.update(t));
    fitCamera();
    kit.lightsOn();
    try { renderer.render(kit.scene, kit.camera); } finally { kit.lightsOff(); }
  };
  const overlayAt = () => {
    const lenR = Math.max(0.001, realLen), e = Math.max(0, Math.min(lenR, (t - range[0]) / rate));
    const a = 1 - smooth(e / FILM_TUNING.fadeIn), b = smooth((e - (lenR - FILM_TUNING.fadeOut)) / FILM_TUNING.fadeOut);
    ov.fade(Math.max(a, b)); ov.bars(smooth(e / 0.6) * (1 - smooth((e - (lenR - 0.6)) / 0.6)));
    const c0 = FILM_TUNING.captionFrom, c1 = c0 + FILM_TUNING.captionLen;
    ov.caption(caption && e >= c0 && e <= c1 && e < lenR - 0.5 ? caption : '');
  };

  function finish(skipped) {
    if (ended) return;
    ended = true;
    renderer.setAnimationLoop(null);
    window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true);
    try { kit.disposeKit(); renderer.renderLists?.dispose?.(); } catch (e) { ctl.errors.push('dispose: ' + (e && e.message || e)); }
    // trả renderer và vòng lặp của World như cũ
    renderer.toneMapping = saved.tone; renderer.toneMappingExposure = saved.expo; renderer.setPixelRatio(saved.pr);
    renderer.shadowMap.enabled = saved.shadow; renderer.setRenderTarget(saved.target);
    world.mode = saved.mode;
    if (typeof world._frame === 'function' && !opts.keepPaused) renderer.setAnimationLoop(() => world._frame());
    ov.el.classList.add('out'); setTimeout(() => ov.remove(), 450);
    if (active === token) active = null;
    ctl.playMs = Math.round(performance.now() - startedAt);
    resolveDone({ id: def.id, skipped, playMs: ctl.playMs, buildMs: Math.round(ctl.buildMs), errors: ctl.errors, stats: ctl.stats });
  }
  const fail = (e) => { ctl.errors.push(String(e && e.message || e)); console.error('film', def.id, e); finish(true); };
  // a tap or key that was meant for the page under the film (the Next button just pressed, the roll key held down) must not skip it
  const armedAt = performance.now() + 600, armed = () => performance.now() >= armedAt;
  const onKey = (e) => {
    if (!skippable) return;
    if (e.target?.closest?.('input,textarea,select,[contenteditable="true"]')) return;   // typing in the chat must not skip the film
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat && armed()) finish(true); }
  };
  if (skippable) {
    ov.el.addEventListener('click', () => { if (armed()) finish(true); });
    ov.skipBtn.addEventListener('click', (e) => { e.stopPropagation(); if (armed()) finish(true); });
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
  } else ov.skipBtn.style.display = 'none';
  opts.signal?.addEventListener?.('abort', () => finish(true), { once: true });
  if (opts.signal?.aborted) { finish(true); return ctl; }
  document.activeElement?.blur?.();

  // ---- dựng cảnh ----
  try {
    const t0 = performance.now();
    kit.KEEP.clear(); for (const v of Object.values(world.paper || {})) if (v && v.isTexture) kit.KEEP.add(v);
    kit.withRaw(() => builder(kitRng(def.n || def.id)));
    kit.withRaw(() => kit.ST.update(t));
    fitCamera();
    kit.lightsOn(); try { renderer.compile(kit.scene, kit.camera); } finally { kit.lightsOff(); }
    drawFrame();   // vẽ thử một khung khi màn còn đen: tải texture, tạo bản đồ bóng, tránh khựng ở khung đầu
    ctl.buildMs = performance.now() - t0; built = true;
  } catch (e) { fail(e); return ctl; }
  ctl.stats = { memory: () => ({ ...renderer.info.memory }), programs: () => renderer.info.programs?.length ?? 0 };

  const safe = (fn) => { try { fn(); } catch (e) { fail(e); } };
  if (opts.manual) {
    ctl.seek = (tt) => safe(() => { t = Math.max(range[0], Math.min(range[1], tt)); drawFrame(); overlayAt(); });
    safe(() => { drawFrame(); overlayAt(); });
  } else {
    let last = 0;
    renderer.setAnimationLoop((now) => {
      if (ended) return;
      // the film clock follows real time (a slow device drops frames, it does not play in slow motion: every machine of a game ends
      // its film about when the others do); the cap only stops a jump after the tab was hidden
      const dt = last ? Math.min(FILM_TUNING.maxDt, (now - last) / 1000) : 0; last = now;
      safe(() => {
        elapsed += dt; t = Math.min(range[1], t + dt * rate);
        drawFrame(); overlayAt();
        if (t >= range[1]) finish(false);
      });
    });
  }
  return ctl;
}

// rng nhỏ theo id cảnh, giống bản gốc (makeRng(sceneId * 1009 + 7))
function kitRng(sceneId) {
  let s = (sceneId * 1009 + 7) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/**
 * Phát một phim và trả về khi xong hoặc khi bị bỏ qua. Trả về { id, skipped, playMs, buildMs, errors } hoặc null nếu không có phim.
 * Game tiếp tục bình thường sau đó (vòng lặp vẽ của World được trả lại).
 */
export async function playFilm(world, id, opts = {}) {
  const ctl = await startFilm(world, id, opts);
  return ctl ? ctl.done : null;
}
