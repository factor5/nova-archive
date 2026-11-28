# Game engine

The layer every book game runs in: the full-screen game screen, the loop, and KAPLAY. It knows nothing about Nova Archive or any particular game. The host (in this app, `js/games.js`) passes a game's manifest and a few callbacks; the game package supplies the rest through the contract below.

| File | What |
|---|---|
| `shell.js` | Opens and closes the game screen, runs the loop, shows the panels, handles pause and auto-pause |
| `shell.css` | Default look of the game screen (loaded by `shell.js` on first open) |
| `vendor/kaplay.mjs` | KAPLAY 3001.0.19, MIT ([`vendor/kaplay.LICENSE.md`](vendor/kaplay.LICENSE.md)), unchanged except the source map line |

## Host API
```js
import {open} from 'games/engine/shell.js';
const h = await open(manifest, {best, saveBest, back});
h.close();
```
- `manifest`: the game's `game.json` (from the catalog).
- `best`: the best score so far. `saveBest(n)`: store a new score, return `true` if it is a new best. `back()`: the player asked to leave.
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

### `game.js`
```js
export default function start(k, {seed, canvas, reducedMotion, onScore, onGameOver}) {
  return {update(dt) {}, draw() {}, destroy() {}, state() {}};
}
```
- `k`: the KAPLAY context on the engine's canvas: drawing, `dt`, keys.
- `seed`: use it for all randomness, so tests can repeat a run.
- `onScore(n)`: report the running score. `onGameOver(score, reason)`: end the run; `reason` is shown as the heading and picks the tip.
- `update(dt)`: called only while playing, in steps of at most 1/30 s. Use `dt` for all movement (screens may run at 144 Hz).
- `draw()`: called every frame, also while paused.
- `destroy()`: remove anything you added, such as pointer listeners on `canvas`.
- `state()`: optional, for tests only.
- Resizing: check `k.width()` and `k.height()` each frame. KAPLAY resizes the canvas after the window's resize event.
- Imports: only from your own package.

### `frame.css`: decorative frame
Scope every rule with `.game-<slug>`. Hooks:

| Hook | What |
|---|---|
| `.game-<slug>` | The whole screen (background, colours) |
| `.gbar`, `.gtitle`, `.gscore`, `.gbtn` | Top bar and buttons |
| `.gframe` | Frame around the play area (padding, border pattern) |
| `.gc.tl`, `.gc.tr`, `.gc.bl`, `.gc.br` | Corner ornaments (hidden unless styled) |
| `.gstage` | The play area |
| `.gpanel`, `.gintro`, `.gtip`, `.gacts` | Start, pause and game-over panels |

Rules: CSS and inline SVG only; leave the play area at least the screen width minus 80 px; panels must fit a landscape phone without scrolling.

## Behaviour
- Phases: `start` → `play` ⇄ `paused` → `over` → `play` (Play again). Exposed as `#gameRoot[data-phase]`, with the score in `data-score`.
- Auto-pause when the page is hidden or loses focus; Escape or P pauses.
- KAPLAY runs with `global: false`, `maxFPS: 60`, pixel density at most 2, and the game stage as `root` (otherwise it restyles the host's `<html>` and `<body>`). After `quit()` the engine clears KAPLAY's module state (`_k.k = null`) so the next game starts clean.
- Test hook: if `window.__gameTest = {seed, speed}` is set before the engine loads, it uses that seed, runs the game `speed` times faster, and exposes `window.__gameState()`.
