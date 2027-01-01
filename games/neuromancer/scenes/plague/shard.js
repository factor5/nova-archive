/* Plague's shard: a strand of clean genes, wound. A part (kit.js, makeMap) for shardPictures. */
import {col, soft, swell} from '../kit.js';
import {aslant, cover, field, glowIn} from '../shard.js';

const PALE = [200, 165, 255], LONG = .235, THICK = .026, WIND = 21, SWING = .082, RUNGS = .0374;
export function shard(px, py, o) {
  const [y, x] = aslant(px, py), a = x * WIND, at = SWING * Math.sin(a), lean = Math.hypot(1, SWING * WIND * Math.cos(a));
  const one = Math.abs(y - at) / lean, two = Math.abs(y + at) / lean, rung = Math.max(Math.abs(field(x, RUNGS)) - .0085, Math.abs(y) - Math.abs(at));
  if (!cover(o, Math.max(Math.min(one - THICK, two - THICK, rung), Math.abs(x) - LONG))) return;
  o.h = .06;
  if (rung < 0) { o.h = .07 + swell(rung, .008, .012); col(o, .3, .22, .5, .1, .25); glowIn(o, PALE, y * at > 0 ? .75 : .45); }
  const thread = (d, base, l) => {   // d from its middle, l how light it is: the one behind is darker
    const h = base + 1.3 * Math.sqrt(Math.max(0, THICK * THICK - d * d));
    if (d < THICK && h > o.h) { o.h = h; col(o, .55 * l, .42 * l, .75 * l, .1, .2); glowIn(o, PALE, l * (.32 + .5 * soft(d, .012))); }
  };
  const front = Math.cos(a) > 0;
  thread(front ? two : one, .055, .55); thread(front ? one : two, .115, 1);
}
