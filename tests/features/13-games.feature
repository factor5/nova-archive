Feature: Book games: the shared game shell
  As a reader
  I want small games based on some books
  So that the app is more playful

  Games are hidden behind "Show games (beta)" on the About page until they are approved.
  These scenarios cover the shell every game shares. They play no real game: they play two test games
  (tests/fixtures/games/), served with a catalog that lists only them: a beta one and a released one,
  each on a book that has no real game. So a broken game cannot fail the shell.
  Game-specific scenarios, and each game's proof that it still launches, live with each game, in games/<slug>/tests/.
  Tests start every run with a fixed seed and may speed the game up (test hook window.__gameTest).

  Background:
    Given a fresh browser profile
    And the app is open on the Library tab
    And the only games are the shell's test games

  @GM-01 @smoke
  Scenario: Games are hidden by default
    When I open the book page of the beta test game
    Then the book page shows no game

  @GM-02 @smoke
  Scenario: The beta switch shows the game on its book only
    Given games (beta) are switched on
    When I open the book page of the beta test game
    Then the book page shows the beta test game with a Play button
    When I open the book page for "Hyperion"
    Then the book page shows no game

  @GM-03
  Scenario: The beta switch is kept on this device and can be turned off
    Given games (beta) are switched on
    When I reload the page
    And I open the "About" tab
    Then "Show games (beta)" is on
    When I switch games (beta) off
    And I open the book page of the beta test game
    Then the book page shows no game

  @GM-04 @smoke
  Scenario Outline: Play opens the game screen of the <status> test game
    Given games (beta) are switched on
    And I open the book page of the <status> test game
    When I tap Play
    Then the address is the play address of the <status> test game
    And the game screen shows the <status> test game with a play area
    And the game screen has its decorative frame
    And the game shows its start screen with "Start" and "Leave the game"
    When I tap the game button "Start"
    Then the game is running
    And the browser console shows no errors or unhandled rejections

    Examples:
      | status   |
      | beta     |
      | released |

  @GM-05 @smoke
  Scenario: The arrow goes one step back each time, asks before it ends a run, and only the start screen closes the game
    Given I am playing the beta test game from its book page
    When I tap the game button "← Back"
    Then the game is paused
    When I tap the game button "← Back"
    Then the game asks before it goes to the start screen, "Your run will end, and its score will not count."
    When I tap the game button "No, stay here"
    Then the game is paused
    And the game button "Start screen" has focus
    When I tap the game button "Start screen"
    And I tap the game button "Go to the start screen"
    Then the game shows its start screen with "Start" and "Leave the game"
    When I tap the game button "Leave the game"
    Then the game screen is closed
    And the address is the book address of the beta test game
    And the page heading is the book of the beta test game

  @GM-06
  Scenario: The phone's back button goes one step back each time, and out of the game at the end
    Given I am playing the beta test game from its book page
    When I press the phone's back button
    Then the game is paused
    When I press the phone's back button
    Then the game asks before it goes to the start screen, "Your run will end, and its score will not count."
    When I press the phone's back button
    Then the game shows its start screen with "Start" and "Leave the game"
    When I press the phone's back button
    Then the game screen is closed
    And the page heading is the book of the beta test game

  @GM-203
  Scenario: After a run the game goes back to the start screen without a question
    Given I am playing the beta test game from its book page
    When I press the key "X"
    Then the game over screen shows the score and "Play again"
    When I tap the game button "Start screen"
    Then the game shows its start screen with "Start" and "Leave the game"
    When I press the phone's back button
    Then the game screen is closed

  @GM-07
  Scenario Outline: Pause, resume and restart in the <status> test game
    Given I am playing the <status> test game from its book page
    When I tap the game button "Pause"
    Then the game is paused
    And the game does not move while paused
    When I tap the game button "Resume"
    Then the game is running
    When I tap the game button "Pause"
    And I tap the game button "Restart"
    Then the game is running
    And the score is 0

    Examples:
      | status   |
      | beta     |
      | released |

  @GM-08
  Scenario: The game pauses when the app goes to the background
    Given I am playing the beta test game from its book page
    When the page becomes hidden
    Then the game is paused

  @GM-12
  Scenario: A play address without the beta switch shows only the book
    When I open the play address of the beta test game
    Then the page heading is the book of the beta test game
    And the game screen is closed

  @GM-13 @mobile
  Scenario: The game screen fits a phone
    Given I am playing the beta test game from its book page
    Then the framed play area fills the screen below the top bar
    And nothing on the game screen overflows horizontally

  @GM-205
  Scenario: The text on the buttons cannot be selected
    Given I am playing the beta test game from its book page
    Then no button on the game screen lets me select its text
    When I tap the game button "Pause"
    Then no button on the game screen lets me select its text
    When I tap the game button "Settings"
    Then no button on the game screen lets me select its text

  @GM-152
  Scenario: A game's own look comes and goes with each panel, one that fails leaves the panel working, and a run's record shows at game over
    Given games (beta) are switched on
    And I open the book page of the beta test game
    When I tap Play
    Then the game's look is on the "start" panel
    When I tap the game button "How to play"
    Then the game's look is on no panel
    And How to play says "A longer note"
    When I tap the game button "Done"
    Then the game's look is on the "start" panel
    When I tap the game button "Start"
    Then the game's look is on no panel
    When I press the key "X"
    Then the game's look is on the "over" panel
    And the run's record "2 of 3 steps" shows 2 of 3 marks filled, between the best score and the detail line

  @GM-122 @mobile
  Scenario: A game's strip shows under the top bar, and on a phone on its side right of the play area
    Given I am playing the beta test game from its book page
    Then the frame's strip shows under the top bar
    When I turn the phone to landscape
    Then the frame's strip shows right of the play area
    And the play area fills the wider screen

  @GM-124
  Scenario: A game marks the game screen and takes the mark off again
    Given I am playing the beta test game from its book page
    Then the game screen is marked "playing"
    When I tap the game button "Pause"
    Then the game screen is not marked "playing"

  @GM-125
  Scenario: Each run starts without the marks and strip of the last run
    Given I am playing the beta test game from its book page
    When I press the key "X"
    Then the game screen is marked "ended"
    When I tap the game button "Play again"
    Then the game screen is not marked "ended"
    And the frame's strip shows under the top bar

  @GM-123
  Scenario: A game that leaves the frame's strip empty shows none
    Given I am playing the released test game from its book page
    Then the game screen shows no frame strip
    And the framed play area fills the screen below the top bar

  @GM-19
  Scenario: The sound button mutes all game sound, and the choice is kept
    Given I am playing the beta test game from its book page
    Then the sound is on
    When I tap the game button "Sound"
    Then the sound is off
    And the game makes no sound
    When I go back out of the game
    And I tap Play
    Then the sound is off
    When I press the key "M"
    Then the sound is on

  @GM-20
  Scenario: Game audio stops while paused and in the background
    Given I am playing the beta test game from its book page
    When I tap the game button "Pause"
    Then the game audio is stopped
    When I tap the game button "Resume"
    Then the game audio is running
    When the page becomes hidden
    Then the game audio is stopped

  @GM-167
  Scenario: A game's own shared sounds replace the engine's, each run with its own, and one that is missing or fails leaves the engine's
    Given I am playing the beta test game from its book page
    Then the sound log includes "own-start-a, vibrate:own-start-a"
    And the sound log leaves out "start"
    When I tap the game button "Pause"
    And I tap the game button "Resume"
    Then the sound log includes "pause, resume"
    When I press the key "X"
    And I tap the game button "Settings"
    And I set "Test pick" to "Gamma"
    And I tap the game button "Done"
    And I tap the game button "Play again"
    Then the sound log includes "own-start-c, vibrate:own-start-c"
    And the sound log leaves out "start"

  @GM-21
  Scenario: Vibration can be switched off in Settings, and the choice is kept
    Given games (beta) are switched on
    And I open the book page of the beta test game
    When I tap Play
    And I tap the game button "Settings"
    Then the setting "Vibration" is "On"
    When I set "Vibration" to "Off"
    And I go back out of the game
    And I tap Play
    And I tap the game button "Settings"
    Then the setting "Vibration" is "Off"

  @GM-44
  Scenario: Settings open from the start and pause screens and go back with Done
    Given I am playing the beta test game from its book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the settings offer only "Sound, Vibration, Test pick, Test broken"
    When I set "Sound" to "Off"
    Then the sound is off
    When I tap the game button "Done"
    Then the game is paused
    When I tap the game button "Resume"
    Then the game is running
    When I go back out of the game
    And I tap Play
    Then the game shows its start screen with "Start" and "Leave the game"
    When I tap the game button "Settings"
    Then the setting "Sound" is "Off"
    When I press the key "Escape"
    Then the game shows its start screen with "Start" and "Leave the game"

  @GM-115
  Scenario: Escape and Done go back to the screen that opened Settings, with focus on its Settings button
    Given I am playing the beta test game from its book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    And I press the key "Escape"
    Then the game is paused
    And the game button "Settings" has focus
    When I tap the game button "Resume"
    And I press the key "X"
    Then the game over screen shows the score and "Play again"
    When I tap the game button "Settings"
    And I tap the game button "Done"
    Then the game over screen shows the score and "Play again"
    And the game button "Settings" has focus
    When I go back out of the game
    And I tap Play
    And I tap the game button "Settings"
    And I tap the game button "Done"
    Then the game shows its start screen with "Start" and "Leave the game"
    And the game button "Settings" has focus

  @GM-143
  Scenario: How to play opens from the start and pause screens and goes back to the one it came from; a game without it has no button
    Given games (beta) are switched on
    And I open the book page of the beta test game
    When I tap Play
    Then the start screen does not say "A longer note"
    When I tap the game button "How to play"
    Then How to play says "Tap the play area to score"
    And How to play says "A longer note"
    When I tap the game button "Done"
    Then the game shows its start screen with "Start" and "Leave the game"
    And the game button "How to play" has focus
    When I tap the game button "Start"
    And I tap the game button "Pause"
    And I tap the game button "How to play"
    Then How to play says "A longer note"
    When I press the key "Escape"
    Then the game is paused
    And the game button "How to play" has focus
    When I tap the game button "Resume"
    Then the game is running
    When I go back out of the game
    And I open the book page of the released test game
    And I tap Play
    Then the game shows its start screen with "Start" and "Leave the game"
    And there is no game button "How to play"

  @GM-120 @mobile
  Scenario: A Settings panel with only the shared rows fits a phone upright, and on its side it and the pause screen look the same
    Given I am playing the released test game from its book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the settings offer only "Sound, Vibration, Difficulty"
    And the game panel fits without scrolling
    When I turn the phone to landscape
    Then the Settings panes are stacked with Done below them
    And the game panel stays on the screen and scrolls to Done
    When I tap the game button "Done"
    Then the game panel's buttons are in a column

  @GM-116
  Scenario: With the playtest tools off, a change in Settings keeps a saved playtest value and drops values the game does not offer
    Given the released test game has the saved settings '{"stage": 3, "gone": "x", "difficulty": "brutal"}'
    When I open the book page of the released test game
    And I tap Play
    And I tap the game button "Settings"
    Then the settings offer only "Sound, Vibration, Difficulty"
    And the setting "Difficulty" is "Normal"
    When I set "Difficulty" to "Hard"
    Then the saved settings of the released test game are '{"difficulty": "hard", "stage": 3}'
    When the released test game has the saved settings '{"stage": 9, "difficulty": "easy"}'
    And I go back out of the game
    And I tap Play
    And I tap the game button "Settings"
    And I set "Difficulty" to "Hard"
    Then the saved settings of the released test game are '{"difficulty": "hard"}'

  @GM-117
  Scenario: A custom row shows the saved choice, saves a choice for the next run and ignores a value that is not listed
    Given I am playing the beta test game from its book page
    And the beta test game has the saved settings '{"pick": "b"}'
    When I go back out of the game
    And I tap Play
    And I tap the game button "Settings"
    Then the setting "Test pick" is a custom row
    And the setting "Test pick" is "Beta"
    And the setting "Test pick" has its label above its choices
    And the setting "Sound" has its label beside its choices
    When I set "Test pick" to "Gamma"
    Then the saved settings of the beta test game include '{"pick": "c"}'
    When I tap "Not listed" in the setting "Test pick"
    Then the setting "Test pick" is "Gamma"
    And the saved settings of the beta test game include '{"pick": "c"}'
    When I tap the game button "Done"
    And I tap the game button "Start"
    Then the run started with the settings '{"pick": "c"}'

  @GM-118
  Scenario: A custom row that fails to draw is offered as a text row and still works
    Given I am playing the beta test game from its book page
    When I tap the game button "Pause"
    And I tap the game button "Settings"
    Then the setting "Test broken" is a text row
    And the setting "Test broken" is "One"
    When I set "Test broken" to "Two"
    Then the saved settings of the beta test game include '{"broken": 2}'
    When I tap the game button "Done"
    And I tap the game button "Restart"
    Then the run started with the settings '{"broken": 2}'

  @GM-23
  Scenario: A book card shows a game icon that opens the book page at its Game panel
    Then the card for the book of the beta test game shows no game icon
    And the card for the book of the released test game shows a game icon
    Given games (beta) are switched on
    When I open the "Library" tab
    Then the card for the book of the beta test game shows a game icon
    And the card for "Hyperion" shows no game icon
    When I tap the game icon on the card for the book of the beta test game
    Then the address is the book address of the beta test game
    And the Game panel is in view

  @GM-24 @smoke
  Scenario: A released game shows without the beta switch
    When I open the book page of the released test game
    Then the book page shows the released test game with a Play button

  @GM-170 @smoke
  Scenario: The Games tab lists the games shown on this device, each with its book
    When I open the "Games" tab
    Then the Games tab lists only the released test game
    Given games (beta) are switched on
    And the released test game has the best score 7
    When I open the "Games" tab
    Then the Games tab lists the beta test game, then the released one
    And only the card of the released test game shows a best score, "Best: 7"
    And only the beta test game's card is marked "beta"
    When I tap the book link on the card of the released test game
    Then the address is the book address of the released test game

  @GM-171 @smoke
  Scenario: A game played from the Games tab goes back to the tab, where it now comes first
    Given games (beta) are switched on
    When I open the "Games" tab
    And I tap Play on the card of the released test game
    Then the game shows its start screen with "Start" and "Leave the game"
    When I go back out of the game
    Then the game screen is closed
    And the "Games" tab is marked current
    And the Games tab lists the released test game, then the beta one
    And Play on the card of the released test game has focus
    When I tap Play on the card of the beta test game
    And I go back in the browser to the Games tab
    Then the game screen is closed
    And the Games tab lists the beta test game, then the released one
    When I reload the page
    Then the Games tab lists the beta test game, then the released one

  @GM-172
  Scenario: A play address opened directly goes back to the book page
    When I open the play address of the released test game
    Then the game shows its start screen with "Start" and "Leave the game"
    When I go back out of the game
    Then the game screen is closed
    And the address is the book address of the released test game

  @GM-173
  Scenario: A game started from the Games tab goes back to the tab after a reload too
    When I open the "Games" tab
    And I tap Play on the card of the released test game
    Then the game shows its start screen with "Start" and "Leave the game"
    When I reload the page
    Then the game shows its start screen with "Start" and "Leave the game"
    When I go back out of the game
    Then the game screen is closed
    And the "Games" tab is marked current

  @GM-174
  Scenario: A game that cannot load leaves the player on the Games tab and does not count as played
    Given games (beta) are switched on
    And the files of the released test game cannot be loaded
    When I open the "Games" tab
    And I tap Play on the card of the released test game, which cannot load
    Then the toast "Could not load the game. Check your connection and try again." is shown
    And the "Games" tab is marked current
    And the Games tab lists the beta test game, then the released one
