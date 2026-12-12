# Engine fit: findings

Date: 2026-12-12. Ticket: [11-engine-fit.md](../11-engine-fit.md). Sources: the repo only (engine source, the vendored KAPLAY build, the four games, tests, git log). Line numbers are for `main` on that date. `games/engine/vendor/kaplay.mjs` is minified, so most of it sits on line 54; for that file, the search string is given as well.

## Short answer

The engine handles a canvas game with a few HUD labels and the occasional full-screen card well. It has nothing for scrolling lists, long or wrapped text, or many tappable rows, which a management screen needs. The contract does not forbid a game from adding its own DOM inside the game screen, but it does not describe doing so either, and the engine's stated design is "the game draws in a canvas". Of the three options below, a **hybrid** (canvas for the village map, DOM for the report, people list, action picker and resources) fits the planned screen best. It needs a short clarification in the engine contract, and a few pitfalls must be avoided. **Choosing between the options is up to the author.**

## 1. What the contract allows

### 1.1 Drawing and DOM
- The game gets `k` (the KAPLAY context on the engine's canvas) and `canvas` (`games/engine/README.md:46-50`). The engine's header comment states the intent: "The game draws in a canvas; everything else here is plain HTML so it stays accessible and testable" (`games/engine/shell.js:1-2`).
- No rule forbids a game from creating DOM elements. The only related rule is in `destroy()`: "remove anything you added, such as pointer listeners on `canvas`" (`games/engine/README.md:58`). That reads as allowing additions, but DOM elements are not mentioned. **No game adds DOM today**: the only `createElement`/`innerHTML`/`appendChild` under `games/` is in `shell.js` (a repo-wide grep found nothing else).
- Where DOM would go: the canvas and the shell's panel are siblings inside `.gstage` (`shell.js:61`). `.gstage` is `position:relative` (`shell.css:17`), the canvas fills it with `position:absolute; inset:0` (`shell.css:20`), and `.gpanel` is absolutely centred over it (`shell.css:21-22`). A game could append an element to `canvas.parentElement`.
- Styling: `frame.css` must scope every rule with `.game-<slug>` and is "CSS and inline SVG only" (`games/engine/README.md:80-94`). The listed hooks are only the shell's own classes, so classes a game invents are not covered by the contract yet.
- Text input: the contract has none. On phones the engine has touch only (`games/README.md:191`). The settings panel is built from button rows (`shell.js:137-140`).

### 1.2 Text rendering limits (canvas)
- All four games draw text with `k.drawText` (for example `games/doomsday-book/game.js:147`, `games/forever-war/game.js:243`, `games/neuromancer/game.js:144`). No game loads a font, so every one uses KAPLAY's default, `"monospace"` (`kaplay.mjs:2`, `var ss="monospace"`).
- KAPLAY draws each glyph once at 64 px into a 2048×2048 texture per font, then scales it to the size asked for. If the texture fills up, it throws `"Font atlas exceeds character limit"` (`kaplay.mjs:54`, search `Font atlas exceeds`).
- Wrapping: give a `width` and KAPLAY breaks lines at spaces. It cannot clip to a height, add an ellipsis, scroll or hyphenate (same function, search `t.width&&c+V>t.width`). Fitting text to a box is the game's job, as the existing card screens do by hand with a squeeze factor (`games/forever-war/game.js:278`, `games/neuromancer/game.js:214`).
- Styled-text syntax: `[` starts a style tag and `\` escapes a character (`kaplay.mjs:54`, search `function $n`). Any text that contains a literal bracket or backslash must be escaped.
- Canvas text cannot be read by assistive technology or selected, and tests cannot locate it by its text.

### 1.3 Known pitfall: KAPLAY's font cache
- KAPLAY keeps each font's glyph texture in module state, tied to the previous canvas's WebGL context. After leaving a game and playing again, every piece of canvas text drew as black blocks. Fixed in `94d1f1f` / `815e487` ("empty KAPLAY's font cache before each game"), version bump `b7e625d` / `9858554`.
- The fix: the vendored KAPLAY exports its cache as `_fonts` (`kaplay.mjs:1` header), and the engine empties it before every `kaplay()` call, not on close, because `quit()` draws one more frame and refills it (`shell.js:69-71`, `games/engine/README.md:105`). It is guarded by scenario GM-92 (`tests/features/13-games.feature:176-185`, step at `tests/steps/games.py:154-157`).
- What this means here: a text-heavy canvas game leans on this fix more than any game so far. Loading a custom font would add another cache entry, which the fix already handles because it empties every entry. Text drawn in the DOM avoids the issue entirely.

### 1.4 The 360-unit world rule
- This is **not part of the engine contract** (it is absent from `games/engine/README.md`). Each game adopted it as a convention: `games/dune/README.md:66`, `games/forever-war/README.md:74`, `games/neuromancer/README.md:89`, `games/doomsday-book/README.md:104`. In code: `games/dune/game.js:19,80` (`u=min(w,h)/360`), `games/forever-war/game.js:5,44`, `games/doomsday-book/game.js:6,77`.
- The current Doomsday game applies it only to the village square. Its cards, HUD and hint are laid out in screen pixels (`games/doomsday-book/game.js:54-78`; text sizes such as 13 and 15 px at lines 259-262 and 293-294). A management game would do the same: the rule fits a map, but text and lists need real pixel or CSS sizes so they stay legible.

### 1.5 Pause and auto-pause
- The engine owns the loop. `update(dt)` runs only while playing, in steps of at most 1/30 s; `draw()` runs every frame, including while paused (`games/engine/README.md:53-54`, `shell.js:198-204`).
- Auto-pause happens when the page is hidden or the window loses focus (`shell.js:192-196`). Escape or P pauses, M toggles sound, and these keys are handled at document level (`shell.js:187-191`). On pause, the shell shows its panel over the stage (`shell.js:107-115`). The current phase is exposed as `#gameRoot[data-phase]` (`shell.js:108`), and games can hook it through `phase(p)` (the Doomsday game does, at `games/doomsday-book/game.js:301`).
- A turn-based game needs nothing extra from the engine: its state only changes on a tap. Whether a run survives closing the game is still open on the map ("Save and resume", `map.md`).

### 1.6 Layout on rotation
- KAPLAY watches the canvas with a `ResizeObserver` (`kaplay.mjs:54`, search `new ResizeObserver`). The contract asks games to read `k.width()`/`k.height()` every frame (`games/engine/README.md:61`).
- The games re-measure every frame (`games/dune/game.js:80,663`, `games/forever-war/game.js:44,245`). The Doomsday game recomputes its whole portrait/landscape layout on every draw and every tap (`games/doomsday-book/game.js:55-78,88,272`), switching to landscape at `w>h*1.1`. The cost: every rectangle, row and hit area is computed in JS for both orientations.
- Shell panels use CSS media queries instead (`shell.css:31-40`, landscape at `max-height:520px`). The shell rule says "panels must fit a landscape phone without scrolling" (`games/engine/README.md:94`), and the main spec says the game screen "never scrolls" (`games/README.md:45`).
- Tests turn the phone by resizing the viewport (`tests/steps/games.py:281-284`, 844×390). That step uses a fixed 600 ms wait (line 284), which `check_waits.py` already counts.

### 1.7 Layering
- A game imports only from its own folder. `tests/support/check_repo.py:65-71` (DI-17) enforces this, and the engine itself may import from `games/` only (lines 66-69). See also `games/README.md:58` and `games/engine/README.md:62`.
- So DOM UI code for this game would live in `games/doomsday-book/` (for example `ui.js`), which DI-17 allows. Helpers shared with a future game (a list, a modal) could not be imported from another game's folder; they would have to move into `games/engine/`, which is an engine change in its own PR.

## 2. How the existing games handle text, lists and taps

| Game | Text | Lists / modals | Taps |
|---|---|---|---|
| Spice Run (`dune`) | A few HUD labels with `drawText` | None | Floating joystick from pointer events on the canvas, plus drawn buttons (`games/dune/game.js:273-299`) |
| Long Tour (`forever-war`) | HUD, plus a full-screen "jump card" with wrapped lines (`width`) | An upgrade choice drawn as two canvas cards with hand-built hit rectangles (`games/forever-war/game.js:274-293`) | Joystick, or a tap on a card (`:54-71`) |
| Icebreaker (`neuromancer`) | HUD, plus a "core cracked" card with news lines (`games/neuromancer/game.js:211-224`) | One card; no list | Tap or hold on a grid cell (`:82-104`) |
| Hold the Bleed (`doomsday-book`) | HUD, card names, a one-line hint (`games/doomsday-book/game.js:256-295`) | A fixed hand of 4 cards plus End day; no scrolling | One `pointerdown` handler, hit-tested against computed rectangles and a 46-unit reach around houses (`:19,84-122`) |

What all four have in common: every tap target is a rectangle the game computes itself, and pointer listeners are added to `canvas` and removed in `destroy()`. The longest text is a handful of short lines. No game has a scrolling list, a list of more than 4 items, or a paragraph.

Tests drive canvas games by coordinates that the game exposes through `state()` (`games/doomsday-book/game.js:302-310`; `tap()` in `games/doomsday-book/tests/steps_doomsday-book.py:21-25`). DOM buttons could be found with Playwright's role and text locators instead.

## 3. The planned screen against the engine

From `map.md` and `source-design.md` (sections 5-7) and ticket 10: 10 locations, 24 villagers (5 named), a dawn report (deaths, infection, requests, threats), an action picker that spends from an 8-hour budget, and a resources panel (food, medicine, manpower, cooperation), in portrait and landscape, touch only. Every one of these except the map is text or a list. The dawn report and a location's people list can be longer than a phone screen in landscape, so they need either scrolling or paging.

## 4. Pitfalls for game-owned DOM (from the engine source)

1. **`data-g` is the shell's.** The game screen's click handler reacts to any `[data-g]` element (`shell.js:171-183`), so game DOM must not use that attribute.
2. **Keyboard shortcuts at document level.** Escape, P and M are caught at document level (`shell.js:187-191`), so a text field would pause or mute while the player types. With touch only and no text input planned, this matters only if text input is ever added.
3. **The pause panel can end up underneath.** `.gpanel` is absolutely positioned with no `z-index` (`shell.css:21`). A game element appended after it with the same positioning would paint over the pause, settings and game-over panels. The game must give its layer a lower stacking order, or hide it when not playing (through `phase(p)` or `#gameRoot[data-phase]`).
4. **Scrolling.** `html.game-open` is `overflow:hidden` (`shell.css:3`), and the canvas has `touch-action:none` (`shell.css:20`). KAPLAY calls `preventDefault` on touch and wheel events, but only through listeners on the canvas (`kaplay.mjs:54`, search `Me.touchstart` and `Me.wheel`), so a sibling DOM list scrolls normally if it sets `overflow:auto` and `touch-action:pan-y`. Whether lists may scroll at all is the author's call ("never scrolls", `games/README.md:45`; ticket 10).
5. **Focus.** On `play`, the engine moves focus to the canvas (`shell.js:113`), so DOM buttons in the game would lose keyboard focus at every resume. This matters little on a touch-only phone.
6. **Clean-up.** `destroy()` must remove the elements and their listeners (`games/engine/README.md:58`). `close()` removes `#gameRoot` anyway (`shell.js:222`), but Play again calls `destroy()` and then `start()` on the same screen (`shell.js:98-106`), so anything left behind would be duplicated.
7. **Two kinds of layout.** The canvas map would still follow the per-frame layout (1.6), while the DOM follows CSS. The two must agree on where the map ends, for example with the DOM taking a fixed strip and the canvas using whatever `k.width()`/`k.height()` it is left with. The canvas does not have to be resized for this: the game can draw only in its part.

## 5. Options

### A. All canvas (as the four games do now)
- **For:** no contract question; one rendering path; the frame and look stay under one roof; it follows the existing patterns (`state()` coordinates, `layout()`).
- **Against:** the game would hand-build scrolling or paging, wrapping and fitting text, hit areas for 24 villager rows and the action list, and both orientations, all in JS (`games/doomsday-book/game.js:54-78` is the pattern, at four times the content). Only the monospace default font unless one is loaded. No accessibility. Tests work by coordinates. It depends most on the font-cache fix (1.3).

### B. Hybrid: canvas map, DOM panels (game-owned DOM inside `.gstage`)
- **For:** the village (10 locations, plague state, villagers as figures) stays canvas art, as the source's "fixed village map" asks. The dawn report, the people list, the action picker with hour costs and the resources bar use real text, wrapping, 44 px buttons, native scrolling where the author allows it, and CSS for rotation. Tests can find buttons by their text. It all fits inside one package, so DI-17 holds.
- **Against:** two rendering paths to keep in sync with the game state. The pitfalls in section 4 must be handled. The engine contract should first say what a game may add to the game screen, in a small docs (and possibly engine) PR: where to mount, stacking below `.gpanel`, styling through `frame.css` under `.game-<slug>`, and removal in `destroy()`. It would be the first game to do this, so GM-style shell scenarios might want a check that the pause panel still covers game DOM.

### C. Engine-provided DOM layer (mostly DOM, canvas optional)
- **For:** the engine owns the pitfalls once, for example by passing a `layer` element to `start()` that it stacks below the panel, hides when not playing, and clears between runs. This would be the cleanest contract, and it could be reused by later menu-like candidates (`games/README.md:242`: *The Martian* resource puzzle, *Hyperion* branching stories).
- **Against:** an engine change with its own PR and shell tests before any game work, which crosses the "no code before decisions" line for the engine as well as the game. If the map also became DOM or SVG, KAPLAY (69 KB gzipped, `games/README.md:63`) would load for little use. A larger scope while the game's core loop is still unplayed (9.3).

## 6. Recommendation (for the author to decide)

Option **B**, with its contract clarification written first. It is the smallest change that gives a text- and list-heavy screen native text and touch targets, it keeps the map as canvas art like the other games, and it stays inside the game's own folder. Option C is the natural follow-up if a second management-style game comes along. Option A remains workable if the author prefers one rendering path, but the cost goes into hand-built list and text code.

Either way, ticket 10's throwaway prototype (blocked on this ticket) is the right place to check the chosen option on the phone in both orientations. Only the author can judge whether it reads and taps well.

## Open points for the author
- Can the people list or the dawn report scroll, or must everything fit or page (`games/README.md:45` "never scrolls")?
- Can a game add its own DOM to the game screen, and if so, is that written into `games/engine/README.md` by the game (option B) or provided by the engine (option C)?
- Should the canvas text keep the default monospace font or load another one? (Only relevant to options A and B.)
