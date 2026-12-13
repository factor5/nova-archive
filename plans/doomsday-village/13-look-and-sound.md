# Look, frame and sound

Type: grilling
Status: resolved
Blocked by: 10

## Question

What does the new game look and sound like? The decorative frame (`frame.css`), colours, how villagers and their states are drawn (bleak or graphic, and how deaths are shown), and the sounds. The source sets winter, a medieval village and "narrative presentation and atmosphere". Written fresh, without reusing the earlier frame.

Starting point from [The phone screen](10-phone-screen.md) (2026-12-13): the author approved the prototype's misty, dark, amber look (the sky following dawn, day, dusk and night, fire from dusk, crows, title-card transitions) and gave two reference pictures; this ticket builds on it rather than starting fresh.

## Answer

2026-12-13, over two rounds. The author accepted every recommendation ("yes all", twice). It builds on the look approved in [The phone screen](10-phone-screen.md); nothing is taken from the earlier frame. How it feels is settled at the phone playtest.

**Colours.** The prototype's colours are the game's colours: storm green-grey, cold fog, black trees. Amber is used only for light: lit windows, fire, "you" and the main button.

**The frame** (`frame.css`). Dark, weathered timber with iron corner brackets and a thin amber line inside. The engine's start, pause, game-over and Settings panels use the same dark slate as the HTML panel.

**Lettering.** System fonts only. A Georgia-style serif for headings, title cards and the score; the phone's own sans-serif for the panel's lists and buttons.

**Villagers on the map.** No figures except "you". Each place shows one small sign: a sickness mark on the door while anyone there is Sick or Critical, and a lit window while anyone there is alive. People are listed in the panel.
- **Quarantine**: a rope and a stake across the door, with the window still lit.
- **The Sick-house**: a single lantern glows while anyone is lying there; it is dark when the house is empty.

**Infection states in the panel.** Each state has a symbol and a word, never colour alone. Healthy: nothing. Exposure mark: a small open ring. Sick: an amber-brown dot. Critical: a deep red dot. Recovered: a pale ring. Dead: a small cross. Incubating is hidden, so it has no symbol.

**Deaths, restrained.** A body is a shrouded shape lying where the villager died until it is buried. After burial it becomes a grave mound in the churchyard. No wounds or symptoms are drawn on bodies or on the sick.

**Dilemma cards.** Shown in the dawn panel above the report, as a darker slate card with an amber edge and the choices as buttons. A low drone plays under the card; there is no vibration.

**Sound** (effects only, made in code; the volume and timing of each sound is tuning):
- Background sounds that play continuously: wind all the time, stronger at night; fire crackling from dusk; a caw from the crows now and then.
- Short sounds: soft footsteps in snow while walking; a muffled thud for each action done; a low knock when someone refuses; one bell toll for each death read out at dusk; a soft swell under each title card; the dilemma card's drone.

**Vibration.** One short pulse for each death read out at dusk, and nothing else.
