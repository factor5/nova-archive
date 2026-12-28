/* Icebreaker tuning: look and sound values only; the rule numbers are in sim/tuning.js. First guesses, changed after playtests;
   history in README.md (Tuning, Playtest log). Not covered by automated tests on purpose. */
export const LOOK={
  // a tile's turn, in seconds: to lift, to turn a quarter, to drop; 625 ms in all in every theme (README 11.3)
  turn:{network:{up:.15,turn:.295,down:.18},foundry:{up:.175,turn:.3,down:.15},neon:{up:.2,turn:.25,down:.175},glass:{up:.125,turn:.36,down:.14},biomech:{up:.165,turn:.325,down:.135},
    synapse:{up:.165,turn:.31,down:.15},coolant:{up:.19,turn:.26,down:.175},plague:{up:.165,turn:.31,down:.15},hollow:{up:.175,turn:.28,down:.17},station:{up:.17,turn:.285,down:.17}},
  coupleSeconds:.15,uncoupleSeconds:.083,   // a coupling between two tiles closes and opens
  lightSpeed:9,                             // tiles a second the light runs along the live line
  darkSpeed:7,                              // how fast a part goes dark once its light is cut (shares of full light a second)
  coreSeconds:.2,                           // the core lights up once the light has reached it
  strikeSeconds:1.1,                        // black ICE's strike shows this long before the game-over screen
  depthGrids:13,                            // the background is violet from about this grid on (blue at grid 1)
  depthSeconds:1.5                          // it changes by its small step over this long
};

/* Preparing a theme's pictures (scenes/studio.js): milliseconds of work a frame. */
export const PREPARE={start:22,waiting:40,card:8};

/* Sound levels (gain 0..1, before the engine's limiter). First guesses, to be balanced in the author's playtest. */
export const S={
  turn:0.08, deny:0.06, live:0.13, crack:0.18, brk:0.20, creep:0.10, beat:0.28, burn:0.40, poison:0.34
};
