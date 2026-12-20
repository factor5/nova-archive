# Games' Settings panel: architecture

A reference for how the games' Settings panel is built today and how the design decided so far changes it (2026-12-20). The decisions and their reasons live on the wayfinder map [Game settings panel](https://github.com/factor5/nova-archive/issues/162); this file only draws them. Once the map reaches its destination, the current-state rules are in `games/README.md` 4.8 and `games/engine/README.md` ("Settings"), and this file is updated with the build.

Three layers, as everywhere in the games (`docs/adr/0001-phaser-and-three-layers.md`): the **app** (`js/games.js`, the only bridge), the **engine** (`games/engine/`), and one **game package** (`games/<slug>/`). Imports go one way: app → engine → game.

## 1. Today

### Who does what

```mermaid
flowchart TB
  subgraph App["App: js/games.js"]
    A1["reads and writes device storage"]
    A2["calls shell.open(game.json, opts)"]
    A3["book page best line"]
  end
  S[("Device storage<br/>prefs: sound, vibration (all games)<br/>settings per game<br/>best per game and difficulty<br/>playtest switch")]
  subgraph Engine["Engine: games/engine/shell.js + shell.css"]
    E1["whole Settings panel: frame, Done, Escape"]
    E2["Sound, Vibration, Difficulty (built in)"]
    E3["game's rows from game.json, text buttons only"]
    E4["checks saved values, defaults, playtest rows"]
    E5["'from the next run' (cfg vs runCfg), test runs, best per difficulty"]
    E6["layout: portrait, landscape, 6+ rows, wrap rule"]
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

The game's code never sees the panel or the storage, and it cannot draw in the panel, which is why Long Tour's ship pictures could not exist. Spice Run has four rows of its own, Long Tour one (Ship), Doomsday Book and Icebreaker none (only Sound and Vibration).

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

- `games/engine/shell.css` (engine, loaded once): the structure and a default look: the panel's place and width, rows, choice buttons, the landscape grid, the brown and gold default colours.
- `games/<slug>/frame.css` (game, loaded if `game.json` has `frame`): the engine puts `game-<slug>` on the game layer, and every rule in the game's file starts with `.game-<slug>`, so it wins and touches only that game.

A game styles the panel only by overriding the engine's class names. The hooks are listed in `games/engine/README.md` ("`frame.css`: decorative frame"), including the Settings parts (`.gsets`, `.gset`, `.gsetl`, `.gseg`, `.gnote`, `.gbtn`); `games/README.md` 4.6 lists fewer. In practice games restyle colours and buttons (Long Tour's amber buttons, `games/forever-war/frame.css:38-39`), never the row layout. Nothing enforces that boundary; it is a convention. It also leaks the other way: in landscape `shell.css` hides every game's `.gpanel::before` ornament.

Rows affect the layout only on the engine's side: more than six rows gives a wider four-column panel in landscape (`.gsets.many`), long labels make a row span the panel (`.gset.gwrap`, PR #161).

## 2. The decided design

Decided on the map's tickets: [Who draws the Settings panel](https://github.com/factor5/nova-archive/issues/164), [What a settings row can be beyond a text choice list](https://github.com/factor5/nova-archive/issues/165), [Where a game declares its settings](https://github.com/factor5/nova-archive/issues/166), [How the new Settings panel looks](https://github.com/factor5/nova-archive/issues/167).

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
- **Declaration is split:** `game.json` keeps every setting's id, label, choices with text labels, default, `playtest` flag, the `"difficulty": true` flag, and `"row": "custom"`; `game.js` exports only custom rows' drawing, keyed by setting id. A game with text rows only writes no settings code.
- **Any number of custom rows:** one per setting marked custom.
- **Values stay listed choices;** the engine checks every value against `game.json` and every choice keeps its text label (accessible name, fallback, book page, tests).
- **Safety nets:** a repo check fails a PR where the `"row": "custom"` mark and the exported rows disagree; at run time a missing or throwing custom row is drawn as a text row.
- **Layout (variant C):** two panes (shared left, game right in landscape; stacked upright), Done beside the heading in landscape, one game row per line, no row sizes. `.gsets.many` and `.gset.gwrap` go. A custom row picks its own height.
- **Long Tour's Ship** is a custom row: a stepper with one big ship picture, arrows, a dot per choice.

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
| Placing the rows | Engine (grid, 6+ rows, wrap rule) | Engine (two panes, one row per line) |
| "From the next run", test runs, best per difficulty | Engine | Engine |
| Using the values in play | Game | Game |

### Which way the dependency points

The author's idea (2026-12-20): "Each game should implement the settings and compose the common ones, or use common shared implementation but plug its own extensions there." Three shapes were weighed in [Who draws the Settings panel](https://github.com/factor5/nova-archive/issues/164):

- **A. The game composes the panel** from shared parts (game → engine). Turned down: two of four games have no rows of their own, and every rule that stays would be wired again in each game.
- **B. The engine's panel, the game plugs in rows** (engine → a small row contract). **Chosen.** The engine knows nothing of ships, only the row interface.
- **C. The game may take over the whole panel.** Turned down for the same reason as A.

## 3. Still open

On [Which of today's Settings surprises the new contract keeps](https://github.com/factor5/nova-archive/issues/168): today's quirks (saved playtest values, Done from game over, Escape on pause, focus after Done, the hidden-Vibration row count, the `.gpanel::before` rule, reserved ids and defaults, the difficulty list written twice), what happens when a game's rows don't fit, whether one custom row may set more than one setting, and what a game's `frame.css` may restyle in the panel. Moving each game and the tests are still unspecified on the map.
