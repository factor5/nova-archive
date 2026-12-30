/* Wildward (Deathworld): the glue between the layers (README section 12). It runs the waves (sim/run.js) on the map
   (sim/map.js), gives both to the scene (scenes/map.js) and to the game's HTML (scenes/panel.js), and tells the engine how the
   run ends. Implements the engine contract for a Phaser game (games/engine/README.md); imports nothing outside this package. */
import {MAP} from './sim/map.js';
import {TICK} from './sim/creatures.js';
import {startRun} from './sim/run.js';
import {mapScene, SCENE} from './scenes/map.js';
import {makePanel} from './scenes/panel.js';
import {dressFrame} from './scenes/frame.js';
import {dressHowTo} from './scenes/howto.js';
import {CREATURES, LOOKS, WAVES} from './tuning.js';

let look = () => 0;   // the row of LOOKS that the latest run shows; the first before any run
/* The frame has its look before the first run too. The How to play panel gets its pictures, with the town and the tools as they look now. */
export function panel(el, {kind}) {
  dressFrame(el.closest('.game'), look());
  if (kind === 'howto') dressHowTo(el, look());
}

/* test.waves and test.people: a shorter run, for the tests only. */
export default function start(game, {Phaser, fit, canvas, layer, settings, onGameOver, test = {}}) {
  const waves = test.waves || WAVES;
  const run = startRun(MAP, waves, {...CREATURES, people: test.people ?? CREATURES.people}, Math.min(settings.wave ?? 1, waves.length) - 1);
  let owed = 0, played = 0, last = null, ended = false;   // owed: seconds played that the simulation has not stepped through yet

  function end() {
    if (ended) return;
    ended = true;
    const held = run.won ? waves.length : run.wave;
    onGameOver(run.people, run.won ? 'The town still stands' : 'The town is empty', {
      detail: run.won ? `All ${waves.length} waves survived` : `Lost in wave ${run.wave + 1} of ${waves.length}`,
      steps: {done: waves.map((_, i) => i < held), label: `Waves survived: ${held} of ${waves.length}`},
    });
  }
  /* The town and the land change once a wave is over, while its report is on the screen. */
  look = () => Math.min(LOOKS.length, waves.length, run.wave + (run.phase === 'report' ? 2 : 1)) - 1;
  const root = canvas.closest('.game');
  let framed = look();   // the look the frame has now
  dressFrame(root, framed);
  const ui = makePanel(layer, run, waves, look, end);

  const view = {
    map: MAP, fit, shown: null, look, run, between: () => owed / TICK, showing: ui.showing, painted: ui.painted, laid: ui.laid,
    /* The layer is hidden outside play: then the map keeps its place, or takes the whole stage if that has changed. */
    place() {
      const stage = canvas.getBoundingClientRect(), a = ui.area.getBoundingClientRect();
      if (a.width > 1 && a.height > 1) last = {x: a.left - stage.left, y: a.top - stage.top, width: a.width, height: a.height, stage: [stage.width, stage.height].join()};
      return last && last.stage === [stage.width, stage.height].join() ? last : {x: 0, y: 0, width: stage.width, height: stage.height};
    },
  };
  game.scene.add(SCENE, mapScene(Phaser, view), true);
  const layout = () => { const s = game.scene.getScene(SCENE); if (s?.now) s.layout(); };
  const ro = new ResizeObserver(layout);
  ro.observe(ui.area);
  ui.refresh();

  return {
    update(dt) {
      played += dt;
      if (run.phase === 'wave' && !ui.held()) for (owed += dt * ui.speed(); owed >= TICK; owed -= TICK) run.step();
      if (run.phase !== 'wave') owed = 0;
      ui.refresh();
      if (look() !== framed) dressFrame(root, framed = look(), true);
      if (run.phase === 'over') end();
    },
    phase(p) { if (p === 'play') layout(); },
    state: () => ({   // for the tests
      t: played, ran: run.world.t, shown: view.shown, look: view.lookShown, phase: run.phase, wave: run.wave + 1, people: run.people,
      tools: run.tools.map(({id, at, on, blasts}) => ({id, at, on, blasts})),
      gates: Object.fromEntries(Object.entries(run.world.gates).map(([id, g]) => [id, g.strength])),
      creatures: run.world.creatures.map(c => ({id: c.id, species: c.species, count: c.count, mood: c.mood, state: c.state, goal: c.goal?.kind ?? null, x: c.x, y: c.y})),
    }),
    destroy() {
      ro.disconnect();
      ui.destroy();
      if (game.scene.getScene(SCENE)) game.scene.remove(SCENE);
    },
  };
}
