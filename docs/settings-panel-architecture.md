# Games' Settings panel: architecture

A reference for how the games' Settings panel is built today and how the decided design changes it (2026-12-20). The decisions and their reasons live on the wayfinder map [Game settings panel](https://github.com/factor5/nova-archive/issues/162) and in [ADR 0002](adr/0002-settings-panel-game-rows-plug-in.md); the rules are in `games/README.md` 4.8 (with the build plan) and `games/engine/README.md` ("Settings"). This file only draws them; each build PR updates section 1 as it changes today's panel, and once the four have merged section 1 goes.

Three layers, as everywhere in the games (`docs/adr/0001-phaser-and-three-layers.md`): the **app** (`js/games.js`, the only bridge), the **engine** (`games/engine/`), and one **game package** (`games/<slug>/`). Imports go one way: app → engine → game.

## 1. Today

### Who does what

```mermaid
flowchart TB
  subgraph App["App: js/games.js"]
    A1["reads and writes device storage"]
    A2["calls shell.open(game.json, opts)"]
    A3["book page best line (difficulty names from engine/difficulty.js)"]
  end
  S[("Device storage<br/>prefs: sound, vibration (all games)<br/>settings per game<br/>best per game and difficulty<br/>playtest switch")]
  subgraph Engine["Engine: games/engine/shell.js + shell.css"]
    E1["whole Settings panel: frame, Done, Escape (back to the screen that opened it)"]
    E2["Sound, Vibration, Difficulty (built in)"]
    E3["game's rows from game.json: text rows, or custom rows drawn by game.js's rows (text row if missing or failing)"]
    E4["checks saved values, defaults, playtest rows; keeps saved playtest values while the tools are off"]
    E5["'from the next run' (cfg vs runCfg), test runs, best per difficulty"]
    E6["layout: two panes, shared and game, stacked; Done at the bottom"]
  end
  subgraph Game["Game package: games/&lt;slug&gt;/"]
    G1["game.json: lists its settings (ids, labels, choices, default)"]
    G2["game.js: plays the run, gets plain values only"]
    G3["frame.css: colours and look"]
  end
  App <--> S
  App -->|"open(manifest, {settings, saveSettings, prefs, savePrefs, playtest, best, saveBest})"| Engine
  Engine -->|"start(ctx, {settings: {...values}})"| G2
```

Built so far: PR 1, Settings data (saved playtest values kept while the tools are off, one difficulty module `games/engine/difficulty.js` for the engine and the app, repo checks DI-21 and DI-22); PR 2, panel layout (two panes, Done beside the heading in landscape, Done back to the screen that opened Settings, each game's `frame.css` hiding its own ornament in landscape); PR 3, custom rows (`"row": "custom"`, `rows[id](el, {value, choices, choose})` from `game.js`, the text-row fallback, repo check DI-23), proved on the beta test game; PR 4, Long Tour's Ship stepper (the first real game's custom row, ships drawn from `games/forever-war/scenes/ships.js` into a small canvas). After the author's playtest the same day, panels look the same on a phone on its side as upright: the panes stay stacked with Done at the bottom, and the panel scrolls if too tall.

The game's code never sees the storage. It can draw a custom row in the panel since PR 3; Long Tour's Ship is one since PR 4 (a stepper with the ships' pictures). Spice Run has four rows of its own, Long Tour one (Ship), Doomsday Book and Icebreaker none (only Sound and Vibration).

### The path of one setting (Long Tour's Ship)

```mermaid
sequenceDiagram
  participant J as game.json
  participant H as App (js/games.js)
  participant St as Storage
  participant E as Engine
  participant G as game.js
  J->>H: catalog.js (copied by tools/bump.py)
  St->>H: saved {ship: "3"}
  H->>E: open(manifest, {settings})
  E->>E: settingDefs + cleanSettings: still a listed choice? else default → cfg
  Note over E: player taps a choice in the panel
  E->>H: saveSettings(cfg), at once
  H->>St: store
  E->>E: newGame(): runCfg = copy of cfg
  E->>G: start(…, {settings: runCfg})
```

### Styling

Two stylesheets, the game's on top of the engine's:

- `games/engine/shell.css` (engine, loaded once): the structure and a default look: the panel's place and width, rows, choice buttons, the two panes (stacked upright and on its side alike since 2026-12-20), the brown and gold default colours.
- `games/<slug>/frame.css` (game, loaded if `game.json` has `frame`): the engine puts `game-<slug>` on the game layer, and every rule in the game's file starts with `.game-<slug>`, so it wins and touches only that game.

A game styles the panel only by overriding the engine's class names. The hooks are listed in `games/engine/README.md` ("`frame.css`: decorative frame"), including the Settings parts (`.gsets`, `.gpane`, `.gset`, `.gsetl`, `.gseg`, `.gnote`, `.gbtn`); `games/README.md` 4.6 lists fewer. In practice games restyle colours and buttons (Long Tour's amber buttons, `games/forever-war/frame.css:38-39`), never the row layout. Nothing enforces that boundary; it is a convention. Since 2026-12-20 no game hides its `.gpanel::before` ornament in landscape: panels look the same on their side as upright and may scroll there (`games/README.md` 4.8, "Landscape same as upright").

Rows affect the layout only on the engine's side: the shared settings fill the shared pane and the game's own the game pane (shown only if the game has any), one row per line, a row's choices wrapping onto more lines if they do not fit (PR 2 replaced the six-row grid, `.gsets.many`, and the wrap rule, `.gset.gwrap`, of PR #161).

## 2. The decided design

Decided on the map's tickets: [Who draws the Settings panel](https://github.com/factor5/nova-archive/issues/164), [What a settings row can be beyond a text choice list](https://github.com/factor5/nova-archive/issues/165), [Where a game declares its settings](https://github.com/factor5/nova-archive/issues/166), [How the new Settings panel looks](https://github.com/factor5/nova-archive/issues/167), [Which of today's Settings surprises the new contract keeps](https://github.com/factor5/nova-archive/issues/168).

The layers and the storage stay. The engine keeps the panel; a game plugs **custom rows** into it. The one new link is the engine calling the game's row code.

```mermaid
flowchart TB
  App["App: js/games.js<br/>unchanged: storage, shell.open(…)"]
  subgraph Engine["Engine: Settings panel<br/>frame, Done, Escape, saving, timing, panel focus order"]
    direction LR
    SP["Shared pane<br/>Sound, Vibration, Difficulty<br/>fixed, same in every game, first"]
    subgraph GP["Game pane: one row per line"]
      TR["text row<br/>engine draws the buttons"]
      CR["custom row slot<br/>game draws and controls it"]
    end
  end
  subgraph Game["Game package"]
    GJ["game.json: the list as now, plus &quot;row&quot;: &quot;custom&quot;"]
    GS["game.js: export default start(…)<br/>+ export const rows = {ship: …}"]
    FC["frame.css: look, and the inside of custom rows"]
  end
  App --> Engine
  CR ==>|"new: engine calls rows.ship(…)"| GS
  Engine -->|"start(…, {settings})"| GS
```

- **Shared settings** (Sound, Vibration, Difficulty) come first, look alike everywhere; a game cannot hide, replace or reorder them.
- **Two kinds of game row:** the ready-made **text row** (engine-drawn, as today) and the **custom row** (drawn in HTML and controlled by the game: its buttons, taps, focus and keys inside its space).
- **Declaration is split:** `game.json` keeps every setting's id, label, choices with text labels, default, `playtest` flag, the `"difficulty": true` flag, `"row": "custom"` and, since 2026-12-28, `"labelAbove": true` for a custom row whose label goes above it; `game.js` exports only custom rows' drawing, keyed by setting id. A game with text rows only writes no settings code.
- **Any number of custom rows:** one per setting marked custom.
- **Values stay listed choices;** the engine checks every value against `game.json` and every choice keeps its text label (accessible name, fallback, book page, tests).
- **Safety nets:** a repo check fails a PR where the `"row": "custom"` mark and the exported rows disagree; at run time a missing or throwing custom row is drawn as a text row.
- **Layout (variant C):** two panes (shared left, game right in landscape; stacked upright), Done beside the heading in landscape, one game row per line, no row sizes. `.gsets.many` and `.gset.gwrap` go. A custom row picks its own height. (Landscape changed 2026-12-20 after the author's playtest: the panes stay stacked and Done at the bottom on a phone on its side too.)
- **Long Tour's Ship** is a custom row: a stepper with one big ship picture, arrows, a dot per choice, each ship drawn into a small canvas from the same designs in `games/forever-war/scenes/ships.js`.
- **One custom row sets one setting;** it cannot block Done or Escape.
- **Fitting is the game's job:** each game's panel must fit a landscape phone, checked by a scenario; the engine's scrolling is only a safety net. (Changed 2026-12-20: fitting is checked upright only; on its side the panel may scroll. 2026-12-28: Icebreaker's may scroll upright too, for its theme icons.)
- **`frame.css` restyles the look only** (colours, fonts, borders, backgrounds, buttons); the panes' and rows' placement stays the engine's. The landscape rule hiding `.gpanel::before` moves from `shell.css` into each game's `frame.css` (removed altogether 2026-12-20: the ornament shows on its side too).
- **Done returns to the screen that opened Settings**, focus back on its Settings button; saved playtest values are kept while the tools are off; one difficulty module serves the engine and the app.

### The life of a custom row

```mermaid
sequenceDiagram
  participant E as Engine panel
  participant R as rows.ship (game)
  participant St as Storage (via app)
  Note over E: Settings opened
  E->>R: create(element, saved value, choices with labels, report)
  Note over R: draws picture, arrows, dots<br/>handles taps, arrows, Enter
  R->>E: report("7")
  alt "7" is a listed choice
    E->>St: save at once
  else not listed
    E->>E: ignore, saved value stays
  end
  Note over E: Done or Escape (the row cannot block them)
  E->>R: remove
  Note over E: next run: start(…, {settings: {ship: "7"}})
```

### Who owns what

| Duty | Today | Decided |
|---|---|---|
| Declaring a game's settings | `game.json` | `game.json`, plus `"row": "custom"` |
| Storage on the device | App | App |
| Checking saved values, defaults | Engine | Engine |
| Panel frame, Done, Escape | Engine | Engine |
| Sound, Vibration, Difficulty rows | Engine | Engine (shared pane) |
| Text row | Engine | Engine |
| A row with pictures | impossible | Game (custom row) |
| Taps and keys inside that row | n/a | Game |
| Placing the rows | Engine (two panes stacked, one row per line; built in PR 2, stacked on its side too since 2026-12-20) | Engine (two panes stacked, one row per line) |
| Fitting the phone | Game, upright (checked by a scenario); on its side the panel scrolls (2026-12-20) | Game, upright (checked by a scenario); on its side the panel scrolls |
| `.gpanel::before` in landscape | Shown as upright; no game hides it (2026-12-20) | Shown as upright |
| Difficulty levels and names | One engine module, imported by the app (built in PR 1) | One engine module, imported by the app |
| "From the next run", test runs, best per difficulty | Engine | Engine |
| Using the values in play | Game | Game |

### Which way the dependency points

The author's idea (2026-12-20): "Each game should implement the settings and compose the common ones, or use common shared implementation but plug its own extensions there." Three shapes were weighed in [Who draws the Settings panel](https://github.com/factor5/nova-archive/issues/164):

- **A. The game composes the panel** from shared parts (game → engine). Turned down: two of four games have no rows of their own, and every rule that stays would be wired again in each game.
- **B. The engine's panel, the game plugs in rows** (engine → a small row contract). **Chosen.** The engine knows nothing of ships, only the row interface.
- **C. The game may take over the whole panel.** Turned down for the same reason as A.

## 3. Build

Four pull requests, in order: Settings data (nothing on screen changes), panel layout (all four games move here), custom rows (proved on a test game), Long Tour's Ship stepper. The plan and the scenarios each adds are in `games/README.md` 4.8, "Build plan".
