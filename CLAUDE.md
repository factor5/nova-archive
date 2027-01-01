# Nova Archive: rules for agents

A static site (GitHub Pages from `main`, no build step, no framework, ES modules) for sci-fi award novels, plus book games under `games/`. `AGENTS.md` is a link to this file, so every agent reads the same rules.

Read before you change an area: `README.md` (app), `tools/README.md` (data), `tests/README.md` (tests), `games/README.md` (all games), `games/<slug>/README.md` (one game). These rules are short on purpose; those files hold the detail.

## Git and pull requests
- **Every task starts on a new, descriptively named branch from the latest `origin/main`** (`git fetch origin main && git switch -c <name> origin/main`), even when the session names a fixed branch such as `ccr-…`: that branch may hold old, already-merged commits. Skill: `/new-task`.
- `main` is linear and merges by rebase or squash only; merged branches are deleted automatically. Never push to `main`, never add a merge commit.
- **When `main` has moved and your pull request conflicts** (mostly the version number), fix it on the same branch and pull request, without asking: `git fetch origin main && git rebase origin/main`, run `tools/bump.py` again if `main` took your number, run the checks, then `git push --force-with-lease origin <your branch>`. Only your own task branch, never anyone else's, and never plain `--force`. **If that push is refused, or the branch holds commits you didn't make, stop and ask the author.**
- One change per pull request. Open a PR only when the author asks.
- Commit subjects: `<Area or game>: <what changed>` (`Spice Run: level 8 storm waves`), `docs: …` for docs only, `tests: …` for tests only, and `Bump app version to N (<why>)` for a bump on its own. Write the decision or reason, not "update file".

## Every app change
- Run `python3 tools/bump.py` once per pull request that changes anything the app serves (`index.html`, `css/`, `js/`, `games/` code or `game.json`, `data.json`, `sw.js`, icons). Docs, tests and tools need no bump. `check_bump.py` enforces this.
- Generated files, never edited by hand (a hook blocks it): `data.json` (from `tools/raw.txt` via `python3 tools/parse.py`) and `games/catalog.js` (from `games/*/game.json` via `tools/bump.py`).
- Book ids are title + first author: never rename an existing title or author; add an alias in `tools/parse.py` instead.
- Layering (repo check DI-17): app → `js/games.js` (the only bridge) → `games/engine/` → one game package. A game imports only from its own folder and the engine.
- New theme, data update, new game: follow the steps in the README for that area.

## Games
- No code before decisions: each game, level or feature starts with a spec Q&A with the author, committed as `docs: <game> … decisions from the author's Q&A`, then the build in its own PR. Skills: `/grill-me` (the Q&A), `/implement` (the build; start it yourself when the author says "implement", "go ahead" or "start" and the task includes code). Work too big for one session: `/wayfinder`, with its map and decision tickets as GitHub issues (label `wayfinder:map`; every issue also carries an area label, `game:<slug>`, `app`, `engine`, `tests` or `data`).
- Playtest notes from the author become changes plus a row in the game's playtest log. Skill: `/playtest-notes`.
- You cannot judge fun or touch feel; don't claim a change "feels better". The author playtests on the phone.
- Scope rule: nothing beyond the core loop until the author has played it twice (`games/README.md` 9.3).

## Tests
- Behaviour changes update the scenario in the same PR. Scenario ids are unique and never reused.
- **No tests that pin tuning values** (speeds, ranges, curves, durations): they change after every playtest. Test wiring and logic that could break silently (`games/README.md` 9.1).
- **No fixed waits.** Wait for a condition (`expect(...)`, `page.wait_for_function`, `window.__gameState()`), and drive game time and randomness with `window.__gameTest = {seed, speed}`. `check_waits.py` lets the count of `wait_for_timeout`/`time.sleep` only go down.
- Tool versions are pinned: `package.json` (with `package-lock.json`), `.python-version`, `.nvmrc`. Change them only in their own PR.

## Done means
`tools/check.sh` passes (`tools/check.sh fast` for docs-only changes). It runs exactly what CI runs on a pull request: facts, repo checks, fixed-wait ratchet, version bump and commit checks against `origin/main`, then the smoke and regression scenarios the change can affect (`tools/affected.py`; `tools/check.sh full` runs all, as CI does on `main`). Report failures as they are, with the output; never skip, disable or weaken a test or check to get green. Skill: `/ship`.

## Enforced by `.claude/settings.json`
Hooks block force pushes (except `--force-with-lease` to the branch you are on), pushes to `main`, commits on `main`, merge commits and hand edits to generated files; the Stop hook will not let a session finish while `tools/check.sh fast` fails. If a hook blocks something the task really needs, ask the author; don't work around it.
