/* The simulation's own seeded generator (mulberry32). Its position is a plain number kept in the run's state, so the same seed
   and actions always give the same run. */
export function next(pos) {
  let t = (pos + 0x6D2B79F5) >>> 0;
  const out = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, out];
}

/* A stream over one of a state's position fields (`rng` unless named): r.float(), r.int(lo, hi) inclusive, r.pick(list),
   r.shuffle(list). It writes the new position back to the state it was given (step works on its own copy). */
export function stream(state, field = 'rng') {
  const float = () => { const [v, p] = next(state[field]); state[field] = p; return v; };
  const int = (lo, hi) => lo + Math.floor(float() * (hi - lo + 1));
  const pick = list => list[Math.floor(float() * list.length)];
  const shuffle = list => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(float() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  return {float, int, pick, shuffle};
}
