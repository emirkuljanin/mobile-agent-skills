---
name: ios-build-and-ci
description: Building and testing iOS apps on GitHub's macOS runners, also without owning a Mac, covering XcodeGen, simulator selection, launch and crash checks, screenshots as artifacts, unsigned ipa files, sideloading limits, scarce runners and reading a red run. Use when setting up or fixing iOS CI, or when an agent on Windows or Linux changes iOS code.
metadata:
  group: ios
  origin: used
---

# iOS builds and CI

> **This project's own rules** are in `docs/skills/ios-build-and-ci.md`, if that file exists. Read it too: where the two disagree, it wins.

## The standard check on a Mac
```bash
swiftlint --strict
swift test --package-path Packages/Domain
xcodebuild test -project MyApp.xcodeproj -scheme MyApp \
  -destination 'platform=iOS Simulator,name=<a simulator that exists>' | xcbeautify
```

## Without a Mac (Windows or Linux)
You **can't compile** SwiftUI or UIKit code, only CI can. So:
- Say it in every reply: "compiled only by CI".
- Keep pure rules in a package without Apple's UI frameworks. Swift for Windows or Linux can build and test that part, if the owner has it installed.
- Before pushing, read every signature you call. A guess costs a whole CI run.
- Push small steps. Let CI launch the app and upload screenshots, and look at them.

## GitHub Actions
- macOS runners are scarcer than Linux ones, and cost more minutes in private repositories. **One job** that tests and then builds waits in line once.
- Skip runs that can't change the app (`paths-ignore`: docs, Android folders).
- Let a new push wait for the running build instead of cancelling a Mac you already have. For pull requests, cancel.
- `permissions: contents: read`, and a `timeout-minutes`. Fix the Xcode version; a runner image changes under you.
- Project file generated in CI (XcodeGen, Tuist)? Then a build also proves that the spec is complete.

## Prove more than "it compiles"
1. Pick a simulator by asking `xcrun simctl list devices available -j`. A fixed name breaks when the image changes.
2. Install, launch, wait, take a screenshot, and check that **the process is still running**. A crash after launch leaves a green build.
3. Take pictures in light and dark and in each language. Upload them as artifacts.
4. Look inside the built `.app`: the icon, the `.lproj` folders, the `Info.plist` keys. Xcode leaves out a missing icon or language without an error.

## On a real iPhone
- With a paid membership: TestFlight, signing assets in the CI's secret store.
- With a free Apple ID: build an unsigned `.ipa` (`CODE_SIGNING_ALLOWED=NO`, then zip the app in a `Payload` folder) and sign it with a sideloading tool. It stops opening after **7 days**. Install the new version **over** the old one: deleting the app deletes its data.
- The device build takes long: build it only when someone starts the run by hand.

## Reading a red run
| What you see | Means |
|---|---|
| Cancelled after a wait, with 0 steps | no free Mac. Try again later; the code is not to blame |
| "Unable to find a destination" | the simulator name or iOS version isn't in this image |
| Snapshot differences everywhere | another simulator or iOS version, not your change |
| Compile error in one file | yours. Fix the cause, then look for the same mistake elsewhere before pushing again |
