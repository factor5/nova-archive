/* Spice Run: look, input and sound values (README 12.2), in world units and seconds (joystick and buttons in CSS pixels). The rule
   values and the difficulty table D are in sim/tuning.js. Changed after playtests; current values and their history are in README.md
   (Tuning, Playtest log). Not covered by automated tests on purpose. */
export const C={
  nightFade:1.5, nightFaint:0.55,   // night falls over 1.5 s at the start of a level; at night the sand round the worm, its bow wave and its mouth are drawn 55% fainter
  // the light and the sand (README 10.7), first guesses from the author's prototype: how far into night's fade (through dusk) it
  // counts as dark; the wind's strength when calm (it follows the storm's gale up to 1) and how far it leans sideways as it blows
  // down the field; how fast the ripples drift (units per second, calm, and more at full wind); the sand texture's pixels per unit
  // at most, how strongly the swells are lit and shaded, how much darker it is at the edges and over how many units, the grain's
  // strength, the ripples' strength, and how many details (from, to; a few more deeper in)
  duskDark:0.45, windCalm:0.25, windLean:0.45, driftCalm:4, driftWind:10,
  sandRes:2, sandRelief:2, sandEdge:0.2, sandEdgeIn:70, sandGrain:0.22, sandRipples:0.12, sandDetails:[6, 9],
  // light on things (README 10.7, build 2), first guesses from the prototype: every shadow at night against the day's, its length,
  // its blur and how much fainter; the moonlight on the crests (from how lit a slope is, the share that catches it, and how strong),
  // how many glints on the night sand and how bright; a rock's shadow (its length as a share of its radius by day and at night,
  // how dark by day), its blur (a share of its radius), and how strong its moonlit rim is
  shadowNight:0.42, shadowSoft:1.6, shadowFaint:0.33, moonCrest:0.68, moonCrestA:0.16, glints:40, glintA:0.75,
  rockShadow:0.75, rockShadowNight:0.14, rockShadowA:0.2, rockBlur:0.18, rockRim:0.75,
  waveEvery:1.6, waveShow:0.5,   // under the sand it is invisible but for a hump of sand above its head, every 1.6 s for 0.5 s (playtest Levels 5)
  patchFade:3,        // a rich patch's pieces fade out over their last 3 s
  // spice (README 10.9), first guesses from the prototype: seconds between a piece's glints (from, to) and how long one lasts; how long a
  // piece takes to show as it appears, and its puff; the sparkle where one was picked up (the flask and the device too), how many grains fly to the counter (a
  // piece, a rich piece) and how long they take (from, to); the spice blow; how long a patch's stain takes to go once it is empty;
  // the counter's pulse as one is left to gather
  spiceGlintEvery:[3, 7.5], spiceGlintLast:0.55, spiceGrow:0.35, spicePuffLast:0.65, sparkLast:0.4, flyGrains:[4, 6], flyLast:[0.4, 0.62],
  blowLast:1.1, stainOut:0.5, leftPulse:0.4,
  // the flask, the water and the device (README 10.14), first guesses from the prototype, in seconds: between the glints of what lies there
  // (from, to) and how long one lasts; a ring spreading over the device's rock; the sand thrown up by a thump or a pickup (from, to);
  // pouring until the puddle is whole; between the puddle's ripples (from, to), how much longer once it is nearly dry, and how long one
  // lasts; the damp patch fading; a thump's ring running out; the last stretch in which the thumps look weaker; the stake sinking out
  // of sight, and its dent staying and fading
  itemGlintEvery:[3, 7.5], itemGlintLast:0.55, rockRing:2.2, sandPuff:[0.4, 0.65], pourLast:0.5, rippleEvery:[0.7, 1.4], rippleDry:3.5, rippleLast:1.3,
  dampOut:0.8, thumpLast:0.95, weakFor:2.2, sinkLast:0.6, dentStay:0.8, dentFade:2,
  nearSpray:0.5,      // seconds the spray of sand at the worm's head lasts after a near miss
  visionDot:9,        // units between the dots of a vision's route
  // the worm's look (README 10.6), first guesses from the prototype: its body's segments, the units between them along its trail and
  // the tail's thickness (a share of the head's); units between the trail's points; the crater's
  // life and how long it takes to open; how long the head takes to rise out of it and sand pours off the back; how fast the body
  // slides into the hole as it dives (times its speed) and how long the hole takes to close; how long the mouth stays shut on the device
  wormSegs:16, wormGap:5.5, wormTail:0.4, trailStep:3, craterLife:1.6, craterOpen:0.2, emerge:0.35, pourFor:0.9,
  sweepSpeed:2.6, holeClose:0.4, mouthShut:0.35,
  // the worm in the sand (README 10.8), first guesses from the prototype: how far the trough behind its tail reaches; how far the banks'
  // lit and darker sides are from the sand's colour (shares of the way to its lit and shaded sides); seconds between the rare arches
  // of its back (from, to) and how long one takes to roll from the head to the tail
  troughLen:45, bankLit:0.14, bankShade:0.22, archEvery:[9, 17], archLast:1.8,
  wormPoolLo:480, wormPoolHi:220,   // images for the worms under their rings and over them (two worms at most; past these a part is skipped)
  shakeTime:0.35, shakePx:8,   // the game-over shake: seconds, and its widest swing in CSS pixels
  // the player's look (README 10.5, 10.10), first guesses from the prototypes: the figure's size (1 = about 28 units tall on the screen),
  // how fast it turns to face where it moves (seconds), the footprints' strides walking silently and running and how long they take
  // to fade, the puffs' life (from, to) in seconds and their speed (units per second) back from the step and out to the sides
  figSize:1, turn:0.1, strideWalk:5.5, strideRun:12, printFade:2, puffLife:[0.45, 0.65], puffSpeed:[18, 14],
  // its moves between poses, in seconds: starting and stopping, and into and out of the crouch; mounting and getting off; pulling in a
  // line; the ride's sway (radians a second); how far behind the worm's head it stands and its hooks are; its pictures' pixels for each
  // of the screen's, and how many are kept for reuse
  poseFor:0.08, mountFor:0.3, steerFor:0.12, swaySpeed:7, rideBack:24, hookBack:6, figRes:1.5, figKeep:400,
  galeSettle:0.6,     // seconds the storm's gale (its look and wind) takes to settle after a surge
  // the storm and blown sand (README 10.7, build 3), first guesses from the prototype: how much faster the band's dust runs at full
  // gale; how long the front takes to slide back when spice pushes it (the gust); lightning: seconds between flashes (from, to) in a
  // lull and in a surge, how long one lasts, how far the front must be in, how far its light reaches in the band, how strong it is
  // and how long after it the thunder comes (from, to)
  dustGale:1.6, gustLast:0.55, flashLull:[7, 14], flashSurge:[1.6, 3.6], flashLast:0.5, flashFrom:50, flashReach:170, flashA:0.7,
  thunderDelay:[0.4, 1.2],
  // how much darker the band's front is by day in a calm, and in a surge; the HUD's text turns light as the front passes these heights,
  // once the dark back of the band lies under it
  frontDark:[0.35, 0.55], hudUnder:[70, 100],
  // the storm's shadow on the sand ahead of it: how far it reaches, how dark it is with the front far off and close (between
  // these two fronts); how strongly a surge tints the sand
  shadeReach:170, shadeA:[0.3, 0.7], shadeFront:[100, 320], surgeTint:0.6,
  // blown grains: how many a second on a field of 360 x 640 (calm, more as the front nears between these two fronts, more at full
  // gale), at most, the share thrown ahead of the front, their speed (calm, more at full gale, more ahead of the front), how many a gust
  // blows back and how fast (from, to)
  grainCalm:8, grainNear:70, grainFront:[120, 340], grainGale:260, grainMax:420, grainAhead:0.45, grainSpeed:[40, 140, 60],
  gustGrains:70, gustSpeed:[50, 110],
  // dust devils: seconds between them (from, to), at most at once, their speed down the field (calm, more with the wind); how long
  // what the storm takes needs to go under
  devilEvery:[6, 12], devilMax:2, devilSpeed:[14, 22], buryLast:0.9,
  // the frame (README 10.11), first guesses from the prototype: how worn it is, [level, 0 new to 1] with the levels between mixed;
  // the storm's fronts between which its dust settles on the frame; its painting's pixels for each CSS pixel at most, and how long it
  // may paint in one frame of play, and of a start screen or a vision card (milliseconds); seconds a new level's frame takes to
  // fade in, and the corner stars to turn once
  frameWear:[[1, 0], [3, 0.25], [5, 0.5], [10, 0.9]], frameDust:[40, 240], frameRes:2, framePaint:[3, 10], frameFade:0.6, starTurn:1.4,
  // the panels (README 10.12): their pictures' pixels for each CSS pixel at most (the big sheet and the drift, the small pieces), and how
  // long they may paint in one frame (milliseconds): in play, ahead while a panel shows, and while the panel shown still waits for its own
  sheetRes:1.5, pieceRes:2, panelPaint:[3, 10, 24],
  // the HUD (README 10.13), first guesses from the prototype, in seconds: the meter glowing hot and cooling again, the line under it
  // fading to new words, the gold shimmer crossing the count as you pass your best, the ripple where the thumb lands
  meterHot:[0.17, 0.33], wordsFade:0.35, shimmerLast:1.1, joyRipple:0.7,
  // buttons on screen for the water, the device, Ride and Dismount (levels-spec.md 2.11), radius in CSS pixels
  btnR:19, btnGap:14, btnGlow:0.6, rideGlow:[0.45, 1],   // btnGap: CSS pixels between the buttons, and from the screen's right and bottom edges; how strongly they glow (0 to 1), Ride from its faintest to its brightest
  // joystick, in CSS pixels: full speed at joyR; nothing within joyDead; joyCurve > 1 gives more room for slow, quiet walking
  joyR:110, joyDead:8, joyCurve:1.6
};

/* Joystick size (Settings): full speed at this many screen pixels of drag. */
export const JOY={small:85, normal:110, large:140};

/* Sound levels (gain 0..1, before the engine's limiter) and ranges in world units. First guesses, to be balanced in the author's playtest. */
export const S={
  wormHearRange:260,            // the worm's rumble starts this far away and grows as it gets closer
  wormBase:0.015, wormGain:0.32, wormGrowl:0.16,
  stormHearRange:190,           // the wind grows as the storm's edge gets this close
  windBase:0.02, windGain:0.30, grit:0.12,
  stepLen:16,                   // world units between footsteps
  stepQuiet:0.03, stepLoud:0.22,
  underGain:0.55, underGrowl:0.3,   // under the sand the rumble plays at 55% and the growl at 30%
  diveGain:0.12, riseGain:0.2,      // the hiss as it dives; the swell and burst as it comes up
  riseVibrate:200,                  // a short pulse when it starts to come up within this distance of you
  waterGain:0.14,                   // picking up the flask, pouring it, and the worm thrashing in the puddle
  worm2Deep:0.72,                   // the second worm's rumble and growl sit this much lower (pitch and filter), so the two are told apart by ear
  beatGain:0.2, deviceGain:0.14,    // the planted device's thump (louder the closer you are to it); picking it up, planting it, it running out
  gustGain:0.22, surgeGain:0.26,    // storm waves: the wind gathering before a surge, and the roar as it breaks (louder the closer the front)
  thunderGain:0.2,                  // a distant roll after a flash, quieter than the warning gust, as loud as the front is close
  galeWind:0.18,                    // the steady wind swells by up to this much while a surge gathers and runs
  surgeVibrate:200,                 // a short pulse when a surge starts to gather within this distance of the front
  patchGain:0.1, richGain:0.13,     // rich patches: the shimmer as one appears (panned toward it), the chime for each piece picked up
  nearGain:0.24,                    // a near miss: the hiss of sand and the growl sweeping past
  visionGain:0.12, visionPitch:196, // a vision: the shimmering drone (it bends down with the slow motion) and its pitch in Hz
  visionDip:0.55,                   // the worms' and the wind's sounds dip by this share at the vision's deepest
  visionChime:0.08,                 // the soft swell as a vision begins
  rideGain:0.24,                    // climbing onto a worm, its warning before it dives, getting off (level 10 on)
  introWind:0.07, introThrum:0.09
};
