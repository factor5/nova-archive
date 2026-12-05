Feature: Hold the Bleed (Doomsday Book)
  As a reader of Doomsday Book
  I want to play Hold the Bleed
  So that I can try to hold the plague in the village until the net opens

  Game logic that could break silently; tuning values are not tested (see games/README.md, 9.1).
  Runs use a fixed seed and test tuning (test hook window.__gameTest): a short run, or a deck of one kind of card.
  The rules of a day live in games/doomsday-book/village.js; the logic scenarios load it in the page and play many runs.
  The old nursing game's scenarios (GM-85 to GM-91) were removed with it; their ids are retired.

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-93 @smoke
  Scenario: Boarding up a road and ending the days until the net opens; the score is who is alive and the best score is kept
    Given I am playing "Hold the Bleed" very fast with seed 7 and a short run of Board up cards from the Doomsday Book book page
    When I play a Board up card on the road the first arrow runs along
    Then that road is boarded and no arrow runs along it
    When I end the day
    Then the plague spread at dusk and day 2 begins
    When I end every day until the net opens
    Then the run ends with the heading "The net opens"
    And the score is the number of villagers still alive
    And the sound log includes "card, hammer, spread, bell, vibrate:bell, net"
    When I tap the game button "Back to book"
    Then the game panel shows the best score

  @GM-94 @mobile
  Scenario: Moving a family takes two taps: the family, then an empty house
    Given I am playing "Hold the Bleed" with seed 7 and a deck of Move cards from the Doomsday Book book page
    When I tap a Move card, then a well family, then an empty house
    Then the family lives in the house that was empty, and its old house is empty
    And the Move card has left the hand

  @GM-95
  Scenario: The plague spreads only where the arrows showed, along open roads
    When I play 200 runs with random cards on random targets
    Then every dusk spread exactly along the arrows shown before it
    And every spread went along an open road to a well house with people in it
    And a sick house spread to at most one house, and a sealed, well or empty house to none
    And the plague spread in most runs

  @GM-96
  Scenario: Every death adds a grief card, Bury takes one away, and the dead stay dead
    When I play 200 runs with random cards on random targets
    Then every dusk added one grief card for each death
    And every Bury took one grief card away while there was one
    And the cards in the draw pile, hand and discards are always the starting deck plus the grief added, less the grief taken
    And no one who died came back
    And people died in every run

  @GM-97
  Scenario: A hand of only grief ends the run as Broken
    Given I am playing "Hold the Bleed" with seed 7 and a deck of only grief from the Doomsday Book book page
    Then the run ends with the heading "Broken" and a tip
    And the final score is 0

  @GM-98
  Scenario: When everyone is dead the run ends early with no score
    Given I am playing "Hold the Bleed" very fast with seed 7 and a deadly plague from the Doomsday Book book page
    When I end every day without playing a card
    Then the run ends with the heading "The village is silent" and a tip
    And the final score is 0
    And the run ended before the net opened, with no one left alive
    And the sound log includes "spread, bell, vibrate:bell"

  @GM-99 @mobile
  Scenario: Turning the phone during a run keeps the game going
    Given I am playing "Hold the Bleed" from the Doomsday Book book page
    When I turn the phone to landscape
    Then the run goes on with the whole village and the cards on the screen
    And the play area fills the wider screen

  @GM-100 @manual
  Scenario: Playtest on the phone (Motorola Edge 30)
    Given the installed app with games (beta) switched on
    When I play Hold the Bleed a few times in portrait and once in landscape
    Then it starts in about a second and the board is easy to read
    And the arrows make clear where the plague goes at dusk, and a played card changes them as I expect
    And sick, sealed, dead and empty houses are told apart by shape, not only colour
    And tapping a card, then a house or a road, is easy, and goes where I meant
    And each day feels like a hard choice, and a run feels grim and desperate, not cosy
    And deaths are bleak but not graphic, and the bell and its vibration are noticeable but not too much
    And grief cards clogging the hand are clear, and Broken makes sense when it comes
    And pause, going to the background and coming back work
    And "Back to book" is always reachable
    And it works offline after the first play
    And I would play it again
