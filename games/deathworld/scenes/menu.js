/* Wildward: what the start screen offers (README section 28), for the engine's menu (games/engine/README.md, The game's menu). */
import {FIRST_PAGE} from './diary.js';
import {people} from './text.js';

/* What playing a finished chapter again does to the saved game. */
const REPLACES = 'Your saved game stays as it is until you finish a chapter again. Then the new result replaces it.';

/* story: sim/story.js, as the saved game left it. */
export function startMenu(story) {
  const first = {text: FIRST_PAGE, items: [{label: 'Start', choice: {chapter: 0}}]};
  const reached = story.chapters.map((_, c) => c).filter(c => c < story.starts.length);
  if (story.starts.length === 1) return first;
  const last = reached.at(-1), done = story.finished();
  const chapters = {
    title: 'Choose a chapter', note: REPLACES,
    items: reached.toReversed().map(c => ({
      label: `Chapter ${c + 1}: ${story.chapters[c].name}`, choice: {chapter: c},
      note: `${c === last && !done ? 'Not finished yet' : 'Finished'}. Starts with ${people(story.starts[c])}.`,
    })),
  };
  return {
    note: done ? 'You have played all the chapters there are so far.' : '',
    items: [
      ...done ? [] : [{label: 'Continue', note: `Chapter ${last + 1}, ${people(story.starts[last])}`, choice: {chapter: last}}],
      {label: 'New game', note: 'From the first day', screen: {...first, title: 'New game', note: REPLACES}},
      {label: 'Choose a chapter', screen: chapters},
    ],
  };
}
