// Drifting sand over the Name. The same formula exists in JS (for pearls/tests)
// and GLSL (for drawing) so both always agree. Keep them identical.
export const NAME_SIZE = 10; // world units of the square that holds the Name
export const WIND = [0.94, 0.34]; // wind direction (normalised), blowing toward +x

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function coverAt(x, z, t) {
  const qx = x * 0.5 - WIND[0] * t * 0.018, qz = z * 0.75 - WIND[1] * t * 0.018;
  const s = Math.sin(qx * 1.3 + Math.sin(qz * 0.9 + t * 0.011) * 1.7)
    + 0.8 * Math.sin(qz * 1.7 - qx * 0.6 + 1.3 + t * 0.007)
    + 0.5 * Math.sin((qx + qz) * 2.3 + Math.sin(qx * 1.1) * 1.2 - t * 0.013);
  return smooth(0.53, 0.8, s / 4.6 + 0.5);
}

export const coverGLSL = /* glsl */ `
float coverAt(vec2 p, float t) {
  vec2 q = p * vec2(0.5, 0.75) - vec2(${WIND[0]}, ${WIND[1]}) * t * 0.018;
  float s = sin(q.x * 1.3 + sin(q.y * 0.9 + t * 0.011) * 1.7)
    + 0.8 * sin(q.y * 1.7 - q.x * 0.6 + 1.3 + t * 0.007)
    + 0.5 * sin((q.x + q.y) * 2.3 + sin(q.x * 1.1) * 1.2 - t * 0.013);
  return smoothstep(0.53, 0.8, s / 4.6 + 0.5);
}`;
