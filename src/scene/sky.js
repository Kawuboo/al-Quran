import * as THREE from 'three';
import { createNameMask } from './nameMask.js';
import { placeStars, sampleDust, STROKES } from './constellation.js';
import surahs from '../data/surahs.json';

// World: the Name lives in a square of side S centred on the origin, y up.
const S = 10;
export const INTRO_SECONDS = 4.2;

const NOISE = /* glsl */ `
// Hashes without sin(): phone GPUs compute sin() of large numbers imprecisely, which shows up
// as a grid in the sky. These stay random on every GPU (after Dave Hoskins, "Hash without Sine").
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}`;

// Deep space behind the Name: gradient, nebulae, Milky Way, thousands of stars, shooting stars.
const backgroundFrag = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uSpin;      // slow rotation of the sky, radians
uniform float uPx;        // device pixels per CSS pixel
uniform float uMotion;    // 0 = frozen picture
uniform float uShoot;     // 0 = no shooting stars (calm mode)
uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec2 uDrift;     // parallax, CSS pixels
${NOISE}

float starLayer(vec2 p, float cell, float density, float t) {
  vec2 c = floor(p / cell), f = p / cell - c;
  c = mod(c, 1024.0);
  float h = hash(c + cell);
  if (h > density) return 0.0;
  vec2 pos = 0.05 + 0.9 * hash2(c + 3.7 * cell);
  float d = length((f - pos) * cell);                     // distance in CSS pixels
  float b = pow(hash(c * 1.7 + 0.3), 6.0) * 0.9 + 0.03 + 0.06 * hash(c + 5.5); // a few bright, most faint
  float tw = 1.0 + uMotion * 0.35 * sin(t * (1.0 + 3.0 * hash(c + 9.1)) + 6.28 * hash(c));
  return b * tw * exp(-d * d * 1.6);
}

void main() {
  vec2 frag = gl_FragCoord.xy / uPx - uDrift;              // CSS pixels
  vec2 uv = gl_FragCoord.xy / uRes;
  // rotate the sky around a pole far above the top-left corner
  vec2 pole = vec2(-0.4, 1.6) * uRes / uPx;
  float c = cos(uSpin), s = sin(uSpin);
  vec2 p = mat2(c, -s, s, c) * (frag - pole) + pole;
  // nearer stars turn the same way, a little faster: depth without conflicting motion
  float c2 = cos(uSpin * 1.5), s2 = sin(uSpin * 1.5);

  vec3 col = mix(uBottom, uTop, smoothstep(0.0, 1.0, uv.y));

  // Milky Way: a soft diagonal band with darker dust lanes
  vec2 q = p / 900.0 + vec2(uTime * 0.0035, uTime * 0.0012);   // the Milky Way drifts
  float across = dot(q, normalize(vec2(0.55, -1.0))) + 0.35 + 0.18 * (fbm(q * 2.0) - 0.5);
  float band = exp(-across * across * 16.0);
  float cloud = pow(fbm(q * 6.0 + 3.0), 1.5);
  float dust = smoothstep(0.42, 0.7, fbm(q * 9.0 + 11.0));
  vec3 milky = mix(vec3(0.45, 0.55, 0.95), vec3(0.95, 0.82, 0.7), band * band * cloud) * band * cloud * (1.0 - 0.8 * dust) * 0.42;
  col += milky;

  // faint distant nebulae
  float neb = fbm(p / 420.0 + 5.0 + vec2(-uTime * 0.012, uTime * 0.005));   // clouds drift slowly
  col += vec3(0.3, 0.12, 0.5) * pow(neb, 4.0) * 0.45;
  col += vec3(0.05, 0.25, 0.35) * pow(fbm(p / 300.0 + 21.0 + vec2(uTime * 0.01, -uTime * 0.004)), 5.0) * 0.6;

  // star field, denser inside the Milky Way
  float stars = starLayer(p, 9.0, 0.06 + 0.25 * band, uTime) * 0.6
              + starLayer(p + 31.0, 23.0, 0.35, uTime * 0.8)
              + starLayer(p + 77.0, 61.0, 0.5, uTime * 0.6) * 1.4
              + starLayer(mat2(c2, -s2, s2, c2) * (frag - pole) + pole + 151.0, 47.0, 0.22, uTime * 1.3) * 1.1;
  col += vec3(0.85, 0.9, 1.0) * stars;

  // a shooting star every ~13 s, lasting under a second
  float period = 7.0;
  float k = floor(uTime / period), lt = uTime - k * period;
  if (uShoot > 0.5 && lt < 0.9) {
    vec2 a = vec2(hash(vec2(k, 1.0)), 0.55 + 0.4 * hash(vec2(k, 2.0))) * uRes / uPx;
    vec2 dir = normalize(vec2(-0.8 + 1.6 * step(0.5, hash(vec2(k, 3.0))), -0.45));
    vec2 head = a + dir * lt * 520.0;
    vec2 rel = frag - head;
    float along = dot(rel, -dir), side = dot(rel, vec2(-dir.y, dir.x));
    float tail = 140.0;
    float streak = step(0.0, along) * (1.0 - smoothstep(0.0, tail, along)) * exp(-side * side * 1.2);
    col += vec3(0.9, 0.95, 1.0) * streak * sin(lt / 0.9 * 3.1416) * 0.9;
  }

  // subtle grain avoids banding in the dark gradient
  col += (hash(mod(floor(gl_FragCoord.xy), 1024.0)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

// A faint nebula in the shape of the letters, so the constellation reads as the Name.
const glowFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMask;
uniform float uTime;
uniform float uReveal;   // 0..1 during the opening
${NOISE}
void main() {
  vec4 m = texture2D(uMask, vec2(vUv.x, 1.0 - vUv.y));
  // gas, not paint: soft edges, broken up by drifting noise, brighter along the stroke centre
  float swirl = fbm(vUv * 9.0 + vec2(uTime * 0.012, -uTime * 0.008));
  float wisps = fbm(vUv * 22.0 - vec2(uTime * 0.02, 0.0));
  float body = m.r * m.g * (0.4 + 0.6 * swirl);
  float halo = m.b * m.b * (0.3 + 0.7 * wisps);
  float a = (body * 0.2 + halo * 0.1) * uReveal;
  vec3 tint = mix(vec3(0.45, 0.6, 1.0), vec3(0.7, 0.5, 1.0), smoothstep(0.2, 0.8, vUv.x + 0.3 * swirl));
  gl_FragColor = vec4(tint * a, 1.0);
}`;

// calm: for visitors who ask the system to reduce motion. Stars still light up, twinkle and glow,
// and the sky keeps drifting gently; only the parallax and the zoom stop.
export async function createSky(canvas, { still = false, calm = false, quality = 'high' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);

  // 1. background (screen-space)
  const bgUniforms = {
    uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, uSpin: { value: 0 }, uPx: { value: 1 },
    uMotion: { value: still ? 0 : 1 }, uShoot: { value: still ? 0 : 1 },
    uTop: { value: new THREE.Color('#0a1230') }, uBottom: { value: new THREE.Color('#020309') },
    uDrift: { value: new THREE.Vector2() },
  };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bgUniforms, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: backgroundFrag,
  }));
  bg.frustumCulled = false;
  bg.renderOrder = 0;
  scene.add(bg);

  // 2. glow of the letters
  const mask = await createNameMask(1024);
  const maskTex = new THREE.DataTexture(mask.data, mask.size, mask.size, THREE.RGBAFormat);
  maskTex.minFilter = THREE.LinearMipmapLinearFilter;
  maskTex.magFilter = THREE.LinearFilter;
  maskTex.generateMipmaps = true;
  maskTex.needsUpdate = true;
  const glowUniforms = { uMask: { value: maskTex }, uTime: { value: 0 }, uReveal: { value: still ? 1 : 0 } };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.ShaderMaterial({
    uniforms: glowUniforms, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: glowFrag,
  }));
  glow.renderOrder = 1;
  scene.add(glow);

  // 2b. thousands of tiny stars filling the full calligraphic shape of the letters
  const dust = sampleDust(mask.data, mask.size, quality === 'high' ? 9000 : 4000);
  const dPos = [], dB = [];
  for (let k = 0; k < dust.length; k += 3) { dPos.push((dust[k] - 0.5) * S, (0.5 - dust[k + 1]) * S, 0); dB.push(dust[k + 2]); }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
  dustGeo.setAttribute('b', new THREE.Float32BufferAttribute(dB, 1));
  const dustPts = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
    uniforms: glowUniforms, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float b; uniform float uTime, uReveal; uniform float uPxD;
      varying float vA; varying vec3 vC;
      void main() {
        // revealed right to left, like the writing
        float sweep = clamp((uReveal * 1.6) - (0.5 - position.x / ${S.toFixed(1)}) , 0.0, 1.0);
        float tw = 0.75 + 0.25 * sin(uTime * (0.7 + b * 2.0) + position.x * 37.0 + position.y * 11.0);
        vA = (0.14 + 0.6 * b) * tw * sweep;
        vC = mix(vec3(0.62, 0.72, 1.0), vec3(1.0, 0.96, 0.9), b);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uPxD * (1.2 + 2.6 * b);
      }`,
    fragmentShader: /* glsl */ `
      varying float vA; varying vec3 vC;
      void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * vA * smoothstep(0.5, 0.0, r), 1.0); }`,
  }));
  glowUniforms.uPxD = { value: 1 };
  dustPts.renderOrder = 1;
  scene.add(dustPts);

  // 3. the 114 stars and the lines joining them
  const stars = placeStars(surahs.map((s) => s.verses));
  const toWorld = (s) => [(s.x - 0.5) * S, (0.5 - s.y) * S];

  const linePos = [], lineOrder = [];
  for (let i = 1; i < stars.length; i++) {
    if (stars[i].stroke !== stars[i - 1].stroke) continue; // a line never jumps between letters
    linePos.push(...toWorld(stars[i - 1]), 0, ...toWorld(stars[i]), 0);
    lineOrder.push(i, i);
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  lineGeo.setAttribute('order', new THREE.Float32BufferAttribute(lineOrder, 1));
  const starUniforms = { uTime: { value: 0 }, uLit: { value: still ? 999 : 0 }, uPx: { value: 1 }, uScale: { value: 1 }, uMotion: { value: still ? 0 : 1 }, uSel: { value: -1 }, uHover: { value: -1 } };
  const lines = new THREE.LineSegments(lineGeo, new THREE.ShaderMaterial({
    uniforms: starUniforms, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float order; uniform float uLit; varying float vA;
      void main(){ vA = clamp(uLit - order - 1.0, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(0.62, 0.74, 1.0) * 0.22 * vA, 1.0); }',
  }));
  lines.renderOrder = 2;
  scene.add(lines);

  const starPos = [], starMag = [], starIdx = [];
  stars.forEach((s, i) => { starPos.push(...toWorld(s), 0); starMag.push(s.mag); starIdx.push(i); });
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  starGeo.setAttribute('mag', new THREE.Float32BufferAttribute(starMag, 1));
  starGeo.setAttribute('idx', new THREE.Float32BufferAttribute(starIdx, 1));
  const readAttr = new THREE.Float32BufferAttribute(new Float32Array(stars.length), 1); // 1 = surah read: gold
  starGeo.setAttribute('read', readAttr);
  const points = new THREE.Points(starGeo, new THREE.ShaderMaterial({
    uniforms: starUniforms, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float mag; attribute float idx; attribute float read;
      uniform float uTime, uLit, uPx, uScale, uMotion, uSel, uHover;
      varying float vMag, vOn, vTw, vSel, vRead;
      void main() {
        vMag = mag; vRead = read;
        vSel = max(step(abs(idx - uSel), 0.1), 0.6 * step(abs(idx - uHover), 0.1));
        float since = uLit - idx;                  // seconds-ish since this star lit, in star units
        vOn = clamp(since, 0.0, 1.0) * (1.0 + 1.2 * exp(-max(since, 0.0) * 2.5) * step(0.0, since)); // a little flash when it lights
        vTw = 1.0 + uMotion * 0.12 * sin(uTime * (1.3 + fract(idx * 0.37) * 2.0) + idx);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uPx * uScale * (12.0 + 52.0 * mag) * (1.0 + 1.4 * vSel);
      }`,
    fragmentShader: /* glsl */ `
      varying float vMag, vOn, vTw, vSel, vRead;
      uniform float uTime;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d);
        float core = exp(-r * r * 420.0);
        float halo = exp(-r * r * 45.0) * (0.12 + 0.4 * vMag);
        float spikes = (exp(-abs(d.x) * 110.0) + exp(-abs(d.y) * 110.0)) * exp(-r * 6.0) * 0.5 * smoothstep(0.35, 0.9, vMag);
        float a = (core * 1.25 + halo * 1.3 + spikes) * vOn * vTw * (0.65 + 0.75 * vMag);
        // the chosen star: brighter, with a slow breathing ring
        float ring = exp(-pow((r - 0.36 - 0.03 * sin(uTime * 2.0)) * 30.0, 2.0)) * 0.5 * vSel;
        a = a * (1.0 + 0.6 * vSel) + ring;
        gl_FragColor = vec4(mix(vec3(0.92, 0.95, 1.0), vec3(1.0, 0.78, 0.38), vRead) * a, 1.0);
      }`,
  }));
  points.renderOrder = 3;
  scene.add(points);

  // an expanding ring of light from a star: when it is chosen (silver) or read (gold)
  const pulseUniforms = { uAge: { value: 9 }, uGold: { value: 0 }, uPx: starUniforms.uPx };
  const pulseGeo = new THREE.BufferGeometry();
  pulseGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  const pulse = new THREE.Points(pulseGeo, new THREE.ShaderMaterial({
    uniforms: pulseUniforms, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uPx; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = 260.0 * uPx; }',
    fragmentShader: /* glsl */ `
      uniform float uAge, uGold;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;           // 0 centre .. 1 edge
        float t = clamp(uAge / 1.6, 0.0, 1.0);
        float ring = exp(-pow((r - t) * 14.0, 2.0)) * (1.0 - t) * (1.0 - t);
        float flash = exp(-r * r * 30.0) * exp(-uAge * 3.0) * (0.6 + uGold);
        vec3 col = mix(vec3(0.85, 0.92, 1.0), vec3(1.0, 0.78, 0.38), uGold);
        gl_FragColor = vec4(col * (ring * 0.7 + flash), 1.0);
      }`,
  }));
  pulse.renderOrder = 4;
  scene.add(pulse);

  // parallax: the letters' glow, the dust and the stars sit at slightly different depths
  const layers = [[glow, 0.55], [dustPts, 0.8], [lines, 1], [points, 1], [pulse, 1]];
  const drift = { x: 0, y: 0, tx: 0, ty: 0 };
  let worldPerPx = 0.01;
  let zoom = 1, zoomTo = 1, pulseAt = -1e9;
  // the visitor's own zoom and pan (world units), on top of the gentle zoom toward a chosen star
  const view = { z: 1, x: 0, y: 0 };
  const MAX_ZOOM = 6;

  let shiftPx = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    // fit the Name: ≤ 90% of the width and ≤ 72% of the height
    const halfH = Math.max(S / 0.72, S / (0.9 * aspect)) / 2;
    // shiftPx moves the Name sideways to leave room for the reading panel
    const dx = (shiftPx / w) * 2 * halfH * aspect;
    worldPerPx = (2 * halfH) / h;
    Object.assign(camera, { top: halfH, bottom: -halfH, left: -halfH * aspect - dx, right: halfH * aspect - dx });
    camera.updateProjectionMatrix();
    const px = renderer.getPixelRatio();
    bgUniforms.uRes.value.set(w * px, h * px);
    bgUniforms.uPx.value = px;
    starUniforms.uPx.value = px;
    glowUniforms.uPxD.value = px * Math.min(1.4, Math.max(0.8, (h / (2 * halfH)) / 70));
    // stars keep the same size relative to the Name on every screen
    starUniforms.uScale.value = Math.min(1.25, Math.max(0.55, (h / (2 * halfH)) / 70));
    renderer.render(scene, camera);
  }
  resize();
  window.addEventListener('resize', resize);
  const render = () => { if (still) renderer.render(scene, camera); };

  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    bgUniforms.uTime.value = t;
    bgUniforms.uSpin.value = t * 0.0012; // slow on purpose: faster rotation can cause headaches
    glowUniforms.uTime.value = t;
    // opening: stars light one by one in mushaf order, lines follow, then the glow rises
    starUniforms.uLit.value = (t / (INTRO_SECONDS - 0.8)) * 114;
    starUniforms.uTime.value = t;
    glowUniforms.uReveal.value = Math.min(1, Math.max(0, (t - 1.5) / 2.5));
    // with no pointer, the sky still breathes a little on its own
    const idle = calm ? 0 : 0.25;
    drift.x += (drift.tx + idle * Math.sin(t * 0.11) - drift.x) * 0.04;
    drift.y += (drift.ty + idle * Math.cos(t * 0.083) - drift.y) * 0.04;
    bgUniforms.uDrift.value.set(drift.x * -6, drift.y * 6);
    for (const [obj, depth] of layers) obj.position.set(drift.x * -16 * depth * worldPerPx, drift.y * 16 * depth * worldPerPx, 0);
    zoom += (zoomTo - zoom) * 0.05;
    applyView();
    pulseUniforms.uAge.value = (now - pulseAt) / 1000;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  if (!still) requestAnimationFrame(frame);

  function applyView() {
    const z = zoom * view.z;
    if (Math.abs(camera.zoom - z) > 1e-5 || camera.position.x !== view.x || camera.position.y !== view.y) {
      camera.zoom = z;
      camera.position.set(view.x, view.y, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    }
  }
  const clampView = () => {
    view.z = Math.min(MAX_ZOOM, Math.max(1, view.z));
    const lim = (S / 2) * (1 - 1 / view.z) + 0.001; // never wander off the Name
    view.x = Math.min(lim, Math.max(-lim, view.x));
    view.y = Math.min(lim, Math.max(-lim, view.y));
  };
  const toWorldAt = (sx, sy) => new THREE.Vector3((sx / canvas.clientWidth) * 2 - 1, 1 - (sy / canvas.clientHeight) * 2, 0).unproject(camera);

  const v = new THREE.Vector3();
  // CSS-pixel position of star i on the canvas
  const screenPos = (i) => {
    v.set(...toWorld(stars[i]), 0).add(points.position).project(camera);
    return { x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight };
  };

  return {
    stars, screenPos,
    // zoom by factor f around the screen point (sx, sy), which stays under the finger or cursor
    zoomAt(f, sx, sy) {
      const before = toWorldAt(sx, sy);
      view.z *= f; clampView(); applyView();
      const after = toWorldAt(sx, sy);
      view.x += before.x - after.x; view.y += before.y - after.y;
      clampView(); applyView(); render();
    },
    panBy(dx, dy) {
      const k = worldPerPx / camera.zoom;
      view.x -= dx * k; view.y += dy * k;
      clampView(); applyView(); render();
    },
    get zoomLevel() { return view.z; },
    // nearest star to (x, y) within maxPx, or -1
    pick(x, y, maxPx) {
      let best = -1, bd = maxPx;
      stars.forEach((_, i) => { const p = screenPos(i); const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } });
      return best;
    },
    select(i) {
      starUniforms.uSel.value = i;
      zoomTo = i >= 0 && !calm ? 1.06 : 1;
      if (i >= 0) this.pulse(i, false);
      render();
    },
    // ring of light from star i; gold when the surah has just been read
    pulse(i, gold) {
      if (still) return;
      pulse.geometry.attributes.position.setXYZ(0, ...toWorld(stars[i]), 0);
      pulse.geometry.attributes.position.needsUpdate = true;
      pulseAt = performance.now();
      pulseUniforms.uGold.value = gold ? 1 : 0;
    },
    // pointer or tilt, each in -1..1; the sky leans gently toward it
    lean(x, y) {
      if (calm) return; drift.tx = Math.max(-1, Math.min(1, x)); drift.ty = Math.max(-1, Math.min(1, y)); },
    hover(i) { starUniforms.uHover.value = i; render(); },
    // read: Set of surah numbers already read
    setRead(read) { stars.forEach((s, i) => { readAttr.array[i] = read.has(s.n) ? 1 : 0; }); readAttr.needsUpdate = true; render(); },
    setShift(px) { shiftPx = px; resize(); },
    setTint({ top, bottom }) { bgUniforms.uTop.value.setRGB(...top, THREE.SRGBColorSpace); bgUniforms.uBottom.value.setRGB(...bottom, THREE.SRGBColorSpace); render(); },
  };
}
