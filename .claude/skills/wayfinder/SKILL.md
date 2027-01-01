---
name: wayfinder
description: Plan a huge chunk of work (more than one agent session can hold) as a shared map of decision tickets on the repo's GitHub Issues, and resolve them one at a time until the way to the destination is clear.
---

A loose idea has arrived, too big for one agent session, and wrapped in fog: the way from here to the **destination** isn't visible yet. Wayfinding is about finding that way, not charging at the destination. This skill charts the way as a **shared map** on this repo's GitHub Issues, then works its **decision tickets** (questions whose resolution is a decision, not slices of a build to execute) one at a time until the route is clear.

The destination varies per effort, and naming it is the first act of charting: it shapes every ticket. In nova-archive it is usually a spec the author approves: a new game's decisions written into `games/<slug>/README.md`, a set of levels in `levels-spec.md`, or an app change written into the area README, ready for `/implement`. It can also be a decision to lock, or a change made in place (a data migration).

## Plan, don't do

Wayfinder is **planning** by default, which is the house rule "no code before decisions" at a larger scale: each ticket resolves a decision, and the map is done when the way is clear, with nothing left to decide before someone goes and builds it. The pull to just do the work is usually the signal you've reached the edge of the map and it's time to hand off to `/implement`. An effort can override this in its **Notes**, carrying execution into the map itself, but absent that, produce decisions, not deliverables. You never judge fun or feel: anything that hangs on how a game plays becomes a decision the author settles, often after a playtest.

## Where the map lives

The map is one issue labelled `wayfinder:map`; its tickets are its **sub-issues**. Every map and ticket also carries one **area label**: `game:<slug>` for a game, otherwise `app`, `engine`, `tests` or `data`. Blocking uses GitHub's native issue dependencies, so the issue page shows what is takeable. Every operation is a `gh api` REST command in [TRACKER.md](TRACKER.md) (`gh issue` and other porcelain fail in cloud sessions).

Issues need no branch, commit or version bump. Only the destination (and anything else committed, such as a prototype) goes through git.

Maps charted before 2026-12-19 live as markdown in `plans/<effort>/`; they are all finished and stay as the record. New maps are issues.

## Refer by name

Every map and ticket is an issue, so it has a **name**: its title. In everything the author reads (your messages, the map's Decisions so far), refer to it by that name as a link to the issue, never by a bare `#number`. A wall of `#42, #43, #44` is illegible; names read at a glance.

## The map

The map issue is the canonical artifact. It is an **index**, not a store: it lists the decisions made and points at the tickets that hold their detail. A decision lives in exactly one place, its ticket, so the map never restates it, only gists it and links. Open tickets are **not** listed: they are the map's open sub-issues, found by query.

```markdown
## Destination

<what reaching the end of this map looks like: the spec, decision, or change this effort is finding its way to, and the file it will land in. One or two lines; every session orients to it before choosing a ticket.>

## Notes

<area (app, data, a game); READMEs and skills every session should consult; standing preferences for this effort in the author's words>

## Decisions so far

<!-- the index: one line per closed ticket, enough to judge relevance, then open the link for the detail -->

- [<ticket title>](<issue url>): <one-line gist of the answer>

## Not yet specified

<!-- see "Fog of war": in-scope fog you can't ticket yet; graduates as the frontier advances -->

## Out of scope

<!-- see "Out of scope": work ruled beyond the destination; never graduates -->
```

## Tickets

Each ticket is a sub-issue of the map, sized to one agent session. Its title is the question as a name; its body:

```markdown
## Question

<the decision or investigation this ticket resolves>
```

- Its **type** is its `wayfinder:<type>` label, one of `research`, `prototype`, `grilling`, `task` (see [Ticket types](#ticket-types)). The body never states the type: read the label. `wayfinder:` labels and the area label are the only labels a map and its tickets carry.
- A session **claims** a ticket by assigning it to the account driving the map, first, before any work. An open, unassigned ticket is unclaimed.
- **Blocked by** is GitHub's native dependency. A ticket is **unblocked** when every ticket blocking it is closed.
- The **frontier** is every open, unblocked, unassigned sub-issue: the edge of the known. First in the map's order wins.

The answer is not part of the body: it is the closing comment (see [Work through the map](#work-through-the-map)). Assets made while resolving a ticket (a research branch, a prototype branch, a screenshot) are linked from the issue, not pasted in.

## Ticket types

Every ticket is either **HITL** (human in the loop, worked _with_ the author, who speaks for themselves) or **AFK**, driven by the agent alone. A HITL ticket only resolves through that live exchange; the agent never stands in for the author's side of it (a grilling agent that answers its own questions has broken this).

- **Research** (AFK): reading documentation, third-party APIs, the book's public synopsis, or the repo itself to surface a fact a decision waits on. Resolved by a sub-agent that calls the Skill tool with "research". A short finding goes straight into the answer comment; a long one goes on a pushed, never-merged `research/<slug>` branch from `origin/main` (no PR, so no bump or checks), linked from the answer. Use when knowledge outside the working directory is needed. This environment's network allows only some hosts; a finding that a source was unreachable is a valid answer.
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

When a ticket turns out to sit past the destination, comment why, close it as not planned, and leave one line in the map's **Out of scope** section: the gist plus why, linking the ticket. It stays out of **Decisions so far**, which records the route actually walked. Out-of-scope work never graduates; it returns only as a fresh effort with a new destination.

## Invocation

Two modes. **Pick the mode from the open maps, never from how the arguments read.** Before anything else, list the open maps ([TRACKER.md](TRACKER.md), "List maps") and match the arguments against them: an issue number or URL, or words that name a map's title (case, word order and punctuation aside; "long tour on Phaser." names "Long Tour on Phaser"). A match means **Work through the map**, and a second number names its ticket. Only when nothing matches is it a loose idea to **Chart the map**. When a match is unclear, ask the author which map they mean before any grilling. The surest call is `/wayfinder #<map>` or `/wayfinder #<map> #<ticket>`.

Either way, **never resolve more than one ticket per session**, except research tickets. The author may run unblocked tickets in parallel, so expect other sessions to edit the tracker too: re-read the map body right before you write it, and keep your edit to the lines your ticket owns.

### Chart the map

The author invokes with a loose idea that matches no open map.

1. **Name the destination.** Call the Skill tool twice, for "grilling" and "domain-modeling", to pin down what this map is finding its way to and the file it will land in. The destination fixes the scope, so it's settled first.
2. **Map the frontier.** Grill again, **breadth-first** this time: fan out across the whole space rather than deep on any one thread, surfacing the open decisions and the first steps takeable now. **If this surfaces no fog** (the way is already clear, the whole journey small enough for one session), you don't need a map: stop and suggest `/grill-me` then `/implement`.
3. **Create the map** (labels `wayfinder:map` and the area label): Destination and Notes filled in, Decisions so far empty, the fog sketched into **Not yet specified**. Create it as soon as the destination is named, so the author's answers never live only in the conversation.
4. **Create the tickets you can specify now** as sub-issues of the map, then wire blocking in a **second pass**, once every ticket has its id. Write cross-references in that pass too, with real numbers. Everything you can't yet specify stays in the fog.
5. **Fire the research sub-agents.** For each `research` ticket, start a sub-agent with a fresh context window that calls the Skill tool with "research" to resolve it in parallel; record the answers as in "Work through the map", step 4.
6. Stop: charting is one session's work; it hand-resolves nothing else.

### Work through the map

The author invokes with a map (its name, issue number or URL). A ticket is **optional**: without one, you pick the next decision, not the author.

1. Load the **map**: the low-res view, not every ticket body.
2. Choose the ticket. If the author named one, use it. Otherwise take the first frontier ticket; if none remain, ask the author how to turn **Not yet specified** into tickets. **Claim it** (assign it) before any work.
3. Resolve it as its `wayfinder:<type>` label says (see [Ticket types](#ticket-types)). **Zoom as needed**: open any related or closed ticket and its comments on demand; call the Skill tool for whichever skills the `## Notes` block names. If in doubt, call the Skill tool twice, for "grilling" and "domain-modeling".
4. Record the resolution: post the answer as a comment (dated, with the author's words where they gave reasons), close the issue, and add a one-line pointer under the map's `## Decisions so far`. Any option the author turned down "for later" goes into the game's postponed list (`POSTPONED.md`, or the **Postponed** table of its `IDEAS.md`; `games/README.md`, "Postponed ideas"), and so does any game item ruled **out of scope**; that file change is committed on a `docs-…` branch from `origin/main` and pushed (`tools/check.sh fast`), and the answer links the commit.
5. Add newly surfaced tickets (create, then wire blocking); graduate any fog the answer has made specifiable, removing each graduated patch from **Not yet specified**. If the answer shows a ticket sits beyond the destination, rule it out of scope rather than resolving it. If the decision invalidates other parts of the map, update those tickets or close them as not planned.
6. Stop (one ticket per session) and name the next frontier ticket.

### Reaching the destination

When the frontier and **Not yet specified** are both empty, the way is clear. In a final session, on a new branch from `origin/main`, write the destination: gather the decisions from the tickets into the target file (for a game, `games/<slug>/README.md` or `levels-spec.md`, as current-state reference text with the date, linking the map issue for the reasons) and commit it as `docs: <Game or area> <topic> decisions from the author's Q&A (wayfinder <map title>)`. Close the map once that commit is on `main`. The build then starts with `/implement` in its own PR.

If `main` has moved, rebase your own branch and push it as CLAUDE.md says ("Git and pull requests"). If a decision itself conflicts, or the push is refused, stop and ask the author.
