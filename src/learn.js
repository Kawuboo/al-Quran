// Learning the 99 names with cards: a small Leitner system, like Anki but simpler.
// Each name seen has a box (1 to 6); a known card climbs a box and waits longer, a missed one starts again.
// state: { [n]: { box, due } } with due as a day number (see today()).
export const WAIT = [0, 1, 2, 4, 8, 16, 35]; // days before a known card of box b comes back; a missed one is due again today
export const MASTERED = 4; // from this box on, a name counts as learned

export const today = (d = new Date()) => Math.round(new Date(d).setHours(0, 0, 0, 0) / 864e5);

// The answer to one card. Returns the new state; the old one is left as it was.
export function grade(state, n, ok, day) {
  const box = ok ? Math.min(6, (state[n]?.box || 0) + 1) : 1;
  return { ...state, [n]: { box, due: day + (ok ? WAIT[box] : 0) } };
}

// Today's cards: the ones due first (most overdue first), then new names in order, at most `size`.
export function deck(state, day, size = 20, total = 99) {
  const due = Object.entries(state).filter(([, c]) => c.due <= day).sort((a, b) => a[1].due - b[1].due || a[0] - b[0]).map(([n]) => Number(n));
  const fresh = [];
  for (let n = 1; n <= total && due.length + fresh.length < size; n++) if (!state[n]) fresh.push(n);
  return [...due, ...fresh].slice(0, size);
}

export const mastered = (state) => Object.values(state).filter((c) => c.box >= MASTERED).length;

// Four answers for the quiz: the right one and three others whose wording differs from it and from each other.
export function choices(names, n, key, rand = Math.random) {
  const right = names[n - 1];
  const seen = new Set([right[key]]);
  const others = names.filter((x) => x.n !== n).sort(() => rand() - 0.5).filter((x) => !seen.has(x[key]) && seen.add(x[key])).slice(0, 3);
  return [right, ...others].sort(() => rand() - 0.5);
}

// Saved progress is checked before use; anything odd is dropped.
export function clean(saved) {
  const out = {};
  for (const [n, c] of Object.entries(saved && typeof saved === 'object' ? saved : {})) {
    if (Number(n) >= 1 && Number(n) <= 99 && Number.isInteger(c?.box) && c.box >= 1 && c.box <= 6 && Number.isFinite(c.due)) out[n] = { box: c.box, due: c.due };
  }
  return out;
}
