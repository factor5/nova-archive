---
name: game-qa
description: Run the spec Q&A with the author before building a new game, level or game feature in nova-archive, and commit the decisions. Use before writing any game code for something not yet decided.
---

Nothing gets built until the author has decided. Steps:

1. Read `games/README.md` (rules: content and copyright in 5, settings in 4.8, tests in 9.1, PRs in 9.4) and the game's `README.md` / `levels-spec.md`.
2. List the open decisions as short questions, each with 2 to 4 concrete options and your recommendation first. Typical ones: what the player does and why it fits the book, controls on a phone, how it ends, difficulty and options (only after the game passes the success test), what is tested automatically, how many PRs.
3. Ask the author (AskUserQuestion, up to 4 questions per round). Do not decide for them; record "author's words" where they gave reasons.
4. Write the decisions into the game's README or `levels-spec.md` as current-state reference text, with the date.
5. Commit on its own as `docs: <Game> <topic> decisions from the author's Q&A (<one-line summary>)`. The build follows in a separate commit or PR.
