Feature: Icebreaker (Neuromancer)
  As a reader of Neuromancer
  I want to play Icebreaker
  So that I can crack core after core before the poison in my blood wins

  Game logic that could break silently. Tuning values are not tested (see games/README.md, 9.1).
  Runs use a fixed seed (test hook window.__gameTest). The grid logic lives in games/neuromancer/grid.js;
  the logic scenarios load it in the page and check many generated grids.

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
    When I tap the game button "Back to book"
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
    And the sound log includes "deny, break"

  @GM-36
  Scenario: Every generated grid can be solved
    When I generate 150 grids of each size with locked and black ICE
    Then each grid is solved by turning its path tiles to the solution
    And no locked tile on a solution path is turned the wrong way
    And no black ICE sits on a solution path
    And no grid starts solved or with a live line touching black ICE

  @GM-37
  Scenario: Creeping ICE never locks a tile on the solution path
    When I let creeping ICE lock every tile it can on 150 generated grids
    Then it never picks a tile on the solution path, black ICE or a tile already locked

  @GM-38
  Scenario: A live line that touches black ICE ends the run
    Given I am playing "Icebreaker" fast with seed 21 from the Neuromancer book page
    When I solve grids until grid 5
    And black ICE has gone live
    And I turn tiles so that the live line touches the black ICE
    Then the run ends with the heading "Burned by black ICE" and a tip
    And the sound log includes "burn, vibrate:burn"

  @GM-39 @mobile
  Scenario: Turning the phone during a run keeps the game going
    Given I am playing "Icebreaker" from the Neuromancer book page
    When I turn the phone to landscape
    Then the run goes on with the whole grid on the screen
    And the play area fills the wider screen

  @GM-40
  Scenario: Key moments play their sound and vibrate
    Given I am playing "Icebreaker" very fast with seed 7 from the Neuromancer book page
    When I solve the grid
    And I wait for the clock to run out
    Then the sound log includes "turn, live, crack, beat, poison"
    And the sound log includes "vibrate:crack, vibrate:beat, vibrate:poison"

  @GM-42 @mobile
  Scenario: Tapping the grid card starts the next grid
    Given I am playing "Icebreaker" from the Neuromancer book page
    When I solve the grid
    And I tap the grid card until it goes
    Then grid 2 is under way
    And the card was ended by the tap

  @GM-43 @smoke
  Scenario: The beta switch shows only while a game is in beta, and Icebreaker is released
    Then the About page offers the beta switch only if a game is in beta
    When I open the book page for "Neuromancer"
    Then the book page shows the game "Icebreaker" with a Play button

  @GM-41 @manual
  Scenario: Playtest on the phone (Motorola Edge 30)
    Given the installed app with games (beta) switched on
    When I play Icebreaker a few times in portrait and once in landscape
    Then it starts in about a second and plays smoothly
    And tapping tiles feels right, and the cells are big enough for a thumb on 6x6 grids
    And the goal (join the entry to the core) is understandable without explanation
    And locked, black and creeping ICE are each clear when they first appear, and the card names them
    And press and hold on a locked tile is easy to do on purpose and hard to do by accident
    And black ICE feels fair: the pulse gives enough warning
    And a run lasts 2 to 5 minutes
    And pause, going to the background and coming back work, also on the grid card
    And "Back to book" is always reachable
    And it works offline after the first play
    And the sounds are clear on the phone speaker and the tile click is not tiring
    And the heartbeat and its vibration are noticeable but not too much
    And I would play it again
