/* Icebreaker tuning: look and sound values only; the rule numbers are in sim/tuning.js. First guesses, changed after playtests;
   history in README.md (Tuning, Playtest log). Not covered by automated tests on purpose. */
export const LOOK={
  // a tile's turn, in seconds: to lift, to turn a quarter, to drop; 625 ms in all in every theme (README 11.3)
  turn:{network:{up:.15,turn:.295,down:.18},foundry:{up:.175,turn:.3,down:.15},neon:{up:.2,turn:.25,down:.175},glass:{up:.125,turn:.36,down:.14},biomech:{up:.165,turn:.325,down:.135},
    synapse:{up:.165,turn:.31,down:.15},coolant:{up:.19,turn:.26,down:.175},plague:{up:.165,turn:.31,down:.15},hollow:{up:.175,turn:.28,down:.17},station:{up:.17,turn:.285,down:.17}},
  coupleSeconds:.15,uncoupleSeconds:.083,   // a coupling between two tiles closes and opens
  lightSpeed:9,                             // tiles a second the light runs along the live line
  darkSpeed:7,                              // how fast a part goes dark once its light is cut (shares of full light a second)
  coreSeconds:.2,                           // the core lights up once the light has reached it
  shakeSeconds:.25,                         // frost that is shaken off is gone after this long
  openSeconds:.3,                           // a dark tile opens
  setSeconds:.35,                           // a brittle tile turns to stone once it has landed, or comes free
  strikeSeconds:1.1,                        // black ICE's strike shows this long before the game-over screen
  depthGrids:13,                            // the background is violet from about this grid on (blue at grid 1)
  depthSeconds:1.5                          // it changes by its small step over this long
};

/* Preparing a theme's pictures (scenes/studio.js): milliseconds of work a frame. */
export const PREPARE={start:22,waiting:40,card:8};

/* The themes' own sounds (README 9.2). First guesses beyond what the author approved as samples. */
export const SOUND={
  // how loud each sound is on a phone's speaker, the same in every theme: the turn stays small, the big moments hit; [first step, last]
  loud:{release:.05,lock:.11,join:[.1,.2],run:.2,crack:.36,grid:.17,strain:.13,brk:.3,creep:.1,frost:.075,shake:.12,shard:.24,gain:.22,arm:.22,deny:.09,beat:[.13,.198],bed:.035,
    burn:.42,dead:.26,click:.06,start:.24,pause:.1,resume:.1,best:.2,newbest:.28},
  // how much of it the theme's space sends back, 0 to 1 (1 where nothing is said): only the big moments
  echo:{release:0,lock:.12,join:.3,deny:0,creep:.25,frost:.3,shake:.15,shard:.7,gain:.5,strain:.1,click:0,pause:.3,resume:.3,beat:.15,bed:0,run:.3},
  steps:{release:3,lock:5,creep:2,deny:2,join:6,beat:10},        // how many of each are made: small differences, or steps that grow
  runs:[.5,.62,.78,.97,1.2,1.5,1.9,2.4,3],                       // the light's run is made in these lengths (s); the nearest is stretched to fit
  vary:.045,                                                     // a turn's pitch differs by up to this share each time
  breath:.07,                                                    // silence between the light's run and the crack
  shardBefore:.3,                                                // the shard is caught at least this long before the crack (s)
  beatEvery:[1.05,.45],                                          // seconds between heartbeats, at the start of the last seconds and at their end
  fade:{strain:.05,run:.03,arm:.2,bed:.4},                       // a sound that lasts goes silent over about this long (s); the low threat comes as slowly
  bedLow:1.2,                                                    // the low threat is this much louder in the last seconds
  pauseCut:.3,                                                   // the pause sound is over before the engine stops the audio (350 ms)
  gainAfter:1.1,                                                 // a new icebreaker waits until the crack has sounded (s)
  bestAfter:1.2,                                                 // passing the best score waits for the crack that did it (s)
  newBestAfter:{black:.3,time:4.8}                               // a new best waits until the end has sounded (s)
};
