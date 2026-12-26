/* Icebreaker tuning: look and sound values only; the rule numbers are in sim/tuning.js. First guesses, changed after playtests;
   history in README.md (Tuning, Playtest log). Not covered by automated tests on purpose. */
export const LOOK={
  turnSpeed:14,                       // quarter turns per second for the tile turn animation
  flashSeconds:0.5,                   // the frost flash where creeping ICE locked a tile
  pulseRate:14                        // radians per second of black ICE's pulse while it arms
};

/* Sound levels (gain 0..1, before the engine's limiter). First guesses, to be balanced in the author's playtest. */
export const S={
  turn:0.08, deny:0.06, live:0.13, crack:0.18, brk:0.20, creep:0.10, beat:0.28, burn:0.40, poison:0.34
};
