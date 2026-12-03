import * as THREE from 'three';
import { NAME_SIZE } from './cover.js';
import { buildDuneData } from './dunes.js';
import { createNameMask } from './nameMask.js';
import { groundVertex, groundFragment } from './ground.glsl.js';
import { createWind } from './wind.js';

const PLANE = 44;
const FOV = 30;

export async function createDesert(canvas, { quality = 'high', still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality === 'high', powerPreference: 'high-performance' });
  const maxDpr = quality === 'high' ? 2 : 1.5;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
  camera.up.set(0, 0, -1);

  const res = quality === 'high' ? 1024 : 512;
  const { data, hMax } = buildDuneData(res, PLANE);
  const dunesTex = new THREE.DataTexture(data, res, res, THREE.RGBAFormat);
  dunesTex.magFilter = dunesTex.minFilter = THREE.LinearFilter;
  dunesTex.needsUpdate = true;

  const mask = await createNameMask(1024);
  const maskTex = new THREE.DataTexture(mask.data, mask.size, mask.size, THREE.RGBAFormat);
  maskTex.minFilter = THREE.LinearMipmapLinearFilter;
  maskTex.magFilter = THREE.LinearFilter;
  maskTex.generateMipmaps = true;
  maskTex.needsUpdate = true;

  const uniforms = {
    uDunes: { value: dunesTex },
    uMask: { value: maskTex },
    uMaskTexel: { value: 1 / mask.size },
    uPlane: { value: PLANE },
    uHMax: { value: hMax },
    uTime: { value: 0 },
    // Étape 1: a fixed late-afternoon sun. Étape 2 drives these from the clock.
    uSunDir: { value: new THREE.Vector3(-0.74, 0.5, -0.4).normalize() },
    uSunCol: { value: new THREE.Color(1.25, 1.08, 0.9) },
    uAmb: { value: new THREE.Color(0.30, 0.33, 0.46) },
    uSand: { value: new THREE.Color('#dc9558') },
    uSandShade: { value: new THREE.Color('#c27a43') },
    uInk: { value: new THREE.Color(0.012, 0.011, 0.01) },
  };
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(PLANE, PLANE).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: groundVertex,
      fragmentShader: groundFragment(quality === 'high' ? 10 : 5),
    }),
  );
  scene.add(ground);

  const wind = still ? null : createWind(quality === 'high' ? 1400 : 500, [13, 13]);
  if (wind) scene.add(wind);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // The Name fills the view like a monument: ≤ 98% of the width and ≤ 84% of the height.
    const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const needH = Math.max(NAME_SIZE / (0.98 * camera.aspect), NAME_SIZE / 0.84);
    const dist = needH / (2 * t);
    camera.position.set(0, dist, 0);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    if (wind) wind.material.uniforms.uPx.value = renderer.getPixelRatio() * 1.4;
    renderer.render(scene, camera);
  }
  resize();
  window.addEventListener('resize', resize);

  const frameCbs = [];
  let running = true;
  const t0 = performance.now();
  function frame(now) {
    if (!running) return;
    const t = still ? 40 : (now - t0) / 1000 + 40;
    uniforms.uTime.value = t;
    if (wind) wind.material.uniforms.uTime.value = t;
    for (const cb of frameCbs) cb(t);
    renderer.render(scene, camera);
    if (!still) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    scene, camera, ground, uniforms, renderer,
    onFrame: (cb) => frameCbs.push(cb),
    dispose() { running = false; renderer.dispose(); window.removeEventListener('resize', resize); },
  };
}
