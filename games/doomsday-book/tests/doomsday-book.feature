Feature: Slippage (Doomsday Book)
  As a reader of Doomsday Book
  I want to play Slippage
  So that I can nurse the plague village until the net opens

  The nursing phase (PR 1). Game logic that could break silently; tuning values are not tested (see games/README.md, 9.1).
  Runs use a fixed seed and a shorter run (test hook window.__gameTest). The village logic lives in games/doomsday-book/village.js;
  the logic scenarios load it in the page and run many villages.

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-85 @smoke
  Scenario: Nursing the first house until the net opens; the score is the villagers alive and the best score is kept
    Given I am playing "Slippage" very fast with seed 7 and a short run from the Doomsday Book book page
    When I tap the house where the plague started
    Then the historian walks there and its fever goes down until it breaks
    When I wait for the net to open
    Then the run ends with the heading "The net opens"
    And the score is the number of villagers still alive
    And the sound log includes "arrive, break, net, vibrate:net"
    When I tap the game button "Back to book"
    Then the game panel shows the best score

  @GM-86 @mobile
  Scenario: Tapping a house walks the historian there
    Given I am playing "Slippage" from the Doomsday Book book page
    When I tap a house that is not where she stands
    Then the historian walks to that house and stays there

  @GM-87
  Scenario: The plague passes only to houses next door
    When I run 200 villages with the historian tending a random house now and then
    Then every house's neighbours list it as a neighbour too
    And every time the plague passed on, it went to a house next door that was well and where she was not standing
    And the plague passed on in some of the villages

  @GM-88
  Scenario: A lost villager stays lost
    When I run 200 villages with the historian tending a random house now and then
    Then every villager who was lost stayed lost to the end of the run
    And villagers were lost in some of the villages

  @GM-89
  Scenario: Losing everyone ends the run early with no score
    Given I am playing "Slippage" very fast with seed 7 and a deadly plague from the Doomsday Book book page
    When I tap no house
    Then the run ends with the heading "The whole village lost" and a tip
    And the final score is 0
    And the run ended before the net opened
    And the sound log includes "spread, bell, vibrate:bell"

  @GM-90 @mobile
  Scenario: Turning the phone during a run keeps the game going
    Given I am playing "Slippage" from the Doomsday Book book page
    When I turn the phone to landscape
    Then the run goes on with the whole village on the screen
    And the play area fills the wider screen

  @GM-91 @manual
  Scenario: Playtest on the phone (Motorola Edge 30)
    Given the installed app with games (beta) switched on
    When I play Slippage a few times in portrait and once in landscape
    Then it starts in about a second and plays smoothly
    And tapping a house is easy, and she goes where I meant
    And the rules (go where the fever is worst, stay until it breaks) are understandable without explanation
    And a fever at its peak is easy to spot, by its shape as well as its colour
    And a loss is clear but gentle: the candle goes out and the bell tolls
    And a run lasts about 3 minutes and feels like a real choice of where to be
    And pause, going to the background and coming back work
    And "Back to book" is always reachable
    And it works offline after the first play
    And the sounds are clear on the phone speaker, and the bell and its vibration are noticeable but not too much
    And I would play it again
