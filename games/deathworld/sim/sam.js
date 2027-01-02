/* Wildward: what Sam saw in a wave, which decides what he says after it (README section 33): the first of these that happened. A
   turret shot a Grazer or a Hunter; an animal heard the siren; a Grazer cried in the trap; the Guardian was enraged; a herd rested at a light and left; or they only passed. */
export const SEEN = ['shot', 'siren', 'cries', 'raged', 'rested', 'passed'];
export const seen = happened => SEEN.find(what => happened[what]) ?? 'passed';
