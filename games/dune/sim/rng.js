/* Spice Run: the simulation's own seeded generator (mulberry32, as the KAPLAY game's). Its position is a plain number kept in the
   run's state, so the same seed and actions always give the same run, and a copy of the state follows the same draws. */
export function next(pos) {
  let t = (pos + 0x6D2B79F5) >>> 0;
  const out = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, out];
}

/* A stream over one of a state's position fields: r.float() in [0, 1), r.range(a, b) in [a, b). It writes the new position back
   to the object it was given (step works on its own copy). */
export function stream(state, field) {
  const float = () => { const [v, p] = next(state[field]); state[field] = p; return v; };
  return {float, range: (a, b) => a + float() * (b - a)};
}
