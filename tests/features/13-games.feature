Feature: Book games: the shared game shell
  As a reader
  I want small games based on some books
  So that the app is more playful

  Games are hidden behind "Show games (beta)" on the About page until they are approved.
  These scenarios cover the shell every game shares. All games are released, so the About page offers the switch only
  while a game is in beta (GM-43, with Icebreaker's scenarios); to test the switch, these scenarios serve a test copy of the catalog in which
  Icebreaker (Neuromancer) is beta. Spice Run (Dune) and Long Tour (The Forever War) show without the switch (GM-24).
  Game-specific scenarios live with each game, in games/<slug>/tests/.
  Tests start every run with a fixed seed and may speed the game up (test hook window.__gameTest).

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab
    And Icebreaker is a beta game in a test catalog

  @GM-01 @smoke
  Scenario: Games are hidden by default
    When I open the book page for "Neuromancer"
    Then the book page shows no game

  @GM-02 @smoke
  Scenario: The beta switch shows the game on its book only
    Given games (beta) are switched on
    When I open the book page for "Neuromancer"
    Then the book page shows the game "Icebreaker" with a Play button
    When I open the book page for "Hyperion"
    Then the book page shows no game

  @GM-03
  Scenario: The beta switch is kept on this device and can be turned off
    Given games (beta) are switched on
    When I reload the page
    And I open the "About" tab
    Then "Show games (beta)" is on
    When I switch games (beta) off
    And I open the book page for "Neuromancer"
    Then the book page shows no game

  @GM-04 @smoke
  Scenario: Play opens the game screen
    Given games (beta) are switched on
    And I open the book page for "Neuromancer"
    When I tap Play
    Then the address ends with "#play/neuromancer--william-gibson"
    And the game screen shows "Icebreaker" with a play area
    And the game screen has its decorative frame
    And the game shows its start screen with "Start" and "Back to book"
    When I tap the game button "Start"
    Then the game is running
    And the browser console shows no errors or unhandled rejections

  @GM-05 @smoke
  Scenario: Back to book closes the game
    Given I am playing "Icebreaker" from its book page
    When I tap the game button "← Book"
    Then the game screen is closed
    And the address ends with "#book/neuromancer--william-gibson"
    And the page heading reads "Neuromancer"

  @GM-06
  Scenario: The browser Back button closes the game
    Given I am playing "Icebreaker" from its book page
    When I go back in the browser
    Then the game screen is closed
    And the page heading reads "Neuromancer"

  @GM-07
  Scenario: Pause, resume and restart
    Given I am playing "Icebreaker" from its book page
    When I tap the game button "Pause"
    Then the game is paused
    And the game does not move while paused
    When I tap the game button "Resume"
    Then the game is running
    When I tap the game button "Pause"
    And I tap the game button "Restart"
    Then the game is running
    And the score is 0

  @GM-08
  Scenario: The game pauses when the app goes to the background
    Given I am playing "Icebreaker" from its book page
    When the page becomes hidden
    Then the game is paused

  @GM-12
  Scenario: A play address without the beta switch shows only the book
    When I open the address "#play/neuromancer--william-gibson"
    Then the page heading reads "Neuromancer"
    And the game screen is closed

  @GM-13 @mobile
  Scenario: The game screen fits a phone
    Given I am playing "Icebreaker" from its book page
    Then the framed play area fills the screen below the top bar
    And nothing on the game screen overflows horizontally

  @GM-19
  Scenario: The sound button mutes all game sound, and the choice is kept
    Given I am playing "Icebreaker" from its book page
    Then the sound is on
    When I tap the game button "Sound"
    Then the sound is off
    And the game makes no sound
    When I tap the game button "← Book"
    And I tap Play
    Then the sound is off
    When I press the key "M"
    Then the sound is on

  @GM-20
  Scenario: Game audio stops while paused and in the background
    Given I am playing "Icebreaker" from its book page
    When I tap the game button "Pause"
    Then the game audio is stopped
    When I tap the game button "Resume"
    Then the game audio is running
    When the page becomes hidden
    Then the game audio is stopped

  @GM-21
  Scenario: Vibration can be switched off in Settings, and the choice is kept
    Given games (beta) are switched on
    And I open the book page for "Neuromancer"
    When I tap Play
    And I tap the game button "Settings"
    Then the setting "Vibration" is "On"
    When I set "Vibration" to "Off"
    And I tap the game button "← Book"
    And I tap Play
    And I tap the game button "Settings"
    Then the setting "Vibration" is "Off"

  @GM-44
  Scenario: Settings open from the start and pause screens and go back with Done
    Given I am playing "Icebreaker" from its book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the settings offer only "Sound, Vibration"
    When I set "Sound" to "Off"
    Then the sound is off
    When I tap the game button "Done"
    Then the game is paused
    When I tap the game button "Resume"
    Then the game is running
    When I tap the game button "← Book"
    And I tap Play
    Then the game shows its start screen with "Start" and "Back to book"
    When I tap the game button "Settings"
    Then the setting "Sound" is "Off"
    When I press the key "Escape"
    Then the game shows its start screen with "Start" and "Back to book"

  @GM-23
  Scenario: A book card shows a game icon that opens the book page at its Game panel
    Then the card for "Neuromancer" shows no game icon
    And the card for "Dune" shows a game icon
    And the card for "The Forever War" shows a game icon
    Given games (beta) are switched on
    When I open the "Library" tab
    Then the card for "Neuromancer" shows a game icon
    And the card for "Hyperion" shows no game icon
    When I tap the game icon on the card for "Neuromancer"
    Then the address ends with "#book/neuromancer--william-gibson"
    And the Game panel is in view

  @GM-24 @smoke
  Scenario: A released game shows without the beta switch
    When I open the book page for "Dune"
    Then the book page shows the game "Spice Run" with a Play button
    When I open the book page for "The Forever War"
    Then the book page shows the game "Long Tour" with a Play button

  @GM-92
  Scenario: Text in the game draws again after leaving a game and playing again
    KAPLAY caches its font texture between games; drawn from the last game's dead texture, all canvas text showed as black blocks.
    Given I am playing "Spice Run" from its book page
    When I tap the game button "← Book"
    Then the game screen is closed
    When I tap Play
    And I tap the game button "Start"
    Then the game is running
    And the game's text is drawn from a texture of the running game
