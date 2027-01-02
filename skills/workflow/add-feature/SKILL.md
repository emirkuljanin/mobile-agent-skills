---
name: add-feature
description: End-to-end workflow for building any new feature in a native Android or iOS app. Use it first whenever the owner asks to add, build, show, make or change something, before writing code. Resolves vague requests from the docs instead of asking, plans the slice through the layers, defines when to stop and ask, and defines what a finished reply contains.
metadata:
  group: workflow
  origin: used
---

# Add a feature end to end

> **This project's own rules** are in `docs/skills/add-feature.md`, if that file exists. Read it too: where the two disagree, it wins.

The owner should be able to say "build me a history screen" and get a finished, checked change **without being asked anything**, except at the hard stops.

## 0. Orient (read, don't ask)
1. `AGENTS.md`: the non-negotiables, the layer rule, the commands.
2. `docs/product.md`: **what the request means**. Find the screen spec or default that matches. If none fits, choose the closest reasonable reading, and add it to `product.md` when it's likely to come up again.
3. `docs/status.md`: what exists. Never assume that a prerequisite is there.
4. `docs/adr/README.md`: decisions that limit you.

A file is missing? Use the `project-setup` skill to create it, or say that you worked without it.

## 1. Decide or ask
- **Hard stop** (the list in `AGENTS.md`): do everything up to that point, then ask **one** clear question with your recommendation. If the hard stop is only a small part, build the rest first.
- **Anything else:** decide, and write the choice down for "Decisions I made".

## 2. Prerequisites
- **Pure code that is missing** (a repository, a model, a mapper): build it now, to its spec.
- **Hardware, a paid account or a server that is missing:** code against an interface. Production gets an `Unavailable<Name>` that fails with a clear message, tests get a fake. Never ship a fake in production.

## 3. Plan the slice, bottom-up (skip layers that don't change)
| Layer | Android | iOS |
|---|---|---|
| Data source (API, database, device) | `data/` + DTO + mapper | `Data/` + DTO + mapper |
| Repository (interface + implementation) | `data/` | `Data/` |
| Domain (pure rules, no framework) | `domain/` | `Domain/` |
| Screen state | `ViewModel` + `UiState` | `@Observable` model + state enum |
| Screen | Compose | SwiftUI |
| Wiring, navigation | the app container or DI module | the app container |
| Fakes, tests, demo data | test fixtures module | test support target |

Two native apps with the same feature: read `feature-parity` first.
An ADR comes first only when the `architecture-decisions` triggers apply.

## 4. Implement with tests alongside
- Write the test for a rule when you write the rule, not at the end.
- All four screen states exist and can be previewed: Loading, Empty (with a specific reason), Error (with Retry), Content.
- Every text goes in the translation files (`app-translations`).

## 5. Verify
1. Run the **standard check** from `AGENTS.md`, all of it.
2. Look at the feature running (emulator, simulator or phone) and take a screenshot with made-up data.
3. Can't reach a path here (a device, a paid account, an OS version)? Then it's **not verified**. Say so. A passing unit test with a fake is not proof for the real thing.

## 6. Finish
- Update the docs the change touches: `status.md`, `product.md`, an ADR, the README.
- Run the project's review step before pushing (for example the `pre-push-qa` skill, if installed).
- Reply with:
  - **What changed**
  - **Decisions I made** (one line each, with the doc that decided it)
  - **Verified** (what, and how) and **Not verified** (what, and why)
  - a hard-stop question, if there is one, last
