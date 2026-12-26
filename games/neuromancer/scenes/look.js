/* Icebreaker: the canvas's colours and the drawing helpers both scenes share (README 4.6 and 10.6). ICE types are told apart by
   shape and motion as well as colour. Phaser is never imported: the scenes pass in their Graphics and camera. */
const rgb = (r, g, b) => (r << 16) | (g << 8) | b;

export const COL = {
  tile: rgb(11, 18, 32), edge: rgb(24, 40, 60), ink: rgb(2, 3, 5),
  cyan: rgb(34, 211, 238), dim: rgb(20, 110, 130), mag: rgb(255, 62, 200),
  red: rgb(179, 18, 46), redHi: rgb(255, 70, 90), frost: rgb(207, 232, 255),
  text: rgb(216, 246, 255), mute: rgb(120, 150, 170),
};
export const css = c => '#' + c.toString(16).padStart(6, '0');
export const FONT = 'monospace';

const corner = (w, h, r) => Math.min(r, w / 2, h / 2);
export function fillBox(g, x, y, w, h, r, color, alpha = 1) {
  if (w > 0) g.fillStyle(color, alpha).fillRoundedRect(x, y, w, h, corner(w, h, r));
}
export const strokeBox = (g, x, y, w, h, r, width, color) => g.lineStyle(width, color, 1).strokeRoundedRect(x, y, w, h, corner(w, h, r));
export const line = (g, x1, y1, x2, y2, width, color) => g.lineStyle(width, color, 1).lineBetween(x1, y1, x2, y2);

/* A filled shape through points [[x, y], ...], with an outline if given one ({width, color}). */
export function shape(g, points, color, outline) {
  const pts = points.map(([x, y]) => ({x, y}));
  g.fillStyle(color, 1).fillPoints(pts, true);
  if (outline) g.lineStyle(outline.width, outline.color, 1).strokePoints(pts, true, true);
}

/* Run a scene in CSS pixels (its camera's zoom is the pixel ratio), and call draw() before every render, also while the engine
   has paused the scene, so turning the phone on the pause screen lays the grid out again. */
export function inCssPixels(scene, dpr, draw) {
  const refit = () => scene.cameras.main.setViewport(0, 0, scene.scale.width, scene.scale.height).setOrigin(0, 0).setZoom(dpr()).setScroll(0, 0);
  refit();
  scene.scale.on('resize', refit);
  scene.game.events.on('poststep', draw);
  // 'destroy', not 'shutdown': the glue removes its scenes, and Phaser does not shut a removed scene down first
  scene.events.once('destroy', () => { scene.scale.off('resize', refit); scene.game.events.off('poststep', draw); });
}
