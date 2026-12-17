Feature: The Weight of the Living (Doomsday Book)
  As a reader of Doomsday Book
  I want to play The Weight of the Living
  So that I can try to keep a plague village alive until the net opens

  Wiring and logic that could break silently; tuning values are not tested (games/README.md 9.1). The rules themselves are
  tested in Node (tests/sim/*.test.js); these scenarios check that the panel, the map and the engine reach them.
  Runs use a fixed seed (test hook window.__gameTest). A later start is built by replaying the real simulation
  (tests/start-state.mjs), never written by hand. Panel buttons are clicked by their data attributes; one scenario taps the
  Phaser map at a place's screen point from the test hook. The earlier designs' scenarios (GM-85 to GM-100) are retired.

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-101 @smoke
  Scenario: A day from dawn planning to the next dawn, through the panel
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page
    Then the dawn report names the sick villager
    When I give a work order to carry food from a willing household
    Then the order is listed in the dawn panel
    When I start the day
    And I walk to the sick villager's home and examine it
    Then the hours left went down by the walk and the examination
    When I end the day
    Then the dusk screen lists the evening's events
    When I sleep until dawn
    Then day 2 dawns with a full day of hours at the Sick-house

  @GM-102
  Scenario: A panel tap reaches the simulation: Tend
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page
    When I start the day
    And I walk to the sick villager's home
    And I tap the sick villager's icon
    And I tend the sick villager
    Then the hours and the medicine went down by Tend's cost
    And the sick villager is marked tended today

  @GM-103 @smoke
  Scenario: On the last day, End day leads to the reckoning, then the engine screen with the living as the score
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page, starting on the last day
    When I start the day
    And I end the day
    And I sleep until dawn
    Then the reckoning shows
    When I continue past the reckoning
    Then the run ends with the heading "The net opens" and the living as the score
    When I tap the game button "Back to book"
    Then the game panel shows the best score

  @GM-104
  Scenario: A dilemma card shows in the dawn panel and the answer reaches the simulation
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page, starting on day 2 after medicine ran out
    Then the dawn panel shows the card "The steward's chest" in place of the list, and the day cannot start yet
    When I choose "Take it" on the card
    Then the list appears with the work orders open
    And the medicine is the chest's doses and the day can start

  @GM-105 @mobile
  Scenario: Turning the phone keeps the run; the panel is below the map in portrait and beside it in landscape
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page
    When I start the day
    And I walk to the sick villager's home
    Then the panel is below the map
    When I turn the phone to landscape
    Then the panel is beside the map
    And the run is where it was
    When I tap the game button "Pause"
    Then the game's panel is hidden
    When I tap the game button "Resume"
    Then the game's panel shows again

  @GM-106
  Scenario: With motion on and the game fast, the title cards finish and a day reaches the next dawn
    Given motion is allowed
    And I am playing "The Weight of the Living" very fast with seed 7 from the Doomsday Book book page
    When I start the day
    And I end the day
    Then the dusk screen lists the evening's events
    When I sleep until dawn
    Then day 2 dawns with a full day of hours at the Sick-house

  @GM-107
  Scenario: With reduced motion there are no title cards
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page
    When I start the day
    And I end the day
    Then the dusk screen shows at once, with no title card

  @GM-108
  Scenario: Tapping a place on the map highlights its row in the panel
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page
    When I start the day
    And I tap the Farm on the map
    Then the Farm's row is highlighted and in view, with an icon to walk there

  @GM-110
  Scenario: The panel's one list: work orders open at dawn with no action icons; folded in the day, with action icons on the rows
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page
    Then the list shows the work orders open, Last night and a row for each household, with no action icons
    When I start the day
    Then the work orders are folded and each household row carries its action icons

  @GM-112
  Scenario: The list's taps: a Last night line highlights its household's row; a person icon opens their bubble
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page
    When I tap the sick villager's line under Last night
    Then the sick villager's household row is highlighted and in view
    When I tap the sick villager's icon
    Then the sick villager's bubble shows their state, with no action icons
    When I start the day
    Then the sick villager's bubble offers Tend
    When I tap the sick villager's icon
    Then no bubble shows

  @GM-111
  Scenario: On an upright phone the top bar keeps the whole title and the header strip takes the score
    Given I am playing "The Weight of the Living" with seed 7 from the Doomsday Book book page
    When I hold the phone upright
    Then the top bar shows the whole title and no score
    And the header strip is tall enough for the living and the best
    When I tap the game button "Pause"
    Then the top bar shows the whole title and no score
    When I turn the phone to landscape
    Then the top bar shows the score

  @GM-109 @manual
  Scenario: Playtest on the phone (Motorola Edge 30)
    Given the game is installed as a beta on the author's phone
    When the author plays two runs in portrait and one in landscape
    Then the author notes how it felt in the game's playtest log (README section 8)
