// Where the 114 stars sit on the Name, in mushaf order.
// Each stroke is a hand-traced centre line of the Amiri الله drawn by nameMask.js,
// in 128-px mask coordinates, followed in writing order (right to left):
// alif, the two lams, the shadda, the small alif, then the ha, so that
// Al-Fatiha opens at the top of the alif and An-Nas closes the ha.
export const STROKES = [
  { id: 'alif', pts: [[97, 51], [97, 60], [99, 70], [99, 80], [100, 90], [100, 100], [100, 112]] },
  { id: 'lam1', pts: [[75, 69], [75, 75], [76, 80], [77, 90], [78, 100], [79, 106]] },
  { id: 'lam2', pts: [[61, 69], [60, 76], [61, 84], [63, 92], [64, 100], [65, 106]] },
  { id: 'shadda', pts: [[69, 41], [69, 48], [62, 51], [55, 51], [50, 45]] },
  { id: 'smallAlif', pts: [[51, 13], [53, 20], [56, 28], [57, 37]] },
  { id: 'ha', pts: [[80, 109], [70, 109], [60, 110], [50, 111], [38, 111], [28, 108], [27, 102], [33, 96], [41, 94], [44, 86], [44, 80]] },
];

const len = (pts) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

function sampleAlong(pts, count) {
  const total = len(pts), out = [];
  for (let k = 0; k < count; k++) {
    let target = count === 1 ? total / 2 : (k / (count - 1)) * total;
    for (let i = 1; i < pts.length; i++) {
      const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (target <= seg || i === pts.length - 1) {
        const t = Math.min(1, target / seg);
        out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]);
        break;
      }
      target -= seg;
    }
  }
  return out;
}

// Share 114 stars between strokes in proportion to their length (at least 4 each).
function shares(total) {
  const lens = STROKES.map((s) => len(s.pts));
  const sum = lens.reduce((a, b) => a + b, 0);
  const n = lens.map((l) => Math.max(4, Math.floor((l / sum) * total)));
  let left = total - n.reduce((a, b) => a + b, 0);
  const order = lens.map((l, i) => i).sort((a, b) => lens[b] - lens[a]);
  for (let k = 0; left !== 0; k++) { const i = order[k % order.length]; n[i] += Math.sign(left); left -= Math.sign(left); }
  return n;
}

// verseCounts[i] = verses of surah i+1. Returns stars in mushaf order, coordinates in [0,1] (y down).
// mag (0..1) sets size and brightness: sqrt so small surahs stay visible.
export function placeStars(verseCounts) {
  const counts = shares(verseCounts.length);
  const maxV = Math.max(...verseCounts);
  const stars = [];
  STROKES.forEach((s, si) => {
    for (const [x, y] of sampleAlong(s.pts, counts[si])) {
      const n = stars.length + 1;
      stars.push({ n, x: x / 128, y: y / 128, stroke: s.id, mag: Math.sqrt(verseCounts[n - 1] / maxV) });
    }
  });
  return stars;
}

// Star dust that fills the full calligraphic shape of the letters.
// mask: RGBA bytes (R = ink, G = depth inside the stroke), size×size. Deterministic for a given seed.
// Returns [x, y, brightness, ...] with x,y in [0,1] (y down); denser toward the stroke centre.
export function sampleDust(mask, size, count, seed = 7) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = new Float32Array(count * 3);
  for (let k = 0, tries = 0; k < count && tries < count * 400; tries++) {
    const x = rnd(), y = rnd();
    const i = (Math.floor(y * size) * size + Math.floor(x * size)) * 4;
    if (mask[i] < 128) continue;
    if (rnd() > 0.25 + 0.75 * (mask[i + 1] / 255)) continue; // fewer grains near the edges: soft, gaseous outline
    out[k * 3] = x; out[k * 3 + 1] = y;
    out[k * 3 + 2] = Math.pow(rnd(), 3); // mostly faint, a few brighter
    k++;
  }
  return out;
}
