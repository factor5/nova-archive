/* Deadly Zone: looks. Colours are [red, green, blue]; lengths are in the map's units (sim/map.js). First guesses until the
   author has seen the map on the phone. */
export const C = {
  ground: [104, 104, 66], groundLit: [142, 138, 88], groundDark: [72, 78, 48],
  soil: [96, 58, 44], soilLit: [142, 92, 68], soilDark: [58, 34, 28],
  meadow: [112, 158, 58], meadowLit: [172, 206, 92], flowers: [[255, 236, 130], [255, 255, 245], [244, 160, 196]],
  under: [30, 52, 30], leaf: [36, 84, 44], leafLit: [70, 122, 58],
  rockDark: [62, 64, 72], rockLit: [186, 188, 194],
  bank: [70, 82, 62], water: [38, 96, 138], waterLit: [96, 168, 204], foam: [214, 238, 246], shallow: [128, 188, 204], stone: [206, 200, 184],
  path: [222, 194, 142], pathLit: [246, 226, 184], pathEdge: [92, 68, 42],
  square: [138, 112, 82], roof: [148, 62, 44], roofLit: [192, 96, 62], wall: [112, 76, 44], wallLit: [176, 130, 82], gate: [255, 190, 84], outline: [29, 18, 9],
  in: [255, 138, 58], out: [186, 224, 255],
  bare: [150, 128, 78],
  hide: [226, 206, 170], hideDark: [128, 92, 62], horn: [70, 50, 38],
  pelt: [74, 58, 92], peltDark: [28, 20, 38], peltLit: [150, 128, 172],
};
/* The mood of a creature: its ring and the line to its goal. */
export const MOOD = {calm: [150, 246, 255], alarmed: [255, 62, 74]};
/* How wide a path is drawn. */
export const PATH_WIDE = 10;
/* The creatures' size: the ring round a herd or a Hunter, half its width. */
export const RING = {grazers: 15, hunter: 13};
/* The key: how many of the map's units each picture shows. */
export const KEY_SPAN = 34;
/* How the creatures behave (sim/creatures.js). Lengths in the map's units, times in seconds, speeds in units a second. */
export const CREATURES = {
  keep: 1.2,   // something already seen stays in sight this many times farther
  /* smell: how near a meadow must be to draw a herd; sight: how near a Hunter frightens the herd; calms: how long the fright lasts once no Hunter is seen; look: how far ahead it
     compares the ways to run; eats: how long a full meadow feeds one herd; patience: then it goes for the way out. */
  grazers: {walk: 20, run: 36, smell: 200, sight: 75, calms: 3, look: 60, eats: 9, patience: 60},
  /* reach: how near it must come to catch one; eats: how long it eats its catch. */
  hunter: {walk: 24, run: 44, sight: 120, calms: 2, reach: 9, eats: 4, patience: 45},
};
/* Who comes in after Start until there are waves (build step 4). */
export const GROUP = [
  {species: 'grazers', count: 6, from: 'north', at: 0.5},
  {species: 'grazers', count: 5, from: 'west', at: 3},
  {species: 'hunter', from: 'east', at: 9},
  {species: 'hunter', from: 'west', at: 26},
  {species: 'hunter', from: 'east', at: 42},
];
