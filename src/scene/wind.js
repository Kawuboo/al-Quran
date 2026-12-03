import * as THREE from 'three';
import { WIND } from './cover.js';

// Grains carried by the wind, low over the sand. Motion is computed on the GPU
// from time alone, so there is no per-frame CPU work.
export function createWind(count, area) {
  const geo = new THREE.BufferGeometry();
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count * 4; i++) seed[i] = Math.random();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uArea: { value: new THREE.Vector2(area[0], area[1]) },
      uPx: { value: 1 },
      uCol: { value: new THREE.Color(1, 0.93, 0.82) },
      uBright: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 seed;
      uniform float uTime; uniform vec2 uArea; uniform float uPx;
      varying float vA;
      void main() {
        float speed = mix(1.2, 3.2, seed.z);
        vec2 wind = vec2(${WIND[0]}, ${WIND[1]});
        float travel = uTime * speed + seed.x * uArea.x * 2.0;
        // gusts: grains move in loose ribbons
        float lane = (seed.y - 0.5) * uArea.y;
        vec2 p = wind * travel + vec2(-wind.y, wind.x) * (lane + sin(travel * 0.35 + seed.w * 6.28) * 0.5);
        p = mod(p + uArea, 2.0 * uArea) - uArea;
        float life = fract(travel / (uArea.x * 0.7) + seed.w);
        vA = sin(life * 3.1416) * (0.35 + 0.65 * seed.w);
        vec4 mv = viewMatrix * vec4(p.x, 0.15 + seed.z * 0.4, p.y, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * mix(1.0, 2.4, seed.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uCol; uniform float uBright;
      varying float vA;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(uCol * uBright, vA * smoothstep(0.5, 0.15, r) * 0.75);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}
