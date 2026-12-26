/* Long Tour: presentation tuning (README 6 and 10.2). The rule values are in sim/tuning.js. First guesses, changed after the
   author's playtests; not covered by automated tests on purpose. */

/* The joystick (CSS pixels: full speed at joyR, nothing within joyDead), and how long the looks last (seconds). */
export const C = {
  joyR: 90, joyDead: 8, joyCurve: 1.2,
  swingShow: 0.18,                   // the blade's ring after a swing
  bannerSeconds: 2.5,                // "TOUR n" or the stasis warning at the start of a tour
  shakeSeconds: 0.25, shakePx: 10,   // the screen shake on an armour hit: how long it fades, and how far at most (CSS pixels)
  parallax: {far: 3, mid: 10, near: 20},   // skies (README 4.9): how far each depth shifts against the player at most (world units)
  travelStream: 0.35,                // travel: how far towards the new star the stars start (a fraction of their distance to it)
  travelFadeOut: 0.3,                // travel: the part of it over which the last tour's system fades out
  nearStar: 1.4,                     // stars bigger than this (world units) are the near depth, the rest the far one
  /* A strike's look as soft billows (README 4.8, style C from the prototype): soft tinted glows only. Sizes are shares of
     the strike's radius (sim/tuning.js), times in seconds; colours in scenes/look.js. Looks only: the hit is the rules'. */
  blast: {
    warn: {r: 1.1, a: [0.1, 0.3], pulse: 6, depth: 0.3,   // the warning's glow: its radius, its alpha rising from to, the
                                     // pulse's speed (doubling as it nears going live) and depth
           arc: 0.44, arcW: 2, arcA: [0.3, 0.8]},   // the four arcs at the diagonals: length (rad), width (world units), alpha
    flash: {r: 1.2, a: 0.8, seconds: 0.1},   // the white flash as it goes live
    heat: {r: 1.15, a: 0.25},        // the faint heat glow, fading over the live second
    puffs: 9, gap: 0.035,            // fire puffs, going off this far apart; the first at the centre
    out: [0.3, 0.7],                 // how far out the others sit
    life: [0.7, 1.2],                // how long each lasts
    size: [0.55, 0.75], grow: 0.3, swell: 0.3,   // its size, reached over the first grow share of its life, then swelling by swell
    fireA: 0.75, fade: 1.6, hot: 0.35,   // the fire's alpha, how sharply it fades (a power), and the share of its life it cools
                                     // from white-hot to the strike's colour (then on to smoke)
    smoke: {r: 1.25, a: 0.4, dark: 0.75, rise: 14},   // the smoke under each puff: size (x the puff's), alpha, how far its
                                     // colour is darkened towards space, how far it rises (world units)
    ember: 0.7,                      // how far the cooled fire is darkened towards space at the end of a puff
    still: {puffs: 6, out: 0.45, r: 0.5, a: 0.4, heart: 0.5, heartA: 0.5},   // reduced motion: the still billow's puffs (how
                                     // many, how far out, size, alpha) and its white-hot heart (size, alpha)
  },
  /* The player's ship (README 4.10, scenes/ships.js): the prototype's sizes, in world units (the hit circle is 9). */
  ship: {
    turn: 9, turretTurn: 14, travelTurn: 5,   // how fast the nose, the turret and the travel turn swing round (rad/s)
    flameEase: 10,                   // how fast the flame follows the move amount (per second)
    flame: {base: 3, burn: 11, perSpeed: 0.15, w: 1.6, wPerSpeed: 0.4, flicker: 0.24, flickerSpeed: 37},   // length base +
                                     // burn x amount, x (1 + perSpeed per speed step); half width; how much and how fast it
                                     // flickers
    steps: 3,                        // each upgrade shows on the ship up to this many steps
    barrel: {len: 5, perPierce: 1.3, w: 1, perDamage: 0.35, spread: 0.18, base: 2.2, basePerDamage: 0.2,   // barrels (spread
             point: 1, pointPerPierce: 0.3, light: 0.4, lightGap: 0.8},   // in radians between them), the turret's base
                                     // radius, pierce's point past the barrel, the fire-rate lights' radius and spacing
    fin: 2.2,                        // how far each speed fin sits behind the last
    glow: {r: 16, a: 0.3},           // the soft glow in the ship's colour (idea 28): its radius and alpha
    nav: {blink: 1.6, r: 2.4, dot: 0.8},   // the nav lights: how many times a second they swap, their glow's and dot's radius
    /* Ships with depth (README 4.10 round 2), style B, photographic: the prototype's first guesses, in ship units. In the
       gradients' stops, 1 is white and 0 night (scenes/look.js SKY.light and SKY.night). */
    shade: {
      light: -0.55,                  // the light, fixed to the ship: from the nose side, this many radians off the nose
      tone: 0.4,                     // hull and dark colours mixed this far towards their own grey (trim, amber, white, glass,
                                     // lights keep theirs)
      lit: [[0, 1, 0.38], [0.22, 1, 0.06], [0.42, 0, 0.12], [0.55, 1, 0.1], [1, 0, 0.62]],   // each filled shape: [at, white or
                                     // night, alpha] along the light, from the lit end
      round: {side: 0.4, ridge: 0.2, toLight: 0.18, spread: 0.25},   // roundness across a shape: night at both sides, a white
                                     // ridge moved toLight towards the light, fading over spread either side
      spec: {at: 0.45, r: 0.28, a: 0.5},   // the highlight: how far towards the lit end, its radius (a share of the half
                                     // diagonal), its alpha
      edge: [[1.2, 0.18], [0.5, 0.3]],   // darkening inside the edge: [width, alpha] of night
      rim: {w: 0.45, a: 0.75},       // the lit rim inside the edge on the light's side, fading to the middle
      panels: {min: 5, gap: 4.2, first: 3.6, slant: 0.8, w: 0.22, a: 0.38, lip: 0.14, seam: 0.3, detail: 0.3},   // on shapes
                                     // longer than min: a cut every gap (night a, w wide, slanted, a white lip beside it),
                                     // a seam along the middle (night), two small dark details near the rear
      outline: {dark: 0.45, w: 0.55, a: 0.65, far: 0.25},   // a thin dark edge (night alpha), then the design's own line at w of
                                     // its width, alpha a on the light's side falling to far
      glass: {lit: 0.3, edge: 0.55, refl: 0.9, rim: 0.5},   // the canopy: mixed lit to white towards the light, edge to night
                                     // at its edge, a white reflection, a dark rim (alpha)
      line: {w: 0.3, a: 0.4, shadow: 0.35},   // barrels and trim lines: a white highlight w of the width on the light's side,
                                     // a night shadow on the other
      small: {halo: 2.6, haloMix: 0.4, haloA: 0.5, white: 0.35},   // small lights (fire rate, the pod's nose, barrel tips): a
                                     // halo this many times their radius, the colour mixed white to white
      nozzle: {len: 1.6, w: 1.5, back: 0.6, mouth: 0.35, dark: 0.4, lit: [0.25, 0.6]},   // a dark nozzle at each engine (len
                                     // by w times the flame's half width, back behind it, mixed dark to night), its mouth lit
                                     // lit[0] + lit[1] times the flame
      flame: {bloom: 2, bloomA: 0.55, outer: [1.05, 0.95, 0.7], core: [0.62, 0.42]},   // a bloom at the nozzle (radius in
                                     // half widths, alpha); the outer teardrop (length, width, alpha); the white-hot core
      navFlare: {w: 2.6, h: 1.6, a: 0.45, lw: 0.18},   // a small cross flare on a lit nav light
      vectorBlur: 1.4,               // the vector ship's glowing lines
    },
  },
  /* The enemies' looks (README 4.11, scenes/enemies.js): the prototype's numbers. Sizes of the shapes are in their drawings. */
  enemy: {
    marks: [300, 700],               // total years from which the enemies are Mk II and Mk III (Mk I below)
    drift: [0, 500, 1000],           // total years at which their colours are teal, cyan, white-violet (scenes/look.js ENEMY)
    barrelTurn: 3,                   // how fast a ranged enemy's barrel turns to the player (rad/s)
    warpIn: 0.45,                    // seconds a new enemy's drawing grows to full size over
    ripple: {seconds: 0.6, from: 4, grow: 22, gap: 0.25, lw: 1.4},   // its warp ripple: how long, its rings' radius at the
                                     // start and how far they grow, the second ring's delay (a share of seconds), line width
    crackFlash: 0.4,                 // seconds the cracked shield's flash fades over
    blink: 2,                        // the lights' blinks a second
    wobble: {turn: 0.07, drift: 0.4, rates: [2.3, 1.7, 1.3]},   // alive: how far they rock (radians) and drift (world
                                     // units), and how fast (the rock's, then the drift's across and down)
    rate: {core: 5, seam: 4, crack: 23},   // how fast the core and the seam pulse and the cracked shield flickers
    sight: {dash: 3, lw: 0.8},       // the ranged warning's dashed red sight line
    /* Round 2, enemies with depth (README 4.11, strong, scenes/enemyShading.js): the prototype's first guesses, in enemy
       units. Stops are [at, 1 white or 0 night, alpha]. */
    shade: {
      light: -0.55,                  // the light fixed to the enemy: from its nose side, this far (rad) to the left of the nose
      tone: 0.3,                     // the body and dark colours mixed this far towards their own grey
      dim: 0.75,                     // the glows of lights and cores at this share of round 1's alpha
      metal: {lit: [[0, 1, 0.38], [0.22, 1, 0.06], [0.42, 0, 0.12], [0.55, 1, 0.1], [1, 0, 0.62]],   // Geometry and gunmetal:
             facets: 0.22, darkSide: 1.3,   // the gradient along the light; bevelled facets (alpha, the dark side times this)
             round: [0.4, 0.2],     // round parts instead: their dark sides and lit ridge (alphas)
             spec: {r: 0.28, a: 0.5, at: 0.45},   // the highlight: radius (x the half diagonal), alpha, how far to the light
             edge: [[1.2, 0.18], [0.5, 0.3]],     // darkening inside the edge: [width, alpha] of night
             rim: {w: 0.45, a: 0.75}},            // the lit rim
      panels: {min: 7, gap: 4.2, first: 3.6, slant: 0.8, w: 0.22, a: 0.38, lip: 0.14, seam: 0.3},   // on parts wider than min
                                     // (not on dark parts): a cut every gap with a lit lip, a seam along the middle
      chitin: {lit: 0.35, at: 0.4, dark: 0.7,   // Carapace: a dome from the body mixed lit to white, at towards the light, to
                                     // the body mixed dark to night at the edge
               rings: [0.72, 0.46], ringW: 0.35, ringA: 0.2,   // two growth rings (the outline scaled), width, alpha
               glow: {w: 0.9, a: 0.4},           // the core colour glowing inside the edge on the shadow side
               edge: [[1.4, 0.3]],
               streak: {a: 0.7, at: 0.42, len: 0.3, w: 0.06},   // a sharp wet streak across the light (x the half diagonal)
               glint: {a: 0.55, at: 0.12, r: 0.05},
               eye: {r: 0.32, a: 0.8}},          // small ink parts are wet: a white glint (x their radius)
      paint: {lit: [[0, 1, 0.14], [1, 0, 0.42]],   // Drones: the body painted matte, panel lines and rivets
              edge: [[1.2, 0.3], [0.4, 0.3]],
              rivet: {in: 1.3, r: 0.3, a: 0.45, lit: 0.3},   // how far in from a corner, radius, dark and lit alphas
              worn: {w: 0.35, a: 0.5, dash: [0.6, 1.4]}},    // worn paint at the lit edge: a dashed rim
      glass: {heart: [0.2, 0.95], mid: [0.35, 0.75], edge: [0.45, 0.6],   // Crystal: from its heart (the core mixed to white,
                                     // alpha), the body mixed to the core, the body mixed to night at the edge
              facets: 0.28, band: {a: 0.2, turn: 0.6},   // lit facets; a refraction band turned from the light
              sparkle: {min: 3, s: 1.8, a: 0.8},         // on the most lit point of parts bigger than min
              blur: 1.2, edgeMix: 0.45},                 // its edges glow: blur, the line mixed to white
      rod: {w: 0.3, a: 0.4, chitin: 0.55, paint: 0.15, shadow: 0.35},   // arms, mandibles, barrels: a highlight w of the width
                                     // on the light's side (alpha; Carapace's, Drones' painted ones), a night shadow
      outline: {dark: 0.45, chitin: 0.6, lit: 0.3, far: 0.45},   // ink edges (night alpha; Carapace's); a part's own line
                                     // mixed lit to white on the light's side, falling to far
      lamp: {hot: 0.65, hotR: 0.55, lineBlur: 1.4, lineMix: 0.2, edgeBlur: 1},   // lights and cores hot in the middle (mixed to
                                     // white, over hotR of their radius); the seam's and other glowing lines' blur and mix;
                                     // glowing edges' (the shield's) blur
      film: {mid: 0.3, edge: 3, spec: 0.14},   // the shield's bubble: alpha in the middle and at the edge (x its own), highlight
      colourStep: 50,                // the colour drift is painted in steps of this many years
      turnSteps: 24,                 // a turning part's light is painted at this many angles a turn
      phases: 9,                     // a beating or flexing part (wings, mandibles, legs, a dividing cell) at this many poses
                                     // (keep it odd, so one pose is the one at rest)
      reach: 17,                     // how far an enemy's painting reaches from its centre (its textures' half size)
    },
  },
  /* The player's shots (README 4.12, style A, scenes/shots.js): the prototype's sizes, in world units; colours in
     scenes/look.js (SHOT). Looks only: the hit circle is sim/tuning.js's shotR. */
  shot: {
    rampMax: 6,                      // the colour stops changing after this many shot upgrades (fire rate, damage, pierce, spread)
    steps: 3,                        // damage and pierce change the shape up to this many steps
    w: 2.5, perDamage: 0.7,          // width, and how much each damage step adds
    len: 8, perPierce: 3,            // length, and how much each pierce step adds
    core: {w: 0.4, from: 0.25, by: 0.6},   // the core line from 1 upgrade on: its share of the width; its colour mixed to
                                     // white by from + by x count / rampMax
    bolt: {at: 3, h: 0.8},           // the plasma bolt from this many damage steps; its half height as a share of the width
    tip: {r: 0.8, perPierce: 0.35, glow: 3.5, a: 0.6},   // pierce's white tip: radius + per step; its glow's radius (x the
                                     // tip's) and alpha
    glow: {r: 9, a: 0.35},           // every shot's soft glow, at its middle
    flash: {seconds: 0.05, r: 7, a: 0.85, fwd: 5, side: 2.6, dot: 1.8},   // the muzzle flash: how long it fades, its glow,
                                     // its spikes' lengths (forward, to each side) and its core dot
  },
  /* Armour on the ship (README 4.17, style A, hard metal): the prototype's first guesses, in ship units (the hit circle is 9) and
     seconds of play time. The plate spots are placed by hand per ship (scenes/ships.js); colours are in scenes/look.js ARMOUR. */
  armour: {
    plate: [2.8, 1.5], edge: 0.45,   // a plate's (and a mount's) length and width; the plate's edge in the ship's trim
    rivet: {r: 0.2, at: 0.32, a: 0.55},   // a plate's two dark rivets: radius, how far from its middle (a share of its length)
    shine: {w: 0.25, a: 0.35, inset: [0.2, 0.15]},   // the thin white highlight along a plate's top, inset from its ends
                                     // and top edge
    mount: {edge: 0.35, bolt: 0.24, at: 0.3, a: 0.9},   // a bare mount: its grey edge, its two bolts' radius, place and alpha
    flash: {r: 5, seconds: 0.14, edgeA: 0.6, core: 0.5},   // a broken pair: a white-to-amber flash on each flank (an amber
                                     // glow at edgeA under a white one core of its radius)
    shards: {n: 4, size: [0.8, 1.6], speed: [18, 42], spread: 0.7, carry: 0.5, spin: 14, drag: 2.2, life: [0.55, 0.9],
             line: 0.18, lineA: 0.6, dark: [0.25, 0.3], fade: 1.6},            // and sharp shards: how many, size, speed outwards within spread (rad) of the flank, the
                                     // share of the ship's velocity they keep, spin (rad/s), drag, life, their white edge
                                     // (width, alpha), darkened from dark[0] by dark[1] more as they age, fading fade
                                     // times faster at the end
    streaks: {n: 5, speed: [36, 78], spread: 1, carry: 0.6, drag: 3, life: [0.18, 0.35], w: 0.5, len: 0.045, fade: 1.5},   // and hot
                                     // streaks, white cooling to amber: speed, spread, carry, drag, life, width, length (s of
                                     // their speed)
    shimmer: {r: 14, cell: 2.2, line: 0.22, a: 0.6, flicker: 45, low: 0.65, fadeLast: 1 / 3, still: 0.45,   // the hex
              latticeA: 0.55, band: {w: 4, line: 0.35, a: 0.9, sweeps: 2, frames: 16}, ring: 0.4, ringIn: 0.3, ringA: 0.8},   // shimmer in the hurt grace: radius,
                                     // cell, line, alpha, flicker (rad/s, about 7 times a second), its low share, the share at
                                     // the end it fades over, alpha with reduced motion; the lattice's share of it; the band
                                     // sweeping across (half width, line, alpha, sweeps a grace, painted positions); the
                                     // ring at its edge (line, how far in, share of the alpha)
    sparks: {n: [3, 6], every: [0.35, 1.1], speed: [30, 65]},   // at 1 armour: a burst of streaks, how often, how fast
    lockSeconds: 0.5,                // the +1 pair's lock-on: how long it takes
    lock: {slide: 3.2, slideShare: 0.7, flashAt: 0.6, flashR: 4.5, flashA: 0.95, bracket: 0.3, bracketGap: [0.5, 0.9]},   // the plate slides
                                     // in from slide outside the flank over the first slideShare, then the white flash and two
                                     // bracket marks (line, gap from the plate's ends) fade from flashAt to the end
  },
  /* Enemy deaths (README 4.14, style B, the soft burst, scenes/deaths.js): the prototype's first guesses, in world units and
     seconds; sc is the enemy's hit circle / 9 (a basic enemy is 1). Colours in scenes/look.js (DEATH). Looks only: hit-stop
     pauses the game without changing what happens in it. */
  death: {
    life: 0.75,                      // the whole death
    fade: 0.2,                       // reduced motion: the killed enemy only fades out over this
    flash: {seconds: 0.14, r: 2.6, a: 0.9, dot: 0.45},   // the white core flash: its glow and dot (x the hit circle)
    puff: {n: 6, r: [3, 6], v: [10, 24], drag: 3, grow: 1.2, a: 0.55, seconds: 0.6},   // soft glows in the enemy's colour:
                                     // how many, start radius and speed (x sc), drag, growth (to 1 + grow), alpha, how long
    ring: {seconds: 0.4, grow: 1.8, lw: [2.6, 0.4], a: 0.85,   // from the hit circle out to 1 + grow times it; its line (x sc)
           glow: [1.2, 3], glowA: 0.25},                       // thinning, alpha; the soft glow under it (x the hit circle)
    frag: {n: 4, size: [1.8, 3.8], v: [35, 80], drag: 4, spin: 14, life: [0.6, 1]},   // fragments in the family's look:
                                     // how many (a splitter keeps half), size and speed (x sc), drag, spin (rad/s at most),
                                     // life (x life)
    shield: {v: [35, 65], drag: 5, spin: 6, lw: 1.2, a: 0.9,   // the bubble's six edges fly out (speed, drag, spin, line, alpha)
             cells: 7, cellR: 2.2, cellOut: 8, cellV: [20, 55], cellSpin: 8, cellFill: 0.12, cellA: 0.7, cellLw: 0.6,   // its
             seconds: 0.6},          // small hex cells drift with them (how many, radius, start spread, speed, spin, fill and
                                     // line alpha, line width); all gone by seconds
    split: {seconds: 0.25, apart: 8, glow: 14, glowA: 0.7, lw: 1.5, fadeBy: 0.4, pieces: 0.7},   // the splitter's halves move to
                                     // its pieces over seconds (apart along the seam if a piece is not known), the seam's flash
                                     // glow and white line, all gone by fadeBy; its pieces show after this share of seconds
    mark: 0.15,                      // every alpha x (1 + this per mark above Mk I)
    hitStop: {seconds: 2 / 60, gap: 0.3},   // the whole game freezes this long on a kill; none within gap of the last one
  },
  /* The HUD (README 4.16, style B, scenes/hud.js), in CSS pixels and seconds of play time. Its colours are in scenes/look.js (HUD). */
  hud: {
    bar: 5, track: 7,                // the timer bar along the top edge, on its dark track
    notchEvery: 5, notch: 2,         // a dark notch this wide every this many seconds
    lateSeconds: 5,                  // the bar turns white for the tour's last seconds
    textScale: 1.15, outline: 3,     // the stencil text: times the old sizes, and its dark outline
    icon: 15, iconGap: 20, iconPad: 1, glyph: 0.62, glyphLine: 1.6, plateLine: 1.5,   // the upgrade icons: plate, spacing, glyph
    count: 10, countY: 8,            // the count under a plate: its size, and how far below the plate's edge
    banner: {h: 64, stripe: 9, middle: 44, size: 22, slide: 0.3,   // slides in, fades out over slide
      stasisSize: 20, titleY: -7, subSize: 10, subY: 11},   // the stasis banner's two lines, off the band's middle
    heart: {band: 40, curve: 2, every: 1, second: 0.24, secondAt: 0.65, beatWidth: 0.07,   // the vignette at 1 armour: a red
      low: 0.16, high: 0.5, still: 0.28, fade: 0.4, edge: 3, edgeGain: 1.6},   // band this wide along every edge (CSS
                                     // pixels), fading inwards by this power (2026-12-22 playtest: thinner); a double thump
                                     // every s, the second beat second s later at secondAt, each beatWidth wide; alpha low
                                     // to high (still with reduced motion), fading in and out over fade s; the edge line's
                                     // width and its alpha gain
  },
  /* The joystick's looks (README 4.18, variant B, the thruster, scenes/joystick.js): the prototype's first guesses, in CSS pixels
     and seconds of play time. s is a scale of the soft light (radius light.r), a an alpha; a pair [base, more] is
     base + more x the move amount; a band's w is its width inside and outside its radius. */
  joystick: {
    light: {r: 32, stops: [[0, 1], [0.25, 0.55], [0.55, 0.16], [1, 0]]},   // the soft light everything is made of: [at, alpha]
    stasisMix: 0.72,                 // how far its colours turn towards the stasis violet
    ship: {mix: 0.5, tone: 0.15},    // the thumb's lean towards the ship's glow, toned down this much
    reach: 2.6,                      // how many widths from its middle a band is gone
    hot: 0.5,                        // a band's middle, mixed this far to white
    ring: {w: [7, 7], a: 0.17},      // the ring at joyR
    full: {w: [9, 8], a: 0.8, pow: 9, from: 0.97, ease: 12},   // the full speed glow: how narrow it is round the push direction (a
                                     // power), the share of joyR it comes on from, how fast it eases (per second)
    centre: {s: 0.55, a: 0.4},
    flame: {step: 4, s: [0.4, 0.2], taper: 0.7, tail: 0.12, a: [0.08, 0.09], fade: 0.55, deepFrom: 0.45,   // a light every step
            white: {to: 0.6, s: 0.5, a: 0.07}},   // from the thumb to the centre, thinning by taper to tail, fading by fade, deep
                                     // blue from deepFrom on; white ones on top as far as to
    flicker: {depth: 0.07, rates: [23, 9.7]},   // how much of its length it gives up, and how fast (rad/s)
    glow: {s: [1.1, 0.25], a: [0.45, 0.4]},     // the light round the thumb
    bead: {r: 17, stops: [[0, 1, 1], [0.35, 0.7, 0.9], [0.7, 0, 0.4], [1, 0, 0]], s: [0.9, 0.2], a: 0.92},   // the thumb: [at,
                                     // mixed to white, alpha]
    land: {seconds: 0.7, second: 0.25, r: 56, w: [8, 5], a: 0.7, from: 0.22, fade: 0.8},   // the landing rings: the second starts
                                     // this share later; a band at r growing from this scale, fading from fade
    letGo: 0.26,                     // how long the flame takes to die back to the centre
  },
  /* The frame (README 4.13, frame.js): how long its reactions last and the gauge's steps. Its sizes, colours and the speeds
     of its belt and spirals are in frame.css. */
  frame: {
    hitSeconds: 0.35,                // the red edge after an armour hit (play time)
    jumpSeconds: 0.9,                // the spirals' fast spin at a jump (play time; frame.css's spin lasts as long)
    segments: 8,                     // the gauge's segments per bar
    foeYears: 150,                   // FOE gains a segment per this many years at home (YOU: one per upgrade taken)
    flapMs: 70, flapStagger: 90,     // the counter: one flap per digit step, each digit starting this much after the one before
  },
  /* A tour's system (scenes/look.js system()): sizes in world units, places in fractions of the play area, chances 0 to 1. */
  sky: {
    veil: 0.32,                      // round 2: the dark veil over the whole sky, so it stays darker than gameplay
    redShift: {seconds: 1.2, a: 0.22},   // the red tint as the jump card shows: how long it fades, and how strong at first
    starR: {redDwarf: 16, orange: 26, yellow: 30, white: 36, blueGiant: 56},
    starOut: [0.01, 0.05],           // how far past the edge the star's centre sits
    cornerChance: 0.5,               // how often the star sits near a corner rather than along an edge
    planetsMax: 3, planetR: [5, 13], centreClear: 0.28, ringChance: 0.3, moonChance: 0.35, moonR: [1.5, 3],
    noNebulaChance: 0.35, nebulaeMax: 2, nebulaR: [110, 200], nebulaA: 0.16,   // a cloud's alpha at its heart
    big: {chance: 0.34, r: [38, 62], ringChance: 0.4},   // round 2: one big planet in some systems
    // build 2
    collapsar: {inset: 0.08, r: [10, 30]},   // its place in from the corner; its disc's radius at the start and end of a tour
    wreck: {count: [7, 12], size: [2, 5], drift: [1, 3], spin: 0.5},   // wreckage from stage 1: pieces, size, u/s, rad/s at most
    debris: {specks: 36, wide: 2.3, high: 0.8, speck: 0.9},  // a scorched planet's debris ring: specks, its size in planet radii
    burn: 0.6,                       // from stage 2, the share of planets that burn (the rest are only scorched)
    war: {slot: 0.5, chance: 0.15, perYears: 300, max: 0.7,   // per slot: chance x (1 + years/perYears), at most max
      flash: 0.35, flashR: 7, tracer: 0.5, tracerLen: 60, tracerSeg: 14},  // a flash: seconds, radius; a tracer: seconds, travel, length
    edge: {planet: 0.2, base: 0.14, depth: [0.07, 0.125], R: [2, 3.5], lights: 9},  // how often a planet's or a base's edge, how
                                     // deep, a planet's circle's radius, a base's masts
    /* Round 3, soft skies (README 4.9, style B, photographic, from the prototype): the soft bodies (scenes/bodies.js). Sizes
       are shares of a body's radius r unless said; a: alpha; "mix" how far a colour is mixed towards white (light) or the
       night colour (scenes/look.js SKY). */
    soft: {
      tone: 0.4,                     // planet, moon, planet edge and star colours mixed this far towards their own grey
      planet: {
        night: 0.75,                 // the night side: the colour mixed this far towards night
        mid: 0.44, term: 0.18,       // the day side blends in across term of the diameter, centred mid along the light
        lit: 0.12,                   // the day side mixed this far to white at the lit limb
        hl: {at: 0.45, r: 0.95, mix: 0.45, a: 0.18},   // the highlight: how far towards the star, its radius, colour, alpha
        limb: {from: 0.4, a: 0.85},  // limb darkening: from this radius to the rim, night at alpha a at the rim
        atm: {from: 0.96, to: 1.06, a: 0.75, limb: 0.55, light: 0.2, side: [0.45, 0.95]},   // the atmosphere: its band, alpha at
                                     // the rim, its colour (the planet's mixed limb towards the limb blue, then light to
                                     // white), and the lit side it shows on (none before side[0] of the way across, full at side[1])
      },
      ring: {from: 1.3, to: 2.4, light: 0.4, stops: [[0.3, 0.45], [0.5, 0.7], [0.62, 0.35], [0.75, 0.5]],   // a band from to,
                                     // the colour mixed light to white, alpha at shares of the band (0 at both edges)
             shadow: {a: 0.8, w: 2.3, soft: 0.2}},   // the planet's shadow on the far half: alpha, width, its soft sides' share
      moon: 0.8,                     // a moon's shading at this share of the planet's limb darkening (no highlight, no atmosphere)
      burn: {glows: [[0.22, 0.18], [0.12, 0.35], [0.04, 0.9]], hot: 0.25, glowA: 0.25},   // a crack's glows (width, alpha), the
                                     // last the crack itself, its fire mixed hot to white; the faint glow round the planet
      star: {mid: 0.35, light: 0.6, full: 0.9, a: 0.95, fade: 1.2, corona: [0.6, 2.6], coronaA: 0.42},   // white at the centre,
                                     // mixed light to white at mid of full, its colour at alpha a at full, nothing at fade; the
                                     // corona's glow from to, its alpha
      collapsar: {band: [1.1, 3.1], stops: [[0.08, 0.95], [0.22, 0.75], [0.55, 0.3]],   // its disc: a band from to, alpha at
                                     // shares of it (the ring colour, half way to the hot colour, the hot colour), 0 at both edges
                  hole: [0.85, 1.02], rim: [0.9, 1.35], rimAt: 0.3, rimA: 0.8},   // the hole fading out; its rim of light,
                                     // brightest rimAt of the way out
      edge: {night: 0.6, lit: 0.12, pow: 1.6, bands: 0.176, waves: [[4.5, 0.7, 0.5], [11, 2, 0.2]],   // a planet's edge: darker
                                     // inwards (mixed night), lit towards the rim (lit to white) by depth to the power pow; soft
                                     // bands (each wave: how many half turns across, phase, strength) mixed at most bands
             air: [4, 5], airA: 0.6},   // the air: a glow from air[0] world units inside the rim to air[1] outside, alpha at the rim
    },
  },
};

/* Sound levels (gain 0..1, before the engine's limiter). First guesses, to be balanced in the author's playtest. */
export const S = {
  shot: 0.06, hit: 0.10, kill: 0.14, hurt: 0.30, swing: 0.12, jump: 0.22, pick: 0.12, kia: 0.40, enemyShot: 0.07,
  strikeWarn: 0.08, strikeLand: 0.26,   // a strike volley: the warning tone, the thud as it goes live
  hum: 0.03,   // the ship's hum on the start screen and the jump card
};
