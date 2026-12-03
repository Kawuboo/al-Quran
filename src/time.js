// The visitor's hour (0–24), or the hour forced with ?heure=14 for testing.
export function hourNow(search, date = new Date()) {
  const forced = parseFloat(new URLSearchParams(search).get('heure'));
  if (Number.isFinite(forced)) return Math.min(24, Math.max(0, forced));
  return date.getHours() + date.getMinutes() / 60;
}

// Night sky colours through the day (always night; only the depth of the blue changes).
// [hour, top, bottom], sRGB 0..1. Sunrise 06:30, sunset 18:30.
const KEYS = [
  [0, [0.02, 0.03, 0.09], [0.005, 0.008, 0.025]],
  [4.5, [0.02, 0.03, 0.09], [0.005, 0.008, 0.025]],
  [6.3, [0.07, 0.1, 0.24], [0.2, 0.12, 0.2]],     // first light at dawn
  [8.5, [0.04, 0.07, 0.19], [0.01, 0.015, 0.04]],
  [17, [0.04, 0.07, 0.19], [0.01, 0.015, 0.04]],
  [18.9, [0.08, 0.11, 0.27], [0.22, 0.11, 0.18]], // dusk glow
  [21.5, [0.03, 0.05, 0.14], [0.008, 0.012, 0.035]],
  [24, [0.02, 0.03, 0.09], [0.005, 0.008, 0.025]],
];

export function skyTint(hour) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (KEYS[i + 1][0] < h) i++;
  const [h0, t0, b0] = KEYS[i], [h1, t1, b1] = KEYS[i + 1];
  let f = (h - h0) / (h1 - h0);
  f = f * f * (3 - 2 * f);
  const mix = (a, b) => a.map((v, k) => v + (b[k] - v) * f);
  return { top: mix(t0, t1), bottom: mix(b0, b1) };
}
