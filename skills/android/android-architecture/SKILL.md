---
name: android-architecture
description: Where code belongs in a native Android app, covering modules, layers, dependency direction, interfaces for platform features, Context-bound versus Activity-bound code, dependency injection, long-running work ownership and the starter project layout. Use when placing new code, adding a module, class or dependency, wiring objects, or reviewing the structure.
metadata:
  group: android
  origin: used
---

# Android architecture

> **This project's own rules** are in `docs/skills/android-architecture.md`, if that file exists. Read it too: where the two disagree, it wins.

## Layers
`Composable → ViewModel → (use case) → Repository → data source (network, database, device)`

- Dependencies point one way. The domain knows no Android, no database and no JSON.
- A use case only when two screens share a rule, or when a rule is worth its own test.
- DTOs and database entities stay in `data`. Screens get domain models or ready-made UI values.
- **One owner per piece of state or work.** Two classes that can both start a sync will one day do it at the same time.

## Modules
Start small, and split when a build gets slow or a border keeps being crossed:
```
app/            Application, MainActivity, manifest, wiring, navigation, workers
core/domain/    models and rules. Plain Kotlin module: no Android import possible
core/data/      repositories, DTOs, database, network
core/ui/        theme, shared components
core/testing/   fakes and made-up data. Only for test configurations
feature/<x>/    screens + ViewModels. Never depends on another feature
```
A plain Kotlin module for the domain is the cheapest architecture rule there is: the compiler enforces it.

## Platform features behind interfaces
1. The interface lives where it's used, in domain or data terms (`interface FileExporter { suspend fun save(…): SaveResult }`).
2. The implementation goes by what it needs:
   - **only a `Context`:** `core/data`, with the application context
   - **an `Activity`** (permission dialogs, pickers, window flags): `app/`. The Activity registers its launchers before it's started and attaches itself to a small holder. After a rotation the new Activity attaches again, and the waiting request goes on.
3. Results are values: `Granted | Denied(permanently) | Cancelled`. After process death a waiting request is lost: treat that as cancelled.
4. Not built yet? An `Unavailable<Name>` that fails with a clear message, never a test fake.

## Wiring
- Small app: one `AppContainer`, created by the `Application`, with constructor parameters. Bigger app: Hilt or Koin. Choose once, in an ADR.
- Constructor injection everywhere. No singletons that reach for a `Context` by themselves.
- Never keep an `Activity`, `View` or `Fragment` in anything that lives longer.

## Surviving Android
- **Process death:** what the user typed or picked goes in `SavedStateHandle` or on disk. Never a secret. Test it: put the app in the background, `adb shell am kill <package>`, then open it from the recent apps.
- **Configuration change:** the ViewModel survives, the Activity doesn't.
- The database is the source of truth when the app must work offline: screens watch it, a refresh writes to it.

## Checked by the build
Turn the layer rules into tests (Konsist or ArchUnit) and let the module graph forbid the rest. When a rule fails, fix the code. Loosening a rule is the owner's decision.
