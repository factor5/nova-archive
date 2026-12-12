---
name: grilling
description: Grill the author relentlessly about a plan, decision, or idea until every decision is theirs and written down. Use when the author wants to stress-test their thinking, uses any 'grill' trigger phrase, or when another skill (grill-me, grill-with-docs, wayfinder) needs a decision interview.
---

Interview the author relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

## Before the first round

Read what already decides things, so you never ask what is settled:

- `CLAUDE.md` and the README for the area (`README.md`, `tools/README.md`, `tests/README.md`, `games/README.md`).
- For a game: `games/README.md` (scope and success test in 2, settings in 4.8, content and copyright in 5, tests in 9.1, scope rule in 9.3, PRs in 9.4), then `games/<slug>/README.md` and `levels-spec.md` if it exists.
- `GLOSSARY.md` and `docs/adr/` if they exist.

## Rounds

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each question and give your recommended answer. Then wait for the author's answers before the next round.

Format a round like so:

```
❓ **Q1** - **<question title>**: <question body, might be multiple paragraphs, including 2 to 4 concrete options>

➡️ <your recommended answer>

---

❓ **Q2** - **<question title>**: <question body, might be multiple paragraphs, including 2 to 4 concrete options>

➡️ <your recommended answer>
```

Word each question so "yes" accepts your recommended answer. The author often answers on a phone: keep each question short enough to read there, and accept terse answers ("1 yes, 2 b, 3 no because …").

Each round the author answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

## Facts are yours, decisions are the author's

Finding _facts_ is your job, never the author's. When a frontier question needs a fact from the repo (code, data, tests, git history), look it up yourself, with a sub-agent for a broad search; don't ask the author for anything you could look up. The _decisions_ are the author's: put each to them and wait. Never answer your own question, and never decide feel or fun: those are settled only by the author's playtests on the phone.

Respect the house rules while recommending: nothing beyond a game's core loop until the author has played it twice (`games/README.md` 9.3), no tests for tuning values, plot and copyright limits in `games/README.md` 5.

## Done

The session is done when the frontier is empty: every branch of the design tree visited, every fact looked up, nothing left silently assumed. Do not act on it until the author confirms you have reached a shared understanding. Then record the decisions as the skill that called you says (`/grill-me` writes them into the game or area README).
