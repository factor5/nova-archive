/* Spice Run (Dune): the glue between the three layers (README 12.2). The only file that knows the simulation (sim/), the scenes
   (scenes/), the input (input.js), the storm look helper (storm.js), the sounds and the engine. It runs the fixed-tick accumulator,
   checks keys and buttons with canDo and sends actions to step, hands each frame's events to the scenes and sounds.js, and reports
   the score and the end to the engine. It knows nothing of visions: their slow motion is a rule in the simulation.
   Collect spice. Moving fast makes noise; noise draws the worm. The storm moves in from the top; spice pushes it back. A run is a
   series of levels (levels-spec.md), each bringing something new, with a vision card between them.
   Implements the engine contract for a Phaser game (games/engine/README.md); imports nothing outside this package. */
import * as S from './sim/index.js';
import * as W from './scenes/text.js';
import {C as LOOK, JOY} from './tuning.js';
import {makeInput} from './input.js';
import {sounds} from './sounds.js';
import {stormLook} from './storm.js';
import {worldScene} from './scenes/world.js';
import {hudScene} from './scenes/hud.js';
import {createCard} from './scenes/card.js';

const KEYS = ['dune-world', 'dune-hud'];
const STILL = {x: 0, y: 0, amount: 0};
const GAP = 14;   // CSS pixels between the buttons, and from the screen's right and bottom edges

/* The buttons showing for a state, right-aligned at the bottom of a w x h view (CSS pixels): each item's button while you carry it
   (the water, when carried, is always the one in the corner), then Ride while a worm can be mounted; during a ride only Dismount. */
export function buttonsFor(s, w, h, r) {
  const ids = s.ride ? ['dismount'] : [s.carried && 'water', s.carriedDevice && 'device', S.canRide(s) && 'ride'].filter(Boolean);
  return ids.map((id, i) => ({id, x: w - GAP - r - i * (2 * r + GAP), y: h - GAP - r, r}));
}

export default function start(game, {Phaser, fit, seed, canvas, layer, reducedMotion, audio, settings = {}, onScore, onGameOver, test = {}}) {
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  // the play area in world units: its shorter side is always 360, the same box the world's camera shows
  const area = () => {
    const w = canvas.width || 9, h = canvas.height || 16, m = Math.min(w, h);
    return {w: S.tuning.side * w / m, h: S.tuning.side * h / m};
  };
  // the view in CSS pixels: the HUD's, the buttons' and the input's
  const viewSize = () => ({w: canvas.clientWidth || canvas.width / dpr(), h: canvas.clientHeight || canvas.height / dpr()});

  // settings (README, Settings): difficulty is the simulation's; joystick size, the silent ring and the hunting mark are the
  // player's choice of input and drawing. test.tuning (rules only) and test.level come from the engine's test hook; the Start at
  // level setting is offered only with the playtest tools on.
  const input0 = {...LOOK, joyR: JOY[settings.joystick] || LOOK.joyR};
  const ring = settings.ring !== false;
  const mark = settings.mark === true || (settings.mark !== false && settings.difficulty === 'easy');
  let s = S.newRun(seed, area(), {difficulty: settings.difficulty, level: test.level || settings.start || 1, tuning: test.tuning || {}});
  let acc = 0, playing = false, pending = [], move = STILL;
  const snd = sounds(audio);
  const storm = stormLook();
  const buttons = () => { const v = viewSize(); return buttonsFor(s, v.w, v.h, LOOK.btnR); };

  /* A button touched, or its key: only in play, never on the card or after the run. True while the game takes that key now (as the
     KAPLAY game: Space while playing and not riding, with or without water to pour), so Space then does not scroll the page. */
  function press(id) {
    if (!playing || s.end || s.mode !== 'play') return false;
    if ((id === 'water' || id === 'device') && s.ride) return false;
    const a = {type: id === 'water' ? 'pour' : id === 'device' ? 'plant' : id === 'dismount' || s.ride ? 'dismount' : 'mount'};
    if (S.canDo(s, a)) send(a);
    return true;
  }
  const input = makeInput(canvas, input0, {buttons, onPress: press});
  const card = createCard(layer, {onGoOn: () => { if (playing && S.canDo(s, {type: 'goOn'})) send({type: 'goOn'}); }});
  const view = {
    seed, reducedMotion, mark, ring, joyR: input0.joyR, dpr,
    get: () => s,
    storm: storm.update(s),
    sprays: [],     // near misses' sprays of sand, each {x, y, dir, t: the run time it started, level}; the world ages them
    shook: false,   // set at death: the world starts the game-over shake
    dark: 0,        // how far night has fallen, from the world (the HUD's colours follow it)
    fit: cam => fit(cam),
    buttons,
    joystick: () => (playing ? input.joystick() : null),
  };
  game.scene.add('dune-world', worldScene(Phaser, view), true);
  game.scene.add('dune-hud', hudScene(Phaser, view), true);

  function send(a) {
    const r = S.step(s, a);
    s = r.state;
    pending.push(...r.events);
    for (const e of r.events) if (e.type === 'nearMiss' && !reducedMotion) view.sprays.push({x: e.x, y: e.y, dir: e.dir, t: s.t, level: s.level});
  }

  /* Turning the phone: the simulation scales positions to the new play area. */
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
    snd.events(events, s);
    for (const e of events) {
      if (e.type === 'spicePicked' || e.type === 'patchPicked') onScore(s.score);
      else if (e.type === 'died') {
        if (!reducedMotion) view.shook = true;
        onGameOver(s.score, W.DIED[e.by], {detail: W.detail(s.level, s.t, s.nearMisses)});
      }
    }
  }

  return {
    /* The engine's dt (already times the test speed) fills the accumulator; the simulation moves only in fixed ticks. */
    update(dt) {
      if (s.end) return;
      resize();
      acc += dt;
      while (acc >= S.TICK && !s.end) {
        acc -= S.TICK;
        move = s.mode === 'play' ? input.move() : STILL;
        send({type: 'tick', move});
      }
      view.storm = storm.update(s);
    },
    draw() {
      resize();
      flush();
      if (playing) snd.frame(s, {share: Math.min(1, Math.max(0, move.amount)), gale: view.storm.gale});
      card.render(s);
    },
    phase(p) {
      playing = p === 'play';
      snd.phase(p);
      if (p === 'over') input.release();
    },
    /* For the tests (README 12.7): the simulation's state, the queries the steps read under their names, the buttons and the view
       in CSS pixels, and the run's input and drawing options. */
    state: () => ({
      ...s,
      onRock: S.onRock(s), hearAt: S.hearAt(s), target: S.target(s), nearRange: S.nearRange(s), canRide: S.canRide(s),
      wavePhase: S.wavePhase(s), timeScale: S.timeScale(s), visionDepth: S.visionDepth(s),
      night: S.night(s), faster: S.faster(s), sharper: S.sharper(s), hasTwo: S.hasTwo(s), hasWaves: S.hasWaves(s),
      hasVisions: S.hasVisions(s), huntsLonger: S.huntsLonger(s), hasRide: S.hasRide(s),
      buttons: buttons(), view: viewSize(), options: {ring, mark, joyR: input0.joyR},
    }),
    destroy() {
      input.destroy();
      card.destroy();
      snd.stop();
      for (const k of KEYS) if (game.scene.getScene(k)) game.scene.remove(k);
    },
  };
}
