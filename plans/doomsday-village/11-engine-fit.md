# Engine fit

Type: research
Status: resolved

## Question

Does the game engine (`games/engine/`: KAPLAY canvas, the shell's panels, the game package contract) suit a menu- and panel-heavy management game, or should most of the screen be DOM inside the game screen? What does the contract allow (can a game draw its own DOM, is there text input, scrolling, how does the 360-unit world rule apply), and how have the other games handled text and lists? Answer from the repo itself.

## Answer (2026-12-12)

Findings: [research/engine-fit.md](research/engine-fit.md). The engine suits canvas games with a few HUD labels: every game so far computes its own rectangular tap targets, no list has more than 4 items, and nothing supports scrolling lists or long text. Canvas text wraps at spaces only and is invisible to Playwright text locators. The contract neither allows nor forbids a game adding its own DOM (the layering check allows it inside the game folder), but a game's DOM hits known traps in the shell (`data-g` clicks, the pause panel's stacking, document-level keys, the "never scrolls" rule).

**Superseded (2026-12-12):** the author chose Phaser 4 for this game instead ("my feeling is that the problems you describe with the engine might be just a result of bad design"), with a three-layer split; see the map's Notes and [Phaser inside the engine](15-phaser-in-the-engine.md). The options below are kept as the record.

Three options, for the author to choose in [The phone screen](10-phone-screen.md):
- **A. All canvas**: no contract change; lists, text fitting and both orientations built by hand.
- **B. Hybrid**: the village map on canvas, the report, people, actions and resources as the game's own DOM panels, after a short clarification in the engine contract (the research leans this way).
- **C. Engine DOM layer**: the engine offers panels to every game; cleanest, but an engine PR first.
