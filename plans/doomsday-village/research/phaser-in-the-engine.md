# Phaser inside the engine: findings

Date: 2026-12-12. Ticket: [15-phaser-in-the-engine.md](../15-phaser-in-the-engine.md). Repo state: `main` at `905d4c6`.

**Sources.** The repo, and the npm package `phaser@4.3.0` (tarball from registry.npmjs.org: `src/`, `dist/`, `types/`, `changelog/`). Phaser paths below such as `src/core/Game.js:858` point into that package. The package is the primary source; nothing here relies on a write-up of it. **Unreachable:** `docs.phaser.io` and `phaser.io` (the session's network refused both). `github.com/phaserjs/phaser` answered 403 to a plain request, so it was not used. The source tarball covers what the docs would have said.

**Experiments.** All ran in the scratchpad, never in the repo, in headless Chromium (Playwright, SwiftShader WebGL) and esbuild 0.24.2:
- a lifecycle harness: restarts, destroy and re-create, listener and context counts;
- a HiDPI and rotation harness: 360×640 at 2× pixel ratio, turned to 640×360, with taps;
- custom builds.

Scripts: `/tmp/claude-0/-home-user-nova-archive/52e854b0-4957-55a1-becb-50b841c54644/scratchpad/www/` (`t.html`, `t2.html`, `run.py`, `run2.py`) and `/tmp/claude-0/-home-user-nova-archive/52e854b0-4957-55a1-becb-50b841c54644/scratchpad/build/` (`ui-entry.js`, `flags.mjs`, `build.mjs`). The scratchpad is temporary.

## Short answer

Phaser can run inside the engine shell. But the shell cannot just hand Phaser a game the way it hands over KAPLAY today:
- `shell.js` imports KAPLAY statically and starts it on `#gCanvas` for every game (`games/engine/shell.js:5,72-73`). A Phaser game needs the engine to pick the renderer **before** that point.
- Most of the rest is configuration the engine can own once:
  - `audio.noAudio`;
  - no keyboard plugin;
  - `scale.mode: NONE` with the engine resizing for pixel ratio;
  - Play again as a scene restart rather than a new `Phaser.Game`;
  - on close, `destroy(true)` plus releasing the WebGL context.
- Pitfalls found:
  - `destroy()` takes effect on the next animation frame, not at once.
  - The WebGL context is never released by Phaser itself.
  - `DOMElement` does not fit the pixel-ratio setup.
  - Phaser 4.3.0 is two days old, and it is the first version that removes its window listeners on destroy.
- A custom build is feasible and measured:
  - Size: **801 KB minified, 225 KB gzipped**, against 1,562 KB / 409 KB for the official `phaser.esm.min.js`.
  - Contents: a 2D UI subset with scenes, text, graphics, containers, rectangles, zones, input, tweens and scale; no physics and no sound.
  - Cost: about 50 lines of entry file and a small build script to rerun on each upgrade.
- **What the contract looks like, and whether to use the custom build, are the author's decisions.** Options are in section 9.

## 1. How a game chooses Phaser or KAPLAY (package contract)

What the code does today:
- `shell.js:5` imports `kaplay` at module load. So every game screen downloads KAPLAY, even one that would not use it.
- `shell.js:72-73` creates the KAPLAY context on `#gCanvas` before the game module runs.
- The loop is KAPLAY's (`k.onUpdate`/`k.onDraw`, `shell.js:198-204`).
- The game receives `k` as its first argument (`games/engine/README.md:46,50`).
- `game.json` has no renderer field (`games/engine/README.md`, table under "`game.json`").

Why KAPLAY cannot simply stay alongside:
- KAPLAY asks `#gCanvas` for `getContext("webgl", …)` (search `getContext("webgl"` in `games/engine/vendor/kaplay.mjs`).
- A browser returns the **same** context for a second `getContext('webgl')` on the same canvas.
- Phaser, given that canvas, would share KAPLAY's GL state while both loops run.
- Phaser also refuses a supplied canvas with `type: AUTO` (`src/core/CreateRenderer.js:42-44`, "Must set explicit renderType").
- So the shell must branch, not stack.

What a branch needs:
- A manifest field, for example `"renderer": "phaser"`, with the default `"kaplay"`. `tools/games_catalog.py` builds the catalog from `game.json`, so a new field is a contract and docs change.
- Lazy loading: `await import('./vendor/kaplay.mjs')` or `await import('./vendor/phaser.mjs')`, chosen by that field, in place of the static import at `shell.js:5`. This also keeps Phaser off the three KAPLAY games, and KAPLAY (69 KB gzipped) off this one.
- A second `start` signature. KAPLAY games get `k`. A Phaser game gets either the `Phaser` namespace, or a `Phaser.Game` the engine made (see 9.A and 9.B), with the same `{seed, canvas, reducedMotion, audio, settings, onScore, onGameOver, test}`.
- The game still returns `{destroy, phase, state}`. `update(dt)` and `draw()` become optional for Phaser: scenes have their own update, and Phaser renders the display list itself.

Tests:
- The test hook `{seed, speed}` (`shell.js:9-10,200`) maps onto the engine's `update(dt)` loop. Phaser runs its own requestAnimationFrame loop.
- `speed` would have to be applied to Phaser's scene clocks: `this.time.timeScale` (`src/time/Clock.js:96,389`) and the tween manager's `timeScale`. Or the engine can drive the game's `update(dt)` from the `Game` STEP event.
- Phaser's own random generator is seeded from `config.seed` and replaced as a module global on every new Game (`src/core/Config.js:169-171`). Under ADR 0001 the rules use their own seeded RNG in `sim/`, so this matters only for cosmetic randomness.

## 2. Lifecycle: open, close, pause, auto-pause, Play again

### What Phaser does (source)
- **Boot is asynchronous.**
  - `Game.boot` creates the renderer and adds the canvas to the page (`src/core/Game.js:350-401`).
  - Scenes start only after the texture manager reports ready (`texturesReady`, `start`: `Game.js:410-469`).
  - `start` calls `window.focus()` unless `autoFocus: false` (`Game.js:466`; config `src/core/Config.js:191`).
- **Destroy is deferred.**
  - `game.destroy(removeCanvas, noReturn)` only sets `pendingDestroy` (`Game.js:840-848`).
  - The real work, `runDestroy` (`Game.js:858-890`), runs at the start of the **next** frame step (`Game.js:577-582`). That step is driven by requestAnimationFrame, which a hidden tab does not run.
  - So a game closed while hidden lingers until the tab is visible again. In the harness it always finished within 1 frame while visible.
  - `runDestroy` destroys the scenes, emits DESTROY, destroys the renderer, removes the canvas if `removeCanvas`, removes the DOM container, and stops the loop.
- **Never pass `noReturn: true`.** It destroys the module-wide core plugin cache (`src/plugins/PluginManager.js:959-962`), and the docs on `destroy` say no other Phaser game can then start on the page (`Game.js:838`). The player can reopen the game in the same page.
- **Window listeners:**
  - Each Game adds `visibilitychange`, `blur` and `focus` listeners (`Game.js:485-557`) and removes them on DESTROY.
  - This is **new in 4.3.0**: earlier versions overwrote `window.onblur`/`onfocus` and never removed their listeners (`changelog/v4/4.3/CHANGELOG-v4.3.0.md:38,147`). **Do not take a Phaser version before 4.3.0.**
  - The scale manager removes its `resize`/`orientationchange` listeners on destroy (`src/scale/ScaleManager.js:1988,2023-2027`).
- **Phaser's own auto-pause** is only time bookkeeping:
  - when the page is hidden, `onHidden` records the pause time (`Game.js:697-703`, `src/core/TimeStep.js:495-498`);
  - on blur, `TimeStep.blur` sets a flag (`TimeStep.js:471-474`).
  - It does not stop the game logic. That stays the shell's job, which suits the engine.
- **Pausing:**
  - `game.pause()` stops the whole step, rendering included (`Game.js:715-725`, `584-587`).
  - `scene.pause()` stops a scene's update, timers and tweens, and **it still renders** (`src/scene/Systems.js:410-440`).
  - Input is ignored for a scene that is not active (`src/input/InputPlugin.js:503,519,724,851`).
- **WebGL context:**
  - `WebGLRenderer.destroy` deletes its own buffers, programs and textures, and drops `gl`. It never calls `WEBGL_lose_context` (`src/renderer/webgl/WebGLRenderer.js:2641-2671`), so the context lives until the canvas is garbage-collected.
  - Loading the module also creates one probe WebGL context for feature detection (`src/device/Features.js:111-127`).
  - Context-loss handling exists (`WebGLRenderer.js:1003-1028` and `1030-…`). The Game `CONTEXT_LOST` event is emitted again as of 4.3.0 (changelog line 75).

### Measured (Chromium, `t.html`, both the official build and the custom UI build, same results)

| Pattern | Result |
|---|---|
| One Game, `scene.restart()` 30 times | 31 scene creations; texture count 24 before and after; display list back to 3 objects; no warnings |
| `destroy(false)` and a new Game **on the same canvas**, 20 times | Same WebGL context reused (`sameGL: true`, not lost), and it draws correctly (the rectangle and background pixels read back at their colours) |
| `destroy(true)` and a new Game **on a new canvas**, 20 times | Browser warning "Too many active WebGL contexts. Oldest context will be lost."; 4 of 20 old contexts were lost. The dropped contexts belonged to destroyed games, so nothing visible broke, but contexts pile up until garbage collection |
| Window, document, body and `screen.orientation` listeners left after all of the above | 0, with `input.keyboard` and `windowEvents` both off and also with both at their defaults |
| `<html>` style after destroy | Untouched (`parent: null`, see 3) |

### Against the shell
- **Open.** `open()` builds a fresh `#gameRoot` with a new canvas every time (`shell.js:51-62`). So each open is one new WebGL context, under KAPLAY today and under Phaser too.
  - Close should run `game.destroy(true)` and then, once that has run, lose the context explicitly: keep `game.renderer.gl` before destroying, and call `gl.getExtension('WEBGL_lose_context')?.loseContext()` after the next frame.
  - Note that `close()` removes `#gameRoot` at once (`shell.js:222`), while Phaser's `runDestroy` runs a frame later. That is harmless, because `runDestroy` needs no DOM, but the engine should not count on the game being gone when `close()` returns.
- **Play again and Restart** call `newGame()`, which is `game.destroy()` then `mod.default(k, …)` on the same screen (`shell.js:98-106,178`). Two ways to do this for Phaser:
  - (a) **keep one `Phaser.Game` per open game screen** and restart the scenes (`scene.restart()` or stop and start). This needs no new context, no async boot and no deferred destroy, and it is cheapest by the measurements above.
  - (b) destroy and re-create on the same canvas. This works (measured), but it means an async boot on every Play again, so the shell would have to await a "ready" before `play()`.
  - (a) fits the contract better: the game's `destroy()` tears down *its* scenes and simulation, and the engine keeps the Phaser instance.
- **Pause and auto-pause.**
  - The shell pauses on Escape or P, page hidden, and window blur (`shell.js:187-196`), and it shows its panel over the stage (`shell.js:107-115`).
  - For Phaser, the engine can map phase `paused` and `over` to `scene.pause()` on the game's active scenes and `play` to `scene.resume()`, or the game can do it in `phase(p)` (`games/engine/README.md`, `phase(p)`).
  - Rendering continues, which matches "`draw()` runs every frame, also while paused" (`games/engine/README.md:53-54`).
  - A turn-based game barely needs pausing, but tweens and timers should stop under the panel.
  - Phaser's own blur and visibility handling (above) does not conflict with the shell's.
- **Focus.** On `play`, the shell focuses the canvas (`shell.js:113`). That is unaffected if the canvas is still `#gCanvas`.

## 3. Scale Manager against the 360-unit world rule and rotation

- Modes are NONE, WIDTH_CONTROLS_HEIGHT, HEIGHT_CONTROLS_WIDTH, FIT, ENVELOP, RESIZE and EXPAND (`src/scale/const/SCALE_MODE_CONST.js:38-102`).
- **No device-pixel-ratio support.**
  - Phaser 3.50 removed `resolution` everywhere (`changelog/v3/3.50/CHANGELOG-v3.50.md:1240-1253`), and 4.3.0's scale manager has no pixel-ratio handling: `devicePixelRatio` appears only in `src/device/OS.js:182` and Matter.js.
  - In RESIZE mode the canvas's pixel size equals its CSS size (`ScaleManager.js:1122-1143`), so text on a 2× or 3× phone would be soft. The engine gives KAPLAY up to 2× (`shell.js:73`; `games/README.md` 4.5).
- **`expandParent`:**
  - With `parent` set to `document.body`, or to an element with zero height, Phaser writes `height:100%` onto the host's `<html>` and `<body>` (`ScaleManager.js:633-652`). KAPLAY had a similar habit (`games/README.md:64`).
  - With `parent: null` the scale manager manages no parent at all and does no polling (`ScaleManager.js:620-628`, `1960-1980`).
  - With a supplied `canvas` and `parent: null`, Phaser leaves the canvas where it is (`src/dom/AddToDOM.js`, the `parent === null` branch).
- **What works (measured, `t2.html`, viewport 360×640 at 2×, then turned to 640×360):**
  - Config: `canvas: #gCanvas`, `parent: null`, `type: WEBGL`, `scale.mode: NONE`, with the canvas sized by the shell's existing CSS (`position:absolute; inset:0`).
  - On each `ResizeObserver` callback on the stage, the engine calls `game.scale.resize(cssW*dpr, cssH*dpr)`. With zoom 1, `resize` sets only the canvas's pixel size, not its CSS size (`ScaleManager.js:884-934`).
  - The scene sets `camera.setOrigin(0,0).setZoom(min(w,h)/360)`, where `w,h` are the game size in device pixels, so the shorter side is always 360 world units.
  - Results: canvas 720×1280 pixels at 360×640 CSS, then 1280×720 at 640×360. A tap at CSS (200,40) hit world (200,40) in both orientations. A tap off the target hit nothing.
  - Text needs `resolution: dpr` in its style for crisp glyphs under a zoomed camera (`src/gameobjects/text/TextStyle.js:36,251-254`; `Text.js:1085-1090`).
- **What this means.**
  - The 360-unit rule is a camera zoom, the same idea as `u=min(w,h)/360` in the KAPLAY games (`games/dune/game.js:19,80`). The engine (or the game) needs about 10 lines for the resize and zoom, in place of KAPLAY's automatic resize (`games/engine/README.md:61`).
  - FIT and ENVELOP letterbox or crop a fixed aspect, which conflicts with "portrait and landscape" (map, standing decisions) unless the layout is fixed.
  - As engine-fit 1.4 noted, panels and lists may want screen-unit sizes rather than world units. A second camera at zoom `dpr`, or a UI scene, gives that.

## 4. Sound: Phaser against `audio.js` and the sound preferences

- The engine's `audio.js`:
  - owns one `AudioContext` per open game (`games/engine/audio.js:10-24`);
  - suspends it while paused, hidden or muted (`audio.js:113-122`, driven by `shell.js:86-91`);
  - closes it on close (`audio.js:124`);
  - logs the sounds for tests (`audio.js:12-13,123`).
  - The player's sound and vibration preferences live there and in the host (`js/games.js:76-78`).
- **Phaser can run with no audio:**
  - `audio: {noAudio: true}` makes `SoundManagerCreator` return a `NoAudioSoundManager` (`src/sound/SoundManagerCreator.js`; config `src/core/Config.js:315`). Measured: the official build reports a no-audio manager.
  - A build without the `FEATURE_SOUND` flag has no sound manager at all (`Game.js:31-34,253-256`; `game.sound` is undefined). Scenes then simply skip the `sound` plugin (`PluginManager.js:242-…`, `hasCore`/`game[pluginKey]` checks). Measured with the custom build: it runs.
  - **The engine keeps sound unchanged**: the game calls the `audio` service it already receives.
- **Do not share the engine's context with Phaser.** `audio.context` would hand Phaser the engine's `AudioContext`, but Phaser then fights the engine's suspend logic:
  - it calls `resume()` on that context when it starts (`src/sound/webaudio/WebAudioSoundManager.js:167-171`);
  - it calls `suspend()` then `resume()` when the page becomes visible (`:132-145`);
  - it calls `resume()` on window focus (`:453-460`, via `pauseOnBlur`, `src/sound/BaseSoundManager.js:631-656`);
  - it calls `suspend()` on destroy (`:539-542`).
  - So it would wake audio that the shell had suspended for pause or mute.
- Phaser's own WebAudio manager would also add an unlock listener to `document.body` (`WebAudioSoundManager.js:367-396`). That is another reason for `noAudio`.
- ADR 0001 lists audio under "Presentation (Phaser)". In practice, the presentation layer *calls* the engine's `audio` service. Phaser's sound system is not used. The engine's sounds are code-made Web Audio with no sound files (`games/README.md:112`), and Phaser's sound system is built around loading audio files.

## 5. `DOMElement` against the shell's click and key handling

- **Requirements.**
  - `dom.createContainer: true` and a `parent` in the config, otherwise no container is made (`src/dom/CreateDOMContainer.js`, `if (!config.parent || !config.domCreateContainer) return`).
  - Creating a `DOMElement` without one throws "No DOM Container set in game config" (`src/gameobjects/domelement/DOMElement.js:132-137`).
- **How the container is placed.**
  - An absolutely positioned `div` appended to `parent` (`CreateDOMContainer.js`), sized to the game size in CSS pixels and scaled with a CSS transform of display size over base size (`ScaleManager.js:1035-1048`).
  - Each element gets `z-index` = depth and `pointer-events: auto` (`DOMElement.js:234`; `DOMElementCSSRenderer.js:87-93`).
  - The source says DOM elements sit above or below the canvas, never in between; they cannot be enabled for Phaser input (native listeners only); they nest one level in a Container; and they need a single camera (`DOMElement.js:57-75`).
- **Conflicts with the shell.**
  1. **Pause panel.** `config.parent` is where the container is appended. With `.gstage` as the parent, the container comes after `.gpanel`, which has no `z-index` (`shell.css:21`), so game DOM would paint over the pause, settings and game-over panels. This is engine-fit pitfall 3 again.
     - If the canvas is supplied **and** a parent is given, `AddToDOM` also moves the canvas into that parent (`src/dom/AddToDOM.js`, `target.appendChild`).
     - So a Phaser DOM layer needs its own wrapper before `.gpanel` (canvas and container inside it), or a z-index rule in `shell.css`.
  2. **Clicks.** The shell's handler on `#gameRoot` acts on any `[data-g]` ancestor (`shell.js:171-183`). Game DOM inside the root must not use `data-g`. Other clicks bubble through harmlessly.
  3. **Keys.** Escape, P and M are handled on `document` (`shell.js:187-191`). A text field in a `DOMElement` would pause or mute while the player types. Phaser's keyboard listens on `window` by default (`Config.js:230`) and calls `preventDefault` on captured keys (`src/input/keyboard/KeyboardManager.js:202-204,222-224`). Touch only and no text input (map, standing decisions) makes this moot. Turning Phaser's keyboard off (`input.keyboard: false`) removes the overlap entirely.
  4. **Pixel ratio.** The container is sized to the *game* size (`ScaleManager.js:1039-1044`). With the setup in section 3 (game size = CSS × dpr, zoom 1), it comes out at twice the CSS size with `scale(1)`, so DOM elements would be placed and sized at twice their intended coordinates. This is an inference from the source, **not tested**. Using `scale.zoom = 1/dpr` instead halves every DOM element's CSS size. Either way `DOMElement` needs extra work under HiDPI.
- **What this means.** For panels and lists in HTML, a plain game-owned or engine-owned DOM layer (engine-fit options B and C) is simpler than `DOMElement`. Phaser adds nothing there except camera-following, which a fixed village map does not need. For all-canvas UI, Phaser `Text`, `Container` and `Graphics` with `setInteractive` cover rows and buttons. Wrapping, styling and `resolution` are much richer than KAPLAY's (engine-fit 1.2).

## 6. Caching of the vendored file by `sw.js`

- **How same-origin files are served:**
  - every GET goes network-first with `cache: 'no-cache'`;
  - successful responses are copied into the current cache;
  - offline, the cached copy is used (`sw.js:21-29`).
  - So the vendored Phaser file is cached the first time the game is opened online. That is "a game works offline after it has been played once" (`games/README.md:117`).
- **What is precached:** the precache list `SHELL` (`sw.js:6`) is top-level `css/` and `js/` plus `games/catalog.js`. The engine and games stay out (`games/README.md:118,261`). DI-11 requires only `css/*.css` and `js/*.js` there (`tests/support/check_repo.py:43-46`). **No `sw.js` change is needed**, and precaching Phaser would add about 400 KB to every install, including for people who never play.
- **Cost after each app update:**
  - Every version bump renames the cache, and `activate` deletes the old one (`sw.js:5,12-14`; known limit at `games/README.md:119`). The next open re-fetches Phaser.
  - Because the fetch uses `cache: 'no-cache'`, that is a *conditional* request. If the browser's HTTP cache still holds the file with a validator, the server can answer 304 and the body is not downloaded again.
  - The headers GitHub Pages actually sends (ETag, compression) were **not checked**, because the live site was not visited.
  - The transfer size of the first open is the gzipped size only if the host compresses `.mjs`.
- **File name:** keep the `.mjs` extension, as KAPLAY does. DI-13 runs `node --check` on every `games/**/*.js` and `*.mjs` (`check_repo.py:51-57`). A `.mjs` file is ESM by its extension, and both builds passed `node --check` here (Node 22). The repo pins Node 20 (`.nvmrc`), where a `.js` file with `export` relies on module-syntax detection, which is not on by default in that line. This last point is inferred, not run on Node 20.

## 7. The layering check (DI-17) and the planned `sim/` check

- DI-17 lives in `tests/support/check_repo.py:58-71`:
  - an app file other than `js/games.js` may not import from `games/` (`:61-64`);
  - nothing in `games/` may import from outside `games/` (`:65-69`);
  - a game package may import only from itself, while `engine` (and `catalog.js`) are exempt (`:70-71`).
- What follows:
  - `games/engine/vendor/phaser.mjs` imported by `shell.js` passes.
  - A game doing `import Phaser from '../engine/vendor/phaser.mjs'` **fails** (`:71`). So the game must receive Phaser through the contract (section 1), which is what the engine README already says (`games/engine/README.md:62`).
  - Vendoring Phaser inside `games/doomsday-book/` would pass DI-17, but it breaks the engine's role ("the engine wraps the library") and would still need the shell not to start KAPLAY.
- The Phaser dist file has no `import` statements (it ends in one `export{…}`), so it adds nothing for DI-13's import check (`check_repo.py:52-56`).
- **A weakness to fix when the `sim/` check is written:** the import regex matches only single-quoted relative specifiers, `from '…'` and `import('…')` (`check_repo.py:52`). `from "…"`, bare specifiers and minified `from"…"` slip through.
  - A `sim/` rule ("nothing outside `sim/`, no Phaser") should match both quote styles and bare specifiers, and could also reject the identifier `Phaser` in `sim/` files.
  - It belongs next to DI-17 with its own id. The ticket only notes it; the build PR adds it.
- `tools/affected.py:18`: any change under `games/engine/` runs every game's tests, so the engine change will test the three KAPLAY games too.

## 8. A custom Phaser build

**Feasible, and it took minutes.** Phaser's source uses CommonJS `require` and four webpack feature flags written as `typeof X` (`CANVAS_RENDERER`, `WEBGL_RENDERER`, `WEBGL_DEBUG`, `FEATURE_SOUND`, plus two `PLUGIN_*` flags; `config/webpack.dist.config.js` `DefinePlugin`). esbuild has no `typeof X` define, so a 5-line esbuild plugin replaces them with literals as webpack does. The only npm dependency is `eventemitter3`. The repo stays untouched: everything happens in the scratchpad, and the output would be committed as one vendored `.mjs`.

- **Entry:** `ui-entry.js`, modelled on Phaser's own `src/phaser-core.js`. It has Game, Scene and Scenes, Scale, Input, Tweens, Time, Data, Events, Textures, 2D cameras, Math, Plugins, a loader with image files only, and GameObjects: Container, Graphics, Image, Rectangle, Text and Zone, with their factories. It leaves out physics, sound, tilemaps, particles, 3D, BitmapText and NineSlice. Missing default scene plugins (for example `LightsPlugin`) are skipped by `PluginManager.addToScene` (`hasCore` check).
- **Results** (bytes; gzip -9; all esbuild minified ESM unless noted):

| Build | Minified | Gzipped | vs official gz |
|---|---|---|---|
| Official `dist/phaser.esm.min.js` (webpack + terser) | 1,562,034 | 408,817 | — |
| esbuild rebuild of the full `phaser-esm.js` (to calibrate) | 1,599,644 | 445,250 | +9% (esbuild minifies a little worse than terser) |
| Official entry `phaser-no-physics.js` | 1,324,656 | 364,430 | −11% |
| Official entry `phaser-core.js` (with sound) | 905,893 | 248,808 | −39% |
| **UI entry, WebGL + Canvas, no sound** | **800,907** | **224,569** | **−45%** |
| UI entry, WebGL only, no sound | 789,911 | 221,165 | −46% |
| UI entry, Canvas only, no sound | 563,581 | 162,137 | −60% (but the Canvas renderer lacks WebGL-only features such as filters) |

- **What is still in the UI build:** the WebGL render nodes (88 KB) and shaders (76 KB) are the largest parts (esbuild metafile). They come with WebGL itself.
- **Verified:** the UI build ran the lifecycle harness with results identical to the official build (section 2), with `game.sound` undefined.
- **Maintenance cost:**
  - Keep about 50 lines of entry list, the flag plugin and a build command, written up in the vendor header or the engine README, as the KAPLAY header records its one change (`games/engine/vendor/kaplay.mjs:1`).
  - On each Phaser upgrade: download the tarball, install the matching `eventemitter3`, rebuild, run the game tests, and re-add the MIT header (esbuild drops comments).
  - Moved internal paths fail loudly at build time.
  - A game object or plugin left out fails at **run time** (`this.add.x is not a function`). So every new feature the game uses (for example NineSlice panels or BitmapText) means editing the entry and rebuilding.
  - It needs Node and npm on the machine doing the upgrade, once, outside the site, which matches the vendoring rule (no build step for the site).
  - Phaser publishes a minor version every 2 to 6 months: 4.0.0 on 2026-04-10, 4.1.0 on 04-30, 4.2.0 on 06-19, 4.2.1 on 07-09, 4.3.0 on 12-10 (npm registry `time`).
- **Gain:** about 184 KB gzipped, 761 KB minified, on the first open after each update. It parses and compiles about half the JavaScript on a phone. The official `phaser-core.js` entry, which needs only the flag plugin and no custom list, already gets −39%.

## 9. Options and recommendation

### Contract (the author decides)
- **A. Engine-owned Phaser instance** (recommended).
  - `game.json` gets `"renderer": "phaser"`. The shell lazy-loads the matching library, does not start KAPLAY, and creates one `Phaser.Game` per open game screen with a fixed config:
    - `type: WEBGL`, `canvas: #gCanvas`, `parent: null`;
    - `scale.mode: NONE` plus the pixel-ratio resize from section 3;
    - `audio.noAudio`, `banner: false`, `autoFocus: false`;
    - `input.keyboard: false` (touch only);
    - `seed`.
  - It passes `{Phaser, game}` to `start`, and the game adds its scenes.
  - The engine handles pause (scene pause and resume), Play again (the game's `destroy()` then `start()`, with scenes restarted and the Phaser instance kept), and close (`destroy(true)`, then lose the context).
  - Each pitfall is handled once in the engine, ready for whenever another game moves to Phaser (map, out of scope).
- **B. Game-owned instance.**
  - The engine passes only the `Phaser` namespace and the stage element, and the game creates and destroys its own `Phaser.Game`.
  - Less engine code, but the pitfalls move into the game: canvas ownership, the deferred destroy, pixel ratio, `noAudio`, and the async boot on every Play again.
  - It still needs the renderer branch and lazy import in the shell.
- **C. Phaser vendored inside the game package.** Not workable without an engine change anyway: the shell still starts KAPLAY on the same canvas (section 1).

### Build (the author decides)
- **Official `phaser.esm.min.js`, unchanged** (as decided in ADR 0001): no upkeep, 409 KB gzipped.
- **Official `phaser-core.js` entry rebuilt with the flag plugin:** 249 KB gzipped, with a tiny build recipe and no hand-kept module list.
- **Custom UI entry:** 225 KB gzipped, with a hand-kept module list to edit for each new feature.
- My suggestion: start with the official file, since the engine size limit is already raised for it. Revisit a build only once the game's set of Phaser features is settled after playtests: the custom list is cheapest to keep once it stops changing. The phone-load cost of 409 KB against 225 KB is something only the author's phone can judge.

### Version
Pin 4.3.0 or newer, for the listener fixes (changelog 38 and 147). It was published on 2026-12-10, two days before this research. If the author wants a version that has been out longer, 4.2.1 lacks those fixes, so a later 4.3.x is the way to get one.

## Open points for the author
- Contract option A, B or C, and the manifest field name (`renderer`?).
- Build: official file, core entry, or custom UI entry, and when.
- Panels and lists: all in Phaser (Text, Containers, interactive rows), or HTML in a game or engine DOM layer (engine-fit B and C). `DOMElement` is not recommended (section 5).
- Whether the test hook's `speed` should scale Phaser's clocks, or the engine should keep driving an `update(dt)`.
