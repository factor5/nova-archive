/* Black glass's dark tiles (README 12.12): a shutter of curved black blades over the rotor, with a thin cyan light round the hole in its middle. It opens
   from there: one picture for each of STEPS, as the blades slide over each other. */
import {TAU, clamp, col, frac, lampOn, makeMap, shade} from '../kit.js';

const BLADES = 9, OUTER = .456;   // the shutter's radius: it covers the rotor and its rim
export const STEPS = 9;           // from shut (0) to all but gone
const holeAt = step => .032 + (OUTER - .05) * step / STEPS;

const shutter = (hole, res) => (x, y, o) => {
  const r = Math.hypot(x, y), e = Math.max(r - OUTER, hole - r - (hole < .04 ? 1 : 0));   // shut, its hole is a black stud
  o.a = .5 - e * res;
  if (o.a <= 0) return;
  // each blade's edge runs off the hole's rim, and lies over the next blade
  const edge = frac((Math.atan2(y, x) - Math.acos(clamp(hole / Math.max(r, 1e-6), -1, 1)) + r * 2.2 + hole * 3) / TAU * BLADES), wide = edge * r * TAU / BLADES;
  o.h = .1 + .034 * (1 - edge); col(o, .016 + .02 * r, .024 + .034 * r, .03 + .04 * r, 1, .22);
  if (wide < .007) { o.h += .006; col(o, .1, .15, .17, 1, .2); }
  if (r > OUTER - .026) { o.h = .15 + .5 * Math.min(0, OUTER - .01 - r); col(o, .1, .13, .145, 1, .24); }
  if (r < hole) { o.h = .07; col(o, .006, .01, .012, 1, .3); }
  if (Math.abs(r - hole - .006) < .007) { o.h = .14; col(o, .02, .12, .15, 0, .2); lampOn(o, [70, 214, 245], .5); }
};

export const shutters = (res, env) => Array.from({length: STEPS}, (_, k) => function* (pics) {
  pics[`shutter:${k}`] = yield* shade(yield* makeMap(res, .94, .94, shutter(holeAt(k), res), {dirt: .1}), env);
});

/* The shutter over a tile that is `dark` so far, 1 shut to 0 open. */
export function putShutter(layer, x, y, dark) {
  layer.put(`shutter:${Math.min(STEPS - 1, Math.floor((1 - dark) * STEPS))}`, x, y, {a: clamp(dark * 5)});
}
