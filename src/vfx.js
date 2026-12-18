// Three.js AAA Papercraft VFX Module — zero-allocation, deterministic, NaN-safe,
// HalfFloatType HDR-friendly (peak <= 2.2) layered visual effects for the papercraft board & stage.
import * as THREE from 'three';

// ---- Deterministic math & easing helpers (zero allocation) --------------------------------------------------------
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0, e1, x) => {
  const t = e1 === e0 ? (x >= e1 ? 1 : 0) : clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => {
  const c = 1 - clamp01(t);
  return 1 - c * c * c;
};
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp01(t) - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
};

/** Deterministic LCG PRNG in [0, 1). Never uses Math.random(). */
function createSeededRng(seed) {
  let state = seed | 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return ((state >>> 0) % 1000000) / 1000000;
  };
}

// ---- Startup-baked seamless procedural DataTextures (zero network calls) ------------------------------------------
function hash2(ix, iy, seed) {
  let n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

function periodicNoise(x, y, px, py, seed) {
  const fx = Math.floor(x);
  const fy = Math.floor(y);
  const tx = x - fx;
  const ty = y - fy;
  const ux = tx * tx * (3 - 2 * tx);
  const uy = ty * ty * (3 - 2 * ty);

  const x0 = ((fx % px) + px) % px;
  const x1 = (x0 + 1) % px;
  const y0 = ((fy % py) + py) % py;
  const y1 = (y0 + 1) % py;

  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function periodicFbm(u, v, basePx, basePy, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let px = basePx;
  let py = basePy;
  for (let o = 0; o < octaves; o += 1) {
    sum += amp * periodicNoise(u * px, v * py, px, py, seed + o * 31);
    norm += amp;
    amp *= 0.5;
    px *= 2;
    py *= 2;
  }
  return sum / norm;
}

function periodicVoronoiEdge(u, v, px, py, seed) {
  const x = u * px;
  const y = v * py;
  const ix = Math.floor(x);
  const iy = Math.floor(y);

  let d1 = 10;
  let d2 = 10;
  for (let oy = -1; oy <= 1; oy += 1) {
    for (let ox = -1; ox <= 1; ox += 1) {
      const cx = (((ix + ox) % px) + px) % px;
      const cy = (((iy + oy) % py) + py) % py;
      const rx = hash2(cx, cy, seed);
      const ry = hash2(cx, cy, seed + 17);
      const dx = ix + ox + rx - x;
      const dy = iy + oy + ry - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < d1) {
        d2 = d1;
        d1 = dist;
      } else if (dist < d2) {
        d2 = dist;
      }
    }
  }
  return clamp01(1.0 - (d2 - d1) * 2.5);
}

function finalizeDataTexture(data, size, wrap) {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 128px seamless 4-channel VFX noise atlas:
 *  R = domain-warped organic FBM (molten-ink vortex advection)
 *  G = 4:1 anisotropic painterly brushstroke streaks (slash ribbon)
 *  B = 8:1 crisp calligraphy shred streaks (slash ribbon + vortex serration)
 *  A = seamless Voronoi caustic ridges (golden Fresnel shock-dome)
 */
function bakeNoiseTexture(size = 128, seed = 1337) {
  const s = seed | 0;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const wx = periodicFbm(u, v, 4, 4, 3, s + 11) - 0.5;
      const wy = periodicFbm(u, v, 4, 4, 3, s + 29) - 0.5;

      const rVal = periodicFbm(u + wx * 0.26, v + wy * 0.26, 5, 5, 4, s + 47);
      const gWarp = (periodicFbm(u, v, 3, 8, 2, s + 71) - 0.5) * 0.15;
      const gVal = periodicFbm(u + gWarp * 0.4, v + gWarp * 0.15, 3, 14, 4, s + 103);
      const bRaw = periodicFbm(u, v + wy * 0.08, 4, 24, 3, s + 157);
      const bVal = clamp01((bRaw - 0.27) * 2.15);
      const aVal = periodicVoronoiEdge(u + wx * 0.08, v + wy * 0.08, 7, 7, s + 211);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(rVal * 255);
      data[idx + 1] = Math.round(gVal * 255);
      data[idx + 2] = Math.round(bVal * 255);
      data[idx + 3] = Math.round(aVal * 255);
    }
  }
  return finalizeDataTexture(data, size, THREE.RepeatWrapping);
}

/** 64px crisp 4-point concave star glint texture for 1-frame impact flashes. */
function bakeStarGlintTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const ny = ((y + 0.5) / size) * 2 - 1;
    for (let x = 0; x < size; x += 1) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const r = Math.sqrt(nx * nx + ny * ny);
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);

      const core = Math.exp(-r * r * 26.0);
      const spikeX = Math.exp(-ay * 16.0) * Math.max(0, 1.0 - ax * 1.04);
      const spikeY = Math.exp(-ax * 16.0) * Math.max(0, 1.0 - ay * 1.04);
      const spikes = Math.pow(Math.max(0.0001, Math.max(spikeX, spikeY)), 1.35) * 0.94;
      const halo = Math.exp(-r * r * 6.0) * 0.34 * Math.max(0, 1.0 - r);
      const edgeFade = clamp01((1.0 - r) * 4.5);

      const intensity = clamp01((core + spikes + halo) * edgeFade);
      const val = Math.round(intensity * 255);

      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = val;
    }
  }
  return finalizeDataTexture(data, size, THREE.ClampToEdgeWrapping);
}

// ---- Parametric papercraft VFX geometries (allocated once at init) ------------------------------------------------

/** Creased origami diamond paper-confetti slip with crisp non-indexed facets. */
function createPaperConfettiGeometry() {
  // Two triangles folded along the vertical spine for tactile papercraft specular catch.
  const positions = new Float32Array([
    // Left facet
    0.0, 0.24, 0.03,
    -0.15, 0.0, -0.025,
    0.0, -0.24, 0.03,
    // Right facet
    0.0, 0.24, 0.03,
    0.0, -0.24, 0.03,
    0.15, 0.0, -0.025,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Polar-mapped cupped disc: U = seamless angle [0..1], V = radius [0..1]. */
function createPolarRingGeometry(innerR, outerR, thetaSegs = 64, radSegs = 8, cupHeight = 0.04) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ir = 0; ir <= radSegs; ir += 1) {
    const v = ir / radSegs;
    const r = innerR + (outerR - innerR) * v;
    const y = cupHeight * v * v;
    for (let it = 0; it <= thetaSegs; it += 1) {
      const u = it / thetaSegs;
      const ang = u * Math.PI * 2;
      positions.push(Math.cos(ang) * r, y, Math.sin(ang) * r);
      uvs.push(u, v);
    }
  }

  const stride = thetaSegs + 1;
  for (let ir = 0; ir < radSegs; ir += 1) {
    for (let it = 0; it < thetaSegs; it += 1) {
      const a = ir * stride + it;
      const b = a + 1;
      const c = (ir + 1) * stride + it;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Calligraphic banked arc slash ribbon: U along arc [0..1], V across tapered width [0..1]. */
function createArcRibbonGeometry({
  radiusStart = 1.45,
  radiusEnd = 1.95,
  width = 0.62,
  arcAngle = Math.PI * 1.45,
  yStart = 0.35,
  yEnd = 0.95,
  yArch = 0.42,
  bankAngle = 0.42,
  bankTwist = 0.35,
  segsU = 56,
  segsV = 3,
  widthTaper = 0.72,
} = {}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iu = 0; iu <= segsU; iu += 1) {
    const u = iu / segsU;
    const theta = u * arcAngle;
    const r = radiusStart + (radiusEnd - radiusStart) * u;
    const cy = yStart + (yEnd - yStart) * u + Math.sin(u * Math.PI) * yArch;
    const cx = Math.cos(theta) * r;
    const cz = Math.sin(theta) * r;

    const radX = Math.cos(theta);
    const radZ = Math.sin(theta);
    const taper = 1.0 - widthTaper * Math.pow(Math.max(0.0001, Math.abs(u * 2.0 - 1.0)), 2.2);
    const halfW = width * 0.5 * taper;

    const bank = bankAngle + bankTwist * (u - 0.5);
    const cosB = Math.cos(bank);
    const sinB = Math.sin(bank);
    const dirX = radX * cosB;
    const dirY = sinB;
    const dirZ = radZ * cosB;

    for (let iv = 0; iv <= segsV; iv += 1) {
      const v = iv / segsV;
      const offset = (v - 0.5) * 2.0 * halfW;
      positions.push(cx + dirX * offset, cy + dirY * offset, cz + dirZ * offset);
      uvs.push(u, v);
    }
  }

  const stride = segsV + 1;
  for (let iu = 0; iu < segsU; iu += 1) {
    for (let iv = 0; iv < segsV; iv += 1) {
      const a = iu * stride + iv;
      const b = a + 1;
      const c = (iu + 1) * stride + iv;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Open-bottom cupola energy dome with slight base flare for golden celebration shock-dome. */
function createEnergyDomeGeometry(radius = 1.0, segsW = 48, segsH = 22) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let ih = 0; ih <= segsH; ih += 1) {
    const v = ih / segsH;
    const phi = (1.0 - v) * (Math.PI * 0.495);
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    const oneMinusV = 1.0 - v;
    const r = radius * (sinP * (1.0 + 0.05 * oneMinusV * oneMinusV * oneMinusV));
    const y = radius * 0.96 * cosP;

    for (let iw = 0; iw <= segsW; iw += 1) {
      const u = iw / segsW;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      positions.push(cosT * r, y, sinT * r);
      normals.push(cosT * sinP, cosP, sinT * sinP);
      uvs.push(u, v);
    }
  }

  const stride = segsW + 1;
  for (let ih = 0; ih < segsH; ih += 1) {
    for (let iw = 0; iw < segsW; iw += 1) {
      const a = ih * stride + iw;
      const b = a + 1;
      const c = (ih + 1) * stride + iw;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

// ---- NaN-safe, HDR-clamped (<= 2.2) custom ShaderMaterials --------------------------------------------------------

function createSlashRibbonMaterial(noiseTex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uNoise: { value: noiseTex },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uDissolve: { value: 0 },
      uHdrBoost: { value: 1.55 },
      uColorOuter: { value: new THREE.Color('#3a2414') },
      uColorMid: { value: new THREE.Color('#d9a33a') },
      uColorHot: { value: new THREE.Color('#fff5d6') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uDissolve;
      uniform float uHdrBoost;
      uniform vec3 uColorOuter;
      uniform vec3 uColorMid;
      uniform vec3 uColorHot;
      varying vec2 vUv;

      void main() {
        if (uOpacity <= 0.001) discard;
        vec2 uv1 = vec2(vUv.x * 2.1 - uTime * 3.2, vUv.y * 1.15);
        vec4 n = texture2D(uNoise, uv1);

        float endFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.74, 1.0, vUv.x));
        float crossCenter = clamp(1.0 - abs(vUv.y * 2.0 - 1.0), 0.0, 1.0);
        float coreBand = pow(max(0.0001, crossCenter), 1.6);

        float energy = clamp((coreBand * 0.72 + n.g * 0.34 + n.b * 0.26) * endFade, 0.0, 1.0);
        float mask = smoothstep(uDissolve, uDissolve + 0.18, energy);

        vec3 col = mix(uColorOuter, uColorMid, smoothstep(0.16, 0.54, energy));
        col = mix(col, uColorHot * uHdrBoost, smoothstep(0.56, 0.88, energy));
        col = min(col, vec3(2.2));

        float alpha = clamp(mask * uOpacity, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function createSdfSigilMaterial(lowfx) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uClimax: { value: 0 },
      uStyle: { value: 0 },
      uLowFx: { value: lowfx ? 1.0 : 0.0 },
      uPrimaryColor: { value: new THREE.Color('#e0a23a') },
      uSecondaryColor: { value: new THREE.Color('#b56c2a') },
      uCoreColor: { value: new THREE.Color('#fff5d4') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uClimax;
      uniform float uStyle;
      uniform float uLowFx;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSecondaryColor;
      uniform vec3 uCoreColor;
      varying vec2 vUv;

      float safeAtan(float y, float x) {
        return atan(y, abs(x) < 1e-5 ? (x < 0.0 ? -1e-5 : 1e-5) : x);
      }

      float sdPolygon(vec2 p, float r, float n) {
        float a = safeAtan(p.y, p.x);
        float seg = 6.2831853 / max(3.0, n);
        return cos(floor(0.5 + a / seg) * seg - a) * length(p) - r;
      }

      float glowLine(float d, float sharp) {
        float x = d * sharp;
        return exp(-(x * x));
      }

      void main() {
        if (uIntensity <= 0.001) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.02) discard;

        float line = 0.0;
        float accent = 0.0;

        if (uLowFx > 0.5) {
          // Simplified static-speed concentric ring for lowfx
          float a = safeAtan(p.y, p.x) + uTime * 0.55;
          line = glowLine(r - 0.86, 26.0) * 1.05 + glowLine(r - 0.62, 28.0) * 0.72;
          accent = smoothstep(0.55, 0.92, cos(a * 12.0)) *
                   smoothstep(0.68, 0.73, r) * (1.0 - smoothstep(0.79, 0.84, r)) * 0.8;
        } else {
          float rot1 = uTime * 0.85;
          float rot2 = -uTime * 1.35;
          float c1 = cos(rot1), s1 = sin(rot1);
          float c2 = cos(rot2), s2 = sin(rot2);
          vec2 p1 = vec2(p.x * c1 - p.y * s1, p.x * s1 + p.y * c1);
          vec2 p2 = vec2(p.x * c2 - p.y * s2, p.x * s2 + p.y * c2);
          float a1 = safeAtan(p1.y, p1.x);
          float a2 = safeAtan(p2.y, p2.x);

          if (uStyle < 0.5) {
            // 0 ('rune'): Counter-rotating concentric runic rings + interlocking star seal
            float outerRing = glowLine(r - 0.88, 30.0) * 1.0 + glowLine(r - 0.76, 34.0) * 0.75;
            float innerRing = glowLine(r - 0.50, 32.0) * 0.82;
            float triA = glowLine(abs(sdPolygon(p2, 0.62, 3.0)), 28.0);
            float triB = glowLine(abs(sdPolygon(-p2, 0.62, 3.0)), 28.0);
            line = outerRing + innerRing + (triA + triB) * 0.72;

            // Counter-rotating carved rune ticks between r=0.76..0.88 and r=0.52..0.64
            float runeBandOuter = smoothstep(0.77, 0.80, r) * (1.0 - smoothstep(0.84, 0.87, r));
            float runeGlyphs = smoothstep(0.35, 0.82, sin(a1 * 18.0) * cos(a1 * 5.0 + 0.7));
            float runeBandInner = smoothstep(0.52, 0.55, r) * (1.0 - smoothstep(0.60, 0.63, r));
            float innerGlyphs = smoothstep(0.55, 0.90, cos(a2 * 12.0));
            accent = runeBandOuter * runeGlyphs * 1.15 + runeBandInner * innerGlyphs * 0.85;
          } else if (uStyle < 1.5) {
            // 1 ('hex'): Counter-rotating hexagonal ward
            line = glowLine(abs(sdPolygon(p1, 0.74, 6.0)), 28.0) * 1.05 +
                   glowLine(abs(sdPolygon(p2, 0.48, 6.0)), 32.0) * 0.85 +
                   glowLine(r - 0.88, 30.0) * 0.75;
            accent = smoothstep(0.88, 0.98, cos(a1 * 6.0)) *
                     smoothstep(0.46, 0.52, r) * (1.0 - smoothstep(0.84, 0.90, r)) * 1.1;
          } else {
            // 2 ('ward'): Astrolabe dial with counter-rotating crosshairs
            float teeth = smoothstep(0.45, 0.78, cos(a1 * 16.0)) *
                          smoothstep(0.78, 0.82, r) * (1.0 - smoothstep(0.88, 0.92, r));
            line = glowLine(r - 0.84, 32.0) + glowLine(r - 0.58, 34.0) * 0.85 + teeth * 0.95;
            accent = (exp(-abs(p2.x) * 36.0) + exp(-abs(p2.y) * 36.0)) *
                     (1.0 - smoothstep(0.42, 0.58, r)) * 0.9;
          }
        }

        float edgeFade = 1.0 - smoothstep(0.92, 1.0, r);
        float boost = 1.0 + uClimax * 0.65;
        vec3 col = (uPrimaryColor * line * 1.1 + uSecondaryColor * accent * 1.2 +
                    uCoreColor * max(line, accent) * 0.45) * boost;
        col = min(col, vec3(2.2));

        float alpha = clamp((line + accent) * edgeFade * uIntensity, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * uIntensity, alpha);
      }
    `,
  });
}

function createBossVortexMaterial(noiseTex, lowfx) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uNoise: { value: noiseTex },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uDissolve: { value: 1 },
      uLowFx: { value: lowfx ? 1.0 : 0.0 },
      uHdrBoost: { value: 1.55 },
      uColorOuter: { value: new THREE.Color('#1c0b08') },
      uColorMid: { value: new THREE.Color('#b4532f') },
      uColorInner: { value: new THREE.Color('#e88a3a') },
      uColorHot: { value: new THREE.Color('#ffebb8') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uDissolve;
      uniform float uLowFx;
      uniform float uHdrBoost;
      uniform vec3 uColorOuter;
      uniform vec3 uColorMid;
      uniform vec3 uColorInner;
      uniform vec3 uColorHot;
      varying vec2 vUv;

      void main() {
        if (uOpacity <= 0.001) discard;
        float angle = vUv.x;
        float rad = clamp(vUv.y, 0.0, 1.0);

        if (uLowFx > 0.5) {
          // Simple radial pulse fallback for lowfx (drops noise advection)
          float pulse = 0.5 + 0.5 * sin(rad * 12.0 - uTime * 4.0);
          float ring = smoothstep(0.08, 0.24, rad) * (1.0 - smoothstep(0.74, 0.98, rad));
          float energy = clamp(ring * (0.55 + 0.45 * pulse), 0.0, 1.0);
          float mask = smoothstep(uDissolve, uDissolve + 0.2, energy);
          vec3 col = mix(uColorOuter, uColorMid, smoothstep(0.15, 0.55, energy));
          col = mix(col, uColorInner * 1.2, smoothstep(0.55, 0.90, energy));
          col = min(col, vec3(2.2));
          float alpha = clamp(mask * uOpacity * 0.85, 0.0, 1.0);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
          return;
        }

        // Molten-ink polar-twisted vortex with 2-layer noise advection
        float twist = pow(max(0.0001, 1.0 - rad), 1.35) * 2.4;
        vec2 uv1 = vec2(angle * 3.0 + twist - uTime * 0.55, rad * 1.7 + uTime * 0.28);
        vec4 n1 = texture2D(uNoise, uv1);

        vec2 uv2 = vec2(
          angle * 4.5 + twist * 1.35 - uTime * 0.78 + (n1.r - 0.5) * 0.24,
          rad * 2.2 - uTime * 0.22 + (n1.g - 0.5) * 0.16
        );
        vec4 n2 = texture2D(uNoise, uv2);

        float rDist = rad + (n2.g - 0.45) * 0.20 + (n1.b - 0.40) * 0.12;
        float radialMask = smoothstep(0.06, 0.22, rDist) * (1.0 - smoothstep(0.76, 0.98, rDist));

        float energy = clamp((n1.r * 0.42 + n2.g * 0.34 + n1.b * 0.32) * radialMask, 0.0, 1.0);
        float mask = smoothstep(uDissolve, uDissolve + 0.16, energy);
        float erodeEdge = smoothstep(uDissolve, uDissolve + 0.04, energy) *
                          (1.0 - smoothstep(uDissolve + 0.04, uDissolve + 0.16, energy));

        // Dark ink rim -> molten mid -> amber filaments -> hot core (clamped <= 2.2)
        vec3 col = mix(uColorOuter, uColorMid, smoothstep(0.14, 0.46, energy));
        col = mix(col, uColorInner, smoothstep(0.46, 0.76, energy));
        col = mix(col, uColorHot * uHdrBoost, smoothstep(0.76, 0.95, energy));
        col += uColorHot * erodeEdge * uHdrBoost * 0.65;
        col = min(col, vec3(2.2));

        float alpha = clamp(mask * uOpacity * 0.92, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function createShockDomeMaterial(noiseTex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uNoise: { value: noiseTex },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uFresnelPower: { value: 2.3 },
      uHdrBoost: { value: 1.5 },
      uColorBase: { value: new THREE.Color('#6b4814') },
      uColorRim: { value: new THREE.Color('#d9a33a') },
      uColorHot: { value: new THREE.Color('#fff6d6') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal + vec3(1e-5));
        vViewDir = normalize(cameraPosition - wp.xyz + vec3(1e-5));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uFresnelPower;
      uniform float uHdrBoost;
      uniform vec3 uColorBase;
      uniform vec3 uColorRim;
      uniform vec3 uColorHot;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      void main() {
        if (uOpacity <= 0.001) discard;
        vec3 nW = normalize(vNormalW + vec3(1e-5));
        vec3 vD = normalize(vViewDir + vec3(1e-5));
        float ndotv = clamp(abs(dot(nW, vD)), 0.0, 1.0);
        float fresnel = pow(max(0.0001, 1.0 - ndotv), uFresnelPower);

        vec4 n1 = texture2D(uNoise, vec2(vUv.x * 3.0 - uTime * 0.35, vUv.y * 2.0 + uTime * 0.25));
        float caustics = smoothstep(0.46, 0.90, n1.a);
        float baseRim = (1.0 - smoothstep(0.0, 0.14, vUv.y)) * 0.72;

        vec3 col = mix(uColorBase, uColorRim * 1.25, clamp(fresnel + caustics * 0.42, 0.0, 1.0));
        col += uColorHot * (baseRim * 1.15 + fresnel * caustics * 0.65) * uHdrBoost;
        col = min(col, vec3(2.2));

        float alpha = clamp((0.14 + fresnel * 0.72 + caustics * 0.20 + baseRim * 0.55) * uOpacity, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

// ---- Main PaperVfx controller class -------------------------------------------------------------------------------

export class PaperVfx {
  constructor(scene, { lowfx = false, seed = 1337 } = {}) {
    this.scene = scene;
    this.lowfx = Boolean(lowfx);
    this.seed = seed | 0;
    this._rng = createSeededRng(this.seed);
    this._time = 0;
    this._disposed = false;

    // Pre-allocated scratch math objects (zero per-frame allocations)
    this._v0 = new THREE.Vector3();
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._q0 = new THREE.Quaternion();
    this._e0 = new THREE.Euler();
    this._m0 = new THREE.Matrix4();
    this._zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    this._c0 = new THREE.Color();
    this._c1 = new THREE.Color();
    this._c2 = new THREE.Color();

    // Bake procedural DataTextures once (128px noise, 64px starGlint)
    this.textures = {
      noise: bakeNoiseTexture(128, this.seed),
      starGlint: bakeStarGlintTexture(64),
    };

    // Root container for clean scene teardown
    this.root = new THREE.Group();
    this.root.name = 'PaperVfxRoot';
    this.scene.add(this.root);

    this._initConfettiPool();
    this._initStarGlints();
    this._initSlashRibbon();
    this._initSigil();
    this._initBossVortex();
    this._initShockDome();
  }

  _readPos(pos, out) {
    if (!pos) return out.set(0, 0, 0);
    if (Array.isArray(pos)) return out.set(pos[0] || 0, pos[1] || 0, pos[2] || 0);
    return out.set(pos.x || 0, pos.y || 0, pos.z || 0);
  }

  // ---- Layer 1: Pooled paper-confetti InstancedMesh + 1-frame starGlint + slash ribbon ----------------------------

  _initConfettiPool() {
    const cap = this.lowfx ? 12 : 96;
    this._confettiCap = cap;
    this._confettiCursor = 0;
    this._confettiActive = 0;

    this._cActive = new Uint8Array(cap);
    this._cAge = new Float32Array(cap);
    this._cLife = new Float32Array(cap);
    this._cPx = new Float32Array(cap);
    this._cPy = new Float32Array(cap);
    this._cPz = new Float32Array(cap);
    this._cVx = new Float32Array(cap);
    this._cVy = new Float32Array(cap);
    this._cVz = new Float32Array(cap);
    this._cRx = new Float32Array(cap);
    this._cRy = new Float32Array(cap);
    this._cRz = new Float32Array(cap);
    this._cVrx = new Float32Array(cap);
    this._cVry = new Float32Array(cap);
    this._cVrz = new Float32Array(cap);
    this._cScale = new Float32Array(cap);
    this._cFloorY = new Float32Array(cap);
    this._cPhase = new Float32Array(cap);

    this._confettiGeo = createPaperConfettiGeometry();
    this._confettiMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.68,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    this._confettiMesh = new THREE.InstancedMesh(this._confettiGeo, this._confettiMat, cap);
    this._confettiMesh.frustumCulled = false;
    this._confettiMesh.castShadow = false;
    this._confettiMesh.receiveShadow = false;
    this._confettiMesh.visible = false;

    // Pre-initialize all instance matrices & colors so setColorAt never allocates at runtime
    this._c0.setHex(0xd9a33a);
    for (let i = 0; i < cap; i += 1) {
      this._confettiMesh.setMatrixAt(i, this._zeroMat);
      this._confettiMesh.setColorAt(i, this._c0);
    }
    this._confettiMesh.instanceMatrix.needsUpdate = true;
    if (this._confettiMesh.instanceColor) this._confettiMesh.instanceColor.needsUpdate = true;
    this.root.add(this._confettiMesh);
  }

  _initStarGlints() {
    const count = 2;
    this._glints = [];
    for (let i = 0; i < count; i += 1) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.starGlint,
        color: 0xfff5d6,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.root.add(sprite);
      this._glints.push({ sprite, mat, active: false, age: 0, dur: 0.095, maxScale: 3.4 });
    }
    this._glintCursor = 0;
  }

  _initSlashRibbon() {
    this._slashState = { active: false, age: 0, dur: 0.36, baseYaw: 0 };
    if (this.lowfx) {
      this._slashGeo = null;
      this._slashMat = null;
      this._slashMesh = null;
      return;
    }
    this._slashGeo = createArcRibbonGeometry();
    this._slashMat = createSlashRibbonMaterial(this.textures.noise);
    this._slashMesh = new THREE.Mesh(this._slashGeo, this._slashMat);
    this._slashMesh.visible = false;
    this._slashMesh.renderOrder = 4;
    this.root.add(this._slashMesh);
  }

  _spawnConfettiWave(origin, colorHex, count, loft, spread, baseScale) {
    const n = Math.min(count, this._confettiCap);
    this._c0.set(colorHex);
    let colorDirty = false;
    let matDirty = false;

    for (let k = 0; k < n; k += 1) {
      const idx = this._confettiCursor;
      this._confettiCursor = (this._confettiCursor + 1) % this._confettiCap;

      const wasActive = this._cActive[idx];
      if (!wasActive) {
        this._cActive[idx] = 1;
        this._confettiActive += 1;
      }

      const ang = this._rng() * Math.PI * 2;
      const spd = spread * (0.45 + this._rng() * 0.85);
      const up = loft * (0.65 + this._rng() * 0.75);

      this._cAge[idx] = 0;
      this._cLife[idx] = 0.72 + this._rng() * 0.58;
      this._cPx[idx] = origin.x + (this._rng() - 0.5) * 0.35;
      this._cPy[idx] = origin.y + 0.3 + this._rng() * 0.35;
      this._cPz[idx] = origin.z + (this._rng() - 0.5) * 0.35;
      this._cVx[idx] = Math.cos(ang) * spd;
      this._cVy[idx] = up;
      this._cVz[idx] = Math.sin(ang) * spd;
      this._cRx[idx] = this._rng() * Math.PI * 2;
      this._cRy[idx] = this._rng() * Math.PI * 2;
      this._cRz[idx] = this._rng() * Math.PI * 2;
      this._cVrx[idx] = (this._rng() - 0.5) * 14.0;
      this._cVry[idx] = (this._rng() - 0.5) * 12.0;
      this._cVrz[idx] = (this._rng() - 0.5) * 14.0;
      this._cScale[idx] = baseScale * (0.7 + this._rng() * 0.75);
      this._cFloorY[idx] = origin.y + 0.08;
      this._cPhase[idx] = this._rng() * Math.PI * 2;

      // Subtle paper-tone shade variation around the requested color (no allocation)
      const shadeShift = 0.86 + this._rng() * 0.32;
      this._c1.copy(this._c0).multiplyScalar(shadeShift);
      if (this._rng() > 0.72) this._c1.lerp(this._c2.setHex(0xfff6e0), 0.38);
      this._confettiMesh.setColorAt(idx, this._c1);
      colorDirty = true;
      matDirty = true;
    }

    if (colorDirty && this._confettiMesh.instanceColor) {
      this._confettiMesh.instanceColor.needsUpdate = true;
    }
    if (matDirty) {
      this._confettiMesh.visible = true;
    }
  }

  _triggerGlint(origin, colorHex, maxScale = 3.4) {
    const slot = this._glints[this._glintCursor];
    this._glintCursor = (this._glintCursor + 1) % this._glints.length;
    slot.active = true;
    slot.age = 0;
    slot.dur = 0.095;
    slot.maxScale = maxScale;

    this._c0.set(colorHex).lerp(this._c1.setHex(0xffffff), 0.65);
    slot.mat.color.copy(this._c0);
    slot.mat.opacity = 1.0;
    slot.sprite.position.set(origin.x, origin.y + 0.55, origin.z);
    slot.sprite.scale.setScalar(maxScale);
    slot.sprite.visible = true;
  }

  burst(pos, { color = 0xd9a33a, count = 28, style = 'spark' } = {}) {
    if (this._disposed) return;
    const origin = this._readPos(pos, this._v0);
    const capped = this.lowfx ? Math.min(count, 12) : count;

    const loft = style === 'slash' ? 4.4 : 5.4;
    const spread = style === 'slash' ? 4.6 : 3.8;
    const scale = style === 'slash' ? 1.05 : 0.95;

    this._spawnConfettiWave(origin, color, capped, loft, spread, scale);
    this._triggerGlint(origin, color, style === 'slash' ? 4.2 : 3.2);

    // Calligraphic arc slash ribbon (skipped in lowfx)
    if (!this.lowfx && style === 'slash' && this._slashMesh) {
      const s = this._slashState;
      s.active = true;
      s.age = 0;
      s.dur = 0.36;
      s.baseYaw = this._rng() * Math.PI * 2;

      this._c0.set(color);
      this._slashMat.uniforms.uColorMid.value.copy(this._c0);
      this._slashMat.uniforms.uColorOuter.value.copy(this._c0).multiplyScalar(0.28);
      this._slashMat.uniforms.uColorHot.value.copy(this._c0).lerp(this._c1.setHex(0xfff8e6), 0.78);
      this._slashMat.uniforms.uOpacity.value = 1.0;
      this._slashMat.uniforms.uDissolve.value = 0.0;
      this._slashMat.uniforms.uTime.value = 0.0;

      this._slashMesh.position.set(origin.x, origin.y + 0.4, origin.z);
      this._slashMesh.rotation.set(0, s.baseYaw, (this._rng() - 0.5) * 0.28);
      this._slashMesh.scale.setScalar(1.0);
      this._slashMesh.visible = true;
    }
  }

  // ---- Layer 2: Ground SDF procedural rune circle (y = 0.06, polygonOffset, 5-beat ease-out-back) -----------------

  _initSigil() {
    this._sigilGeo = new THREE.PlaneGeometry(2, 2);
    this._sigilGeo.rotateX(-Math.PI / 2);
    this._sigilMat = createSdfSigilMaterial(this.lowfx);
    this._sigilMesh = new THREE.Mesh(this._sigilGeo, this._sigilMat);
    this._sigilMesh.visible = false;
    this._sigilMesh.renderOrder = 2;
    this.root.add(this._sigilMesh);

    this._sigilState = {
      mode: 'idle', // 'idle' | 'showing' | 'hiding'
      age: 0,
      hideAge: 0,
      radius: 2.6,
      lastIntensity: 0,
    };
  }

  showSigil(pos, { color = 0xe0a23a, radius = 2.6, style = 'rune' } = {}) {
    if (this._disposed) return;
    const origin = this._readPos(pos, this._v0);
    const st = this._sigilState;
    st.mode = 'showing';
    st.age = 0;
    st.hideAge = 0;
    st.radius = Math.max(0.2, radius);

    const styleIdx = style === 'hex' ? 1.0 : style === 'ward' ? 2.0 : 0.0;
    this._c0.set(color);
    this._sigilMat.uniforms.uStyle.value = styleIdx;
    this._sigilMat.uniforms.uPrimaryColor.value.copy(this._c0);
    this._sigilMat.uniforms.uSecondaryColor.value.copy(this._c0).multiplyScalar(0.75);
    this._sigilMat.uniforms.uCoreColor.value.copy(this._c0).lerp(this._c1.setHex(0xfff6dc), 0.78);
    this._sigilMat.uniforms.uIntensity.value = 0.0;
    this._sigilMat.uniforms.uClimax.value = 0.0;

    this._sigilMesh.position.set(origin.x, origin.y + 0.06, origin.z);
    this._sigilMesh.scale.setScalar(0.01);
    this._sigilMesh.visible = true;
  }

  hideSigil() {
    if (this._disposed) return;
    const st = this._sigilState;
    if (st.mode === 'idle') return;
    st.mode = 'hiding';
    st.hideAge = 0;
    st.lastIntensity = this._sigilMat.uniforms.uIntensity.value;
  }

  // ---- Layer 3: Molten-ink swirling ground vortex (boss / gate / doom telegraph) ----------------------------------

  _initBossVortex() {
    const thetaSegs = this.lowfx ? 36 : 68;
    const radSegs = this.lowfx ? 4 : 10;
    this._vortexGeo = createPolarRingGeometry(0.06, 1.0, thetaSegs, radSegs, 0.05);
    this._vortexMat = createBossVortexMaterial(this.textures.noise, this.lowfx);
    this._vortexMesh = new THREE.Mesh(this._vortexGeo, this._vortexMat);
    this._vortexMesh.visible = false;
    this._vortexMesh.renderOrder = 1;
    this.root.add(this._vortexMesh);

    this._vortexState = {
      mode: 'idle', // 'idle' | 'showing' | 'hiding'
      age: 0,
      hideAge: 0,
      radius: 3.4,
      lastOpacity: 0,
    };
  }

  showBossVortex(pos, { color = 0xb4532f, radius = 3.4 } = {}) {
    if (this._disposed) return;
    const origin = this._readPos(pos, this._v0);
    const st = this._vortexState;
    st.mode = 'showing';
    st.age = 0;
    st.hideAge = 0;
    st.radius = Math.max(0.2, radius);

    this._c0.set(color);
    this._vortexMat.uniforms.uColorMid.value.copy(this._c0);
    // Dark burnt-ink outer rim for strong contrast against bright parchment ground
    this._vortexMat.uniforms.uColorOuter.value.copy(this._c0).multiplyScalar(0.18);
    this._vortexMat.uniforms.uColorInner.value.copy(this._c0).lerp(this._c1.setHex(0xf2a849), 0.48);
    this._vortexMat.uniforms.uColorHot.value.copy(this._c0).lerp(this._c1.setHex(0xfff0cc), 0.78);
    this._vortexMat.uniforms.uOpacity.value = 0.0;
    this._vortexMat.uniforms.uDissolve.value = 0.85;

    this._vortexMesh.position.set(origin.x, origin.y + 0.05, origin.z);
    this._vortexMesh.scale.setScalar(st.radius * 0.25);
    this._vortexMesh.visible = true;
  }

  hideBossVortex() {
    if (this._disposed) return;
    const st = this._vortexState;
    if (st.mode === 'idle') return;
    st.mode = 'hiding';
    st.hideAge = 0;
    st.lastOpacity = this._vortexMat.uniforms.uOpacity.value;
  }

  // ---- Layer 4: Celebrate (Golden Fresnel shock-dome + dual paper-confetti burst) ---------------------------------

  _initShockDome() {
    this._domeState = { active: false, age: 0, dur: 1.05, maxRadius: 5.2 };
    if (this.lowfx) {
      this._domeGeo = null;
      this._domeMat = null;
      this._domeMesh = null;
      return;
    }
    this._domeGeo = createEnergyDomeGeometry(1.0, 48, 22);
    this._domeMat = createShockDomeMaterial(this.textures.noise);
    this._domeMesh = new THREE.Mesh(this._domeGeo, this._domeMat);
    this._domeMesh.visible = false;
    this._domeMesh.renderOrder = 3;
    this.root.add(this._domeMesh);
  }

  celebrate(pos, { color = 0xd9a33a } = {}) {
    if (this._disposed) return;
    const origin = this._readPos(pos, this._v0);

    // Golden Fresnel shock-dome (skipped in lowfx)
    if (!this.lowfx && this._domeMesh) {
      const d = this._domeState;
      d.active = true;
      d.age = 0;
      d.dur = 1.05;
      d.maxRadius = 5.2;

      this._c0.set(color);
      this._domeMat.uniforms.uColorRim.value.copy(this._c0);
      this._domeMat.uniforms.uColorBase.value.copy(this._c0).multiplyScalar(0.35);
      this._domeMat.uniforms.uColorHot.value.copy(this._c0).lerp(this._c1.setHex(0xfff7dc), 0.8);
      this._domeMat.uniforms.uOpacity.value = 1.0;

      this._domeMesh.position.set(origin.x, origin.y + 0.04, origin.z);
      this._domeMesh.scale.setScalar(0.2);
      this._domeMesh.visible = true;
    }

    // Dual paper-confetti burst: primary rich gold + secondary sunlit parchment accent
    const primaryCount = this.lowfx ? 6 : 36;
    const secondaryCount = this.lowfx ? 6 : 28;
    this._spawnConfettiWave(origin, color, primaryCount, 7.2, 4.4, 1.15);

    this._c0.set(color).lerp(this._c1.setHex(0xfff1cc), 0.55);
    const accentHex = this._c0.getHex();
    this._v1.set(origin.x, origin.y + 0.45, origin.z);
    this._spawnConfettiWave(this._v1, accentHex, secondaryCount, 8.6, 5.4, 0.95);

    this._triggerGlint(origin, color, 4.6);
  }

  // ---- Per-frame zero-allocation update(dt, elapsed) --------------------------------------------------------------

  update(dt, elapsed) {
    if (this._disposed) return;
    const step = Math.min(Math.max(0, dt || 0), 0.05);
    this._time += step;
    const t = typeof elapsed === 'number' && Number.isFinite(elapsed) ? elapsed : this._time;

    // 1) Update pooled paper-confetti InstancedMesh
    if (this._confettiActive > 0) {
      let dirty = false;
      let alive = 0;
      const cap = this._confettiCap;
      for (let i = 0; i < cap; i += 1) {
        if (!this._cActive[i]) continue;
        const age = (this._cAge[i] += step);
        const life = this._cLife[i];
        if (age >= life) {
          this._cActive[i] = 0;
          this._confettiMesh.setMatrixAt(i, this._zeroMat);
          dirty = true;
          continue;
        }
        alive += 1;
        const u = age / life;
        // Air drag + gravity + papercraft flutter sway
        const drag = Math.exp(-step * 2.1);
        this._cVx[i] *= drag;
        this._cVz[i] *= drag;
        this._cVy[i] = (this._cVy[i] - 11.5 * step) * Math.exp(-step * 0.65);

        const flutter = Math.sin(age * 9.0 + this._cPhase[i]) * 0.85;
        let px = this._cPx[i] + (this._cVx[i] + flutter * 0.45) * step;
        let py = this._cPy[i] + this._cVy[i] * step;
        let pz = this._cPz[i] + (this._cVz[i] + Math.cos(age * 8.0 + this._cPhase[i]) * 0.45) * step;

        const floorY = this._cFloorY[i];
        if (py < floorY) {
          py = floorY;
          this._cVy[i] = Math.abs(this._cVy[i]) * 0.28;
          this._cVx[i] *= 0.65;
          this._cVz[i] *= 0.65;
          this._cVrx[i] *= 0.6;
          this._cVry[i] *= 0.6;
          this._cVrz[i] *= 0.6;
        }

        this._cPx[i] = px;
        this._cPy[i] = py;
        this._cPz[i] = pz;

        this._cRx[i] += this._cVrx[i] * step;
        this._cRy[i] += this._cVry[i] * step;
        this._cRz[i] += this._cVrz[i] * step;

        const envIn = smoothstep(0.0, 0.08, u);
        const envOut = 1.0 - smoothstep(0.72, 1.0, u);
        const sc = Math.max(0.001, this._cScale[i] * envIn * envOut);

        this._v1.set(px, py, pz);
        this._e0.set(this._cRx[i], this._cRy[i], this._cRz[i]);
        this._q0.setFromEuler(this._e0);
        this._v2.set(sc, sc, sc);
        this._m0.compose(this._v1, this._q0, this._v2);
        this._confettiMesh.setMatrixAt(i, this._m0);
        dirty = true;
      }
      this._confettiActive = alive;
      if (dirty) this._confettiMesh.instanceMatrix.needsUpdate = true;
      if (alive === 0) this._confettiMesh.visible = false;
    }

    // 2) Update 1-frame starGlint impact flashes
    for (let i = 0; i < this._glints.length; i += 1) {
      const g = this._glints[i];
      if (!g.active) continue;
      g.age += step;
      if (g.age >= g.dur) {
        g.active = false;
        g.sprite.visible = false;
        g.mat.opacity = 0;
        continue;
      }
      const u = g.age / g.dur;
      // Hold hot 1-frame peak (~25ms), then snap-decay
      const decay = u < 0.25 ? 1.0 : 1.0 - smoothstep(0.25, 1.0, u);
      g.mat.opacity = decay;
      g.sprite.scale.setScalar(g.maxScale * (0.75 + 0.5 * decay));
    }

    // 3) Update calligraphic arc slash ribbon
    if (this._slashState.active && this._slashMesh) {
      const s = this._slashState;
      s.age += step;
      if (s.age >= s.dur) {
        s.active = false;
        this._slashMesh.visible = false;
        this._slashMat.uniforms.uOpacity.value = 0;
      } else {
        const u = s.age / s.dur;
        this._slashMat.uniforms.uTime.value = s.age;
        this._slashMat.uniforms.uDissolve.value = smoothstep(0.25, 1.0, u);
        this._slashMat.uniforms.uOpacity.value = smoothstep(0.0, 0.1, u) * (1.0 - smoothstep(0.55, 1.0, u));
        this._slashMesh.rotation.y = s.baseYaw + easeOutCubic(u) * 1.15;
        this._slashMesh.scale.setScalar(0.82 + easeOutCubic(u) * 0.42);
      }
    }

    // 4) Update ground SDF procedural rune sigil (5-beat ease-out-back reveal)
    if (this._sigilState.mode !== 'idle') {
      const st = this._sigilState;
      this._sigilMat.uniforms.uTime.value = t;
      if (st.mode === 'showing') {
        st.age += step;
        const a = st.age;
        let sc = st.radius;
        let intensity = 1.0;
        let climax = 0.0;

        if (a < 0.12) {
          // Beat 1: Anticipation gather
          const u = a / 0.12;
          sc = st.radius * (0.18 + 0.14 * smoothstep(0, 1, u));
          intensity = 0.65 * smoothstep(0, 1, u);
        } else if (a < 0.42) {
          // Beat 2: Ease-out-back telegraph reveal snap
          const u = (a - 0.12) / 0.30;
          sc = st.radius * (0.32 + 0.68 * easeOutBack(u));
          intensity = 0.65 + 0.35 * smoothstep(0, 1, u);
        } else if (a < 0.56) {
          // Beat 3: Hold + impact climax lock-in pulse
          const u = (a - 0.42) / 0.14;
          climax = Math.sin(u * Math.PI);
          sc = st.radius * (1.0 + 0.04 * climax);
          intensity = 1.0;
        } else {
          // Beat 4: Sustained breathing payload
          const breath = Math.sin((a - 0.56) * 3.2) * 0.025;
          sc = st.radius * (1.0 + breath);
          intensity = 0.92 + 0.08 * Math.sin((a - 0.56) * 2.4);
        }

        this._sigilMesh.scale.setScalar(Math.max(0.01, sc));
        this._sigilMat.uniforms.uIntensity.value = intensity;
        this._sigilMat.uniforms.uClimax.value = climax;
      } else if (st.mode === 'hiding') {
        // Beat 5: Cooling aftermath dissolve
        st.hideAge += step;
        const u = clamp01(st.hideAge / 0.35);
        if (u >= 1.0) {
          st.mode = 'idle';
          this._sigilMesh.visible = false;
          this._sigilMat.uniforms.uIntensity.value = 0;
          this._sigilMat.uniforms.uClimax.value = 0;
        } else {
          const fade = 1.0 - smoothstep(0, 1, u);
          this._sigilMesh.scale.setScalar(Math.max(0.01, st.radius * (0.88 + 0.12 * fade)));
          this._sigilMat.uniforms.uIntensity.value = st.lastIntensity * fade;
          this._sigilMat.uniforms.uClimax.value = 0;
        }
      }
    }

    // 5) Update molten-ink boss vortex
    if (this._vortexState.mode !== 'idle') {
      const st = this._vortexState;
      this._vortexMat.uniforms.uTime.value = t;
      if (st.mode === 'showing') {
        st.age += step;
        const u = clamp01(st.age / 0.48);
        const e = easeOutCubic(u);
        const pulse = st.age > 0.48 ? Math.sin((st.age - 0.48) * 2.8) * 0.03 : 0;
        this._vortexMesh.scale.setScalar(Math.max(0.01, st.radius * (0.25 + 0.75 * e + pulse)));
        this._vortexMat.uniforms.uOpacity.value = smoothstep(0, 0.75, u);
        this._vortexMat.uniforms.uDissolve.value = 0.82 * (1.0 - e) + 0.08;
      } else if (st.mode === 'hiding') {
        st.hideAge += step;
        const u = clamp01(st.hideAge / 0.42);
        if (u >= 1.0) {
          st.mode = 'idle';
          this._vortexMesh.visible = false;
          this._vortexMat.uniforms.uOpacity.value = 0;
          this._vortexMat.uniforms.uDissolve.value = 1.0;
        } else {
          const fade = 1.0 - smoothstep(0, 1, u);
          this._vortexMesh.scale.setScalar(Math.max(0.01, st.radius * (0.7 + 0.3 * fade)));
          this._vortexMat.uniforms.uOpacity.value = st.lastOpacity * fade;
          this._vortexMat.uniforms.uDissolve.value = 0.08 + 0.88 * u;
        }
      }
    }

    // 6) Update golden Fresnel shock-dome
    if (this._domeState.active && this._domeMesh) {
      const d = this._domeState;
      d.age += step;
      if (d.age >= d.dur) {
        d.active = false;
        this._domeMesh.visible = false;
        this._domeMat.uniforms.uOpacity.value = 0;
      } else {
        const u = d.age / d.dur;
        const sc = 0.25 + (d.maxRadius - 0.25) * easeOutCubic(u);
        this._domeMesh.scale.set(sc, sc * (0.85 - 0.15 * u), sc);
        this._domeMat.uniforms.uTime.value = t;
        this._domeMat.uniforms.uOpacity.value = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.45, 1.0, u));
      }
    }
  }

  // ---- Clean GPU resource disposal --------------------------------------------------------------------------------

  dispose() {
    if (this._disposed) return;
    this._disposed = true;

    if (this.root.parent) this.root.parent.remove(this.root);

    this._confettiGeo?.dispose();
    this._confettiMat?.dispose();
    for (let i = 0; i < this._glints.length; i += 1) {
      this._glints[i].mat.dispose();
    }
    this._slashGeo?.dispose();
    this._slashMat?.dispose();
    this._sigilGeo?.dispose();
    this._sigilMat?.dispose();
    this._vortexGeo?.dispose();
    this._vortexMat?.dispose();
    this._domeGeo?.dispose();
    this._domeMat?.dispose();

    this.textures.noise?.dispose();
    this.textures.starGlint?.dispose();
  }
}
