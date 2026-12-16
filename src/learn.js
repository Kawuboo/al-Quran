// Studying a set of cards the way Quizlet's flashcards work: go through the cards once,
// sort each into "know" or "still learning", then go round again with the ones still to learn.
// A round: { order: [ids in the order shown], hist: [true/false for each card answered so far] }.

const shuffled = (ids, rand) => {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const startRound = (ids, shuffle = false, rand = Math.random) => ({ order: shuffle ? shuffled(ids, rand) : [...ids], hist: [] });
export const current = (r) => r.order[r.hist.length]; // undefined once the round is over
export const mark = (r, ok) => (current(r) === undefined ? r : { ...r, hist: [...r.hist, ok] });
export const undo = (r) => ({ ...r, hist: r.hist.slice(0, -1) });
export const counts = (r) => ({ know: r.hist.filter(Boolean).length, learn: r.hist.filter((x) => !x).length });
export const toLearn = (r) => r.order.filter((_, j) => r.hist[j] === false);
// the next round: only the cards still to learn, in the order they came
export const again = (r) => ({ order: toLearn(r), hist: [] });

// Four answers for the quiz: the right one and three others whose wording differs from it and from each other.
export function choices(items, id, key, rand = Math.random) {
  const right = items.find((x) => x.n === id);
  const seen = new Set([right[key]]);
  const others = shuffled(items.filter((x) => x.n !== id), rand).filter((x) => !seen.has(x[key]) && seen.add(x[key])).slice(0, 3);
  return shuffled([right, ...others], rand);
}

// A saved round is checked against the set before use; anything odd starts a fresh round.
export function clean(saved, ids) {
  const ok = saved && Array.isArray(saved.order) && Array.isArray(saved.hist)
    && saved.order.length && new Set(saved.order).size === saved.order.length && saved.order.every((n) => ids.includes(n))
    && saved.hist.length <= saved.order.length && saved.hist.every((x) => typeof x === 'boolean');
  return ok ? { order: [...saved.order], hist: [...saved.hist] } : startRound(ids);
}
