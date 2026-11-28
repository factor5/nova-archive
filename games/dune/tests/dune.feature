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

  @GM-22
  Scenario: Key moments play their sound and vibrate
    Given I am playing "Spice Run" fast from the Dune book page
    When I wait for the run to end
    Then the sound log includes "start, step, spice, caught|storm-lost, newbest"
    And the sound log includes "vibrate:spice, vibrate:caught|vibrate:storm-lost, vibrate:newbest"

  @GM-14 @manual
  Scenario: Playtest on the phone (Motorola Edge 30)
    Given the installed app with games (beta) switched on
    When I play Spice Run a few times in portrait and once in landscape
    Then it starts in about a second and plays smoothly
    And the joystick feels right (no drift, speed easy to control)
    And the noise and worm rule is understandable without explanation
    And a run lasts 2 to 5 minutes
    And pause, going to the background and coming back work
    And "Back to book" is always reachable
    And it works offline after the first play
    And the sounds are clear on the phone speaker, balanced, and not annoying after a few runs
    And I can tell how close the worm is, and when it hears me, by sound alone
    And the vibrations are noticeable but not too much
    And I would play it again
