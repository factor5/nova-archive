/* Wildward: the map, the tools and the creatures as one Phaser scene (README section 7). It only draws. Phaser is passed in by the
   engine, never imported (DI-17). The map is one image, painted again when the screen's size or the look changes; in a wide place it lies a quarter turn round
   (north to the left), so it fills a phone on its side too. */
import {paintMap} from './paint.js';
import {drawCreatures} from './creatures.js';
import {drawGuardian} from './guardian.js';
import {drawGiant} from './giant.js';
import {drawBurrowers} from './burrower.js';
import {drawSam} from './sam.js';
import {drawTools} from './tools.js';
import {FADE, landAt} from '../tuning.js';

export const SCENE = 'dz-map';
let painted = 0;   // each picture of the map gets its own name
let runs = 0;   // each scene's texture gets its own name: Play again adds a new scene before the old one is gone

/* view: map; look(): the look to show (lookAt, ../tuning.js), the same object until it changes; run (sim/run.js); sam(): whether Sam is there; showing(tool) -> the junction it is being placed at, or null; place() -> the box to show the map in, in CSS pixels relative to the stage; fit (the engine's);
   between() -> how far the time is from the simulation's last step to its next, 0 to 1;
   painted(canvas, turned): the map has new paint or has turned; laid(box, k, turned): where the map lies now, in CSS pixels
   relative to the stage, k of them to a unit; shown: set to {x, y, width, height, turned}, page pixels; lookShown: set to
   the look the map has now. The land itself may change too: run.world.map. */
export function mapScene(Phaser, view) {
  return class MapScene extends Phaser.Scene {
    constructor() { super(SCENE); }

    create() {
      this.texture = `dz${runs++}`;
      this.land = this.add.container(0, 0);   // the map and all on it, in the map's units; it lies on its side as one
      this.burrowers = drawBurrowers(this, view.run.world, this.land, this.texture);
      this.tools = drawTools(this, view.run, view.map, this.land, this.texture, view.showing);
      this.guardian = drawGuardian(this, view.run.world, this.land, this.texture);
      this.creatures = drawCreatures(this, view.run.world, view.map, this.land, this.texture);
      this.giant = drawGiant(this, view.run, view.map, this.land, this.texture);
      this.sam = drawSam(this, view.run.world, view.map, this.land, this.texture, view.sam);
      const layout = () => this.layout();
      this.scale.on('resize', layout);
      const wipe = () => { this.scale.off('resize', layout); this.creatures.destroy(); this.guardian.destroy(); this.giant.destroy(); this.burrowers.destroy(); this.tools.destroy(); this.sam.destroy(); for (const land of [this.old, this.now]) this.drop(land); };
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
        this.show();
      }
      this.land.setPosition(0, turned ? w : 0).setRotation(turned ? -Math.PI / 2 : 0);
      view.painted(this.now.paint, turned);
      view.laid(box, k, turned);
      const c = cv.getBoundingClientRect();
      view.shown = {x: c.left + box.x, y: c.top + box.y, width: box.width, height: box.height, turned};
    }

    drop(land) { if (!land) return; this.tweens.killTweensOf(land.image); land.image.destroy(); if (this.textures.exists(land.key)) this.textures.remove(land.key); }

    /* Paints the map as it looks now. With `slowly`, the old picture lies on the new one and fades away. */
    show(slowly) {
      const {width: w, height: h} = view.map, look = view.look(), {world} = view.run, key = `${this.texture}-land${painted++}`, paint = paintMap(world.map, this.px, look);
      const add = () => { this.textures.addCanvas(key, paint); this.now = {key, paint, image: this.add.image(0, 0, key).setOrigin(0).setDisplaySize(w, h)}; this.land.addAt(this.now.image, 0); };
      this.drop(this.old);
      this.old = slowly ? this.now : this.drop(this.now);
      if (!slowly) add();   // the creatures' meadows go right above the picture that lies there
      this.creatures.paint(world.map, this.px, landAt(look.land));
      this.guardian.paint(this.px);
      this.burrowers.paint(this.px);
      this.tools.paint(this.px, look.age);
      this.giant.paint(this.px);
      this.sam.paint(this.px);
      if (slowly) {
        add();
        this.tweens.add({targets: this.old.image, alpha: 0, duration: FADE * 1000, onComplete: () => { this.drop(this.old); this.old = null; }});
      }
      view.lookShown = look;
      this.landShown = world.map;
    }

    update() {
      if (this.now && (view.look() !== view.lookShown || view.run.world.map !== this.landShown)) { this.show(true); view.painted(this.now.paint, view.shown.turned); }
      this.sam.draw(); this.tools.draw(); this.guardian.draw(view.between()); this.burrowers.draw(view.between()); this.creatures.draw(view.between()); this.giant.draw(view.between());
    }
  };
}
