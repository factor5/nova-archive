/* Wildward: the map, the tools and the creatures as one Phaser scene (README section 7). It only draws. Phaser is passed in by the
   engine, never imported (DI-17). The map is one image, painted again when the screen's size changes; in a wide place it lies a quarter turn round
   (north to the left), so it fills a phone on its side too. */
import {paintMap} from './paint.js';
import {drawCreatures} from './creatures.js';
import {drawTools} from './tools.js';

export const SCENE = 'dz-map';
let runs = 0;   // each scene's texture gets its own name: Play again adds a new scene before the old one is gone

/* view: map; run (sim/run.js); showing(tool) -> the junction it is being placed at, or null; place() -> the box to show the map in, in CSS pixels relative to the stage; fit (the engine's);
   between() -> how far the time is from the simulation's last step to its next, 0 to 1;
   painted(canvas, turned): the map has new paint or has turned; laid(box, k, turned): where the map lies now, in CSS pixels
   relative to the stage, k of them to a unit; shown: set to {x, y, width, height, turned}, page pixels. */
export function mapScene(Phaser, view) {
  return class MapScene extends Phaser.Scene {
    constructor() { super(SCENE); }

    create() {
      this.texture = `dz${runs++}`;
      this.land = this.add.container(0, 0);   // the map and all on it, in the map's units; it lies on its side as one
      this.tools = drawTools(this, view.run, view.map, this.land, this.texture, view.showing);
      this.creatures = drawCreatures(this, view.run.world, view.map, this.land, this.texture);
      const layout = () => this.layout();
      this.scale.on('resize', layout);
      const wipe = () => { this.scale.off('resize', layout); this.creatures.destroy(); this.tools.destroy(); if (this.textures.exists(this.texture)) this.textures.remove(this.texture); };
      this.events.once('shutdown', wipe);
      this.events.once('destroy', wipe);
      this.layout();
    }

    layout() {
      const {width: w, height: h} = view.map, cv = this.game.canvas, at = view.place(), turned = at.width > at.height;
      const [across, down] = turned ? [h, w] : [w, h], k = Math.min(at.width / across, at.height / down);   // CSS pixels a unit
      if (!(k > 0)) return;
      const box = {x: at.x + (at.width - across * k) / 2, y: at.y + (at.height - down * k) / 2, width: across * k, height: down * k};
      const px = Math.min(4, k * this.scale.width / cv.clientWidth), size = [box.x, box.y, k, px, turned].join();
      if (size === this.size) return;
      this.size = size;
      view.fit(this.cameras.main, box);
      if (px !== this.px) {
        this.px = px;
        if (this.image) this.image.destroy();
        if (this.textures.exists(this.texture)) this.textures.remove(this.texture);
        this.paint = paintMap(view.map, px);
        this.textures.addCanvas(this.texture, this.paint);
        this.image = this.add.image(0, 0, this.texture).setOrigin(0).setDisplaySize(w, h);
        this.land.addAt(this.image, 0);
        this.creatures.paint(view.map, px);
        this.tools.paint(px);
      }
      this.land.setPosition(0, turned ? w : 0).setRotation(turned ? -Math.PI / 2 : 0);
      view.painted(this.paint, turned);
      view.laid(box, k, turned);
      const c = cv.getBoundingClientRect();
      view.shown = {x: c.left + box.x, y: c.top + box.y, width: box.width, height: box.height, turned};
    }

    update() { this.tools.draw(); this.creatures.draw(view.between()); }
  };
}
