# Research: Phaser 4 drawing for each part of Spice Run's look

Wayfinder map: "Spice Run on Phaser" (#207). Ticket: #209. Date: 2026-12-22. Facts and options only; the author decides.

**Starting point.** The answer to #134 (Long Tour) already covers the general model, and nothing here repeats it: one `Graphics` per layer cleared and redrawn every frame as the closest match to KAPLAY's `draw()`; persistent Shapes as the other option; `Text` needs `resolution`; shapes are SDF in 4.3.0; a HUD needs its own camera or scene at zoom = dpr (`setScrollFactor(0)` does not undo zoom); `camera.shake` differs from a hand-made shake; draw order is display-list order; the engine's `draw()` runs on `postrender` (one frame late). Full text: branch `research/long-tour-phaser-drawing`, `research/long-tour-phaser-drawing.md`. Long Tour's Phaser scenes (`games/forever-war/scenes/`) now show the same patterns in use: per-frame `Graphics` in `field.js` (`g.clear()` at line 216), a HUD scene at zoom = dpr with `Text` at `resolution: d` (`hud.js` 80–104), the joystick as two `strokeCircle` calls in the HUD's own `Graphics` (`hud.js` 245–246), and a pen helper that draws a shape at an offset, angle and scale into a given `Graphics` (`pen.js`).

## Sources

| Source | Status |
|---|---|
| `games/dune/game.js` (drawing: lines 642–900), `games/dune/tuning.js`, `games/dune/game.json` | Read at `origin/main` 5e77be1 |
| `games/engine/shell.js` `phaserView()` (325–390), `games/engine/README.md` (Phaser) | Read |
| `games/forever-war/scenes/field.js`, `hud.js`, `pen.js` | Read (the parts cited) |
| `games/engine/vendor/phaser-4.3.0.mjs` (minified) | Searched for each API named below |
| `games/engine/vendor/kaplay.mjs` (KAPLAY 3001.0.19, minified) | Searched for how `drawLines`, outlines, `opacity` and `drawText` work |
| Phaser 4.3.0 source on GitHub, `raw.githubusercontent.com/phaserjs/phaser/v4.3.0/src/…`: `gameobjects/graphics/Graphics.js`, `GraphicsWebGLRenderer.js`, `gameobjects/shape/arc/Arc.js`, `gameobjects/text/Text.js`, `TextStyle.js`, `gameobjects/container/Container.js`, `core/typedefs/RenderConfig.js`, `filters/Vignette.js` | **Reachable** (HTTP 200); quotes below are from these files' doc comments |
| `docs.phaser.io` | **Unreachable** (proxy refused the host, HTTP 403) |
| `github.com/phaserjs/phaser` (web pages) | **Unreachable** (HTTP 403); the raw files above were used instead |

## 0. Facts that apply to several parts

**KAPLAY's `drawLines` has no joins.** Spice Run never passes `join`. In the vendored KAPLAY, `drawLines` with more than two points and no `join` draws each segment as its own butt-ended quad (`kt` → `_t` per segment; `_t` builds a rectangle `width/2` either side of the segment). So at every corner the outside has a small notch and the inside has a small overlap where two translucent segments double up. Polygon and circle outlines go through the same `drawLines` (`outline` → `kt({pts:[...pts, pts[0]], join: outline.join, …})`), so rock edges and every ring outline are unjoined segments too.

**Phaser 4.3.0 strokes are joined.** `Graphics` strokes paths with `defaultLineJoin: 'miter'` and `defaultMiterLimit: 10`; `lineJoin('bevel' | 'round' | 'miter')` and `miterLimit(n)` change it per path (`Graphics.js` doc comments, "@since 4.3.0" for the miter limit). With `sdfShapes` on (the default), "each shape, and each line of a path, is a single quad, with a smooth edge at any size" (`RenderConfig.js`). Consequence: a `strokePoints` path has filled corners and no double-blended overlap; to reproduce KAPLAY's exact unjoined segments, stroke each segment on its own with `lineBetween`. The difference is at most half a line width at a corner (line widths here are 1.5–5 world units).

**KAPLAY circles are 45-sided polygons.** `drawCircle` → `drawEllipse` builds points every 8° (`wt(…)`: `Math.ceil(sweep / 8°)`), then fills and outlines that polygon. Phaser `fillCircle`/`strokeCircle` and the `Arc` shape are SDF and "perfectly round at any size" (`Graphics.js`, `Arc.js`). Phaser's circles will be rounder; on rings up to ~50 world units across, the 8° facets are a few device pixels long.

**Opacity on a filled, outlined shape.** In KAPLAY, `opacity` also applies to the outline (`opacity: t.opacity ?? t.outline.opacity`), and the fill and the outline are two separate draws, so the outline's inner half stacks on the fill. In Phaser `Graphics` the outline's alpha is its own `lineStyle(width, color, alpha)` argument: it must be given the same value by hand. `fillCircle` then `strokeCircle` stacks the same way KAPLAY does.

**Overlapping translucent shapes** (the worm's trail, the haze bands, glows) blend one by one in both renderers. A `Container`'s alpha in Phaser is multiplied into each child (`Container` uses `Components.AlphaSingle`, children rendered with the parent's alpha), so it does not flatten a group into one layer either: same accumulation as today.

**No dashes in Phaser.** Neither the vendored build nor `Graphics.js` v4.3.0 contains `dash` or `setLineDash`. **Spice Run draws no dashed lines**: its "dotted" lines are rows of separate filled circles (`game.js` 767, 809), which map directly to `fillCircle`. The dash question does not arise.

**Draw order.** One world `Graphics` redrawn per frame keeps today's order exactly, since its commands replay in order. Today's world order (`game.js` 667–825): night, dunes, rocks, spice, rich patch, puddle, flask, device, planted device, each worm (trail, wave, rise warning, hunting mark, stuck splash, rings, mount glow, body), near-miss sprays, vision dots, player, storm. Screen order (827–872): haze, noise meter, status text, level text, buttons (circle, icon, label), joystick, card. `Text` cannot sit between commands of one `Graphics`, so the screen layer needs at least: a `Graphics` (haze, meter, button circles and icons), the `Text` objects (status, level, button labels), a second `Graphics` (joystick), then the card (overlay, texts, bar). Today the joystick is drawn over the button labels and the card over everything.

## 1. The storm band (`game.js` 818–825, 597–601)

KAPLAY now, in world units: a `drawRect` from the top to `storm` at 0.85; diagonal stripes every 14 units, each a `drawLine` from `(0, y)` to `(W, y + 6)`, width 2, opacity 0.5, offset by `stripes % 14` where `stripes` grows by 30/s, ×2.5 in a surge (601); in a gale an ink `drawRect` over the band's last 46 units at `0.35 · gale`; the ragged front, a `drawLines` through points every 12 units at `storm + sin(x·0.15 + spin)·amp` plus a second sine scaled by `gale`, width `3 + 2·gale`, ink, opaque.

| Part | `Graphics` per frame | Other options | Same look? |
|---|---|---|---|
| band | `fillStyle(storm, 0.85).fillRect(0, 0, W, storm)` | a `Rectangle` with `setSize(W, storm)` each frame | yes |
| stripes | `lineStyle(2, stormLine, 0.5)` + one `lineBetween` per stripe | a `TileSprite` over the band with a baked stripe texture, scrolled by `tilePositionY` | `lineBetween`: yes. TileSprite: only if the texture is baked at the camera zoom (Long Tour bakes its textures per zoom, `field.js` 376, 857); a stripe drawn into a texture is resampled, not SDF |
| gale shade | `fillRect` with alpha `0.35 · gale` | `Rectangle.setAlpha` | yes |
| ragged front | `lineStyle(3 + 2·gale, ink, 1).strokePoints(pts)` (open path) | `lineBetween` per segment | `strokePoints` gives mitered peaks (§0); the churning front has its sharpest turns at its peaks, so its peaks would be slightly fuller. Per-segment `lineBetween` matches today's segments exactly; `lineJoin('bevel')` is between the two. The front is opaque, so the inside overlap is invisible either way |

No blend mode or filter is involved. Reduced motion is handled by the game's own `amp`/`spin` (822), unchanged.

## 2. The night (`game.js` 555, 649–668, 675, 734–735, 783, 793)

KAPLAY now: `dark` goes 0 → 1 over `C.nightFade` = 1.5 s at the start of a level (at once with reduced motion) in `update()` (555). `draw()` then:

- fills a `drawRect` of `col.night` at `0.88 · dark` over the whole world (667), first, under everything; the canvas background is the sand `#d8b57c` (`game.json` `background`);
- mixes colours by `dark` in JavaScript (`mix()`, 661): dune lines, ring colour, HUD text, rock body, facet and edge (668, 675);
- multiplies the worm's trail and body opacity by `faint = (1 − C.nightFaint · dark) · vis` with `nightFaint` 0.55 (735, 738, 793); the rings use `ringOp = 0.8 · vis` without `faint` (775, 783) and turn pale through `ringCol`.

Phaser options for the darkening:

- **A rectangle in the world layer**: `fillStyle(night, 0.88 · dark).fillRect(-20, -20, W + 40, H + 40)` first in the world `Graphics`. Same pixels.
- **The camera's background colour**: the engine sets the game's `backgroundColor` from `meta.background` (`shell.js` 331). A rectangle of colour N at alpha a over an opaque background S gives S + (N − S)·a, so `camera.setBackgroundColor(mix(sand, night, 0.88 · dark))` gives the same pixels with no extra fill, and has no edge to pad for the shake. This is the trick Long Tour uses for its sky veil, which it explains as "Blending is linear over a background of space, so this gives the same pixels as a veil drawn over the whole sky" (`field.js` 122–129).
- Not a camera filter or blend mode: a filter applies to everything the camera draws, and the night darkens only the sand (rings and HUD stay bright on purpose).

The colour mixes stay JavaScript arithmetic, giving numbers for `fillStyle`/`lineStyle`. `k.rgb` objects become `0xRRGGBB` numbers (Long Tour's `look.js` keeps numbers for shapes and CSS strings for text).

**Worm 55% fainter, rings as clear:** plain alpha arithmetic on each call, as now. Two things to keep:

- the body's rim: in KAPLAY the rim is faded with the body (`opacity: faint · …` also applies to the outline, §0), and its warning flicker (`0.45` on odd beats, 793) applies to both. In Phaser `strokeCircle` needs that same alpha in its `lineStyle`; giving it alpha 1 would leave a full-strength rim around a faint body at night;
- the trail: up to `C.wormLen` overlapping translucent circles, each at its own alpha; per-circle `fillCircle` keeps today's build-up (§0).

**HUD text colour during the fade:** `hud` changes every frame for 1.5 s. `Text.setColor` re-renders the text's canvas (`TextStyle.setColor` → `update(false)`). Alternatives: draw the text in white and `setTint(hud)` (`Text` includes `Components.Tint`, multiply by default, so white × tint gives exactly the tint colour, with no re-render); or `setColor` only when the colour actually changed.

## 3. Dotted lines (`game.js` 761–771, 803–811)

- **Hunting mark line** (767): dots of radius 1.4 every 9 units from 14 units off the head to 12 short of the mark, `ringCol` at 0.45; none while the worm is under. → `fillStyle(ringCol, 0.45)` and one `fillCircle` per dot. Same look.
- **The mark** (768–771): an unfilled ring of pulsing radius `11 + 1.5·sin(t·8)` and two crossing lines, width 2, 0.75. → `strokeCircle` + two `lineBetween`. Same look.
- **Vision routes** (804–811): for each route (gold `0xffce60`, then rose `0xff96ba`), a dot per path point, radius 2.6 above the sand or 1.8 and alpha ×0.7 under it, an ink outline of width 1, fading in over 0.25 s and out over `C.visionEase`. → `fillStyle(c, a).fillCircle(...)` then `lineStyle(1, ink, a).strokeCircle(...)` per dot (the outline needs the same alpha, §0). Same look.
- Other options: a small dot texture and one `Image` (or a `Blitter`) per dot, tinted per route; it would be resampled rather than SDF and needs a pool, since the number of dots changes every frame.
- Native dashes are not needed (§0).

## 4. Rings (`game.js` 713–726, 742–760, 773–789, 708–710)

All rings are unfilled KAPLAY circles (`fill: false, outline: {…}`) whose radius and opacity change every frame.

| Ring | KAPLAY now | Phaser `Graphics` |
|---|---|---|
| worm's rings (781–784) | 1 ring (roaming, rate 1.5) or 3 (hunting, rate 2.4, width 3), radius `wormR + ph·26`, alpha `(1 − ph)·0.8·vis` | `lineStyle(w, ringCol, a).strokeCircle(x, y, r)` per ring |
| mount glow (787–789) | filled circle 1.7·wormR, alpha pulsing; one ring growing | `fillCircle` + `strokeCircle` |
| dive warning closing in (752–759) | a darkening filled circle growing with `q`; a ring of radius `wormR + 6 + 28·(1 − q)`, width 3, 0.9; 8 grains orbiting | `fillCircle`, `strokeCircle`, 8 × `fillCircle` |
| under-sand wave (742–749) | a 9-point open `drawLines` arc of 1.8 rad, width 2.5 | `strokePoints(pts)` or `beginPath().arc(cx, cy, r, dir − 0.9, dir + 0.9).strokePath()` |
| stuck splash (777–779) | 3 water rings, 6 drops | `strokeCircle` ×3, `fillCircle` ×6 |
| device on the sand (714–716) | one steel ring growing from `1.6·deviceR` | `strokeCircle` |
| planted device's beat ring (721–722) | one ring per beat, radius `deviceR + 4 + ph·34`, width 3, `ringCol`, alpha `0.85·(1 − ph)` | `strokeCircle` |
| planted device's shrinking arc (723–725) | 25 points from the top (−π/2), clockwise by `2π·left`, `drawLines` width 2.5, steel, 0.9 | `beginPath().arc(x, y, deviceR + 8, −π/2, −π/2 + 2π·left).strokePath()` |
| puddle ripple (710) | one ring growing | `strokeCircle` |

Same look, with rounder circles (§0). Notes:

- **The shrinking arc.** `Graphics.arc` draws clockwise by default (`anticlockwise = false`), from −π/2, the same as today's points in screen coordinates (y down). As a single SDF arc it is smooth; today it is 24 straight segments without joins. If the persistent `Arc` shape is used instead (`add.arc(x, y, r, startDeg, endDeg)`, in degrees): "An Arc which is not a complete circle is filled as far as a straight line between its two ends. When it is stroked, that line is stroked as well … Call `setClosePath(false)` to stroke the arc alone, as a single quad" (`Arc.js`). Without `setClosePath(false)` the arc gets a chord across it.
- **Persistent Arc shapes** (one per ring, `setRadius`, `setStrokeStyle`, `setAlpha` each frame) are the other option. The number of rings changes with state (1 or 3 per worm, two worms from level 7, splash, mount glow), so each would need a pool and visibility handling; per-frame `Graphics` needs neither.
- The rings' rates follow `t`, which advances only in `update()`, so they freeze on pause in both renderers.

## 5. Worm body, ridge and trail; rocks (`game.js` 669–681, 730–739, 793, 157–169)

- **Trail ("ridge")** (736–739): circles shrinking to 40% and fading toward the tail, drawn tail first. → `fillCircle` per point, alpha per point (§2 for `faint`). Same look.
- **Body** (791–793): a filled circle with an ink rim of width 2 (gold rim width 3 when ridden), shaken sideways when stuck. → `fillCircle` + `strokeCircle`, both with the body's alpha (§2).
- **Dune lines** (669–673): open sine polylines, points every 20 units, width 1.5, opacity 0.7, colour mixed by `dark`. → `strokePoints(pts)`; the joins differ as in §0, and here the line is translucent, so today's small dark overlaps at each joint (every 20 units) disappear with a joined path. `lineBetween` per segment keeps them.
- **Rocks** (676–681): a shadow polygon offset (2, 3) in ink at 0.25; the body polygon (7–9 irregular points, `placeRocks`, 165–168) with a 3-unit outline in `rockEdge`; the facet, the same points halved and shifted up-left, at 0.8; two cracks as `drawLine`, width 1.5, 0.7. → `fillPoints(pts, true)` (shadow, body, facet), `lineStyle(3, rockEdge).strokePoints(pts, true, true)` for the edge, `lineBetween` for cracks. `fillPoints` triangulates any simple polygon. The edge is the most visible join difference: a 3-unit outline at 7–9 corners. KAPLAY's corners are notched (§0); Phaser's are mitered by default. `lineJoin('bevel')`, or each edge as a `lineBetween`, comes closer to today.
- Rocks and dune lines do not move during a level, but their colours change with `dark`. Options: redraw them every frame with the rest; or draw them into their own `Graphics` once per level and again whenever `dark` changes (every frame during the 1.5 s fade, then never).

## 6. The amber vision haze (`game.js` 827–838)

KAPLAY now, in screen space (CSS pixels): a frame of 8 concentric bands, each `th = min(w, h)·0.16 / 8` thick, as four `drawRect`s (top, bottom, left, right; the side bands fit between the top and bottom ones so nothing overlaps), alpha `0.32·(1 − i/8)·depth·pulse`. It is a stepped, rectangular frame.

- **`Graphics` per frame in the screen-space layer**: 32 `fillRect`s. Same look.
- **`fillGradientStyle`** (four corner colours and alphas) or `fillLinearGradient` per side: a smooth gradient instead of 8 steps; the corners would need handling where two sides meet. A different look (smoother).
- **The camera `Vignette` filter** (`camera.filters.external.addVignette(x, y, radius, strength, color, blendMode)`, `Vignette.js`): its `radius` is "normalized to the range 0 to 1" about a centre, i.e. a round or oval vignette, not a rectangular frame; on a phone in portrait it would reach the long sides and the short sides differently. A different look; it also applies to everything the camera draws.

The haze is drawn after the world and before the meter, so it lies over the world and under the HUD; in Phaser it belongs at the bottom of the HUD scene or camera (zoom = dpr), as #134 describes for the HUD.

## 7. The joystick with its inner ring (`game.js` 864–871)

As #134 found for Long Tour (and as `hud.js` 245–246 now draws it), in the CSS-pixel HUD camera: `strokeCircle` for the base (`C.joyR` = 110, width 2, 0.5) and the knob (radius 16, width 3, 0.45). New in Spice Run: the inner ring, shown when the Ring setting is on, radius `joyDead + (joyR − joyDead)·quietBelow^(1/joyCurve)`, width 1.5, 0.35 — one more `strokeCircle`. Colour `hud` (mixed by `dark`). Same look.

## 8. `pushTransform` / `pushScale` and `drawText` (`game.js` 664–666, 826, 840–862, 889–899)

**Transforms in use:**

1. **The world** (664–666, 826): `pushTransform`, a shake `pushTranslate` of `(R() − 0.5)·8·shake/0.35` CSS pixels per axis fading over 0.35 s (only after the run ends, 343), then `pushScale(u)` with `u = min(w, h)/360` (80). → The engine's `fit(camera)` (world 360 units on the shorter side, `shell.js` 345–350). The shake has the same choices and facts as in #134: `camera.shake` holds a constant amplitude and uses `Math.random()`; a hand-made fade needs `setScroll` or a `Container` offset. Spice Run's shake also draws from `R`, the run's seeded stream (74), inside `draw()`, as Long Tour's did.
2. **Button icons** (858–861): `pushTranslate(b.x, b.y − 6)`, `pushScale(1.5)`, then `drawFlask(0, 0, 1)` / `drawDevice(0, 0, 1)` / a worm-head circle, then `popTransform`. The same drawing functions draw the flask and device in the world at scale 1 (712, 717, 726). Options:
   - `g.save().translateCanvas(b.x, b.y − 6).scaleCanvas(1.5, 1.5)`, draw, `g.restore()` inside one `Graphics`. In `GraphicsWebGLRenderer.js` these commands push, change and pop the current matrix (`case Commands.SAVE`, `TRANSLATE`, `SCALE`, `RESTORE`), and every shape is drawn through that matrix (`calcMatrix.multiply(currentMatrix, renderMatrix)`), so line widths scale too, as with `pushScale`. Closest to today's code.
   - Pass an offset and a scale into `drawFlask`/`drawDevice`, as Long Tour's `pen(g, ox, oy, a, k)` does (`pen.js`), multiplying line widths by the scale.
   - Draw each icon once into its own `Graphics` and place it with `setPosition`/`setScale` (object scale also scales line widths); only the item's glint pulse (`p`) changes per frame in the world, and on the buttons `p` is 1.
3. The rounded rectangles in `drawFlask`/`drawDevice` and the noise meter (`drawRect` with `radius`) → `fillRoundedRect` + `strokeRoundedRect` (both in the vendored build and SDF by default). Not checked: what either renderer does when the meter's fill is narrower than twice its radius (a nearly empty meter, 844).

**Text** (`drawText`, all in screen space, CSS pixels):

| Text | Where | Notes |
|---|---|---|
| status line under the meter | 849, size 12, colour `hud` | changes with state; `setText` returns early when the text is the same (`Text.setText`: `if (value !== this._text)`), so calling it every frame costs nothing extra; colour see §2 |
| level and spice | 851, size 14, anchor top right | `setOrigin(1, 0)` |
| button labels | 862, size 11 (9 for Dismount), centred, opacity 0.45 on rock | `setOrigin(0.5)`, `setAlpha` |
| card | 889–899: dark overlay at 0.82, four centred lines wrapped at `wide` (sizes 16, 24, 15, 16), a countdown bar, "Tap to continue" | `wordWrap: {width: wide}`, `align: 'center'`, `setOrigin(0.5)`; the overlay and bar as `fillRect`/`fillRoundedRect` |

The pixel ratio, from the sources:

- **KAPLAY now:** the default font is the string `monospace`. Each glyph is drawn once at **64 px** into a 2048 × 2048 atlas texture (`Xr[family] = {font: {tex: new Ve(…, 2048, 2048, {filter}), size: 64}}`, then `w.font = \`${e.size}px ${A}\``), and text is drawn as quads scaled from those 64-px glyphs (size 12 at dpr 2 → 24 device pixels, about 0.375 of the atlas glyph). Layout is per glyph with the atlas widths; wrapping breaks at the last space before `width`.
- **Phaser:** `Text` draws the whole string with the canvas API into its own texture at `resolution` (default 0, treated as 1: "The resolution the text is rendered to its internal canvas at, relative to 1. The default is 0, which the Text object treats as 1", `TextStyle.js`). With a HUD camera at zoom = dpr and `resolution: dpr`, each glyph is rasterised by the browser at its real device size, as Long Tour's HUD does (`hud.js` 80–86). Default font `Courier`; set `fontFamily: 'monospace'` to match today.
- **Can it look the same?** Close but not identical: Phaser's text is rasterised at its final size (with the browser's hinting) rather than scaled down from 64-px glyphs, so it should look at least as sharp, and glyph shapes, weight and vertical placement can differ by a pixel; Phaser's word wrap (basic wrap at spaces) and KAPLAY's measure with different widths, so a card line near the `wide` limit could break at a different word. Not compared on a device.

## 9. Parts outside the ticket's list

Spice, the rich patch and its sparkle, the puddle, the flask and device, near-miss sprays and the player (682–815) use only the calls above (`fillCircle`, `strokeCircle`, `fillPoints`, `lineBetween`, rounded rectangles) and have no further pitfalls. None of Spice Run's look uses a blend mode, gradient, texture or filter today.

## 10. Summary: what cannot look exactly the same

| Topic | Fact |
|---|---|
| Line corners | KAPLAY's polylines and outlines are unjoined segments (notch outside, double-blended overlap inside); Phaser 4.3 joins strokes (miter, limit 10). Exact match: `lineBetween` per segment; near match: `lineJoin('bevel')`. Most visible on rock edges (width 3), the storm front at its peaks (width up to 5) and the translucent dune lines. |
| Circles | KAPLAY: 45-sided polygons. Phaser SDF: exactly round, edge smoothed over one pixel. |
| Text | Phaser rasterises at the real size (needs `resolution: dpr` in a zoom = dpr camera); KAPLAY scales down 64-px atlas glyphs. Close, not pixel-identical; wrap points may differ. |
| Haze | Same with 32 `fillRect`s; a gradient or the `Vignette` filter would change it (smooth, or round). |
| Night | Same with a rectangle or with the camera's background colour; not with a filter. Outline alphas must be passed by hand (KAPLAY fades outlines with `opacity`). |
| Dashes | Not native in Phaser, and not needed: Spice Run's dotted lines are rows of circles. |
| Partial arc as a Shape | Strokes a closing chord unless `setClosePath(false)`; `Graphics.arc` has no chord. |
| Transforms | `save`/`translateCanvas`/`scaleCanvas`/`restore` in a `Graphics` match `pushTransform`/`pushTranslate`/`pushScale`/`popTransform`, line widths included. |

## Also noticed (for later tickets)

- **The shake uses the run's seeded stream from `draw()`** (`game.js` 665, `R` from 74), the same pattern #134 found in Long Tour. In Spice Run the shake starts only in `end()` (343), after the run is over, so it probably cannot change the run itself; whether anything still reads `R` after `end()` was not checked.
- **The status line's text is built in `draw()`** (849) from state; with Phaser it would move to wherever the HUD scene reads the game's state each frame.
