---
name: ios-background-work
description: Background work on iOS, covering BGTaskScheduler refresh and processing tasks, Info.plist keys, background URLSession, short tasks after leaving the app, notifications, what iOS never promises, and how to find out why nothing runs. Use when an iOS app must sync, upload or remind in the background, or when background refresh never happens.
metadata:
  group: ios
  origin: adapted
---

# Background work on iOS

> **This project's own rules** are in `docs/skills/ios-background-work.md`, if that file exists. Read it too: where the two disagree, it wins.

**iOS decides if and when your code runs.** Design so that the app is right without it: refresh when the app opens, and treat a background run as a bonus.

## Choose
| Need | Use |
|---|---|
| Finish something small after the user leaves | `beginBackgroundTask` (about half a minute) |
| Fresh data now and then | `BGAppRefreshTask` (about 30 seconds) |
| Longer upkeep, usually while charging | `BGProcessingTask` |
| Big downloads and uploads | a background `URLSession` |
| The server knows when | a push notification (silent ones are limited too) |
| A Bluetooth device appears | the `bluetooth-central` mode with state restoration |
| A reminder at a time | a local notification. It needs no background run |

## Setup that is easy to get wrong
1. `BGTaskSchedulerPermittedIdentifiers` in `Info.plist` holds the exact identifier.
2. `UIBackgroundModes` has `fetch` for refresh and `processing` for processing tasks.
3. Register the handler **before the app has finished launching**, or use SwiftUI's `.backgroundTask(.appRefresh(…))`.
4. Submit a request each time the app goes to the background. **One request is one run:** the handler submits the next one first.
5. `earliestBeginDate` is the earliest time, not a promise.
6. In the handler: set `expirationHandler`, stop the work there, and call `setTaskCompleted` exactly once on every path.

## Why nothing runs
- The user turned off Background App Refresh, for all apps or for yours (`backgroundRefreshStatus`). Low Power Mode stops it too.
- The user swiped the app away. iOS then starts nothing until the app is opened again.
- The app is rarely used, so iOS gives it few runs. A new install can wait for days.
- `submit` threw an error, and nobody looked. Read `BGTaskScheduler.Error.Code`: `unavailable` (the setting is off, or a simulator), `tooManyPendingTaskRequests`, `notPermitted` (the identifier or the mode is missing in `Info.plist`).

**Show it in the app.** A diagnostics screen with: the setting, the result of the last submit, the waiting requests, when the last run started and how it ended. Without it you're guessing, above all without a Mac.

## Testing
- The simulator doesn't run these tasks. A device with the debugger attached can start one with the private `_simulateLaunchForTaskWithIdentifier:` command from Apple's documentation (debugger only, never in the app).
- For real: a day or two of normal use, with the app left in the background and not swiped away. Then read the diagnostics.
- Record a run when it **starts**, not only when it ends. iOS may end the app in the middle.

## Not verified in the source project
The code compiles and the setup follows Apple's documentation, but no refresh run was seen on the test iPhone by the time this was written. The diagnostics advice comes from exactly that.
