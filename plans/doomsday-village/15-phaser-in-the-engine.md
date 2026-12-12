# Phaser inside the engine

Type: research
Status: open

## Question

How does Phaser 4 (latest 4.3.0, MIT; `dist/phaser.esm.min.js` is 1.56 MB minified, 411 KB gzipped) run inside the existing engine shell next to KAPLAY? Find out, from the repo and Phaser's own docs and source: how a game chooses its renderer in the package contract; Phaser's lifecycle against the shell's open, close, pause and auto-pause (create, destroy, a clean restart on Play again); its Scale Manager against the 360-unit world rule and rotation; overlap between Phaser's sound and the engine's `audio.js` and sound preferences; Phaser's HTML elements (`DOMElement`) and the shell's click and key handling; how the vendored file is cached by `sw.js`; and the layering check. Also measure whether a one-off custom Phaser build (bundled once, offline, and committed as a vendored file, so the site still has no build step) would be meaningfully smaller, and what it would cost to keep up to date.
