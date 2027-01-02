/* Wildward: what the town's own noise does to the animals (README section 33). From one wave on, a red wave runs out from the siren at
   each blast, and from a turret and an electric gate when they fire. Each creature that it reaches is angry for a while: it does more
   harm at a gate, and an angry herd pushes against one though nothing follows it. No Phaser and no page (DI-19); every number comes in
   as tune.anger (../tuning.js, CREATURES). */
import {reaches} from './tools.js';

/* world: see creatures.js; it has `feels`, whether there are red waves, and gets `waves`, those of this wave, [{x, y, reach, t}].
   map(): the land as it is now; all(): every creature that can grow angry. A creature has `angry`, the time until which it is that, and `roused`, since when. */
export function makeAnger(world, map, tune, all) {
  const own = tune.anger, is = c => c.angry > world.t;
  world.waves = [];
  return {
    is,
    /* How many times its usual harm it does to a gate. */
    harms: c => is(c) ? own.harms : 1,
    /* A red wave runs out from there. Gives the creatures that it reaches. */
    send({x, y}, reach = own?.reach) {
      if (!world.feels) return [];
      world.waves.push({x, y, reach, t: world.t});
      const reached = all().filter(c => !c.gone && reaches(map(), 'siren', {x, y}, c, reach));
      for (const c of reached) { if (!is(c)) c.roused = world.t; c.angry = world.t + own.lasts; }
      return reached;
    },
    /* What a creature shows. Before there are red waves, red means alarmed, whatever the reason; from then on fear and anger differ, and a Hunter that only hunts is calm. */
    shows(c) {
      if (is(c)) return 'angry';
      const back = c.state === 'driven' || c.state === 'leaving';
      if (!world.feels) return c.species === 'burrower' ? (back || c.state === 'gnawing' ? 'alarmed' : 'calm') : c.mood;
      const afraid = {burrower: back, hunter: c.startled > 0 || c.beaten}[c.species] ?? c.mood === 'alarmed';
      return afraid ? 'afraid' : 'calm';
    },
  };
}
