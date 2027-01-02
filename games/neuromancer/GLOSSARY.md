# Icebreaker

The player-facing language of the Neuromancer game: wiring a line through ICE to a data core before the poison wins.

## Language

### The run

**Run**:
One game from the first **grid** until the **poison** or **black ICE** ends it; the score is the number of **cores** cracked.
_Avoid_: Session, level

**Grid**:
One square puzzle of **tiles**, with an **entry point** and a **core**.
_Avoid_: Level, stage; board (that is the whole look, below)

**Poison**:
The run's one clock, in the hacker's blood; every cracked **core** buys more time.
_Avoid_: Timer, health

**Grid card**:
The break between two **grids**, with the clock stopped: the time gained, a line of story and anything new on the next **grid**.
_Avoid_: Level screen, popup

### The grid

**Tile**:
One cell with a piece of line on it that a tap turns a quarter turn (a **crossing tile** never turns).
_Avoid_: Block, node

**Entry point**:
Where the line enters the **grid**, on its left edge.
_Avoid_: Start, source

**Core**:
The data core at the right edge that the line must reach; reaching it cracks the core and clears the **grid**. Where there are **two cores**, one alone does neither.
_Avoid_: Goal, exit

**Live**:
Said only of the line: joined to the **entry point**. The whole line "goes live" when it reaches the **core**.
_Avoid_: Live for **black ICE** (say **armed**)

### The look

**Board**:
One of the ten looks of the whole game, such as Network or Foundry: its tiles, line, **ICE**, background, frame and effects, and its one **special rule**. The default is Network. (The code still says theme.)
_Avoid_: Theme, skin, style; board for a **grid**

**Special rule**:
What one **board** adds to the rules every board shares, such as Foundry's **linked tiles**.
_Avoid_: Power, mode

**Linked tiles**:
Two **tiles** with the same number that turn together; while one of them is locked, neither turns. Foundry's **special rule**.
_Avoid_: Paired, twin tiles

**One-way tile**:
A **tile** with an arrow that the line can only follow; against it the line stops. The arrow turns with its tile. Neon city's **special rule**.
_Avoid_: Diode, valve

**Dark tile**:
A **tile** under a shutter that hides which way its line goes. It opens when the line comes beside it, or when it is turned, and stays open. Black glass's **special rule**.
_Avoid_: Closed, hidden, blind tile

**Crossing tile**:
A **tile** with two lanes, one over the other on a bridge, that never join: the line runs straight on, and can use both. It is screwed down, so it never turns, locks or freezes. Network's **special rule**.
_Avoid_: Bridge (only the part that carries the upper lane), hub, junction

**Brittle tile**, **set**:
A **tile** that can be turned three times, with a **spike** for every turn left; then it is set, like stone, and only a hold that costs an **icebreaker** or 15 seconds frees it. Biomech's **special rule**.
_Avoid_: Stuck, frozen, **locked** (that is **ICE**)

**Two cores**:
A **grid** with two **cores** on its right edge; the line must split and reach both at once. Cracking them counts as one. Synapse's **special rule**.
_Avoid_: Brains (only how Synapse draws them), double core

### ICE

**ICE**:
The defences of a **grid**: locked ICE, black ICE and **frost**.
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

**Frost**:
It grows from a **locked** tile onto one beside it and locks that **tile** too after a few seconds, unless the tile is turned (**shaken off**) or the lock it comes from is broken. In each **board**'s own material.
_Avoid_: Creeping ICE (its name until 2027), spreading ICE

**Lock in the way**:
**Locked ICE** on the built-in route that stands the wrong way round, so it has to be broken or gone round.
_Avoid_: Blocker, wall

**Shard**:
A thing out of the **board**'s own world (a chip, a fuse, a pearl) on a **tile** off the short route; a line that runs through it as the **core** cracks wins an **icebreaker**.
_Avoid_: Coin, gem, pickup

**Icebreaker**:
A charge spent by pressing and holding a locked or **set** **tile**, or bought there with 15 seconds of **poison**; also the game's title.
_Avoid_: Key, bomb, virus
