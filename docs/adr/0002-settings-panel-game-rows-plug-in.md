# 2. The engine keeps the Settings panel; a game plugs its own rows into it

Date: 2026-12-20. Status: accepted (the author, on the wayfinder map [Game settings panel](https://github.com/factor5/nova-archive/issues/162)).

The games' Settings panel was drawn wholly by the engine from `game.json`, text buttons only, so Long Tour could not show its ships as pictures. The author asked for the dependency to be inverted: "Each game should implement the settings and compose the common ones, or use common shared implementation but plug its own extensions there without such restrictions." We chose the second half: **the engine keeps the panel** (its frame, the shared settings Sound, Vibration and Difficulty, Done and Escape, layout, saving, "from the next run", test runs and best per difficulty), and **a game plugs in custom rows**, each drawn in HTML and controlled by the game inside its own space. The engine knows only a small row contract (created with an element, the saved value and the choices with their text labels; reports a chosen value; removed when the panel closes), never what a row shows. The list of settings stays plain data in `game.json` (a custom row is marked `"row": "custom"`); `game.js` exports only the custom rows' drawing, as `rows`, keyed by setting id.

## Considered Options

- **The game composes the whole panel from shared parts** (game → engine). Turned down: two of the four games have no rows of their own, and every rule that stays (one sound and vibration choice for all games, saving per game, from the next run, best per difficulty, playtest rows) is the same in every game, so each game would wire it again and could get it wrong.
- **A game may take over the whole panel.** Turned down for the same reason.
- **The engine keeps the buttons, the game draws only their faces.** Turned down by the author: "its not ok the game to draw the row but has no control of the behavior".
- **Settings declared in game code only, or in both places.** Turned down: the list stops being plain data that repo checks can test and the app could read without loading the game; both places duplicate it.
- **Row sizes (normal, wide, full) on a grid.** Turned down at the prototype (variant A): the panel has two panes, shared and game, with one game row per line, and a custom row picks its own height.

## Consequences

- A value is always one of the choices listed in `game.json`, each with a text label, even when a custom row draws a picture: the label is the accessible name, the fallback, and what the book page and tests use. No sliders or free values.
- A missing custom row, or one that throws while drawing, is drawn as a text row, and a repo check fails a pull request where the `"row": "custom"` mark and the exported `rows` disagree.
- A row cannot block Done or Escape, apply a choice in the middle of a run, or set more than one setting.
- Fitting a landscape phone is each game's job, checked by a layout scenario; the engine keeps the panel scrollable only as a safety net. (Changed 2026-12-20, after the author's playtest: panels look the same on their side as upright and may scroll there; fitting is checked upright only. `games/README.md` 4.8, "Landscape same as upright". Changed 2026-12-28 by the author: Icebreaker's panel may scroll upright too, for its theme icons, `games/neuromancer/README.md` 11.9.)
