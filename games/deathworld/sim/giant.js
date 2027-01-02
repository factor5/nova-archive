/* Wildward: the giant (README section 34). It walks from a way in over the map to a gate, along the route in map.js (`giant`), and nothing
   stops it: it breaks a closed barricade and a trap in its way, and everything that walks runs from it. At the gate it pushes once, which
   breaks that, and then people are lost steadily. Once the town is quiet (peace.js) it harms nobody: it bows at the gate and goes back the
   way it came. Nothing is random. No Phaser and no page (DI-19); every number comes in as tune.giant (../tuning.js, CREATURES). */

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* world, ways, map, tune: see creatures.js. does: {happened(creature, what, more), crush(what): 'barricade' or 'trap', tick}. The giant is {id, species, x, y, was, path, s,
   state: 'walking' | 'pushing' | 'standing' in the broken gate | 'bowing' | 'returning', gate, angry, roused: see anger.js, busy: seconds left of a push or a bow, record, gone}. */
export function makeGiant(world, ways, map, tune, id, {happened, crush, tick}) {
  const own = tune.giant, {way} = map.giant, gate = way.at(-1);
  const legs = way.slice(1).flatMap((to, i) => ways.route(ways.ofNode(way[i]), ways.ofNode(to)));
  const parts = [];   // the whole walk: {leg, at: how far along it each leg begins}
  let long = 0;
  for (const leg of legs) { parts.push({leg, at: long}); long += Math.abs(leg.to - leg.from); }
  const stop = long - own.before;   // its head is at the gate then
  const first = ways.point({path: legs[0].path, s: legs[0].from}), next = ways.point({path: legs[0].path, s: legs[0].from + Math.sign(legs[0].to - legs[0].from)}), d = dist(first, next);
  /* Where it is after `far` of its walk; less than 0 is still outside the map. */
  function at(far) {
    const {leg, at} = parts.findLast(p => p.at <= Math.max(0, far)), place = {path: leg.path, s: leg.from + Math.sign(leg.to - leg.from) * Math.max(0, far - at)};
    return far < 0 ? {...place, x: first.x + (next.x - first.x) / d * far, y: first.y + (next.y - first.y) / d * far} : {...place, ...ways.point(place)};
  }
  const g = {id, species: 'giant', far: -own.before, ...at(-own.before), state: 'walking', gate, angry: 0, busy: 0, record: world.records[id]};
  g.was = {x: g.x, y: g.y};

  function walk(speed) {
    g.far = Math.max(-own.before, Math.min(stop, g.far + speed * tick));
    Object.assign(g, at(g.far));
    if (world.peace) return;   // it breaks nothing any more
    if (world.shut && world.closed() && dist(ways.point(world.shut), g) < own.wide) crush('barricade');
    if (world.trap && dist(map.nodes[world.trap.node], g) < own.wide) crush('trap');
  }
  return Object.assign(g, {
    /* The line of its walk from here on, for drawing. */
    ahead: (to, n = 24) => Array.from({length: n + 1}, (_, i) => at(g.far + (to - g.far) * i / n)),
    stop,
    scares: (c, known) => !world.peace && dist(c, g) < own.fears * (known ? tune.keep : 1),
    step() {
      g.was = {x: g.x, y: g.y};
      const quiet = !!world.peace;
      if (quiet) g.angry = 0;
      if (g.state === 'returning') { walk(-own.goes); if (g.far <= -own.before) g.gone = true; return; }
      if (g.state === 'bowing') { if (!(g.busy = Math.max(0, g.busy - tick))) g.state = 'returning'; return; }
      if (quiet && g.far >= stop) { g.state = 'bowing'; g.busy = own.bows; happened(g, 'bows'); return; }
      if (g.state === 'walking') {
        walk(quiet ? own.goes : g.angry > world.t ? own.run : own.walk);
        if (g.far >= stop && !quiet) { g.state = 'pushing'; g.busy = own.pushes; }
        return;
      }
      if ((g.busy = Math.max(0, g.busy - tick))) return;
      if (g.state === 'pushing') {
        const broken = world.gates[gate];
        if (broken.strength > 0) { Object.assign(broken, {strength: 0, hit: world.t}); g.record.broke.push(gate); happened(g, 'broke', {gate}); }
        g.state = 'standing';
      } else g.record.took++;
      g.busy = own.every;
    },
  });
}
