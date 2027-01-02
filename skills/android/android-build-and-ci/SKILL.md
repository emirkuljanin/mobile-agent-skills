---
name: android-build-and-ci
description: Gradle setup, static analysis and GitHub Actions for native Android apps, covering the version catalog, ktlint, detekt, Android Lint, architecture tests, job order, caches, artifacts, signing and reading a red build. Use when editing build.gradle.kts files, adding a library or plugin, setting up CI, or fixing a failing build.
metadata:
  group: android
  origin: used
---

# Android build and CI

> **This project's own rules** are in `docs/skills/android-build-and-ci.md`, if that file exists. Read it too: where the two disagree, it wins.

## Gradle
- Every version in `gradle/libs.versions.toml`. Plugins are declared once in the root with `apply false`, and applied by alias.
- The JDK for Gradle is fixed (`gradle/gradle-daemon-jvm.properties`), so that every machine builds the same.
- Shared build logic goes in convention plugins once three modules repeat it.
- Library policy, in `AGENTS.md`: which families are fine without asking (kotlinx, AndroidX), and which need an ADR (native code, a new plugin, crypto, replacing something).
- One Gradle build at a time per checkout. A second one waits or fights over the outputs.

## The standard check
```bash
./gradlew spotlessCheck detekt lintDebug testDebugUnitTest verifyRoborazziDebug assembleDebug
```
| Tool | Catches | Notes |
|---|---|---|
| Spotless + ktlint | formatting | `spotlessApply` fixes it. Never argue about style in a review |
| detekt | complexity, smells | a short config, and a comment on every loosened rule |
| Android Lint | API levels, manifest, resources | errors fail the build. No silent baseline that only grows |
| Architecture tests | your own rules | make `preBuild` depend on them, so nobody skips them |

A failing rule is fixed in the code. Turning a rule off is the owner's decision, with a comment that says why.

## GitHub Actions
- Order: `static`, `unit` and `ui` side by side, then `build` with `needs:` all three. No APK without green tests.
- `permissions: contents: read`, a `timeout-minutes` on each job, and `concurrency` that cancels an older run of the same branch.
- Actions from outside GitHub are pinned to a commit SHA. A tag can be moved.
- `gradle/actions/setup-gradle` handles the cache. One job writes it, the others read it.
- Upload reports and screenshot differences when a job fails, with a short `retention-days`.
- Secret scan with full history (`fetch-depth: 0`) if you want old commits checked too.

## Signing
The release key lives in the CI's secret store and in one safe place outside it. Never in the repository, not even encrypted. Debug builds need none of it.

## A red build
1. Read the log of the failed job (`gh run view <id> --log-failed`). The first error counts, not the last.
2. Run the same command locally. Green locally? Compare the JDK, the OS, time zone, locale and line endings.
3. Fix the cause. Running it again is only right when the cause is outside (a network error, no runner), and then say so.
4. A flaky test is a bug with a name. Don't add a retry around it.
