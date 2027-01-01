/* Icebreaker: How to play as a list of what is what (README 12.7): each thing's picture, its name and what the player needs to know. The
   words are How to play's lines in game.json, in the order of THINGS, and the engine has put them in the panel already; here each gets
   its name and its picture. The pictures are of the board in use: help/<theme>.webp, one strip with a square for each of THINGS, made by
   tests/theme-viewer/help.mjs; a board with a special rule has one more square for it, the last, and its row comes after the basics.
   Without them the names and words stay. Styles in frame.css (.ibh). */
export const THINGS = [['line', 'The line'], ['core', 'The core'], ['clock', 'The poison'], ['lock', 'Locked ICE'], ['breakers', 'Icebreakers'], ['shard', 'Shards'],
  ['black', 'Black ICE'], ['frost', 'Frost']];

const stripOf = theme => new URL(`help/${theme}.webp`, import.meta.url).href;

/* Fetches the board's pictures in the background, once: the service worker keeps what it has seen, so they show offline too. */
const fetched = new Set();
export function fetchPictures(theme) {
  if (fetched.has(theme)) return;
  fetched.add(theme);
  fetch(stripOf(theme), {priority: 'low'}).catch(() => {});   // not now: the panel asks again
}

/* special: the board's special rule, {name, help} (scenes/text.js), or undefined. */
export function whatIsWhat(panel, theme, special) {
  const lines = [...panel.querySelectorAll('p')].slice(0, THINGS.length), names = THINGS.map(([, name]) => name);
  if (special) {
    const words = document.createElement('p');
    words.textContent = special.help;
    lines[THINGS.findIndex(([thing]) => thing === 'clock')].after(words);
    lines.push(words); names.push(special.name);
  }
  const pictures = lines.map((words, i) => {
    const row = document.createElement('div'), picture = document.createElement('span'), name = document.createElement('b'), text = document.createElement('div');
    row.className = 'ibh'; picture.className = 'ibh-pic';
    picture.style.backgroundPosition = `${i / (lines.length - 1) * 100}% 0`;
    name.textContent = names[i];
    words.replaceWith(row);
    text.append(name, words); row.append(picture, text);
    return picture;
  });
  const strip = new Image();
  strip.addEventListener('load', () => { for (const p of pictures) p.style.backgroundImage = `url("${strip.src}")`; });
  strip.addEventListener('error', () => { for (const p of pictures) p.remove(); });
  strip.src = stripOf(theme);
}
