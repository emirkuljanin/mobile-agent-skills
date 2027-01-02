---
name: release-and-readme
description: Versioning, changelog, README and release checklist for native Android and iOS apps, with screenshots from made-up data only. Use when bumping an app version, writing release notes, tagging, preparing a store or test release, or improving the README.
metadata:
  group: workflow
  origin: used
---

# Releases and README

> **This project's own rules** are in `docs/skills/release-and-readme.md`, if that file exists. Read it too: where the two disagree, it wins.

## Versions
- `MAJOR.MINOR.PATCH` for people: `versionName` on Android, `CFBundleShortVersionString` on iOS. Keep both apps on the same number when they ship the same features.
- A build number that only goes up: `versionCode` and `CFBundleVersion`. Let CI set it.
- Tag `vX.Y.Z` after CI is green, and only when the owner asks. A tag, a release and a store upload are **hard stops**.

## CHANGELOG.md
"Keep a Changelog" format: `## [1.2.0] - YYYY-MM-DD` with Added, Changed, Fixed. Write what the user notices, not what the code does.

## README
1. Name, one sentence, CI badge, screenshots (**made-up data**).
2. What it does, and honestly what it doesn't do yet.
3. How to build it, tested by following the steps in a fresh clone.
4. A small architecture picture and two sentences on why.
5. Privacy: what is stored, where, and what leaves the device.
6. Credits and licence.

Test every claim before you write it. "Works on Android 8" needs a run on Android 8.

## Release checklist
- [ ] The standard check passes on the exact commit
- [ ] The **release** build was installed over the previous version, not only fresh: data and login survive
- [ ] Changelog and versions updated in every place
- [ ] Secret scan of the whole tree is clean
- [ ] New permissions, trackers or data types are in the store's privacy forms (and in `PrivacyInfo.xcprivacy` on iOS)
- [ ] Android: `mapping.txt` kept. iOS: dSYMs kept. Without them crash reports are unreadable
- [ ] The owner said yes to this version
