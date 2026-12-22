/* Long Tour (The Forever War): the glue between the three layers (README 10.2). The only file that knows the simulation
   (sim/), the scenes (scenes/), the input (input.js), the frame's instruments (frame.js) and the engine. It runs the fixed-tick accumulator, sends actions to step,
   hands each frame's events to the scenes and sounds.js, and reports the score and the end to the engine. On a kill it holds
   the whole game still for a moment (hit-stop, README 4.14), which changes nothing that happens in it.
   Survive 45 s tours while enemies come in from the edges; the rifle aims and fires by itself; one thumb moves you. After each
   tour a collapsar jump adds 20 to 300 years at home (the score), the enemy's tech moves ahead with the years, and you pick one
   of two upgrades. Strikes land in volleys, one aimed near you, so standing still costs armour. From tour 3 a tour may be a
   stasis field: guns are dead (strikes too), you fight with a blade.
   Implements the engine contract for a Phaser game (games/engine/README.md); imports nothing outside this package. */
import * as S from './sim/index.js';
import * as W from './scenes/text.js';
import {C} from './tuning.js';
import {makeInput} from './input.js';
import {sounds} from './sounds.js';
import {fieldScene} from './scenes/field.js';
import {hudScene} from './scenes/hud.js';
import {createCard} from './scenes/card.js';
import {SHIPS, shipFor} from './scenes/ships.js';
import {familyFor} from './scenes/enemies.js';
import {shipRow} from './shiprow.js';
import {createFrame} from './frame.js';
import {hitStop} from './hitstop.js';

/* The Ship row in Settings is a custom row the game draws: a stepper with the ships' pictures (README 4.10). */
export const rows = {ship: shipRow};

const KEYS = ['lt-field', 'lt-hud'];
const STILL = {x: 0, y: 0, amount: 0};

export default function start(game, {Phaser, fit, seed, canvas, layer, frame, reducedMotion, audio, settings = {}, onScore, onGameOver, test = {}}) {
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  /* The play area in world units: its shorter side is always 360 (README 4.7), the same box the field's camera shows. */
  const area = () => {
    const w = canvas.width || 9, h = canvas.height || 16, m = Math.min(w, h);
    return {w: S.tuning.side * w / m, h: S.tuning.side * h / m};
  };

  let s = S.newRun(seed, area());
  let acc = 0, playing = false, pending = [];
  const snd = sounds(audio);
  const input = makeInput(canvas, C, {onPick: card => pick(card)});
  const card = createCard(layer, {onPick: i => pick(i)});
  const instruments = createFrame(frame, {reducedMotion});   // the frame's lamps, counter, gauge and marks (README 4.13)
  // hit-stop on a kill (README 4.14): none with reduced motion, nor under the test hook (test.hitStop false), so scenarios keep
  // their timings
  const stop = hitStop(C.death.hitStop, !reducedMotion && test.hitStop !== false);
  const view = {
    seed, look: C, dpr, shakes: 0, firedAt: null, reducedMotion,
    ship: SHIPS.includes(settings.ship) ? settings.ship : shipFor(seed),   // the run's ship (README 4.10): the Ship setting, or Random from the seed
    family: familyFor(seed),   // the run's enemy family (README 4.11): from the seed, never a setting
    get: () => s,
    kills: [],                 // killed events since the field last drew, each with its play time t; the field takes them
    hurts: [],                 // hurt events likewise: the field breaks off a plate pair for each (README 4.17)
    stopped: () => stop.stopped(),   // in a hit-stop: the field turns and drifts nothing
    fit: cam => fit(cam),
    joystick: () => (playing ? input.joystick() : null),
    move: () => (playing && s.mode === 'fight' ? input.move() : STILL),   // the ship's nose and flame follow it
  };
  game.scene.add('lt-field', fieldScene(Phaser, view), true);
  game.scene.add('lt-hud', hudScene(Phaser, view), true);

  function send(a) {
    const r = S.step(s, a);
    s = r.state;
    pending.push(...r.events);
    for (const e of r.events) {
      if (e.type === 'killed') { view.kills.push({...e, t: s.t}); stop.kill(s.t); }
      else if (e.type === 'hurt') view.hurts.push({...e, t: s.t});
    }
  }

  /* A card picked by a tap or by key 1 or 2: only in play, while the upgrade choice shows. */
  function pick(i) {
    const a = {type: 'pick', card: i};
    if (!playing || !S.canDo(s, a)) return;
    send(a);
    card.render(s);   // the choice goes at once, not on the next frame
  }

  /* Turning the phone: the simulation scales every position to the new play area. */
  function resize() {
    const {w, h} = area();
    if (Math.abs(w - s.w) < 1e-6 && Math.abs(h - s.h) < 1e-6) return;
    const a = {type: 'resize', w, h};
    if (S.canDo(s, a)) send(a);
  }

  /* One list of events per frame, in order, to the sounds and the engine. */
  function flush() {
    if (!pending.length) return;
    const events = pending;
    pending = [];
    snd.events(events);
    instruments.events(events, s);
    for (const e of events) {
      if (e.type === 'jumped') { onScore(e.total); input.letGo(); }
      else if (e.type === 'hurt' && !reducedMotion) view.shakes++;
      else if (e.type === 'fired' && !reducedMotion) view.firedAt = s.t;   // the muzzle flash (README 4.12); none with reduced motion
      else if (e.type === 'died') onGameOver(e.total, W.killed(e.by, e.stasis));
    }
  }

  return {
    /* The engine's dt (already times the test speed) fills the accumulator; the simulation moves only in fixed ticks. */
    update(dt) {
      if (s.end) return;
      resize();
      acc += stop.take(dt);   // a hit-stop holds the rules' clock still
      while (acc >= S.TICK && !s.end && !stop.stopped()) {   // a kill's hit-stop starts at once, not after this frame's ticks
        acc -= S.TICK;
        send({type: 'tick', move: s.mode === 'fight' ? input.move() : STILL});
      }
    },
    draw() {
      resize();
      flush();
      card.render(s);
      instruments.draw(s);
    },
    phase(p) {
      playing = p === 'play';
      snd.phase(p);
      if (p === 'over') input.release();
      else if (!playing) input.letGo();
    },
    state: () => ({...s, ship: view.ship, family: view.family, seed}),   // for the tests: the simulation's state, the run's ship, enemy family and seed
    destroy() {
      input.destroy();
      card.destroy();
      snd.stop();
      for (const k of KEYS) if (game.scene.getScene(k)) game.scene.remove(k);
    },
  };
}
