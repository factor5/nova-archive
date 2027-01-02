Feature: Wildward (Deathworld)
  As a reader of Deathworld
  I want to play Wildward
  So that I can try to protect a town by steering wild creatures instead of shooting them

  The game is built in steps (games/deathworld/README.md sections 10 and 20); so far two lights, from the second wave a siren, from the fifth a
  barricade, from the seventh a trap and from the eighth a second siren steer Grazers and Hunters through the first twelve waves of a story, from the sixth a Guardian lives on the map, and in the ninth, the eleventh and the twelfth two Burrowers dig under it, and in the twelfth a giant comes that nothing stops. From the seventh wave Sam watches and says what the animals felt, and from the tenth red waves from the town's own tools make animals angry. The rules of the map, the creatures, the tools and the waves are tested in Node (tests/sim/); these
  scenarios check that they reach the screen and that taps reach them.

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-168 @smoke
  Scenario: The map, the panel and the key are on the screen, also after a restart
    Given I am playing "Wildward" from the Deathworld book page
    Then the whole map is on the screen beside or above the panel
    And no text on the game screen can be selected
    When I tap "Key" under the map
    Then the key has a picture for "Grazers, Hunter, Its goal, Calm, Alarmed, Way in, Way out, Town gate, Dead end, Bridge, Meadow, Forest, Rock, Soft soil"
    When I tap "Close the key" under the map
    Then the key is closed
    When I tap the game button "Pause"
    And I tap the game button "Start chapter 1 again"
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
    Then the tool "Siren" says "2 blasts"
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
    And an earlier "Wildward" game has saved chapters that start with 20, 23 people
    And I open the start screen of "Wildward"
    When I tap the game button "Continue"
    And I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the settings offer only "Sound, Vibration, Start at wave"
    And the setting "Start at wave" is "Off"
    When I tap "5" in the setting "Start at wave"
    And I tap the game button "Done"
    And I tap the game button "Start chapter 2 again"
    Then the map looks as in wave 5
    And the card "Before the next night" lies over the map
    When I choose "Mended gates" of the two offers
    Then the card "Day 58" lies over the map
    When I tap "Go on" under the map
    Then no card lies over the map
    When I tap "Start wave 5" under the map
    Then the wave under way is 5
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    And I tap "1" in the setting "Start at wave"
    And I tap the game button "Done"
    And I tap the game button "Restart"
    Then the card "Day 3" lies over the map
    And 20 people live in the town

  @GM-185 @mobile
  Scenario: The diary opens each wave with the hint one tap away, and after a chapter the player can stop and go on later
    Given I am playing a "Wildward" story of two short chapters
    Then the card "Day 3" lies over the map
    And I have only the tools "Light 1, Light 2"
    When I tap "How do the lights work?" on the card
    Then the card "How do the lights work?" lies over the map
    When I tap "Got it" under the map
    Then no card lies over the map
    When I tap "Start wave 1" under the map
    Then the report says "nobody lost" and lists 1 creature
    When I tap "End the chapter" under the map
    Then the card "Day 20" lies over the map
    And the card says "End of chapter 1: Arrival"
    And the card says "We are all still here."
    And the card says "Your game is saved."
    When I tap "Stop here" on the card
    Then the start screen offers "Continue, New game, Choose a chapter"
    When I tap the game button "Leave the game"
    Then the game screen is closed
    When I tap Play
    And I tap the game button "Continue"
    Then the card "Day 34" lies over the map
    And I have only the tools "Light 1, Light 2, Siren"
    And more people live in the town than the 20 at the start

  @GM-186 @mobile
  Scenario: A finished chapter can be played again from the start screen, which says first what that replaces
    Given an earlier "Wildward" game has saved chapters that start with 20, 23 people
    And I open the start screen of a "Wildward" story of two short chapters
    When I tap the game button "Choose a chapter"
    Then the start screen offers "Chapter 2: Steel, Chapter 1: Arrival"
    And the start screen says "Your saved game stays as it is until you finish a chapter again."
    When I tap the game button "Back"
    Then the start screen offers "Continue, New game, Choose a chapter"
    When I tap the game button "Choose a chapter"
    And I tap the game button "Chapter 1: Arrival"
    Then the card "Day 3" lies over the map
    And 20 people live in the town
    And the map looks as in wave 1

  @GM-187 @mobile
  Scenario: A lost chapter starts again with the people it had
    Given an earlier "Wildward" game has saved chapters that start with 20, 1 people
    And I open the start screen of a "Wildward" story whose second chapter is lost
    When I tap the game button "Continue"
    And I tap "Go on" under the map
    And I tap "Start wave 2" under the map
    Then the game is over with "The town is empty" and 0 people
    And the game over screen says "The next page is empty."
    When I tap the game button "Start chapter 2 again"
    Then the card "Day 34" lies over the map
    And 1 person lives in the town

  @GM-188 @mobile
  Scenario: The game waits while a tool is moved during a wave
    Given I am playing a "Wildward" wave of one herd from the north
    When I place "Light 1" on the junction "a"
    And I tap "Start wave 1" under the map
    Then the wave goes on
    When I tap "Move a tool (2 left)" under the map
    Then the wave waits
    When I tap "Do not move" under the map
    Then the wave goes on
    When I pick up the tool on the junction "a" and hold it
    Then the wave waits
    When I let the tool go on the junction "c"
    Then "Light 1" stands on the junction "c"
    And the wave goes on
    When I pick up the tool on the junction "c" and hold it
    And I press the key "p"
    And I press the key "p"
    Then the game is running
    And the wave goes on
    And "Light 1" stands on the junction "c"

  @GM-189 @mobile
  Scenario: A second group stays announced at its way in until it comes, blinks before that, and brings one more move
    Given I am playing a "Wildward" wave whose second group comes from the east
    Then the way in "north" shows "5" and the way in "east" shows "3"
    When I tap "Start wave 1" under the map
    Then only the way in "east" shows what is still to come, "3"
    And I have 2 moves in this wave
    And the way in "east" blinks before the second group comes
    And I have 3 moves in this wave
    And no way in shows anything more

  @GM-190 @mobile
  Scenario: The start screen is the diary's first page for a new player only, and its last page comes before the result
    Given I open the start screen of a "Wildward" story of two short chapters
    Then the start screen tells the diary's first page and no rules
    And the start screen offers "Start"
    Given an earlier "Wildward" game has saved chapters that start with 20, 23 people
    When I tap the game button "Leave the game"
    And I tap Play
    Then the start screen tells nothing of the diary
    And the start screen offers "Continue, New game, Choose a chapter"
    When I tap the game button "Continue"
    And I tap "Go on" under the map
    And I tap "Start wave 2" under the map
    Then the report says "nobody lost" and lists 1 creature
    When I tap "End the chapter" under the map
    Then the card "Day 77" lies over the map
    And the card says "There are no new names on the wall."
    When I tap "See the result" under the map
    Then the game is over with "The town still stands" and 23 people
    When I tap the game button "Start screen"
    Then the start screen offers "New game, Choose a chapter"

  @GM-191 @mobile
  Scenario: A new game opens the diary's first page, and says there what happens to the saved one
    Given an earlier "Wildward" game has saved chapters that start with 20, 25, 30 people
    And I open the start screen of a "Wildward" story of two short chapters
    Then the start screen says "You have played all the chapters there are so far."
    When I tap the game button "New game"
    Then the start screen tells the diary's first page
    And the start screen says "Your saved game stays as it is until you finish a chapter again."
    When I tap the game button "Start"
    Then the card "Day 3" lies over the map
    And 20 people live in the town

  @GM-192 @mobile
  Scenario: The town builds one of two things between waves, and both the help and the harm are still there after a break
    Given I am playing a "Wildward" story with offers
    When I tap "Go on" under the map
    And I tap "Start wave 1" under the map
    Then the report says "nobody lost" and lists 1 creature
    When I tap "Prepare the next wave" under the map
    Then the card "Before the next night" lies over the map
    And only the offer "A turret at a gate" is marked as harmful
    And nothing is built before I choose
    When I choose "A turret at a gate" of the two offers
    Then the card "Day 9" lies over the map
    And the card says "There is a gun over the gate now."
    And a turret stands at one gate
    When I tap "Go on" under the map
    And I tap "Start wave 2" under the map
    Then the report says "nobody lost" and lists 1 creature
    When I tap "End the chapter" under the map
    And I tap "Stop here" on the card
    And I tap the game button "Continue"
    Then a turret stands at one gate
    And the valley is as dark as harm can make it
    And the way in "north" shows "5" and the way in "west" shows "1"
    When I choose "Wheels" of the two offers
    And I tap "Go on" under the map
    And I tap "Start wave 3" under the map
    Then I have 3 moves in this wave

  @GM-193 @mobile
  Scenario: A fire that the town chooses is marked on a small map before, and on the real one after
    Given I am playing a "Wildward" story with a fire to choose
    When I tap "Go on" under the map
    And I tap "Start wave 1" under the map
    Then the report says "nobody lost" and lists 1 creature
    When I tap "Prepare the next wave" under the map
    Then each of the two offers shows its place on a small map
    And 4 forests stand
    When I choose "A fire in the forest" of the two offers
    Then the card says "We burned the forest"
    And 3 forests stand
    When I tap "Go on" under the map
    Then the forest that burned is black and another one still green

  @GM-194 @mobile
  Scenario: The phone's back button goes one step back each time, from a wave to the pause, to the start screen and out of the game
    Given an earlier "Wildward" game has saved chapters that start with 20, 23 people
    And I open the start screen of a "Wildward" story of two short chapters
    When I tap the game button "Choose a chapter"
    And I press the phone's back button
    Then the start screen offers "Continue, New game, Choose a chapter"
    When I tap the game button "Continue"
    And I tap "Go on" under the map
    And I tap "Start wave 2" under the map
    And I press the phone's back button
    Then the game is paused
    When I tap the game button "Resume"
    Then the game is running
    When I press the phone's back button
    Then the game is paused
    When I press the phone's back button
    Then the game asks before it goes to the start screen, "Chapter 2 will start from its first wave again."
    When I tap the game button "No, stay here"
    Then the game is paused
    When I press the phone's back button
    Then the game asks before it goes to the start screen, "Chapter 2 will start from its first wave again."
    When I press the phone's back button
    Then the start screen offers "Continue, New game, Choose a chapter"
    When I press the phone's back button
    Then the game screen is closed
    And the book page shows the game "Wildward" with a Play button

  @GM-195 @mobile
  Scenario: The pause leads to the start screen, and asks first only when something would be lost
    Given I open the start screen of a "Wildward" story of two short chapters
    When I tap the game button "Start"
    And I tap the game button "← Back"
    Then the game is paused
    When I tap the game button "Start screen"
    Then the start screen offers "Start"
    When I tap the game button "Start"
    And I tap "Go on" under the map
    And I tap "Start wave 1" under the map
    And I tap the game button "Pause"
    And I tap the game button "Start screen"
    Then the game asks before it goes to the start screen, "Chapter 1 will start from its first wave again."
    When I tap the game button "No, stay here"
    Then the game is paused
    When I tap the game button "Start screen"
    And I tap the game button "Go to the start screen"
    Then the start screen offers "Start"
    When I tap the game button "← Back"
    Then the game screen is closed

  @GM-204 @mobile
  Scenario: The barricade stands only on bridges and at dead ends, a tap closes it behind a herd, and then it is used up
    Given I am playing a "Wildward" wave of one herd from the north
    When I tap the tool "Barricade"
    Then only the places "bridge1, bridge2, bridge3, mouth1, mouth2" are free
    When I tap the junction "mouth1"
    And I drag "Light 1" from its button to the junction "hollow"
    Then "Light 1" stands on the junction "hollow"
    And "Barricade" stands on the junction "mouth1"
    When I tap "Start wave 1" under the map
    Then the herd stands at the junction "hollow"
    When I tap the junction "mouth1"
    Then the line under the map says "The dead end is closed, with a herd inside."
    And the tool "Barricade" says "Closed"
    When I tap the map at the junction "mouth1"
    Then the tool "Light 1" says "On"
    When I tap the tool "Light 1"
    Then the herd waits behind the barricade until it opens, and then leaves
    And the tool "Barricade" says "Used"

  @GM-206 @mobile
  Scenario: The trap takes one Grazer of a herd, its cries hold up a Hunter, and the second siren has blasts of its own
    Given I am playing a "Wildward" wave of one herd from the north, a Hunter long after it, and one more wave
    When I place "Trap" on the junction "a"
    Then the tool "Trap" says "Ready"
    When I place "Siren 2" on the junction "b"
    And I tap "Start wave 1" under the map
    Then the line under the map says "A Grazer is in the trap. Its cries draw the Hunters nearby."
    And the tool "Trap" says "Full"
    And the herd has 4 Grazers left
    And the Hunter sniffs at the trap
    When I tap the tool "Siren 2"
    Then the Hunter runs
    And the tool "Siren 2" says "2 blasts"
    And the tool "Siren" says "To place"
    And the report says that the herd lost one Grazer to the trap
    When I tap "Prepare the next wave" under the map
    Then the tool "Trap" says "Used"

  @GM-209 @mobile
  Scenario: The Guardian chases off a Hunter that comes into its place, and is hurt by that
    Given I am playing a "Wildward" wave of a herd and a Hunter that passes the Guardian
    When I tap "Start wave 1" under the map
    Then the line under the map says "The Guardian chased off a Hunter, and is hurt."
    And the report says "nobody lost" and lists 3 creatures
    And the report also says "Met the Guardian and left"
    And the report also says "Chased off a Hunter"

  @GM-210 @mobile
  Scenario: A light on the Guardian makes it growl until the light is switched off, and the siren enrages it
    Given I am playing a "Wildward" wave of a herd and a Hunter that passes the Guardian
    When I tap the tool "Light 1"
    And I tap the junction "h"
    Then the line under the map says "Light 1 shines on the Guardian there, and annoys it."
    When I place "Siren" on the junction "f"
    And I tap "Start wave 1" under the map
    Then the line under the map says "The Guardian growls at the light. Switch it off!"
    When I tap the tool "Light 1"
    Then the Guardian is quiet at home
    When I tap the tool "Siren"
    Then the line under the map says "The Guardian is enraged!"
    And the Guardian leaves its place

  @GM-212 @mobile
  Scenario: A Burrower is announced at the soft soil, digs at the gate and is shown in the report
    Given I am playing a "Wildward" wave of a herd and a Burrower
    Then the map shows "1" at the edge of the soft soil
    When I tap "Start wave 1" under the map
    Then the line under the map says "A Burrower digs under the soft soil."
    And the line under the map says "A Burrower digs at the gate. Sound the siren!"
    And the report says "nobody lost" and lists 2 creatures
    And the report also says "a gate and left"

  @GM-213 @mobile
  Scenario: The siren drives a Burrower back once, and the second blast sends it away before it reaches the gate
    Given I am playing a "Wildward" wave of a herd and a Burrower
    When I place "Siren" on the junction "k"
    And I tap "Start wave 1" under the map
    And the Burrower comes near the siren
    And I tap the tool "Siren"
    Then the line under the map says "The Burrower turns back, but it will try again."
    When the Burrower comes near the siren
    And I tap the tool "Siren"
    Then the line under the map says "The Burrower gives up and leaves."
    And the report says "nobody lost" and lists 2 creatures
    And the report also says "Was sent away by the siren and left"

  @GM-214 @mobile
  Scenario: Sam stands beside the gate and says after the wave what the animals felt
    Given I am playing a "Wildward" wave of a herd, with Sam in the town
    Then Sam stands beside the gate
    When I place "Siren" on the junction "a"
    And I tap "Start wave 1" under the map
    And I sound the siren when the herd is on the map
    Then the report says "nobody lost" and lists 1 creature
    And Sam says under the report "It hurts their ears."

  @GM-215 @mobile
  Scenario: The diary shows Sam's picture on the page on which he arrives, and not before
    Given the playtest tools are switched on
    And I open the start screen of "Wildward"
    When I tap the game button "Settings"
    And I tap "6" in the setting "Start at wave"
    And I tap the game button "Done"
    And I tap the game button "Start"
    And I choose "Wheels" of the two offers
    Then the diary's page "Day 71" is open without Sam's picture, and Sam is not in the town
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    And I tap "7" in the setting "Start at wave"
    And I tap the game button "Done"
    And I tap the game button "Restart"
    Then the diary's page "Day 92" is open with Sam's picture, and Sam is in the town

  @GM-217 @mobile
  Scenario: The siren sends out a red wave that makes the herd angry, and the key tells fear from anger
    Given I am playing a "Wildward" wave of a herd, with red waves
    Then the key shows "Calm, Afraid, Angry" of the moods
    When I place "Siren" on the junction "a"
    And I tap "Start wave 1" under the map
    And I sound the siren when the herd is on the map
    Then the herd is angry, after one red wave
    And the line under the map says "The red wave made a herd angry."
    And the herd calms down again

  @GM-219 @mobile
  Scenario: The giant breaks the gate, the weapons go down, and everything leaves without another person lost
    Given I am playing a "Wildward" wave of a herd and the giant, with Sam in the town
    Then the way in "north" announces something very big
    When I tap "Start wave 1" under the map
    Then the line under the map says "The ground shakes. Something very big is on the trail."
    And the giant stands in the gate
    And the line under the map says "The gate is broken. Sam looks up at you."
    When I put the weapons down
    Then the line under the map says "It is quiet."
    And no tool can be used
    And the report comes without another person lost
    And the report also says "Broke a gate and went back up the valley"
    And Sam says under the report "It only wanted to get past."

  @GM-220 @mobile
  Scenario: Who waits too long sees the dark ending, and goes back to the moment of the turn
    Given I am playing a "Wildward" wave of a herd and the giant, with Sam in the town
    When I tap "Start wave 1" under the map
    And I note how many people there are when the turn is offered
    Then the card says "The ship was made for twenty."
    And the valley is black
    When I tap "Go back to that night" under the map
    Then as many people are there as I noted
    And the valley is not black
    When I put the weapons down
    Then the report comes without another person lost
