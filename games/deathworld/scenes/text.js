/* Deadly Zone: every word in the game itself (README section 3; the start screen's words are in game.json). Drafts, corrected at
   the first playtest. Nothing here may give away the secret before FINAL. */
export const ORDER = {kill: 'Kill', guard: 'Guard', burn: 'Burn', siren: 'Siren'};
export const GATE = ['Top gate', 'Right gate', 'Bottom gate', 'Left gate'];
export const REASON = {won: 'The city stands', lost: 'The city has fallen'};
export const UI = {
  people: 'People', power: 'Power', wave: n => `Wave ${n}`, of: n => ` of ${n}`, start: 'Start wave',
  light: 'Light', on: 'on', off: 'off', repair: 'Repair', next: 'Continue', last: 'the last light', getReady: 'Get ready', report: 'Report',
};
export const wall = (wall, full) => wall <= 0 ? 'wall broken' : wall >= full ? 'wall whole' : `wall ${Math.max(1, Math.round(wall / full * 100))}%`;

const TRAIT = {
  armoured: {grows: 'Creatures are growing armour.', stays: 'Most creatures still have armour.', fades: 'The armour is thinning.', gone: 'The armour is gone.'},
  fireproof: {grows: 'Vines are growing fireproof bark.', stays: 'Most vines are still fireproof.', fades: 'The fireproof bark is thinning.', gone: 'The fireproof bark is gone.'},
  deaf: {grows: 'Creatures are going deaf to the sirens.', stays: 'Most creatures are still deaf to the sirens.', fades: 'Fewer creatures are deaf.', gone: 'The creatures hear the sirens again.'},
};
/* The report between waves: losses, then what has adapted (README 4.8). */
export function report(r) {
  if (!r) return ['Marks at the edge show what is coming, and from where.'];
  const lost = r.lost === 0 ? 'Nobody was lost.' : r.lost === 1 ? 'One person was lost.' : `${r.lost} people were lost.`;
  return [lost, ...Object.entries(r.adapted).map(([t, how]) => TRAIT[t][how])];
}

/* The final report (README 4.9): the only place that names anger. */
export const FINAL = {
  title: 'Final report', chart: "The planet's anger, wave by wave", marks: 'Killed without need',
  people: n => n === 1 ? 'One person is alive.' : `${n} people are alive.`,
  line(history) {
    const n = history.reduce((a, h) => a + h.needless, 0);
    if (!n) return 'The planet was answering you all along. You killed nothing without need, and it began to let go.';
    return `The planet was answering you all along. ${n === 1 ? 'One creature was' : `${n} creatures were`} killed without need, and each turned more of it against the city.`;
  },
};
