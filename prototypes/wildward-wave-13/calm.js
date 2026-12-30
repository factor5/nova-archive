/* PROTOTYPE, throwaway: wave 13 of Wildward. Question: is leading calm animals to an exit fun? The rules only, no page.
   Decided by the author (IDEAS.md 166): the newcomer walks to a tapped junction, calm herds near them follow, they are led to an
   exit, fright makes them stop following, the two lights stay, and each group led out makes more houses believe.
   The agent's guesses, to be judged by playing: herds arrive angry and walk to an open gate; the newcomer calms those near them in
   a few seconds; a herd left alone loses its trust; a lit lamp draws a calm herd and holds it there, calm, until it is switched off; an angry herd that passes scares a calm one. */
import {waysOf} from '../../games/deathworld/sim/ways.js';
import {reaches} from '../../games/deathworld/sim/tools.js';

export const TICK = 1 / 60;
export const RULES = {
  people: 20, walk: 15, follow: 32, alone: 48,   // speeds: an angry herd, a herd that follows (and the newcomer who leads), the newcomer alone
  near: 72, calms: 1.6, each: 0.25,   // how near the newcomer calms; seconds it takes, and more for each head
  trust: 9, scare: 34, lamp: 62, takes: 0.5, gap: 20,   // seconds a calm herd stays calm alone; how near an angry one scares it; a lamp's reach
};
export const HERDS = [
  {count: 4, from: 'north', at: 0.5}, {count: 5, from: 'east', at: 12}, {count: 4, from: 'west', at: 26},
  {count: 6, from: 'north', at: 43}, {count: 5, from: 'east', at: 60}, {count: 5, from: 'west', at: 72},
];

export function startWave(map, herds = HERDS, r = RULES) {
  const ways = waysOf(map), of = kind => Object.keys(map.nodes).filter(id => map.nodes[id].kind === kind).map(ways.ofNode);
  const gates = of('gate'), exits = of('exit'), home = ways.ofNode('northGate');
  const closest = (a, list) => list.reduce((b, p) => ways.distance(a, p) < ways.distance(a, b) ? p : b);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const guide = {...home, ...ways.point(home), legs: [], to: null};
  const w = {t: 0, ways, guide, herds: [], waiting: herds.map((h, id) => ({...h, id})), lamps: [{at: null, on: true}, {at: null, on: true}], people: r.people, out: 0, total: herds.length, going: false, over: false, news: []};
  const tell = (what, h, more) => w.news.push({t: w.t, what, id: h.id, x: h.x, y: h.y, count: h.count, ...more});

  w.go = node => { guide.to = node; guide.legs = ways.route(guide, ways.ofNode(node)); };
  function along(c, far) {
    while (far > 0 && c.legs.length) {
      const leg = c.legs[0], d = leg.to - leg.from;
      c.path = leg.path;
      if (Math.abs(d) > far) { c.s = leg.from += Math.sign(d) * far; far = 0; } else { far -= Math.abs(d); c.s = leg.to; c.legs.shift(); }
    }
    Object.assign(c, ways.point(c));
  }
  const upset = (h, why) => { h.mood = 'angry'; h.calm = 0; h.follows = false; h.lamp = null; tell(why, h); };

  w.step = () => {
    if (!w.going || w.over) return;
    w.t += TICK;
    while (w.waiting.length && w.waiting[0].at <= w.t) {
      const {id, count, from} = w.waiting.shift(), p = ways.ofNode(from);
      w.herds.push({id, count, from, ...p, ...ways.point(p), legs: [], mood: 'angry', calm: 0, trust: r.trust, follows: false, lamp: null});
    }
    along(guide, (w.herds.some(h => h.follows) ? r.follow : r.alone) * TICK);
    let place = 0;
    for (const h of w.herds) {
      const near = dist(h, guide) < r.near;
      if (h.mood === 'angry') {
        h.calm = Math.max(0, Math.min(1, h.calm + TICK * (near ? 1 / (r.calms + r.each * h.count) : -0.3)));
        if (h.calm === 1) { h.mood = 'calm'; h.trust = r.trust; tell('calm', h); }
        else {
          h.legs = ways.route(h, closest(h, gates));
          along(h, r.walk * TICK * (near ? 0.4 : 1));   // it slows down to listen
          if (!h.legs.length) { h.gone = true; const took = Math.min(w.people, Math.ceil(h.count * r.takes)); w.people -= took; tell('town', h, {took}); }
        }
        continue;
      }
      const lamp = w.lamps.filter(l => l.at && l.on && reaches(map, 'light', map.nodes[l.at], h, r.lamp)).map(l => l.at)[0] ?? null;
      if (lamp && !h.lamp) tell('waits', h);
      h.lamp = lamp;   // a lit lamp draws every calm herd that it reaches, also one that follows; switched off, it follows again
      h.follows = near && !lamp;
      if (h.follows) {
        h.trust = r.trust;
        const out = guide.to && map.nodes[guide.to].kind === 'exit' && !guide.legs.length;
        const legs = ways.route(h, out ? ways.ofNode(guide.to) : {path: guide.path, s: guide.s}), gap = out ? 0 : r.gap * ++place, long = legs.reduce((n, l) => n + Math.abs(l.to - l.from), 0);
        h.legs = legs;
        along(h, Math.min(r.follow * 1.15 * TICK, Math.max(0, long - gap)));
        if (out && !h.legs.length) { h.gone = true; w.out++; tell('out', h); }
      } else if (h.lamp) { h.trust = r.trust; h.legs = ways.route(h, ways.ofNode(h.lamp)); along(h, r.walk * TICK); }
      else {
        h.legs = [];
        h.trust -= TICK;
        if (h.trust <= 0) upset(h, 'left');
      }
      if (h.mood === 'calm' && !near && w.herds.some(o => o.mood === 'angry' && !o.gone && dist(o, h) < r.scare)) upset(h, 'scared');
    }
    w.herds = w.herds.filter(h => !h.gone);
    if (!w.people || (!w.waiting.length && !w.herds.length)) w.over = true;
  };
  w.exits = Object.keys(map.nodes).filter(id => map.nodes[id].kind === 'exit');
  return w;
}
