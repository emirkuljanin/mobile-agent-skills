---
name: ios-testing
description: Test strategy for native iOS apps, covering Swift Testing and XCTest, fakes, async and time, SwiftUI models, snapshot tests, XCUITest, simulator checks from the command line and a device checklist, plus what each level can and can't prove. Use when adding tests to an iOS app, fixing a flaky test, or deciding what still needs a manual check.
metadata:
  group: ios
  origin: new
---

# iOS testing

> **This project's own rules** are in `docs/skills/ios-testing.md`, if that file exists. Read it too: where the two disagree, it wins.

| Level | Runs on | Proves | Doesn't prove |
|---|---|---|---|
| Unit (Swift Testing) | Mac or simulator | rules, mappers, models | that iOS behaves as your fake does |
| Snapshot | simulator | layout, dark mode, large text | that a tap works |
| UI (XCUITest) | simulator | the main paths through the real app | Bluetooth, camera, background runs |
| Device checklist | your iPhone | Keychain with a passcode, background, Bluetooth, speed | anything next month |

Tests for a package without UIKit run with `swift test` in seconds. That's a good reason to keep the domain separate.

## Unit tests
- New tests use **Swift Testing**: `@Test`, `#expect`, `try #require`, and `arguments:` for tables of cases. XCTest stays for UI tests and performance.
- Tests run **in parallel** by default. No shared globals. `.serialized` is a last resort.
- One shared fake per protocol, in `TestSupport`. It holds state and behaves.
- Names say the behaviour: `@Test("keeps the old list when the refresh fails")`.
- For every rule: normal, exactly at the limit, just past it, empty, missing, an error in the middle, cancelled halfway.
- Cases shared with Android: `feature-parity`.

## Async and time
- `await` the function under test. For callbacks use `confirmation`, not a sleep.
- Inject a `Clock`, and use a test clock that you move by hand.
- Give the model a way to await its work (an `async` function that the view calls from `.task`), or the test has to guess when it's done.

## Snapshot tests
- Goldens for each state of a screen, plus dark and the largest text for the main ones.
- They depend on the simulator model and the iOS version: fix both, locally and in CI, or every Xcode update turns them red.
- Record only after an intended change, and look at each changed picture.

## UI tests
Few and stable: launch, the main path, one error. Start the app with a launch argument that turns on demo data and turns off animations. Find elements by accessibility identifier.

## Simulator from the command line
```bash
xcrun simctl list devices available
xcrun simctl boot "<udid>"; xcrun simctl bootstatus "<udid>" -b
xcrun simctl install "<udid>" MyApp.app
xcrun simctl launch "<udid>" com.example.app -AppleLanguages "(nb)"
xcrun simctl io "<udid>" screenshot shot.png
xcrun simctl ui "<udid>" appearance dark
```

## Prove that a test can fail
Break the code for a moment, see the test go red with a clear message, and put the code back. Always do this for a regression test.
