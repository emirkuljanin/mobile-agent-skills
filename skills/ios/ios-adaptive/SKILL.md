---
name: ios-adaptive
description: Designing and checking iOS layouts for wide and changing windows, covering iPad, iPhone Duo and other foldables, Split View, size classes, where the tabs go, reserved regions around a fold, and keeping the user's place when the window changes. Use when an iOS screen stretches, clips or loses state on a wide display, when adding iPad or iPhone Duo support, or when an app shows black space on the inner display.
metadata:
  group: ios
  origin: new
---

# Adaptive iOS layouts

> **This project's own rules** are in `docs/skills/ios-adaptive.md`, if that file exists. Read it too: where the two disagree, it wins.

Apple's own pages come first, because names and behaviour still change: [Preparing your app for iPhone Duo](https://developer.apple.com/documentation/technologyoverviews/preparing-your-app-for-iphone-duo), [Designing for iPhone Duo](https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo) and the [tech talk](https://developer.apple.com/videos/play/tech-talks/111461/). The Android side is `android-adaptive`.

## Find out what the app gets
- **The SDK decides how much of a foldable's inner display an app fills.** An app built with an older SDK still runs, in a window of a familiar phone size with empty space around it. Look up which SDK gives the full display, and which Xcode the CI machine has, before designing anything.
- A newer Xcode is a toolchain change: check that the other tools support it (`toolchain-upgrade`), and do it as its own piece of work.
- iPad is a separate decision. Look at the target's device families: a project generator may have switched iPad on without anyone choosing it.

## Choose the layout from the window
- Use size classes and the size of the container. **Never the device model, `userInterfaceIdiom`, the orientation or the main screen's size.** An iPad in Split View can be narrower than a phone.
- A foldable's outer display is compact in width. Its inner display is regular in both directions, and may ignore the supported orientations in Info.plist.
- Give each card or column a minimum width, and use two columns only when both fit. Scale that minimum with the text size. The other way round, keep text and forms from getting wider than is comfortable to read.
- Don't design a layout per pose. One compact and one regular layout cover them.

## Tabs
- `TabView` and `UITabBarController` move the tabs by themselves. A `UITabBar` that you place yourself doesn't: you choose its place for each width.
- The same tabs, names and order in every layout. Only the place changes.

## Keep the user's place
- Opening, closing and resizing change the window's size while the app runs. The open tab, the picked item, a half-filled form, the scroll position and a running task all stay.
- In SwiftUI, `if isWide { A } else { B }` makes new views with new state. Keep the state above the branch, or keep one structure and change only its layout (`AnyLayout`, `ViewThatFits`).
- No extreme changes between the displays: people open the phone in the middle of something.

## The fold
- Standard containers keep clear of it. A custom layout asks for the **reserved regions** and keeps text, buttons and dialogs out of them. Look the API up in the SDK you build with.
- A scrolling page of cards usually needs nothing extra: content moves past the fold.

## Check
1. Smallest iPhone, an iPad upright and on its side, and an iPad in Split View. Each with the largest text.
2. The foldable's simulator, in each pose and turned, if the Xcode you have offers it. If not, list it as not verified: an iPad simulator shows the width, and nothing about the fold.
3. Change the size in the middle of a task: a picked day, a half-filled form, a page opened from a tab. Then change it back.
4. Without a Mac: let CI start an iPad simulator next to the iPhone one and keep both pictures (`ios-build-and-ci`).
