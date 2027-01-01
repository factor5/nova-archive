# Game engine

The layer every book game runs in: the full-screen game screen, the loop, sound and vibration, and the renderer, Phaser 4. It knows nothing about Nova Archive or any particular game. The host (in this app, `js/games.js`) passes a game's manifest and a few callbacks; the game package supplies the rest through the contract below.

| File | What |
|---|---|
| `shell.js` | Opens and closes the game screen, runs the loop, shows the panels, handles pause and auto-pause |
| `difficulty.js` | The three difficulty levels and their names, imported by the engine and by `js/games.js` (so it is precached; no imports of its own) |
| `audio.js` | Sound and vibration service (Web Audio, no sound files), plus the sounds every game shares unless it brings its own |
| `shell.css` | Default look of the game screen (loaded by `shell.js` on first open) |
| `vendor/phaser-4.3.0.mjs` | Phaser 4.3.0, MIT ([`vendor/phaser.LICENSE.md`](vendor/phaser.LICENSE.md)): the npm package's `dist/phaser.esm.min.js`, unchanged (sha256 `5d4b22d4…85bc98b3`). 4.3.0 is the first version that removes its window listeners on destroy. An upgrade is its own PR |

The renderer is loaded when a game opens, never with the app.

## Host API
```js
import {open} from 'games/engine/shell.js';
const h = await open(manifest, {best, saveBest, back, deeper, prefs, savePrefs, settings, saveSettings, progress, saveProgress, playtest});
h.close();
h.stepBack();
```
- `manifest`: the game's `game.json` (from the catalog).
- `best(difficulty, choice)`: the best score so far for that difficulty (`easy`, `normal` or `hard`; always `normal` for a game without difficulty) and, in a game with `bestPer`, for the run's choice of that setting. `saveBest(n, difficulty, choice)`: store a new score, return `true` if it is a new best. `back()`: the player asked to leave.
- `deeper(steps)`: optional (see One step back): called after a tap with the number of steps back there are to its start screen. The host makes the device's back button take them, with `h.stepBack()` for each.
- `prefs`: the player's sound and vibration for all games, `{sound, vibrate}` (both `true` if missing). `savePrefs(prefs)`: called when the player changes one; the host stores it.
- `settings`: this game's saved settings, `{difficulty, <option id>: value}` (may be empty). The engine keeps only values the game still offers and fills in defaults. `saveSettings(settings)`: called when the player changes one; the host stores it for this game.
- `progress()`: what this game has saved with `saveProgress(progress)`, or `null`: a plain object that only the game reads. `saveProgress` returns `true` if it was stored.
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
| `renderer` | yes | The renderer the game runs on. Allowed values: `"phaser"` (Phaser 4, see Phaser). No default (repo check DI-24; see One renderer, room for another) |
| `bestPer` | no | The id of one of the game's settings whose choices each keep their own best score, for each difficulty (added 2027-01-01 for Icebreaker's boards). Scores from before count for the default choice; the Games tab and the book page show the highest. Not for a playtest setting |
| `edition` | no | A number, for a game made anew under its old slug: the host then keeps its best scores and progress apart from the old game's |
| `scoreLabel` | no | Label for the score ("Score" if missing) |
| `background` | no | Canvas background colour |
| `frame` | no | `true` to load `frame.css` |
| `intro` | no | One line at the top of the start screen; a game with a menu of its own has its text there instead (see The game's menu) |
| `help` | no | How-to-play lines on the start screen, and first in the How to play panel if the game has one |
| `helpMore` | no | More how-to-play lines, shown only in the How to play panel (see How to play); without it the game has no such panel |
| `tips` | no | `{reason: line}`: shown on the game-over screen for that reason |
| `difficulty` | no | `true` to offer Easy / Normal / Hard in Settings |
| `settings` | no | The game's own options in Settings: `[{id, label, options: [[value, label], …], default, playtest}]`. Values are strings, numbers or `true`/`false` (an on/off switch is `[[true, "On"], [false, "Off"]]`). `"playtest": true` marks a setting for testing, offered only while the host's playtest tools are on. `"row": "custom"` marks a custom row that `game.js` draws (see Settings); without it the setting is a text row. `"labelAbove": true` puts a custom row's label above it (see Settings). `default` must be one of the values, and the ids `sound`, `vibrate` and `difficulty` are reserved (repo checks DI-21 to DI-23) |

### `game.js`
```js
export default function start(game, {Phaser, fit, seed, canvas, layer, frame, reducedMotion, audio, settings, best, progress, saveProgress, toStart, choice, onScore, onGameOver, test}) {
  return {update(dt) {}, draw() {}, destroy() {}, phase(p) {}, state() {}, sharedSounds: {}, menu: {}};   // only destroy() is required
}
```
- `game`, `Phaser`, `fit`: what the renderer gives the game: the engine's `Phaser.Game`, the library and the 360-unit rule for a camera (see Phaser).
- `layer`: an empty element over the canvas for the game's own HTML (see The HTML layer).
- `frame`: `{strip, set(name, value)}`, the frame's strip and marks, for a frame that reacts to play (see The frame's strip and marks).
- `seed`: use it for all randomness, so tests can repeat a run.
- `best`: the best score for this run's difficulty (and choice, with `bestPer`) when the run started (`0` if none), for a game that shows it in its own HUD; the engine's top bar shows it too.
- `onScore(n)`: report the running score. `onGameOver(score, reason, {detail, steps})`: end the run; `reason` is shown as the heading and picks the tip; `detail` (optional) is one line shown under the score, for example "Reached level 3"; `steps` (optional) is the run's record (see The run's record).
- `update(dt)`: optional, called only while playing, in steps of at most 1/30 s. Use `dt` for all movement (screens may run at 144 Hz).
- `draw()`: optional, called every frame after the render, also while paused.
- `audio`: the sound and vibration service (below).
- `settings`: the settings this run started with, `{difficulty, <option id>: value}` (`difficulty` is `normal` for a game without it). They do not change during a run: a change made while paused applies from the next run.
- `progress`, `saveProgress(progress)`: for a story longer than one run (added for *Wildward*, 2026-12-30, `../deathworld/README.md` 20): what the game last saved, or `null`, and a call that saves a new plain object in its place and returns `true` if that worked. The game checks what it reads. A test run (see Settings) gets `null` and saves nothing. A new `edition` starts without progress.
- `toStart()`: goes to the start screen, for a button in the game's own HTML; it asks first if something would be lost (see One step back).
- `choice`: what the player picked on the game's own menu, or `null` (see The game's menu).
- `menu`: optional, the game's own start menu (see The game's menu).
- `phase(p)`: optional, called on every phase change (`start`, `play`, `paused`, `over`): start or fade the game's continuous sounds.
- `destroy()`: remove anything you added, such as pointer listeners on `canvas`, and stop your sound layers.
- `state()`: optional, for tests only.
- `sharedSounds`: optional, the game's own versions of the shared sounds (see The shared sounds).
- `export const rows = {<setting id>(el, {value, choices, choose}) {…}}`: optional named export, the game's custom rows (see Settings); one for each setting marked `"row": "custom"` and no others (repo check DI-23). The row's code may live in its own module that `game.js` imports.
- `export const panel = (el, info) => cleanup`: optional named export, the game's own look for the panels (see The panels' look).
- `test`: test-only options from the test hook (`window.__gameTest.game`, below); `{}` in normal use. A game may read its own keys from it, for example Spice Run's `tuning` (rule overrides for `sim/tuning.js`, such as one spice per level and a worm that stays still; an unknown key throws) and `level` (the level the run starts at), so a test reaches a later level without playing it out.
- Resizing: the engine resizes the canvas with the stage; listen to the scale manager's `resize` event (see Phaser).
- Imports: only from your own package.

### Phaser
A game with `"renderer": "phaser"` in `game.json` runs on Phaser 4:

```js
export default function start(game, {Phaser, fit, seed, canvas, layer, frame, reducedMotion, audio, settings, best, onScore, onGameOver, test}) {
  game.scene.add('main', MainScene, true);
  return {destroy() {}, phase(p) {}, state() {}};   // update(dt) and draw() are optional
}
```
- `game`: the one `Phaser.Game` of this game screen, made by the engine on its canvas. Add your scenes to it. Never make or destroy a `Phaser.Game` yourself, and never import Phaser: the game gets it as `Phaser` (DI-17).
- The engine's config: WebGL on the engine's canvas, `scale.mode` `NONE` (the engine sizes the canvas to the stage times the pixel ratio, at most 2, and resizes it on rotation), `audio.noAudio` (play sound with `audio`, never Phaser's sound), no keyboard (touch only; the engine keeps Escape, P and M), 60 fps at most. Phaser's own random generator is not the run's seed: use `seed` for anything the rules depend on.
- `fit(camera, box)`: the 360-unit world rule. It shows `box` (a rectangle in CSS pixels relative to the stage, such as the map area of your HTML layer; the whole stage if left out) through `camera`, with the box's shorter side 360 world units. Call it again whenever the box or the canvas size changes (the scale manager's `resize` event, or a `ResizeObserver` on the box). Text needs `resolution` set to the pixel ratio to stay sharp.
- **Play again and Restart** call your `destroy()`, then `start()` again on the same `Phaser.Game`. `destroy()` removes or stops your scenes (`game.scene.remove(key)`) and anything you added to `layer`, so `start()` can add them afresh.
- **Pause:** outside `play` the engine pauses your active scenes (their update, timers and tweens stop; they still draw) and resumes them on `play`. A scene you paused yourself stays paused.
- `update(dt)` and `draw()` are optional: if present the engine calls them (`update` only while playing, from Phaser's step; `draw` after each render). Scenes may use their own `update` instead; it stops while paused.
- The test hook's `speed` also multiplies every scene's timer and tween clock. With a speed other than 1, Phaser's start-up frame cap (`fps.panicMax`) is off, so each frame counts its real time, up to 200 ms, even in the first frames; on a slow CI runner a short title card otherwise took many seconds (issue #94).
- Close destroys the `Phaser.Game` once and gives back its WebGL context.
- Taps: the engine re-measures where the canvas sits on the page on every resize, page scroll and start of play, so Phaser maps a tap to the right point (measured while the book page was still scrolling into view, taps landed hundreds of pixels off).

### One renderer, room for another
Decided 2026-12-26 with the author, built 2026-12-27 as the last step of Icebreaker's move to Phaser (`../neuromancer/README.md` 10.8).
- **KAPLAY is gone:** it was the first renderer, and every game has moved to Phaser. Its library, licence and shell path left the repo, with GM-92, which checked a KAPLAY fault (its id is retired).
- **`renderer` is required,** with `"phaser"` as its only value. The author may want another engine later for games closer to 3D, so each game says which one it runs on.
- **No default, so no silent mistake:** a repo check (DI-24) fails a game whose `renderer` is missing or unknown, the shell refuses to open one, and the `game.json` table above lists the allowed values.
- **To add a renderer later** (its own decision, with an ADR): vendor the library in `vendor/` with its licence, give the shell a view for it beside Phaser's (`RENDERERS` in `shell.js`), add its name to the repo check and the table, describe its contract here as Phaser's is, and add a shell test game that runs on it.

### The HTML layer
`layer` is an empty `div` (`#gLayer`, `.glayer`) in the play area, over the canvas and under the engine's panel. Any game may fill it, for example with a panel of lists and buttons that need the phone's own scrolling and text wrapping.
- It shows only in `play`: on the start, pause, settings and game-over screens it is hidden (`display: none`) and inert, and it never paints over the engine's panel. Measure boxes inside it with a `ResizeObserver`, not when `start()` runs: it is hidden then.
- It lets taps through to the canvas (`pointer-events: none`); set `pointer-events: auto` on your own panels. Style it in your `frame.css`, scoped with `.game-<slug>`.
- Never use `data-g` inside it: the engine acts on any click on a `data-g` element. Give buttons their own data attributes, which tests can click.
- The engine empties nothing in it: your `destroy()` removes what you added. The element itself goes when the game screen closes.

### The frame's strip and marks
Decided 2026-12-21 in Long Tour's frame Q&A (`../forever-war/README.md` 4.13), built first in the engine so any game can use it. `frame` lets a game's frame show gauges and react to play:
- `frame.strip`: an empty element (`#gStrip`, `.gstrip`) under the top bar. It shows only while the game fills it (`.gstrip:empty` is hidden), as a row; on a phone on its side (landscape, at most 520 px tall) the engine moves it to a column right of the play area. Fill it with your own HTML, such as lamps, a counter or a gauge, and style it in your `frame.css`; the engine places it and nothing more. Unlike the HTML layer it shows on every screen, not only in play. Mind the frame rule (play area at least the screen width minus 80 px): a column on its side counts against it.
- `frame.set(name, value)`: puts `data-<name>` on the game screen (`#gameRoot`) for `frame.css`, for example `frame.set('hit', true)` and `.game-<slug>[data-hit] .gstage {…}`. `true` sets it empty, a number or string sets that value, `null` or `false` removes it. Names are lowercase letters, digits and hyphens, starting with a letter; `phase`, `score` and `panel` are the engine's own. The engine refuses any other name, and those three, with a warning. A finished run's `set` does nothing, so a late timer from it cannot put a mark back.
- **Each run starts clean:** before every `start()` (the first run, Restart and Play again) the engine empties the strip and removes every mark the last run set, so `destroy()` need not, and `start()` fills the strip afresh.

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
| `audio.ctx` | The `AudioContext`, or `null` where there is none, for a game that works out its own samples (Icebreaker, `../neuromancer/README.md` 9.2). Start its sounds inside `audio.play(name, fn)`, so mute and the test log hold; connected to `ctx.destination` they bypass the engine's limiter, so bring one |

The engine handles the rest: starting audio on the first tap (browsers require one), the sound button in the top bar and the **M** key, sound and vibration in the Settings panel (vibration only where the device can vibrate), suspending audio while paused, in the background and when muted, a limiter on the output, and the shared sounds (below).

Phone speakers play little below about 150 Hz: give low sounds harmonics above that (a sawtooth through a low-pass filter, band-passed noise).

### The shared sounds
The engine plays these for every game. A game whose mood they would break replaces them: `start()` returns `sharedSounds`, an object with a function for each one it replaces. Decided 2026-12-28 in Icebreaker's sound Q&A (`../neuromancer/README.md` 9.1).

| `sharedSounds` | When | The engine's own |
|---|---|---|
| `click()` | A button, a choice in Settings, sound switched on | A short click |
| `start()` | Start, Restart and Play again | Three rising notes |
| `pause()`, `resume()` | The game pauses; it goes on | Two notes down; two notes up |
| `best()` | The running score passes the best score, if there was one | Three quick notes, and a vibration |
| `newBest()` | The game-over screen of a new best | A flourish, and a vibration |

- Each function makes the whole moment, its vibration included. Use `audio.play` and `audio.vibrate`, so the player's settings hold and the test log names it.
- A sound the game leaves out, or whose function throws (with a console warning), stays the engine's. An error inside the function given to `audio.play` is only silence: `audio.play` swallows it, as for every sound. A game without `sharedSounds` sounds as before.
- They belong to the run, so they can follow its `settings`: a setting changed on the pause screen changes them from the next run. Restart and Play again already play the new run's `start()`.
- The audio stops 350 ms after a pause (at once when the page is hidden) and goes on at Resume or Restart, so what is left of a longer `pause()` sound is heard then. Closing the game stops the audio at once.
- The short vibration when the player switches Vibration on stays the engine's.

### `frame.css`: decorative frame
Scope every rule with `.game-<slug>`. A game may also add its own painted canvases to `.gbar`, `.gframe` and `.gc` (`aria-hidden`, `pointer-events: none`), found from its `canvas` with `closest('.game')`; they go when the engine removes the screen (Spice Run's `frame.js`). Hooks:

| Hook | What |
|---|---|
| `.game-<slug>` | The whole screen (background, colours) |
| `.gbar`, `.gtitle`, `.gscore`, `.gbtn` | Top bar and buttons (`.gbtn.gicon`: the sound button) |
| `.gframe` | Frame around the play area (padding, border pattern) |
| `.gc.tl`, `.gc.tr`, `.gc.bl`, `.gc.br` | Corner ornaments (hidden unless styled) |
| `.gstrip`, `[data-<name>]` on `.game-<slug>` | The frame's strip and the marks a game sets (see The frame's strip and marks) |
| `.gstage` | The play area |
| `.glayer` | The game's HTML layer over the canvas (see The HTML layer) |
| `.gpanel`, `.gintro`, `.gtip`, `.gacts` | Start, How to play, settings, pause and game-over panels |
| `.gmenu`, `.gwhat` | The buttons of a game with a menu of its own, and the note under a button's name (see The game's menu) |
| `.gdetail` | The game-over detail line under the score (`onGameOver`'s `detail`) |
| `.gbest`, `.gbest[data-new]` | The game-over screen's best score, and a new one (not in a test run) |
| `.gsteps`, `.gstep`, `.gstep[data-on]` | The run's record (see The run's record) |
| `.gsets`, `.gpane.gshared`, `.gpane.ggame` | The Settings panel's two panes: the shared settings and the game settings (only if the game has any) |
| `.gset`, `.gsetl`, `.gseg`, `.gset.gcustom .gcrow`, `.gnote` | Settings rows, their labels, a text row's choices, a custom row's space (the chosen button is `.gbtn`, the others `.gbtn.ghost`; they wrap onto more lines if they do not fit; the agent's choice, for the author to confirm: `../README.md` 4.8), the pause screen's note |

Rules: CSS and inline SVG, or canvases painted in code, no image files (one exception, for pictures a script makes from the game's own drawing: `../README.md` 4.6); leave the play area at least the screen width minus 80 px; panels look the same on a phone on its side as upright, with no landscape-only rules, and scroll there if too tall (`../README.md` 4.6, 2026-12-20). On the Settings panel's hooks a game restyles the look only: colours, fonts, borders, backgrounds and button styles; where the panes and rows sit, their order and widths stay the engine's (decided 2026-12-20; no automatic check). Inside its own custom rows a game styles anything.

## The run's record
Decided 2026-12-25 in Spice Run's menus Q&A (`../dune/README.md` 10.12). `onGameOver`'s `steps: {done: [true, false, …], label}` draws a row of marks on the game-over screen, one for each step of the run (a level, a wave), filled where `done` is true; `label` says the same in words for screen readers. With it the screen reads: the score, the best score, the marks, the detail line, the tip. Plain dots unless the game's `frame.css` styles them (`.gsteps`, `.gstep`, `.gstep[data-on]`). Without `steps` the screen is as before.

## The panels' look
Added 2026-12-25 with Spice Run's parchment panels (the build's choice, for the author to confirm: the Q&A decided the look and hooks for the record and the best score). The engine draws every panel, and `frame.css` styles it; a game that also paints one (Spice Run's parchment) exports `panel(el, {kind, first, reason, isNew, reducedMotion})` from `game.js`. The engine calls it each time it has drawn a panel, visible and at its size:
- `el`: the panel (`.gpanel`). The game may add its own canvases to it, to its buttons, and beside it in `.gstage` (`aria-hidden`, `pointer-events: none`), and classes and data attributes of its own. It never changes the words, the buttons or where they sit. One exception (2027-01-01, for Icebreaker, `../neuromancer/README.md` 12.7): in How to play it may put a name and a picture beside each line, the lines keeping their words and their order, and add a line of its own among them for what only the chosen board has (`../neuromancer/README.md` 12.10).
- `kind`: `start`, `paused`, `settings`, `howto`, `menu` (a screen that the start menu opened, or the question before a run is left) or `over`; `first`: `false` when the player comes back to a screen from Settings or How to play; for `over` also `reason` (as given to `onGameOver`) and `isNew` (a new best score).
- It may return a cleanup, called before the next panel is dressed, when play starts and when the game closes: remove what was added beside the panel and the classes set on it (its content the engine replaces itself).
- If it throws, the panel stays as `frame.css` styles it, with a console warning.

## The game's menu
Added 2027-01-01 for *Wildward* (`../deathworld/README.md` 28), whose player chooses between going on, a new game and a chapter. A game that returns `menu` from `start()` has the choices on its start screen. The other games keep the start screen with one **Start**.
```js
menu: {
  start: () => ({title, text: [], note, items: [{label, note, choice}, {label, note, screen: {…}}]}),
  now: () => ({where, again: {label, choice}, loses}),
}
```
- `start()`: the start screen. `title` (the game's if missing), `text` (paragraphs of the story, `.gintro`) and `note` (a plain line) are optional. Each item is a button, the first one the large one. One with a `choice` starts a run: the engine calls the game's `start()` again with that `choice`, which only the game reads. One with a `screen`, of the same form, opens it, with **Back**. Below the items the engine puts How to play, Settings and **Leave the game**.
- `now()`: the run as it is. `where` is a line on the pause screen; `again` is the button there and on the game-over screen that plays it again, in place of Restart and Play again, or `null` once a finished run has nothing to play again (only on the game-over screen); `loses` says what would be lost by leaving now, or is empty. Then the engine asks before it goes to the start screen.

## One step back
Decided 2027-01-01, first for *Wildward*, then for every game (`../README.md` 3). Only the start screen closes the game, with **Leave the game**; the pause and game-over screens have **Start screen**.
- The arrow in the top bar and the device's back button go from play to the pause, from the pause (or the game-over screen) to the start screen, and from there out of the game. Settings, How to play and a screen of the menu close first. On the question, back goes on to the start screen, so pressing it again and again always leads out.
- **The question:** going from the pause to the start screen ends the run, so the engine asks first: "Your run will end, and its score will not count." (a test run: "Your run will end."). A game with a menu of its own gives its own words, or none when nothing would be lost (`loses`). Restart does not ask.
- **The device's back button** works through the page's history: the host adds an entry for each step, always right after a tap, because Chrome's back button skips entries that a page adds without one.

## How to play
Decided 2026-12-25 in Spice Run's menus Q&A (`../dune/README.md` 10.12). A game with `helpMore` in its `game.json` gets a **How to play** button on the start and pause screens, so the start screen can stay short. It opens a panel (`#gameRoot[data-panel=howto]`; the phase stays as it was) with every note, `help` first, then `helpMore`; the panel scrolls if it is too tall. **Done** or Escape goes back to the screen that opened it, scrolled as it was, with focus on its How to play button. A game without `helpMore` has no button.

## Settings
Decided 2026-12-20 on the wayfinder map [Game settings panel](https://github.com/factor5/nova-archive/issues/162) ([ADR 0002](../../docs/adr/0002-settings-panel-game-rows-plug-in.md); design and build plan: `../README.md` section 4.8; diagrams: `../../docs/settings-panel-architecture.md`). Built by four pull requests (Settings data, panel layout, custom rows, Long Tour's Ship stepper); all four are built; Long Tour's Ship is the first real game's custom row.

**Settings** on the start, pause and game-over screens opens a panel (`#gameRoot[data-panel=settings]`; the phase stays as it was). **Done** or Escape closes it, back to the screen that opened it, with focus on that screen's Settings button; nothing in the panel can block them. From the pause screen the run goes on unchanged and the pause screen says that the new settings start with the next run ("Tap “Restart” to use them now"); from the start screen a change starts a fresh run, so the screen names the new difficulty; from the game-over screen Play again starts the run with it. Best scores are kept per difficulty; the start and game-over screens name the difficulty when it is not Normal.

**Panes.** The **shared settings** (Sound, Vibration if the device can vibrate, Difficulty if `difficulty`) fill the shared pane: first, the same in every game, never hidden, replaced or reordered by a game. The **game settings** (the game's `settings`, in their order) fill the game pane. The panes are stacked, shared first, a line between, and Done is at the bottom, upright and on its side alike. Every row has its label beside its choices, unless a custom row asks for it above; in the game pane each row takes the pane's whole width, one per line. The panel scrolls if it is too tall, as it may on a phone on its side; fitting an upright phone is the game's job (`../README.md` 4.8).

**Text row:** the engine draws a group of buttons with `aria-pressed`, one per choice, and handles them, as before.

**Custom row** (`"row": "custom"` in `game.json`): the game draws it in HTML and controls it: its buttons, taps, focus and keys (arrows, Enter) inside its line, at a height it picks; pictures, SVG or a small canvas of its own. Each time the panel opens, the engine calls the game's row (shape decided by the author at the custom-rows build, 2026-12-20):
```js
export const rows = {
  ship(el, {value, choices, choose}) {   // el: the empty element to fill, inside the row's line (.gcustom .gcrow)
    // value: the saved value; choices: [[value, label], …] from game.json; choose(v): report a chosen value
    return () => {};                     // optional: cleanup, called before the row goes
  },
};
```
The engine draws the label beside `el`, as on a text row. With `"labelAbove": true` on the setting in `game.json` the label goes above `el`, which then has the pane's whole width (decided 2026-12-28 for Icebreaker's theme icons, `../neuromancer/README.md` 11.9); a text row ignores it. The row lives while the panel is open (a choice on another row changes only that row); when the panel closes the engine calls the cleanup and removes the row, so nothing carries over but the saved value. A choice does not redraw the row: the row shows it itself, and focus stays where the row put it.
- The row reports the chosen value; the engine saves it at once, or ignores it if it is not a listed choice (the saved value stays). One custom row sets one setting.
- The controls' accessible names are the choices' text labels (stated in the game's README; no test pins it). The engine gives every row, text or custom, its current choice's label (`data-choice` on `.gset`), so the test steps "the setting X is Y" and "I set X to Y" work on both kinds.
- The panel's focus order is the shared pane, the game pane, then Done; inside its line the row decides.
- Escape and Done close the panel whatever the row does with keys and taps (the engine reads Escape before the row does).
- If `rows[<id>]` is missing, or throws while drawing, the engine draws the setting as a text row from the choices' labels (with a console warning), so it stays usable. The repo check DI-23 fails a PR where a setting is marked custom without a row in `rows`, or `rows` has a row for a setting not marked custom.

**Saving** stays with the engine and the host: the engine checks saved values against `game.json`, fills in defaults (the first choice if `default` is not listed) and drops values for settings no longer declared and values that are not listed choices at the next save. A saved playtest value is kept while the playtest tools are off. The three difficulty levels and their names live in one small engine module, which `js/games.js` also imports; the key for best scores (`slug@<difficulty>`, with `edition` `slug#<edition>@<difficulty>`) stays in the app.

**Playtest settings:** a setting marked `"playtest": true` shows only while the host passes `playtest: true`; otherwise the game does not get it and plays as with its default. A run that starts with any playtest setting away from its default is a **test run**: it saves no best score and no progress, gives no new-best cue, and the start and game-over screens say "Test run: the best score is not saved" (`.gtest`).

## Behaviour
- Phases: `start` → `play` ⇄ `paused` → `over` → `play` (Play again). Exposed as `#gameRoot[data-phase]`, with the score in `data-score`.
- Auto-pause when the page is hidden or loses focus; Escape or P pauses; M turns sound on or off.
- On narrow screens (480 px or less) the back button shows only its arrow, to leave room for the title.
- Phaser: see Phaser above. Destroy takes effect on Phaser's next frame, so a game closed while the tab is hidden is cleaned up when it is shown again.
- Test hook: if `window.__gameTest = {seed, speed, game}` is set before the engine loads, it uses that seed, runs the game `speed` times faster, passes `game` (optional) to the game as `test`, and exposes `window.__gameState()` and `window.__gameAudio()` (`{log, state, sound, vibration}`: the names of the sounds played and `vibrate:<name>` for each vibration, and the audio context state).
