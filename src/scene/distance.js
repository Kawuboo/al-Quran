// Two-pass chamfer distance transform (3-4 weights), in pixels.
// inside[i]  = distance from an ink pixel to the nearest non-ink pixel (0 outside ink)
// outside[i] = distance from a sand pixel to the nearest ink pixel (0 on ink)
function chamfer(isSeed, n) {
  const INF = 1e9, d = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) d[i] = isSeed(i) ? 0 : INF;
  const a = 1, b = Math.SQRT2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x; let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + a);
    if (y > 0) {
      v = Math.min(v, d[i - n] + a);
      if (x > 0) v = Math.min(v, d[i - n - 1] + b);
      if (x < n - 1) v = Math.min(v, d[i - n + 1] + b);
    }
    d[i] = v;
  }
  for (let y = n - 1; y >= 0; y--) for (let x = n - 1; x >= 0; x--) {
    const i = y * n + x; let v = d[i];
    if (x < n - 1) v = Math.min(v, d[i + 1] + a);
    if (y < n - 1) {
      v = Math.min(v, d[i + n] + a);
      if (x < n - 1) v = Math.min(v, d[i + n + 1] + b);
      if (x > 0) v = Math.min(v, d[i + n - 1] + b);
    }
    d[i] = v;
  }
  return d;
}

export function distanceField(ink, n) {
  // distance to the nearest pixel of the other kind; +0.5 puts the boundary between pixels
  const inside = chamfer((i) => !ink[i], n);
  const outside = chamfer((i) => !!ink[i], n);
  for (let i = 0; i < n * n; i++) {
    inside[i] = ink[i] ? inside[i] : 0;
    outside[i] = ink[i] ? 0 : outside[i];
  }
  return { inside, outside };
}
