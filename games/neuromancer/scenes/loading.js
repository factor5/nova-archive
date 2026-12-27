/* Icebreaker: the loading bar, as HTML in the engine's layer, for a player who starts before the theme's pictures are made (README 11.5).
   Styles in frame.css (.game-neuromancer .ibl). */
import * as W from './text.js';

export function createLoading(layer) {
  const el = document.createElement('div');
  el.className = 'ibl';
  el.hidden = true;
  el.innerHTML = `<div class="ibl-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${W.LOADING}"><i class="ibl-bar"></i></div>`;
  layer.appendChild(el);
  const track = el.firstChild, bar = track.firstChild;
  return {
    /* share: how much is done, 0 to 1, or null when there is nothing to wait for. */
    render(share) {
      el.hidden = share === null;
      if (share === null) return;
      bar.style.width = (100 * share).toFixed(1) + '%';
      track.setAttribute('aria-valuenow', String(Math.round(100 * share)));
    },
    destroy() { el.remove(); },
  };
}
