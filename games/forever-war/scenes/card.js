/* Long Tour: the jump card and the upgrade choice, as HTML in the engine's layer (README 10.6). The two upgrades are real
   buttons with data-upgrade="<key>" (never data-g: the engine acts on those). Words come from text.js, styles from frame.css
   (.game-forever-war .ltc). It only shows the state; a tapped card goes back through onPick(0 | 1). */
import * as W from './text.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export function createCard(layer, {onPick}) {
  const el = document.createElement('div');
  el.className = 'ltc';
  el.hidden = true;
  layer.appendChild(el);
  const click = e => {
    const b = e.target.closest('[data-upgrade]');
    if (b && el.contains(b)) onPick(+b.dataset.card);
  };
  el.addEventListener('click', click);
  let shown = '';

  return {
    /* Show the card for this state (only after a jump, until the pick); rebuilt only when the mode or the tour changes. */
    render(s) {
      const key = s.mode === 'fight' || s.mode === 'travel' || !s.jump ? '' : s.mode + ':' + s.tour;   // gone while travelling
      if (key === shown) return;
      shown = key;
      el.hidden = !key;
      if (!key) { el.innerHTML = ''; return; }
      const j = s.jump;
      el.innerHTML = `<div class="ltc-jump">
          <p class="ltc-title">${esc(W.CARD.title)}</p>
          <p class="ltc-years">${esc(W.CARD.years(j.years))}</p>
          <p class="ltc-total">${esc(W.CARD.total(s.years))}</p>
          <p class="ltc-line">${esc(W.LINES[j.line])}</p>
          ${j.traits.map(tr => `<p class="ltc-intel">${esc(W.INTEL[tr])}</p>`).join('')}
        </div>${s.mode === 'pick' ? `<div class="ltc-pick">
          <p class="ltc-head">${esc(W.CARD.pick)}</p>
          <div class="ltc-ups">${s.offer.map((u, i) => `<button type="button" class="ltc-up" data-upgrade="${esc(u)}" data-card="${i}">
            <b>${esc(W.UPGRADE[u].name)}</b><span>${esc(W.UPGRADE[u].desc)}</span></button>`).join('')}</div>
        </div>` : ''}`;
    },
    destroy() { el.removeEventListener('click', click); el.remove(); },
  };
}
