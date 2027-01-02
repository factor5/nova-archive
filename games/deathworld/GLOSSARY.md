# Wildward

The language of the Deathworld game: a town protected by steering wild creatures. Words for what is not built yet are in the spec (`README.md`) and come here with their build step.

## Language

**Town**:
The place with people that the player protects. It has a wall and two **gates**.
_Avoid_: City, base

**Gate**:
An opening in the **town**'s wall where a **path** ends. Creatures get in only through a broken one.
_Avoid_: Door, entrance

**Path**:
What creatures walk on, from one **junction** or end to the next.
_Avoid_: Road, lane, edge

**Junction**:
A place where three or more **paths** meet and a creature chooses again.
_Avoid_: Node, crossroads

**Way in**, **way out**:
Where creatures enter the map at its edge, and where they leave it. The spec and the code also say entry and exit.
_Avoid_: Spawn, goal

**Dead end**:
A **path** that stops. Creatures enter one only if something draws them in, such as a **light** that stands there. Its **mouth** is where its path begins.

**Bridge**:
The only kind of place where a **path** crosses water. The code says ford.
_Avoid_: Ford, crossing

**Soft soil**:
Ground that **Burrowers** dig under. It runs under one **gate**.
_Avoid_: Mud, sand

**Grazers**, **herd**:
Animals that want meadows. A herd moves as one and counts as one creature.
_Avoid_: Prey (only for what a **Hunter** follows), cattle

**Hunter**:
An animal that wants Grazers and, with none to follow, the **town**.
_Avoid_: Predator, enemy

**Guardian**:
A horned animal with plates that lives on the map and is no part of a **wave**. It chases off the first Hunter that comes into its **place**, and is hurt by that.
_Avoid_: Bull, boss

**Place** (of the Guardian):
The marked circle that it defends. The spec also says territory; the code says lair.
_Avoid_: Nest, zone

**Growl**:
The Guardian's warning that a **light** reaches its place.
_Avoid_: Roar

**Enraged**:
The Guardian after too much light or a siren's blast: for a while it goes for the nearest animal or **gate**.
_Avoid_: Furious (that is the planet), angry

**Burrower**:
A great worm that digs along the **soft soil** and weakens the **gate** above it. On the map it is a mound of earth; only at the gate its head comes out.
_Avoid_: Worm (only to describe its look), digger

**Giant**:
The oldest animal of the valley, a walking hill with a forest on its back. It comes in wave 12, nothing stops it, and it only wants to get past.
_Avoid_: Boss, turtle, monster

**Turn**:
The moment in wave 12 when a **gate** has broken and the player can put the weapons down.
_Avoid_: Surrender, giving up

**Weapons**:
All that the **town** uses against the animals: the tools, turrets and electric gates. Only used for the turn.

**Calm wave**:
What runs out from the **town** at the turn. Each animal that it reaches stops, is no longer angry, and leaves.
_Avoid_: Blue wave, shock wave

**Dark ending**:
What comes when the player does not take the turn: the last people leave in the ship. It always leads back to that moment.
_Avoid_: Game over, defeat

**Hurt**, **aside**:
After a fight the Guardian is hurt; the next Hunter then drives it aside, off the path, until the wave ends. One wave without a fight heals it.
_Avoid_: Wounded, beaten

**Mood**:
How upset a creature is: calm or alarmed, and for the Guardian also **enraged**. From wave 10 the map shows fear and **anger** apart, and a Hunter that only hunts as calm.
_Avoid_: State

**Red wave**:
What runs out from a **siren** at each blast, and from a turret and an electric gate when they fire, from wave 10 on. It makes the creatures that it reaches **angry**.
_Avoid_: Shock wave, sound

**Angry**:
A creature that a **red wave** has reached, for a while: it does more harm at a **gate**. Not the same as alarmed, nor **enraged**, which is only the Guardian.
_Avoid_: Furious, mad

**Mood of the planet**:
How the frame's plant and animal look: peaceful, wary or furious. It follows the waves and the **harm**, not any one creature.

**Goal**:
The one thing a creature is heading for now, shown by a thin line.
_Avoid_: Target, destination

**Patience**:
How long a creature stays on the map before it goes for a **way out**.
_Avoid_: Timer, lifetime

**Light**:
A tool that stands at a **junction** or in a **dead end**. Grazers that see it come to it while it is on.
_Avoid_: Lamp, beacon

**Siren**:
A tool that stands at a **junction**; there are two from wave 8, Siren and Siren 2. Each blast (one sounding; three a wave, more by an **offer**) makes Grazers panic and run and Hunters back off for a moment.
_Avoid_: Horn (only the settlers call it that, in the offer "A second horn"), alarm

**Barricade**:
A tool that stands on a **bridge** or at the mouth of a **dead end**. Once a wave it can be closed: for a while nothing passes, and creatures that come to it look for another way. Used, it comes back two waves later.
_Avoid_: Wall, barrier, gate

**Trap**:
A tool that stands at a **junction** and closes by itself on the first creature that steps in: a Hunter, the Guardian, or one Grazer of a herd. It holds it until the **wave** is over. Used, it comes back two waves later.
_Avoid_: Cage, snare

**Cries**:
What a Grazer in the **trap** sounds like. Hunters that hear them and see no herd come and sniff at the trap for a while.
_Avoid_: Bait, lure

**Reach**:
How far a **light** is seen, or a **siren** or the **cries** are heard.
_Avoid_: Range, radius

**Wave**:
The creatures that come in between a preview (what is coming) and a report (what happened), in one or more **groups**. Three make a **chapter**.
_Avoid_: Level, round

**Group**:
Creatures of a **wave** that come in together. At a way in, those after the first have a row of their own, paler until their turn.
_Avoid_: Squad, reinforcement

**People**:
Who lives in the **town**. Those left at the end are the score.
_Avoid_: Lives, health

**Key**:
The list of pictures and names that opens over the map.
_Avoid_: Legend, menu

**Chapter**:
Three waves that belong together in the story. The game is saved after each chapter.
_Avoid_: Level, stage, act

**Diary**:
What a settler writes, and how the story is told: a page on the start screen, before each **wave** and at the end of each **chapter**.
_Avoid_: Log, journal

**Sam Strong**:
The newcomer, who arrives in the **diary** before wave 7 and grew up with herds. He understands animals from how they walk and call, and reads no minds. From then on he stands beside a **gate** and says one sentence after each **wave**. Sam is short for Samuel, and he is a man (the author, 2027-01-01); the diary calls him "Sam" after the first page.
_Avoid_: The stranger, the herder, hero

**Hint**:
A short explanation of what is new in a wave, behind a button on the **diary**'s page. (The line under the map that says what the wave after brings is also called a hint, in `scenes/text.js` and older sections.)
_Avoid_: Tutorial, tip

**Offer**:
Two things of which the settlers build one, before a **wave**.
_Avoid_: Upgrade, perk, shop

**Harm**:
What a strong **offer** does to the valley, marked with a dark leaf. It makes the land darker and brings more Hunters.
_Avoid_: Anger, corruption, pollution

**Turret**:
A gun at a **town** gate that shoots what damages that gate. The settlers in the **diary** call it a gun.
_Avoid_: Cannon, tower

**Electric gate**:
A **town** gate that gives a shock to what attacks it, and then has to charge.
_Avoid_: Shock gate, trap
