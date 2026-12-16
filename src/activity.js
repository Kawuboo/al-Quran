// Reading activity, shown like GitHub's contribution graph: one square per day, brighter the more verses were read.
// counts: { 'YYYY-MM-DD' (local day): verses read that day }.
export const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); // calendar days, safe across clock changes

export const level = (n) => (!n ? 0 : n < 5 ? 1 : n < 20 ? 2 : n < 50 ? 3 : 4);

// `weeks` columns of 7 days (Monday on top), the last column holding today; days after today are marked future.
export function grid(counts, today, weeks) {
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  const start = addDays(monday, -7 * (weeks - 1));
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const d = addDays(start, i), key = dayKey(d), n = counts[key] || 0;
    return { key, date: d, n, level: level(n), future: d > today };
  });
}

// Days in a row with some reading, ending today (or yesterday, so the streak is not lost before today's reading).
export function streak(counts, today) {
  let d = counts[dayKey(today)] ? today : addDays(today, -1), n = 0;
  while (counts[dayKey(d)]) { n++; d = addDays(d, -1); }
  return n;
}
