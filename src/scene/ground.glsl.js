import { coverGLSL, NAME_SIZE, WIND } from './cover.js';

// How tall the letters stand above the sand (world units; the Name is NAME_SIZE wide).
// Tall on purpose: the Name reads as a monument through its long shadow.
export const INK_HEIGHT = 0.7;

export const groundVertex = /* glsl */ `
varying vec2 vP;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const S = NAME_SIZE.toFixed(1);

export const groundFragment = (shadowSteps) => /* glsl */ `
precision highp float;
varying vec2 vP;
uniform sampler2D uDunes;
uniform sampler2D uMask;
uniform float uMaskTexel;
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
vec4 relief(vec2 p) {
  vec2 uv = vec2(0.5 + p.x / ${S}, 0.5 + p.y / ${S});
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
  return texture2D(uMask, uv);
}
float inkHeight(vec2 p) { return relief(p).g * ${INK_HEIGHT.toFixed(2)}; }

void main() {
  vec2 p = vP;
  vec4 d = dunes(p);
  float h = d.b * uHMax;
  vec2 slope = (d.rg * 2.0 - 1.0) * 2.2; // exaggerated: relief must read from straight above
  float nameDist = length(p) / ${S};

  // fine grain relief, so the sand never looks like smooth plastic
  float g1 = vnoise(p * 38.0), g2 = vnoise(p * 38.0 + vec2(0.7, 0.0)), g3 = vnoise(p * 38.0 + vec2(0.0, 0.7));
  slope += vec2(g2 - g1, g3 - g1) * 0.35;

  // wind ripples: parallel ridges across the wind, gentle windward side, sharp lee side
  float warp = vnoise(p * 0.35) * 6.0 + vnoise(p * 1.3) * 1.3;
  float phase = (p.x * 8.5 + p.y * 2.6 + warp) / 6.2832 - uTime * 0.02;
  float f = fract(phase);
  float ripSlope = f < 0.75 ? 0.5 : -1.5;
  ripSlope *= smoothstep(0.0, 0.06, f) * smoothstep(1.0, 0.94, f) + 0.25;
  float rippleAmp = 0.11 * (1.0 - smoothstep(0.35, 0.9, length(slope)))
                  * mix(0.5, 1.0, smoothstep(0.25, 0.6, nameDist))
                  * (0.35 + 0.65 * vnoise(p * 0.5));
  slope += normalize(vec2(6.5, 2.0)) * ripSlope * rippleAmp;

  // the raised letters
  vec4 r = relief(p);
  float e = uMaskTexel * ${S};
  float hx = inkHeight(p + vec2(e, 0.0)) - inkHeight(p - vec2(e, 0.0));
  float hz = inkHeight(p + vec2(0.0, e)) - inkHeight(p - vec2(0.0, e));
  vec2 inkSlope = vec2(hx, hz) / (2.0 * e);
  float inkCov = r.r;

  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 nInk = normalize(vec3(-inkSlope.x * 0.25, 1.0, -inkSlope.y * 0.25));

  // shadows: dunes on dunes (long march) and the monument on the sand (finer march)
  float grainJ = hash(floor(gl_FragCoord.xy) + 0.37); // jitter hides march steps
  vec2 sd = normalize(uSunDir.xz + 1e-5);
  float rise = uSunDir.y / max(length(uSunDir.xz), 1e-3);
  float hHere = h + inkHeight(p);
  float shadow = 1.0;
  for (int i = 1; i <= ${shadowSteps}; i++) {
    float dist = (float(i) - 0.5 + grainJ) * 0.3;
    float hq = dunes(p + sd * dist).b * uHMax;
    shadow = min(shadow, clamp(1.0 - (hq - (h + rise * dist)) * 18.0, 0.0, 1.0));
  }
  if (nameDist < 0.75) {
    for (int i = 1; i <= 14; i++) {
      float dist = (float(i) - 0.5 + grainJ) * 0.09;
      vec2 q = p + sd * dist;
      float hq = dunes(q).b * uHMax + inkHeight(q);
      shadow = min(shadow, clamp(1.0 - (hq - (hHere + rise * dist)) * 30.0, 0.0, 1.0));
    }
  }

  // drifting sand: a thin moving veil of grains that never changes the letters' shape
  float near = 1.0 - 0.8 * smoothstep(0.55, 1.0, nameDist);
  float c = coverAt(p, uTime) * near;

  // sand colour: broad tint variation + per-grain speckle + rare glints
  float tint = vnoise(p * 0.08) * 0.6 + vnoise(p * 0.4) * 0.4;
  vec3 sand = mix(uSandShade, uSand, 0.55 + 0.45 * tint);
  float grain = hash(floor(gl_FragCoord.xy));
  float sparkle = step(0.985, hash(floor(p * 160.0))) * 0.25;
  sand *= 0.94 + 0.09 * grain;

  float diff = max(dot(n, uSunDir), 0.0);
  float contact = 1.0 - 0.35 * r.b * (1.0 - inkCov); // sand darkens a little at the foot of the letters
  vec3 col = sand * (uAmb * contact + uSunCol * (diff + sparkle) * shadow);

  // ink: matte black top, rounded edges catch a little light so the volume reads
  float inkDiff = max(dot(nInk, uSunDir), 0.0);
  vec3 hv = normalize(uSunDir + vec3(0.0, 1.0, 0.0));
  float sheen = pow(max(dot(nInk, hv), 0.0), 18.0) * 0.05 * shadow;
  float rim = (1.0 - r.g) * inkCov;                   // the bevel band
  vec3 inkCol = uInk * (uAmb + uSunCol * inkDiff * shadow * 1.4) + uSunCol * (sheen + rim * inkDiff * shadow * 0.07);

  // blown grains crossing the ink: sparse moving specks, never a fog, so the letter is untouched
  vec2 gp = p * 70.0 - vec2(${WIND[0]}, ${WIND[1]}) * uTime * 9.0;
  float speck = step(0.93, hash(floor(gp))) * c;
  inkCol = mix(inkCol, sand * (uAmb + uSunCol * shadow), speck * 0.8);

  col = mix(col, inkCol, inkCov);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
