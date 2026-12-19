/* Long Tour: the look (README 4.7 and 10.6), the same as the KAPLAY build: a cold palette, shapes drawn in code, text in
   monospace. Colours as numbers for Phaser Graphics and as CSS strings for Phaser Text. The HTML card's colours are in
   frame.css (the same values). */
export const C = {
  space: 0x0e121a, star: 0xdce4f0, player: 0xf0ece2, amber: 0xffb02e, ink: 0x080a0e,
  enemy: 0x60d6c4, enemyDk: 0x1e5a54, shield: 0xaaf0ff, warn: 0xff5a5a,
  stasis: 0x6e50a0, stasisLine: 0xb496e6, text: 0xe8eaee, dim: 0x969eaa, card: 0x262c38,
  strike: 0xffb02e,   // strikes: the frame's amber, which stands out against the cold palette (README 4.8)
};
export const css = n => '#' + n.toString(16).padStart(6, '0');
export const FONT = 'monospace';

/* A small seeded generator for looks only (stars, the screen shake): seeded from the run's seed, never the rules' streams. */
export function looks(seed) {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
