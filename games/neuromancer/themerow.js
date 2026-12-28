/* Icebreaker: the Theme row in Settings (README 11.4, 11.9; the engine's custom rows, ../engine/README.md "Settings"): a block of
   buttons, three to a line, each with a theme's icon over its name, so every theme is in view and one tap away. The names are the
   choices' labels in game.json; the icons, icons/<id>.webp, are made by tests/theme-viewer/icons.mjs. Styles in frame.css (.ibt). */
export function themeRow(el, {value, choices, choose}) {
  const block = document.createElement('div');
  block.className = 'ibt';
  const buttons = choices.map(([id, name]) => {
    const b = document.createElement('button'), icon = document.createElement('img');
    b.type = 'button';
    icon.alt = '';   // the name under it says it
    icon.src = new URL(`icons/${id}.webp`, import.meta.url).href;
    b.append(icon, name);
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
