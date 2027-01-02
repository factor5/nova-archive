/* Icebreaker (Neuromancer): the glue between the three layers (README 10.2). The only file that knows the simulation (sim/), the
   scenes (scenes/), the input (input.js), the sounds and the engine. It runs the fixed-tick accumulator, lays out the grid for the
   drawing and the hit test, turns touches into actions for step, hands the events to the scenes and sounds.js and tells the sounds
   what goes on, and reports the score and the end to the engine.
   Tap a tile to turn it; join the entry point to the data core with one unbroken line and the grid is cracked. One run clock (the
   poison) that every cracked grid tops up. Locked ICE, black ICE and frost unlock as the run goes on; icebreakers (press and hold)
   dissolve locked tiles. Score: cores cracked.
   Implements the engine contract for a Phaser game (games/engine/README.md); imports nothing outside this package. */
import * as S from './sim/index.js';
import * as W from './scenes/text.js';
import {LOOK, PREPARE} from './tuning.js';
import {makeInput} from './input.js';
import {sounds} from './sounds.js';
import {boardScene} from './scenes/board.js';
import {createCard} from './scenes/card.js';
import {createLoading} from './scenes/loading.js';
import {createMotion} from './scenes/motion.js';
import {createStudio} from './scenes/studio.js';
import {THEMES} from './scenes/themes.js';
import {fetchIcons, themeRow} from './themerow.js';
import {fetchPictures, whatIsWhat} from './whatiswhat.js';

const KEY = 'ib-board';

/* The settings row the game draws itself (games/engine/README.md, Settings). */
export const rows = {theme: themeRow};
/* The game's own look for a panel (games/engine/README.md, The panels' look): How to play, with the pictures of the run's board. */
export function panel(el, {kind}) {
  if (kind !== 'howto') return;
  const board = el.closest('[data-look]').dataset.look;
  whatIsWhat(el, board, W.SPECIAL[S.SPECIALS[board]]);
}

/* Where an n x n grid sits in a w x h play area, in CSS pixels: its top left corner and the size of a cell (README 4.6). The case
   round the grid reaches half a cell past it above and below, and must fit under the HUD's lower edge (hud) too. */
function layoutFor(w, h, n) {
  const hud = 58, margin = 12;
  const cs = Math.max(18, Math.min(76, (w - 2 * margin) / (n + 1.2), (h - hud - margin) / (n + 1)));
  return {x0: (w - n * cs) / 2, y0: hud + Math.max(0, (h - hud - n * cs) / 2 - 4), cs, hud};
}
/* The cell under a point, or -1 outside the grid. */
function cellAt({x0, y0, cs}, n, x, y) {
  const c = Math.floor((x - x0) / cs), r = Math.floor((y - y0) / cs);
  return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1;
}

/* test (from the test hook only): {bakeMs}, how long to work on the theme's pictures each frame, instead of PREPARE's times. */
export default function start(game, {Phaser, seed, settings, canvas, layer, frame, reducedMotion, audio, onScore, onGameOver, test = {}}) {
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const size = () => ({w: canvas.clientWidth, h: canvas.clientHeight});
  const layout = () => { const {w, h} = size(); return layoutFor(w, h, s.grid.n); };

  const theme = THEMES[settings.theme];
  fetchIcons(Object.keys(THEMES)); fetchPictures(settings.theme);
  frame.set('look', settings.theme);   // the frame, panels and grid card in the theme's colours (frame.css)

  let s = S.newRun(seed, {difficulty: settings.difficulty, board: settings.theme});
  let acc = 0, playing = false, pending = [];
  let burned = null, heard = false;   // the end by black ICE, and whether its strike has sounded
  let over = false;                   // whether the engine knows the run is over
  const snd = sounds(audio, {theme: settings.theme, still: reducedMotion, arming: S.tuningOf(s).blackArm}), motion = createMotion(theme.turn, reducedMotion), studio = createStudio(theme);
  motion.start(s);

  /* The theme's pictures for grid number g, or null while they are being made: asking for them is what gets them made. */
  const picturesFor = g => {
    const {w: W, h: H} = size(), n = S.sizeOf(s, g);
    return studio.want({W, H, D: dpr(), n, cs: layoutFor(W, H, n).cs, step: Math.min(g, LOOK.depthGrids) - 1});
  };
  const pictures = () => picturesFor(s.grid.number);

  const card = createCard(layer, {onGoOn: () => { if (playing) act({type: 'goOn'}); }}), loading = createLoading(layer);
  const input = makeInput(canvas, (x, y) => cellAt(layout(), s.grid.n, x, y), {
    touch: cell => playing && !!pictures() && !act({type: 'turn', cell}) && act({type: 'press', cell}),   // a tap turns a tile; a locked or set one is held
    slide: cell => { if (s.held && cell !== s.held.cell) act({type: 'cancel'}); },
    release: () => act({type: 'release'}),
    cancel: () => act({type: 'cancel'}),
  });
  game.scene.add(KEY, boardScene(Phaser, {key: KEY, theme, dpr, size, layout, get: () => s, motion, pictures, reducedMotion}), true);

  /* Send an action if the rules allow it now; returns whether they did. */
  function act(a) {
    if (!S.canDo(s, a)) return false;
    const r = S.step(s, a);
    s = r.state;
    for (const e of r.events) motion.event(e, s);
    pending.push(...r.events);
    return true;
  }

  /* One list of events per frame, in order, to the sounds and the engine. Black ICE has the last word: its sound comes as it strikes,
     and the game-over screen once the strike has been seen (README 11.5). */
  function flush() {
    const events = [];
    let end = null;
    for (const e of pending) {
      if (e.type === 'ended' && e.by === 'black') { burned = e; continue; }
      events.push(e);
      if (e.type === 'cracked') onScore(e.cores);
      else if (e.type === 'ended') end = e;
    }
    pending = [];
    if (burned && !heard && motion.sinceStrike !== null) { heard = true; events.push(burned); }
    if (burned && motion.struckOut) end = burned;
    if (events.length) snd.events(events);
    if (end && !over) { over = true; onGameOver(end.cores, W.ENDED[end.by]); }
  }

  /* What goes on now, for the sounds that last or grow (sounds.js). */
  function goingOn() {
    const T = S.tuningOf(s), left = S.seconds(s.clock), solving = s.mode === 'play' && !s.end, core = s.mode === 'live' ? motion.toCore : null;
    const shard = s.mode === 'live' ? s.live.find(i => s.grid.cells[i].shard) : undefined;   // on the finished line
    return {
      playing, moving: playing && !!pictures(),   // moving: the game's time runs; it also waits for pictures
      landings: motion.landings, stones: motion.stones, joined: motion.joined, fewest: motion.takeFewest(), whole: s.grid.path.length,
      held: !!s.held, toArmed: solving && s.arming > 0 ? S.seconds(s.arming) : null,
      toCrack: core === null ? null : Math.max(0, core + T.liveSeconds - S.seconds(s.modeTicks)),
      toShard: shard === undefined ? null : motion.toLit(shard),
      low: solving && left <= T.beatFrom ? {left, from: T.beatFrom} : null,
    };
  }

  return {
    sharedSounds: snd.shared,
    /* The engine's dt (already times the test speed) moves the drawing and fills the accumulator; the simulation moves only in fixed
       ticks. All of it waits while the theme's pictures are being made, and the finished line's time while its light still runs. */
    update(dt) {
      if (over || !pictures()) return;
      motion.advance(dt, s);
      acc += dt;
      while (acc >= S.TICK && !s.end) {
        acc -= S.TICK;
        if (s.mode !== 'live' || motion.arrived) act({type: 'tick'});
      }
    },
    draw() {
      flush();
      snd.frame(goingOn());
      snd.work();
      const waiting = !pictures();
      if (!waiting && s.mode === 'card') picturesFor(s.grid.number + 1);   // the next grid's, behind the card
      if (!waiting && over) picturesFor(1);                                // Play again's, behind the game-over screen
      studio.work(test.bakeMs ?? PREPARE[!playing ? 'start' : waiting ? 'waiting' : 'card']);
      loading.render(waiting ? studio.progress : null);
      card.render(s);
    },
    phase(p) {
      playing = p === 'play';
      if (!playing) act({type: 'cancel'});   // a pause lets go of a held tile without a refusal
    },
    /* For the tests: the simulation's state, where the grid is, and the theme, and how far the drawing is (ready: the
       theme's pictures are made). */
    state: () => ({...s, layout: layout(), look: {theme: settings.theme, ready: !!pictures(), arrived: motion.arrived, struck: motion.sinceStrike !== null}}),
    destroy() {
      input.destroy();
      snd.destroy();
      card.destroy();
      loading.destroy();
      if (game.scene.getScene(KEY)) game.scene.remove(KEY);
    },
  };
}
