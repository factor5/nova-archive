/* The circuits on Network's wafers: a processor's floor plan, or fine tracks over a field of contacts. How they look is in parts.js; here
   is only where they lie, in cells from the wafer's middle. */
import {TAU, hash, lerp, stencil} from '../kit.js';

/* Tracks that run straight and turn by 45 degrees, each ending in a pad: how much of the point (x, y) one covers, 0 to 1. The mask is
   drawn the first time it is asked for. */
let mask = null;
export const tracksAt = (x, y) => (mask || (mask = stencil(1, 1, drawTracks)))(x, y);
function drawTracks(g) {
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = .009;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 9; i++) {
      const u = -.42 + i * .029, long = .05 + .03 * i + .03 * hash(side, i, 41), slant = .09 + .012 * i, y = -.44 + long, end = y + slant + .02 + .09 * hash(side, i, 43);
      g.beginPath(); g.moveTo(u, -.45); g.lineTo(u, y); g.lineTo(u + slant, y + slant); g.lineTo(u + slant, end); g.stroke();
      g.beginPath(); g.arc(u + slant, end, .0125, 0, TAU); g.fill();
    }
    g.rotate(TAU / 4);
  }
}

/* The block of the floor plan at (x, y): the square split in two again and again. id: its number; e: how far inside its edge the point
   is; across, along: the same from its first corner, turned so that some blocks' lines run down and others' across. */
export function blockAt(x, y) {
  let left = -.41, top = -.41, right = .41, bottom = .41, id = 1;
  for (let k = 0; k < 6; k++) {
    const share = .32 + .36 * hash(id, k, 78);
    if ((right - left < .13 && bottom - top < .13) || (k > 3 && hash(id, k, 77) < .3)) break;
    let second;
    if (right - left > bottom - top) { const m = lerp(left, right, share); second = x >= m; if (second) left = m; else right = m; }
    else { const m = lerp(top, bottom, share); second = y >= m; if (second) top = m; else bottom = m; }
    id = id * 2 + (second ? 1 : 0);
  }
  const down = hash(id, 7, 81) < .5;
  return {id, e: Math.min(x - left, right - x, y - top, bottom - y), across: down ? x - left : y - top, along: down ? y - top : x - left};
}
