/* The look (README 5.2): misty and dark, amber only for light. Colours for the Phaser scenes (the panel's are in frame.css) and
   the sky's key colours for each part of the turn. Drawn in code, no image files. */
export const C = {
  bg: 0x0a0e0c, panel: 0x111815, panel2: 0x18211d, line: 0x2d3a34,
  ink: '#d4dcd3', dim: '#87958d', faint: '#56645d', accent: 0xcf9442, accentS: '#e0a957',
  healthy: 0xc3ccc2, sick: 0xbf672f, crit: 0xb3312a, dead: 0x5b6460, rec: 0x7da587, fled: 0x8aa0b8,
  road: 0x46554e, farRoad: 0x5f7068, place: 0x0f1512, ring: 0x60786c, quar: 0xa8473a, ink0: 0x040505,
  shroud: 0xb9b4a6, mound: 0x2a2620,
};
export const SANS = '-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

// the sky follows the turn: a cold dawn with a low amber horizon, a grey day that warms as hours are spent, an amber dusk,
// a near-black night where lit windows glow brightest. win: window glow; fire: pyre and torches (0 out, 1 lit)
export const SKY = {
  night: {top: 0x070a0c, bot: 0x020303, hz: 0x1a1208, hzA: 0.05, fog: 0x7f9a92, fogA: 0.035, cl: 0x020403, clA: 0.55, win: 1.0, fire: 1},
  dawn: {top: 0x2c3842, bot: 0x0b0e0f, hz: 0xd58c48, hzA: 0.24, fog: 0xbccec7, fogA: 0.09, cl: 0x121920, clA: 0.42, win: 0.55, fire: 0.18},
  morning: {top: 0x5d6c6d, bot: 0x161c1b, hz: 0xdfe6dc, hzA: 0.07, fog: 0xc8d4d1, fogA: 0.075, cl: 0x2b3335, clA: 0.34, win: 0.18, fire: 0},
  evening: {top: 0x55554c, bot: 0x131411, hz: 0xd29550, hzA: 0.2, fog: 0xbcbcaa, fogA: 0.06, cl: 0x282722, clA: 0.36, win: 0.38, fire: 0},
  dusk: {top: 0x2e2822, bot: 0x060504, hz: 0xcf6a2a, hzA: 0.34, fog: 0xaa8e70, fogA: 0.055, cl: 0x0c0a08, clA: 0.46, win: 0.85, fire: 1},
};
const COLOURS = ['top', 'bot', 'hz', 'fog', 'cl'];
export const lerpC = (a, b, t) => {
  let o = 0;
  for (const sh of [16, 8, 0]) o |= Math.round(((a >> sh) & 255) + ((((b >> sh) & 255) - ((a >> sh) & 255)) * t)) << sh;
  return o;
};
export const mixSky = (a, b, t) => {
  const o = {};
  for (const k in a) o[k] = COLOURS.includes(k) ? lerpC(a[k], b[k], t) : a[k] + (b[k] - a[k]) * t;
  return o;
};
export const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* A small seeded generator for looks only (trees, clouds): the same every run, never the rules' seed. */
export function looks(seed) { let x = seed; return () => (x = (x * 16807) % 2147483647) / 2147483647; }
