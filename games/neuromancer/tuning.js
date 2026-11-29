/* Icebreaker tuning: seconds and counts. First guesses, changed after playtests; current values and their history are in
   README.md (Tuning, Playtest log). Not covered by automated tests on purpose. */
export const C={
  // the run clock: the poison in your blood
  clockStart:60, clockMax:99,
  timePer:{4:10, 5:18, 6:24},         // seconds added for cracking a grid of that size
  beatFrom:10,                        // heartbeat each second from here down

  // grids: size by grid number (1-based)
  size4Until:2, size5Until:6,         // grids 1-2: 4x4, grids 3-6: 5x5, then 6x6
  pathMax:0.6,                        // the solution path covers at most this share of the grid

  // ICE: first grid it appears on, then one more every N grids, up to a cap
  lockFrom:3, lockEvery:3, lockMax:4,
  blackFrom:5, blackEvery:4, blackMax:3,
  blackArm:1.5,                       // black ICE pulses this long at the start of a grid before it goes live
  creepFrom:8, creepEvery:6,          // creeping ICE locks one tile every creepEvery seconds

  // icebreakers
  breakersStart:2, breakerEvery:5, breakersMax:3,
  holdBreak:0.5,                      // press and hold this long on a locked tile

  // between grids
  liveSeconds:0.5,                    // the live line shows before the card
  cardSeconds:4,                      // the grid card stays this long (the clock is stopped meanwhile) ...
  cardPerNews:3,                      // ... plus this for each new ICE type it names
  cardSkipAfter:0.6,                  // after this, a tap on the card starts the next grid

  turnSpeed:14                        // quarter turns per second for the tile turn animation
};

/* Sound levels (gain 0..1, before the engine's limiter). First guesses, to be balanced in the author's playtest. */
export const S={
  turn:0.08, deny:0.06, live:0.13, crack:0.18, brk:0.20, creep:0.10, beat:0.28, burn:0.40, poison:0.34
};
