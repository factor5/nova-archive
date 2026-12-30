/* Wildward: the story's cards over the map (README section 20): what is new in a wave, the end of a chapter, and which chapter to
   play. Each has one main answer, which is the panel's large button, and may have others on the card itself. */
import {pictureOf} from './howto.js';
import {NEW} from './text.js';

const people = n => `${n} ${n === 1 ? 'person' : 'people'}`;

/* el: the card's element; run (sim/run.js); story (sim/story.js); told: whether new things are introduced; look(): the row of
   LOOKS (../tuning.js) that the map shows; saves: whether chapters are saved; leave(): closes the game. */
export function makeCards(el, run, story, {told, look, saves, leave}) {
  let offered = false, wanted = null, read = -1, shown = '', others = [];   // wanted: the chapter asked about; read: the last wave whose card was read
  const title = c => `chapter ${c + 1}: ${story.chapters[c].name}`;
  function enter(c) { offered = false; wanted = null; run.enter(story.first[c], story.starts[c]); }
  const pick = c => { if (story.replaces(c)) wanted = c; else enter(c); };

  /* {title, lines: [text or [picture, text]], main: [label, what it does], others: the same} */
  function now() {
    if (wanted !== null) return {
      title: `Play ${title(wanted)}?`,
      lines: [`It starts with ${people(story.starts[wanted])}. When you finish it, the new result replaces the old one and all that came after it.`],
      main: [`Yes, play chapter ${wanted + 1}`, () => enter(wanted)],
      others: [['No, go back', () => { wanted = null; }]],
    };
    if (offered) {
      const all = story.starts.slice(0, story.chapters.length).map((_, c) => c), done = story.finished(), main = done ? 0 : all.at(-1);
      return {
        title: done ? 'The town still stands' : 'Welcome back',
        lines: [done ? 'You have finished every chapter. A new game can start from any of them.' : `You are at ${title(main)}, with ${people(story.starts[main])}.`],
        main: [done ? 'New game from chapter 1' : `Go on with chapter ${main + 1}`, () => pick(main)],
        others: all.filter(c => c !== main).reverse().map(c => [`${done ? 'From' : 'Back to'} ${title(c)}, ${people(story.starts[c])}`, () => pick(c)]),
      };
    }
    if (run.phase === 'chapter') {
      const c = story.of(run.wave), next = story.starts[c + 1];
      return {
        title: `End of ${title(c)}`,
        lines: [`${people(run.people)} left. ${next - run.people} more arrive, so the next chapter starts with ${next}.`, ...saves() ? ['Your game is saved.'] : []],
        main: [`Go on to chapter ${c + 2}`, () => enter(c + 1)],
        others: [['Stop here', leave]],
      };
    }
    const fresh = told && run.phase === 'prepare' && read !== run.wave && NEW[run.wave];
    return fresh ? {...fresh, main: ['Got it', () => { read = run.wave; }], others: []} : null;
  }

  function draw(card) {
    const is = JSON.stringify(card);
    if (is === shown) return;
    shown = is;
    others = card.others;
    el.innerHTML = `<h3>${card.title}</h3>${card.lines.map(l => `<p>${Array.isArray(l) ? l[1] : l}</p>`).join('')}
      ${others.map(([label], i) => `<button type="button" class="gbtn ghost" data-other="${i}">${label}</button>`).join('')}`;
    card.lines.forEach((l, i) => {
      if (!Array.isArray(l)) return;
      const p = el.querySelectorAll('p')[i];
      p.classList.add('dzhow');
      p.prepend(pictureOf(l[0], look()));
    });
  }

  return {
    now, draw,
    offer() { offered = story.starts.length > 1; },   // ask which chapter to play, if there is more than one
    other(i) { others[i]?.[1](); },
  };
}
