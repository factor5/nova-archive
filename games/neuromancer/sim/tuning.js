/* Icebreaker: the rule numbers (seconds and counts). First guesses, changed after playtests; current values and their history are
   in README.md (Tuning, Playtest log). Not covered by automated tests on purpose. Look and sound values: ../tuning.js. */
export default {
  // the run clock: the poison in your blood
  clockStart:60, clockMax:99,
  timePer:{4:10, 5:18, 6:24},         // seconds added for cracking a grid of that size
  beatFrom:10,                        // heartbeat each second from here down

  // grids: size by grid number (1-based)
  size4Until:2, size5Until:6,         // grids 1-2: 4x4, grids 3-6: 5x5, then 6x6
  pathMax:0.6,                        // the solution path covers at most this share of the grid

  // ICE: first grid it appears on, then one more every N grids, up to a cap
  lockFrom:3, lockEvery:3, lockMax:4,
  blocking:{4:0, 5:1, 6:2},           // up to this many of the locks block the way, by the grid's size
  blackFrom:5, blackEvery:4, blackMax:3,
  blackArm:1.5,                       // black ICE pulses this long at the start of a grid before it is armed
  creepFrom:8, creepEvery:6,          // creeping ICE locks one tile every creepEvery seconds

  // icebreakers
  breakersStart:2, breakersMax:3,
  breakerPrice:15,                    // seconds of the clock that buy one, and seconds over clockMax that fill one
  shardFrom:3, shardEvery:2,          // a shard, worth one, on this grid and every so many after it
  holdBreak:0.5,                      // press and hold this long on a locked tile

  // between grids
  liveSeconds:0.5,                    // the live line shows before the card
  cardSeconds:4,                      // the grid card stays this long (the clock is stopped meanwhile) ...
  cardPerNews:3,                      // ... plus this for each new ICE type it names
  cardSkipAfter:0.6,                  // after this, a tap on the card starts the next grid
};

/* Difficulty (Settings, README 6.1): Normal is the values above as they are; Easy and Hard replace these. First guesses. Grid sizes,
   icebreakers, their price and shards are the same on all three. */
export const D={
  normal:{},
  easy:{clockStart:75, timePer:{4:13, 5:24, 6:32}, lockFrom:4, blocking:{4:0, 5:1, 6:1}, blackFrom:7, blackMax:2, blackArm:2.5, creepFrom:10, creepEvery:8},
  hard:{clockStart:50, timePer:{4:8, 5:14, 6:18}, lockFrom:2, blocking:{4:1, 5:1, 6:3}, blackFrom:3, blackMax:4, blackArm:1, creepFrom:6, creepEvery:4},
};
