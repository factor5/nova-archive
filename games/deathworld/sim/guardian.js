/* Wildward: the Guardian (README section 31), which lives at one place of the map (map.js, `lair`) and is no part of a wave. It beats the
   first Hunter that comes near and is hurt by that; hurt, the next one drives it aside for the rest of the wave. Light on its place makes
   it growl and then, if it goes on, enrages it; the siren does so at once. Enraged, it goes for the nearest animal or gate for a while.
   Nothing is random. No Phaser and no page (DI-19); every number comes in as tune.guardian (../tuning.js, CREATURES). */
import {reaches} from './tools.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* world, ways: see creatures.js; map(): the land as it is now; does: what it does to others: {beaten(hunter), happened(creature, what, more), damage(creature, gate, most), flash(creature, gate), fire(creature, gate), busy() -> whether the wave still
   has other creatures, tick}. The Guardian itself is {x, y, path, s, legs, mood: 'calm' | 'enraged', state: 'home' | 'charging' | 'raging' | 'returning' | 'aside' | 'held' | 'fleeing' from the giant to its refuge (map.js), for the rest of the wave,
   anger: seconds of rage that are left, warned: seconds of light so far, hurt, fought: in this wave, lies: beside the path, target, sign, record}. */
export function makeGuardian(world, ways, map, tune, {beaten, happened, damage, flash, fire, busy, tick}) {
  const own = tune.guardian, {lair} = map(), home = {...ways.ofNode(lair.node), x: map().nodes[lair.node].x, y: map().nodes[lair.node].y};
  const g = {species: 'guardian', hurt: false, fought: false, lies: false};
  const settle = () => Object.assign(g, {...home, was: {x: home.x, y: home.y}, legs: [], mood: 'calm', state: 'home', anger: 0, warned: 0, target: null, sign: null, met: new Set()});   // met: the herds it has scattered in this rage
  settle();
  const show = why => { g.sign = {why, t: world.t}; }, out = () => ['aside', 'held', 'fleeing'].includes(g.state);
  const within = c => dist(c, home) < lair.r;

  function enrage() {
    if (out() || g.anger > 0) return;
    Object.assign(g, {anger: own.rages, warned: 0, mood: 'enraged', target: null, met: new Set()});
    show('rage');
    happened(g, 'enraged');
  }
  function calm() { Object.assign(g, {anger: 0, mood: 'calm', target: null}); }

  /* Light on its place: it growls first, and the player has some seconds to switch the light off. */
  function watch() {
    if (g.anger > 0 || out()) return;
    const lit = busy() && within(g) && world.lights.some(l => l.on && g.near('light', l.node));
    if (!lit) { g.warned = Math.max(0, g.warned - tick); return; }
    if (!g.warned) { show('growl'); happened(g, 'growl'); }
    g.warned += tick;
    if (g.warned >= own.warns) enrage();
  }

  const hunters = () => world.creatures.filter(c => c.species === 'hunter' && !c.gone && !c.beaten);
  const nearest = list => list.reduce((best, p) => !best || ways.distance(g, p) < ways.distance(g, best) ? p : best, null);
  /* What it goes for: enraged, the nearest animal or whole gate, and it stays with that; else a Hunter in its place. */
  function seek() {
    if (g.state === 'aside' || world.peace) return null;
    if (g.anger <= 0) return nearest(hunters().filter(within));
    const gate = g.target?.gate, t = g.target, still = t && (gate ? world.gates[gate].strength > 0 : !t.gone && !t.beaten && !g.met.has(t));
    return still ? t : nearest([...hunters(), ...world.creatures.filter(c => c.species === 'grazers' && !c.gone && !g.met.has(c)),
      ...Object.keys(world.gates).filter(id => world.gates[id].strength > 0).map(id => ({...ways.ofNode(id), gate: id}))]);
  }

  function fight(hunter) {
    g.fought = true;
    if (g.hurt) {
      calm();
      g.state = 'aside';
      hunter.record.drove = 1;
      happened(g, 'aside');
      return;
    }
    g.hurt = true;
    g.record.beat = (g.record.beat ?? 0) + 1;
    happened(g, 'beat');
    beaten(hunter);
  }

  /* It breaks a gate as a Hunter does. An electric gate or a turret ends its rage; the turret hurts it too. */
  function ram(id) {
    const gate = world.gates[id];
    damage(g, id, tick * own.hits);
    if (gate.strength <= 0) {
      g.record.broke.push(id);
      g.record.took += own.takes;
      happened(g, 'broke', {gate: id});
      happened(g, 'town', {gate: id, took: own.takes});
      calm();
    } else if (gate.electric && world.t >= gate.charged) {
      flash(g, id);
      calm();
      show('shock');
    } else if (gate.turret && world.t - gate.aims >= tune.turret.aims) {
      fire(g, id);
      g.hurt = g.fought = true;
      happened(g, 'hit', {gate: id});
      calm();
    }
  }

  function move(speed) {
    let left = speed * tick;
    while (left > 0 && g.legs.length) {
      const leg = g.legs[0], d = leg.to - leg.from;
      g.path = leg.path;
      if (Math.abs(d) > left) { g.s = leg.from += Math.sign(d) * left; break; }
      left -= Math.abs(d);
      g.s = leg.to;
      g.legs.shift();
      const node = ways.nodeAt(g);
      if (g.state !== 'aside' && g.state !== 'fleeing' && node && world.trap?.node === node && !world.trap.held && !world.peace) {
        world.trap.held = 'guardian';
        calm();
        Object.assign(g, {state: 'held', legs: []});
        g.record.trapped = 1;
        happened(g, 'trapped');
        break;
      }
    }
    Object.assign(g, ways.point(g));
  }
  /* Driven aside, it goes home, past a trap too, and then lies down beside the path. */
  function yieldWay() {
    if (ways.distance(g, home) > 0 && !g.lies) { g.legs = ways.route(g, home); move(own.walk); return; }
    g.lies = true;
    const {x, y} = lair.aside, far = dist(g, lair.aside), f = far ? Math.min(1, own.walk * tick / far) : 0;
    g.x += (x - g.x) * f; g.y += (y - g.y) * f;
  }

  return Object.assign(g, {
    lair, home,
    /* Whether a light or a siren at that junction reaches its place. */
    near: (kind, node) => reaches(map(), kind, map().nodes[node], home, tune[kind].reach),
    step() {
      g.was = {x: g.x, y: g.y};
      if (g.state === 'held') return;
      if (!out() && world.giant?.scares(g)) this.flees();
      if (g.state === 'fleeing') { g.legs = ways.route(g, ways.ofNode(lair.refuge)); return move(own.run); }
      if (g.state === 'aside') return yieldWay();
      watch();
      if (g.anger > 0 && (g.anger = Math.max(0, g.anger - tick)) === 0) calm();
      const t = g.target = seek();
      g.state = g.anger > 0 ? 'raging' : t ? 'charging' : ways.distance(g, home) > 0 ? 'returning' : 'home';
      g.legs = ways.route(g, t ?? home);
      if (!t?.gate || g.legs.length) move(t ? own.run : own.walk);
      else ram(t.gate);
      if (!t || t.gate || out() || dist(g, t) > own.reach) return;
      if (t.species === 'hunter') fight(t);
      else g.met.add(t);
    },
    flees() { calm(); Object.assign(g, {state: 'fleeing', warned: 0}); happened(g, 'runs'); },
    /* The town is quiet: it only goes home. */
    calms() { if (g.anger > 0) calm(); g.warned = 0; },
    hears(from) { if (!out() && reaches(map(), 'siren', from, g, tune.siren.reach)) enrage(); },
    /* Whether a herd runs from it: in its place, or near it while it is enraged. known: the herd ran from it just before. */
    scares: (c, known) => !out() && dist(c, g.anger > 0 ? g : home) < (g.anger > 0 ? tune.grazers.sight : lair.r) * (known ? tune.keep : 1),
    drives: c => g.anger > 0 && g.target === c,
    /* After a wave it is home again, and well if nothing fought it. */
    rest() { g.hurt &&= g.fought; g.fought = g.lies = false; settle(); },
  });
}
