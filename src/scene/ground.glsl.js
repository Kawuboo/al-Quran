import { coverGLSL, NAME_SIZE } from './cover.js';

export const groundVertex = /* glsl */ `
varying vec2 vP;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const groundFragment = (shadowSteps) => /* glsl */ `
precision highp float;
varying vec2 vP;
uniform sampler2D uDunes;
uniform sampler2D uMask;
uniform float uPlane;
uniform float uHMax;
uniform float uTime;
uniform vec3 uSunDir;   // toward the light, normalised
uniform vec3 uSunCol;
uniform vec3 uAmb;
uniform vec3 uSand;
uniform vec3 uSandShade;
uniform vec3 uInk;

${coverGLSL}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
vec4 dunes(vec2 p) { return texture2D(uDunes, p / uPlane + 0.5); }

void main() {
  vec2 p = vP;
  vec4 d = dunes(p);
  float h = d.b * uHMax;
  vec2 slope = (d.rg * 2.0 - 1.0) * 2.2; // exaggerated: relief must read from straight above

  // wind ripples: fine parallel ridges across the wind, slowly creeping downwind
  float nameDist = length(p) / ${NAME_SIZE.toFixed(1)};
  float warp = vnoise(p * 0.35) * 6.0 + vnoise(p * 1.3) * 1.2;
  float phase = p.x * 7.0 + p.y * 2.2 + warp - uTime * 0.12;
  float rippleAmp = 0.11 * (1.0 - smoothstep(0.35, 0.9, length(slope))) * mix(0.55, 1.0, smoothstep(0.25, 0.6, nameDist));
  // asymmetric ripple profile: gentle windward, steep lee
  float rip = sin(phase + 0.85 * sin(phase));
    slope += vec2(7.0, 2.2) / 7.3 * rip * rippleAmp;

  // drifting sand: a smooth raised blanket whose edges cast relief
  float near = 1.0 - 0.75 * smoothstep(0.55, 1.0, nameDist); // drifts matter most on the Name
  float c = coverAt(p, uTime) * near;
  float e = 0.05;
  vec2 cg = near * vec2(coverAt(p + vec2(e, 0.0), uTime) - c / near, coverAt(p + vec2(0.0, e), uTime) - c / near) / e;
  slope = mix(slope, slope * 0.35, c) + cg * 0.06;

  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));

  // self-shadowing of dunes (march toward the sun across the heightfield)
  float shadow = 1.0;
  float grainJ = hash(floor(gl_FragCoord.xy) + 0.37); // jitter hides march steps
  vec2 sd = normalize(uSunDir.xz + 1e-5);
  float rise = uSunDir.y / max(length(uSunDir.xz), 1e-3);
  for (int i = 1; i <= ${shadowSteps}; i++) {
    float dist = (float(i) - 0.5 + grainJ) * 0.3;
    float hq = dunes(p + sd * dist).b * uHMax;
    shadow = min(shadow, clamp(1.0 - (hq - (h + rise * dist)) * 18.0, 0.0, 1.0));
  }

  float diff = max(dot(n, uSunDir), 0.0);
  float light = diff * shadow;

  // sand colour: broad tint variation + per-grain speckle
  float tint = vnoise(p * 0.08) * 0.6 + vnoise(p * 0.4) * 0.4;
  vec3 sand = mix(uSandShade, uSand, 0.55 + 0.45 * tint);
  sand = mix(sand, uSand * 1.06, c * 0.35); // freshly blown sand is a touch lighter
  float grain = hash(floor(gl_FragCoord.xy));
  sand *= 0.93 + 0.1 * grain;

  vec3 col = sand * (uAmb + uSunCol * light);

  // the ink: matte black, slightly irregular edge like a brush on sand
  vec2 muv = vec2(0.5 + p.x / ${NAME_SIZE.toFixed(1)}, 0.5 - p.y / ${NAME_SIZE.toFixed(1)});
  float m = 0.0;
  if (all(greaterThan(muv, vec2(0.0))) && all(lessThan(muv, vec2(1.0)))) {
    float raw = texture2D(uMask, muv).r;
    float rough = (vnoise(p * 7.0) - 0.5) * 0.22;
    float v = raw + rough;
    float fw = max(fwidth(v) * 1.2, 0.02);
    m = smoothstep(0.5 - fw, 0.5 + fw, v);
  }
  // grains settling on the ink at the edge of a drift
  float ink = m * (1.0 - smoothstep(0.15, 0.75, c + (vnoise(p * 14.0) - 0.5) * 0.18));
  vec3 inkCol = uInk * (0.55 + 0.45 * (uAmb + uSunCol * light));
  col = mix(col, inkCol, ink);

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
