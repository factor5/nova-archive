/* Icebreaker: the themes that have a voice of their own, by their value in game.json's setting; the others play today.js until theirs is
   built (README 9.1). A voice is
     id      its theme's value
     room    its space, for the echo (kit.js, room); wet: how loud the echo is
     buzz    vibrations: ms, or [on, off, on, …]; beat(l) as the heart gets heavier, l 0 to 1
     make    a function for every sound in tuning.js's SOUND.loud, each returning its samples (kit.js). join and beat take how far they have
             grown, 0 to 1; run and arm take their seconds */
import {network} from './network.js';
import {foundry} from './foundry.js';
import {biomech} from './biomech.js';

export const VOICES = {network, foundry, biomech};
