---
name: playtest-notes
description: Turn the author's playtest notes for a nova-archive game into changes and a playtest log row. Use when the author reports how a game felt ("worm too fast", "joystick drifts").
---

1. Read the game's `README.md` (tuning and playtest log sections) and `tuning.js`.
2. Map each note to a concrete change. Feel goes into `tuning.js` values, behaviour into `game.js`. If a note is ambiguous, ask the author rather than guess.
3. Make the change. Don't add or change tests that pin tuning values; do update scenarios whose behaviour (not tuning) changed.
4. Add a row to the playtest log: date, the author's note in their words, what changed, and the PR number once known (a later `docs: <Game> playtest log row <round> links #N` commit is fine).
5. Finish with `/ship`. You cannot judge feel: say what changed and that the author's next playtest decides.
