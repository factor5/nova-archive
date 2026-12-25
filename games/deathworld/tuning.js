/* Deadly Zone: looks and sound levels. The numbers the rules use are in sim/tuning.js. */

export const C = {
  attacker: 0xff4630, passer: 0x7fdcff,          // the mood glows: red beats, pale is steady (README 4.5)
  beat: 5.5, beatDepth: 0.3, glow: 0.95, pale: 0.7, mood: {wide: 3, flat: 0.46, below: 1.45},   // the red glow's pace (radians a second) and depth; the glow's strength and the passer-by's share of it; mood: the ellipse's width in body radii, its height as a share of that, and how far below the body's middle it lies
  lamp: 0xffcf8a, drone: 0xcfe6ff, flame: 0xff9a3c, siren: 0x9fd0ff, shot: 0xffe2a8,
  lampA: 0.34, droneA: 0.6,
  meter: [0xff4a30, 0xffb43c, 0x9fdc7c],         // a wall meter's colour: nearly gone, half, whole
  size: 0.62, droneSize: 0.68,                   // the creatures' and the drone's drawn size
  picked: 0.95, others: 0.75,                     // the chosen gate's light and the other gates' signs
  canopyFrom: 158,                               // the leaves that hide what comes begin this far from the centre
  sway: 0.006,                                   // how much the canopy breathes
};

export const SND = {
  jungle: [0.018, 0.06], jungleFreq: [420, 1100], jungleDepth: [0.1, 0.45], jungleRate: [0.3, 2.6],   // from calm to the angriest
  gun: 0.1, flame: 0.09, siren: 0.07, crack: 0.28, broke: 0.4, lost: 0.08, wave: 0.12, done: 0.1, powerOut: 0.14, order: 0.06,
};
