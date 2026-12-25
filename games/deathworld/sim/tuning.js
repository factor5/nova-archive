/* Deadly Zone: every number the rules use (README section 4), each a first guess until the author plays. Change numbers here and
   nowhere else; the rules in index.js read them by name. After a change, `node games/deathworld/tests/strategies.mjs` shows how
   the fixed strategies fare. Lengths are world units (the field's shorter side is 360), times are seconds, shares are 0 to 1.
   Looks and sound levels are in ../tuning.js. */
export default {
  people: 100,           // alive when a run starts; those left at the end are the score

  /* THE TABLE: how well each order works on each creature (1 full, 0 nothing), then what a trait multiplies it by. For guard it is
     the share of the damage it keeps off the wall; fight is not an order but the people in the streets (README 4.10). */
  effect: {
    kill: {swarm: 1, predator: 1, vines: 0.35},
    guard: {swarm: 0.7, predator: 0.65, vines: 0.55},
    burn: {swarm: 1, predator: 1, vines: 1},
    siren: {swarm: 1, predator: 0.8, vines: 0},
    fight: {swarm: 1, predator: 1, vines: 1},
  },
  trait: {
    armoured: {kill: 0.45, fight: 0.7},
    fireproof: {burn: 0.5},
    deaf: {siren: 0.5},
  },

  /* What each order does at effect 1. */
  gun: {every: 0.26, damage: 1.5, vineCut: 0.1},   // seconds between shots, damage a shot, share of a vine's length a shot cuts
  burn: {rate: 0.42, damage: 3},                   // share of a vine's length burnt per second; damage per second to animals
  siren: {rate: 1},                                // fear per second; a creature flees at its own `fear`
  range: {lit: 80, dark: 40, burn: 50, siren: 80},   // from the gate; lit: how far its light falls, so how far its guns shoot and moods show; burn: from anywhere along the wall
  orderDelay: 1.2,       // a new order given during a wave takes this long to take effect

  power: {full: 100, burn: 6, siren: 5},   // the supply per wave, and what each uses per second

  wall: 100,             // a gate's wall when whole
  mend: 0.5,             // share of its damage every wall gets back after a wave
  crack: [0.66, 0.33],   // shares of the wall at which it is heard to crack
  guardTires: 2,         // what attacks a guarded wall gives up this many times sooner

  /* The people who fight in the city (README 4.10). out: how far from the square's middle they appear; body: share of a creature's
     size they keep off besides their reach; most: out at once; every: seconds until the next comes out; reach: how near they
     fight; damage and cut: per second, to an animal and to a vine (share of its length); hp against a creature's bite. */
  defender: {out: 6, body: 0.6, most: 4, every: 0.6, speed: 26, reach: 5, hp: 4, damage: 1.4, cut: 0.025},
  prowl: 8,              // how far off the square's middle an animal inside waits for them


  swarm: {hp: 2, speed: 16, drift: 11, damage: 1.9, bite: 1, fear: 1.6, anger: 0.012, r: 3.5},
  predator: {hp: 9, speed: 14, drift: 10, damage: 8, bite: 3, fear: 4, anger: 0.05, r: 7.5},
  /* grow: share of the way to the wall per second; heat: added at a gate that has been firing or burning all the time */
  vines: {grow: 0.05, heat: 0.03, damage: 5, bite: 1.5, anger: 0.05, calmReach: 0.7, inside: 1.09, fear: 4, start: 0.26, dies: 0.16, tough: 0.9, from: 200, wither: 0.3},
  heatUp: 0.35, heatFade: 0.35,   // how fast a gate that fires or burns heats up, and how fast one at rest cools, per second
  /* hp, speed, damage (to the wall per second), bite (to a defender per second), fear (seconds of siren it stands), anger (what
     needlessly killing one adds), dies: a vine cut back to this share of the way is dead, tough: so is one that has lost this much in all, regrown or not, inside: how far it pushes in through a broken wall, drift (a passer-by's speed), r (its size) */

  spawnR: 205,           // creatures come out of the jungle this far from the city's centre
  orbitR: 90,            // and go round the city at this distance
  hover: 48,             // a passer-by turns away this far from the gate
  patience: {passer: 7, attacker: 24, longest: 55},   // seconds near the gate before it loses interest; longest: after its arrival, unless it is inside the city
  leaveSpeed: 1.5,       // times its speed when it leaves
  wander: {stop: 0.95, pace: 1.3, near: 22},   // a passer-by's stops (share of its speed), their pace, and how near its turning point counts as there
  provokeR: 23,          // a passer-by this near a killed creature turns on the city

  anger: {start: 0.75, selfDefence: 0.0015, calm: 0.17, min: 0.05, max: 1},   // calm: how much a wave without needless killing lowers it
  attackers: {base: 0.05, anger: 0.85},   // share of attackers: base + anger * this

  /* adaptation, per trait: gain for each second its cause was used (all gates together), at most `most` a wave; below `unused`
     seconds in a wave it counts as unused and fades. What it adds up to (0 to `max`) is the share of the creatures with the trait. */
  adapt: {
    armoured: {gain: 0.012, most: 0.2, unused: 6, fade: 0.2},
    fireproof: {gain: 0.03, most: 0.15, unused: 3, fade: 0.2},
    deaf: {gain: 0.022, most: 0.15, unused: 4, fade: 0.2},
    max: 0.6,
  },

  /* One line per wave: groups of swarm animals, predators and vines, before anger multiplies and rounds them. sides: how many sides it may come from. */
  waves: [
    {swarms: 1, predators: 0.6, vines: 0.6, sides: 2},
    {swarms: 2, predators: 1, vines: 1, sides: 2},
    {swarms: 3, predators: 2, vines: 2, sides: 3},
    {swarms: 4, predators: 3, vines: 2, sides: 3},
    {swarms: 5, predators: 4, vines: 3, sides: 4},
    {swarms: 6, predators: 5, vines: 3, sides: 4},
  ],
  groupSize: 5,          // swarm animals in a group
  angerMore: 3.6,        // at full anger a wave has this many times more on top: killing everything loses by numbers
  stagger: 2.2,          // seconds between groups
  arrive: {inGroup: 0.22, predatorsFrom: 4, predators: 1.3, vines: 0.8},   // seconds between a group's animals; when the first predator comes; predators' and vines' spacing, in staggers

  drone: {count: 1, r: 104, turn: 0.3, speed: 70, hold: 9, loop: 15, loopTurn: 1.3, light: 60},   // its round's radius and pace, flight speed, how long it stays where sent, the small round it flies there, how far its light shows moods
};
