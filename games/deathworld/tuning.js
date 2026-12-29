/* Wildward: looks. Colours are [red, green, blue]; lengths are in the map's units (sim/map.js). First guesses until the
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
  lamp: [255, 224, 112], lampOff: [96, 92, 78], metal: [196, 192, 180], siren: [255, 104, 72],
  sign: [255, 248, 226], flash: [255, 244, 190],
  hide: [226, 206, 170], hideDark: [128, 92, 62], horn: [70, 50, 38],
  pelt: [74, 58, 92], peltDark: [28, 20, 38], peltLit: [150, 128, 172],
};
/* The mood of a creature: its ring and the line to its goal. */
export const MOOD = {calm: [150, 246, 255], alarmed: [255, 62, 74]};
/* How wide a path is drawn. */
export const PATH_WIDE = 10;
/* The creatures' size: the ring round a herd or a Hunter, half its width. */
export const RING = {grazers: 15, hunter: 13};
/* What a creature shows of its patience and its reasons: how long a sign stands above it, and how long before its patience ends a
   herd at a light grows restless, in seconds; a sign's width; how far from the lamp a herd stands. */
export const SHOWN = {sign: 2, restless: 5, wide: 16, round: 17};
/* The key: how many of the map's units each picture shows. */
export const KEY_SPAN = 34;
/* The tools on the map: half the width of a light or the siren. */
export const TOOL = 13;
/* How the creatures and the tools behave (sim/creatures.js, sim/run.js). Lengths in the map's units, times in seconds, speeds in
   units a second. A gate's strength goes from 1, whole, to 0, broken; a meadow's grass from 1 to 0. */
export const CREATURES = {
  people: 20,  // in the town when a run starts
  moves: 1,    // tools that may be moved during a wave
  regrows: 0.4,   // grass that comes back to each meadow between two waves
  keep: 1.2,   // something already seen stays in sight this many times farther
  /* smell: how near a meadow must be to draw a herd; sight: how near a Hunter frightens the herd; calms: how long the fright lasts once no Hunter is seen; look: how far ahead it
     compares the ways to run; eats: how long a full meadow feeds one herd; patience: then it goes for the way out; pushes: what
     each Grazer of a panicked herd does to a gate in a second; takes: people lost for each Grazer that gets in. */
  grazers: {walk: 20, run: 36, smell: 200, sight: 75, calms: 3, look: 60, eats: 9, patience: 40, pushes: 0.02, takes: 0.5},
  /* reach: how near it must come to catch one; eats: how long it eats its catch; hits: what it does to a gate in a second;
     takes: people lost when it gets in. */
  hunter: {walk: 24, run: 44, sight: 120, calms: 2, reach: 9, eats: 4, patience: 45, hits: 0.08, takes: 5},
  light: {reach: 120},
  siren: {reach: 130, blasts: 3, panics: 4, backsOff: 5},
};
const herd = (count, from, at) => ({species: 'grazers', count, from, at}), hunter = (from, at) => ({species: 'hunter', from, at});
/* The six waves (README section 8): who comes in, from where, and how many seconds after the wave starts. */
export const WAVES = [
  [herd(5, 'north', 0.5), hunter('east', 6)],
  [herd(5, 'west', 0.5), herd(4, 'east', 2), hunter('east', 8), hunter('west', 12)],
  [herd(5, 'north', 0.5), hunter('west', 3), hunter('east', 8)],
  [herd(6, 'east', 0.5), herd(4, 'west', 4), hunter('north', 5), hunter('north', 8), hunter('west', 13)],
  [herd(5, 'north', 0.5), hunter('east', 3), hunter('west', 6), hunter('east', 12)],
  [herd(6, 'north', 0.5), herd(5, 'west', 3), hunter('east', 4), hunter('west', 8), hunter('north', 11), hunter('east', 15)],
];
