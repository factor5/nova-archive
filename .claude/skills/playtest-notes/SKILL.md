---
name: playtest-notes
description: Turn the author's playtest notes for a nova-archive game into changes and a playtest log row. Use when the author reports how a game felt ("worm too fast", "joystick drifts").
---

1. Read the game's `README.md` (tuning and playtest log sections) and `tuning.js`.
2. Map each note to a concrete change. Feel goes into `tuning.js` values, behaviour into `game.js`. If a note is ambiguous, ask the author rather than guess.
3. Make the change. Don't add or change tests that pin tuning values; do update scenarios whose behaviour (not tuning) changed.
4. Add a row to the playtest log: date, the author's note in their words, what changed, and the PR number once known (a later `docs: <Game> playtest log row <round> links #N` commit is fine).
5. If the game has a postponed list (`POSTPONED.md`, or the **Postponed** table of its `IDEAS.md`), read it. List for the author every idea whose return trigger has come with this playtest ("Next playtest" always; "After playtest 2" from the second round on), and ask for each one: keep waiting, drop it, or start on it now. Returning to an idea is the author's choice: never pick one up, drop one or reword a trigger on your own. Record each answer in the list (a dropped idea moves to **Dropped** with the date and the author's reason); an idea the author wants now starts with a spec Q&A (`/grill-me`), not code.
6. Finish with `/ship`. You cannot judge feel: say what changed and that the author's next playtest decides.
