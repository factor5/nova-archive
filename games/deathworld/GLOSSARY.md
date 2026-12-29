# Deadly Zone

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
A **path** that stops. Creatures enter one only if something draws them in.

**Ford**:
The only kind of place where a **path** crosses water.
_Avoid_: Bridge

**Soft soil**:
Ground that burrowers travel under.
_Avoid_: Mud, sand

**Key**:
The list of pictures and names beside the map.
_Avoid_: Legend, menu
