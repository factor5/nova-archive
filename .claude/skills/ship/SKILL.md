---
name: ship
description: Finish a nova-archive change - version bump if needed, full checks, commits in house style, push to the task branch. Use when the work for a task is done.
---

1. Confirm you are on the task's own branch, not `main` or a fixed `ccr-…` branch (otherwise run `/new-task` and move your changes).
2. If the change touches anything the app serves (see CLAUDE.md, "Every app change"), run `python3 tools/bump.py` once for the pull request. Don't bump again for later commits on the same branch unless main moved past your version.
3. Update the docs in the same PR: the area README, the game README (spec, tuning, playtest log) or `levels-spec.md`, and the scenarios for any behaviour change.
4. Run `tools/check.sh` (or `tools/check.sh fast` for docs only). Fix failures; never skip, disable or weaken a test or check. If one cannot pass, stop and report it with the output.
5. Commit with house-style subjects (CLAUDE.md, "Git and pull requests"): docs-only parts as `docs: …`, test-only fixes as `tests: …` or `<Game> test <ID>: …`.
6. `git push -u origin <branch>`. Fetch `main` right before it: if it has moved, rebase first and check your version number and scenario ids against it. A branch already pushed then needs `git push --force-with-lease origin <branch>` (CLAUDE.md, "Git and pull requests"). If that is refused, stop and ask; never plain `--force`, never a merge commit.
7. Open a PR only if the author asked. Fill in `.github/pull_request_template.md`.
