// Hiệu ứng chung: quái/boss giấy NẰM BẸP trên mặt đất rồi DỰNG ĐỨNG DẬY (agent monsters3, bản 8).
// Mọi hàm dựng quái (buildMonster, buildMonster2, buildBoss...) đã trả về hinge với p = 0 (nằm bẹp), nên hiệu ứng
// chỉ cần: nằm bẹp -> set(1, delay) -> spring của hinge tự dựng đứng (có nảy nhẹ khi chạm đất). File này thêm:
//   - bụi giấy bắn ra lúc rời đất và lúc chạm đất (vài mảnh giấy nhỏ bay lên rồi rơi, thu nhỏ dần),
//   - rung nhẹ (lắc trong mặt phẳng giấy) và nảy lên một chút lúc chạm,
//   - tiếng sột soạt lúc rời đất (world.sound.flap nhỏ) và tiếng 'bịch' lúc chạm (world.sound.step), nếu có.
// Không đổi API của các hàm dựng: chỉ bọc h.update (hinge) và đọc h.group, h.pivot, h.set, h.reset, h.p.
//
// applyRise(world, h, opts)  -> h. Gắn hiệu ứng vào hinge h đã dựng (h có thể đã bật; nếu đang đứng thì hạ về nằm bẹp
//                               NGAY, nên gọi trước khi hiện quái). Bật lên sau opts.delay giây.
// riseUp(world, target, opts) -> Promise (resolve khi xong). target là hinge (dùng applyRise) hoặc THREE.Object3D
//                               bất kỳ (khi đó tự xoay từ nằm bẹp -88 độ về đứng bằng rAF, không cần hinge).
// opts: { delay = 0, duration = 1.1, dust = true, sound = true, shake = 1, bounce = 0.12 }
import * as THREE from 'three';

const LIE = -Math.PI / 2 + 0.01;   // đúng tư thế nằm của hinge (flat)
let _geo = null, _mat = null;
function puffGeo() {
  if (!_geo) { _geo = new THREE.BoxGeometry(0.16, 0.05, 0.16); _mat = new THREE.MeshLambertMaterial({ color: '#f1e6cc' }); }
  return [_geo, _mat];
}

// mảnh giấy bụi: bay lên theo vòng cung, rơi, thu nhỏ rồi biến mất
function puff(st, parent, base, n, strength = 1) {
  if (!parent || !st.o.dust) return;
  const [geo, mat] = puffGeo();
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mat), a = Math.random() * Math.PI * 2, s = (0.5 + Math.random() * 1.1) * strength;
    m.position.set(base.x + Math.cos(a) * 0.35, base.y + 0.08, base.z + Math.sin(a) * 0.25);
    m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    m.scale.setScalar(0.6 + Math.random() * 0.8);
    parent.add(m);
    st.puffs.push({ m, vx: Math.cos(a) * s, vy: (1.0 + Math.random() * 1.6) * strength, vz: Math.sin(a) * s * 0.4, life: 0.6 + Math.random() * 0.5, age: 0 });
  }
}

function stepPuffs(st, dt) {
  for (let i = st.puffs.length - 1; i >= 0; i--) {
    const p = st.puffs[i]; p.age += dt;
    if (p.age >= p.life) { p.m.parent?.remove(p.m); st.puffs.splice(i, 1); continue; }
    p.vy -= 7 * dt;
    p.m.position.x += p.vx * dt; p.m.position.y = Math.max(0.02, p.m.position.y + p.vy * dt); p.m.position.z += p.vz * dt;
    p.m.rotation.x += 3 * dt; p.m.rotation.z += 2.2 * dt;
    p.m.scale.multiplyScalar(Math.max(0, 1 - 1.2 * dt));
  }
}

export function applyRise(world, h, opts = {}) {
  const o = { delay: 0, dust: true, sound: true, shake: 1, bounce: 0.12, ...opts };
  if (!h || typeof h.set !== 'function') return h;
  if (h.__rise) { h.__rise.o = { ...h.__rise.o, ...o }; h.set(1, o.delay); return h; }
  if (h.p > 0.02) h.reset(0);                     // hạ về nằm bẹp trước (chỉ nên gọi khi quái còn ẩn)
  const st = h.__rise = { o, world, lift: false, land: false, prev: 0, quake: -1, bump: -1, bumpAmp: 0, puffs: [] };
  const upd = h.update;
  h.update = function (dt) {
    const p = upd(dt);
    tick(h, st, p, dt);
    return p;
  };
  h.set(1, o.delay);
  return h;
}

function tick(h, st, p, dt) {
  const g = h.group, o = st.o, snd = o.sound ? st.world?.sound : null;
  if (!st.lift && p > 0.06 && h.open === 1) {                        // rời đất: sột soạt + bụi
    st.lift = true;
    snd?.flap?.({ size: 0.22, up: true, distance: 3 });
    puff(st, g.parent, g.position, 5, 0.6);
  }
  if (st.lift && !st.land && st.prev < 0.97 && p >= 0.97 && h.open === 1) {   // chạm dựng đứng: bịch + bụi + rung
    st.land = true;
    snd?.step?.({ surface: 'path', foot: 0, distance: 3 });
    puff(st, g.parent, g.position, 8, 1);
    st.quake = 0; st.bump = 0; st.bumpAmp = o.bounce;
  }
  if (h.open === 0 && p <= 0.02) { st.lift = false; st.land = false; }  // hạ về nằm: sẵn sàng cho lần sau
  st.prev = p;
  if (st.quake >= 0) {                                                 // rung trong mặt phẳng giấy, tắt dần
    st.quake += dt;
    const e = Math.exp(-st.quake * 7);
    h.pivot.rotation.z = Math.sin(st.quake * 42) * 0.05 * o.shake * e;
    if (st.quake > 0.9) { st.quake = -1; h.pivot.rotation.z = 0; }
  }
  if (st.bump >= 0) {                                                  // nảy nhẹ lên rồi xuống
    st.bump += dt;
    h.pivot.position.y = st.bumpAmp * Math.abs(Math.sin(st.bump * 11)) * Math.exp(-st.bump * 6);
    if (st.bump > 0.9) { st.bump = -1; h.pivot.position.y = 0; }
  }
  stepPuffs(st, dt);
}

/** Dựng đứng dậy. Với hinge: applyRise rồi Promise theo thời lượng. Với Object3D: tự xoay từ nằm bẹp về đứng. */
export function riseUp(world, target, opts = {}) {
  const o = { delay: 0, duration: 1.1, dust: true, sound: true, shake: 1, bounce: 0.12, ...opts };
  if (target && typeof target.set === 'function') {
    applyRise(world, target, o);
    return new Promise((res) => setTimeout(res, (o.delay + o.duration) * 1000));
  }
  const obj = target;
  if (!obj) return Promise.resolve();
  obj.rotation.x = LIE - 0.02;                                         // nằm bẹp (ngửa, gần -88 độ)
  return new Promise((res) => {
    const t0 = performance.now(), st = { o, world, puffs: [] }, parent = obj.parent;
    let dusted = false, last = t0;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000 - o.delay;
      if (t >= 0 && !dusted) { dusted = true; puff(st, parent, obj.position, 6, 0.6); world?.sound?.flap?.({ size: 0.22, up: true, distance: 3 }); }
      if (t >= 0) {
        const u = Math.min(1, t / o.duration), e = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);  // easeOutBack
        obj.rotation.x = LIE - 0.02 + (0 - (LIE - 0.02)) * Math.min(1.08, Math.max(0, e));
        if (u >= 1) { obj.rotation.x = 0; puff(st, parent, obj.position, 8, 1); world?.sound?.step?.({ surface: 'path', foot: 0, distance: 3 }); }
      }
      stepPuffs(st, dt);
      if (t >= o.duration + 0.9 && st.puffs.length === 0) return res();
      if (t > o.duration + 3) return res();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
