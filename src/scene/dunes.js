// Static dune field, computed once on the CPU into an RGBA texture:
// R,G = surface slope (x,z), B = height. A = unused.
import { NAME_SIZE } from './cover.js';

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// One transverse-dune cross-section, f in [0,1): long gentle windward climb to a sharp
// brink, then a short steep slip face (real dunes: ~10° windward, ~33° lee).
function profile(f) {
  const a = 0.74;
  if (f < a) return Math.pow(f / a, 1.35);
  return Math.pow(1 - (f - a) / (1 - a), 1.12);
}

// Height in world units at (x,z). Wind blows toward +x, so crests run roughly along z.
export function duneHeight(x, z) {
  // sinuous crest lines that split and merge
  const bend = 1.5 * Math.sin(z * 0.31 + 2.0 * vnoise(z * 0.09, 1.7)) + 2.4 * (vnoise(x * 0.05, z * 0.11) - 0.5);
  const big = (x + bend) / 6.4;
  const amp = 0.55 + 0.75 * vnoise(Math.floor(big) * 3.1 + 0.5, z * 0.07);   // crests vary in height along their length
  let h = profile(big - Math.floor(big)) * 1.35 * amp;
  // smaller secondary dunes riding on the big ones
  const small = (x * 1.0 + 0.9 * Math.sin(z * 0.8 + vnoise(z * 0.3, 4.2) * 3) + 0.6 * bend) / 2.3;
  h += profile(small - Math.floor(small)) * 0.22 * (0.4 + 0.6 * vnoise(x * 0.15, z * 0.2));
  // broad undulation of the erg
  h += (vnoise(x * 0.04 + 11, z * 0.04) - 0.5) * 1.2;
  // the ground under the Name is a calm, nearly flat pan; irregular edge so it doesn't read as a circle
  const d = Math.hypot(x, z * 0.85) / NAME_SIZE + (vnoise(x * 0.25 + 9, z * 0.25) - 0.5) * 0.5;
  const k = Math.min(1, Math.max(0, (d - 0.35) / 1.1));
  const flat = 0.1 + 0.9 * k * k * (3 - 2 * k);
  return h * flat;
}

export function buildDuneData(res, planeSize) {
  const hs = new Float32Array(res * res);
  const cell = planeSize / res;
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    hs[j * res + i] = duneHeight((i / (res - 1) - 0.5) * planeSize, (j / (res - 1) - 0.5) * planeSize);
  }
  let hMin = Infinity, hMax = -Infinity;
  for (const h of hs) { hMin = Math.min(hMin, h); hMax = Math.max(hMax, h); }
  for (let k = 0; k < hs.length; k++) hs[k] -= hMin; // keep heights ≥ 0 (Uint8 would wrap negatives)
  hMax -= hMin;
  const data = new Uint8Array(res * res * 4);
  const at = (i, j) => hs[Math.min(res - 1, Math.max(0, j)) * res + Math.min(res - 1, Math.max(0, i))];
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    const sx = (at(i + 1, j) - at(i - 1, j)) / (2 * cell);
    const sz = (at(i, j + 1) - at(i, j - 1)) / (2 * cell);
    const k = (j * res + i) * 4;
    data[k] = Math.round(Math.min(1, Math.max(0, sx * 0.5 + 0.5)) * 255);
    data[k + 1] = Math.round(Math.min(1, Math.max(0, sz * 0.5 + 0.5)) * 255);
    data[k + 2] = Math.round((at(i, j) / hMax) * 255);
    data[k + 3] = 255;
  }
  return { data, hMax };
}
