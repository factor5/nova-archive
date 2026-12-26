/* Icebreaker: the simulation's own seeded generator (mulberry32). A stream's position is a plain number, so the run's stream can
   live in its state: the same seed and actions always give the same run. */
export function next(pos) {
  const out = (pos + 0x6D2B79F5) >>> 0;
  let t = out;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, out];
}

/* A stream over a state's position field, `rng`: a function giving numbers in [0, 1). It writes the new position back to the
   state it was given (step works on its own copy). */
export const stream = state => () => { const [v, p] = next(state.rng); state.rng = p; return v; };

/* A stream of its own, from a seed. */
export const rng = seed => stream({rng: seed >>> 0});
