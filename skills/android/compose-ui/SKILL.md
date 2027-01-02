---
name: compose-ui
description: Building Android screens with Jetpack Compose and Material 3, covering the UiState, ViewModel and Screen pattern, the four UI states, state hoisting, recomposition and performance, insets and edge-to-edge, theme, charts on Canvas, previews and accessibility. Use for any Compose UI work, a janky or wrongly redrawn screen, or a layout that breaks with large text or in landscape.
metadata:
  group: android
  origin: used
---

# Compose UI

> **This project's own rules** are in `docs/skills/compose-ui.md`, if that file exists. Read it too: where the two disagree, it wins.

## Screen pattern
```
feature/<x>/
├─ <X>UiState.kt     sealed interface: Loading | Empty(reason) | Error(text) | Content(ready-made values)
├─ <X>ViewModel.kt   StateFlow<UiState> + functions for events
├─ <X>Screen.kt      <X>Screen(viewModel): collects the state
│                    <X>Content(state, onEvent…): no ViewModel, so it can be previewed and tested
└─ <X>Previews.kt    one preview per state, with made-up data
```
- Collect with `collectAsStateWithLifecycle()`.
- Formatting (units, dates, "—" for missing) happens in the ViewModel or a mapper, not in the composable.
- **Four states, always.** Empty says why and what to do ("No orders yet. Your first one shows up here."). Error offers Retry. A refresh keeps the old content on screen.

## State and recomposition
- State goes down, events go up. A composable owns only pure UI state, such as an open menu.
- `remember` survives recomposition, `rememberSaveable` survives rotation and process death.
- Side effects only in `LaunchedEffect` or `DisposableEffect`, with the right keys. Calling the ViewModel from the body of a composable is a bug.
- Read fast-changing values (scroll, animation) as late as possible: pass a lambda, or read them in the draw or layout phase.
- `LazyColumn` items get a stable `key` and a `contentType`.
- Measure before you optimise: release build, Layout Inspector's recomposition counts, or a macrobenchmark. Debug builds are always slow.

## Layout
- Edge-to-edge is the default on current target SDKs. Use the `Scaffold` padding or `WindowInsets`; forms need `imePadding()`. Check the last item of every list against the navigation bar.
- Works in landscape, in split screen and on a tablet. A dialog's text scrolls.
- Works at the largest font size. No fixed heights around text; `sp` for text, `dp` for the rest.

## Theme
- Colours and type styles come from `MaterialTheme`. A colour written in a screen is a bug, also `Color.Red`.
- Light and dark are both designed, not inverted. Check contrast: 4.5:1 for text, 3:1 for large text and symbols.
- The launch window has the theme's background, or the app flashes when it opens.

## Charts
- Take plain models (`List<Point?>`), never DTOs. A gap in the data is a gap in the line, not a zero.
- Label axes with units. Colour is never the only signal.
- Canvas has no content for screen readers: add a one-sentence summary in `semantics { contentDescription = … }`.

## Accessibility
- Touch targets of at least 48 dp. `contentDescription` on icons that mean something, `null` on decoration.
- Merge a card into one element with `semantics(mergeDescendants = true)`, and mark headings.
- An endless animation stops when the user has turned animations off.
- Walk through the screen once with TalkBack. If you couldn't, list it as not verified.
