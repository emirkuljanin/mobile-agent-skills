---
name: android-testing
description: Test strategy for native Android apps, covering the test pyramid, Compose UI tests on Robolectric, screenshot tests with goldens, instrumented tests, emulator and phone checks with adb, a hardware checklist and what each level can and can't prove. Use when adding UI or screenshot tests, checking a change on an emulator or phone, or deciding what still needs a manual check.
metadata:
  group: android
  origin: used
---

# Android testing

> **This project's own rules** are in `docs/skills/android-testing.md`, if that file exists. Read it too: where the two disagree, it wins.

| Level | Runs on | Proves | Doesn't prove |
|---|---|---|---|
| Unit (`kotlin-testing`) | JVM | rules, mappers, ViewModels | that Android behaves as your fake does |
| Compose UI on Robolectric | JVM | texts, clicks, all four states | real rendering speed, vendor quirks |
| Screenshot | JVM | layout, colours, large text, dark mode | that a gesture works |
| Instrumented | emulator, phone | Keystore, database upgrades, native code | other vendors' phones |
| Manual checklist | your phone | Bluetooth, background, camera, notifications | anything next month |

Pick the lowest level that can prove it. Say in the reply which level did.

## Compose tests
- `createComposeRule()`, set `<X>Content(state)`, assert what the user sees (`onNodeWithText`), click, assert again.
- Find by text or role first. `testTag` only when nothing else is unique.
- Wait for a condition (`waitUntilAtLeastOneExists`), never for a time.

## Screenshot tests (Roborazzi, Paparazzi or Compose Preview Screenshot Testing)
- Goldens for Content, Empty and Error of each screen; plus dark, the largest font and the longest language for the main ones.
- Fix the device, SDK level, locale, time zone and "today". Made-up data only.
- **Verify** is part of the standard check. **Record** only after an intended change, and then look at every changed picture before committing it.
- Allow a small tolerance for differences between Windows, macOS and Linux. It can also hide a changed word: after a text change, record again even if verify is green.

## Emulator and phone
```bash
adb devices                                   # several devices: always add -s <id>
adb -s <id> install -r app-debug.apk          # -r keeps the data
adb -s <id> exec-out screencap -p > shot.png  # in PowerShell, redirection corrupts the picture: use Git Bash
adb -s <id> logcat -s MyAppTag
adb -s <id> shell am kill <package>           # process death, with the app in the background
adb -s <id> shell cmd uimode night yes
adb -s <id> shell settings put system font_scale 2.0
```
- **Never uninstall the app or clear its data on the owner's phone** without a yes. It's their data.
- Put changed settings back when you're done.

## Checklists for what only a device can prove
Keep them in the project, numbered, each with its expected result. Report every step as pass, fail or skipped, with the phone, the OS version and the date. "It should work" is not a result.
