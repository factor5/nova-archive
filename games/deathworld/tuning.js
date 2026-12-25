/* Deadly Zone: looks and sound levels. The numbers the rules use are in sim/tuning.js. */

export const C = {
  attacker: 0xff4a34, passer: 0xa8ecd8,          // the mood glows: red beats, pale is steady (README 4.5)
  beat: 5.5, beatDepth: 0.35, glow: 0.62,        // the red glow's pace (radians a second) and depth, and both glows' strength
  lamp: 0xffcf8a, drone: 0xcfe6ff, flame: 0xff9a3c, siren: 0x9fd0ff, shot: 0xffe2a8,
  lampA: 0.42, droneA: 0.34,
  canopyFrom: 140,                               // the leaves that hide what comes begin this far from the centre
  sway: 0.006,                                   // how much the canopy breathes
};

export const SND = {
  jungle: [0.035, 0.13], jungleFreq: [700, 2300], jungleDepth: [0.12, 0.6], jungleRate: [0.35, 5],   // from calm to the angriest
  insects: [0.004, 0.02], insectsPitch: [2400, 3300],
  gun: 0.1, flame: 0.09, siren: 0.07, crack: 0.28, broke: 0.4, lost: 0.08, wave: 0.12, done: 0.1, powerOut: 0.14, order: 0.06,
};
