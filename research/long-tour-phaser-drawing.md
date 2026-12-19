# Research: Phaser 4 drawing for each part of Long Tour's look

Wayfinder map: "Long Tour on Phaser" (#129). Ticket: #134. Date: 2026-12-19.

**Question.** For each piece of Long Tour's KAPLAY drawing in `games/forever-war/game.js`, what is the Phaser 4 way to draw it, how does The Weight of the Living (`games/doomsday-book/scenes/`) do the same kinds of things, and what can Phaser not match or does very differently? Facts only; the author decides how far the look changes.

## Sources

| Source | Status |
|---|---|
| `games/forever-war/game.js` (drawing: lines 218–300) | Read at `origin/main` 487cbd5 |
| `games/doomsday-book/scenes/look.js`, `map.js`, `cards.js`, `places.js`, `game.js` | Read |
| `games/engine/README.md` (Phaser section), `games/engine/shell.js` `phaserView()` (lines 246–300) | Read |
| `games/doomsday-book/README.md` 6.2 (the "No Phaser `DOMElement`s" rule) | Read |
| `games/engine/vendor/phaser-4.3.0.mjs` (the vendored build, minified) | Searched for each API named below; quotes are from its source |
| Phaser online docs (`docs.phaser.io`, `newdocs.phaser.io`) and `github.com/phaserjs/phaser` | **Unreachable**: the session's network proxy refused all three hosts (HTTP 403). Everything about Phaser below comes from the vendored source, not the docs. |

## 1. The frame of reference: how Long Tour draws now, and what changes

**KAPLAY (now).** `draw()` is immediate mode: every frame it issues `k.drawCircle`, `k.drawPolygon`, `k.drawLine`, `k.drawRect`, `k.drawText` calls from the current state. Nothing persists between frames. The world is drawn inside `pushTransform` → optional `pushTranslate` (shake) → `pushScale(u)` (the 360-unit rule); after `popTransform()` the HUD, jump card and joystick are drawn in screen space (`k.width()`/`k.height()`, CSS pixels) (`game.js` 244–300). The engine calls `draw()` every frame, also while paused (`games/engine/README.md`, `game.js` contract).

**Phaser 4.** Retained mode: you create game objects in a scene (`this.add.graphics()`, `this.add.circle()`, `this.add.text()` …); each frame Phaser renders whatever exists. There are two ways to get immediate-mode-like drawing:

- **Per-frame `Graphics` redraw.** A `Graphics` object stores its calls in a `commandBuffer` and replays them at each render; `clear()` sets `commandBuffer.length = 0` (vendored source, `Graphics.clear`). Calling `g.clear()` then redrawing in a scene's `update()` is the closest match to KAPLAY's `draw()`.
- **Persistent objects** (Shape game objects, `Text`, `Container`) created once and moved, rotated, re-alpha'd or tweened each frame.

The Weight of the Living uses both: static parts are rebuilt only when `view.version` changes (`map.js` `update()` → `rebuild()` → `children.removeAll(true)` then re-add), and the moving parts (sky, fog, flames, crows, flock) are one `Graphics` each, cleared and redrawn every frame (`map.js` `drawSky()`, `drawFg()`). Window glows are persistent `add.circle` objects whose alpha is set every frame (`places.js` line 25, `map.js` `drawSky()` last line).

**Engine rules that apply to every piece below** (`games/engine/README.md`, Phaser; `shell.js` 246–300):

- `fit(camera, box)` sets the camera's viewport in device pixels and `setZoom(min(bw, bh) / 360)`, `setScroll(0, 0)`. With the default box (the whole stage) this reproduces Long Tour's world: shorter side 360 units, origin top-left. On a 390 × 844 CSS phone at pixel ratio 2 the zoom is 780 / 360 ≈ 2.17.
- The canvas is CSS size × pixel ratio (at most 2), scale mode `NONE`. Phaser itself has no pixel-ratio handling (`shell.js` comment, line 260).
- Text needs `resolution` set to stay sharp. In the vendored source a `Text` whose style `resolution` is 0 (the default) is set to 1 (`0===this.style.resolution&&(this.style.resolution=1)`), i.e. its canvas texture is drawn at 1× and then magnified by the camera zoom.
- No keyboard plugin (`input: {keyboard: false}`), no Phaser sound, 60 fps cap, WebGL only (`type: Phaser.WEBGL`).
- "No Phaser `DOMElement`s" (`games/doomsday-book/README.md` 6.2). In the vendored source a `DOMElement` also throws `"No DOM Container set in game config"` unless the game config sets `dom.createContainer`, which the engine's config does not. HTML goes in the engine's `layer` instead.
- Pause stops each scene's `update`, timers and tweens; scenes still draw. The test hook's `speed` multiplies each scene's `time.timeScale` and `tweens.timeScale` (`shell.js` `syncScenes`).
- `update(dt)` and `draw()` are still offered: `draw` is called on Phaser's `postrender` event (`shell.js` line 286), i.e. *after* the frame is rendered, so anything drawn into a `Graphics` there shows on the next frame.

**Shapes render with SDF by default.** The vendored 4.3.0 config has `sdfShapes` (default `true`), and both `Graphics` and the Shape objects pick their render nodes from it (`_defaultRenderNodesMap: … config.sdfShapes ? … : …`). Circles and rectangles are therefore drawn as signed-distance shapes and stay smooth at any camera zoom; this is unlike `Text`, which is a bitmap and needs `resolution`. (Inferred from the source; the docs that would describe `sdfShapes` were unreachable.)

## 2. Piece by piece

Colour note for all pieces: KAPLAY takes `k.rgb(r, g, b)` plus `opacity`; Phaser `Graphics` takes `fillStyle(0xRRGGBB, alpha)` / `lineStyle(width, 0xRRGGBB, alpha)`; Shapes take `setFillStyle(color, alpha)` / `setStrokeStyle(width, color, alpha)`; Text takes a CSS colour string. The Weight of the Living keeps both forms in one palette object (`look.js` `C`: numbers for shapes, `'#…'` strings for text).

Line widths and radii in the world are in world units and are scaled by the camera zoom, exactly as `pushScale(u)` scales them now.

### 2.1 Enemy shapes and trait cues (`game.js` 223–241)

| Enemy | KAPLAY now | Phaser `Graphics` (per-frame) | Phaser Shape object (persistent) |
|---|---|---|---|
| basic: diamond | `drawPolygon` 4 points, fill + 1.5 ink outline | `g.fillStyle(..).fillPoints(pts, true)` then `g.lineStyle(1.5, ink).strokePoints(pts, true)` | `this.add.polygon(x, y, pts, fill).setStrokeStyle(1.5, ink)` |
| fast: arrowhead toward the player | `drawPolygon` 3 points computed from the angle `a` every frame | same as diamond with the 3 computed points, or `g.fillTriangle(x1,y1,x2,y2,x3,y3)` | `this.add.triangle(…)` or `polygon`, built once, `setRotation(a)` each frame |
| shielded: body + shield ring while `hp > 1` | 2 `drawCircle`, the ring `fill: false` | `g.fillCircle` + `g.strokeCircle` for the body; `g.lineStyle(2.5, shield).strokeCircle(x, y, r + 4)` | `this.add.circle(x, y, r, dk).setStrokeStyle(1.5, enemy)` + a second `circle` with no fill and `setStrokeStyle(2.5, shield)`, `setVisible(hp > 1)` |
| ranged: hexagon + warning core | `drawPolygon` 6 points; core `drawCircle` with radius `3 + 3·(1 − fireT/warn) + sin(t·30)` and colour warn/enemy | `fillPoints`/`strokePoints` + `fillCircle` with the computed radius | `polygon` for the hexagon; core as a `circle` with `setRadius(...)` and `setFillStyle(...)` each frame (or `setScale`) |
| splitter: double body | 2 `drawCircle` at ±0.35 r | 2 × `fillCircle` + `strokeCircle` | a `Container` holding two `circle`s, or two `circle`s moved together |
| piece | 1 `drawCircle` | `fillCircle` + `strokeCircle` | `circle` |

Facts that matter for the choice:

- **Per-frame `Graphics` maps one-to-one.** Every KAPLAY call above has a direct `Graphics` call (`fillPoints`, `strokePoints`, `fillTriangle`, `fillCircle`, `strokeCircle`, all present in the vendored source). One `Graphics` for all enemies, cleared each frame, keeps today's structure: enemies are an array of plain objects, created and removed by the rules.
- **Persistent shapes need a lifecycle.** Each enemy would need its object(s) created on spawn and destroyed on death/`endTour()` (today `enemies=[]` simply drops them), and on resize the objects move with the scaled positions.
- **Polygon origin.** In the vendored source the `Polygon` game object sets its size from the bounds of its points and uses the default origin 0.5, i.e. the centre of the points' bounding box, as its position and rotation pivot (`Polygon` `initialize`: `setSize(l.width, l.height)` then `updateDisplayOrigin()`). The diamond and hexagon are symmetric about the enemy centre, so this is the same point. The arrowhead is not (tip at 1.5 r, back corners at about 0.8 r behind): as a persistent object rotated with `setRotation`, it would pivot about its bounding-box centre unless the origin is set explicitly (`setDisplayOrigin`). With per-frame `Graphics` the points are absolute and this does not arise.
- **Strokes.** Phaser `Graphics` and Shape strokes are centred on the path (the shape grows by half the line width). Whether KAPLAY 3001's outline is centred the same way was not checked.
- **The pulsing core** uses `t`, which only advances in `update()` (`game.js` 150), so it freezes on pause. A Phaser scene's own clock (`update(time, delta)`) also stops on pause; a tween on the core's scale would too (engine pauses tweens).
- **The Weight of the Living:** no moving sprites of this kind. Its nearest equivalents are the crows and flock, drawn per frame into one `Graphics` with `fillEllipse`, `fillCircle`, `fillTriangle` and a hand-built stroked path (`beginPath`/`moveTo`/`lineTo`/`strokePath`) (`map.js` `drawFg()`), and the "you" dot, a persistent `add.circle` moved by a tween chain (`map.js` `you()`, `walk()`).

### 2.2 Starfield twinkle (`game.js` 50, 250)

KAPLAY now: 70 stars, each `drawCircle` with radius 0.6–2.0 and opacity `0.25 + 0.25·sin(t·1.3 + phase)`, every frame.

- **Per-frame `Graphics`:** `g.clear()` then 70 × `g.fillStyle(star, alpha).fillCircle(x, y, r)`. Same shape as The Weight of the Living's fog banks, whose alpha also follows a sine of the scene clock (`map.js` `drawSky()`: `fogA * (0.75 + 0.25 * Math.sin(T * 0.4 + i))`).
- **Persistent:** 70 `this.add.circle(...)` with `setAlpha(...)` each frame (as `places.js` glows are flickered in `map.js`), or each with its own looping tween (`yoyo: true, repeat: -1`); tweens stop on pause and follow the test speed.
- The stars are placed in fractions of `W`, `H` (`s.x * W`), so on resize their world positions change; persistent objects would need repositioning, a per-frame redraw does not.
- The Weight of the Living sets `T = 0` under reduced motion so the fog stops drifting (`map.js` `drawSky()`); Long Tour's twinkle runs under reduced motion today (only the shake is gated, `game.js` 113).

### 2.3 Stasis tint and moving lines (`game.js` 251–254)

KAPLAY now: a full-world `drawRect` in stasis purple at 0.22 opacity, then vertical lines every 30 units, scrolling at 8 units/s, width 1, opacity 0.18. It is drawn after the stars and *before* enemy shots, enemies, shots and the player, so it tints only the background.

- **Phaser:** a `Rectangle` (`this.add.rectangle(0, 0, W, H, color, 0.22).setOrigin(0)`) shown or hidden with `setVisible`, or `fillRect` in the per-frame `Graphics`; the lines as `lineBetween` in a per-frame `Graphics` (The Weight of the Living draws its far roads as dashed `lineBetween` segments, `map.js` `rebuild()`).
- **Draw order** in Phaser is display-list order (order of creation, or `setDepth`). To keep the tint under the enemies the tint must sit between the star layer and the enemy layer.
- **Not a camera tint.** Phaser 4 has camera filters (the vendored camera has `filters: {internal, external}` with `addColorMatrix`, `addBlur`, `addGlow`, `addVignette` …), but a camera filter applies to everything that camera renders, enemies and player included. That is a different look from today's background-only tint.

### 2.4 Shots as lines; enemy shots as glowing dots (`game.js` 255, 257)

- Player shots: `drawLine` 8 units long, width 2.5, amber → `g.lineStyle(2.5, amber, 1).lineBetween(x1, y1, x2, y2)` per frame (the call The Weight of the Living uses for roads, tree branches and grave crosses). A persistent `this.add.line(...)` exists too, but shots live a fraction of a second and come in bursts; with persistent objects each needs create/destroy.
- Enemy shots: two circles, a 0.25-opacity halo and a solid core → two `fillCircle` calls. The Weight of the Living builds its glows the same way, from stacked translucent circles and ellipses with normal blending (`map.js` `drawFg()` `flame()`: circles at 0.09 and 0.13 alpha under the flame; `places.js` glows).

### 2.5 Blade swing ring (`game.js` 258–261)

KAPLAY: an unfilled circle of radius `reach`, line width `3 + 4f`, opacity `f`, where `f` goes 1 → 0 over `swingShow`.

- Per frame: `g.lineStyle(3 + 4 * f, player, f).strokeCircle(P.x, P.y, reach)`.
- Persistent: one `this.add.circle(x, y, reach)` with no fill colour (the Arc's `isFilled` stays false when no fill is given) and `setStrokeStyle(...)`, `setAlpha(f)` each frame; or a tween on alpha from 1 to 0 started at each swing. A tween's duration is in milliseconds of the scene clock; today `swingShow` counts down in `update()` with `dt`.

### 2.6 Player glow and hurt blink (`game.js` 262–266)

- Glow today is a larger amber circle at 0.25 opacity under the player circle (normal blending). Phaser: `fillCircle` twice, or two persistent `circle`s.
- Phaser also offers additive blending (`setBlendMode(Phaser.BlendModes.ADD)`; the vendored `BlendModes` list has `NORMAL`, `ADD`, `MULTIPLY`, `SCREEN`, … `ERASE`) and a `Glow` filter (`enableFilters()` then `filters.internal.addGlow(...)` on an object, or `camera.filters`). Neither is used today and neither is used by The Weight of the Living (no `setBlendMode`, `BlendModes`, `filters` or `enableFilters` in its scenes); its glows are plain translucent circles.
- Blink today: the player is simply not drawn on odd 1/12 s slices while `hurtT > 0` (`Math.floor(t*12) % 2`). Phaser: skip the draw in the per-frame `Graphics`, or `setVisible(...)` on the persistent objects with the same expression. A tween (`alpha` with `yoyo`, `repeat`) is an alternative but would no longer be tied to `hurtT`.

### 2.7 Screen shake and reduced motion (`game.js` 113, 247–248)

KAPLAY now: on a hit, if not reduced motion, `shake = 0.25`. In `draw()`, `shake` falls by `k.dt()` and the world is translated by `(R() − 0.5) · 10 · shake / 0.25` on each axis, *before* the 360-unit scale, so the offset is up to ±5 CSS pixels and fades linearly to 0 over 0.25 s. The HUD is drawn after `popTransform()` and does not shake.

Phaser's camera shake (vendored source, `Cameras.Scene2D.Effects.Shake`):

- `camera.shake(duration = 100, intensity = 0.05, force = false, callback, context)`; `intensity` is a number or `{x, y}`.
- Each update while running: `offsetX = (Math.random() * i.x * width * 2 − i.x * width) * zoom` (and the same for y with height), applied as a translation of the camera matrix in `preRender`. So the intensity is a **fraction of the camera's viewport size**, the amplitude is **constant** for the whole duration (no built-in fade), and it uses **`Math.random()`**.
- A shake already running is not restarted unless `force` is `true`.
- The effect is updated from the camera manager, which listens to the scene's `UPDATE` event; it stops with the scene's update on pause and receives the loop's raw `delta`, so the test hook's `speed` (which sets `time.timeScale` and `tweens.timeScale`) does not speed it up.
- It shakes only that camera. If the HUD has its own camera or scene (2.8), the HUD does not shake, as today.
- `camera.flash(...)` and `camera.fade(...)` exist next to `shake` (vendored source), not used today.

To match the fade-out exactly, the alternatives are: change the intensity from the shake's `onUpdate` callback (it receives `progress`), or offset the camera (`setScroll`) or a `Container` by hand each frame, as KAPLAY does now. With a hand-made offset the camera's `fit()` scroll of (0, 0) must be restored afterwards.

Reduced motion: Phaser does not read `prefers-reduced-motion` (the string does not occur in the vendored build); the engine passes `reducedMotion` and the game gates the shake itself, as it does now (README 4.7 "No screen shake with reduced motion"). The Weight of the Living gates its motion the same way (`view.reducedMotion`: no walk tween, no title cards, no fog drift, no flock, no flicker).

**Found while reading (fact, no proposal):** the current shake calls `R()`, the run's seeded rule generator, from `draw()` (`game.js` 248), and `draw()` runs every frame, also while paused. So after a hit, the number of rule random numbers consumed depends on the frame count, which differs between devices and frame rates. Phaser's built-in shake uses `Math.random()` and would not touch `R`.

### 2.8 HUD text (`game.js` 268–273)

KAPLAY now, in screen space (CSS pixels): armour as small amber rounded squares (`drawRect` with `radius: 2`, ink outline), `TOUR n   s`, `STASIS: BLADE`, and the 2.5 s tour title centred at 30 % height. `k.drawText` with KAPLAY's default font (`monospace`, `kaplay.mjs`), sizes 12–22.

Phaser options:

- **A separate scene or camera in CSS pixels**, as The Weight of the Living's header: `cam.setViewport(x·dpr, y·dpr, w·dpr, h·dpr).setOrigin(0, 0).setZoom(dpr).setScroll(0, 0)` and every `Text` with `resolution: dpr` (`map.js` `headerScene`). Scenes added later render on top (`game.js` adds `db-map`, `db-reckon`, `db-hdr`, `db-card` in that order).
- **Text in the world camera**: then `resolution` must follow the camera zoom; The Weight of the Living uses `Math.max(1, cam.zoom)` (`map.js` `text()`, `cards.js` card title) and, for the reckoning, sets `setResolution(Math.max(1, z))` after computing the zoom (`cards.js`).
- `setScrollFactor(0)` keeps an object fixed against camera *scroll* only; the camera's zoom (≈ 2.17 with `fit()`) still applies, so a HUD in the world camera is in world units, not CSS pixels.
- Changing text: `setText(...)` re-renders the text's canvas and re-uploads the texture; The Weight of the Living instead destroys and re-adds all its text when `view.version` changes. For the per-second timer either works; per-frame re-creation of `Text` objects is the one thing that does not map from KAPLAY's per-frame `drawText` cheaply.
- Armour squares: `Graphics.fillRoundedRect` / `strokeRoundedRect`, or `this.add.rectangle(...).setRounded(2)` (Phaser 4 `Rectangle` has `setRounded(radius)`, vendored source).
- Font: Phaser `Text` defaults to `Courier` (vendored `TextStyle`); to keep KAPLAY's look, set `fontFamily: 'monospace'`. The Weight of the Living uses system sans and Georgia (`look.js` `SANS`, `SERIF`). Long Tour's frame uses a stencil stack (`frame.css`: `'Stencil','Impact','Arial Narrow Bold','Arial Black',sans-serif`); any of these can be a `fontFamily`.

### 2.9 Floating joystick (`game.js` 295–299)

Two unfilled circles in screen space (base radius `C.joyR` at 0.5 opacity, knob radius 16 at 0.6), from pointer coordinates in CSS pixels. In Phaser: `strokeCircle` in a per-frame `Graphics` in the CSS-pixel HUD scene/camera (2.8), or two persistent no-fill `circle`s with `setStrokeStyle` shown while the pointer is down. Note `C.joyR` is in CSS pixels today (the pointer maths in `game.js` 57–63 uses canvas-CSS coordinates), so the joystick belongs with the HUD, not the world camera.

### 2.10 Jump card: dark overlay, text, upgrade cards (`game.js` 274–294)

KAPLAY now, screen space: a full-screen ink `drawRect` at 0.72; centred texts with `width` for wrapping (heading, years, total, the line, intel lines in warn red); in `pick` mode two rounded cards (`radius: 8`, amber 2-px outline) with centred name and description, and a "Pick an upgrade" hint. A squeeze factor `g` fits a landscape phone. Card rectangles are kept in `cards` for the pointer hit test and exposed in `state().cards`; the test taps them in CSS pixels (`tests/steps.js` 62–70).

Phaser:

- Overlay: `this.add.rectangle(0, 0, w, h, ink, 0.72).setOrigin(0)` or `fillRect` in `Graphics`.
- Text: `this.add.text(x, y, s, {fontSize, color, align: 'center', wordWrap: {width}, resolution: dpr}).setOrigin(0.5)` (`wordWrap`, `align`, `lineSpacing`, `setResolution`, `setFontSize` are all in the vendored `Text`). The Weight of the Living shrinks a too-wide title with `setFontSize(...)` after measuring `t.width` (`cards.js`).
- Cards: `fillRoundedRect` + `strokeRoundedRect`, or `rectangle(...).setRounded(8).setStrokeStyle(2, amber)`.
- Taps: the current canvas `pointerdown` listener and hit test can stay as they are (pointer coordinates in CSS pixels), or Phaser input can do it (`setInteractive()` on the card, or one scene `pointerup` handler with `camera.getWorldPoint(p.x, p.y)`, as The Weight of the Living's map does in `map.js` `create()`). Phaser's pointer `x/y` are in canvas (device) pixels; `getWorldPoint` converts through the camera.
- Fade in/out: today the card appears at once. The Weight of the Living's title card is the Phaser pattern for a timed overlay: a `Container` with `setAlpha(0)`, tweens on its alpha (in, hold via `time.delayedCall`, out), plus a mist `Graphics` drifting by tween and a title scaling from 1.08 to 1, all on the scene clock so pause stops them and the test speed runs them faster; under reduced motion no card at all (`cards.js` `cardScene`, `game.js` line 66).
- The Weight of the Living places its card over a box with `view.fit(this.cameras.main, box)`, then works in that camera's world units (`w = cam.width / cam.zoom`) and sets text `resolution: Math.max(1, cam.zoom)` (`cards.js`). A card scene in CSS pixels (zoom = dpr) is the other option, as the header.
- "No DOMElements" means the card stays in the canvas (or, alternatively, in the engine's HTML `layer`, which is allowed and which The Weight of the Living uses for its panel).

## 3. Summary of what Phaser does differently or cannot match directly

| Topic | Fact |
|---|---|
| Drawing model | Retained objects; KAPLAY-style "redraw everything" maps to one `Graphics` per layer with `clear()` each frame. Both patterns are in The Weight of the Living. |
| Per-frame text | KAPLAY draws text freely each frame. Phaser `Text` is a canvas texture; changing it re-renders the texture. Create once and `setText`, or rebuild on change (The Weight of the Living). |
| Text sharpness | `resolution` defaults to 1; needs `dpr` in a CSS-pixel camera or `max(1, zoom)` in a `fit()` camera (engine README; The Weight of the Living does both). |
| Shapes sharpness | SDF shapes are on by default in 4.3.0 (`sdfShapes: true`), so circles and rects need no resolution setting. |
| Screen-space HUD | No `popTransform`; use a second camera/scene with zoom = dpr. `setScrollFactor(0)` does not undo zoom. |
| Draw order | Display-list order or `setDepth`; layers (stars, tint, enemies, shots, player) must be created in that order or given depths. |
| Shake | Built-in `camera.shake` is constant amplitude, sized as a fraction of the viewport, uses `Math.random()`, ignores test speed. Today's shake fades and uses the rule RNG from `draw()`. |
| Reduced motion | Not read by Phaser; the game gates motion from the engine's `reducedMotion` flag (unchanged). |
| Tint of the field | Camera filters tint everything; today's tint is under the enemies, so it stays a rectangle in the right layer. |
| Polygon pivot | Persistent `Polygon` rotates about its points' bounding-box centre; matters only for the asymmetric arrowhead. |
| Engine timing | The optional `draw()` runs on `postrender`, after the frame is drawn; drawing a `Graphics` there shows one frame late. A scene's own `update()` draws in the same frame. |
| Keyboard | Engine sets `input.keyboard: false`; today's arrow/WASD fallback reads `k.isKeyDown`, which has no Phaser counterpart under this config (window key listeners still work). Not a drawing question; noted for the map. |
| Tests | `state().cards` is in CSS pixels today and the step taps in CSS pixels; under a `fit()` camera, coordinates in world units would need converting (`map.js` `pointOf()` shows the conversion). |
| Docs | Phaser's online docs were unreachable; all Phaser facts are from the vendored 4.3.0 source. |
