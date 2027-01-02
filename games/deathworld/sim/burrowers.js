/* Wildward: the Burrowers (README section 32). Each digs along the soft soil of the map, from its first point to its last, and stops for a
   while under the gate on its way to dig that away. Only the siren reaches it: the first blast drives it back for a while, the second
   for good. They walk on no path, so they are not among the creatures (creatures.js). Nothing is random. No Phaser and no page
   (DI-19); every number comes in as tune.burrower (../tuning.js, CREATURES). */
import {reaches} from './tools.js';
import {smooth} from './map.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* does: what it does to others, and tells: {happened(creature, what, more), damage(creature, gate, most, below), harms(creature) -> how many times its usual harm it does, calmed(creature) -> whether the calm wave has reached it (peace.js), tick}. A Burrower is {id, species, s: how far along
   the soft soil, x, y, was, state: 'digging' | 'gnawing' at the gate | 'driven' back | 'leaving' the way it came, gnaws: seconds left at the gate,
   back: seconds left of being driven back, record, gone}. */
export function makeBurrowers(world, map, tune, {happened, damage, harms, calmed, tick}) {
  const own = tune.burrower ?? {}, all = [], line = [];
  for (const [x, y] of smooth(map.soil.line)) { const last = line.at(-1); line.push({x, y, s: last ? last.s + dist(last, {x, y}) : 0}); }
  const long = line.at(-1).s;
  function at(s) {
    const i = Math.max(1, line.findIndex(p => p.s >= s)), [a, b] = [line[i - 1], line[i]], f = (s - a.s) / (b.s - a.s);
    return {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f};
  }
  /* The gate that the soft soil runs under, and how far along it that is; null if there is none. */
  const gate = Object.keys(map.nodes).filter(id => map.nodes[id].kind === 'gate').map(id => {
    const near = line.reduce((best, p) => dist(p, map.nodes[id]) < dist(best, map.nodes[id]) ? p : best);
    return {id, s: near.s - own.before, off: dist(near, map.nodes[id])};
  }).find(g => g.off < map.soil.width / 2) ?? null;

  function step(c) {
    c.was = {x: c.x, y: c.y};
    if (world.peace && c.state !== 'leaving') {   // it harms nothing any more, and turns back once the calm wave has come to it
      if (!calmed(c)) return;
      Object.assign(c, {state: 'leaving', angry: 0});
    }
    if (c.state === 'gnawing') {
      const up = () => world.gates[gate.id].strength > 0;
      c.gnaws = up() ? Math.max(0, c.gnaws - tick) : 0;   // another may have broken it
      if (up()) {
        damage(c, gate.id, tick * own.hits * harms(c), true);
        if (!up()) { c.record.broke.push(gate.id); happened(c, 'broke', {gate: gate.id}); c.gnaws = 0; }
      }
      if (!c.gnaws) c.state = 'digging';
      return;
    }
    if (c.state === 'driven' && !(c.back = Math.max(0, c.back - tick))) c.state = 'digging';
    const digs = c.state === 'digging', before = c.s;
    c.s = Math.max(0, Math.min(long, c.s + (digs ? own.walk : -own.run) * tick));
    if (digs && gate && c.gnaws && before <= gate.s && c.s >= gate.s) {
      c.s = gate.s;
      if (world.gates[gate.id].strength > 0) { c.state = 'gnawing'; happened(c, 'gnaws', {gate: gate.id}); }
      else c.gnaws = 0;   // there is nothing left to dig away
    }
    Object.assign(c, at(c.s));
    if (c.s === long || (c.state === 'leaving' && !c.s)) { c.gone = true; c.record.end = 'out'; }
  }

  return {
    all, gate: gate?.id ?? null,
    arrive({species, id}) {
      const c = {id, species, s: 0, ...at(0), state: 'digging', gnaws: own.gnaws, back: 0, record: world.records[id]};
      c.was = {x: c.x, y: c.y};
      all.push(c);
      happened(c, 'digs');
    },
    step() {
      all.forEach(step);
      for (let i = all.length; i--;) if (all[i].gone) all.splice(i, 1);
    },
    /* The siren sounds there. Once it has been at the gate, it only wants to get away, and goes on. */
    hear(from) {
      for (const c of all) if (c.gnaws && c.state !== 'leaving' && reaches(map, 'siren', from, c, tune.siren.reach)) {
        const again = c.record.driven;
        c.record.driven = (again ?? 0) + 1;
        c.state = again ? 'leaving' : 'driven';
        c.back = own.backs;
        happened(c, again ? 'gives up' : 'driven');
      }
    },
    /* Those whose digging a herd there feels; known: ids of what it ran from just before. */
    felt: (herd, known) => all.filter(c => dist(c, herd) < own.shakes * (known.has(c.id) ? tune.keep : 1)),
    /* Where it is going, for drawing: the points from there to the gate, past it, back to where it will turn again, or off the map. */
    way(c) {
      const to = c.state === 'leaving' ? 0 : c.state === 'driven' ? Math.max(0, c.s - c.back * own.run) : gate && c.gnaws ? gate.s : long, [a, b] = [Math.min(c.s, to), Math.max(c.s, to)];
      const way = [at(a), ...line.filter(p => p.s > a && p.s < b), at(b)];
      return to < c.s ? way.reverse() : way;
    },
  };
}
