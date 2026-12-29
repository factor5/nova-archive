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
};
/* How wide a path is drawn. */
export const PATH_WIDE = 10;
/* The key: how many of the map's units each picture shows. */
export const KEY_SPAN = 34;
