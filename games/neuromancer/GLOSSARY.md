# Icebreaker

The player-facing language of the Neuromancer game: wiring a line through ICE to a data core before the poison wins.

## Language

### The run

**Run**:
One game from the first **grid** until the **poison** or **black ICE** ends it; the score is the number of **cores** cracked.
_Avoid_: Session, level

**Grid**:
One square puzzle of **tiles**, with an **entry point** and a **core**.
_Avoid_: Level, board, stage

**Poison**:
The run's one clock, in the hacker's blood; every cracked **core** buys more time.
_Avoid_: Timer, health

**Grid card**:
The break between two **grids**, with the clock stopped: the time gained, a line of story and any new **ICE**.
_Avoid_: Level screen, popup

### The grid

**Tile**:
One cell with a piece of line on it that a tap turns a quarter turn.
_Avoid_: Block, node

**Entry point**:
Where the line enters the **grid**, on its left edge.
_Avoid_: Start, source

**Core**:
The data core at the right edge that the line must reach; reaching it cracks the core and clears the **grid**.
_Avoid_: Goal, exit

**Live**:
Said only of the line: joined to the **entry point**. The whole line "goes live" when it reaches the **core**.
_Avoid_: Live for **black ICE** (say **armed**)

### The look

### The look

**Theme**:
How the whole game looks: its tiles, line, **ICE**, background, frame and effects. It never changes the rules. The first is Foundry.
_Avoid_: Skin, style

### ICE

**ICE**:
The defences of a **grid**: locked, black and creeping.
_Avoid_: Enemies, traps

**Locked ICE**:
A **tile** that cannot be turned until an **icebreaker** dissolves the lock.
_Avoid_: Frozen tile

**Black ICE**:
A deadly cell: once it is **armed**, a **live** line that touches it ends the **run**.
_Avoid_: Mine, bomb

**Arming**, **armed**:
**Black ICE** pulses while arming, at the start of a **grid**, and is harmless; armed, it kills. (One tip in the game still says "about to go live".)
_Avoid_: Live, active

**Creeping ICE**:
ICE that locks one more **tile** every few seconds, never one the built-in solution needs.
_Avoid_: Spreading ICE

**Icebreaker**:
A charge spent by pressing and holding a locked **tile**; also the game's title.
_Avoid_: Key, bomb, virus

### The look

**Theme**:
One complete look of the game (tiles, line, ICE, background, frame), chosen in Settings; it never changes a rule.
_Avoid_: Skin, style, look (and not the app's own colour themes)
