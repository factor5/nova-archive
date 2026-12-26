# Deadly Zone: how the game plays

What the game is like for the player: gameplay, mechanics, screen and controls. The rules' reasons are in [`README.md`](README.md); every number is in `sim/tuning.js`.

## The idea
You run the last city on a deadly planet. Creatures come out of the jungle in waves. Some come to attack, others are only passing. The planet secretly remembers what you kill without need, and it adapts to whatever weapon you use.

- **A run** is six waves, about 5 minutes.
- **You win** if anyone is alive after wave 6. **You lose** when nobody is left.
- **Score:** the people still alive, out of 100.

## The city
The city is a small square in the middle of the jungle, seen from above. It has four gates: top, right, bottom and left. Each has:
- a **wall** that takes damage
- one **order**
- one **light**

All gates start on Kill, with their lights on.

## The orders
Each gate has one order at a time. You can change it whenever you like, but during a wave a change takes about a second.

| Order | What it does | Cost |
|---|---|---|
| **Kill** | Shoots what comes to this gate, the nearest animal first. Cuts vines slowly, when no animal is in range | No power. Creatures grow armour |
| **Guard** | Never shoots. The wall takes 55–70% less damage, and attackers give up twice as fast | Free. Useless once the wall is broken |
| **Burn** | Burns everything close to this wall at once | The most power. Vines grow fireproof |
| **Siren** | Scares away every animal that hears it, whichever gate it is going to. Does nothing to vines | Power. Creatures go deaf |

**Power** is one supply for all four gates, full at the start of each wave. Only Burn and Siren use it, and only while they have something to work on. One gate can burn for about 17 seconds or sound its siren for about 20. When it runs out, both stop until the next wave.

## Lights
- **Lit gate:** its guns shoot twice as far, it shows creatures' moods, and it attracts swarms.
- **Dark gate:** its guns see little and moods are hidden. Swarms go to another lit gate.
- One light must always stay on. Lights use no power.

## The creatures

| Creature | Behaviour | Danger |
|---|---|---|
| **Swarm** | Small, in groups of five; goes to the nearest lit gate | Weak alone, dangerous in numbers |
| **Predator** | Follows the swarms | Tough, and damages walls quickly |
| **Vines** | Grow slowly from the jungle to a gate, faster if it shoots or burns | Steady damage; sirens don't work |

**Moods:** a small glowing ellipse below a creature shows its mood, but only in the light of a gate or the drone.
- **Red, beating:** it has come to attack.
- **Pale blue, steady:** it is passing by. It comes near, waits a little and leaves.

A pale creature turns red if you shoot or burn it, or if something is killed close to it. A pale predator also attacks when swarm animals are already attacking that wall.

Attackers give up after a while at a wall, so a wave ends even if you kill nothing.

## The drone
It circles the city and lights the ground below it, showing moods there. Tap the jungle to send it somewhere: it circles that place for about 9 seconds, then goes back to its round. It only shows things.

## When a wall breaks
Creatures enter the city, and up to four people at a time come out and fight them by themselves. Each one who dies is one person less, and another comes out. Creatures inside stay until they are killed or a siren drives them out.

## How the planet answers
**Anger (hidden).** It starts high. Killing pale creatures, or vines that haven't touched a wall, raises it. A wave without such kills lowers it. High anger brings more creatures, and more red ones. The only hints are the waves themselves and the jungle, which sounds louder and harsher.

**Adaptation (visible).** Guns bring armour, fire brings fireproof vines and sirens bring deafness. A trait about halves the effect of that weapon, reaches at most 60% of the creatures, and fades if you stop using the weapon. You can see it on the creatures and read it in the report.

## Between waves
- A short report says who was lost and what has adapted.
- Icons at the field's edge show which types come from which side, but not how many.
- Every wall gets half its damage back, and you can repair one fully.
- You set orders and lights, then tap **Start wave**.

After the last wave, or when the city falls, a final report shows the planet's anger wave by wave and your needless kills.

## Screen and controls
**Field (top):** the jungle, the city, an icon with each gate's order, and a thin meter by each wall.

**Panel (bottom):**
1. People, wave number and power bar
2. The chosen gate
3. Four large buttons: Kill, Guard, Burn, Siren
4. The light switch and Repair

With the phone on its side, the panel is on the right.

| Action | Touch or mouse | Keyboard |
|---|---|---|
| Choose a gate | Tap that side of the city | Arrows |
| Give an order | Order button | 1 to 4 |
| Switch the light | Light button | L |
| Repair | Repair button | R |
| Send the drone | Tap the jungle | D (to the chosen gate) |
| Start the wave | Start button | Enter |

## Three example waves
These come from simulated runs with the same order on all four gates.

**Wave 1, all on Kill.** Two groups of swarm animals, a predator and a vine come from both the bottom and the right, red and pale mixed. The guns start after 5 seconds and kill everything before any animal reaches a wall. Nobody dies, so it looks perfect. But 10 of the 24 kills were needless: the planet is angrier and armour starts to appear.

**Wave 2, after that.** 55 creatures come, nearly all red, from the top and the left. Both walls break within 26 seconds and two people die. With Guard in wave 1, only 36 would have come, half of them pale.

**Wave 1, all on Siren.** The sirens scare off 19 animals, but the power is gone after 16 seconds. A predator then reaches the right wall. Both attacked walls break and one person dies. Sirens don't stop the vines either.

**In short:** Kill is the only order that works on everything, needs no power and keeps working behind a broken wall. That's why the game pushes the player towards it.
