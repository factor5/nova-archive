/* Long Tour: the Ship row in Settings, a stepper the game draws (README 4.10; the engine's custom rows, ../engine/README.md
   "Settings"). One big picture of the chosen ship with its name, an arrow on each side, a dot per choice below; Random shows
   as a "?" plate. The pictures come from the ship designs in scenes/ships.js, drawn into a small canvas. Each choice's text
   label from game.json is the accessible name of its dot; the arrows are "Previous ship" and "Next ship". The left and right
   arrow keys step too while focus is in the row. Looks are in frame.css (.lts-*). */
import {C} from './tuning.js';
import {drawShipPicture} from './scenes/ships.js';

export function shipRow(el, {value, choices, choose}) {
  let i = Math.max(0, choices.findIndex(([v]) => v === value));
  el.innerHTML = `<div class="lts">
      <button type="button" class="gbtn ghost lts-arr" data-d="-1" aria-label="Previous ship">&#9664;</button>
      <div class="lts-face"><canvas aria-hidden="true"></canvas><b class="lts-name" aria-live="polite"></b></div>
      <button type="button" class="gbtn ghost lts-arr" data-d="1" aria-label="Next ship">&#9654;</button>
    </div><div class="lts-dots"></div>`;
  const cv = el.querySelector('canvas'), name = el.querySelector('.lts-name'), dots = el.querySelector('.lts-dots');
  for (const [, label] of choices) {
    const b = document.createElement('button');
    b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', label);
    dots.appendChild(b);
  }

  function show() {
    const [key, label] = choices[i];
    const px = Math.round((cv.clientWidth || 64) * Math.min(2, window.devicePixelRatio || 1));
    if (cv.width !== px) { cv.width = px; cv.height = px; }
    drawShipPicture(cv, key, C.ship, C.armour);
    name.textContent = label;
    [...dots.children].forEach((d, k) => d.setAttribute('aria-pressed', String(k === i)));
  }
  function set(k) {
    i = (k + choices.length) % choices.length;
    show();
    choose(choices[i][0]);
  }
  const click = e => {
    const arr = e.target.closest('.lts-arr');
    if (arr) set(i + Number(arr.dataset.d));
    else if (e.target.parentNode === dots) set([...dots.children].indexOf(e.target));
  };
  const onKey = e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    set(i + (e.key === 'ArrowLeft' ? -1 : 1));
  };
  el.addEventListener('click', click);
  el.addEventListener('keydown', onKey);
  const resized = new ResizeObserver(show);   // drawn sharp once the panel lays the picture out, and again if its size ever changes
  resized.observe(cv);
  show();
  return () => {
    el.removeEventListener('click', click);
    el.removeEventListener('keydown', onKey);
    resized.disconnect();
    el.innerHTML = '';
  };
}
