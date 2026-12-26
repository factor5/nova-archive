/* Spice Run: every player-facing word the scenes, the vision card and the glue show (README 12.2). The simulation's events and
   state carry no words; they are worked out here. Help, tips and the intro are in game.json. */

/* Vision lines on the card between levels, in our own words, from the approved plot moments 2, 1, 5 and 4 (README sections 2 and 3).
   After level n the card shows LINES[(n-1) % 4]: one line per level for levels 1 to 4, then they come round again. */
export const LINES = [
  'The spice is thick here. For a moment you see the desert ahead as if you had already crossed it.',
  'Dawn. Somewhere behind the storm, the ones who betrayed you are still searching.',
  'In a vision you glimpse riders on the backs of the great worms.',
  'The desert people walk without rhythm. The sand carries no sound of them.',
];
export const lineAfter = level => LINES[(level - 1) % LINES.length];

/* What the card names as coming next, by the level about to start (levels-spec.md 2.3 and section 3); '' for a level with nothing new. */
export const NEWS = {
  2: 'Night falls',
  3: 'The worm dives',
  4: 'Night, and the worm dives while it hunts',
  5: 'The worm is faster now',
  6: 'A flask of water; the worm listens closer',
  7: 'Two worms now, and a device among the rocks',
  8: 'The storm comes in waves; rich spice glints far off',
  9: 'The spice opens your eyes; the worm searches longer',
  10: 'Climb onto the worm and ride',
};
export const newsFor = level => NEWS[level] || '';

/* The vision card. */
export const CARD = {
  cleared: level => `LEVEL ${level} CLEARED`,
  spice: n => `Spice: ${n}`,
  tap: 'Tap to continue',
};

/* The game-over heading for each way to die (sim DEATHS): it also picks the tip in game.json. */
export const DIED = {worm: 'Taken by the worm', storm: 'Lost in the storm'};

/* The game-over line (README 3 and 10.4): the level reached, the time played (without vision cards and pauses) and the near misses. */
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export const detail = (level, t, near) => `Reached level ${level} · ${clock(t)} · ${near} ${near === 1 ? 'near miss' : 'near misses'}`;
/* The run record above that line, a row of diamonds, in words. */
export const cleared = n => `Levels cleared in this run: ${n}`;

/* The HUD: the level's spice (top right, beside the level's number in its ring), and under the noise meter what the worm is doing. */
export const spiceCount = (got, target) => `${got}/${target}`;
export const STATUS = {
  riding: 'Riding the worm',
  rideEnding: 'The worm is about to dive',
  stuck: 'The worm is stuck in the water',
  device: 'The worms go for the device',
  loud: 'NOISE: LOUD, the worm hears you',
  searching: 'Worm searching where it heard you',
  under: 'The worm is under the sand',
  quiet: 'noise',
};

/* The buttons' labels (levels-spec.md 2.11 and 2.13), by button id; each shows only the first time its button appears in a run. */
export const BUTTONS = {water: 'Pour', device: 'Plant', ride: 'Ride', dismount: 'Dismount'};
// the Start at level stepper's arrows in Settings (startrow.js): their accessible names
export const STEPPER = {prev: 'Previous level', next: 'Next level'};
