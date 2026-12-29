---
name: implement
description: "Build work the author has already decided (a game, level or feature spec, a finished wayfinder map, or playtest notes), test-first where a test belongs, then review and ship it. Use when the author says \"implement\", \"build it\", \"start\", \"go ahead\" or \"yes\" to a proposed build, and the task includes changing app or game code. Not for docs-only changes, questions, or ideas still being decided."
---

Implement the work the author points at: a README section or `levels-spec.md` written by `/grill-me`, the destination of a wayfinder map (a `wayfinder:map` issue, or an older `plans/<effort>/` folder), or a ticket in one.

1. **Decisions first.** Read the spec and state its title and date before starting. If something the build needs is not decided, stop and ask, or run `/grill-me`; never decide it yourself (CLAUDE.md: no code before decisions). If the author passed a ticket path that's ambiguous, ask.
2. **Branch.** Start on a fresh branch from `origin/main` (`/new-task`). One change per PR: if the spec says the build takes several PRs, do only the next one.
3. **Read the area.** The area README (`games/README.md` and `games/<slug>/README.md` for a game), `tests/README.md`, and the layering rule (app → `js/games.js` → `games/engine/` → one game package).
4. **Build in vertical slices.** Call the Skill tool with "tdd" for wiring and logic that could break silently, at seams agreed with the author. Tuning values go in the game's `tuning.js` and get no tests. Respect the scope rule (`games/README.md` 9.3).
5. **Check as you go.** There is no build or typecheck step. Run the scenarios you touch often (`npx bddgen && npx playwright test --grep @<ID>`, or `--project <area>` for a whole area) and `tools/check.sh` once at the end.
6. **Commit** in house style (`<Area or game>: <what changed>`) to the task branch. Update the docs the change affects (the game README's spec, tuning and playtest log; `levels-spec.md`) in the same PR.
7. **Review.** Call the Skill tool with "review-two-axis" (fixed point `origin/main`). Fix what it finds and commit the fixes on top.
8. **Ship.** Finish with `/ship` (version bump, checks, push). Say what changed and that the author's playtest on the phone decides how it feels; never claim it feels better.
