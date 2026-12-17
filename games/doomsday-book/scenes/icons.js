/* The panel's icons, drawn in code as inline SVG (README 5.1, 5.2; improvement idea 24): a person or a house outlined in its
   state's colour with the state's symbol as a badge (never colour alone), and the small action icons on the household rows and in
   a villager's bubble. Shapes first drawn for the prototype on prototype/doomsday-report-list (A2-S2); build choices, open to change
   after a playtest. No words here: labels come from text.js. */

// a state's outline colour and badge; the badges follow 5.2: mark a small open ring, sick and critical a dot, recovered a pale
// ring, dead a cross; a household's hunger a bowl, quarantine an x, fled a dashed outline
const ST = {healthy: ['#6d7a73', ''], mark: ['#c4c068', 'ring'], sick: ['#bf672f', 'dot'], critical: ['#d2443a', 'dot'],
  recovered: ['#7da587', 'ring'], dead: ['#8a9590', 'cross'], hunger: ['#b08f55', 'bowl'], fled: ['#8aa0b8', ''], quarantined: ['#d27b6c', 'x']};

function badge(kind, col) {
  if (kind === 'dot') return `<circle cx="17" cy="17" r="4.2" fill="${col}" stroke="#0c110f" stroke-width="1.2"/>`;
  if (kind === 'ring') return `<circle cx="17" cy="17" r="3.6" fill="#0c110f" stroke="${col}" stroke-width="1.6"/>`;
  if (kind === 'cross') return `<circle cx="17" cy="17" r="4.4" fill="#0c110f"/><path d="M17 13.6v7M14.4 15.6h5.2" stroke="${col}" stroke-width="1.6"/>`;
  if (kind === 'bowl') return `<circle cx="17" cy="17" r="4.4" fill="#0c110f"/><path d="M13.6 16h6.8a3.4 3 0 0 1-6.8 0z" fill="${col}"/>`;
  if (kind === 'x') return `<circle cx="17" cy="17" r="4.4" fill="#0c110f"/><path d="M14.8 14.8l4.4 4.4M19.2 14.8l-4.4 4.4" stroke="${col}" stroke-width="1.6"/>`;
  return '';
}

/* A villager: head and shoulders in the state's colour (healthy, mark, sick, critical, recovered, dead). */
export function person(st, size = 22) {
  const [col, b] = ST[st] || ST.healthy;
  const dash = st === 'dead' ? ' stroke-dasharray="2 1.4"' : '';
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 22 22" aria-hidden="true">` +
    `<circle cx="9" cy="6.5" r="3.6" fill="none" stroke="${col}" stroke-width="1.7"${dash}/>` +
    `<path d="M2.5 19.5c.6-4.6 3.2-7 6.5-7s5.9 2.4 6.5 7" fill="none" stroke="${col}" stroke-width="1.7"${dash}/>${badge(b, col)}</svg>`;
}

/* A household: a house in its most urgent state's colour (healthy, sick, dead, hunger, quarantined, fled). */
export function house(st, size = 22) {
  const [col, b] = ST[st] || ST.healthy;
  const dash = st === 'fled' ? ' stroke-dasharray="2 1.6"' : '';
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 22 22" aria-hidden="true">` +
    `<path d="M2.5 10L9.5 3.5L16.5 10V19H2.5Z" fill="none" stroke="${col}" stroke-width="1.7" stroke-linejoin="round"${dash}/>` +
    `<rect x="7.5" y="13" width="4" height="6" fill="${col}" opacity=".55"/>${badge(b, col)}</svg>`;
}

// the action icons, one per simulation action that a row or a bubble offers
const ACT = {
  walk: '<path d="M7 4.5c1.6 0 2.2 2 1.8 4.4-.3 1.8-1.2 2.4-2.2 2.1S5 9.6 5.2 7.6 5.8 4.5 7 4.5zM6.3 12.5l2.4.5-.4 2.2c-.2 1-1.5 1-1.9.2zM15 8.5c1.2 0 1.8 1.9 1.5 4.1-.3 1.8-1.1 2.4-2 2.1s-1.6-1.4-1.4-3.4.8-2.8 1.9-2.8zM13.8 16.4l2.3.5-.4 2.1c-.2.9-1.5.9-1.9.2z" fill="currentColor"/>',
  tend: '<path d="M11 3.5v15M3.5 11h15" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
  move: '<path d="M3 11L11 4l8 7v8H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 14h7M11.5 11.5L14 14l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  bury: '<path d="M11 2.5v10" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 12.5h7l-.8 5.5L11 20l-2.7-2-.8-5.5z" fill="currentColor"/><path d="M8.5 3h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  examine: '<circle cx="9.5" cy="9.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13.5 13.5l5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  deliver: '<path d="M3.5 10h15a7.5 6 0 0 1-15 0z" fill="currentColor"/><path d="M8 7.5c0-1.5 1-2 1-3.5M12 7.5c0-1.5 1-2 1-3.5" stroke="currentColor" stroke-width="1.3" fill="none"/>',
  quarantine: '<path d="M3 6v12M19 6v12" stroke="currentColor" stroke-width="2"/><path d="M3 8c4 3 12 3 16 0M3 13c4 3 12 3 16 0" stroke="currentColor" stroke-width="1.4" fill="none"/>',
  lift: '<path d="M3 6v12M19 6v12" stroke="currentColor" stroke-width="2"/><path d="M3 8c2 2 4 2.5 6 2.5M19 8c-2 2-4 2.5-6 2.5" stroke="currentColor" stroke-width="1.4" fill="none"/>',
};
export const ACTIONS = Object.keys(ACT);

/* An action's icon as the inside of a button. */
export const action = type => `<svg viewBox="0 0 22 22" width="20" height="20" aria-hidden="true">${ACT[type]}</svg>`;
