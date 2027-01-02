/* Wildward: the pictures in the How to play panel (README sections 7 and 16): one beside each line of `helpMore` (game.json), in the
   same order, painted with the game's own drawing. The engine writes the words and calls panel() (../game.js) once they stand. */
import {MAP} from '../sim/map.js';
import {C, KEY_SPAN, MOOD, RING} from '../tuning.js';
import {mark, portrait} from './creatures.js';
import {guardianMark, guardianPicture} from './guardian.js';
import {toolPicture, turretPicture} from './built.js';
import {paintMap} from './paint.js';
import {KEY} from './text.js';

const SIZE = 44, SPAN = 34, css = ([r, g, b]) => `rgb(${r},${g},${b})`;   // SIZE: CSS pixels; SPAN: the map's units across it
let map = null, look = null;   // map: painted for one look (lookAt, ../tuning.js), and again when that has changed

/* Each paints a square of SPAN units, its middle at (0, 0). */
const PAINT = {
  grazers: c => portrait(c, 'grazers'),
  hunter: c => portrait(c, 'hunter'),
  light: c => toolPicture(c, 'light', look.age),
  siren: c => toolPicture(c, 'siren', look.age),
  barricade: c => toolPicture(c, 'barred', look.age),
  deadEnd(c) {   // the barricade, and a herd behind it
    c.save(); c.translate(5, 7); c.scale(0.7, 0.7); portrait(c, 'grazers'); c.restore();
    c.save(); c.translate(-2, -7); c.scale(0.75, 0.75); PAINT.barricade(c); c.restore();
  },
  trap: c => toolPicture(c, 'trap-hunter', look.age),
  cry(c) {   // the trap with a Grazer in it, and its cries
    c.lineWidth = 1.8; c.strokeStyle = css(C.sign); for (const r of [13, 16]) { c.beginPath(); c.arc(0, -2, r, -2.4, -0.7); c.stroke(); }
    c.save(); c.translate(0, 3); c.scale(0.75, 0.75); toolPicture(c, 'trap-grazers', look.age); c.restore();
  },
  guardian: c => portrait(c, 'guardian'),
  burrower: c => portrait(c, 'burrower'),
  shadow: c => portrait(c, 'shadow'),
  turnsBack(c) {   // the siren, and a worm that goes the other way
    c.save(); c.translate(6, 5); c.scale(-0.56, 0.56); portrait(c, 'burrower'); c.restore();
    c.save(); c.translate(9, -8); c.scale(0.6, 0.6); toolPicture(c, 'siren', look.age); c.restore();
  },
  rage(c) { c.save(); c.scale(0.62, 0.62); c.translate(-4, 6); guardianPicture(c, 'guardian-angry'); c.restore(); c.save(); c.translate(9, -9); guardianMark(c, 'rage'); c.restore(); },
  angry(c) { c.save(); c.scale(0.85, 0.85); portrait(c, 'angry'); portrait(c, 'hunter'); c.translate(10, -10); mark(c, 'anger'); c.restore(); },
  redWave(c) {   // the siren, and the rings that run out from it
    c.strokeStyle = css(MOOD.angry); for (const [r, w] of [[10, 2.6], [15, 1.6]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); }
    c.save(); c.scale(0.62, 0.62); PAINT.siren(c); c.restore();
  },
  hurt(c) { c.save(); c.scale(0.66, 0.66); guardianPicture(c, 'guardian', true); c.restore(); },
  sirens(c) { for (const [x, y] of [[-8, -4], [8, 5]]) { c.save(); c.translate(x, y); c.scale(0.68, 0.68); PAINT.siren(c); c.restore(); } },
  move(c) {   // a light on its way to another junction
    c.save(); c.translate(-7, 7); c.scale(0.7, 0.7); toolPicture(c, 'light', look.age); c.restore();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([3, 3]); c.beginPath(); c.arc(10, -10, 5, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(-1, 1); c.lineTo(5, -5); c.stroke();
  },
  feed(c) {   // a herd at a light, and a Hunter on its way there
    for (const [name, x, y] of [['grazers', 6, 6], ['hunter', -8, -8]]) { c.save(); c.translate(x, y); c.scale(0.62, 0.62); portrait(c, name); c.restore(); }
    c.save(); c.translate(9, -8); c.scale(0.5, 0.5); toolPicture(c, 'light', look.age); c.restore();
  },
  follow(c) {   // the siren beside a gate
    PAINT.gate(c);
    c.save(); c.translate(-9, -8); c.scale(0.62, 0.62); toolPicture(c, 'siren', look.age); c.restore();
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
  marks(c) { ['patience', 'prey', 'siren', 'shock'].forEach((why, i) => { c.save(); c.translate(i % 2 ? 8 : -8, i < 2 ? -8 : 8); mark(c, why); c.restore(); }); },
  gate(c) {
    const px = 2, {x, y} = KEY.find(k => k.id === 'gate'), s = KEY_SPAN * px;
    map ||= paintMap(MAP, px, look);
    c.drawImage(map, x * px - s / 2, y * px - s / 2, s, s, -SPAN / 2, -SPAN / 2, SPAN, SPAN);
  },
  turret(c) { turretPicture(c, look.age, -Math.PI / 4); },
  electric(c) {   // lightning before a gate
    PAINT.gate(c);
    c.lineJoin = c.lineCap = 'round';
    for (const [width, colour] of [[5.5, C.outline], [3, C.shock]]) { c.lineWidth = width; c.strokeStyle = css(colour); c.beginPath(); for (const p of [[4, -15], [-4, -4], [4, -4], [-3, 9]]) c.lineTo(...p); c.stroke(); }
  },
  party(c) {   // a Hunter in the sights
    portrait(c, 'hunter');
    for (const [width, colour] of [[4, C.outline], [2, C.siren]]) {
      c.lineWidth = width; c.strokeStyle = css(colour); c.beginPath(); c.arc(0, 0, 12, 0, Math.PI * 2); c.stroke();
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.beginPath(); c.moveTo(x * 9, y * 9); c.lineTo(x * 15, y * 15); c.stroke(); }
    }
  },
  blast(c) {   // the siren, and its sound
    c.save(); c.translate(-3, 2); PAINT.siren(c); c.restore();
    c.lineWidth = 2; c.strokeStyle = css(C.siren); for (const r of [7, 11]) { c.beginPath(); c.arc(5, -6, r, -0.7, 0.7); c.stroke(); }
  },
  leaf(c) {   // the mark of what harms the valley
    c.lineJoin = c.lineCap = 'round'; c.lineWidth = 2; c.strokeStyle = '#d2607c'; c.fillStyle = '#1b1420';
    c.beginPath(); c.moveTo(-9, 9); c.quadraticCurveTo(-11, -9, 11, -11); c.quadraticCurveTo(11, 9, -7, 7); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-12, 12); c.lineTo(4, -4); c.stroke();
  },
  speed(c) { c.fillStyle = css(C.lamp); c.strokeStyle = css(C.outline); c.lineWidth = 3; c.lineJoin = 'round'; for (const x of [-10, 1]) { c.beginPath(); c.moveTo(x, -8); c.lineTo(x + 10, 0); c.lineTo(x, 8); c.closePath(); c.stroke(); c.fill(); } },
};
/* The picture of each line of `helpMore`. */
export const PICTURES = ['grazers', 'hunter', 'light', 'siren', 'barricade', 'deadEnd', 'guardian', 'rage', 'trap', 'cry', 'sirens', 'burrower', 'turnsBack', 'redWave', 'angry', 'shadow', 'move', 'ring', 'marks', 'gate', 'speed', 'feed', 'follow', 'leaf', 'turret', 'electric'];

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
/* For an offer that changes the land: the whole map, small, as it is now, with a ring round the place. */
export function mapOf(land, place, now, turned) {
  const paint = paintMap(land, 0.5, now), cv = document.createElement('canvas'), c = cv.getContext('2d');
  [cv.width, cv.height] = turned ? [paint.height, paint.width] : [paint.width, paint.height];
  cv.className = 'dzplace';
  cv.setAttribute('aria-hidden', 'true');
  if (turned) { c.translate(0, cv.height); c.rotate(-Math.PI / 2); }
  c.drawImage(paint, 0, 0);
  c.scale(0.5, 0.5);
  for (const [width, colour] of [[20, C.outline], [11, C.lamp]]) { c.lineWidth = width; c.strokeStyle = css(colour); c.beginPath(); c.ellipse(place.x, place.y, place.rx + 12, place.ry + 12, 0, 0, Math.PI * 2); c.stroke(); }
  return cv;
}
export function dressHowTo(el, now) {
  [...el.querySelectorAll('p')].slice(-PICTURES.length).forEach((p, i) => { p.classList.add('dzhow'); p.prepend(pictureOf(PICTURES[i], now)); });
}
