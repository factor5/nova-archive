# every Spice Run scenario runs in the phone window (README section 8): a game for the phone, drawn by the CPU in the test browser
@mobile
Feature: Spice Run (Dune)
  As a reader of Dune
  I want to play Spice Run
  So that I can gather spice without waking the worm

  Game logic that could break silently. Tuning values are not tested (see games/README.md, 9.1).
  Runs use a fixed seed (test hook window.__gameTest).

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-09 @desktop
  Scenario: Keyboard moves the player
    Given I am playing "Spice Run" from the Dune book page
    When I hold the right arrow key for a moment
    Then the player has moved right

  @GM-10 @mobile
  Scenario: Dragging moves the player and fast drags make noise
    Given I am playing "Spice Run" from the Dune book page
    When I drag far to the left on the play area and hold
    Then the player has moved left
    And the noise meter is above the worm's hearing level

  @GM-11 @smoke
  Scenario: A run ends and the best score is kept
    Given I am playing "Spice Run" fast from the Dune book page
    When I wait for the run to end
    Then the game over screen shows the score and "Play again"
    When I tap the game button "Back to book"
    Then the game panel shows the best score

  @GM-16 @mobile
  Scenario: Changing direction after a long drag is immediate
    Given I am playing "Spice Run" from the Dune book page
    When I drag far to the right, then move my thumb back a little to the left and hold
    Then the player has moved left since the turn

  @GM-18 @mobile
  Scenario: Turning the phone during a run keeps the game going
    Given I am playing "Spice Run" from the Dune book page
    When I turn the phone to landscape
    Then the game is still running with the player on the screen
    And the play area fills the wider screen

  @GM-144
  Scenario: Start shows without scrolling on an upright phone, and the later levels' notes are in How to play
    Given I open the book page for "Dune"
    When I tap Play
    Then the game button "Start" shows without scrolling
    And the start screen does not say "From level 6"
    When I tap the game button "How to play"
    Then How to play says "Drag anywhere to move"
    And How to play says "From level 6"
    And How to play says "From level 10"

  @GM-149
  Scenario: The panels are painted as parchment: the seal is on the start screen only, and in Settings a tapped choice looks chosen
    Given I open the book page for "Dune"
    When I tap Play
    Then the panel is painted, with the seal
    When I tap the game button "Settings"
    Then the panel is painted, without the seal
    And the choice "Normal" of "Joystick size" looks chosen, and "Large" does not
    When I tap the game button "Large"
    Then the choice "Large" of "Joystick size" looks chosen, and "Normal" does not

  @GM-150
  Scenario: Lost in the storm: the drift on the panel, a diamond for each level cleared, and one glint over a new best score
    Given motion is allowed
    And I am playing "Spice Run" fast with one spice per level, a still worm and a storm that is soon here
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    And I stand still until the run ends
    Then the game over screen is headed "Lost in the storm"
    And the panel is painted with the storm's marks
    And 1 of the 10 diamonds is filled
    And the best score is marked as new, with a glint
    When I tap the game button "Settings"
    And I tap the game button "Done"
    Then the panel is painted with the storm's marks
    And the best score is marked as new, with no glint

  @GM-151
  Scenario: Taken by the worm: the bites on the panel, no diamond for levels a run skipped, and no glint with reduced motion
    Given the device prefers reduced motion
    And I am playing "Spice Run" fast from level 3 with a worm that comes straight for me
    When I walk to a spice and pick it up
    And I stand still until the run ends
    Then the game over screen is headed "Taken by the worm"
    And the panel is painted with the worm's marks
    And 0 of the 10 diamonds are filled
    And the best score is marked as new, with no glint

  @GM-22
  Scenario: Key moments play their sound and vibrate
    Given I am playing "Spice Run" fast from the Dune book page
    When I wait for the run to end
    Then the sound log includes "start, step, spice, caught|storm-lost, newbest"
    And the sound log includes "vibrate:spice, vibrate:caught|vibrate:storm-lost, vibrate:newbest"

  @GM-45
  Scenario: Difficulty is kept for the game and each difficulty keeps its own best score
    Given I am playing "Spice Run" fast from the Dune book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the settings offer only "Sound, Vibration, Difficulty, Joystick size, Silent ring, Buttons, Hunting mark"
    And the setting "Difficulty" is "Normal"
    When I set "Difficulty" to "Hard"
    And I tap the game button "Done"
    And I tap the game button "Restart"
    Then the game runs on "hard"
    When I wait for the run to end
    And I tap the game button "← Book"
    Then the game panel shows the best score on "Hard"
    When I tap Play
    Then the start screen says "Difficulty: Hard"
    When I tap the game button "Start"
    And I wait for the run to end
    And I tap the game button "Settings"
    And I tap the game button "Done"
    Then the game over screen shows the score and "Play again"
    When I tap the game button "Play again"
    Then the game runs on "hard"
    And the score is 0

  @GM-46
  Scenario: Settings changed during a pause start with the next run
    Given I am playing "Spice Run" from the Dune book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    And I set "Difficulty" to "Easy"
    And I tap the game button "Done"
    Then the pause screen says the new settings start with the next run
    When I tap the game button "Resume"
    Then the game runs on "normal"
    When I tap the game button "Pause"
    And I tap the game button "Restart"
    Then the game runs on "easy"

  @GM-47
  Scenario: Joystick size and the silent ring reach the game
    Given I am playing "Spice Run" from the Dune book page
    Then the game has the silent ring on
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    And I set "Joystick size" to "Large"
    And I set "Silent ring" to "Off"
    And I tap the game button "Done"
    And I tap the game button "Restart"
    Then the game has the silent ring off
    And the joystick is larger than before

  @GM-127
  Scenario: The Buttons setting puts the item buttons on the left by default, or on the right
    Given I am playing "Spice Run" from the Dune book page
    Then the game has its buttons on the "left"
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    And I set "Buttons" to "Right"
    And I tap the game button "Done"
    And I tap the game button "Restart"
    Then the game has its buttons on the "right"

  @GM-52
  Scenario: The hunting mark shows on Easy by default, and can be turned on for Normal
    Given I am playing "Spice Run" from the Dune book page
    Then the game shows the hunting mark "off"
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the setting "Hunting mark" is "Auto"
    When I set "Difficulty" to "Easy"
    And I tap the game button "Done"
    And I tap the game button "Restart"
    Then the game shows the hunting mark "on"
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    And I set "Difficulty" to "Normal"
    And I set "Hunting mark" to "On"
    And I tap the game button "Done"
    And I tap the game button "Restart"
    Then the game runs on "normal"
    And the game shows the hunting mark "on"

  @GM-48 @mobile
  Scenario: The settings panel fits a phone upright, and on its side looks the same and scrolls
    Given I am playing "Spice Run" from the Dune book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the game panel fits without scrolling
    When I turn the phone to landscape
    Then the Settings panes are stacked with Done below them
    And the game panel stays on the screen and scrolls to Done

  @GM-49
  Scenario: Reaching a level's spice target shows the vision card, and a tap starts the next level
    Given I am playing "Spice Run" fast with one spice per level and a long vision card from the Dune book page
    When I wait for the storm to move in
    And I collect spice until the level is cleared
    Then the vision card shows and the run's clock is stopped
    When I tap the vision card until it goes
    Then level 2 is under way with the storm back at its start
    And the vision card was ended by the tap

  @GM-50
  Scenario: The game over screen names the level reached, the time played and the near misses
    Given I am playing "Spice Run" fast with one spice per level from the Dune book page
    When I wait for the run to end
    Then the game over screen says "Reached level 2", the time played and the near misses

  @GM-51
  Scenario: Level 2 is played at night, level 3 by day
    Given I am playing "Spice Run" fast with one spice per level from the Dune book page
    Then level 1 is played by day
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    Then level 2 is played at night
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    Then level 3 is played by day

  @GM-130
  Scenario: Each level has its own sand, with details on it; night falls on the sand at a night level and the ripples drift with the wind
    Given motion is allowed
    And I am playing "Spice Run" fast with one spice per level from the Dune book page
    Then the sand shows level 1's colour with details, by day
    And the sand's ripples drift with the wind
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    Then the sand shows level 2's colour with details, and night falls on it
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    Then the sand shows level 3's colour with details, by day

  @GM-131
  Scenario: With reduced motion night is there at once at a night level's start, and the ripples never drift
    Given the device prefers reduced motion
    And I am playing "Spice Run" fast from level 2 with one spice per level
    Then the sand is dark from the start of level 2
    And the sand's ripples never drift

  @GM-132
  Scenario: Things on the sand are lit by the one light: rocks in it by day, and at night moonlight with glints and shorter shadows
    Given I am playing "Spice Run" fast with one spice per level from the Dune book page
    Then each rock is painted in the light, with no moonlight by day
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    Then moonlight falls on the sand and on the rocks' rims, with glints, and the shadows are shorter than by day

  @GM-133
  Scenario: The storm's dust moves, sand blows on its wind and lightning strikes in it with thunder; what it takes goes under the sand
    Given motion is allowed
    And I am playing "Spice Run" fast by day with the storm in view and still worms
    Then the storm's dust moves and sand blows on the wind
    And the storm takes spice, which goes under the sand
    And lightning strikes in the storm, with thunder

  @GM-134
  Scenario: Spice pushes the storm back with a gust, and a new level sweeps the blown sand away
    Given motion is allowed
    And I am playing "Spice Run" fast by day with the storm in view, still worms and two spices per level
    When I collect a spice
    Then the storm's front slides back with a gust
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    Then level 2 starts with no blown sand on the field

  @GM-135
  Scenario: With reduced motion the storm's dust still moves, but there is no lightning, no thunder and no dust devil
    Given the device prefers reduced motion
    And I am playing "Spice Run" fast by day with the storm in view and still worms
    When I watch the storm longer than lightning and a dust devil take to come
    Then the storm's dust has moved, with no lightning, no thunder and no dust devil

  @GM-140
  Scenario: The frame round the play area follows the world: its stars turn when a level is cleared, night falls on it, and the storm's dust gathers on it
    Given motion is allowed
    And I am playing "Spice Run" fast by day with the storm in view, still worms and two spices per level
    Then the frame is painted for level 1, by day
    And the frame gathers dust as the storm comes closer
    And the bank of sand under the top bar drifts
    When I collect spice until the level is cleared
    Then the frame's corner stars have turned once
    When I tap the vision card until it goes
    Then the frame is painted for level 2, and night falls on it

  @GM-141
  Scenario: With reduced motion nothing on the frame moves
    Given the device prefers reduced motion
    And I am playing "Spice Run" fast from level 2 with one spice per level
    Then the frame is painted for level 2, and night falls on it
    When I collect spice until the level is cleared
    Then nothing on the frame moves

  @GM-142
  Scenario: Turning the phone while the vision card shows paints the frame anew at once
    Given I am playing "Spice Run" fast with one spice per level from the Dune book page
    When I collect spice until the level is cleared
    And I turn the phone to landscape
    Then the frame is painted for the turned phone, still on the vision card

  @GM-136
  Scenario: Spice lies there as a level starts; picked up, it sends grains to the counter, and a new piece comes with a puff
    Given motion is allowed
    And I am playing "Spice Run" fast from level 1 with two spices per level and still worms
    Then the spice of the level lies there with no puff
    When I walk to a spice and pick it up
    Then its grains fly to the counter
    And a new piece appears with a puff

  @GM-139
  Scenario: The counter shows when one spice is left to gather, and is as usual again in the next level
    Given motion is allowed
    And I am playing "Spice Run" fast from level 1 with two spices per level and still worms
    When I walk to a spice and pick it up
    Then the counter shows that one is left to gather
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    Then the counter is as usual again in level 2, with nothing in the air

  @GM-137
  Scenario: A rich patch bursts out of the sand in a blow and leaves a stain, and both are gone when the patch is
    Given motion is allowed
    And I am playing "Spice Run" fast from level 8 with a rich patch that comes at once and fades soon
    When the rich patch appears
    Then a spice blow shows, over a stain on the sand
    And the blow and the stain are gone once the patch is

  @GM-138
  Scenario: With reduced motion spice has no glints, puffs, flying grains or blow; a rich patch's stain stays
    Given the device prefers reduced motion
    And I am playing "Spice Run" fast from level 8 with a rich patch that comes at once and fades soon
    When the rich patch appears
    Then only its stain shows on the sand
    When I walk to a spice and pick it up
    And I wait longer than a glint takes to come
    Then spice has had no glint, puff, flying grain or blow

  @GM-53
  Scenario: From level 1 rocks lie on the sand; the worm cannot go onto them, so standing on rock is safe
    Given I am playing "Spice Run" fast from level 1 with a worm that always hears me and dives quickly
    Then rocks lie on the sand, away from the spice and from where the worm surfaced
    When I walk onto a nearby rock and stay there while the worm hunts me
    Then the worm never went onto a rock and came round to the rock I am on
    And I am still alive on the rock
    And the worm never dived

  @GM-54
  Scenario: In level 3 the worm dives while it roams and comes up behind a warning ring, away from me and never on rock
    Given I am playing "Spice Run" fast from level 3 with a worm that never hears me and dives quickly
    When I walk onto a nearby rock and stay there while the worm roams
    Then the worm dived while it roamed and came up behind a warning ring, away from me and never on a rock

  @GM-129
  Scenario: The worm's body follows its head; it dives into a hole, only a hump shows while it is under, and it comes up out of a crater
    Given I am playing "Spice Run" fast from level 3 with a worm that never hears me and dives quickly and stays under a while
    When I walk onto a nearby rock and stay there while the worm roams
    Then the worm's body followed its head while it was above the sand
    And while the worm was under the sand no body showed once it had slid in, and a hump showed only then
    And the worm dived into a hole and came up out of a crater

  @GM-55
  Scenario: In level 3 the worm does not dive while it hunts
    Given I am playing "Spice Run" fast from level 3 with a worm that always hears me and dives quickly
    When I walk onto a nearby rock and stay there while the worm hunts me
    Then the worm never dived

  @GM-56
  Scenario: From level 4 the worm dives while it hunts, and under the sand it cannot take me
    Given I am playing "Spice Run" fast from level 4 with a worm that always hears me and dives quickly and stays under
    When I stand still for a while
    Then the worm dived while it hunted me, passed under me, and I am still alive

  @GM-57
  Scenario: The card before level 5 names the faster worm, and from level 5 the hunting worm is faster
    Given I am playing "Spice Run" fast from level 4 with one spice per level
    Then level 4 has the usual worm
    When I collect spice until the level is cleared
    Then the vision card names "The worm is faster now"
    When I tap the vision card until it goes
    Then level 5 has the faster worm

  @GM-58
  Scenario: The card before level 6 names the water and the sharper hearing, and both start in level 6
    Given I am playing "Spice Run" fast from level 5 with one spice per level
    Then level 5 has no water and the usual hearing
    And the HUD shows the level and its spice
    When I collect spice until the level is cleared
    Then the vision card names "A flask of water; the worm listens closer"
    When I tap the vision card until it goes
    Then level 6 has a flask of water on the sand and the sharper hearing
    And the HUD shows the level and its spice
    And the hearing mark on the noise meter has moved down

  @GM-59
  Scenario: I pick up the flask and pour it; a worm that reaches the puddle is stuck there and cannot take me
    Given motion is allowed
    And I am playing "Spice Run" fast from level 6 with a slow worm that always hears me and never dives
    When I walk to the flask
    Then I carry the water
    When I tap the play area
    Then I still carry the water
    When I tap the "water" button
    Then a puddle lies where I stand and I no longer carry the water
    And the water is drawn falling as drops into its puddle
    When I stand still until the worm reaches the puddle
    Then the worm is stuck at the puddle, above the sand, and I am still alive
    And the stuck worm is drawn coiled
    And the damp patch is drawn under it

  @GM-60
  Scenario: The card before level 7 names the second worm and the device, and in level 7 a second worm surfaces a while in, away from me and from the first
    Given I am playing "Spice Run" fast from level 6 with one spice per level and a second worm that comes soon
    Then level 6 keeps one worm
    When I collect spice until the level is cleared
    Then the vision card names "Two worms now, and a device among the rocks"
    When I tap the vision card until it goes
    Then level 7 starts with one worm
    When I wait for the second worm
    Then a second worm surfaced away from me and from the first worm

  @GM-61
  Scenario: In level 7 both worms hunt me by my noise, and neither can reach me on rock
    Given I am playing "Spice Run" fast from level 7 with a worm that always hears me and never dives and a second worm that comes soon
    When I walk onto a nearby rock and stay there while the worm hunts me
    Then both worms hunted me and never went onto a rock
    And I am still alive on the rock

  @GM-64
  Scenario: In level 7 I pick up the device among the rocks and plant it; both worms go for it instead of my noise, and one swallows it
    Given I am playing "Spice Run" fast from level 7 with a worm that always hears me and never dives and a second worm that comes soon and a device that beats long
    When I pick up the device among the rocks
    Then I carry the device and the device button shows
    When I step off the rock and tap the "device" button
    Then the device beats where I stood and I no longer carry it
    When I walk onto a nearby rock and stay there
    Then while the device beat both worms went for it and not for me
    When I wait for a worm to reach the device
    Then the device is gone, swallowed by a worm, and I am still alive

  @GM-65
  Scenario: When the device runs out, both worms go back to hunting me by my noise
    Given motion is allowed
    And I am playing "Spice Run" fast from level 7 with still worms that always hear me and a second worm that comes soon and a device that beats briefly
    Then a soft ring spreads from the device on its rock
    When I pick up the device among the rocks
    And I step off the rock and press "E"
    Then the device beats where I stood and I no longer carry it
    And both worms go for the device
    And each thump sends out a ring in the sand, with the device hammering and sinking deeper
    When I wait for the device to run out
    Then both worms hunt me by my noise again
    And the device has left a dent in the sand

  @GM-158
  Scenario: With reduced motion the device neither hammers nor throws up sand, but each thump still sends out its ring
    Given the device prefers reduced motion
    And I am playing "Spice Run" fast from level 7 with still worms that always hear me and a second worm that comes soon and a device that beats briefly
    Then the ring round the device on its rock stands still
    When I pick up the device among the rocks
    And I step off the rock and press "E"
    Then the device beats where I stood and I no longer carry it
    And each thump sends out a ring in the sand, with the device standing still and nothing thrown up
    When I wait for the device to run out
    Then the device has left a dent in the sand

  @GM-62
  Scenario: With the playtest tools on, a run can start at a later level, and such a test run saves no best score
    Given the playtest tools are switched on
    And I am playing "Spice Run" fast from the Dune book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the settings offer only "Sound, Vibration, Difficulty, Joystick size, Silent ring, Buttons, Hunting mark, Start at level"
    And the setting "Start at level" is "1"
    And the setting "Start at level" is a custom row
    When I step "Start at level" to "4"
    And I tap the game button "Done"
    And I tap the game button "Restart"
    Then the run is under way in level 4
    When I wait for the run to end
    Then the game over screen says the best score is not saved
    When I tap the game button "← Book"
    Then the game panel shows no best score

  @GM-66
  Scenario: The card before level 8 names the storm waves and the rich spice; level 7 has a steady storm and level 8 starts in a lull
    Given I am playing "Spice Run" fast from level 7 with one spice per level
    Then level 7 has a steady storm
    When I collect spice until the level is cleared
    Then the vision card names "The storm comes in waves; rich spice glints far off"
    When I tap the vision card until it goes
    Then level 8 starts with the storm in a lull

  @GM-67
  Scenario: In level 8 a warning comes before every surge, and the storm moves faster in a surge than in a lull
    Given I am playing "Spice Run" fast from level 8 with a short storm cycle and a still worm
    When I watch the storm for two cycles
    Then a warning came before every surge, and every surge was followed by a lull
    And the storm moved faster in each surge than in the lulls
    And the wind gathered and the surge broke, by sound

  @GM-68
  Scenario: In level 8 a spice picked up during a surge still pushes the storm back
    Given I am playing "Spice Run" fast from level 8 with a long storm surge and a still worm
    When I wait for the storm to surge
    And I collect a spice while the storm surges
    Then the storm was pushed back when I picked it up, during the surge

  @GM-69
  Scenario: Level 7 has no rich spice patch; in level 8 one appears, of 3 to 5 pieces, none on rock or in the storm
    Given I am playing "Spice Run" fast from level 7 with one spice per level and a rich patch that comes at once
    Then no rich patch appears in level 7
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    Then a rich patch appears in level 8 with 3 to 5 pieces, none on rock or in the storm
    And the rich patch announced itself by sound

  @GM-70
  Scenario: In level 8 every piece of a rich patch I pick up counts toward the level target
    Given I am playing "Spice Run" fast from level 8 with a rich patch that comes at once and no other spice
    When the rich patch appears
    And I pick up every piece of the rich patch
    Then each piece counted toward the level target and the score, and the patch is gone
    And each piece played the rich spice chime

  @GM-71
  Scenario: In level 8 a rich patch I leave alone fades and is gone, and no other comes in that level
    Given I am playing "Spice Run" fast from level 8 with a rich patch that comes at once and fades soon
    When the rich patch appears
    Then it is gone once it fades, and no other rich patch comes in this level

  @GM-72
  Scenario: A hunting worm that only just misses me counts as a near miss, with its sound and buzz
    Given I am playing "Spice Run" fast from level 1 with a worm that always hears me and never dives and a wide near-miss range
    When I stand still until the hunting worm is close, then run away from it
    Then one near miss was counted and I am still alive
    And the sound log includes "near-miss, vibrate:near-miss"

  @GM-73
  Scenario: A hunting worm close to me while I stand on rock is no near miss
    Given I am playing "Spice Run" fast from level 1 with a worm that always hears me and never dives and a wide near-miss range
    When I walk onto a nearby rock and stay there while the worm hunts me
    Then the worm came within the near-miss range of me on the rock, and no near miss was counted there

  @GM-128
  Scenario: The player faces the way it last moved, leaves footprints on foot, and crouches only while it walks silently
    Given I am playing "Spice Run" fast from level 1 with still worms that always hear me and never dives
    When I walk right with the arrow keys
    Then the player faces right and has left footprints
    And it was crouched as it moved
    When I run left with the arrow keys
    Then the player faces left and has left footprints
    And it was upright as it moved
    When I walk up with the arrow keys, then stand still
    Then the player still faces up
    And it stands upright, holding no lines

  @GM-74
  Scenario: Level 8 has no visions; in level 9 a spice brings a vision
    Given I am playing "Spice Run" fast from level 8 with a vision at every spice and still worms
    When I collect spice until the level is cleared
    Then no vision came in level 8
    And the vision card names "The spice opens your eyes; the worm searches longer"
    When I tap the vision card until it goes
    And I collect a spice and watch the vision
    Then the sound log includes "vision"

  @GM-76
  Scenario: In level 9 a vision shows the route each worm will take, and they take it
    Given I am playing "Spice Run" fast from level 9 with two worms that roam but never hear me, and a spice I pick up at once
    When I watch the vision that comes at once
    Then the vision showed a route for each worm, starting at its head
    And each worm kept to the route its vision showed while the vision lasted

  @GM-75
  Scenario: In level 9 time runs slower while a vision shows, and at full speed again after it
    Given I am playing "Spice Run" fast from level 9 with a long vision at every spice and still worms
    When I collect a spice and watch the vision and a while after it
    Then game time ran slower in the middle of the vision than after it

  @GM-77
  Scenario: In level 8 a hunting worm that loses me gives up as soon as it reaches where it last heard me
    Given I am playing "Spice Run" fast from level 8 with a worm that never dives and no other worm
    When I make a noise until the worm hunts me, then walk quietly away from where it heard me
    Then the worm went back to roaming as soon as it reached where it heard me

  @GM-78
  Scenario: In level 9 a hunting worm that loses me keeps searching where it last heard me, then roams
    Given I am playing "Spice Run" fast from level 9 with a worm that never dives and no other worm
    When I make a noise until the worm hunts me, then walk quietly away from where it heard me
    Then the worm kept hunting round where it heard me after it got there, then roamed

  @GM-79
  Scenario: Level 9 has no riding; the card before level 10 names it
    Given I am playing "Spice Run" fast from level 9 with one spice per level
    Then level 9 has no riding
    When I collect spice until the level is cleared
    Then the vision card names "Climb onto the worm and ride"
    When I tap the vision card until it goes
    Then level 10 has riding

  @GM-80
  Scenario: In level 9 a worm stuck in the water offers no ride
    Given I am playing "Spice Run" fast from level 9 with a slow worm that always hears me and stays stuck
    When I walk to the flask
    And I tap the "water" button
    And I stand still until the worm reaches the puddle
    Then the worm is stuck at the puddle, above the sand, and I am still alive
    And no Ride button shows

  @GM-81
  Scenario: In level 10 I ride a worm stuck in the water, steer it to sweep up spice, and dismount
    Given motion is allowed
    And I am playing "Spice Run" fast from level 10 with a slow worm that always hears me and stays stuck, and long rides
    When I walk to the flask
    And I tap the "water" button
    Then no Ride button shows
    When I stand still until the worm reaches the puddle
    Then a Ride button shows
    And it shows its word and pulses
    When I tap the "ride" button
    Then I ride the worm that was stuck, on its head
    And the sound log includes "ride, vibrate:ride"
    When I steer the worm to the nearest spice
    Then the spice counted while I still ride
    And its grains fly to the counter
    When I steer the worm down
    Then I face the worm's way and have left no footprints since I climbed on
    And I held the hook lines and pulled in the one on the side the worm turned to
    When I tap the "dismount" button
    Then I am on foot and the worm I rode is going under the sand
    And it stands upright, holding no lines

  @GM-82
  Scenario: In level 10 a ride ends by itself: a warning, then the worm dives and drops me, and the other worm never hunts me meanwhile
    Given I am playing "Spice Run" fast from level 10 with a slow worm that always hears me and stays stuck, a second worm, and short rides
    When I walk to the flask
    And I tap the "water" button
    And I stand still until a worm reaches the puddle
    And I press R and wait for the ride to end
    Then the other worm did not hunt me while I rode, and I am still alive
    And I am on foot and the worm I rode is going under the sand
    And the sound log includes "ride-warn, ride-off"

  @GM-83
  Scenario: In level 10 riding into the storm ends the run
    Given I am playing "Spice Run" fast from level 10 with a slow worm that always hears me and stays stuck, long rides and the storm close
    When I walk to the flask
    And I tap the "water" button
    And I stand still until the worm reaches the puddle
    And I tap the "ride" button
    And I steer the worm up into the storm
    Then the game over screen is headed "Lost in the storm"

  @GM-84
  Scenario: In level 10 a surfaced worm close by offers a ride only once I am silent
    Given I am playing "Spice Run" fast from level 10 with a still worm that never hears me
    When I run up to the worm and stop close to it
    Then no Ride button shows while my noise dies away
    When I stand still until I am silent
    Then a Ride button shows
    When I press R
    Then I ride the worm, on its head

  @GM-63 @mobile
  Scenario: With the playtest tools on, the settings panel still fits a phone upright, and on its side looks the same and scrolls
    Given the playtest tools are switched on
    And I am playing "Spice Run" from the Dune book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the game panel fits without scrolling
    When I turn the phone to landscape
    Then the Settings panes are stacked with Done below them
    And the game panel stays on the screen and scrolls to Done

  @GM-154
  Scenario: While the worm hears me the noise meter glows hot and its bars ripple, and a ripple goes out where my thumb landed
    Given motion is allowed
    And I am playing "Spice Run" fast from level 1 with two spices per level and still worms that hear me
    When I drag far to the left on the play area and hold
    Then the noise meter glows hot and its bars ripple
    And one ripple went out where my thumb landed
    When I let go and wait until I am silent
    Then the noise meter has cooled

  @GM-155
  Scenario: With reduced motion the noise meter still glows hot, but nothing on the HUD ripples or shimmers
    Given the device prefers reduced motion
    And my best score in Spice Run is 1
    And I am playing "Spice Run" fast from level 1 with three spices per level and still worms that hear me
    When I drag far to the left on the play area and hold
    Then the noise meter glows hot and its bars stand still
    When I let go and wait until I am silent
    And I gather 2 spices
    Then no ripple or gold shimmer has shown

  @GM-156
  Scenario: A gold shimmer crosses the spice count once, as I pass my best score
    Given motion is allowed
    And my best score in Spice Run is 1
    And I am playing "Spice Run" fast from level 1 with four spices per level and still worms that hear me
    When I gather 1 spice
    Then the gold shimmer has crossed the count 0 times
    When I gather 1 spice
    Then the gold shimmer has crossed the count 1 time
    When I gather 1 spice
    Then the gold shimmer has crossed the count 1 time

  @GM-157
  Scenario: A button shows its word the first time it appears in a run, and only its picture after that
    Given I am playing "Spice Run" fast from level 6 with one spice per level and still worms that hear me
    When I walk to the flask
    Then the "water" button shows its word
    When I collect spice until the level is cleared
    And I tap the vision card until it goes
    And I walk to the flask
    Then the "water" button shows only its picture

  @GM-14 @manual
  Scenario: Playtest on the phone (Motorola Edge 30)
    Given the installed app with games (beta) switched on
    When I play Spice Run a few times in portrait and once in landscape
    Then it starts in about a second and plays smoothly
    And the joystick feels right (no drift, speed easy to control)
    And the noise and worm rule is understandable without explanation
    And a run lasts 2 to 5 minutes
    And the vision card between levels is easy to read and does not stay too long
    And at night the player, the spice and the noise meter are easy to read, and the worm is harder to see but still noticeable
    And the figure in the stillsuit reads clearly by day and at night, front, side and back, it turns and changes pose smoothly, its steps, footprints and puffs show how fast I move, its crouch shows that I am silent, and it plays as smoothly as before
    And the rock frame round the play area looks natural and soft by day, at night and near the storm, its sand and shade never hide anything I need, its drifting sand and turning stars never pull my eye from the worm, and turning the phone or starting a level never stutters
    And the noise meter, the level and the count are easy to read at a glance by day, at night and under the storm, the smaller buttons are easy to hit and their pictures clear without a word, the hearing mark and the hot glow explain themselves, and nothing on the HUD pulls my eye from the worm
    And rocks are easy to tell from the sand by day and at night, and it is clear that the worm cannot reach me on them
    And from level 3 I can follow the worm under the sand (the small wave above it and its rumble), and the ring warns me in time before it comes up
    And from level 5 the hunting worm feels faster, hard but still fair
    And from level 6 the flask is easy to spot by day and at night, a tap pours it without moving me, and a worm stuck in the puddle is clear to see and hear
    And the flask, the water and the device look natural and soft by day, at night and near the storm, the device is easy to spot on its rock, the damp patch shows where the water still works, and the device's rings and the time it has left are clear and never look like a worm's
    And from level 7 I can tell the two worms apart by ear (the second deeper), and two worms are hard but still fair
    And from level 8 I notice every storm surge coming, by the wind and by the front, in time to step back, and the waves are hard but still fair
    And the worm looks half buried in the sand, not lying on top of it, on every level's sand and at night, and its head and rings are still easy to follow
    And the storm's front is as easy to read as before by day, at night and in a surge, its lightning and thunder never feel like a warning, and a dust devil never looks like a worm's sign
    And from level 8 I notice a rich spice patch when it appears, by sight and by its shimmer, by day and at night, and going for it feels like a risk worth weighing
    And from level 9 a vision is clear by sight and sound, by day and at night, its routes are easy to follow and help me pick a way, and the slow motion feels like a reward, not an interruption
    And from level 9, when I go quiet, I can see and hear the worm searching where it last heard me, and slipping away still feels possible
    And from level 10 a worm stuck in the water clearly invites a ride, the Ride button is easy to reach, steering the worm feels in control, the warning before it dives is clear, and getting off leaves me a fair chance; standing on its back with a hook line in each hand looks right and shows which way it turns; creeping up silently to a surfaced worm to climb on feels tense but possible
    And a near miss is noticeable by sound, buzz and the spray of sand, without being annoying, and it comes only when the worm really nearly had me
    And the game-over line (level, time, near misses) is easy to read
    And pause, going to the background and coming back work
    And "Back to book" is always reachable
    And it works offline after the first play
    And the sounds are clear on the phone speaker, balanced, and not annoying after a few runs
    And I can tell how close the worm is, and when it hears me, by sound alone
    And the vibrations are noticeable but not too much
    And Easy and Hard (Settings) feel clearly easier and harder than Normal
    And I would play it again
