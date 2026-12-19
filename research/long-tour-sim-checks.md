# Research: checks and test wiring tied to one game's simulation

Wayfinder map: Long Tour on Phaser (#129), ticket #133. Date: 2026-12-19. Read from `origin/main` at `487cbd5`; sources are the repository's own files (line numbers at that commit). Facts only, no decisions.

**Question.** Which repo checks and test wiring are written for *The Weight of the Living* (`games/doomsday-book/`) alone, and would need generalising for a second game with a `sim/` folder (*Long Tour*, `games/forever-war/`)?

**Short answer.** None of the automated checks names `doomsday-book`. The `sim/` purity check (DI-19), the layering check (DI-17), the Node simulation-test run in `tools/check.sh` and CI, `tools/affected.py`, `tools/bump.py` and the catalog all already work by glob or by `game.json` field for any `games/<slug>/`. A second game with `games/forever-war/sim/` and `games/forever-war/tests/sim/*.test.js` is picked up with no change to them. What is tied to one game, or to KAPLAY, is in the shared Playwright steps (`tests/steps/games.js`: the `CLOCKED` start condition and the KAPLAY-sized frame step), Long Tour's own steps (they read today's state shape), the engine `layer` test (only in a Doomsday scenario), and docs that say "so far only *Doomsday Book*". The engine size limit is not enforced by any check.

## 1. Checks that are already generic

| Check | Where | How it finds games | What a second `sim/` game needs |
|---|---|---|---|
| DI-19 `sim/` is plain JavaScript | `tests/support/check_repo.py:83-93` | `glob games/*/sim`, every `*.js`/`*.mjs` under it, recursive (`:85-86`) | Nothing: `games/forever-war/sim/` is checked as soon as it exists. |
| DI-17 layering | `tests/support/check_repo.py:66-82` | every JS file under `games/`; package = first folder (`:75`) | Nothing. `game.js` → `./sim/…` and `tests/sim/*.js` → `../../sim/…` are inside the package. Bare `node:test` imports are not relative, so not matched by `IMP` (`:54`). Double-quoted imports are matched (`:54`), the fix Doomsday's README 6.4 asked for. |
| DI-13 imports resolve, `node --check` | `tests/support/check_repo.py:61-65` | all of `games/**` | Nothing; covers `sim/` and `tests/sim/`. |
| DI-18 package files, catalog | `tests/support/check_repo.py:94-103`; `tools/games_catalog.py:4-13` | `games/*/game.json` | Nothing. `sim/` and `tests/sim/` are not required files (`:101` asks only for `game.js`, `README.md`, `frame.css` when `frame`). The catalog copies `game.json` as is, so `"renderer": "phaser"` passes through. |
| DI-20 a `@smoke` scenario | `tests/support/check_repo.py:107-110` | `games/*/game.json` | Nothing new; Long Tour already has one. |
| Node simulation tests, fast/full | `tools/check.sh:35-42` | `for t in games/*/tests/sim`; runs when anything under `games/<slug>/` changed since the base (committed, staged or untracked), or always with `FULL=1` | Nothing. |
| Node simulation tests, one game | `tools/check.sh:28-29` (`check.sh game <slug>`) | `games/$slug/tests/sim` if present | Nothing. |
| CI | `.github/workflows/tests.yml:33-51` | the `checks` job runs `tools/check.sh fast` with Node from `.nvmrc` (`:45-47`); `FULL=1` on pushes to `main` (`:51`), so every game's sim tests run there | Nothing. The `area` jobs (`:63-92`) run `check.sh area <project>`, which skips the sim tests by design (`tools/check.sh:30`, `area` mode skips the fast checks); they are run once in `checks`. |
| Affected scenarios | `tools/affected.py:40-41` | any `games/<slug>/…` path → scope `game_<slug>` | Nothing: a `sim/` change selects `game-forever-war`. Sim tests are not chosen by `affected.py`; `check.sh` picks them itself (above). |
| Selection self-test | `tests/support/check_affected.py:13-21` | uses `doomsday-book` and `dune` in a made-up `FEATURES` list | Nothing; the names are fixtures, not wiring. |
| Playwright projects | `playwright.config.js:7-35` | hand-listed per game | `game-forever-war` exists already (`:23`, `:31`). `tests/support/check_affected.py:46-60` fails if a feature file is missing from `FEATURES`. |
| Version bump | `tests/support/check_bump.py:21` | regex: `games/<slug>/tests/` needs no bump; everything else under `games/` does | Nothing: `sim/` is served code and needs a bump, `tests/sim/` does not. |
| Fixed-wait ratchet | `tests/support/check_waits.py:13-15` | `games/*/tests/**` | Nothing. |
| Generated-file guard | `.claude/hooks/guard_edit.py:5-6` | `data.json`, `games/catalog.js` only | Nothing. |

## 2. Gaps in the generic checks (true for any game, worth knowing for a real-time `sim/`)

- **DI-19's forbidden words** are `window`, `document`, `globalThis`, `Phaser`, `Math.random`, `Date.now` (`tests/support/check_repo.py:92`). `performance.now`, `new Date`, `setTimeout`/`setInterval`, `requestAnimationFrame`, `crypto` and `self` are not on the list. Doomsday's simulation has no clock (`games/doomsday-book/README.md` 6.1); Long Tour is a real-time shooter whose simulation would step by a time delta, so a wall-clock or timer use there would not be caught today.
- DI-19 forbids every non-relative import in `sim/` (`:89-91`), including `node:` modules. That is the rule as written; noted because a Node-only helper would have to live in `tests/sim/`.
- **Literal glob:** `tools/check.sh:29` and `:40` run `node --test "$t"/*.test.js` without `nullglob`; a `tests/sim/` folder with no `*.test.js` passes the pattern to Node literally. Tried here on Node 22.23.5: it runs 0 tests and exits 0, a silent pass. `.nvmrc` pins Node 20, which CI uses; not tried on 20. Only files directly in `tests/sim/` run; test files in its subfolders do not.
- No check requires a game with `sim/` to have `tests/sim/`, or the reverse.
- No check knows where tuning lives. Doomsday keeps it in `sim/tuning.js` (`games/doomsday-book/README.md` 6.1); Long Tour keeps `tuning.js` at the package root (`games/forever-war/README.md:14`, `:86`).

## 3. Wiring tied to Doomsday or to KAPLAY

- **`CLOCKED` start conditions**, `tests/steps/games.js:39-48`. Long Tour's "run under way" is `window.__gameState().t > 0` (`:45`), the KAPLAY rule (the comment at `:39-42` says so). The Phaser game uses `!!window.__gameState()` (`:47`). If Long Tour on Phaser no longer exposes a `t` that grows from 0, this line changes; it is the one shared-step line keyed to Long Tour.
- **Frame step sized for KAPLAY**, `tests/steps/games.js:50-51`: `STEP = 2 * FRAME`, "KAPLAY (maxFPS 60) updates at most every other 16 ms frame". `waitGame` polls every `3 * STEP` by default (`:59`). On the page clock a WebGL frame costs about 110 ms in the test browser (`tests/README.md:55`), so step counts that suit KAPLAY may cost much more time on Phaser.
- **Long Tour's own steps** read the current state shape: `alive`, `mode`, `cards` (`games/forever-war/tests/steps.js:64`, `:88`, `:93`) and use `frames(env, 30)` (`:40`). A `sim/` state with other names changes these steps (and GM-25 to GM-31 in `games/forever-war/README.md` section 8).
- **Seeding** is per game: the engine passes `seed` (`games/engine/shell.js:96`, `:103`); Long Tour builds two generators in `game.js` (`games/forever-war/game.js:10`, `:40-41`, stasis on its own stream, which GM-29 relies on). Doomsday keeps its generator's position in the state (`sim/rng.js`, README 6.1).
- **`test.game` hook**: the engine passes `__gameTest.game` to any game as `test` (`games/engine/shell.js:105`); only Doomsday reads `test.state` (`games/doomsday-book/game.js:14`). Generic in the engine, per game in use.
- **Engine `layer`** is tested only inside a Doomsday scenario; `games/doomsday-book/README.md` 9.2 says it "moves to the shell's feature once a second game uses the layer".
- **Phaser path** is fixed in the engine: `games/engine/shell.js:52` imports `./vendor/phaser-4.3.0.mjs` for any game with `renderer: "phaser"`. Generic, not per game.

## 4. The engine size limit

No script checks a size. The limit is prose: `games/README.md:64` (~250 KB for KAPLAY) and `:67` (Phaser exempt because it loads only when "that game" opens; "so far only *Doomsday Book*"), echoed in `games/doomsday-book/README.md` 6.2. The exemption is worded per renderer, but the text names one game. The custom Phaser build (225 KB against 409 KB gzipped) is "revisited once that game's screens settle" (`games/README.md:67`).

## 5. Docs that name Doomsday as the only `sim/` or Phaser game

- `games/README.md:59` ("as *Doomsday Book* does") and `:67` ("so far only *Doomsday Book*").
- `games/doomsday-book/README.md` 9.1: "run them whenever anything under `games/doomsday-book/` changes" (true, but the mechanism is generic, `tools/check.sh:35-42`).
- `docs/adr/0001-phaser-and-three-layers.md:1`, `:11`: Phaser for the Doomsday game; "Dune, Forever War and Neuromancer stay on KAPLAY; moving them is a separate decision."
- `tests/README.md:55` lists Long Tour among the KAPLAY games in `CLOCKED`. `tests/README.md:217`, `:224` already describe DI-19 and the Node run for any game.
- `tools/README.md` does not mention `sim/` or the Node tests.
