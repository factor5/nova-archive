Feature: Long Tour (The Forever War)
  As a reader of The Forever War
  I want to play Long Tour
  So that I can survive tour after tour while the years run away at home

  Game logic that could break silently. Tuning values are not tested (see games/README.md, 9.1).
  Runs use a fixed seed (test hook window.__gameTest).

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab

  @GM-25 @desktop
  Scenario: Keyboard moves the player
    Given I am playing "Long Tour" from the The Forever War book page
    When I hold the right arrow key for a moment
    Then the player has moved right

  @GM-26 @mobile
  Scenario: Dragging moves the player
    Given I am playing "Long Tour" from the The Forever War book page
    When I drag to the left on the play area and hold
    Then the player has moved left

  @GM-27 @smoke
  Scenario: A run passes a tour, adds years at home, ends, and keeps the best score
    Given I am playing "Long Tour" fast from the The Forever War book page
    When I survive the first tour
    Then the jump card adds between 20 and 300 years to the score
    And the years counter in the frame rolls to the score
    When I pick upgrade 1
    And I hold my ground until the run ends
    Then the game over screen shows the score and "Play again"
    And the game over heading reads "Killed in action" with a tip
    When I go back out of the game
    Then the game panel shows the best score

  @GM-28 @mobile
  Scenario: Tapping an upgrade card applies it and starts the next tour
    Given I am playing "Long Tour" fast from the The Forever War book page
    When I survive the first tour
    And I tap the second upgrade card
    Then that upgrade is applied
    And tour 2 is under way
    And the tech-gap gauge shows the upgrades taken and the years

  @GM-29
  Scenario: A stasis tour swaps the rifle for the blade
    Given I am playing "Long Tour" very fast with seed 6 from the The Forever War book page
    When I survive until tour 3
    Then tour 3 is a stasis field and the weapon is the blade
    And the game screen is marked "stasis"

  @GM-30 @mobile
  Scenario: Turning the phone during a run keeps the game going
    Given I am playing "Long Tour" from the The Forever War book page
    When I turn the phone to landscape
    Then the tour goes on with the player on the screen
    And the play area fills the wider screen
    And the frame's strip shows right of the play area

  @GM-159 @mobile
  Scenario: Turning the phone after a restart still works
    Given I am playing "Long Tour" from the The Forever War book page
    When I tap the game button "Pause"
    And I tap the game button "Restart"
    And I turn the phone to landscape
    Then the tour goes on with the player on the screen
    And the browser console shows no errors or unhandled rejections

  @GM-31
  Scenario: Key moments play their sound and vibrate
    Given I am playing "Long Tour" fast from the The Forever War book page
    When I survive the first tour
    And I pick upgrade 1
    And I hold my ground until the run ends
    Then the sound log includes "shot, kill, jump, pick, strike-warn, strike-land, hurt, kia, newbest"
    And the sound log includes "vibrate:hurt, vibrate:kia, vibrate:newbest"

  @GM-113
  Scenario: Random is the default Ship, and it picks the run's ship from the seed
    Given I am playing "Long Tour" from the The Forever War book page
    Then the run flies the ship Random picks for its seed
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the setting "Ship" is "Random"

  @GM-114 @mobile
  Scenario: A ship picked in Settings is the ship of the next run
    Given I am playing "Long Tour" from the The Forever War book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the game panel fits without scrolling
    When I set "Ship" to "Needle"
    And I tap the game button "Done"
    Then the run flies the ship Random picks for its seed
    When I tap the game button "Restart"
    Then the run flies the ship "Needle"
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the setting "Ship" is "Needle"
    When I turn the phone to landscape
    Then the Settings panes are stacked with Done below them
    And the game panel stays on the screen and scrolls to Done

  @GM-119
  Scenario: Every Ship choice in the stepper draws a picture
    Given I am playing "Long Tour" from the The Forever War book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the setting "Ship" is a custom row
    And stepping through every "Ship" choice shows each one with a picture

  @GM-121
  Scenario: A run meets one enemy family, picked from the seed
    Given I am playing "Long Tour" from the The Forever War book page
    Then the run meets the enemy family its seed picks

  @GM-126 @mobile
  Scenario: An armour hit puts out a lamp in the frame and marks it
    Given I am playing "Long Tour" from the The Forever War book page
    Then the frame's strip shows under the top bar
    And the armour lamps show the player's armour
    When I walk into a strike until an armour hit
    Then the armour lamps show the player's armour, one fewer than before
    And the game screen is marked "hit"

  @GM-32 @manual
  Scenario: Playtest on the phone (Motorola Edge 30)
    Given the installed app with games (beta) switched on
    When I play Long Tour a few times in portrait and once in landscape
    Then it starts in about a second and plays smoothly
    And moving with one thumb feels right, and the auto-aim picks sensible targets
    And the tours, the jump card and the upgrade choice are understandable without explanation
    And the enemy getting stronger with the years is noticeable, and the intel lines explain it
    And a stasis tour is clear, and fighting with the blade is fun rather than unfair
    And a run lasts 3 to 5 minutes
    And pause, going to the background and coming back work, also on the jump card and the upgrade choice
    And the arrow back is always reachable, and with the phone's back button it goes one step at a time
    And it works offline after the first play
    And the sounds are clear on the phone speaker, balanced, and the rifle is not tiring after a few runs
    And the vibrations are noticeable but not too much
    And I would play it again
