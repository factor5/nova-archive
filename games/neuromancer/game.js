/* Icebreaker (Neuromancer): the glue between the three layers (README 10.2). The only file that knows the simulation (sim/), the
   scenes (scenes/), the input (input.js), the sounds and the engine. It runs the fixed-tick accumulator, lays out the grid for the
   drawing and the hit test, turns touches into actions for step, hands the events to the scenes and sounds.js, and reports the
   score and the end to the engine.
   Tap a tile to turn it; join the entry point to the data core with one unbroken line and the grid is cracked. One run clock (the
   poison) that every cracked grid tops up. Locked, black and creeping ICE unlock as the run goes on; icebreakers (press and hold)
   dissolve locked tiles. Score: cores cracked.
   Implements the engine contract for a Phaser game (games/engine/README.md); imports nothing outside this package. */
import * as S from './sim/index.js';
import * as W from './scenes/text.js';
import {LOOK} from './tuning.js';
import {makeInput} from './input.js';
import {sounds} from './sounds.js';
import {gridScene} from './scenes/grid.js';
import {hudScene} from './scenes/hud.js';
import {createCard} from './scenes/card.js';
import {motion} from './scenes/motion.js';

const KEYS = ['ib-grid', 'ib-hud'];

/* Where an n x n grid sits in a w x h play area, in CSS pixels: its top left corner and the size of a cell (README 4.6). */
export function layoutFor(w, h, n) {
  const hud = 58, margin = 12;
  const cs = Math.max(18, Math.min(76, (w - 2 * margin) / (n + 1.2), (h - hud - 2 * margin) / n));
  return {x0: (w - n * cs) / 2, y0: hud + Math.max(0, (h - hud - n * cs) / 2 - 4), cs};
}
/* The cell under a point, or -1 outside the grid. */
export function cellAt({x0, y0, cs}, n, x, y) {
  const c = Math.floor((x - x0) / cs), r = Math.floor((y - y0) / cs);
  return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1;
}

export default function start(game, {Phaser, seed, canvas, layer, reducedMotion, audio, onScore, onGameOver}) {
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const size = () => ({w: canvas.clientWidth, h: canvas.clientHeight});
  const layout = () => { const {w, h} = size(); return layoutFor(w, h, s.grid.n); };

  let s = S.newRun(seed);
  let acc = 0, playing = false, pending = [];
  const snd = sounds(audio);
  const view = {get: () => s, dpr, size, layout, reducedMotion, motion: motion(LOOK, reducedMotion)};
  const card = createCard(layer, {onGoOn: () => { if (playing) act({type: 'goOn'}); }});
  const input = makeInput(canvas, (x, y) => cellAt(layout(), s.grid.n, x, y), {
    touch: cell => playing && !act({type: 'turn', cell}) && act({type: 'press', cell}),   // a tap turns a tile; a locked one is held
    slide: cell => { if (s.held && cell !== s.held.cell) act({type: 'cancel'}); },
    release: () => act({type: 'release'}),
    cancel: () => act({type: 'cancel'}),
  });
  game.scene.add(KEYS[0], gridScene(Phaser, view), true);
  game.scene.add(KEYS[1], hudScene(Phaser, view), true);

  /* Send an action if the rules allow it now; returns whether they did. */
  function act(a) {
    if (!S.canDo(s, a)) return false;
    const r = S.step(s, a);
    s = r.state;
    for (const e of r.events) view.motion.event(e, s.tick);
    pending.push(...r.events);
    return true;
  }

  /* One list of events per frame, in order, to the sounds and the engine. */
  function flush() {
    if (!pending.length) return;
    const events = pending;
    pending = [];
    snd.events(events);
    for (const e of events) {
      if (e.type === 'cracked') onScore(e.cores);
      else if (e.type === 'ended') onGameOver(e.cores, W.ENDED[e.by]);
    }
  }

  return {
    /* The engine's dt (already times the test speed) fills the accumulator; the simulation moves only in fixed ticks. */
    update(dt) {
      if (s.end) return;
      acc += dt;
      while (acc >= S.TICK && !s.end) { acc -= S.TICK; act({type: 'tick'}); }
    },
    draw() {
      flush();
      card.render(s);
    },
    phase(p) {
      playing = p === 'play';
      if (!playing) act({type: 'cancel'});   // a pause lets go of a held tile without a refusal
    },
    state: () => ({...s, layout: layout()}),   // for the tests: the simulation's state, and where the grid is
    destroy() {
      input.destroy();
      card.destroy();
      for (const k of KEYS) if (game.scene.getScene(k)) game.scene.remove(k);
    },
  };
}
