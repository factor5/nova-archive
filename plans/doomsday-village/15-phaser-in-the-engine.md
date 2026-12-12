# Phaser inside the engine

Type: research
Status: resolved

## Question

How does Phaser 4 (latest 4.3.0, MIT; `dist/phaser.esm.min.js` is 1.56 MB minified, 411 KB gzipped) run inside the existing engine shell next to KAPLAY? Find out, from the repo and Phaser's own docs and source: how a game chooses its renderer in the package contract; Phaser's lifecycle against the shell's open, close, pause and auto-pause (create, destroy, a clean restart on Play again); its Scale Manager against the 360-unit world rule and rotation; overlap between Phaser's sound and the engine's `audio.js` and sound preferences; Phaser's HTML elements (`DOMElement`) and the shell's click and key handling; how the vendored file is cached by `sw.js`; and the layering check. Also measure whether a one-off custom Phaser build (bundled once, offline, and committed as a vendored file, so the site still has no build step) would be meaningfully smaller, and what it would cost to keep up to date.

## Answer (2026-12-12)

Findings, checked in headless Chromium against phaser@4.3.0: [research/phaser-in-the-engine.md](research/phaser-in-the-engine.md). Phaser's docs sites were unreachable; the source was used instead.

- **Renderer choice:** the shell must load one library or the other per game (one WebGL context per canvas), chosen by a `game.json` field such as `"renderer": "phaser"`. The game cannot import Phaser itself (DI-17 bars imports from `games/engine/`), so the engine owns the Phaser instance.
- **Lifecycle:** destroying and recreating Phaser leaks WebGL contexts; restarting scenes leaks nothing. So Play again restarts scenes rather than making a new game. Use 4.3.0 or later (the first to remove its window listeners on destroy).
- **Scale and rotation:** Phaser has no device-pixel-ratio support; scale mode `NONE`, the engine sizing the canvas to CSS size times dpr, and camera zoom `min(w,h)/360` keep the 360-unit rule and correct taps in both orientations.
- **Sound:** Phaser runs with `noAudio: true`; the engine's `audio.js` keeps all sound and the player's preferences.
- **HTML elements (`DOMElement`):** not advised; they paint over the pause panel and break with the dpr setup. Text and lists stay in Phaser.
- **Caching and checks:** `sw.js` needs no change; vendor as `.mjs` like KAPLAY. The DI-17 regex misses double-quoted imports, so the `sim/` check needs a better one.
- **Custom build:** a one-off esbuild bundle of the 2D UI modules is 801 KB minified, 225 KB gzipped (official: 1,562 KB, 409 KB); Phaser's own core entry is 249 KB gzipped. Upkeep: a module list of about 50 lines and a rebuild per upgrade. The research suggests starting with the official build and revisiting once the game's features settle; that choice goes to the author in [The three layers](16-three-layers.md).
