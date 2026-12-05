# Game engine

The layer every book game runs in: the full-screen game screen, the loop, sound and vibration, and KAPLAY. It knows nothing about Nova Archive or any particular game. The host (in this app, `js/games.js`) passes a game's manifest and a few callbacks; the game package supplies the rest through the contract below.

| File | What |
|---|---|
| `shell.js` | Opens and closes the game screen, runs the loop, shows the panels, handles pause and auto-pause |
| `audio.js` | Sound and vibration service (Web Audio, no sound files), plus the sounds every game shares |
| `shell.css` | Default look of the game screen (loaded by `shell.js` on first open) |
| `vendor/kaplay.mjs` | KAPLAY 3001.0.19, MIT ([`vendor/kaplay.LICENSE.md`](vendor/kaplay.LICENSE.md)), unchanged except the source map line and one export: the font cache as `_fonts` (see Behaviour) |

## Host API
```js
import {open} from 'games/engine/shell.js';
const h = await open(manifest, {best, saveBest, back, prefs, savePrefs, settings, saveSettings, playtest});
h.close();
```
- `manifest`: the game's `game.json` (from the catalog).
- `best(difficulty)`: the best score so far for that difficulty (`easy`, `normal` or `hard`; always `normal` for a game without difficulty). `saveBest(n, difficulty)`: store a new score, return `true` if it is a new best. `back()`: the player asked to leave.
- `prefs`: the player's sound and vibration for all games, `{sound, vibrate}` (both `true` if missing). `savePrefs(prefs)`: called when the player changes one; the host stores it.
- `settings`: this game's saved settings, `{difficulty, <option id>: value}` (may be empty). The engine keeps only values the game still offers and fills in defaults. `saveSettings(settings)`: called when the player changes one; the host stores it for this game.
- `playtest`: `true` while the host's playtest tools are on; then settings marked `"playtest": true` are offered too (see Settings).
- The engine loads `games/<slug>/game.js` (and `frame.css`) relative to itself, so the host page's location does not matter.

## Game package contract
A game lives in `games/<slug>/` (the slug is the folder name).

### `game.json`
| Field | Required | What |
|---|---|---|
| `slug` | yes | Folder name |
| `bookId` | yes | The book the game belongs to (host data) |
| `title`, `genre`, `blurb` | yes | Shown by the host and on the game screen |
| `status` | yes | `beta` or `released` (host decides what to show) |
| `scoreLabel` | no | Label for the score ("Score" if missing) |
| `background` | no | Canvas background colour |
| `frame` | no | `true` to load `frame.css` |
| `intro` | no | One line at the top of the start screen |
| `help` | no | How-to-play lines on the start screen |
| `tips` | no | `{reason: line}`: shown on the game-over screen for that reason |
| `difficulty` | no | `true` to offer Easy / Normal / Hard in Settings |
| `settings` | no | The game's own options in Settings: `[{id, label, options: [[value, label], …], default, playtest}]`. Values are strings, numbers or `true`/`false` (an on/off switch is `[[true, "On"], [false, "Off"]]`). `"playtest": true` marks a setting for testing, offered only while the host's playtest tools are on |

### `game.js`
```js
export default function start(k, {seed, canvas, reducedMotion, audio, settings, onScore, onGameOver, test}) {
  return {update(dt) {}, draw() {}, destroy() {}, phase(p) {}, state() {}};
}
```
- `k`: the KAPLAY context on the engine's canvas: drawing, `dt`, keys.
- `seed`: use it for all randomness, so tests can repeat a run.
- `onScore(n)`: report the running score. `onGameOver(score, reason, {detail})`: end the run; `reason` is shown as the heading and picks the tip; `detail` (optional) is one line shown under the score, for example "Reached level 3".
- `update(dt)`: called only while playing, in steps of at most 1/30 s. Use `dt` for all movement (screens may run at 144 Hz).
- `draw()`: called every frame, also while paused.
- `audio`: the sound and vibration service (below).
- `settings`: the settings this run started with, `{difficulty, <option id>: value}` (`difficulty` is `normal` for a game without it). They do not change during a run: a change made while paused applies from the next run.
- `phase(p)`: optional, called on every phase change (`start`, `play`, `paused`, `over`): start or fade the game's continuous sounds.
- `destroy()`: remove anything you added, such as pointer listeners on `canvas`, and stop your sound layers.
- `state()`: optional, for tests only.
- `test`: test-only options from the test hook (`window.__gameTest.game`, below); `{}` in normal use. A game may read its own keys from it, for example Spice Run's `tuning` (overrides for `tuning.js`: one spice per level and a worm that stays still) and `level` (the level the run starts at), so a test reaches a later level without playing it out.
- Resizing: check `k.width()` and `k.height()` each frame. KAPLAY resizes the canvas after the window's resize event.
- Imports: only from your own package.

### Sound and vibration (`audio`)
Sound effects are made in code with the Web Audio API; there are no sound files.

| Call | What |
|---|---|
| `audio.play(name, fn)` | A named one-shot: `fn` makes it with `tone()` and `noise()`. Skipped while sound is off; the name goes to the test log |
| `audio.tone({f, f1, type, dur, gain, attack, at, pan, lp, lp1})` | A tone; `f → f1` glides the pitch, `lp → lp1` a low-pass filter, `at` delays it (seconds) |
| `audio.noise({filter, f, f1, q, dur, gain, attack, at, pan})` | A burst of filtered noise (sand, wind, crunch) |
| `audio.layer({source, filter, freq, q, pitch, rate, depth})` | A continuous sound (`source`: `noise` or an oscillator type), silent at first. Returns `{set({gain, freq, q, pitch, pan, rate, depth}), stop()}`; `set()` glides, so call it every update. `rate`/`depth` pulse the volume |
| `audio.vibrate(name, pattern)` | Vibrate (ms, or `[on, off, on, …]`) if the player has vibration on and the device can |
| `audio.sound`, `audio.vibration`, `audio.canVibrate` | Current settings and device support |

The engine handles the rest: starting audio on the first tap (browsers require one), the sound button in the top bar and the **M** key, sound and vibration in the Settings panel (vibration only where the device can vibrate), suspending audio while paused, in the background and when muted, a limiter on the output, and the shared sounds: button clicks, pause and resume, Start and Play again, a cue when the running score passes the best score (if there was one), and a flourish on the game-over screen for a new best.

Phone speakers play little below about 150 Hz: give low sounds harmonics above that (a sawtooth through a low-pass filter, band-passed noise).

### `frame.css`: decorative frame
Scope every rule with `.game-<slug>`. Hooks:

| Hook | What |
|---|---|
| `.game-<slug>` | The whole screen (background, colours) |
| `.gbar`, `.gtitle`, `.gscore`, `.gbtn` | Top bar and buttons (`.gbtn.gicon`: the sound button) |
| `.gframe` | Frame around the play area (padding, border pattern) |
| `.gc.tl`, `.gc.tr`, `.gc.bl`, `.gc.br` | Corner ornaments (hidden unless styled) |
| `.gstage` | The play area |
| `.gpanel`, `.gintro`, `.gtip`, `.gacts` | Start, settings, pause and game-over panels |
| `.gdetail` | The game-over detail line under the score (`onGameOver`'s `detail`) |
| `.gsets`, `.gset`, `.gsetl`, `.gseg`, `.gnote` | Settings rows, their labels, the button row (the chosen button is `.gbtn`, the others `.gbtn.ghost`), the pause screen's note |

Rules: CSS and inline SVG only; leave the play area at least the screen width minus 80 px; panels must fit a landscape phone without scrolling.

## Settings
**Settings** on the start, pause and game-over screens opens a panel (`#gameRoot[data-panel=settings]`; the phase stays as it was). Rows: Sound, Vibration (if the device can vibrate), Difficulty (if `difficulty`), then the game's `settings`. Each row is a group of buttons with `aria-pressed`. **Done** or Escape goes back: to the pause screen, or to the start screen with a new run if something changed. From the pause screen the run goes on unchanged and the pause screen says that the new settings start with the next run. Best scores are kept per difficulty; the start and game-over screens name the difficulty when it is not Normal. Design: `../README.md` section 4.8.

**Playtest settings:** a setting marked `"playtest": true` shows only while the host passes `playtest: true`; otherwise the game does not get it and plays as with its default. A run that starts with any playtest setting away from its default is a **test run**: it saves no best score, gives no new-best cue, and the start and game-over screens say "Test run: the best score is not saved" (`.gtest`). With more than six rows the panel uses four columns in landscape, and a row with more than four choices (`.gset.wide`) spans two.

## Behaviour
- Phases: `start` → `play` ⇄ `paused` → `over` → `play` (Play again). Exposed as `#gameRoot[data-phase]`, with the score in `data-score`.
- Auto-pause when the page is hidden or loses focus; Escape or P pauses; M turns sound on or off.
- On narrow screens (480 px or less) the back button shows only its arrow, to leave room for the title.
- KAPLAY runs with `global: false`, `maxFPS: 60`, pixel density at most 2, and the game stage as `root` (otherwise it restyles the host's `<html>` and `<body>`). After `quit()` the engine clears KAPLAY's module state (`_k.k = null`) so the next game starts clean, and before each `kaplay()` it empties KAPLAY's font cache (`_fonts`). That cache holds a glyph texture tied to the last canvas's WebGL context: left in place, every text in the next game drew as black blocks. It is emptied at start, not on close, because `quit()` draws one more frame and refills it.
- Test hook: if `window.__gameTest = {seed, speed, game}` is set before the engine loads, it uses that seed, runs the game `speed` times faster, passes `game` (optional) to the game as `test`, and exposes `window.__gameState()` and `window.__gameAudio()` (`{log, state, sound, vibration}`: the names of the sounds played and `vibrate:<name>` for each vibration, and the audio context state).
