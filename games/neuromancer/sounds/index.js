/* Icebreaker: every theme's voice, by the theme's value in game.json's setting (README 9.1, 9.2). A voice is
     id      its theme's value
     room    its space, for the echo (kit.js, room); wet: how loud the echo is
     buzz    vibrations: ms, or [on, off, on, …]; beat(l) as the heart gets heavier, l 0 to 1
     make    a function for every sound in tuning.js's SOUND.loud, each returning its samples (kit.js). join and beat take how far they have
             grown, 0 to 1; run and arm take their seconds; shard is caught PULL seconds in (kit.js) */
import {network} from './network.js';
import {foundry} from './foundry.js';
import {neon} from './neon.js';
import {glass} from './glass.js';
import {biomech} from './biomech.js';
import {synapse} from './synapse.js';
import {coolant} from './coolant.js';
import {plague} from './plague.js';
import {hollow} from './hollow.js';
import {station} from './station.js';

export const VOICES = {network, foundry, neon, glass, biomech, synapse, coolant, plague, hollow, station};
