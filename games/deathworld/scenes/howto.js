/* Wildward: the pictures in the How to play panel (README sections 7 and 16): one beside each line of `helpMore` (game.json), in the
   same order, painted with the game's own drawing. The engine writes the words and calls panel() (../game.js) once they stand. */
import {MAP} from '../sim/map.js';
import {C, KEY_SPAN, LOOKS, MOOD, RING} from '../tuning.js';
import {mark, portrait} from './creatures.js';
import {toolPicture} from './built.js';
import {paintMap} from './paint.js';
import {KEY} from './text.js';

const SIZE = 44, SPAN = 34, css = ([r, g, b]) => `rgb(${r},${g},${b})`;   // SIZE: CSS pixels; SPAN: the map's units across it
let map = null, look = 0;   // map: painted for one look, a row of LOOKS (../tuning.js), and again when that has changed

/* Each paints a square of SPAN units, its middle at (0, 0). */
const PAINT = {
  grazers: c => portrait(c, 'grazers'),
  hunter: c => portrait(c, 'hunter'),
  light: c => toolPicture(c, 'light', LOOKS[look].age),
  siren: c => toolPicture(c, 'siren', LOOKS[look].age),
  move(c) {   // a light on its way to another junction
    c.save(); c.translate(-7, 7); c.scale(0.7, 0.7); toolPicture(c, 'light', LOOKS[look].age); c.restore();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([3, 3]); c.beginPath(); c.arc(10, -10, 5, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(-1, 1); c.lineTo(5, -5); c.stroke();
  },
  feed(c) {   // a herd at a light, and a Hunter on its way there
    for (const [name, x, y] of [['grazers', 6, 6], ['hunter', -8, -8]]) { c.save(); c.translate(x, y); c.scale(0.62, 0.62); portrait(c, name); c.restore(); }
    c.save(); c.translate(9, -8); c.scale(0.5, 0.5); toolPicture(c, 'light', LOOKS[look].age); c.restore();
  },
  follow(c) {   // the siren beside a gate
    PAINT.gate(c);
    c.save(); c.translate(-9, -8); c.scale(0.62, 0.62); toolPicture(c, 'siren', LOOKS[look].age); c.restore();
  },
  later(c) {   // a herd, and a Hunter behind it that is still pale
    c.save(); c.translate(6, 6); c.scale(0.7, 0.7); portrait(c, 'grazers'); c.restore();
    c.save(); c.globalAlpha = 0.5; c.translate(-7, -8); c.scale(0.7, 0.7); portrait(c, 'hunter'); c.restore();
  },
  ring(c) {   // some of its patience is gone
    portrait(c, 'hunter');
    c.lineWidth = 3.4; c.strokeStyle = 'rgba(12,14,10,.8)'; c.beginPath(); c.arc(0, 0, RING.hunter + 1.5, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 1.8; c.strokeStyle = css(MOOD.calm); c.beginPath(); c.arc(0, 0, RING.hunter + 1.5, Math.PI * 0.2, Math.PI * 1.5); c.stroke();
  },
  marks(c) { ['patience', 'prey', 'siren'].forEach((why, i) => { c.save(); c.translate([-9, 9, 0][i], [-7, -7, 9][i]); mark(c, why); c.restore(); }); },
  gate(c) {
    const px = 2, {x, y} = KEY.find(k => k.id === 'gate'), s = KEY_SPAN * px;
    map ||= paintMap(MAP, px, look);
    c.drawImage(map, x * px - s / 2, y * px - s / 2, s, s, -SPAN / 2, -SPAN / 2, SPAN, SPAN);
  },
  speed(c) { c.fillStyle = css(C.lamp); c.strokeStyle = css(C.outline); c.lineWidth = 3; c.lineJoin = 'round'; for (const x of [-10, 1]) { c.beginPath(); c.moveTo(x, -8); c.lineTo(x + 10, 0); c.lineTo(x, 8); c.closePath(); c.stroke(); c.fill(); } },
};
/* The picture of each line of `helpMore`. */
export const PICTURES = ['grazers', 'hunter', 'light', 'siren', 'move', 'ring', 'marks', 'gate', 'speed', 'feed', 'follow'];

/* A canvas with one of them, in the look `now`; the story's cards (cards.js) show them too. */
export function pictureOf(name, now) {
  if (now !== look) { look = now; map = null; }
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = cv.height = SIZE * Math.min(2, window.devicePixelRatio || 1);
  cv.setAttribute('aria-hidden', 'true');
  c.translate(cv.width / 2, cv.height / 2); c.scale(cv.width / SPAN, cv.height / SPAN);
  PAINT[name](c);
  return cv;
}
export function dressHowTo(el, now) {
  [...el.querySelectorAll('p')].slice(-PICTURES.length).forEach((p, i) => { p.classList.add('dzhow'); p.prepend(pictureOf(PICTURES[i], now)); });
}
