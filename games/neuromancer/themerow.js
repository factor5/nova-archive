/* Icebreaker: the Theme row in Settings (README 11.4; the engine's custom rows, ../engine/README.md "Settings"): a block of buttons,
   three to a line, each with a theme's name and a strip of its colours, so every theme is in view and one tap away. The names are the
   choices' labels in game.json, the colours the theme's own `strip`. Styles in frame.css (.ibt). */
import {THEMES} from './scenes/themes.js';

export function themeRow(el, {value, choices, choose}) {
  const block = document.createElement('div');
  block.className = 'ibt';
  const buttons = choices.map(([id, name]) => {
    const b = document.createElement('button'), strip = document.createElement('span');
    b.type = 'button';
    b.append(name, strip);
    strip.className = 'ibt-strip';
    strip.append(...THEMES[id].strip.map(colour => { const i = document.createElement('i'); i.style.background = colour; return i; }));
    b.addEventListener('click', () => { show(id); choose(id); });
    block.append(b);
    return [id, b];
  });
  function show(chosen) {
    for (const [id, b] of buttons) { b.className = id === chosen ? 'gbtn' : 'gbtn ghost'; b.setAttribute('aria-pressed', String(id === chosen)); }
  }
  show(value);
  el.append(block);
}
