---
name: android-adaptive
description: Design and verify Android Compose layouts across resizable windows, tablets, foldables and split screen. Use when a layout stretches, clips, loses state while resizing, spans a hinge, or needs adaptive navigation or multiple panes.
metadata:
  group: android
  origin: new
---

# Adaptive Android layouts

> **This project's own rules** are in `docs/skills/android-adaptive.md`, if that file exists. Read it too: where the two disagree, it wins.

Use the project's UI stack and existing design system. [Android's adaptive guidance](https://developer.android.com/develop/adaptive-apps/guides/get-started-with-adaptive-apps) and [Google's adaptive skill](https://github.com/android/skills/blob/main/jetpack-compose/adaptive/SKILL.md) cover the platform APIs. This playbook is usable independently.

## Start with the available space

- Measure the current app window for navigation and the actual parent constraints for individual components. Re-evaluate when the window changes. A tablet in split screen may have less room than a phone.
- Use window size classes for major layout changes. Account for short windows, font scale, system bars, display cutouts, caption bars and keyboard insets. Check the usable width after a rail or drawer is present.
- Define a minimum usable width for each pane. Switch to one scrolling column when two panes cannot fit. Keep text and form widths readable on very wide displays. Give large grids more columns where useful.
- Android counts a window as compact below 600 dp wide, medium from 600, and expanded from 840. Its height is compact below 480 dp: a phone on its side is wide but low, so check that every rail item fits before you swap the bottom bar for a rail. Measure it with the largest text and add the system bars: six items need about 550 dp. In Compose, let the content beside the rail consume the start inset that the rail already uses, or a page with its own inset padding counts a side notch twice.
- Pick a navigation bar, rail or drawer to fit the space. Keep destinations, labels, selection and the main action consistent. Avoid orientation locks and fixed aspect ratios as layout fixes.

## Keep one model of the user's work

- Decide which items belong together, such as a list with its selection or a form with a live preview. Keep selection, scroll positions and drafts above layout branches. Give each list its own stable item keys and scroll state.
- In Compose, `if (isWide) Row { … } else Column { … }` builds the content again and drops what it remembered. Use one custom `Layout` that always holds the same columns and only places them beside or below each other. Keep the `Scaffold` with the navigation host at one place in the tree too, and add the rail next to it.
- With Navigation 3, consult `android-navigation-3` for history and adaptive scenes. A resize changes which destinations are visible. It must not create history, double-submit a form or restart a camera session.
- Preserve focus and inputs across resize and activity recreation. Store only appropriate small values in saved state. Test process recreation separately from rotation.

## Keep controls clear of the fold

- Observe [folding features](https://developer.android.com/develop/adaptive-apps/guides/foldables/make-your-app-fold-aware) while the screen is active. Distinguish a flat continuous display from a separating or occluding hinge.
- Map the hinge bounds from window pixels to the layout's coordinate space exactly once. Account for offsets, insets and density. A hinge may be off-centre, horizontal, vertical or zero-width.
- Keep text, controls and dialogs within usable regions. Consider a preview above the fold and controls below in tabletop posture. Preserve a single-pane fallback when one region is too small.

## Check transitions as well as screenshots

Sizes to cover: a phone (411 × 891 dp), a phone on its side, an unfolded square foldable (about 800 × 800), an 8-inch tablet upright and on its side, and a 10-inch tablet (1280 × 800). Screenshot tests can use these sizes without a device. To test folding itself without one, put the app in a `Box` whose size is state, change the size in the middle of a task and check what is still there. That keeps the activity; a real fold may start it again, where only saved state and ViewModels survive, so try that on a foldable emulator too. Sensitive input that is left out of saved state on purpose should be gone.

1. Start on a compact window with a selected item, scrolling and a partially filled form. Resize to a wide window, then back. Keep the same selection, text and navigation history.
2. Check landscape, narrow split screen, expanded width and large fonts with the keyboard open. Verify the primary action is reachable, all panes scroll as intended and focus order works with a keyboard.
3. Exercise book and tabletop postures on a foldable emulator or device. Include an off-centre or occluding hinge in layout tests. Resizing a flat emulator covers window size only.
4. Record the tested window sizes, postures and skipped hardware cases. Use fictional data for screenshots and compare compact and expanded baselines separately.
