Feature: Icebreaker (Neuromancer)
  As a reader of Neuromancer
  I want to play Icebreaker
  So that I can crack core after core before the poison in my blood wins

  Game logic that could break silently. Tuning values are not tested (see games/README.md, 9.1).
  Runs use a fixed seed (test hook window.__gameTest). The rules on their own, and the
  generated grids, are tested in Node (tests/sim/).

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-33 @smoke
  Scenario: Solving a grid cracks the core, then the poison ends the run and the best score is kept
    Given I am playing "Icebreaker" very fast with seed 7 from the Neuromancer book page
    When I solve the grid
    Then the core is cracked, the score is 1 and the clock has more time
    And grid 2 is under way
    When I wait for the clock to run out
    Then the game over screen shows the score and "Play again"
    And the run ends with the heading "Out of time: the poison" and a tip
    When I go back out of the game
    Then the game panel shows the best score

  @GM-34 @mobile
  Scenario: Tapping a tile turns it a quarter turn
    Given I am playing "Icebreaker" from the Neuromancer book page
    When I tap a tile that is not locked
    Then that tile has turned a quarter turn clockwise

  @GM-35
  Scenario: A locked tile does not turn; press and hold spends an icebreaker on it
    Given I am playing "Icebreaker" fast with seed 7 from the Neuromancer book page
    When I solve grids until grid 3
    And I tap a locked tile
    Then that tile has not turned and is still locked
    When I press and hold that tile
    Then it is no longer locked and one icebreaker is spent
    And the sound log includes "strain, deny, brk, vibrate:brk"

  @GM-200
  Scenario: A line through the shard wins an icebreaker as the core cracks
    Given I am playing "Icebreaker" fast with seed 7 from the Neuromancer book page
    When I solve grids until grid 3
    And I join the shard to the line and solve the grid
    Then the grid card tells of the icebreaker I won
    And the sound log includes "shard, crack"
    And the new icebreaker sounds after the crack

  @GM-38
  Scenario: A live line that touches black ICE ends the run
    Given motion is allowed
    And I am playing "Icebreaker" very fast with seed 33 from the Neuromancer book page
    When I solve grids until grid 5
    And black ICE has gone live
    And I turn tiles so that the live line touches the black ICE
    Then the game over screen waits until the black ICE has struck
    And the run ends with the heading "Burned by black ICE" and a tip
    And the sound log includes "burn, vibrate:burn"

  @GM-39 @mobile
  Scenario: Turning the phone during a run keeps the game going
    Given I am playing "Icebreaker" from the Neuromancer book page
    When I turn the phone to landscape
    Then the run goes on with the whole grid and its case on the screen
    And the play area fills the wider screen

  @GM-40
  Scenario: Key moments play their sound and vibrate
    Given I am playing "Icebreaker" very fast with seed 7 from the Neuromancer book page
    When I solve the grid
    And I wait for the clock to run out
    Then the sound log includes "start, lock, join, run, crack, grid, bed, beat, dead"
    And the sound log includes "vibrate:start, vibrate:crack, vibrate:beat, vibrate:dead"

  @GM-42 @mobile
  Scenario: Tapping the grid card starts the next grid
    Given I am playing "Icebreaker" from the Neuromancer book page
    When I solve the grid
    And I tap the grid card until it goes
    Then grid 2 is under way
    And the card was ended by the tap

  @GM-160 @mobile
  Scenario: Starting before the pictures are made shows a loading bar while the clock waits
    Given the start screen of "Icebreaker" while its pictures are still being made
    When I tap the game button "Start"
    Then a loading bar shows and grows while the clock stands still
    When the pictures are made
    Then the loading bar goes and the clock runs
    And the browser console shows no errors or unhandled rejections

  @GM-161 @mobile
  Scenario: The core cracks only once the light has run the whole line to it
    Given motion is allowed
    And I am playing "Icebreaker" from the Neuromancer book page
    When I solve the grid
    Then the core does not crack before the light has reached it
    And the grid card shows
    And the sound log includes "release, lock, join, run, crack, vibrate:lock, vibrate:join"
    And the browser console shows no errors or unhandled rejections

  @GM-43 @smoke
  Scenario: The beta switch shows only while a game is in beta, and Icebreaker is released
    Then the About page offers the beta switch only if a game is in beta
    When I open the book page for "Neuromancer"
    Then the book page shows the game "Icebreaker" with a Play button

  @GM-41 @manual
  Scenario: Playtest on the phone (Motorola Edge 30)
    Given the installed app with games (beta) switched on
    When I play Icebreaker a few times in portrait and once in landscape
    Then the wait for the pictures on the first open does not bother, and it plays smoothly, also with several tiles turning
    And four quick taps, which take a while to settle, do not cost me the clock on a late grid
    And tapping tiles feels right, and the cells are big enough for a thumb on 6x6 grids
    And the goal (join the entry to the core) is understandable without explanation
    And locked ICE, black ICE and frost are each clear when they first appear, and the card names them
    And press and hold on a locked tile is easy to do on purpose and hard to do by accident
    And black ICE feels fair: the pulse gives enough warning
    And a run lasts 2 to 5 minutes
    And pause, going to the background and coming back work, also on the grid card
    And the arrow back is always reachable, and with the phone's back button it goes one step at a time
    And it works offline after the first play
    And the sounds are clear on the phone speaker and the tile click is not tiring
    And the heartbeat and its vibration are noticeable but not too much
    And each of the ten themes sounds like its world, and I note the ones I doubt
    And I would play it again

  @GM-162 @mobile
  Scenario: Difficulty is offered in Settings and reaches the next run
    Given I am playing "Icebreaker" from the Neuromancer book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the settings offer only "Sound, Vibration, Difficulty, Board"
    And the setting "Difficulty" is "Normal"
    And the game panel stays on the screen and scrolls to Done
    When I set "Difficulty" to "Hard"
    And I tap the game button "Done"
    And I tap the game button "Resume"
    Then the game runs on "normal"
    When I tap the game button "Pause"
    And I tap the game button "Restart"
    Then the game runs on "hard"

  @GM-163 @mobile
  Scenario: Network is the default theme; another one is kept and starts with the next run
    Given I am playing "Icebreaker" from the Neuromancer book page
    Then the game wears the theme "network"
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the setting "Board" is "Network"
    When I set "Board" to "Neon city"
    And I tap the game button "Done"
    And I tap the game button "Resume"
    Then the game wears the theme "network"
    When I tap the game button "Pause"
    And I tap the game button "Restart"
    Then the game wears the theme "neon"
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the setting "Board" is "Neon city"
    And the game panel stays on the screen and scrolls to Done
    And my Icebreaker theme is saved as "neon"

  @GM-164
  Scenario Outline: Every other theme plays through locked and black ICE to its end without errors
    Given motion is allowed
    And my Icebreaker theme is "<theme>"
    And I am playing "Icebreaker" very fast with seed 10 from the Neuromancer book page
    Then the game wears the theme "<theme>"
    When I solve grids until grid 3
    And I press and hold a locked tile
    And I solve grids until grid 5
    And black ICE has gone live
    And I turn tiles so that the live line touches the black ICE
    Then the game over screen waits until the black ICE has struck
    And the run ends with the heading "Burned by black ICE" and a tip
    And the sound log includes "release, lock, join, arm, bed, burn, vibrate:arm, vibrate:burn"
    And the browser console shows no errors or unhandled rejections

    Examples:
      | theme   |
      | foundry |
      | neon    |
      | glass   |
      | biomech |
      | synapse |
      | coolant |
      | plague  |
      | hollow  |
      | station |

  @GM-165
  Scenario: Opening the game fetches every theme's icon, so Settings shows them offline later
    Given the downloads of the theme icons are noted
    When I am playing "Icebreaker" from the Neuromancer book page
    Then the icon of every theme has been downloaded

  @GM-166
  Scenario: Themes whose icons cannot be downloaded show their names and can be chosen
    Given the theme icons cannot be downloaded
    And I am playing "Icebreaker" from the Neuromancer book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the Board row shows only the names of the boards
    When I set "Board" to "Neon city"
    Then my Icebreaker theme is saved as "neon"

  @GM-201
  Scenario: How to play explains each thing with a picture from the board in use
    Given I am playing "Icebreaker" from the Neuromancer book page
    When I tap the game button "Pause"
    And I tap the game button "How to play"
    Then How to play says "Win more with shards, or by cracking grids quickly"
    And each thing in How to play has its name and a picture of the "network" board

  @GM-202
  Scenario: How to play without its pictures still explains each thing
    Given the pictures for How to play cannot be downloaded
    And I am playing "Icebreaker" from the Neuromancer book page
    When I tap the game button "Pause"
    And I tap the game button "How to play"
    Then each thing in How to play has its name and no picture

  @GM-208
  Scenario: In Foundry linked tiles turn together, and How to play explains them
    Given my Icebreaker theme is "foundry"
    And I am playing "Icebreaker" fast with seed 7 from the Neuromancer book page
    When I solve grids until grid 2
    And I tap one of two linked tiles
    Then both have turned a quarter turn clockwise
    When I tap the game button "Pause"
    And I tap the game button "How to play"
    Then How to play also explains "Linked tiles", with a picture

  @GM-207
  Scenario: Each board keeps its own best score
    Given my best score in Icebreaker on Network is 5
    And my Icebreaker theme is "foundry"
    And I am playing "Icebreaker" very fast with seed 7 from the Neuromancer book page
    Then the top bar shows the best score 0
    When I solve the grid
    And grid 2 is under way
    And I wait for the clock to run out
    Then the game over screen says "New best score!" for the best score
    When I tap the game button "Settings"
    And I set "Board" to "Network"
    And I tap the game button "Done"
    And I tap the game button "Play again"
    Then the top bar shows the best score 5
    When I wait for the clock to run out
    Then the game over screen says "Best (Network): 5" for the best score
    When I go back out of the game
    Then the game panel shows "Best: 5"

  @GM-211
  Scenario: In Neon city the line runs along the arrows, and How to play explains one-way tiles
    Given my Icebreaker theme is "neon"
    And I am playing "Icebreaker" very fast with seed 7 from the Neuromancer book page
    When I solve grids until grid 2
    Then this grid has one-way tiles
    When I solve the grid
    Then grid 3 is under way
    When I tap the game button "Pause"
    And I tap the game button "How to play"
    Then How to play also explains "One-way tiles", with a picture

  @GM-216
  Scenario: In Black glass a dark tile opens when it is turned, and How to play explains dark tiles
    Given my Icebreaker theme is "glass"
    And I am playing "Icebreaker" very fast with seed 7 from the Neuromancer book page
    When I solve grids until grid 2
    And I tap a dark tile
    Then that tile has turned and is open
    When I solve the grid
    Then grid 3 is under way
    When I tap the game button "Pause"
    And I tap the game button "How to play"
    Then How to play also explains "Dark tiles", with a picture

  @GM-218
  Scenario: On Network the line crosses itself on the crossing tile, and How to play explains it
    Given my Icebreaker theme is "network"
    And I am playing "Icebreaker" very fast with seed 7 from the Neuromancer book page
    When I solve grids until grid 2
    Then the route of this grid runs twice through a crossing tile
    When I solve the grid
    Then grid 3 is under way
    When I tap the game button "Pause"
    And I tap the game button "How to play"
    Then How to play also explains "Crossing tile", with a picture

  @GM-221
  Scenario: In Biomech a brittle tile sets after its last turn, a hold frees it, and How to play explains brittle tiles
    Given my Icebreaker theme is "biomech"
    And I am playing "Icebreaker" very fast with seed 7 from the Neuromancer book page
    When I solve grids until grid 2
    And I turn a brittle tile until it sets
    And I press and hold the set tile
    Then that tile can be turned again and one icebreaker is spent
    When I solve the grid
    Then grid 3 is under way
    When I tap the game button "Pause"
    And I tap the game button "How to play"
    Then How to play also explains "Brittle tiles", with a picture

  @GM-222
  Scenario: In Synapse the line has to reach two cores at once, and How to play explains them
    Given my Icebreaker theme is "synapse"
    And I am playing "Icebreaker" very fast with seed 7 from the Neuromancer book page
    When I solve grids until grid 2
    And my line reaches only the first of two cores
    Then the grid is not cracked
    When I solve the grid
    Then grid 3 is under way
    When I tap the game button "Pause"
    And I tap the game button "How to play"
    Then How to play also explains "Two cores", with a picture
