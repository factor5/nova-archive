/* Hold the Bleed tuning. First guesses, changed after playtests; current values and their history are in README.md (Tuning,
   Playtest log). Not covered by automated tests on purpose. The village layout and where the plague starts are in village.js. */
export const C={
  days:10,                  // the net opens after the last day's dusk
  hand:4,                   // cards drawn at each dawn
  // the starting deck (configurable, README.md 4.5); grief cards are added as people die
  deck:{board:3,tend:2,move:2,bury:2,seal:1,grief:0},
  deathsPerNight:1,         // in each untended sick house, and in each sealed house
  recoverNights:2,          // tended nights for a sick house to recover
  griefPerDeath:1,          // grief cards added for each death

  // pacing of the dusk (seconds): the spread, then one bell per death
  duskSpread:0.9, duskPerDeath:0.45, duskEnd:0.6
};

/* Sound levels (gain 0..1, before the engine's limiter). First guesses, to be balanced in the author's playtest. */
export const S={
  card:0.08, nope:0.08, hammer:0.18, tend:0.10, move:0.10, spade:0.16, spread:0.14, bell:0.30, net:0.16
};
