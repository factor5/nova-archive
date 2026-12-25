/* Deadly Zone (Deathworld): the glue between the layers (README section 1). The only file that changes the simulation's state
   (sim/) and knows the scene (scenes/field.js), the HTML controls (scenes/controls.js), the sounds and the engine. It runs the fixed ticks, sends
   actions to step, hands each frame's events to the scene and the sounds, and reports the score and the end to the engine.
   Implements the engine contract for a Phaser game (games/engine/README.md); imports nothing outside this package. */
import * as S from './sim/index.js';
import * as W from './scenes/text.js';
import {sounds} from './sounds.js';
import {fieldScene} from './scenes/field.js';
import {createControls} from './scenes/controls.js';

const KEY = 'dz-field';
const ARROWS = {ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3};

export default function start(game, {Phaser, fit, seed, canvas, layer, reducedMotion, audio, onGameOver, test = {}}) {
  let s = test.state ? structuredClone(test.state) : S.newRun(seed);
  let sel = 0, acc = 0, playing = false, over = false, pending = [];
  const snd = sounds(audio);

  const root = document.createElement('div');
  root.className = 'dz';
  layer.appendChild(root);
  const controls = createControls(root, {on: command});

  const view = {
    seed, reducedMotion,
    get: () => s, sel: () => sel, events: [],     // events: what happened since the scene last drew; it empties the list
    box: null, cardH: 0,                          // the field's box and how much of it the report covers, in CSS pixels
    fit: cam => fit(cam, view.box),
    onGate: g => { if (playing && !s.end) { sel = g; controls.render(s, sel); } },
    onJungle: (x, y) => { if (playing) send({type: 'drone', x, y}); },
  };
  const measure = () => {
    if (layer.hidden) return;
    const r = controls.map.getBoundingClientRect(), l = layer.getBoundingClientRect(), c = controls.card.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    view.box = {x: r.left - l.left, y: r.top - l.top, width: r.width, height: r.height};
    view.cardH = !controls.card.hidden && c.left < r.right - 2 ? c.height : 0;
  };
  const ro = new ResizeObserver(measure);
  ro.observe(controls.map); ro.observe(controls.card); ro.observe(layer);
  game.scene.add(KEY, fieldScene(Phaser, view), true);

  function send(a) {
    if (!S.canDo(s, a)) return;
    const r = S.step(s, a);
    s = r.state;
    pending.push(...r.events);
  }

  /* What a button or key asks, for the chosen gate. */
  function command(c) {
    if (!playing || over) return;
    if (c.type === 'next') { if (s.end) finish(); return; }
    if (c.type === 'order') send({type: 'order', gate: sel, order: c.order});
    else if (c.type === 'light') send({type: 'light', gate: sel, on: !s.gates[sel].lit});
    else if (c.type === 'repair') send({type: 'repair', gate: sel});
    else if (c.type === 'start') send({type: 'start'});
    controls.render(s, sel);
    measure();
  }
  function finish() { over = true; onGameOver(s.end.people, s.end.won ? W.REASON.won : W.REASON.lost); }

  /* Desktop keys: arrows choose a gate, 1 to 4 give an order, L the light, R a repair, D sends the drone to that gate, Enter goes on. */
  const onKey = e => {
    if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key in ARROWS) view.onGate(ARROWS[e.key]);
    else if (S.ORDERS[e.key - 1]) command({type: 'order', order: S.ORDERS[e.key - 1]});
    else if (e.key === 'l' || e.key === 'L') command({type: 'light'});
    else if (e.key === 'd' || e.key === 'D') { const p = S.outside(sel, S.tuning.hover, 0); view.onJungle(p.x, p.y); }
    else if (e.key === 'r' || e.key === 'R') command({type: 'repair'});
    else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) command({type: s.end ? 'next' : 'start'});
    else return;
    e.preventDefault();
  };
  document.addEventListener('keydown', onKey);

  return {
    update(dt) {
      if (s.end) return;
      acc += dt;
      while (acc >= S.TICK - 1e-9 && !s.end) { acc -= S.TICK; send({type: 'tick'}); }
    },
    draw() {
      if (pending.length) { snd.events(pending); view.events.push(...pending); pending = []; }
      snd.jungle(s.end ? 0 : s.anger);
      if (playing) { controls.render(s, sel); if (!view.box) measure(); }
    },
    phase(p) { playing = p === 'play'; snd.phase(p); if (playing) { controls.render(s, sel); measure(); } },
    state: () => ({...s, sel, points: view.points || null}),   // for the tests: points are the gates' screen points
    destroy() {
      document.removeEventListener('keydown', onKey);
      ro.disconnect();
      controls.destroy();
      snd.stop();
      if (game.scene.getScene(KEY)) game.scene.remove(KEY);
    },
  };
}
