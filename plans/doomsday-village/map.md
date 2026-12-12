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
  - **Title later** (its own ticket).
- You never judge fun or feel: anything that hangs on play is settled by the author's playtest on the phone.

## Decisions so far

<!-- the index: one line per resolved ticket, enough to judge relevance, then open the link for the detail -->

- [Engine fit](11-engine-fit.md): the engine fits canvas games with little text; a panel-heavy screen needs all-canvas lists, game DOM panels or an engine DOM layer, chosen in the phone-screen prototype

## Not yet specified

- **Balance simulation.** The source suggests automated runs to find dominant strategies. Whether, when and how (a throwaway script, never a test pinning tuning) becomes clear once the rules exist (after the plague, action, resource and resilience tickets).
- **The historian's own limits.** Fatigue or personal cost for the protagonist (source 11, "personal cost"): whether it belongs in the core loop or waits, once the time budget is settled.
- **Save and resume.** An 8-day run may be longer than one sitting; whether a run must survive closing the game depends on how long a day turns out to be.
- **Tests for the new game.** Which wiring and logic scenarios the build needs (9.1), once the state model and screen are known.

## Out of scope

<!-- work ruled beyond the destination; never graduates -->
- Ending shapes (the survivors, the caretaker, the witness, …), the three-act campaign structure, and the journal / Book of the Dead: wait until the core loop has been played twice (9.3); return as a fresh effort.
- Procedural villages, dialogue trees, skill trees, multiple playable characters, crafting, complex random events (source 12, postponed by the author's own doc).
