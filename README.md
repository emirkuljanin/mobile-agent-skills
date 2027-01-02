# Mobile agent skills

Playbooks that teach AI coding agents how to build **native Android (Kotlin)** and **native iOS (Swift)** apps. One skill is one Markdown file, so they work with Claude Code, Codex, Cursor, GitHub Copilot, Google's Antigravity CLI, and with any other model that can read a file.

The partner repository [agent-confidence](https://github.com/emirkuljanin/agent-confidence) covers the other half: how to check what an agent did, and how to measure it. Each one works without the other.

## Start
You need Node 18 or newer. Nothing gets installed on your machine.

```bash
# a Kotlin app
node install.mjs ../my-android-app --groups workflow,kotlin,android --templates

# a Swift app
node install.mjs ../my-ios-app --groups workflow,ios --templates

# both apps in one repository
node install.mjs ../my-app --templates
```

Then open the project with your agent and say: *"Use the project-setup skill to fill in AGENTS.md. Ask me only what you can't find out."*

- Run it again to update. **It never overwrites a file you changed**, unless you add `--force`. `--dry-run` shows what would happen.
- `--templates` adds `AGENTS.md`, `CLAUDE.md` and `docs/`, only where they're missing.
- Commit the installed files, so that every agent and every machine sees the same rules.

## One source for all your projects
This repository is the one place for the general skills. The projects get them from here and keep no version of their own:
- **Better for every project?** Change the skill here first, then run `install.mjs` again in each project. Never only in one project's copy.
- **Only true for one project?** That belongs in its `AGENTS.md`, its `docs/`, or a skill of its own with another name. When the two disagree, the project wins.
- **Say in the project which commit of this repository it uses,** and read the changes before you update: a skill is a set of instructions for an agent.

An update command that remembers the version doesn't exist yet. The QA process, the push gate and what happens with review findings work the same way, from [agent-confidence](https://github.com/emirkuljanin/agent-confidence).

## Which tool reads what
| Tool | Skills folder | Project rules |
|---|---|---|
| Claude Code | `.claude/skills/` | `CLAUDE.md`, which imports `AGENTS.md` |
| Codex | `.agents/skills/` | `AGENTS.md` |
| Cursor | `.agents/skills/` (it reads `.claude/skills/` too) | `AGENTS.md` |
| GitHub Copilot | `.agents/skills/` (it reads `.claude/skills/` too) | `AGENTS.md` |
| Antigravity CLI | `.agents/skills/` | `AGENTS.md` |
| Gemini CLI | `.agents/skills/` | needs `{"context": {"fileName": ["AGENTS.md"]}}` in `.gemini/settings.json` |
| Anything else | tell it: "read `.agents/skills/<name>/SKILL.md` and follow it" | paste or link `AGENTS.md` |

Looked up in the tools' documentation in December 2026, and tried only with Claude Code. If Cursor or Copilot shows a skill twice, install with `--tools agents`.

## The skills
**Origin** says how much you can trust a skill:
- **used**: the rules come from a real project (Kotlin Multiplatform, with its Android app and CI), made general
- **adapted**: partly from that project, and partly new for native Swift
- **new**: written for this collection from general knowledge. **Not tested in a project yet**

### Workflow (any project)
| Skill | Use it for | Origin |
|---|---|---|
| [add-feature](skills/workflow/add-feature/SKILL.md) | **Start here** for each feature: decide or ask, plan the layers, verify, report | used |
| [architecture-decisions](skills/workflow/architecture-decisions/SKILL.md) | When to write an ADR, and a one-page format | used |
| [project-setup](skills/workflow/project-setup/SKILL.md) | AGENTS.md, product.md, status.md, hard stops, the standard check | used |
| [release-and-readme](skills/workflow/release-and-readme/SKILL.md) | Versions, changelog, README, release checklist | used |
| [secrets-and-privacy](skills/workflow/secrets-and-privacy/SKILL.md) | What may live where, logs, made-up data, scanning, leaks | used |
| [toolchain-upgrade](skills/workflow/toolchain-upgrade/SKILL.md) | Bumping Kotlin, Gradle, SDKs or Xcode without surprises | used |

### Both platforms
| Skill | Use it for | Origin |
|---|---|---|
| [app-translations](skills/mobile/app-translations/SKILL.md) | Texts, plurals, formats and checks in both apps | used |
| [feature-parity](skills/mobile/feature-parity/SKILL.md) | The same behaviour in two native apps, with shared test cases | new |
| [on-device-scanning](skills/mobile/on-device-scanning/SKILL.md) | Barcode and text capture, camera permissions, manual entry and offline checks | new |

### Kotlin
| Skill | Use it for | Origin |
|---|---|---|
| [kotlin-conventions](skills/kotlin/kotlin-conventions/SKILL.md) | Coroutines, state, errors, JSON, time, style | used |
| [kotlin-testing](skills/kotlin/kotlin-testing/SKILL.md) | Fakes, virtual time, edge cases, proving that a test can fail | used |

### Android
| Skill | Use it for | Origin |
|---|---|---|
| [android-adaptive](skills/android/android-adaptive/SKILL.md) | Resizing, split screen, tablets, hinges and state continuity | new |
| [android-architecture](skills/android/android-architecture/SKILL.md) | Modules, layers, seams for platform features, wiring | used |
| [android-background-work](skills/android/android-background-work/SKILL.md) | WorkManager, Doze, reminders, finding a missing run | used |
| [android-ble](skills/android/android-ble/SKILL.md) | BluetoothGatt: permissions, order, status 133, bonding | used |
| [android-build-and-ci](skills/android/android-build-and-ci/SKILL.md) | Gradle, ktlint, detekt, Lint, GitHub Actions, red builds | used |
| [android-navigation-3](skills/android/android-navigation-3/SKILL.md) | Typed destinations, tab history, Back, deep links and adaptive scenes | new |
| [android-secure-storage](skills/android/android-secure-storage/SKILL.md) | Keystore, backups, screens with secrets | used |
| [android-testing](skills/android/android-testing/SKILL.md) | Robolectric, screenshots, adb, device checklists | used |
| [compose-ui](skills/android/compose-ui/SKILL.md) | Screen pattern, recomposition, insets, charts, accessibility | used |

### iOS and Swift
| Skill | Use it for | Origin |
|---|---|---|
| [ios-adaptive](skills/ios/ios-adaptive/SKILL.md) | iPad, iPhone Duo, Split View, size classes and the fold | new |
| [ios-architecture](skills/ios/ios-architecture/SKILL.md) | Layers, Swift packages, seams, lifecycle | new |
| [ios-background-work](skills/ios/ios-background-work/SKILL.md) | BGTaskScheduler, and why nothing runs | adapted |
| [ios-ble](skills/ios/ios-ble/SKILL.md) | CoreBluetooth: lifetime, connecting, restoration | adapted |
| [ios-build-and-ci](skills/ios/ios-build-and-ci/SKILL.md) | Building on GitHub without a Mac, simulator checks, sideloading | used |
| [ios-secure-storage](skills/ios/ios-secure-storage/SKILL.md) | Keychain, file protection, app switcher, privacy manifest | adapted |
| [ios-testing](skills/ios/ios-testing/SKILL.md) | Swift Testing, snapshots, simulator from the command line | new |
| [swift-conventions](skills/ios/swift-conventions/SKILL.md) | Concurrency, types, errors, Codable, time | new |
| [swiftui](skills/ios/swiftui/SKILL.md) | Screen pattern, state ownership, identity, accessibility | new |

## Make them yours
- Did an agent get the same thing wrong twice? Fix the skill here, and install again.
- After using a **new** skill in a real project, correct it and change its origin to `used`.
- Keep a skill under 120 lines. The agent reads all of it each time.
- The version numbers in your project win over anything a skill says.

## Checks
```bash
node --test tests/*.test.mjs
```
They check the front matter, the links between skills, this list, and that the installer keeps your changes.

## Licence
MIT. See [LICENSE](LICENSE).
