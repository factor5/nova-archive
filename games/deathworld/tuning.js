/* Wildward: looks. Colours are [red, green, blue]; lengths are in the map's units (sim/map.js). First guesses until the
   author has seen the map on the phone. */
export const C = {
  ground: [104, 104, 66], groundLit: [142, 138, 88], groundDark: [72, 78, 48],
  soil: [96, 58, 44], soilLit: [142, 92, 68], soilDark: [58, 34, 28],
  meadow: [112, 158, 58], meadowLit: [172, 206, 92], flowers: [[255, 236, 130], [255, 255, 245], [244, 160, 196]],
  under: [30, 52, 30], leaf: [36, 84, 44], leafLit: [70, 122, 58],
  rockDark: [62, 64, 72], rockLit: [186, 188, 194],
  bank: [70, 82, 62], water: [38, 96, 138], waterLit: [96, 168, 204], foam: [214, 238, 246],
  path: [222, 194, 142], pathLit: [246, 226, 184], pathEdge: [92, 68, 42],
  gate: [255, 190, 84], outline: [29, 18, 9],
  in: [255, 138, 58], out: [186, 224, 255],
  bare: [150, 128, 78],
  lamp: [255, 224, 112], lampOff: [96, 92, 78], siren: [255, 104, 72], shock: [120, 214, 255],
  sign: [255, 248, 226], flash: [255, 244, 190],
  hide: [226, 206, 170], hideDark: [128, 92, 62], horn: [70, 50, 38],
  pelt: [74, 58, 92], peltDark: [28, 20, 38], peltLit: [150, 128, 172],
};
/* The land from bright and peaceful to dark and fearsome (README section 17): what differs from C at 0, 1, 2 and 3, and 4 for the dark ending (section 34); landAt() blends
   what lies between. The Hunters grow paler as the land darkens, so that they stay easy to see. */
const LAND = [
  {ground: [134, 150, 82], groundLit: [172, 184, 108], groundDark: [104, 126, 66], meadow: [138, 192, 72], meadowLit: [204, 232, 112], under: [44, 82, 42], leaf: [54, 120, 54], leafLit: [108, 170, 72], water: [52, 136, 178], waterLit: [132, 206, 232], path: [232, 208, 158], pathLit: [250, 234, 196], rockLit: [206, 206, 206]},
  {},
  {ground: [74, 78, 58], groundLit: [98, 100, 70], groundDark: [46, 54, 38], soil: [78, 42, 36], soilLit: [118, 68, 54], soilDark: [40, 22, 20], meadow: [78, 122, 56], meadowLit: [126, 166, 78], under: [18, 34, 26], leaf: [24, 62, 44], leafLit: [46, 94, 62], rockDark: [42, 44, 54], rockLit: [142, 146, 158], bank: [48, 58, 50], water: [24, 66, 100], waterLit: [62, 122, 158], path: [182, 154, 112], pathLit: [208, 184, 142], pathEdge: [58, 42, 30], bare: [118, 100, 66], pelt: [98, 80, 122], peltDark: [34, 24, 46], peltLit: [178, 156, 200]},
  {ground: [46, 46, 52], groundLit: [66, 62, 68], groundDark: [26, 28, 34], soil: [72, 26, 30], soilLit: [128, 48, 44], soilDark: [34, 12, 16], meadow: [52, 100, 88], meadowLit: [104, 184, 150], flowers: [[190, 255, 220], [255, 130, 190], [150, 220, 255]], under: [20, 16, 32], leaf: [44, 30, 66], leafLit: [92, 58, 120], rockDark: [26, 26, 34], rockLit: [112, 112, 128], bank: [34, 36, 42], water: [18, 58, 70], waterLit: [44, 132, 134], foam: [150, 230, 214], path: [136, 120, 110], pathLit: [164, 148, 136], pathEdge: [28, 22, 24], bare: [78, 68, 64], pelt: [128, 104, 158], peltDark: [44, 32, 60], peltLit: [214, 194, 236]},
  {ground: [20, 20, 25], groundLit: [30, 29, 34], groundDark: [11, 12, 16], soil: [26, 14, 18], soilLit: [42, 22, 26], soilDark: [14, 7, 10], meadow: [23, 28, 30], meadowLit: [40, 50, 50], flowers: [[52, 58, 60], [48, 42, 52], [40, 48, 54]], under: [10, 9, 15], leaf: [20, 17, 28], leafLit: [34, 28, 44], rockDark: [14, 14, 19], rockLit: [46, 46, 54], bank: [16, 17, 21], water: [9, 20, 26], waterLit: [18, 36, 42], foam: [44, 62, 64], path: [42, 38, 40], pathLit: [56, 51, 52], pathEdge: [13, 11, 13], in: [70, 44, 32], out: [58, 64, 74]},
].map(own => ({...C, ...own}));
const blend = (a, b, f) => Array.isArray(a) ? a.map((v, i) => blend(v, b[i], f)) : Math.round(a + (b - a) * f);
const between = (rows, at) => {
  const i = Math.min(rows.length - 2, Math.floor(at));
  return Object.fromEntries(Object.keys(rows[i]).map(k => [k, blend(rows[i][k], rows[i + 1][k], at - i)]));
};
export const landAt = at => between(LAND, at);
/* The frame's colours for the same land (README section 19): the screen's middle and edge, the frame's bright and dark side and the
   glow round the map; scenes/frame.js hands them to frame.css as --z-back, --z-far, --z-rim, --z-rimdark and --z-glow. */
const FRAME = [
  {back: [38, 72, 47], far: [16, 36, 26], rim: [84, 146, 78], rimdark: [35, 69, 46], glow: [150, 138, 90]},
  {back: [44, 52, 32], far: [18, 24, 16], rim: [104, 112, 58], rimdark: [44, 52, 32], glow: [130, 104, 60]},
  {back: [36, 31, 28], far: [14, 12, 12], rim: [98, 78, 52], rimdark: [38, 32, 28], glow: [120, 72, 44]},
  {back: [28, 19, 38], far: [8, 6, 12], rim: [90, 42, 74], rimdark: [23, 14, 32], glow: [120, 34, 40]},
  {back: [10, 9, 15], far: [3, 3, 6], rim: [30, 20, 32], rimdark: [9, 7, 14], glow: [22, 12, 20]},
];
export const frameAt = at => between(FRAME, at);
/* How the town and the land look in each wave. land and mood: with no harm done and with all that could be done (README section 26); land: see above; age: of all that people have built, 0 for what came with the ship,
   1 for steel, 2 for the stronghold; mood: of the frame's plant and animal, 0 peaceful, 1 wary, 2 furious; wall: the share of the border that has steel plates, `thick` units deep. */
export const LOOKS = [
  {land: [0, 0], age: 0, mood: [0, 0], middle: 'ship', modules: 2, blocks: 0, wall: 0, thick: 0, towers: 0},
  {land: [0.5, 0.7], age: 0, mood: [0, 0], middle: 'ship', modules: 4, blocks: 0, wall: 0.35, thick: 4, towers: 0},
  {land: [0.8, 1.3], age: 1, mood: [0, 1], middle: 'ship', modules: 0, blocks: 5, wall: 0.75, thick: 6, towers: 0},
  {land: [1.1, 1.9], age: 1, mood: [1, 1], middle: 'block', modules: 0, blocks: 6, wall: 1, thick: 8, towers: 0},
  {land: [1.3, 2.3], age: 2, mood: [1, 2], middle: 'block', modules: 0, blocks: 8, wall: 1, thick: 10, towers: 3},
  {land: [1.5, 2.5], age: 2, mood: [1, 2], middle: 'pad', modules: 0, blocks: 8, wall: 1, thick: 11, towers: 4},
  {land: [1.7, 2.7], age: 2, mood: [1, 2], middle: 'pad', modules: 0, blocks: 9, wall: 1, thick: 12, towers: 5},
  {land: [1.9, 2.85], age: 2, mood: [1, 2], middle: 'pad', modules: 0, blocks: 9, wall: 1, thick: 13, towers: 6},
  {land: [2.1, 3], age: 2, mood: [1, 2], middle: 'pad', modules: 0, blocks: 9, wall: 1, thick: 14, towers: 6},
  {land: [2.2, 3], age: 2, mood: [1, 2], middle: 'pad', modules: 0, blocks: 9, wall: 1, thick: 14, towers: 6},
  {land: [2.3, 3], age: 2, mood: [1, 2], middle: 'pad', modules: 0, blocks: 9, wall: 1, thick: 14, towers: 6},
  {land: [2.4, 3], age: 2, mood: [1, 2], middle: 'pad', modules: 0, blocks: 9, wall: 1, thick: 14, towers: 6},
];
/* The look of wave `row`, from 0, when `share` of all harm so far is done, 0 to 1; gentle: less than half of it. */
export function lookAt(row, share) {
  const {land: [soft, hard], mood, ...built} = LOOKS[row], gentle = share < 0.5;
  return {...built, row, gentle, land: soft + (hard - soft) * share, mood: mood[gentle ? 0 : 1]};
}
/* The valley after the dark ending (README section 34): all black, and the ship is gone. */
export const leftBehind = look => ({...look, land: 4, mood: 2, gone: true});
/* How long the change from one look to the next takes, in seconds. */
export const FADE = 3;
/* What a creature shows (shows(), sim/anger.js): its ring and the line to its goal. Until wave 10 red is alarmed; then yellow is afraid and red is angry. */
export const MOOD = {calm: [150, 246, 255], alarmed: [255, 62, 74], afraid: [255, 214, 64], angry: [255, 44, 44]};
/* A red wave: how many rings it has, how long it runs and how long after each other they start, in seconds. */
export const RED_WAVE = {rings: 3, runs: 0.9, apart: 0.16};
/* How wide a path is drawn. */
export const PATH_WIDE = 10;
/* The creatures' size: the ring round a herd or a Hunter, half its width. */
export const RING = {grazers: 15, hunter: 13};
/* The Guardian: how wide its picture is, and half the width of its ring. */
export const GUARD = {size: 44, ring: 21};
/* The giant: how large it is drawn, how far outside the map the middle of its shadow lies before it comes, and the colour of the calm wave. */
export const GIANT = {size: 0.92, peeps: 26, calm: 0xbef6ff};
/* A Burrower: how wide the worm's picture and its mound are, how many mounds it leaves behind, and how far apart. */
export const WORM = {size: 46, mound: 32, trail: 5, apart: 11};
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
  people: 20,  // in the town when the story starts
  arrive: 5,   // new people with each chapter
  least: 10,   // or as many as it takes to start it with this many
  moves: 2,    // tools that may be moved during a wave
  more: 1,     // moves that each later group of a wave brings
  warns: 6,    // how long before a later group comes its ways in blink
  regrows: 0.4,   // grass that comes back to each meadow between two waves
  keep: 1.2,   // something already seen stays in sight this many times farther
  /* smell: how near a meadow must be to draw a herd; sight: how near a Hunter frightens the herd; calms: how long the fright lasts once no Hunter is seen; look: how far ahead it
     compares the ways to run; eats: how long a full meadow feeds one herd; patience: then it goes for the way out; pushes: what
     each Grazer of a herd driven there does to a gate in a second; takes: people lost for each Grazer that gets in. */
  grazers: {walk: 20, run: 36, smell: 200, sight: 75, calms: 3, look: 60, eats: 9, patience: 40, pushes: 0.01, takes: 0.5},
  /* reach: how near it must come to catch one; eats: how long it eats its catch; hits: what it does to a gate in a second;
     takes: people lost when it gets in. */
  hunter: {walk: 24, run: 44, sight: 120, calms: 2, reach: 9, eats: 4, patience: 45, hits: 0.08, takes: 5},
  light: {reach: 120},
  siren: {reach: 130, blasts: 3, panics: 4, backsOff: 5},
  barricade: {closes: 1, lasts: 20, back: 2, near: 16},   // how long it takes to close and stays closed; back: in how many waves it comes back; near: how close creatures come to it
  trap: {back: 2, cries: 150, near: 24, sniffs: 8},   // cries: how far a Grazer in it is heard; near, sniffs: how close a Hunter comes, and how long it stays
  /* warns: how long it growls at a light before it is enraged; rages: how long that lasts; reach: how near it must come to strike; hits, takes: as for a Hunter. */
  guardian: {walk: 22, run: 52, warns: 6, rages: 20, reach: 12, hits: 0.06, takes: 5},
  /* shakes: how far herds feel it dig; before: how far in front of the gate it stops; gnaws, hits: how long it digs there, and what that does to the gate in a second; backs: how long a blast drives it back. */
  burrower: {walk: 14, run: 28, shakes: 48, before: 44, gnaws: 14, hits: 0.08, backs: 4},
  turret: {aims: 5},   // how long it aims before each shot
  electric: {charges: 15},   // how long the electric gate takes to charge after a shock
  /* before: how far its middle is from its head; wide: what it treads on, each way; fears, frightens: how near it frightens all others, and how long a Hunter's fright lasts after that; goes: its speed once the town is quiet;
     pushes: how long it leans on the gate until that breaks; every: then one of the people is lost each time; bows: how long it bows. */
  giant: {walk: 13, run: 20, goes: 30, before: 80, wide: 42, fears: 95, frightens: 1, pushes: 2, every: 2, bows: 3},
  calm: {late: 1, speed: 130, waits: 1.2},   // late: how long after the gate has broken the weapons can be put down, because the button takes the place of another; speed: of the calm wave; waits: how long an animal stands still that it has reached
  flee: 5,   // so few people take the ship
  anger: {lasts: 18, harms: 3, reach: 90},   // harms: how many times its usual harm an angry creature does to a gate; reach: of the red wave from a turret or an electric gate; the siren's goes as far as its sound
};
/* Creatures of a wave's second and third group (README sections 22 and 33); the first is group 0. */
const later = group => (...creatures) => creatures.map(c => ({...c, group})), second = later(1), third = later(2);
const herd = (count, from, at) => ({species: 'grazers', count, from, at}), hunter = (from, at) => ({species: 'hunter', from, at}), burrower = at => ({species: 'burrower', from: 'soil', at}), giant = at => ({species: 'giant', from: 'north', at});
/* The tools in the order in which they come, and the first wave, from 0, that has each (README section 20). */
export const TOOLS = [{id: 'light1', kind: 'light', from: 0}, {id: 'light2', kind: 'light', from: 0}, {id: 'siren', kind: 'siren', from: 1}, {id: 'barricade', kind: 'barricade', from: 4}, {id: 'trap', kind: 'trap', from: 6},
  {id: 'siren2', kind: 'siren', from: 7}];
/* The first wave, from 0, with the Guardian (README section 31). */
export const GUARDIAN = 5;
/* The first wave, from 0, with Sam, and how he is drawn on the map (README section 33): the side of his picture, and how fast he turns. */
export const SAM = 6, SAM_DRAWN = {size: 30, turns: 3};
/* The first wave, from 0, in which the town's noise makes animals angry (README section 33). */
export const FEELINGS = 9;
/* The chapters and their waves (README sections 8 and 20): who comes in, from where, and how many seconds after the wave starts. */
export const CHAPTERS = [
  {name: 'Arrival', waves: [
    [herd(5, 'north', 0.5), hunter('north', 23)],
    [herd(5, 'north', 0.5), herd(4, 'west', 2), hunter('west', 10), hunter('east', 16)],
    [herd(5, 'north', 0.5), hunter('west', 3), hunter('east', 8)],
  ]},
  {name: 'Steel', waves: [
    [herd(6, 'east', 0.5), herd(4, 'north', 4), hunter('north', 5), hunter('north', 7), hunter('west', 15),
      ...second(herd(4, 'east', 30), hunter('west', 32))],
    [herd(5, 'north', 0.5), hunter('east', 3), hunter('west', 6), hunter('east', 12),
      ...second(herd(4, 'west', 30), hunter('east', 34), hunter('north', 41))],
    [herd(6, 'north', 0.5), herd(5, 'west', 3), hunter('east', 4), hunter('west', 8), hunter('north', 11), hunter('east', 15),
      ...second(herd(5, 'east', 30), hunter('north', 33), hunter('east', 38))],
  ]},
  {name: 'Fire', waves: [
    [herd(5, 'west', 0.5), herd(4, 'north', 4), hunter('west', 5), hunter('north', 7), hunter('east', 9), hunter('north', 15),
      ...second(herd(5, 'east', 30), hunter('north', 32), hunter('east', 34), hunter('west', 39))],
    [herd(6, 'east', 0.5), hunter('west', 3), hunter('north', 5), hunter('east', 9), hunter('west', 15),
      ...second(herd(5, 'north', 30), hunter('east', 33), hunter('west', 35), hunter('north', 43))],
    [herd(6, 'north', 0.5), herd(5, 'east', 3), hunter('west', 4), hunter('north', 7), hunter('east', 9), hunter('west', 13), burrower(3),
      ...second(herd(5, 'west', 30), herd(4, 'north', 32), hunter('east', 34), hunter('west', 37), hunter('north', 40), hunter('east', 46), burrower(31))],
  ]},
  {name: 'Anger', waves: [
    [herd(5, 'west', 0.5), hunter('east', 3), hunter('west', 8), hunter('west', 11),
      ...second(herd(6, 'west', 28.5), hunter('north', 33), hunter('west', 36), hunter('west', 37), hunter('north', 40)),
      ...third(herd(6, 'north', 56.5), herd(4, 'east', 58), hunter('east', 59), hunter('west', 63), hunter('north', 66), hunter('north', 70))],
    [herd(5, 'east', 0.5), herd(4, 'west', 2), hunter('north', 4), hunter('north', 6), hunter('east', 10), burrower(5),
      ...second(herd(6, 'west', 28.5), hunter('east', 33), hunter('north', 34), hunter('west', 38), hunter('east', 41)),
      ...third(herd(6, 'west', 56.5), herd(4, 'north', 58), hunter('east', 59), hunter('east', 62), hunter('east', 65), hunter('north', 70), burrower(59))],
    [herd(6, 'north', 0.5), herd(4, 'east', 2), hunter('west', 4), hunter('north', 8), hunter('east', 11),
      ...second(herd(5, 'west', 28.5), hunter('north', 32), hunter('west', 35), hunter('east', 39), burrower(31)),
      ...third(herd(6, 'east', 56.5), herd(5, 'north', 58), hunter('west', 59), hunter('east', 62), hunter('north', 66), burrower(60), giant(74))],
  ]},
];

/* The offers between waves and the harm they do (README section 26, sim/offers.js). The extra Hunters and the one that a hunting party
   takes were picked by test runs: one more or fewer can make a wave harder or easier, depending on where it comes from.
   So were the two gates, the forest that burns and the new meadow. */
export const OFFERS = {
  before: [null, ['party', 'move'], ['turret', 'blast'], ['burn', 'plant'], ['electric', 'mend'], ['party', 'move'], null, null, null, null, null, null],
  harmful: ['party', 'turret', 'burn', 'electric'], kill: 0.25, turret: 'westGate', electric: 'northGate',
  burn: 0, plant: {x: 205, y: 195, rx: 28, ry: 18},
  away: [null, 2, null, 6, null, 7],
  extra: [[], [], [hunter('east', 14)], [hunter('west', 18), hunter('east', 10)],
    [hunter('east', 10), ...second(hunter('north', 46))], second(hunter('west', 46), hunter('north', 46)),
    [hunter('east', 15), ...second(hunter('west', 42), hunter('north', 46))], [hunter('north', 12), ...second(hunter('west', 39), hunter('east', 46))],
    [hunter('north', 15), ...second(hunter('west', 42), hunter('east', 42))],
    [hunter('east', 15), ...third(hunter('north', 72))], [hunter('west', 16), ...third(hunter('east', 72))],
    [hunter('west', 14), ...third(hunter('east', 70))]],
};
