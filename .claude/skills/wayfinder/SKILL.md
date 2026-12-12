---
name: wayfinder
description: Plan a huge chunk of work (more than one agent session can hold) as a shared map of decision tickets kept as markdown files in plans/<effort>/, and resolve them one at a time until the way to the destination is clear.
disable-model-invocation: true
---

A loose idea has arrived, too big for one agent session, and wrapped in fog: the way from here to the **destination** isn't visible yet. Wayfinding is about finding that way, not charging at the destination. This skill charts the way as a **shared map** of markdown files in the repo, then works its **decision tickets** (questions whose resolution is a decision, not slices of a build to execute) one at a time until the route is clear.

The destination varies per effort, and naming it is the first act of charting: it shapes every ticket. In nova-archive it is usually a spec the author approves: a new game's decisions written into `games/<slug>/README.md`, a set of levels in `levels-spec.md`, or an app change written into the area README, ready for `/implement`. It can also be a decision to lock, or a change made in place (a data migration).

## Plan, don't do

Wayfinder is **planning** by default, which is the house rule "no code before decisions" at a larger scale: each ticket resolves a decision, and the map is done when the way is clear, with nothing left to decide before someone goes and builds it. The pull to just do the work is usually the signal you've reached the edge of the map and it's time to hand off to `/implement`. An effort can override this in its **Notes**, carrying execution into the map itself, but absent that, produce decisions, not deliverables. You never judge fun or feel: anything that hangs on how a game plays becomes a decision the author settles, often after a playtest.

## Where the map lives

Everything for one effort lives in `plans/<effort>/` (kebab-case, for example `plans/foundation-game/`). Markdown needs no version bump.

```
plans/<effort>/
  map.md                 the map
  01-<slug>.md           one file per ticket, numbered from 01, never reused
  02-<slug>.md
  research/<slug>.md     findings from research tickets
```

## Refer by name

Every map and ticket has a **name**: its title (the first `#` heading). In everything the author reads (your messages, the map's Decisions so far), refer to it by that name as a link to its file, never by a bare number or slug. A wall of `01, 02, 04` is illegible; names read at a glance.

## The map

`plans/<effort>/map.md` is the canonical artifact. It is an **index**, not a store: it lists the decisions made and points at the tickets that hold their detail. A decision lives in exactly one place, its ticket, so the map never restates it, only gists it and links. Open tickets are **not** listed: they are the open files in the folder.

```markdown
# <Effort name>

## Destination

<what reaching the end of this map looks like: the spec, decision, or change this effort is finding its way to, and the file it will land in. One or two lines; every session orients to it before choosing a ticket.>

## Notes

<area (app, data, a game); READMEs and skills every session should consult; standing preferences for this effort in the author's words>

## Decisions so far

<!-- the index: one line per resolved ticket, enough to judge relevance, then open the link for the detail -->

- [<ticket title>](01-<slug>.md): <one-line gist of the answer>

## Not yet specified

<!-- see "Fog of war": in-scope fog you can't ticket yet; graduates as the frontier advances -->

## Out of scope

<!-- see "Out of scope": work ruled beyond the destination; never graduates -->
```

## Tickets

Each ticket is a file `plans/<effort>/NN-<slug>.md`, sized to one agent session:

```markdown
# <Ticket title>

Type: grilling
Status: open
Blocked by: 01, 03

## Question

<the decision or investigation this ticket resolves>
```

- **Type** is one of `research`, `prototype`, `grilling`, `task` (see [Ticket types](#ticket-types)). The body never states the type: read the line.
- **Status** is `open`, `claimed (<branch>)`, `resolved` or `out of scope`.
- **Blocked by** lists the numbers of tickets that must be resolved first (omit the line if none). A ticket is **unblocked** when every ticket it lists is `resolved`.
- The **frontier** is every open, unblocked ticket that no session has claimed: the edge of the known. Lowest number first.

Assets made while resolving a ticket (research notes, a prototype branch, a screenshot) are linked from the ticket, not pasted in.

## Ticket types

Every ticket is either **HITL** (human in the loop, worked _with_ the author, who speaks for themselves) or **AFK**, driven by the agent alone. A HITL ticket only resolves through that live exchange; the agent never stands in for the author's side of it (a grilling agent that answers its own questions has broken this).

- **Research** (AFK): reading documentation, third-party APIs, the book's public synopsis, or the repo itself to surface a fact a decision waits on. Resolved by a sub-agent that calls the Skill tool with "research", writing to `plans/<effort>/research/<slug>.md`. Use when knowledge outside the working directory is needed. This environment's network allows only some hosts; a finding that a source was unreachable is a valid answer.
- **Prototype** (HITL): call the Skill tool with "prototype". Link the prototype and the author's verdict. Use when "how should it look" or "how should it behave" is the key question.
- **Grilling** (HITL): conversation. The default case. Always call the Skill tool twice, for "grilling" and "domain-modeling".
- **Task** (HITL or AFK): manual work that must happen before a _decision_ can be made: nothing to decide, prototype, or research, but the discussion is blocked until it's done (playing the current build on the phone, checking a service's free tier, measuring the data). The agent drives it alone where it can (AFK); otherwise it hands the author a precise checklist (HITL). Resolved when the work is done; the answer records what was done and any facts later tickets depend on (never a secret).

## Fog of war

The map is _deliberately_ incomplete: don't chart what you can't yet see. Beyond the live tickets lies the **fog of war**: decisions you can tell are coming but can't yet pin down, because they hang on questions still open. Resolving a ticket clears the fog ahead of it, graduating whatever's now specifiable into fresh tickets, until the way to the destination is clear and no tickets remain.

The map's **Not yet specified** section is where that dim view is written down: the suspected question, the area to revisit later. Everything here is in scope, just not sharp enough to ticket.

**Fog or ticket?** The test is whether you can state the question precisely now, _not_ whether you can answer it now.

- **Ticket when** the question is already sharp, even if it's blocked.
- **Not yet specified when** you can't yet phrase it that sharply. Don't pre-slice the fog into ticket-sized pieces: one patch may graduate into several tickets, or none.

**Not yet specified** excludes what's already decided, what's already a live ticket, and what's out of scope.

## Out of scope

The destination fixes the scope, so work beyond it is **out of scope**: it isn't fog. The scope rule in `games/README.md` 9.3 (nothing beyond a game's core loop until the author has played it twice) puts menus, levels, story screens and achievements here for any game not yet played twice.

When a ticket turns out to sit past the destination, set its `Status: out of scope` and leave one line in the map's **Out of scope** section: the gist plus why, linking the ticket. It stays out of **Decisions so far**, which records the route actually walked. Out-of-scope work never graduates; it returns only as a fresh effort with a new destination.

## Git: one session, one branch, one ticket

Follow CLAUDE.md: every session starts on a new branch from the latest `origin/main` (`/new-task`), commits in house style, runs `tools/check.sh fast` (these are docs-only changes), and pushes; a PR is opened only when the author asks. Because sessions start from `main`, a claim is visible to other sessions through the branch name:

- Name a ticket session's branch `wayfinder-<effort>-<NN>-<slug>`. Before choosing a ticket, `git fetch origin` and treat any ticket with such a remote branch as claimed.
- Commit subjects: `docs: <Effort> map charted (<destination in a few words>)`, `docs: <Effort> <ticket title> resolved (<one-line gist>)`.

## Invocation

Two modes. Either way, **never resolve more than one ticket per session**, except research tickets.

### Chart the map

The author invokes with a loose idea.

1. **Name the destination.** Call the Skill tool twice, for "grilling" and "domain-modeling", to pin down what this map is finding its way to and the file it will land in. The destination fixes the scope, so it's settled first.
2. **Map the frontier.** Grill again, **breadth-first** this time: fan out across the whole space rather than deep on any one thread, surfacing the open decisions and the first steps takeable now. **If this surfaces no fog** (the way is already clear, the whole journey small enough for one session), you don't need a map: stop and suggest `/grill-me` then `/implement`.
3. **Create the map** (`plans/<effort>/map.md`): Destination and Notes filled in, Decisions so far empty, the fog sketched into **Not yet specified**.
4. **Create the tickets you can specify now**, then fill in the `Blocked by` lines in a **second pass**, once every ticket has its number. Everything you can't yet specify stays in the fog.
5. **Fire the research sub-agents.** For each `research` ticket, start a sub-agent with a fresh context window that calls the Skill tool with "research" to resolve it in parallel; each writes its findings to `plans/<effort>/research/<slug>.md`, and you record the answers as in "Work through the map", step 4.
6. Commit (`docs: <Effort> map charted …`), push, and stop: charting is one session's work; it hand-resolves nothing else.

### Work through the map

The author invokes with an effort (its name or `plans/<effort>/`). A ticket is **optional**: without one, you pick the next decision, not the author.

1. Load the **map**: the low-res view, not every ticket body.
2. Choose the ticket. If the author named one, use it. Otherwise take the first frontier ticket. **Claim it** before any work: create the branch `wayfinder-<effort>-<NN>-<slug>` from `origin/main`, set `Status: claimed (<branch>)`, commit and push.
3. Resolve it as its `Type:` line says (see [Ticket types](#ticket-types)). **Zoom as needed**: open any related or resolved ticket on demand; call the Skill tool for whichever skills the `## Notes` block names. If in doubt, call the Skill tool twice, for "grilling" and "domain-modeling".
4. Record the resolution: append the answer under an `## Answer` heading in the ticket (dated, with the author's words where they gave reasons), set `Status: resolved`, and add a one-line pointer under the map's `## Decisions so far`. Any option the author turned down "for later" goes into the game's `POSTPONED.md` in the same commit (`games/README.md`, "Postponed ideas"), and so does any game item ruled **out of scope**.
5. Add newly surfaced tickets (create, then fill in `Blocked by`); graduate any fog the answer has made specifiable, removing each graduated patch from **Not yet specified**. If the answer shows a ticket sits beyond the destination, rule it out of scope rather than resolving it. If the decision invalidates other parts of the map, update those tickets or mark them out of scope.
6. Commit (`docs: <Effort> <ticket title> resolved …`), run `tools/check.sh fast`, and push.

### Reaching the destination

When no open tickets remain and **Not yet specified** is empty, the way is clear. In a final session, write the destination: gather the decisions from the tickets into the target file (for a game, `games/<slug>/README.md` or `levels-spec.md`, as current-state reference text with the date) and commit it as `docs: <Game or area> <topic> decisions from the author's Q&A (wayfinder <effort>)`. The `plans/<effort>/` folder stays as the record of why. The build then starts with `/implement` in its own PR.

The author may run unblocked tickets in parallel, so expect other sessions on other branches, each touching `map.md`. Keep map edits to the lines your ticket owns so rebase merges stay clean; if a push is rejected or a conflict appears, stop and ask the author (CLAUDE.md: never force-push, never a merge commit).
