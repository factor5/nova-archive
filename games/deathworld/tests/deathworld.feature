Feature: Deadly Zone (Deathworld)
  As a reader of Deathworld
  I want to play Deadly Zone
  So that I can try to protect a town by steering wild creatures instead of shooting them

  The game is built in steps (games/deathworld/README.md section 10); so far it is the map and its town. The map's own rules are
  tested in Node (tests/sim/map.test.js); these scenarios check that the map reaches the screen.

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-168 @smoke
  Scenario: The map and its key are on the screen, also after a restart
    Given I am playing "Deadly Zone" from the Deathworld book page
    Then the whole map is on the screen beside or above its key
    And the key has a picture for "Way in, Way out, Town gate, Dead end, Ford, Meadow, Forest, Rock, Soft soil"
    When I tap the game button "Pause"
    And I tap the game button "Restart"
    Then the game is running
    And the whole map is on the screen beside or above its key

  @GM-169 @mobile
  Scenario: On a phone on its side the map lies a quarter turn round, and back upright it stands again
    Given I am playing "Deadly Zone" from the Deathworld book page
    Then the map stands upright
    When I turn the phone to landscape
    Then the map lies on its side
    And the whole map is on the screen beside or above its key
    And nothing on the game screen overflows horizontally
    When I turn the phone upright
    Then the map stands upright
    And the whole map is on the screen beside or above its key
