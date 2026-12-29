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
