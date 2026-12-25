Feature: Deadly Zone (Deathworld)
  As a reader of Deathworld
  I want to play Deadly Zone
  So that I can try to hold the last city without turning the whole planet against it

  Wiring and logic that could break silently; tuning values are not tested (games/README.md 9.1). The rules themselves are tested
  in Node (tests/sim/*.test.js); these scenarios check that the controls, the field and the engine reach them. Runs use a fixed
  seed (test hook window.__gameTest) and the test's own page clock.

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-145 @smoke
  Scenario: A run through the controls, from the first order to the game over screen
    Given I am playing "Deadly Zone" fast from the Deathworld book page
    When I order every gate to "Burn"
    Then every gate has the order "Burn"
    When I start waves until the run ends
    Then the final report shows every wave's anger and the needless kills
    When I continue from the final report
    Then the game over screen says "The city has fallen" with 0 people
    And the sound log includes "wave, flame, broke, vibrate:broke"
    When I tap the game button "Play again"
    Then a new run waits for its first wave

  @GM-146
  Scenario: A won run keeps the people alive as the best score
    Given I am playing the last wave of "Deadly Zone" with 41 people left
    When I start waves until the run ends
    And I continue from the final report
    Then the game over screen says "The city stands" with 41 people
    When I tap the game button "Back to book"
    Then the book page's best for Deadly Zone is 41

  @GM-147
  Scenario: Gates, the light and the drone answer to taps
    Given I am playing "Deadly Zone" from the Deathworld book page
    When I tap the right gate on the field
    Then the controls show "Right gate"
    When I switch its light off
    Then only the right gate is dark
    When I tap the jungle on the field
    Then the drone flies there

  @GM-148 @mobile
  Scenario: The controls fit the phone, upright and on its side
    Given I am playing "Deadly Zone" from the Deathworld book page
    Then the controls and the report are on the screen
    And nothing on the game screen overflows horizontally
    When I turn the phone to landscape
    Then the controls and the report are on the screen

  @GM-153
  Scenario: Behind a broken wall the people come out and fight
    Given I am playing a wave of "Deadly Zone" with a predator inside a broken top gate
    Then the controls say that Guard does nothing at a broken wall
    And people come out to fight and the People count falls
