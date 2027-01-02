/* Icebreaker: every player-facing word that is not in game.json (README 10.2). The simulation names things by keys and numbers
   (sim/index.js: LINES, NEWS, SPECIALS, ENDS); the scenes, the HTML grid card and the glue read their words here. */

/* Grid card lines, in our own words, from the approved plot moment 4 (README section 2); the simulation picks one by index. */
export const LINES = [
  "Something in the network is helping you. You don't know why.",
  'Your employer pays well and never shows a face.',
  'A door opens that should have been locked.',
  'Somewhere a machine is counting down too.',
  'The ICE is thicker here. Someone wants this kept apart.',
  "You get the feeling you're being steered.",
];

/* One line on the grid card for whatever is new on the next grid. */
export const NEWS = {
  lock: 'New: locked ICE. Press and hold to break it.',
  shard: 'New: a shard. Run your line through it to win an icebreaker.',
  black: 'New: black ICE. Never let your line touch it.',
  frost: 'New: frost. It spreads from a locked tile. Turn the tile it grows on to shake it off.',
};

/* Each special rule: its line on the grid card, and its name and words in How to play on its board (README 12.9). */
export const SPECIAL = {
  linked: {
    news: 'New: linked tiles. Two tiles with the same number turn together.',
    name: 'Linked tiles',
    help: 'Two tiles with the same number turn together. While one of them is locked, neither turns, so break the lock first.',
  },
  oneWay: {
    news: 'New: one-way tiles. Your line passes only the way the arrows point.',
    name: 'One-way tiles',
    help: 'Your line passes only the way the arrows point. If it comes from the other side, it stops there and the arrows turn orange. You lose nothing: turn the tile.',
  },
  dark: {
    news: 'New: dark tiles. Each opens when your line comes beside it, or when you turn it.',
    name: 'Dark tiles',
    help: 'A dark tile hides which way its line goes. It opens when your line comes beside it, or when you turn it once, and then it stays open. Black ICE, locks and shards are never hidden.',
  },
  crossing: {
    news: 'New: a crossing tile. Your line runs straight over it, and it can cross itself there.',
    name: 'Crossing tile',
    help: 'Two lanes cross here and never touch: your line can only run straight on, and it may use both lanes. The tile is screwed down, so it never turns, locks or freezes. Black ICE is never beside it.',
  },
  brittle: {
    news: 'New: brittle tiles. Each has three turns, one for every spike. Then it sets like stone, and a hold frees it.',
    name: 'Brittle tiles',
    help: 'A brittle tile can be turned three times, and every turn breaks off one of its spikes. Then it sets like stone. Press and hold to free it, for an icebreaker or 15 seconds like a lock, and it has three new turns. Frost never grows on it.',
  },
  twoCores: {
    news: 'New: two cores. Your line has to reach both at the same time.',
    name: 'Two cores',
    help: 'With two cores on the right, reaching one is not enough. It lights up, but the grid cracks only when your line reaches both at the same time. Split your line at a tile with three ends.',
  },
};

export const CARD = {
  title: 'CORE CRACKED',
  added: seconds => `+${seconds} s`,
  gained: count => count === 1 ? '+1 icebreaker' : `+${count} icebreakers`,
  tap: 'Tap to continue',
};

export const HUD = {
  clock: seconds => `${seconds} s`,
  grid: number => `GRID ${number}`,
  arming: 'BLACK ICE ARMING',
};

/* The game-over heading for each way a run ends; it picks the tip, so it must match a key of game.json's tips. */
export const ENDED = {
  time: 'Out of time: the poison',
  black: 'Burned by black ICE',
};

/* What the loading bar is called for a screen reader; it shows no words. */
export const LOADING = 'Loading';
