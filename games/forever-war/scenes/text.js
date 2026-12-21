/* Long Tour: every player-facing word in the game (README 3 and 10.2). The simulation names things by keys and numbers
   (sim/index.js: LINES, TRAITS, KINDS, OTHER_KILLERS, UPGRADES); the scenes and the HTML card read their words here.
   The start screen's text (intro, how to play, tips) is in game.json: a killed() heading must match a tip's key there. */

/* Jump card lines, in our own words, from the approved plot moments 2 to 4 (README section 2); the simulation picks one by index. */
export const LINES = [
  'Your squad no longer speaks your language.',
  'You were promoted. Nobody older is left alive.',
  'The letters waiting for you are from people long dead.',
  'The new recruits were born after you shipped out.',
  'Home has changed past recognising.',
  'Your rifle is a museum piece now.',
  'The enemy has had decades to study you.',
  'Everyone you trained with is history.',
];

/* One intel line on the jump card for each enemy trait the jump unlocked. */
export const INTEL = {
  fast: 'Intel: the enemy is faster now.',
  shielded: 'Intel: their troops carry shields. Two hits each.',
  ranged: 'Intel: they shoot back now.',
  splitter: 'Intel: some of them split in two when hit.',
};

/* The upgrade cards. */
export const UPGRADE = {
  fire: {name: 'Fire rate', desc: 'Fire and swing faster'},
  damage: {name: 'Damage', desc: '+1 damage per hit'},
  speed: {name: 'Move speed', desc: 'Move 15% faster'},
  armour: {name: 'Armour', desc: '+1 armour point'},
  pierce: {name: 'Piercing', desc: 'Shots pass through one more'},
  spread: {name: 'Spread', desc: 'One more shot, longer blade'},
};

/* Game over: one way of losing; the heading names what killed you (an enemy kind or a strike) and picks the tip (game.json
   tips). In a stasis field anything that kills you has "cut down" you. */
export const KILLED = {
  basic: 'Killed in action: overrun',
  fast: 'Killed in action: run down',
  shielded: 'Killed in action: shields held',
  ranged: 'Killed in action: shot down',
  splitter: 'Killed in action: swarmed',
  piece: 'Killed in action: swarmed',
  strike: 'Killed in action: caught in a strike',
  stasis: 'Killed in action: cut down',
};
export const killed = (by, stasis) => KILLED[stasis ? 'stasis' : by];

/* The HUD and the tour banner, drawn in the canvas. */
export const HUD = {
  tour: (n, secondsLeft) => 'TOUR ' + n + (secondsLeft == null ? '' : '   ' + secondsLeft + ' s'),
  blade: 'STASIS: BLADE',
  banner: (n, ship) => 'TOUR ' + n + (n === 1 ? ' · ' + ship.toUpperCase() : ''),   // tour 1 names the ship (README 4.10): its key in capitals
  stasisBanner: 'STASIS FIELD\nGuns are dead. Blades only.',
};

/* The frame's instruments (README 4.13, frame.js): the armour lamps, the years counter and the tech-gap gauge in the strip. */
export const FRAME = {
  years: ['Years', 'at home'],   // the counter's label, on two lines
  you: 'You', foe: 'Foe',
  lamps: (armour, max) => 'Armour ' + armour + ' of ' + max,
  counter: n => n + ' years at home',
  gauge: (you, foe) => 'Tech gap: you ' + you + ', foe ' + foe,
};

/* The jump card and the upgrade choice (HTML in the engine's layer). */
export const CARD = {
  title: 'COLLAPSAR JUMP',
  years: n => '+' + n + ' years at home',
  total: n => 'Total: ' + n + ' years',
  pick: 'Pick an upgrade',
};

/* Travel (README 4.9): one line at random while the ship travels to the next tour's system (the system names it by index). */
export const TRAVEL = [
  'Decelerating from the collapsar.',
  'Months of ship\'s time to the system.',
  'Braking at nine-tenths of light.',
  'Home grows older while we brake.',
  'A dot ahead becomes a sun.',
  'Ship\'s clock: weeks. Home\'s clock: years.',
  'Coasting in on the last of the burn.',
  'Every metre of braking costs them a season.',
];
