/* Slippage tuning: seconds, rates and world units. First guesses, changed after playtests; current values and their history are
   in README.md (Tuning, Playtest log). Not covered by automated tests on purpose. The village layout (houses and which are
   neighbours) is in village.js. */
export const C={
  // the nursing phase: winter days until the rescue window opens
  runSeconds:180, days:6,

  // fever, 0 (well) to 1 (the peak)
  rise:1/14,                // per second, while she is not at the house: about 14 s from 0 to the peak
  tend:1/6,                 // per second, while she stands at the house: about 6 s from the peak until the fever breaks
  caught:0.25,              // the fever of a villager who has just caught it from next door
  travellerFever:0.85,      // the house where it starts, at the start of the run
  spreadAfter:4,            // seconds at the peak before it passes to one neighbour, and again every so often after that
  lostAfter:12,             // seconds at the peak, not tended, before the villager is lost

  // the historian
  walk:110,                 // world units per second
  tapReach:46               // a tap this close to a house (world units) counts as a tap on it
};

/* Sound levels (gain 0..1, before the engine's limiter). First guesses, to be balanced in the author's playtest. */
export const S={
  arrive:0.10, break:0.16, spread:0.16, bell:0.30, net:0.22
};
