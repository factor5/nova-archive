/* Deadly Zone (Deathworld): the glue between the layers (README section 12). It puts the map (sim/map.js) into the scene
   (scenes/map.js) and lays out the game's HTML: the place for the map and the key below it, or beside it on a wide screen.
   Implements the engine contract for a Phaser game (games/engine/README.md); imports nothing outside this package. */
import {MAP} from './sim/map.js';
import {mapScene, SCENE} from './scenes/map.js';
import {KEY} from './scenes/text.js';
import {KEY_SPAN} from './tuning.js';

const ICON = 34;   // CSS pixels: a picture in the key

export default function start(game, {Phaser, fit, canvas, layer}) {
  let t = 0, last = null;
  const root = document.createElement('div');
  root.className = 'dz';
  root.innerHTML = `<div class="dzmap"></div><ul class="dzkey" aria-label="What the map shows">${KEY.map(k => `<li><canvas data-key="${k.id}" aria-hidden="true"></canvas>${k.label}</li>`).join('')}</ul>`;
  layer.appendChild(root);
  const area = root.querySelector('.dzmap');

  const view = {
    map: MAP, fit, shown: null,
    /* The layer is hidden outside play: then the map keeps its place, or takes the whole stage if that has changed. */
    place() {
      const stage = canvas.getBoundingClientRect(), a = area.getBoundingClientRect();
      if (a.width > 1 && a.height > 1) last = {x: a.left - stage.left, y: a.top - stage.top, width: a.width, height: a.height, stage: [stage.width, stage.height].join()};
      return last && last.stage === [stage.width, stage.height].join() ? last : {x: 0, y: 0, width: stage.width, height: stage.height};
    },
    /* The key's pictures are cut out of the painted map, turned as the map is, so they always match it. */
    painted(paint, turned) {
      const px = paint.width / MAP.width, side = Math.round(ICON * Math.min(2, window.devicePixelRatio || 1));
      for (const k of KEY) {
        const cv = root.querySelector(`[data-key=${k.id}]`), c = cv.getContext('2d'), s = KEY_SPAN * px;
        cv.width = cv.height = side;
        cv.style.width = cv.style.height = ICON + 'px';
        c.translate(side / 2, side / 2);
        if (turned) c.rotate(-Math.PI / 2);
        c.drawImage(paint, k.x * px - s / 2, k.y * px - s / 2, s, s, -side / 2, -side / 2, side, side);
      }
    },
  };
  game.scene.add(SCENE, mapScene(Phaser, view), true);
  const layout = () => { const s = game.scene.getScene(SCENE); if (s && s.image) s.layout(); };
  const ro = new ResizeObserver(layout);
  ro.observe(area);

  return {
    update(dt) { t += dt; },   // nothing moves yet; the time shows that the game runs
    phase(p) { if (p === 'play') layout(); },
    state: () => ({t, shown: view.shown}),   // for the tests
    destroy() {
      ro.disconnect();
      root.remove();
      if (game.scene.getScene(SCENE)) game.scene.remove(SCENE);
    },
  };
}
