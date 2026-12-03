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

// Height in world units at (x,z). Crests run across the wind (wind blows along +x).
export function duneHeight(x, z) {
  // warp so crests meander
  const wx = x + 2.2 * vnoise(x * 0.06 + 3.1, z * 0.06);
  const wz = z + 2.2 * vnoise(x * 0.06, z * 0.06 + 7.7);
  let h = 0;
  // ridged, stretched along z → long transverse dunes
  const r = 1 - Math.abs(vnoise(wx * 0.11, wz * 0.045) * 2 - 1);
  h += r * r * 2.6;
  h += (vnoise(wx * 0.28, wz * 0.14) - 0.5) * 0.9;
  h += (vnoise(wx * 0.7, wz * 0.5) - 0.5) * 0.2;
  // the ground under the Name is a gentle, almost flat pan so the ink stays readable
  // irregular edge so the calm area doesn't read as a circle
  const d = Math.hypot(x, z * 0.85) / NAME_SIZE + (vnoise(x * 0.25 + 9, z * 0.25) - 0.5) * 0.5;
  const k = Math.min(1, Math.max(0, (d - 0.35) / 1.1));
  const flat = 0.12 + 0.88 * k * k * (3 - 2 * k);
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
