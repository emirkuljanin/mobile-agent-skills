---
name: android-navigation-3
description: Plan, implement and review Jetpack Navigation 3 in Android Compose. Use when adding destinations, migrating from Navigation Compose, handling Back and deep links, preserving tab history, or showing several destinations at once.
metadata:
  group: android
  origin: new
---

# Jetpack Navigation 3

> **This project's own rules** are in `docs/skills/android-navigation-3.md`, if that file exists. Read it too: where the two disagree, it wins.

Start with the project's navigation policy and pinned dependencies. Check [Android's Navigation 3 guide](https://developer.android.com/guide/navigation/navigation-3) and [Google's recipe index](https://github.com/android/skills/blob/main/navigation/navigation-3/SKILL.md) for the installed API. The project can use this playbook without installing another skill.

## Describe the history before writing the UI

- For each entry point, write out the expected destinations after a tap, a repeated tap, system Back, Up, switching tabs and a cold deep link. Decide which actions replace an entry and which push one.
- Give one owner authority to change the history. A screen receives values and callbacks. Opening a destination from the body of a composable repeats on recomposition.
- Keep an existing navigation system when the change fits it. For a migration, inventory links, saved state, result delivery and entry-scoped ViewModels first. Migrate one boundary at a time and avoid two handlers consuming the same Back event.

## Choose the smallest useful stack

- A single flow can pass a state-backed list of typed keys to `NavDisplay`. Keep a root while it is visible. At the root, let the host handle Back. Avoid manually popping in a second Back handler.
- For restorable typed routes, use serializable `NavKey` implementations with `rememberNavBackStack`, or supply the project's own saved-state mechanism. Pass stable identifiers. Reload records and handle missing or inaccessible IDs gracefully.
- Map each key to one `NavEntry` with a stable content identity. Two simultaneous editors for the same record need distinct identities if their state must be independent.
- For independent tab history, retain each stack and its decorators while switching tabs. Flatten only the stacks required for the current Back policy. Example with Home as root and Search active, Back from Search detail shows Search, then Home. Decide whether reselecting Search clears its history.
- Use the entry's saved-state and ViewModel owners where the screen lifetime calls for them. Restore a draft separately from navigation. Keep sensitive values out of route keys, deep links and saved navigation state.

## Integrate and verify

- Treat deep links as untrusted. Validate the route, parameters and access, then construct the expected parent stack. Handle cold start and a second intent in a running app. Consume a returned result once even across recreation.
- For related destinations on screen together, use a list-detail or supporting pane scene and the `android-adaptive` guidance. Keep the selected ID and logical history stable when the number of visible panes changes.
- Test the history transitions as plain Kotlin where possible. Exercise system Back including a cancelled predictive gesture, tab restoration, process recreation, invalid links and resizing with a detail open. Verify that one gesture removes at most one logical destination.
- Report the observed stack and state after each relevant scenario. Distinguish JVM coverage from emulator and device evidence.
