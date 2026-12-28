/* Icebreaker: the themes the player can choose from in Settings (README 11.4), by their value in game.json's setting. What a theme is:
   board.js. */
import {network} from './network/index.js';
import {foundry} from './foundry/index.js';
import {neon} from './neon/index.js';
import {glass} from './glass/index.js';
import {biomech} from './biomech/index.js';
import {synapse} from './synapse/index.js';
import {coolant} from './coolant/index.js';
import {plague} from './plague/index.js';
import {hollow} from './hollow/index.js';
import {station} from './station/index.js';

export const THEMES = {network, foundry, neon, glass, biomech, synapse, coolant, plague, hollow, station};
