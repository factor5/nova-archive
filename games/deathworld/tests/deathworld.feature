Feature: Wildward (Deathworld)
  As a reader of Deathworld
  I want to play Wildward
  So that I can try to protect a town by steering wild creatures instead of shooting them

  The game is built in steps (games/deathworld/README.md section 10); so far two lights and a siren steer Grazers and Hunters
  through six waves. The rules of the map, the creatures, the tools and the waves are tested in Node (tests/sim/); these
  scenarios check that they reach the screen and that taps reach them.

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-168 @smoke
  Scenario: The map, the panel and the key are on the screen, also after a restart
    Given I am playing "Wildward" from the Deathworld book page
    Then the whole map is on the screen beside or above the panel
    When I tap "Key" under the map
    Then the key has a picture for "Grazers, Hunter, Its goal, Calm, Alarmed, Way in, Way out, Town gate, Dead end, Bridge, Meadow, Forest, Rock, Soft soil"
    When I tap "Close the key" under the map
    Then the key is closed
    When I tap the game button "Pause"
    And I tap the game button "Restart"
    Then the game is running
    And the whole map is on the screen beside or above the panel

  @GM-169 @mobile
  Scenario: On a phone on its side the map lies a quarter turn round, and back upright it stands again
    Given I am playing "Wildward" from the Deathworld book page
    Then the map stands upright
    When I turn the phone to landscape
    Then the map lies on its side
    And the whole map is on the screen beside or above the panel
    And nothing on the game screen overflows horizontally
    When I turn the phone upright
    Then the map stands upright
    And the whole map is on the screen beside or above the panel

  @GM-175 @mobile
  Scenario: Grazers and Hunters come in with a wave, and a frightened herd runs
    Given I am watching the creatures of "Wildward"
    Then a herd of Grazers walks over the map
    And a Hunter comes in and a herd runs from it, alarmed
    When I turn the phone to landscape
    Then the map lies on its side
    And a creature shows where the game says it is
    And the browser console shows no errors or unhandled rejections

  @GM-176 @smoke @mobile
  Scenario: A light placed before the wave draws the herd, and switched off it lets it go
    Given I am playing a "Wildward" wave of one herd from the north
    Then the map shows "5" at the way in "north" and nothing at the others
    When I place "Light 1" on the junction "c"
    And I tap "Start wave 1" under the map
    Then the herd stands at the junction "c"
    When I tap the tool "Light 1"
    Then the tool "Light 1" says "Off"
    And the herd leaves the junction "c"

  @GM-177 @mobile
  Scenario: The siren has three blasts, and two moves are allowed during a wave
    Given I am playing a "Wildward" wave of one herd from the north
    When I place "Light 1" on the junction "a"
    And I place "Siren" on the junction "b"
    And I tap "Start wave 1" under the map
    Then the herd stands at the junction "a"
    When I tap the tool "Siren"
    Then the tool "Siren" says "2 blasts left"
    And the herd runs, alarmed
    When I tap "Move a tool (2 left)" under the map
    And I tap the tool "Light 1"
    And I tap the junction "c"
    Then "Light 1" stands on the junction "c"
    When I tap "Move a tool (1 left)" under the map
    And I tap the tool "Siren"
    And I tap the junction "d"
    Then "Siren" stands on the junction "d"
    And I can move no other tool

  @GM-181 @mobile
  Scenario: The wave runs twice as fast only while the speed button is held
    Given I am playing a "Wildward" wave of one herd from the north
    When I tap "Start wave 1" under the map
    Then the wave runs at 1 times the speed
    When I hold the speed button
    Then the wave runs at 2 times the speed
    When I let go of the speed button beside it
    Then the wave runs at 1 times the speed

  @GM-182
  Scenario: How to play has a picture beside every later line
    Given I am playing "Wildward" from the Deathworld book page
    When I tap the game button "Pause"
    And I tap the game button "How to play"
    Then How to play says "The ring round a creature is its patience"
    And every line of How to play after the first three has a picture

  @GM-178 @mobile
  Scenario: Surviving the last wave ends the run, and the people left are a new best score, whatever the first version had
    Given the first version, Deadly Zone, has left a best score of 999
    And I am playing a "Wildward" wave of one herd from the north
    When I tap "Start wave 1" under the map
    Then the report says "nobody lost" and lists 1 creature
    When I tap "See the result" under the map
    Then the game is over with "The town still stands" and 20 people
    And the run's record "Waves survived: 1 of 1" shows 1 of 1 marks filled, between the best score and the detail line
    And the best score is new

  @GM-179 @mobile
  Scenario: Hunters that get into the town end the run when nobody is left
    Given I am playing a "Wildward" wave of Hunters against a small town
    When I tap "Start wave 1" under the map
    Then the game is over with "The town is empty" and 0 people
    And the run's record "Waves survived: 0 of 1" shows 0 of 1 marks filled, between the best score and the detail line

  @GM-180 @mobile
  Scenario: A tool is moved by dragging it, twice during a wave, and a drag that ends nowhere changes nothing
    Given I am playing a "Wildward" wave of one herd from the north
    When I drag "Light 1" from its button to the junction "a"
    Then "Light 1" stands on the junction "a"
    When I tap "Start wave 1" under the map
    And I drag the tool on the junction "a" away from every junction
    Then "Light 1" stands on the junction "a"
    And the tool "Light 1" says "On"
    When I drag the tool on the junction "a" to the junction "c"
    Then "Light 1" stands on the junction "c"
    When I drag the tool on the junction "c" to the junction "b"
    Then "Light 1" stands on the junction "b"
    And I can move no other tool
    When I drag the tool on the junction "b" to the junction "a"
    Then "Light 1" stands on the junction "b"

  @GM-183 @mobile
  Scenario: After a wave the town, the land, the tools and the frame take their next look, and a new run starts with the first
    Given I am playing three "Wildward" waves of one herd each
    And I place "Light 1" on the junction "f"
    Then the map looks as in wave 1
    And the frame is peaceful
    When I tap "Start wave 1" under the map
    Then the report says "nobody lost" and lists 1 creature
    And the map looks as in wave 2
    When I tap "Prepare the next wave" under the map
    And I tap "Start wave 2" under the map
    Then the report says "nobody lost" and lists 1 creature
    And the map looks as in wave 3
    And the frame is wary
    When I tap "Prepare the next wave" under the map
    Then the town, the land and the button of "Light 1" are drawn in another way than before
    When I tap the game button "Pause"
    And I tap the game button "Restart"
    Then the game is running
    And the map looks as in wave 1
    And the frame is peaceful

  @GM-184
  Scenario: With the playtest tools on, a run can start at a later wave, as the town and the land look then
    Given the playtest tools are switched on
    And I am playing "Wildward" from the Deathworld book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the settings offer only "Sound, Vibration, Start at wave"
    And the setting "Start at wave" is "1"
    When I tap "5" in the setting "Start at wave"
    And I tap the game button "Done"
    And I tap the game button "Restart"
    Then the map looks as in wave 5
    When I tap "Start wave 5" under the map
    Then the wave under way is 5
