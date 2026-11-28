/* Spice Run tuning: all in world units and seconds (joystick values in screen pixels). Changed after playtests;
   current values and their history are in README.md (Tuning, Playtest log). Not covered by automated tests on purpose. */
export const C={
  side:360, playerR:9, maxSpeed:140, quietBelow:0.35,
  noiseUp:2.5, noiseDown:0.6, hearAt:0.3,
  wormR:13, wormRoam:35, wormHunt:58, wormHuntLoud:47, wormTurn:2.2, wormLen:16,
  wormAccel:40, wormBrake:80,   // the worm speeds up gradually when it hears you (units/s per second), slows down faster
  stormSpeed:9, stormPush:28, stormStart:-20,
  spiceCount:4, spiceR:6, pickup:15, respawn:0.6,
  rampSeconds:120, maxDiff:1.8,
  // joystick, in screen pixels: full speed at joyR; nothing within joyDead; joyCurve > 1 gives more room for slow, quiet walking
  joyR:110, joyDead:8, joyCurve:1.6
};
