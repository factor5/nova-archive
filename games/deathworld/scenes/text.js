/* Deadly Zone: the words in the game itself (the start screen's are in game.json), and for each the spot on the map its picture
   in the key is cut from. The spots follow the map's own data, so the key stays right when the map changes. One with `show` has
   its picture painted over that spot (creatures.js, portrait). */
import {MAP} from '../sim/map.js';

const {nodes, fords, forest, meadow, rock, soil} = MAP;
const path = {x: nodes.h.x, y: nodes.h.y};
const off = ({x, y}, dx, dy) => ({x: x + dx, y: y + dy});
export const KEY = [
  {id: 'grazers', label: 'Grazers', show: 'grazers', ...path},
  {id: 'hunter', label: 'Hunter', show: 'hunter', ...path},
  {id: 'goal', label: 'Its goal', show: 'goal', ...path},
  {id: 'calm', label: 'Calm', show: 'calm', ...path},
  {id: 'alarmed', label: 'Alarmed', show: 'alarmed', ...path},
  {id: 'in', label: 'Way in', ...off(nodes.north, 0, 17)},
  {id: 'out', label: 'Way out', ...off(nodes.southeast, -17, -10)},
  {id: 'gate', label: 'Town gate', ...off(nodes.northGate, 0, 0)},
  {id: 'deadEnd', label: 'Dead end', ...off(nodes.hollow, 0, 0)},
  {id: 'ford', label: 'Ford', ...off(fords[1], 0, 0)},
  {id: 'meadow', label: 'Meadow', ...off(meadow[0], 18, 12)},
  {id: 'forest', label: 'Forest', ...off(forest[3], 0, 0)},
  {id: 'rock', label: 'Rock', ...off(rock[2], 0, 0)},
  {id: 'soil', label: 'Soft soil', x: soil.line[1][0] + 28, y: soil.line[1][1] - 3},
];

/* ---------------------------------------------------------------- waves */
/* The names of the ways in stand on the map before each wave, so they hold however the phone is held. */
export const FROM = {north: 'North', west: 'West', east: 'East'};
export const GATE = {northGate: 'north gate', westGate: 'west gate'};
/* Where each way in's label stands on the map, upright and on its side: the point of the map at the corner of the label that is
   nearest to the way in, and how much of its width and height the label lies to the left of and above that point. */
export const LABEL = {
  north: {upright: [142, 3, 0, 0], turned: [104, 3, 0, 0]},
  west: {upright: [3, 194, 0, 1], turned: [3, 230, 0, 1]},
  east: {upright: [357, 102, 1, 0], turned: [357, 102, 0, 0]},
};
const listed = all => all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;
const herd = n => `herd of ${n}`, many = (n, one, more) => n === 1 ? one : `${n} ${more}`;
const upper = s => s[0].toUpperCase() + s.slice(1);

/* The next wave in full, by way in: [{from, herds: [heads, …], hunters}]. */
export const comingBy = wave => Object.keys(FROM).map(from => {
  const here = wave.filter(c => c.from === from);
  return {from, herds: here.filter(c => c.species === 'grazers').map(c => c.count), hunters: here.filter(c => c.species === 'hunter').length};
}).filter(w => w.herds.length || w.hunters);
export const coming = wave => comingBy(wave).map(({from, herds, hunters}) => `<b>${FROM[from]}:</b> ${listed([...herds.map(herd), ...hunters ? [many(hunters, 'a Hunter', 'Hunters')] : []])}.`).join(' ');
/* Of the wave after it only what there is most of, and where most of those come from. */
export function hint(wave) {
  const hunters = wave.filter(c => c.species === 'hunter'), herds = wave.filter(c => c.species === 'grazers'), most = hunters.length >= herds.length ? hunters : herds;
  const count = from => most.filter(c => c.from === from).length, top = Math.max(...Object.keys(FROM).map(count)), from = Object.keys(FROM).filter(f => count(f) === top);
  const kind = most === hunters ? ['a Hunter', 'Hunters'] : ['a herd', 'herds'];
  return `${most.length === 1 ? kind[0] : `${most.length > 2 ? 'many' : 'a few'} ${kind[1]}`}, ${most.length === top * from.length ? '' : 'mostly '}from the ${listed(from)}`;
}
const people = n => many(n, 'one person', 'people');
/* What happened just now, for the line under the map; null for what needs no words. */
export function news({what, gate, took}, record) {
  const who = record.species === 'hunter' ? 'A Hunter' : 'A panicked herd';
  if (what === 'catch') return 'A Hunter caught a Grazer.';
  if (what === 'broke') return `${who} broke the ${GATE[gate]}!`;
  if (what === 'town') return `${who} got into the town: ${people(took)} lost.`;
  return null;
}
/* One line of the report for each creature: [who, what it did]. */
export function deeds(r) {
  const did = [], gates = Object.keys(r.hurt).filter(g => !r.broke.includes(g));
  if (r.species === 'hunter' && r.caught) did.push('caught a Grazer');
  if (r.species === 'grazers' && r.caught) did.push(r.end === 'caught' ? 'all caught' : `lost ${r.caught} to Hunters`);
  if (gates.length) did.push(`${r.species === 'hunter' ? 'attacked' : 'pushed against'} the ${listed(gates.map(g => GATE[g]))}`);
  if (r.broke.length) did.push(`broke the ${listed(r.broke.map(g => GATE[g]))}`);
  if (r.end === 'town') did.push(`got in, ${people(r.took)} lost`);
  if (r.end === 'out') did.push(did.length ? 'left' : r.species === 'hunter' ? 'left hungry' : 'left unharmed');
  return [`${r.species === 'hunter' ? 'Hunter' : upper(herd(r.count))} from the ${r.from}`, listed(did)];
}
