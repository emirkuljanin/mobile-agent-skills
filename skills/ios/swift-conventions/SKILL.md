---
name: swift-conventions
description: Idiomatic modern Swift for native iOS apps, covering structured concurrency, actors and MainActor, Sendable, cancellation, value types, optionals, typed errors, Codable, dates and time zones, access control and style. Use when writing or reviewing any Swift code, fixing concurrency warnings, or chasing a data race, a retain cycle or a wrong date.
metadata:
  group: ios
  origin: new
---

# Swift conventions

> **This project's own rules** are in `docs/skills/swift-conventions.md`, if that file exists. Read it too: where the two disagree, it wins.

First look at the project's Swift version, language mode and **default actor isolation** (Xcode build settings or `Package.swift`). The same code can mean something different: with `MainActor` as the default, unmarked code runs on the main thread.

## Concurrency
- `async`/`await` and structured tasks. No new completion handlers, no `DispatchQueue` for new code unless an API asks for one.
- Screen state belongs to `@MainActor`. Slow work leaves it: a `nonisolated` or `@concurrent` function, or an `actor`.
- Shared mutable state goes in an `actor`. **An actor can be re-entered at every `await`:** check your assumptions again after it.
- `Sendable` comes from the design: structs, enums and actors. `@unchecked Sendable` needs a comment that says which lock protects it.
- Prefer `async let` and task groups. An unstructured `Task { }` needs an owner that stores and cancels it.
- Cancellation is cooperative: call `try Task.checkCancellation()` in loops. Never show `CancellationError` to the user as an error.
- Callback API: `withCheckedThrowingContinuation`, resumed **exactly once** on every path. Many values: `AsyncStream` with `onTermination`.
- In SwiftUI, `.task { }` and `.task(id:)` cancel by themselves. Use them before `onAppear { Task { … } }`.

## Types
- `struct` first, `enum` with associated values for states, `final class` only for identity or observation.
- No `!` outside tests and outlets. `guard let … else` early. `try!` and `fatalError` only for programmer errors, with a reason.
- `switch` over your own enum without `default`, so that a new case breaks the build where it matters.
- `[weak self]` where the closure outlives the call and `self` keeps the closure. Not everywhere by habit.

## Errors
- Domain errors are an enum. The data layer translates `URLError` and decoding errors into it; the screen turns it into a text.
- `try?` throws the reason away. Use it only when "it failed" is all you need to know.
- No secret and no personal data in an error text.

## Codable
- DTOs live in the data layer, and a mapper turns them into domain types. Screens never see a DTO.
- For a server you don't control: optionals, and an `unknown` case for enums (decode it yourself, because a new raw value throws).
- One configured `JSONDecoder` factory. `convertFromSnakeCase` has surprises with abbreviations (`userID`): write `CodingKeys` where it matters.

## Time
- Inject the clock, `Calendar` and `TimeZone`. Never `Date()` inside a rule.
- Add days with `Calendar`, not with 86 400 seconds.
- Fixed formats (`yyyy-MM-dd` from a server) need `Locale(identifier: "en_US_POSIX")` and an explicit time zone, or `ISO8601` parsing. For people, use `.formatted()`.

## Style
Swift API Design Guidelines, smallest access level that works, one formatter (swift-format or SwiftFormat) and SwiftLint in the check. No style talk in reviews.
