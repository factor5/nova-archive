/* Wildward (Deathworld): the glue between the layers (README section 12). It runs the waves (sim/run.js) on the map
   (sim/map.js), gives both to the scene (scenes/map.js) and to the game's HTML (scenes/panel.js), and tells the engine how the
   run ends. Implements the engine contract for a Phaser game (games/engine/README.md); imports nothing outside this package. */
import {MAP} from './sim/map.js';
import {TICK} from './sim/creatures.js';
import {startRun} from './sim/run.js';
import {makeStory} from './sim/story.js';
import {mapScene, SCENE} from './scenes/map.js';
import {makePanel} from './scenes/panel.js';
import {dressFrame} from './scenes/frame.js';
import {dressHowTo} from './scenes/howto.js';
import {EMPTY} from './scenes/diary.js';
import {startMenu} from './scenes/menu.js';
import {makeTown} from './sim/offers.js';
import {CHAPTERS, CREATURES, FEELINGS, GUARDIAN, LOOKS, OFFERS, SAM, TOOLS, leftBehind, lookAt} from './tuning.js';

const FIRST = lookAt(0, 0);
let look = () => FIRST;   // the look that the latest run shows; the first before any run
/* The How to play panel gets its pictures, with the town and the tools as they look now. */
export function panel(el, {kind}) {
  if (kind === 'howto') dressHowTo(el, look());
}

/* choice: {chapter, saved} that the player has picked on the menu (README section 28), or null; saved: what this game knew already when a
   chapter starts again, which counts also when nothing can be saved on the device.
   For the tests only: test.chapters, a shorter story, with test.offers or none, or test.waves, a single chapter with every tool and no cards, and with test.guardian, the first wave that has the Guardian, test.sam, the first with Sam, and test.feelings, the first with red waves; test.people. */
export default function start(game, {Phaser, fit, canvas, layer, settings, progress, saveProgress, toStart, choice, onGameOver, test = {}}) {
  const tune = {...CREATURES, people: test.people ?? CREATURES.people}, plain = !!test.waves;
  const plan = plain ? null : test.offers ?? (test.chapters ? null : OFFERS), ids = plan ? [...new Set(plan.before.flatMap(o => o ?? []))] : [];
  const skipped = settings.startAt > 0;   // the playtest setting Start at wave is not Off: no chapter is offered, lost again or saved
  const story = makeStory(plain ? [{name: 'Test', waves: test.waves}] : test.chapters || CHAPTERS, skipped ? null : choice?.saved ?? progress, tune, ids), {waves} = story;
  const chapter = skipped ? 0 : Math.min(choice?.chapter ?? (story.finished() ? 0 : story.starts.length - 1), story.chapters.length - 1);
  const town = c => plan && makeTown(plan, story.before(c));   // as it was when chapter c started
  const run = startRun(MAP, waves, {...tune, people: story.starts[chapter]}, {
    from: skipped ? Math.min(settings.startAt, waves.length) - 1 : story.first[chapter],
    tools: plain ? TOOLS.map(t => ({...t, from: 0})) : TOOLS, ends: story.ends, town: town(chapter), guardian: plain ? test.guardian : GUARDIAN, feelings: plain ? test.feelings : FEELINGS,
  });
  const sam = () => run.wave >= (plain ? test.sam ?? Infinity : SAM);   // he has come to the town
  let owed = 0, played = 0, last = null, ended = false, kept = -1, saved = false;   // owed: seconds played that the simulation has not stepped through yet; kept: the last chapter whose end is counted; saved: and stored

  /* A chapter counts as soon as its last wave is over, so closing the game during the report loses nothing. Only the last one waits
     for the result, so that it is never saved without its score. */
  function keep() {
    const c = story.of(run.wave);
    if (kept === c || !(run.won || (run.phase === 'report' && story.ends(run.wave)))) return;
    kept = c;
    saved = saveProgress(story.won(c, run.people, run.town?.saved(run.wave)));
  }
  function end() {
    if (ended) return;
    ended = true;
    keep();
    const held = run.won ? waves.length : run.wave, c = story.of(run.wave);
    onGameOver(run.people, run.won ? 'The town still stands' : 'The town is empty', {
      detail: run.won ? `All ${waves.length} waves survived` : `${plain ? '' : `${EMPTY} `}Lost in wave ${run.wave + 1} of ${waves.length}.${skipped ? '' : ` Chapter ${c + 1} starts again, with ${story.starts[c]} people.`}`,
      steps: {done: waves.map((_, i) => i < held), label: `Waves survived: ${held} of ${waves.length}`},
    });
  }
  /* The town and the land change once a wave is over, while its report is on the screen. */
  let shown = null;
  look = () => {
    const wave = run.wave + (['report', 'chapter'].includes(run.phase) ? 1 : 0), row = Math.min(LOOKS.length, waves.length, wave + 1) - 1, share = run.town?.share(wave) ?? 1;   // after the last wave the land still shows its harm
    const gone = run.phase === 'fled';
    if (shown?.row !== row || shown.share !== share || !!shown.gone !== gone) { shown = {...lookAt(row, share), share}; if (gone) shown = leftBehind(shown); }   // the same object until something changes
    return shown;
  };
  const root = canvas.closest('.game');
  let framed = look();   // the look the frame has now
  dressFrame(root, framed);
  const ui = makePanel(layer, run, story, {look, sam, done: end, told: !plain, town, harms: id => plan.harmful.includes(id), places: plan ? {burn: MAP.forest[plan.burn], plant: plan.plant} : {}, saves: () => saved, keeps: !skipped, toStart});

  const view = {
    map: MAP, fit, shown: null, look, sam, run, between: () => owed / TICK, showing: ui.showing, painted: ui.painted, laid: ui.laid,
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
    menu: {
      start: () => startMenu(story),
      /* The run as the pause and the game-over screen name it: where it is, what can be played again, and what leaving it loses. */
      now() {
        const c = story.of(run.wave), fresh = run.phase === 'prepare' && run.wave === story.first[c], named = !plain && !skipped;
        return {
          where: `${named ? `Chapter ${c + 1}, wave` : 'Wave'} ${run.wave + 1}`,
          again: run.won ? null : named ? {label: `Start chapter ${c + 1} again`, choice: {chapter: c, saved: story.saved()}} : {label: 'Restart', choice: null},
          loses: !named ? '' : kept >= 0 && !saved ? 'This device cannot save the game, so it will be lost.'
            : fresh || kept === c ? '' : `Chapter ${c + 1} will start from its first wave again.`,
        };
      },
    },
    update(dt) {
      played += dt;
      if (run.phase === 'wave' && !ui.held()) for (owed += dt * ui.speed(); owed >= TICK; owed -= TICK) run.step();
      if (run.phase !== 'wave') owed = 0;
      keep();
      ui.refresh();
      if (look() !== framed) dressFrame(root, framed = look(), true);
      if (run.phase === 'over') end();
    },
    phase(p) { if (p === 'play') layout(); else ui.drop(); },
    state: () => ({   // for the tests
      t: played, sam: sam(), redWaves: run.world.redWaves.length, ran: run.world.t, shown: view.shown, look: view.lookShown?.row, land: view.lookShown?.land, offer: run.offer, built: Object.fromEntries(['turret', 'electric'].map(what => [what, Object.keys(run.world.gates).find(id => run.world.gates[id][what]) ?? null])),
      forests: run.world.map.forest.filter(f => !f.burnt).length, phase: run.phase, wave: run.wave + 1, people: run.people,
      tools: run.tools.filter(t => t.given).map(({id, at, on, blasts}) => ({id, at, on, blasts})), shut: run.world.closed(), held: run.world.trap?.held ?? null, guardian: run.world.guardian && {state: run.world.guardian.state, hurt: run.world.guardian.hurt, warned: run.world.guardian.warned > 0, x: run.world.guardian.x, y: run.world.guardian.y},
      gates: Object.fromEntries(Object.entries(run.world.gates).map(([id, g]) => [id, g.strength])),
      giant: run.world.giant && {state: run.world.giant.state, x: run.world.giant.x, y: run.world.giant.y}, turn: run.turn !== null, quiet: run.down !== null,
      burrowers: run.world.burrowers.all.map(({state, x, y}) => ({state, x, y})),
      creatures: run.world.creatures.map(c => ({id: c.id, species: c.species, count: c.count, mood: c.mood, shows: run.world.anger.shows(c), state: c.state, goal: c.goal?.kind ?? null, x: c.x, y: c.y})),
    }),
    destroy() {
      ro.disconnect();
      ui.destroy();
      if (game.scene.getScene(SCENE)) game.scene.remove(SCENE);
    },
  };
}
