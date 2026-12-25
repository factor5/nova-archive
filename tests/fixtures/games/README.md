# Test games for the shell

Two tiny fake games that exist only for the shell scenarios (`tests/features/13-games.feature`), so those scenarios check the game shell (`games/engine/`, `js/games.js`) without playing a real game. They are never in the shipped catalog (`tools/bump.py` reads only `games/*/game.json`) and the app never serves them: while a shell scenario runs, the shell steps (`tests/steps/games.js`) serve a catalog that lists only these two and answer `games/<slug>/…` with the files here.

| Folder | Renderer | Status | Book |
|---|---|---|---|
| `test-kaplay/` | KAPLAY | `beta` | named in its `game.json` (`bookId`), a book with no real game |
| `test-phaser/` | Phaser | `released` | named in its `game.json` (`bookId`), a book with no real game |

Each follows the engine's game package contract (`games/engine/README.md`) and has, no more than the shell scenarios need: a line of text on screen, a tap on the play area adds a point (with one sound, `point`, and one vibration, `point`), and the key `X` ends the run. `state()` returns `{t, score}`, where `t` is the play time in seconds. They grow only when a new shell scenario needs something: the released one offers Difficulty and one playtest setting, "Test stage", for GM-116 (saved settings kept and dropped), and is the panel with only the shared rows in GM-120; the game itself ignores both. The beta one has a longer note (`helpMore`) for GM-143, How to play, and the released one has none, so it has no such button. The beta one has two custom rows for GM-117 and GM-118: "Test pick" draws a button per choice plus "Not listed", which reports a value the game does not list (the row does not filter it, so the engine must), and "Test broken" throws while drawing; its `state()` also returns the run's `settings`. For GM-122, GM-124 and GM-125 the beta one also uses the frame's hook: it fills the strip with a line of text (upright across, on its side down, to keep the play area wide enough), marks the game screen `playing` while in play and `ended` when X ends the run, and leaves the engine to clear `ended` for the next run; the released one leaves the strip empty (GM-123).

Rules (repo check DI-20 in `tests/support/check_repo.py`): a test game's slug is its folder name and no real game's; its book exists and has no real game; its `game.js` imports nothing.
