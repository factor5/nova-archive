# Doomsday village redesign

## Destination

A fresh spec for the third Doomsday Book game, approved by the author: a turn-based survival strategy game in which a stranded historian spends scarce time, food, medicine, manpower and cooperation on a plague village, deciding who to save and who to sacrifice. It lands in `games/doomsday-book/README.md` (slug unchanged), written from scratch, ready for `/implement`.

## Notes

- Area: one game, `games/doomsday-book/`. Read `games/README.md` (5 content and copyright, 9.1 tests, 9.3 scope rule), `games/engine/README.md`, and [the author's source design](source-design.md). The source is input, not decisions.
- Skills for grilling tickets: "grilling" and "domain-modeling". Terms settled here go in `games/doomsday-book/GLOSSARY.md` once the first is resolved.
- Standing decisions from charting (author, 2026-12-12):
  - **Clean slate.** "Everything about the previous 2 versions should be removed. This is entirely new one and i dont want to mix with some old stuff." The new README has no history of the earlier designs; their code, tests, frame and sounds are removed in the build PR. Retired scenario ids are not reused.
  - **Playtest rounds 1 and 2** went to the two earlier designs; the author chose to start again rather than stop (stop rule, `games/README.md` 2). This is recorded here and in git only; the new README's playtest log starts empty.
  - **Scale: the source's Prototype 1** (8 days, 24 villagers, 10 locations, 5 named villagers). The 2 to 5 minute run length is "just recommendation and not mandatory rule, so stick to this plan and lets see how it goes".
  - **First build: the core loop plus about two dilemmas.** Endings, acts and the journal wait for the scope rule (9.3).
  - **Phone first**, portrait and landscape, touch only.
  - **No names from the novel**: villagers are invented people or roles (5).
  - **Title: *The Weight of the Living*** (see [Title](14-title.md)).
  - **Phaser 4 replaces KAPLAY for this game** (author, 2026-12-12); the other three games stay on KAPLAY for now. Recorded in [ADR 0001](../../docs/adr/0001-phaser-and-three-layers.md).
  - **Three layers**: game presentation (Phaser: rendering, animation, input, cameras, audio), game domain and simulation (rules, entities, turns; no Phaser), game infrastructure (save and load, settings, persistence, platform services). In the author's words: "your game simulation can be tested independently of Phaser. You could even replace the rendering engine later without rewriting the game rules." The simulation lives in `games/doomsday-book/sim/`, the scenes in `games/doomsday-book/scenes/`, and a repo check keeps Phaser out of `sim/`.
  - **Simulation tests run in Node** (`node --test`, no new dependencies), on rules and logic, never tuning values.
  - **The engine size limit** (~250 KB, `games/README.md` 4.1) is raised for Phaser: it loads only when the game opens and the service worker caches it. The README text changes with the build.
- **Postponed ideas are never lost** (author, 2026-12-12): every option turned down "for later" goes into [the game's postponed list](../../games/doomsday-book/POSTPONED.md) in the same commit, with where it came from, why it waits and its return trigger. When a trigger comes, the agent lists the idea and the author chooses: "returning to them will be my choise". Two follow-up PRs make this a habit: `/playtest-notes` reads the list at every playtest, and `/wayfinder` and `/grill-me` write to it.
- You never judge fun or feel: anything that hangs on play is settled by the author's playtest on the phone.

## Decisions so far

<!-- the index: one line per resolved ticket, enough to judge relevance, then open the link for the detail -->

- [The village](01-the-village.md): 10 locations (7 working places, 3 cottage clusters) on a near/far road graph around the Well; 8 households of 24; named villagers Father Osric, Hugh, Joan, Walter, Edwin; one tie (Edwin's wife is Joan's sister); starting sickness left to run variety
- [The villager model](02-villager-model.md): a villager is an infection state, a household, and adult or child; hunger per household; no fatigue; the 19 shown as household counts; five roles that stop with symptoms, no takeover; grief costs a named villager a day's work
- [The plague model](03-plague-model.md): six states (Exposed is a clue mark); no dice: exposure against a hidden seeded threshold, fading without contact; tending decides Sick and Critical by rule; five routes; dawn report hides incubation, Examine catches its last day
- [What varies between runs](04-run-variety.md): fixed map and rules (from the source); the seed sets a hidden start: one visible Sick (never named) and 1 or 2 hidden Incubating in other households; household make-up fixed; nothing else seeded; a fresh hidden seed each run
- [Time, actions and delegation](05-time-and-actions.md): pillar "change plans at any moment, never get back spent time"; dawn planning (work orders, up to 3 pins) then one action at a time; 8 hours, near road ½ h, far 1 h; six actions; Sick-house and quarantine rules; 2 work orders (Bury, Carry food) changeable until End day; Mass on day 7; fixed dusk order
- [Resources and cooperation](06-resources-and-cooperation.md): food (rations from the Manor granary, fetched daily unless quarantined; half rations without Joan), medicine (1 per Tend, no refill) and village cooperation 0–10; manpower is able hands; hunger Fed/Hungry/Starving acts through the plague; hidden willingness per household decides refusals, known at once
- [Village resilience](07-village-resilience.md): no resilience number, only its visible parts; Edwin buries 2 a dusk, bodies stay where they died; a body left unburied past a dusk costs 1 cooperation per dusk; at cooperation 1 or less the least willing unnamed, unquarantined household flees (a fate of its own); no fear stat; full dusk order
- [The two dilemmas](08-two-dilemmas.md): cards at dawn, each at most once and only on its condition; The last bread (granary short: equal, sick first or workers first, for the rest of the run) and The steward's chest (medicine out: ask Hugh, take it for −3 cooperation, or leave it); effects shown in words and numbers; broken promises still wait
- [End of a run](09-end-of-run.md): the net opens after day 8's dusk; ends early only when the village is empty; score is the living (Sick and Critical count), 0 to 24; fled and whole households shown, not scored; a reckoning scene before the engine screen
- [Engine fit](11-engine-fit.md): the engine fits canvas games with little text; a panel-heavy screen needs all-canvas lists, game DOM panels or an engine DOM layer, chosen in the phone-screen prototype; superseded by the author's choice of Phaser 4
- [Title](14-title.md): *The Weight of the Living*
- [Phaser inside the engine](15-phaser-in-the-engine.md): the engine owns one Phaser instance per a `renderer` field, restarts scenes on Play again, keeps its own sound and the 360-unit rule; no HTML elements; a custom build would be 225 KB gzipped against 409 KB
- [The three layers](16-three-layers.md): pure `step(state, action) → {state, events}` on plain seeded data in `sim/`; Phaser scenes only draw state, play events and send actions; `game.js` glues; engine creates Phaser and passes it to `start`; official build; Node tests in check.sh
- [The phone screen](10-phone-screen.md): layout A (map on top, panel below; side by side in landscape); the panel and order picker are HTML over the Phaser map; lists may scroll; the reckoning as prototyped; a misty, dark, amber look where the sky follows dawn, day, dusk and night, with fire, crows and title-card transitions; dusk is a screen of its own
- [Plot moments and in-game text](12-plot-and-text.md): genre "Turn-based survival strategy"; five plot moments (the run starts at the plague's arrival); player text says "you"; intro, three how-to-play lines, blurb; end reasons "The net opens" and "The village is empty", one tip each; dusk and title-card words; no other story text
- [Look, frame and sound](13-look-and-sound.md): prototype colours with amber only for light; timber-and-iron frame, slate panels; serif headings, sans-serif lists; map shows signs per place (sickness mark, lit window, quarantine rope, Sick-house lantern), not figures; states as symbol plus word; shrouded bodies, then grave mounds; dilemma card in the dawn panel; wind, fire, crows, footsteps, a bell per death; vibration only for deaths
- [The historian's own limits](17-historians-limits.md): no personal cost in the first build; always 8 hours a day; outside the economy (no rations, hunger or household); long days, witnessed grief and her eating postponed
- [The HTML panel layer](18-html-panel-layer.md): an engine-owned `layer` between the canvas and the engine panel, shown only in play; the game's CSS lays out map area and panel, Phaser fits the map area; `scenes/panel.js` with words from `text.js`; no check changes; buttons carry their action as data attributes for tests
- [Tests for the first build](19-tests-for-the-first-build.md): Node tests per rule area plus seed invariants, numbers only from `tuning.js`, every word in `text.js`; seven browser scenarios from GM-101 (one with motion on, one map tap) plus a manual playtest; start states built by replaying the real sim; GM-93–100 retired
- [Balance simulation](20-balance-simulation.md): yes, its own PR after the core build, run before the first playtest; five simple strategies times dilemma answers; a text report only (scores, end reasons, flights, worst seeds, two warning signs); `games/doomsday-book/tools/balance.mjs`, outside check.sh and the served game; never edits tuning
- [Save and resume](21-save-and-resume.md): no saving in the first build; leaving mid-run ends the run at once, as in the other games; save and resume postponed to the next playtest

## Not yet specified

## Out of scope

<!-- work ruled beyond the destination; never graduates -->
<!-- each game item here is also in games/doomsday-book/POSTPONED.md with its return trigger -->
- Ending shapes (the survivors, the caretaker, the witness, …), the three-act campaign structure, and the journal / Book of the Dead: wait until the core loop has been played twice (9.3); return as a fresh effort.
- Moving Dune, Forever War and Neuromancer to Phaser: a separate effort, if the author wants it after this game.
- Procedural villages, dialogue trees, skill trees, multiple playable characters, crafting, complex random events (source 12, postponed by the author's own doc).
