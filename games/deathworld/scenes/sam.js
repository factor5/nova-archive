/* Wildward: Sam Strong (README section 33), a wanderer with a green hood and a red scarf: his picture on the diary's pages and in the
   report, and himself on the map, beside the gate. He only watches: no animal notices him. */
import {SAM_DRAWN} from '../tuning.js';

const TAU = Math.PI * 2, INK = 'rgb(20,18,15)', HOOD = '#3f5c4a', COAT = '#4b6a52', SCARF = '#a8543c', PACK = '#8a6a44', SKIN = '#c9946c', SHADE = '#a8754f', HAIR = '#2a1d16';
/* A shape: filled, and with an edge of that width; `d` as in an SVG path. */
function shape(c, d, fill, ink = 2.2, edge = INK) {
  const p = new Path2D(d);
  c.lineJoin = c.lineCap = 'round';
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (ink) { c.strokeStyle = edge; c.lineWidth = ink; c.stroke(p); }
}
const oval = (c, x, y, rx, ry, fill, ink = 2.2) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill(); if (ink) { c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); } };

/* Head and shoulders, about 90 wide and 105 high, the middle of his face at (0, 0). */
function bust(c) {
  oval(c, 0, 46, 40, 22, COAT);
  shape(c, 'M-26-4Q-30-38 0-40Q30-38 26-4Q28 22 14 34L-14 34Q-28 22-26-4z', HOOD);
  shape(c, 'M-17-8Q-18 14-8 22Q0 28 8 22Q18 14 17-8Q14-22 0-22Q-14-22-17-8z', SKIN);
  for (const k of [-1, 1]) {
    oval(c, 18 * k, 2, 3.4, 5, SKIN);
    oval(c, 7 * k, 0, 3.6, 2.9, '#f6efe0', 1.4); oval(c, 7 * k + 0.5, 0.3, 1.7, 2, '#3a5a4a', 0); oval(c, 7 * k + 0.5, 0.2, 0.9, 1, INK, 0);
  }
  shape(c, 'M-12-6.5Q-7-9-3-6M3-6Q7-9 12-6.5');
  shape(c, 'M0 1Q3.5 8-1 8.6', SHADE, 1.4);
  shape(c, 'M-5 14Q0 17 6 13.4', null, 1.4);
  shape(c, 'M-18-9Q-17-27 0-28Q17-27 18-9Q12-17 0-17Q-12-17-18-9z', '#2c4236');
  shape(c, 'M-12-12Q-4-19 3-13Q8-18 13-11', null, 5, HAIR);
  shape(c, 'M-22 20Q0 36 22 20L25 34Q0 48-25 34z', SCARF);
  shape(c, 'M8 34L16 56L26 50L18 30z', SCARF);
  shape(c, 'M-22 27Q0 41 23 27', null, 2, '#e0b56a');
  for (const k of [-1, 1]) shape(c, `M${40 * k} 62V30Q${38 * k} 22 ${30 * k} 24V62z`, PACK, 1.4);
}
/* His picture as an element, `size` CSS pixels wide and high. */
export function samPicture(size) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.className = 'dzsam';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', 'Sam Strong');
  cv.width = cv.height = size * Math.min(2, window.devicePixelRatio || 1);
  cv.style.width = cv.style.height = size + 'px';
  c.scale(cv.width / 104, cv.height / 104); c.translate(52, 43);
  bust(c);
  return cv;
}
/* From above, looking to the right, his middle at (0, 0), in the map's units. His greens are lighter than in the picture, or dark ground would hide him. */
export function figure(c) {
  oval(c, -1, 1.6, 9, 8, 'rgba(10,8,4,.45)', 0);
  shape(c, 'M-9.5-4.5H-4V4.5H-9.5z', PACK, 1.2);
  oval(c, -1, 0, 5, 8.4, '#7fb58f', 1.3);   // the shoulders
  oval(c, 4.6, 0, 2.6, 2.8, SKIN, 1);   // his face, seen from above
  shape(c, 'M5-3.8Q-3-6.4-7 0Q-3 6.4 5 3.8Q3.4 0 5-3.8z', '#a5d3ae', 1.3);   // the hood, with its tip at the back
  shape(c, 'M4.4 3.6Q0 7-3.4 5.6L-8.6 9L-6 10.4L-2 8.2Q3 8.6 6.2 4.6z', '#e2573a', 1.1);   // an end of the scarf
}

/* Draws him into the container `land` at his place, turned towards the nearest animal. here(): whether he has come to the town. */
export function drawSam(scene, world, map, land, name, here) {
  const key = `${name}-sam`, {x, y} = map.sam;
  let image = null, turn = -Math.PI / 2, last = world.t;   // he looks up the trail while nothing is there
  const drop = () => { image?.destroy(); image = null; if (scene.textures.exists(key)) scene.textures.remove(key); };
  return {
    paint(px) {
      drop();
      const cv = document.createElement('canvas'), c = cv.getContext('2d');
      cv.width = cv.height = Math.ceil(SAM_DRAWN.size * px);
      c.scale(px, px); c.translate(SAM_DRAWN.size / 2, SAM_DRAWN.size / 2); c.scale(SAM_DRAWN.size / 24, SAM_DRAWN.size / 24);   // figure() fits into 24
      figure(c);
      scene.textures.addCanvas(key, cv);
      land.addAt(image = scene.add.image(x, y, key).setDisplaySize(SAM_DRAWN.size, SAM_DRAWN.size).setRotation(turn).setVisible(here()), 1);   // right above the map, under everything else
    },
    draw() {
      const far = a => Math.hypot(a.x - x, a.y - y), near = [...world.creatures, ...world.burrowers.all, ...world.guardian?.state === 'raging' ? [world.guardian] : [], ...world.giant ? [world.giant] : []].reduce((a, b) => !a || far(b) < far(a) ? b : a, null);
      const to = near ? Math.atan2(near.y - y, near.x - x) : -Math.PI / 2, off = Math.atan2(Math.sin(to - turn), Math.cos(to - turn));
      turn += off * Math.min(1, Math.max(0, world.t - last) * SAM_DRAWN.turns);
      last = world.t;
      image.setVisible(here()).setRotation(turn);
    },
    destroy: drop,
  };
}
