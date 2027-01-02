---
name: toolchain-upgrade
description: Safely changes pinned versions in a native mobile project (Kotlin, Android Gradle Plugin, Gradle, Compose, SDK levels, JDK, Xcode, Swift, minimum iOS), covering the chain of constraints, a trial branch, what to verify and how to go back. Use for any toolchain bump, or for build errors that look version-related.
metadata:
  group: workflow
  origin: used
---

# Toolchain upgrades

> **This project's own rules** are in `docs/skills/toolchain-upgrade.md`, if that file exists. Read it too: where the two disagree, it wins.

## Rules
- **Its own change.** Never during a feature.
- **Never one item alone** without checking what it's chained to.
- **The owner says yes first.** An IDE's "update available" is not a reason.
- Read the release notes of today. Your memory of version tables is old.

## Write the chain down
In `AGENTS.md`, or an ADR when it's long. Example of the shape:
```
JDK ─► Gradle ─► Android Gradle Plugin ─► compileSdk / targetSdk
                        └─► Kotlin ─► Compose compiler, KSP, serialization, lint tools that parse Kotlin
macOS ─► Xcode ─► Swift + iOS SDK ─► minimum iOS, packages, the CI image
```
For each pin, write **why it's held**: "held at X until issue Y is fixed" can be checked. "Don't touch" can't.

## Before
1. List today's versions, the versions you want, and the reason (a fix, a deadline, a feature).
2. Check the official compatibility tables: Android Gradle Plugin with Gradle, JDK and API level; Kotlin with the plugin; Xcode with macOS, Swift and the iOS SDK.
3. Search the issue trackers of the riskiest dependency for the new version.

## Do
1. A branch. Change the version catalog, `Package.resolved` and the CI image together.
2. Run the whole standard check, screenshot tests included. A changed screenshot needs a look, not a new recording.
3. Build the **release** variant and start it: shrinking and optimisation break things that debug never shows.
4. Test on the oldest and the newest OS version you support.
5. Update the pins in the docs, and in the test that locks them.

## A higher target SDK or a new iOS SDK
This changes behaviour, not only the build. Read the "behaviour changes" page and make a list of what touches this app: permissions, background limits, edge-to-edge layout, back gesture, orientation, new design defaults.

## Going back
One revert must be enough. If a database or a file format changes with it, that's a different change.
