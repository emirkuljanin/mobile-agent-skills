---
name: swiftui
description: Building iOS screens with SwiftUI, covering the state enum, observable model and view pattern, the four UI states, state ownership, view identity and performance, navigation, safe areas and keyboard, theme, Swift Charts, previews and accessibility. Use for any SwiftUI work, a view that redraws too often or loses its state, or a layout that breaks with large text.
metadata:
  group: ios
  origin: new
---

# SwiftUI

> **This project's own rules** are in `docs/skills/swiftui.md`, if that file exists. Read it too: where the two disagree, it wins.

## Screen pattern
```
Feature<X>/
├─ <X>State.swift    enum: loading | empty(Reason) | failed(ErrorText) | content(Content)
├─ <X>Model.swift    @MainActor @Observable final class: state + functions for events
├─ <X>Screen.swift   owns the model, starts loading with .task
└─ <X>View.swift     gets the state and closures. No model, so it can be previewed and tested
```
- `@Observable` needs iOS 17. Below that: `ObservableObject` with `@Published`. Don't mix both in one screen.
- **Four states, always.** `ContentUnavailableView` for empty and failed, with a reason and an action. A refresh keeps the old content on screen.
- Formatting happens in the model or a mapper, not in `body`.

## State
| Who owns it | Use |
|---|---|
| This view only | `@State private var` |
| The parent, and I change it | `@Binding` |
| A model this view creates | `@State` (observable), `@StateObject` (older) |
| A model given to me | a plain property, `@Bindable` when I need bindings, `@ObservedObject` (older) |

Never copy a parameter into `@State`: it's read only once.

## Identity and speed
- `ForEach` needs stable IDs from the data. `id: \.self` and indices break animations and state when the list changes.
- `if/else` around a view creates a new one with new state. Prefer a changed modifier (`.opacity`, `.disabled`).
- Keep `body` cheap, and split big ones into small views (`struct`, not only computed properties): SwiftUI then redraws less.
- Long lists: `List` or `LazyVStack`. Measure with the SwiftUI instrument before optimising.

## Navigation
`NavigationStack` with a typed path that the model or a router owns. Sheets with `.sheet(item:)`: no separate Boolean that can disagree with the data.

## Layout
- Respect the safe area. Bars: `safeAreaInset`, so that the last row isn't hidden.
- Dynamic Type: system text styles, `ViewThatFits` or a changed layout for the largest sizes. No fixed heights around text.
- Check the smallest iPhone, landscape, and iPad when you support it. Wide windows and foldables: `ios-adaptive`.

## Theme
Colours come from the asset catalog or the design system, with light and dark. No colour written in a screen. On newer iOS versions, bars and buttons get the system's look by themselves: don't draw your own copy of it.

## Swift Charts
Plain models as input. A gap in the data is a gap, not a zero (`series:` or separate marks). Axes have units, and colour isn't the only signal. Add an `accessibilityLabel` or a chart descriptor.

## Accessibility
- Every control has a label. Decoration gets `.accessibilityHidden(true)`, a card `.accessibilityElement(children: .combine)`.
- Touch areas of at least 44 × 44 pt.
- Respect `accessibilityReduceMotion`.
- Walk through the screen once with VoiceOver. If you couldn't, list it as not verified.

## Previews
One `#Preview` per state, with made-up data, plus dark and the largest text for the main one.
