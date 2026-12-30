/* Wildward: the frame is the planet's voice (README section 19): a plant in the top left corner and an animal in the top right one,
   both peaceful, wary or furious, small leaves in the bottom corners, and the frame's colours, all as the wave's look says
   (../tuning.js, LOOKS and frameAt). SVG in the engine's own corner elements; frame.css places them and fades the change. */
import {FADE, LOOKS, frameAt} from '../tuning.js';

const INK = '#120d16', TOOTH = '#fffbe8';
const shape = (d, fill, line = INK, width = 2, more = '') => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
const flat = (d, fill) => `<path d="${d}" fill="${fill}"/>`, stroke = (d, line, width) => shape(d, 'none', line, width);
const oval = (x, y, rx, ry, fill, line = 'none', width = 0, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${line}" stroke-width="${width}" ${more}/>`;
const at = (x, y, turn, what) => `<g transform="translate(${x} ${y}) rotate(${turn})">${what}</g>`;
const both = side => side(-1) + side(1);   // the left half and the right one

/* The colours by mood: peaceful, wary, furious. */
const LEAVES = [{stem: '#3f7d3a', leaf: '#58a04a', lit: '#8fd062', long: 20}, {stem: '#6d6234', leaf: '#8a7638', lit: '#b89a4c', long: 17}, {stem: '#4b2f63', leaf: '#5b3a78', lit: '#8a5aa8', long: 18}];
const BEAST = [
  {skin: '#5f9e86', lit: '#93cdae', dark: '#3c6e5f', belly: '#e6e8bd', horn: '#f0e2b8', tilt: 14},
  {skin: '#7a7350', lit: '#a89c68', dark: '#4c472f', belly: '#cfc28e', horn: '#d8c790', tilt: 8},
  {skin: '#4a3560', lit: '#7a5a96', dark: '#281a38', belly: '#8d5a78', horn: '#cbbfd6', tilt: 10},
];

function leaf(mood, x, y, turn, long = LEAVES[mood].long) {
  const {leaf, lit} = LEAVES[mood], l = f => long * f;
  if (mood === 2) return at(x, y, turn, shape(`M0 0L${l(.25)} -5L${l(.35)} -2L${l(.6)} -7L${l(.66)} -2L${l(1.05)} 0L${l(.6)} 4L${l(.3)} 3Z`, leaf, INK, 1.4) + stroke(`M2 0L${l(.8)} 0`, lit, 1.2));
  const deep = mood ? 6 : 9;
  return at(x, y, turn, shape(`M0 0C${l(.25)} ${-deep} ${l(.7)} ${-deep} ${long} ${mood ? 3 : 0}C${l(.7)} ${deep * .8} ${l(.25)} ${deep * .8} 0 0Z`, leaf, INK, 1.5)
    + flat(`M2 0C${l(.3)} ${-deep * .6} ${l(.65)} ${-deep * .6} ${l(.9)} 0Z`, lit));
}
const stem = (mood, d, width) => stroke(d, INK, width + 3) + stroke(d, LEAVES[mood].stem, width);
/* Two shoots along the frame, from the corner at (0, 0). */
const shoots = mood => stem(mood, 'M0 6C30 2 58 8 92 6', 4) + stem(mood, 'M6 0C2 30 8 58 6 92', 4)
  + [[22, 6, 35], [40, 6, -18], [56, 7, 40], [72, 7, -14], [86, 6, 30], [6, 24, 55], [6, 42, 108], [7, 58, 48], [7, 74, 104], [6, 88, 58]].map(l => leaf(mood, ...l)).join('');

function flower(x, y, r, colour, petals) {
  const ring = Array.from({length: petals}, (_, i) => i * 2 * Math.PI / petals).map(a => oval(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .62, r * .62, colour, '#8a3f66', 1));
  return ring.join('') + oval(x, y, r * .72, r * .72, '#ffd75a', '#8a5a1a', 1.2);
}
const BLOSSOM = [
  () => stem(0, 'M2 2C18 14 30 24 40 42', 5) + leaf(0, 20, 17, 80, 22) + leaf(0, 24, 20, 5, 22) + flower(43, 45, 10, '#ff9fcf', 7) + flower(74, 20, 4.6, '#fff2fa', 5) + flower(20, 74, 4.6, '#fff2fa', 5),
  () => stem(1, 'M2 2C18 14 32 22 36 36C38 44 36 50 32 54', 4.5) + leaf(1, 20, 16, 86) + leaf(1, 26, 20, 8)
    + shape('M32 50C42 48 48 56 44 66C40 62 38 68 33 66C28 68 26 62 21 64C18 54 24 48 32 50Z', '#a06a58', INK, 1.7) + shape('M26 52C30 47 38 48 40 53C36 56 30 56 26 52Z', '#6d6234', INK, 1.4)
    + stroke('M58 34L60 38M66 46L63 49', '#8a7638', 2),   // two petals that fall
  () => {   // the flower has become a mouth
    const teeth = [[7, -5, 150], [13, -8.6, 155], [19, -12, 160]], tooth = shape('M-2.4 0L0 -7L2.4 0Z', TOOTH, INK, .9);
    return stem(2, 'M2 2C18 12 28 18 36 30', 6.5) + [[14, 10, -30], [24, 17, -25], [16, 14, 130], [27, 24, 140]].map(([x, y, a]) => at(x, y, a, shape('M-3 0L0 -10L3 0Z', LEAVES[2].stem, INK, 1.3))).join('')
      + at(46, 44, 45, shape('M-16 0C-14 -16 6 -24 24 -15C16 -10 8 -6 2 0Z', '#a02b48') + shape('M-16 0C-14 16 6 24 24 15C16 10 8 6 2 0Z', '#7e1f3a') + shape('M2 0C8 -6 16 -10 24 -15C20 -5 20 5 24 15C16 10 8 6 2 0Z', '#2a0812', INK, 1.4)
        + teeth.map(([x, y, a]) => at(x, y, a, tooth) + at(x, -y, 180 - a, tooth)).join('') + oval(-4, -8, 2.4, 1.6, '#e0708a') + oval(5, -13, 2, 1.4, '#e0708a') + oval(-3, 9, 2, 1.4, '#c0506a'));
  },
];

/* The beast's face, its middle at (50, 58). */
const FACE = [
  ({skin}) => both(k => oval(50 + k * 11.5, 51, 6.2, 6.6, '#fffdf0', INK, 1.6) + oval(50 + k * 10.5, 52.5, 3.6, 4.3, '#2b1c12') + oval(49.2 + k * 10.5, 50.8, 1.3, 1.4, '#fff')
      + shape(`M${50 + k * 18.5} 49C${50 + k * 16} 43 ${50 + k * 8} 43 ${50 + k * 4.6} 48C${50 + k * 8} 47 ${50 + k * 15} 47 ${50 + k * 18.5} 49Z`, skin, INK, 1.4) + oval(50 + k * 12, 69, 3, 1.8, '#f0a89a', 'none', 0, 'opacity=".7"'))
    + stroke('M41 73C45 78 55 78 59 73', INK, 1.8) + stroke('M56 76C62 80 68 80 74 77', '#4f8a3a', 2) + flower(76, 76, 3.6, '#ffc4e2', 5),
  () => both(k => oval(50 + k * 11.5, 51, 6, 5.2, '#fff3c4', INK, 1.6) + oval(50 + k * 10, 51.2, 2, 4.2, '#2b1c12') + stroke(`M${50 + k * 19} 45L${50 + k * 4.5} 49.5`, INK, 3) + shape(`M${50 + k * 6} 74.5L${50 + k * 4.6} 78.5 ${50 + k * 3} 74`, TOOTH, INK, .8))
    + stroke('M41 76C45 73 55 73 59 76', INK, 1.9),
  () => both(k => oval(50 + k * 12, 51, 8.5, 6.6, '#ff3b30', 'none', 0, 'opacity=".35"') + shape(`M${50 + k * 19.5} 45C${50 + k * 18} 54 ${50 + k * 10} 56 ${50 + k * 4.6} 52.5Z`, '#ffcf4a', INK, 1.8)
      + flat(`M${50 + k * 11.6} 48.8L${50 + k * 13} 52 ${50 + k * 11} 54.4 ${50 + k * 9.8} 51.4Z`, '#b3101c') + stroke(`M${50 + k * 21} 41L${50 + k * 4} 50.5`, INK, 3.4))
    + shape('M37 71C43 68 57 68 63 71C64 82 58 90 50 90C42 90 36 82 37 71Z', '#4a0d18') + flat('M44 86C46 80 54 80 56 86C54 89 46 89 44 86Z', '#d84a5c')
    + [[39.5, 9], [45, 5], [50, 4], [55, 5], [60.5, 9]].map(([x, long]) => shape(`M${x - 2.4} 70.4L${x} ${70 + long} ${x + 2.4} 70.4Z`, TOOTH, INK, .9)).join('') + both(k => shape(`M${48 + k * 7} 86.5L${50 + k * 7} 80 ${52 + k * 7} 86.5Z`, TOOTH, INK, .9)),
];
function beast(mood) {
  const c = BEAST[mood], {skin, lit, dark, belly, horn, tilt} = c;
  const neck = shape('M100 0L52 0C44 12 38 22 36 34L70 68C82 64 92 58 100 50Z', skin) + shape('M100 50C92 58 82 64 70 68L62 60C76 54 88 44 100 28Z', belly, INK, 1.4) + [[62, 12], [76, 14], [90, 15]].map(([x, y]) => oval(x, y, 4, 2.6, dark, 'none', 0, 'opacity=".55"')).join('');
  const [high, tip, low, root] = mood ? [34, 44, 54, 58] : [18, 22, 34, 46];   // a wary ear hangs
  const ears = both(k => mood === 2 ? shape(`M${50 + k * 17} 40L${50 + k * 44} 26L${50 + k * 34} 40L${50 + k * 46} 48L${50 + k * 32} 52L${50 + k * 36} 64L${50 + k * 18} 58Z`, '#7e2f4e')
    : shape(`M${50 + k * 16} 40C${50 + k * 30} ${high} ${50 + k * 42} ${tip} ${50 + k * 40} ${low}C${50 + k * 34} ${root} ${50 + k * 24} 54 ${50 + k * 17} 54Z`, lit));
  const horns = both(k => shape(mood === 2 ? `M${50 + k * 7} 33C${50 + k * 12} 20 ${50 + k * 24} 14 ${50 + k * 22} -2C${50 + k * 32} 12 ${50 + k * 28} 28 ${50 + k * 17} 38Z`
    : `M${50 + k * 8} 34C${50 + k * 8} 26 ${50 + k * 12} 22 ${50 + k * 13} ${mood ? 15 : 21}C${50 + k * 18} 24 ${50 + k * 19} 30 ${50 + k * 16} 37Z`, horn));
  const head = shape('M50 29C64 29 72 38 71 50C70 58 66 62 65 70C64 82 58 87 50 87C42 87 36 82 35 70C34 62 30 58 29 50C28 38 36 29 50 29Z', skin, INK, 2.2) + flat('M50 32C58 32 62 36 62 41C58 38 54 44 50 50C46 44 42 38 38 41C38 36 42 32 50 32Z', lit)
    + flat('M37 71C38 63 44 60 50 60C56 60 62 63 63 71C62 81 57 85 50 85C43 85 38 81 37 71Z', belly) + both(k => oval(50 + k * 4, 66, 1.7, 1.2, INK));
  return neck + `<g transform="translate(-5 4) rotate(${tilt} 50 50)">${ears}${horns}${head}${FACE[mood](c)}</g>`;
}

const CORNER = {tl: mood => shoots(mood) + BLOSSOM[mood](), tr: beast, bl: shoots, br: shoots};

/* Gives the game's screen `root` (.game) the frame of a look, a row of LOOKS. With `slowly` it fades from the one before. */
export function dressFrame(root, look, slowly) {
  const {land, mood} = LOOKS[look];
  root.style.setProperty('--z-fade', slowly ? `${FADE}s` : '0s');
  for (const [name, [r, g, b]] of Object.entries(frameAt(land))) root.style.setProperty(`--z-${name}`, `rgb(${r},${g},${b})`);
  if (root.dataset.mood === String(mood)) return;
  root.dataset.mood = mood;
  for (const [corner, paint] of Object.entries(CORNER)) {
    const el = root.querySelector(`.gc.${corner}`), old = [...el.children];
    el.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 100 100">${paint(mood)}</svg>`);
    const now = el.lastElementChild;
    if (!slowly) { old.forEach(o => o.remove()); continue; }
    now.animate({opacity: [0, 1]}, FADE * 1000);
    old.forEach(o => o.animate({opacity: [1, 0]}, {duration: FADE * 1000, fill: 'forwards'}).finished.then(() => o.remove(), () => {}));
  }
}
