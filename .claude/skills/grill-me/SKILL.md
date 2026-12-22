---
name: grill-me
description: A relentless interview to sharpen a plan or design, then commit the author's decisions. The spec Q&A that comes before any new game, level or game feature in nova-archive, and usable for any other plan.
disable-model-invocation: true
---

Nothing gets built until the author has decided (CLAUDE.md, "Games").

1. Start on a fresh branch (`/new-task`) if this session will commit.
2. Call the Skill tool with "grilling" and run the interview to the end. For a game, level or feature, the frontier usually includes: what the player does and why it fits the book, controls on a phone, how a run ends, what is tested automatically (wiring and logic, never tuning), and how many PRs the build takes. Difficulty and options come only after the game passes the success test.
3. When the author confirms the shared understanding, write the decisions down as current-state reference text with the date, quoting "author's words" where they gave reasons:
   - a game: `games/<slug>/README.md` (or `levels-spec.md` for levels);
   - something across all games: `games/README.md`;
   - the app, data or tests: the README for that area.
   Any option the author turns down "for later" (not dropped) goes into the game's postponed list (`POSTPONED.md`, or the **Postponed** table of its `IDEAS.md`) in the same commit, with where it came from, why it waits and its return trigger (`games/README.md`, "Postponed ideas").
4. Commit the decisions on their own as `docs: <Game or area> <topic> decisions from the author's Q&A (<one-line summary>)`, run `tools/check.sh fast`, and push. The build follows in a separate commit or PR (`/implement`).

If the plan turns out bigger than one session can hold, stop and suggest `/wayfinder` instead.
