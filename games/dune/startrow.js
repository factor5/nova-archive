/* Spice Run: the Start at level row in Settings, a stepper the game draws on one line (README section 11; the engine's custom rows,
   ../engine/README.md "Settings"), so the panel fits an upright phone with the playtest tools on. "Previous level" ◀, the level,
   "Next level" ▶; it stops at the first and the last choice (the arrow there is disabled). The left and right arrow keys step too
   while focus is in the row. The level shown is each choice's label from game.json. Looks are in frame.css (.dsr-*). */
import {STEPPER} from './scenes/text.js';

export function startRow(el, {value, choices, choose}) {
  let i = Math.max(0, choices.findIndex(([v]) => v === value));
  el.innerHTML = `<div class="dsr">
      <button type="button" class="gbtn ghost dsr-arr" data-d="-1" aria-label="${STEPPER.prev}">&#9664;</button>
      <b class="dsr-val" aria-live="polite"></b>
      <button type="button" class="gbtn ghost dsr-arr" data-d="1" aria-label="${STEPPER.next}">&#9654;</button>
    </div>`;
  const val = el.querySelector('.dsr-val'), [prev, next] = el.querySelectorAll('.dsr-arr');

  function show() {
    val.textContent = choices[i][1];
    prev.disabled = i === 0;
    next.disabled = i === choices.length - 1;
  }
  function step(d) {
    const k = Math.min(choices.length - 1, Math.max(0, i + d));
    if (k === i) return;
    i = k;
    show();
    choose(choices[i][0]);
  }
  const click = e => { const arr = e.target.closest('.dsr-arr'); if (arr) step(Number(arr.dataset.d)); };
  const onKey = e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? -1 : 1);
  };
  el.addEventListener('click', click);
  el.addEventListener('keydown', onKey);
  show();
  return () => {
    el.removeEventListener('click', click);
    el.removeEventListener('keydown', onKey);
    el.innerHTML = '';
  };
}
