---
name: kotlin-testing
description: Writing Kotlin unit tests that prove behaviour, covering fakes over mocks, runTest and virtual time, testing StateFlow and ViewModels, made-up fixtures, edge cases to always include and how to prove that a test can fail. Use when adding or fixing unit tests in a Kotlin project, or when a test is flaky.
metadata:
  group: kotlin
  origin: used
---

# Kotlin unit tests

> **This project's own rules** are in `docs/skills/kotlin-testing.md`, if that file exists. Read it too: where the two disagree, it wins.

## Fakes over mocks
- Each interface gets **one** shared fake (`FakeUserRepository`) in a test-only module or `testFixtures`. It holds state and behaves; it doesn't record a script of calls.
- Add or extend the fake in the same change as the interface.
- Mock only what you can't fake, such as a final class from a library.

## Coroutines
- `runTest { … }` skips delays in virtual time. Pass the test's dispatcher into the class under test.
- ViewModels: `Dispatchers.setMain(StandardTestDispatcher())` before, `resetMain()` after, in a JUnit rule.
- `StandardTestDispatcher` runs nothing until you ask (`runCurrent()`, `advanceUntilIdle()`): it shows the loading state. `UnconfinedTestDispatcher` runs at once and hides ordering bugs.
- A `StateFlow` may skip values. Assert the states that matter, one step at a time, or use Turbine.
- Never `Thread.sleep` or a real clock. That's where flaky tests come from.

## What to test
- Names say the behaviour: `` `keeps the old list when the refresh fails` ``.
- For every rule: the normal case, exactly at the limit, just past it, empty, null or missing, and an error in the middle.
- For every repository: a failure, an unknown field, a missing field.
- For everything long-running: cancelled halfway, and started twice.
- For dates: a zone with a half-hour offset, a change to summer time, the turn of the year.

## Assertions
- Assert what the user or caller gets, not how it was computed. `assertNotNull` alone proves almost nothing.
- **Prove that the test can fail:** break the code for a moment, see it go red with a clear message, and put the code back. Always do this for a regression test and for a build rule.
- Never compute the expected value with the code under test.

## Fixtures
- Builders with defaults: `order(total = "499.99")`. The test shows only what matters.
- Made-up data, with a fixed seed when it's generated.

## Fixing a bug
Test first: write the one that fails because of the bug, then fix. A bug without a test comes back.
