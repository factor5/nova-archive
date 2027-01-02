/* Wildward: the words in the game itself (the start screen's are in game.json), and for each the spot on the map its picture
   in the key is cut from. The spots follow the map's own data, so the key stays right when the map changes. One with `show` has
   its picture painted over that spot (creatures.js, portrait). */
import {MAP} from '../sim/map.js';

const {nodes, fords, forest, meadow, rock, soil} = MAP;
const path = {x: nodes.h.x, y: nodes.h.y};
const off = ({x, y}, dx, dy) => ({x: x + dx, y: y + dy});
export const KEY = [
  {id: 'grazers', label: 'Grazers', show: 'grazers', ...path},
  {id: 'hunter', label: 'Hunter', show: 'hunter', ...path},
  {id: 'guardian', label: 'Guardian', show: 'guardian', ...path},
  {id: 'burrower', label: 'Burrower', show: 'burrower', ...path},
  {id: 'giant', label: 'Giant', show: 'giant', ...path},
  {id: 'sam', label: 'Sam', show: 'sam', ...path},
  {id: 'goal', label: 'Its goal', show: 'goal', ...path},
  {id: 'calm', label: 'Calm', show: 'calm', ...path},
  {id: 'alarmed', label: 'Alarmed', show: 'alarmed', ...path},
  {id: 'afraid', label: 'Afraid', show: 'afraid', ...path},
  {id: 'angry', label: 'Angry', show: 'angry', ...path},
  {id: 'in', label: 'Way in', ...off(nodes.north, 0, 17)},
  {id: 'out', label: 'Way out', ...off(nodes.southeast, -17, -10)},
  {id: 'gate', label: 'Town gate', ...off(nodes.northGate, 0, 0)},
  {id: 'deadEnd', label: 'Dead end', ...off(nodes.hollow, 0, 0)},
  {id: 'bridge', label: 'Bridge', ...off(fords[1], 0, 0)},
  {id: 'meadow', label: 'Meadow', ...off(meadow[0], 18, 12)},
  {id: 'forest', label: 'Forest', ...off(forest[3], 0, 0)},
  {id: 'rock', label: 'Rock', ...off(rock[2], 0, 0)},
  {id: 'soil', label: 'Soft soil', x: soil.line[1][0] + 28, y: soil.line[1][1] - 3},
];

/* ---------------------------------------------------------------- waves */
/* What is new in each of the first waves (README sections 20 and 24): the hint behind the button on its diary page (diary.js), each
   line with its picture (howto.js); null for a wave with nothing new. The title is also the button. */
export const HINTS = [
  {title: 'How do the lights work?', lines: [
    ['grazers', 'Grazers want meadows, and they come to your light.'],
    ['hunter', 'A Hunter follows the Grazers it sees. If it sees none, it goes for the town.'],
    ['light', 'Your two lights. Keep a herd where the Hunter will find it before it finds the town.']]},
  {title: 'How does the siren work?', lines: [
    ['siren', 'Put it on a junction, and tap it during the wave. Hunters run from it and let go of a gate. Grazers panic.']]},
  {title: 'What if a Hunter finds no herd?', lines: [
    ['follow', 'This time a Hunter may find no herd and go for the town. When it attacks a gate, drag the siren next to that gate and tap it.']]},
  {title: 'What is a second group?', lines: [
    ['later', 'More creatures come while the first are still here. Save a blast of the siren for them. You get one more move when they come.']]},
  {title: 'How does the barricade work?', lines: [
    ['barricade', 'Put it on a bridge or at the mouth of a dead end, and tap it during the wave. It closes for a while, then it opens again. You get it back two waves later.'],
    ['hunter', 'Herds and Hunters that come to it look for another way.'],
    ['deadEnd', 'A light may stand in a dead end. Once the herd is inside, close the barricade behind it.']]},
  {title: 'What lives by the middle bridge?', lines: [
    ['guardian', 'A Guardian. It chases off the first Hunter that comes into its place, so you can lead one there.'],
    ['hurt', 'The fight hurts it. The next Hunter drives it aside, and it needs one quiet wave to recover.'],
    ['rage', 'Light on its place makes it growl: switch the light off in time. The siren enrages it at once, and then it goes for the nearest animal or gate.']]},
  {title: 'How does the trap work?', lines: [
    ['trap', 'Put it on a junction. It closes by itself on the first animal that steps in, and holds it until the wave is over. Used, it comes back two waves later.'],
    ['cry', 'Of a herd it takes one Grazer. Its cries draw the Hunters nearby: they sniff at the trap for a while, and then go on.']]},
  {title: 'What can I do with two sirens?', lines: [
    ['sirens', 'Each has its own three blasts. Put one near each gate, and you need no move to save it.'],
    ['siren', 'Or send a Hunter back and forth: each siren drives it away from where it stands.']]},
  {title: 'What is under the soft soil?', lines: [
    ['burrower', 'Burrowers, great worms. They dig to the gate and weaken it from below. Nobody is lost to them, but Hunters walk in through a broken gate.'],
    ['turnsBack', 'Only the siren reaches them. The first blast that one hears drives it back for a while, the second sends it away.']]},
  {title: 'What are the red waves?', lines: [
    ['redWave', 'They run out from your siren at each blast, and from the turret and the electric gate. The animals they reach are angry for a while: they glow red. Yellow is only fear.'],
    ['angry', 'An angry animal does far more harm at a gate. An angry herd pushes against it though nothing follows, and can break it alone.'],
    ['siren', 'The siren still turns them round. Sound it late, when the gate needs it, and not at every animal you see.']]},
  null,
  {title: 'What is coming?', lines: [
    ['shadow', 'Something very big. It comes down the trail behind the third group, and everything runs from it.'],
    ['siren', 'No tool stops it. A siren makes it angry, and then it walks faster.'],
    ['gate', 'Hold out as long as you can. When a gate breaks, look at the large button.']]},
];
/* Where each way in's label stands on the map, upright and on its side: the point of the map at the corner of the label that is
   nearest to the way in, and how much of its width and height the label lies to the left of and above that point. */
export const LABEL = {
  north: {upright: [142, 3, 0, 0], turned: [104, 3, 0, 0]},
  west: {upright: [3, 194, 0, 1], turned: [3, 196, 1, 1]},
  east: {upright: [357, 102, 1, 0], turned: [357, 102, 0, 0]},
  soil: {upright: [357, 296, 1, 1], turned: [357, 300, 0, 0]},
};
const listed = all => all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;
const herd = n => `herd of ${n}`, many = (n, one, more) => n === 1 ? one : `${n} ${more}`;
const upper = s => s[0].toUpperCase() + s.slice(1);

/* A wave, or what is still to come of one of its groups, by way in: [{from, herds: [heads, …], hunters, burrowers, giant: whether it is among them}]. */
export const comingBy = wave => Object.keys(LABEL).map(from => {
  const here = wave.filter(c => c.from === from);
  return {from, herds: here.filter(c => c.species === 'grazers').map(c => c.count), hunters: here.filter(c => c.species === 'hunter').length, burrowers: here.filter(c => c.species === 'burrower').length, giant: here.some(c => c.species === 'giant')};
}).filter(w => w.herds.length || w.hunters || w.burrowers || w.giant);
/* One way in's label in words, for a screen reader. */
export const coming = ({herds, hunters, burrowers, giant}) => upper(listed([...herds.map(herd), ...hunters ? [many(hunters, 'a Hunter', 'Hunters')] : [], ...burrowers ? [many(burrowers, 'a Burrower', 'Burrowers')] : [], ...giant ? ['something very big'] : []]));
/* Of the wave after it only what there is most of. */
export function hint(wave) {
  const hunters = wave.filter(c => c.species === 'hunter').length, herds = wave.filter(c => c.species === 'grazers').length, most = Math.max(hunters, herds);
  const [one, more] = hunters >= herds ? ['a Hunter', 'Hunters'] : ['a herd', 'herds'];
  return most === 1 ? one : `${most > 2 ? 'many' : 'a few'} ${more}`;
}
/* A later group of the wave (README section 22): before it comes, and when it has. */
export const SOON = 'More are coming!', MORE = 'The next group is here, and brings one more move.';
export const people = n => many(n, 'one person', 'people');
/* Creatures by their species, in words. */
function listing(all) {
  const [herds, hunters, burrowers, giant] = ['grazers', 'hunter', 'burrower', 'giant'].map(species => all.filter(s => s === species).length);
  return listed([...herds ? [many(herds, 'a herd', 'herds')] : [], ...hunters ? [many(hunters, 'a Hunter', 'Hunters')] : [], ...burrowers ? [many(burrowers, 'a Burrower', 'Burrowers')] : [], ...giant ? ['the giant'] : []]) || 'nothing';
}
/* The turn (README section 34): its button, the line under the map while that is there, and the one after it. */
export const TURN = {button: 'Put the weapons down', offered: 'The gate is broken. Sam looks up at you.', quiet: 'It is quiet.'};
/* What happened just now, for the line under the map; null for what needs no words. */
export function news({what, took, inside, tool, who: reached}, record) {
  if (what === 'closed') return inside ? `The dead end is closed, with ${listing(inside)} inside.` : 'The bridge is closed. What comes to it looks for another way.';
  if (what === 'opened') return 'The barricade has opened again.';
  if (what === 'roused') return `The red wave made ${listing(reached)} angry.`;
  if (what === 'giant') return 'The ground shakes. Something very big is on the trail.';
  if (what === 'crushed') return `The giant walked over the ${tool}.`;
  if (what === 'runs') return 'The Guardian runs from the giant.';
  if (what === 'growl') return 'The Guardian growls at the light. Switch it off!';
  if (what === 'enraged') return 'The Guardian is enraged!';
  if (what === 'beat') return 'The Guardian chased off a Hunter, and is hurt.';
  if (what === 'aside') return 'A Hunter drove the hurt Guardian aside.';
  if (what === 'hit') return 'The turret hit the Guardian, and it goes home.';
  if (what === 'digs') return 'A Burrower digs under the soft soil.';
  if (what === 'gnaws') return 'A Burrower digs at the gate. Sound the siren!';
  if (what === 'driven') return 'The Burrower turns back, but it will try again.';
  if (what === 'gives up') return 'The Burrower gives up and leaves.';
  const who = {hunter: 'A Hunter', guardian: 'The Guardian', burrower: 'A Burrower', giant: 'The giant'}[record.species] ?? 'A panicked herd';
  if (what === 'bows') return null;
  if (what === 'catch') return 'A Hunter caught a Grazer.';
  if (what === 'trapped' && record.species === 'guardian') return 'The Guardian is in the trap until the wave is over.';
  if (what === 'trapped') return record.species === 'hunter' ? 'A Hunter is in the trap. It goes free when the wave is over.' : 'A Grazer is in the trap. Its cries draw the Hunters nearby.';
  if (what === 'shot') return record.species === 'hunter' ? 'The turret shot a Hunter.' : 'The turret shot a Grazer.';
  if (what === 'shock') return `The electric gate threw back ${{hunter: 'a Hunter', guardian: 'the Guardian'}[record.species] ?? 'a herd'}.`;
  if (what === 'broke') return `${who} broke a gate!`;
  if (what === 'town') return `${who} got into the town: ${people(took)} lost.`;
  return null;
}
/* One line of the report for each creature: {species, who, heads, did}; heads is null for all but a herd. */
export function deeds(r) {
  if (r.species === 'giant') return {species: 'giant', who: 'Giant', heads: null, did: `${upper(listed([...r.broke.length ? ['broke a gate'] : r.took ? ['leaned on a broken gate'] : [], ...r.end === 'out' ? ['went back up the valley'] : []]))}${r.took ? `, ${people(r.took)} lost` : ''}`};
  const did = [], guardian = r.species === 'guardian', burrower = r.species === 'burrower', single = r.species !== 'grazers', gates = Object.keys(r.hurt).filter(g => !r.broke.includes(g)), some = n => n === 1 ? 'a gate' : 'both gates';
  if (single && r.caught) did.push('caught a Grazer');
  if (!single && r.caught) did.push(r.end === 'caught' && !r.trapped ? 'all caught' : `lost ${r.caught} to Hunters`);
  if (!single && r.shot) did.push(r.end === 'shot' && !r.caught && !r.trapped ? 'all shot' : `lost ${r.shot} to the turret`);
  if (r.trapped) did.push(r.count === 1 || single ? 'was held in the trap' : 'lost 1 to the trap');
  if (r.beat) did.push('chased off a Hunter');
  if (r.beaten) did.push('met the Guardian');
  if (r.drove) did.push('drove the Guardian aside');
  if (gates.length) did.push(`${burrower ? 'weakened' : single ? 'attacked' : 'pushed against'} ${some(gates.length)}`);
  if (r.shocked) did.push('got a shock');
  if (r.broke.length) did.push(`broke ${some(r.broke.length)}`);
  if (single && r.shot) did.push(guardian ? 'was hit by the turret' : 'was shot');
  if (guardian && r.took) did.push(`${people(r.took)} lost`);
  if (r.end === 'town') did.push(`got in, ${people(r.took)} lost`);
  if (r.driven) did.push(r.driven > 1 ? 'was sent away by the siren' : 'turned back once');
  if (r.end === 'out') did.push(did.length ? 'left' : burrower ? 'passed under the town' : single ? 'left hungry' : 'left unharmed');
  return {species: r.species, who: guardian ? 'Guardian' : burrower ? 'Burrower' : single ? 'Hunter' : upper(herd(r.count)), heads: single ? null : r.count, did: upper(listed(did))};
}
