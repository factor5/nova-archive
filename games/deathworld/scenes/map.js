/* Deadly Zone: the map as one Phaser scene (README section 7). It only draws. Phaser is passed in by the engine, never imported
   (DI-17). The map is one image, painted again when the screen's size changes; in a wide place it lies a quarter turn round
   (north to the left), so it fills a phone on its side too. */
import {paintMap} from './paint.js';

export const SCENE = 'dz-map';
let runs = 0;   // each scene's texture gets its own name: Play again adds a new scene before the old one is gone

/* view: map; place() -> the box to show the map in, in CSS pixels relative to the stage; fit (the engine's);
   painted(canvas, turned): the map has new paint or has turned; shown: set to {x, y, width, height, turned}, page pixels. */
export function mapScene(Phaser, view) {
  return class MapScene extends Phaser.Scene {
    constructor() { super(SCENE); }

    create() {
      this.texture = `dz${runs++}`;
      const layout = () => this.layout();
      this.scale.on('resize', layout);
      const wipe = () => { this.scale.off('resize', layout); if (this.textures.exists(this.texture)) this.textures.remove(this.texture); };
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
        this.image = this.add.image(0, 0, this.texture);
      }
      this.image.setPosition(across / 2, down / 2).setDisplaySize(w, h).setRotation(turned ? -Math.PI / 2 : 0);
      view.painted(this.paint, turned);
      const c = cv.getBoundingClientRect();
      view.shown = {x: c.left + box.x, y: c.top + box.y, width: box.width, height: box.height, turned};
    }
  };
}
