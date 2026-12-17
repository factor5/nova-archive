/* The Weight of the Living: tuning values (README section 7). First guesses, checked by the author's playtests and the balance
   script, never by tests: a test reads what it needs from here and never states one of these numbers. */
export default {
  days: 8,                 // the net opens after this day's dusk
  hours: 8,                // the historian's hours a day; everything is counted in half-hours
  road: {near: 0.5, far: 1},   // hours to walk one road

  // hours for each action (README 4.5); lifting a quarantine and giving work orders are free
  cost: {examine: 1, tend: 2, move: 1, bury: 2, deliver: 1, quarantine: 1, cancelMass: 1},

  orders: {withHugh: 2, without: 1},   // work orders a day
  massDay: 7,              // the one service

  exposure: {perContact: 1, hungry: 2},   // exposure each contact adds (Hungry or Starving households: the second number)
  threshold: [1, 3],       // each villager's hidden threshold, inclusive, set by the seed
  clearAfter: 2,           // dusks with no contact before exposure (and its mark) clears
  incubating: 2,           // dusks Incubating before the villager falls Sick
  untended: 2,             // untended dusks before a Sick villager turns Critical

  start: {sick: 1, incubating: [1, 2]},   // starting cases: shown Sick, and hidden Incubating (inclusive range)

  // adults and children per household (README 4.1), a fixed first guess, not seeded
  households: {
    manor: [2, 2], farm: [2, 2], bakery: [2, 1], grave: [2, 0], church: [1, 0], east: [2, 2], west: [2, 1], brook: [2, 1],
  },

  granary: 72,             // rations at the start; one ration feeds one villager for a day
  farmGrain: 18,           // rations the Farm adds each dusk while Walter works
  withoutJoan: 0.5,        // the share of a day's rations a household gets while Joan cannot bake
  medicine: 10,            // doses at the start; one Tend uses one
  chest: 4,                // doses in the steward's chest

  coop: {
    start: 6, max: 10,
    quarantine: -2, cancelMass: -3, takeChest: -3, osricIdle: -1, starving: -1, neglect: -1,
    deliverHungry: 1, recovered: 1,
  },
  willingness: [2, 6],     // each household's hidden bar, inclusive, set by the seed

  burials: 2,              // bodies Edwin buries each dusk
  fleeAt: 1,               // at this cooperation or less, one household flees each dusk

  // sound levels (0 to 1) and timing for sounds.js (README 10); the rules never read these
  sound: {
    wind: 0.05, windNight: 0.09, fire: 0.05, crow: 0.06, crowEvery: 9,   // crowEvery: seconds between caws, on average
    step: 0.05, thud: 0.09, knock: 0.1, bell: 0.16, swell: 0.05, drone: 0.05, vibrate: 140,
  },
  // the panel's action icons (README 5.1): how long an icon is held before it shows its name and cost instead of acting, and how
  // long the name stays (ms); the rules never read these
  panel: {hold: 450, tip: 1600},
};
