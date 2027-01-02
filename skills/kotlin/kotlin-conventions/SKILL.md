---
name: kotlin-conventions
description: Idiomatic Kotlin for native Android projects, covering coroutines, dispatchers, Flow and StateFlow, cancellation, error handling, kotlinx.serialization DTOs, time and time zones, null safety, visibility and style. Use when writing or reviewing any Kotlin code, or when chasing a race, a leak, a frozen screen or a wrong date.
metadata:
  group: kotlin
  origin: used
---

# Kotlin conventions

> **This project's own rules** are in `docs/skills/kotlin-conventions.md`, if that file exists. Read it too: where the two disagree, it wins.

## Coroutines
- A `suspend` function is **safe to call from the main thread**. The class that blocks moves the work: `withContext(dispatcher) { … }`. The caller never has to know.
- Dispatchers are constructor parameters with a default (`dispatcher: CoroutineDispatcher = Dispatchers.IO`), so that tests can control them.
- No `GlobalScope`, no `runBlocking` outside tests and `main`.
- Work belongs to the scope that should end it: a screen's work to `viewModelScope`; work that must outlive the screen (a sync, an upload) to an app-scoped object or WorkManager.
- **Cancellation is an exception.** `catch (e: Exception)` and `runCatching` swallow `CancellationException`. Catch specific types, or rethrow it first.
- Cleanup goes in `finally`. If the cleanup suspends, wrap it in `withContext(NonCancellable)`.
- Callback API to coroutine: `suspendCancellableCoroutine` for one answer, `callbackFlow` with `awaitClose` for many. Resume once only, and unregister when cancelled.
- "Only one at a time" is a `Mutex` in the one class that owns the work, not a boolean on the screen.

## State
- One `MutableStateFlow` per screen, private, exposed with `asStateFlow()`. Change it with `update { it.copy(…) }`, never by reading and then writing.
- `StateFlow` drops equal and intermediate values. Something that must arrive exactly once (navigation, a message) is part of the state and gets cleared, or goes through a `Channel`.
- Share a cold flow with `stateIn(scope, SharingStarted.WhileSubscribed(5_000), initial)`.

## Errors
- Expected failures are values: a sealed type or `Result`. Exceptions are for bugs and for the edge to a library.
- Translate errors at the layer border: the data layer turns `IOException` into `AppError.Offline`. The screen turns that into a text.
- A swallowed exception needs a comment with the reason.
- No secret and no personal data in an error message.

## JSON (kotlinx.serialization)
```kotlin
val JsonFormat = Json { ignoreUnknownKeys = true; explicitNulls = false; coerceInputValues = true }
```
- One shared instance. `@Serializable` DTOs live in the data layer, and a mapper turns them into domain models. **A DTO never reaches a screen.**
- For a server or device you don't control, every DTO field is nullable with `= null`, and the mapper decides what's required.
- `coerceInputValues` hides an unknown enum value behind the default: make that default mean "unknown".

## Time
- Inject the clock and the time zone. Domain code takes `today: LocalDate` as a parameter.
- Store instants as UTC. Turn them into a date only with an explicit zone. Zones have fractional offsets, and a day can have 23 or 25 hours: add days to a date, not 24 hours to an instant.
- Name units: `timeoutMs`, `startUnixS`. Better, use `Duration`.

## Types and style
- Immutable by default: `val`, `data class`, read-only collections.
- `!!` needs a reason next to it. `requireNotNull(x) { "why" }` says more.
- Sealed types with an exhaustive `when` and **no `else`**, so that a new case breaks the build where it matters.
- Smallest visibility that works: `private`, then `internal`.
- Official style, trailing commas, a fixed line length, checked by ktlint. Names over comments; comments say why.
