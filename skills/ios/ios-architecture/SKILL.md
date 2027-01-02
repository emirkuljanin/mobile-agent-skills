---
name: ios-architecture
description: Where code belongs in a native iOS app, covering layers, Swift packages as module borders, protocols for system features, dependency injection, app and scene lifecycle, ownership of long-running work and the starter project layout. Use when placing new code, adding a package, type or dependency, wiring objects, or reviewing the structure.
metadata:
  group: ios
  origin: new
---

# iOS architecture

> **This project's own rules** are in `docs/skills/ios-architecture.md`, if that file exists. Read it too: where the two disagree, it wins.

## Layers
`View → Model (@Observable) → (use case) → Repository → data source (network, database, device)`

- Dependencies point one way. The domain imports `Foundation` at most: no SwiftUI, no SwiftData.
- DTOs and database models stay in the data layer.
- **One owner per piece of state or work.** Two objects that can both start a sync will one day do it at the same time.

## Layout
```
App/                 @main, scenes, wiring, navigation
Packages/
  Domain/            models and rules
  Data/              repositories, DTOs, storage, network
  DesignSystem/      colours, type, shared views
  TestSupport/       fakes and made-up data. Only test targets depend on it
  Feature<X>/        views + models. Never imports another feature
```
Local Swift packages are the cheapest architecture rule: what isn't in `dependencies` can't be imported. A small app can begin with folders, and split when borders get crossed.

## System features behind protocols
1. A protocol in domain terms (`protocol FileExporting { func save(…) async throws -> SaveResult }`).
2. The implementation next to the framework it uses (`KeychainStore`, `CoreBluetoothTransport`).
3. UIKit parts that must present something (document picker, share sheet) are wrapped once, close to the app target.
4. Results are values: `granted`, `denied`, `cancelled`. After a permission is denied, iOS doesn't ask twice: send the user to Settings.
5. Not built yet? An `Unavailable<Name>` that fails with a clear message, never a test fake.

Keep protocols for real borders. A protocol with one implementation and no fake is only extra typing.

## Wiring
- One container built in the `App`, passed on through initialisers. `@Environment` is fine for things most views need. No global `shared` that tests can't replace.
- A model gets what it needs in `init`.

## Lifecycle
- The app can be ended at any time in the background, **without a call**. Save when the scene becomes `.inactive` or `.background`, not at the end.
- Restore what the user typed or picked with `@SceneStorage` or your own store. Never a secret.
- Several windows on iPad: state per window belongs to the scene, not to a global.
- Work that should finish after the user leaves needs `beginBackgroundTask` (short) or `ios-background-work`.

## Project file
Merge conflicts in `project.pbxproj` cost time, and an agent can't edit it safely by hand. Use Xcode's synchronized folders, or generate the project (XcodeGen, Tuist) and keep only the spec in git.

## Checked by the build
Package borders do most of it. For the rest, use SwiftLint custom rules or a small test that reads the sources (for example "no `import SwiftUI` in Domain"). When a rule fails, fix the code.
