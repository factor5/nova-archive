/* Deadly Zone: every number the rules use (README section 4), each a first guess until the author plays. Change numbers here and
   nowhere else; the rules in index.js read them by name. After a change, `node games/deathworld/tests/strategies.mjs` shows how
   the fixed strategies fare. Lengths are world units (the field's shorter side is 360), times are seconds, shares are 0 to 1.
   Looks and sound levels are in ../tuning.js. */
export default {
  people: 100,           // alive when a run starts; those left at the end are the score

  /* THE TABLE: how well each order works on each creature (1 full, 0 nothing), then what a trait multiplies it by. */
  effect: {
    kill: {swarm: 1, predator: 1, vines: 0.35},
    guard: {swarm: 0.6, predator: 0.6, vines: 0.35},
    burn: {swarm: 0, predator: 0, vines: 1},
    siren: {swarm: 1, predator: 0.8, vines: 0},
  },
  trait: {
    armoured: {kill: 0.3, guard: 0.35},
    fireproof: {burn: 0.2},
    deaf: {siren: 0.12},
  },

  /* What each order does at effect 1. */
  gun: {every: 0.26, damage: 1, vineCut: 0.1},   // seconds between shots, damage a shot, share of a vine's length a shot cuts
  burn: {rate: 0.42, damage: 3},                   // share of a vine's length burnt per second; damage per second to animals, if the table lets fire hurt them
  siren: {rate: 1},                                // fear per second; a creature flees at its own `fear`
  range: {lit: 125, dark: 62, burn: 85, siren: 120},   // from the gate; guns see less far when it is dark, the rest do not
  orderDelay: 1.2,       // a new order given during a wave takes this long to take effect

  power: {full: 100, light: 0.5, burn: 4, siren: 3},   // the supply per wave, and what each uses per second

  wall: 100,             // a gate's wall when whole
  crack: [0.66, 0.33],   // shares of the wall at which it is heard to crack

  swarm: {hp: 2, speed: 46, drift: 24, damage: 1.9, toll: 0.14, fear: 0.9, anger: 0.012, r: 5},
  predator: {hp: 9, speed: 38, drift: 20, damage: 8, toll: 0.6, fear: 2.4, anger: 0.05, r: 11},
  /* grow: share of the way to the wall per second; heat: added at a gate that has been firing or burning all the time */
  vines: {grow: 0.055, heat: 0.04, damage: 5, toll: 0.35, anger: 0.05, calmReach: 0.7, fear: 2, start: 0.26, dies: 0.16, from: 200, wither: 0.3},
  heatUp: 0.35, heatFade: 0.35,   // how fast a gate that fires or burns heats up, and how fast one at rest cools, per second
  /* hp, speed, damage (to the wall per second), toll (people per second inside), fear (seconds of siren it stands), anger (what
     needlessly killing one adds), dies: a vine cut back to this share of the way is dead, drift (a passer-by's speed), r (its size) */

  spawnR: 205,           // creatures come out of the jungle this far from the city's centre
  orbitR: 118,           // and go round the city at this distance
  hover: 62,             // a passer-by turns away this far from the gate
  patience: {passer: 7, attacker: 24, longest: 40},   // seconds near the gate before it loses interest; longest: after its arrival, whatever happens
  leaveSpeed: 1.5,       // times its speed when it leaves
  wander: {stop: 0.95, pace: 1.3, near: 30},   // a passer-by's stops (share of its speed), their pace, and how near its turning point counts as there
  provokeR: 34,          // a passer-by this near a killed creature turns on the city

  anger: {start: 0.85, selfDefence: 0.0015, calm: 0.15, min: 0.05, max: 1},   // calm: how much a wave without needless killing lowers it
  attackers: {base: 0.05, anger: 0.85},   // share of attackers: base + anger * this

  /* adaptation, per trait: gain for each second its cause was used (all gates together), at most `most` a wave; below `unused`
     seconds in a wave it counts as unused and fades. What it adds up to (0 to `max`) is the share of the creatures with the trait. */
  adapt: {
    armoured: {gain: 0.012, most: 0.32, unused: 6, fade: 0.25},
    fireproof: {gain: 0.03, most: 0.35, unused: 3, fade: 0.3},
    deaf: {gain: 0.022, most: 0.35, unused: 4, fade: 0.3},
    max: 0.85,
  },

  /* One line per wave: groups of swarm animals, predators and vines, before anger. sides: how many sides it may come from. */
  waves: [
    {swarms: 3, predators: 1, vines: 1, sides: 2},
    {swarms: 4, predators: 2, vines: 2, sides: 2},
    {swarms: 5, predators: 2, vines: 2, sides: 3},
    {swarms: 5, predators: 3, vines: 3, sides: 3},
    {swarms: 6, predators: 4, vines: 3, sides: 4},
    {swarms: 7, predators: 4, vines: 4, sides: 4},
  ],
  groupSize: 5,          // swarm animals in a group
  angerMore: 0.5,        // at full anger each count above is this much larger
  stagger: 2.2,          // seconds between groups
  arrive: {inGroup: 0.22, predatorsFrom: 4, predators: 1.3, vines: 0.8},   // seconds between a group's animals; when the first predator comes; predators' and vines' spacing, in staggers

  drone: {count: 1, r: 120, turn: 0.32, speed: 85, hold: 7, light: 66},   // its round's radius and pace, flight speed, how long it stays where sent, how far its light shows moods
  gateLight: 100,        // how far from a lit gate moods show
};
