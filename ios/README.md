# Stackline (iPhone)

An original falling-block puzzle game for iPhone, written in SwiftUI. It has its own name, palette, and layout. It is not based on Nintendo's game.

## Status

- Game logic, UI, and XCTest file are written.
- **Not compiled or run.** The authoring environment had no Swift or Xcode. Expect to fix small compile issues the first time you build.

## Build it in Xcode (Mac required)

1. In Xcode 15 or later: **File > New > Project > iOS > App**. Set Interface to **SwiftUI**, Language to **Swift**, name it `Stackline`.
2. Set the deployment target to **iOS 17.0** (the code uses the two-argument `onChange`).
3. Delete the template `ContentView.swift` and `StacklineApp.swift` that Xcode created.
4. Drag `ios/Stackline/` (the `Game`, `Views` folders and `StacklineApp.swift`) into the app target. Tick "Copy items if needed".
5. For tests: **File > New > Target > Unit Testing Bundle**, then drag `ios/StacklineTests/GameModelTests.swift` into it.
6. Press **Cmd+U** to run the tests, then **Cmd+R** to run on an iPhone simulator.

## Controls

- Drag left/right: move the piece.
- Drag down: soft drop.
- Tap the board: rotate clockwise.
- Buttons: Hold, Drop (hard drop), Pause/Resume, Restart.

## Design notes

- Pure logic lives in `Game/GameModel.swift` with no UI dependencies, so it can be tested without a simulator.
- Gravity runs on a 60 Hz timer in the view. The game decides when a row drops, and the speed rises every 10 lines.
- Lock is immediate when a piece touches down. There is no lock delay yet.
- Rotation tries small sideways nudges (wall kicks), not the full SRS kick table.
- The game pauses when the app leaves the foreground.
- No music or sound yet. Any audio should be original.
- Change the bundle identifier in Xcode before any App Store submission.
