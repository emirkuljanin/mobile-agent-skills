---
name: ios-secure-storage
description: Storing secrets and private data on iOS, covering the Keychain, accessibility classes, file protection, iCloud and computer backups, hiding secrets in the app switcher and from screen recordings, the pasteboard and privacy manifests. Use when storing a token, key or personal data on iOS, showing a secret on screen, or changing backup or export.
metadata:
  group: ios
  origin: adapted
---

# Secure storage on iOS

> **This project's own rules** are in `docs/skills/ios-secure-storage.md`, if that file exists. Read it too: where the two disagree, it wins.

## Where things go
| What | Where |
|---|---|
| Secret (token, key) | Keychain |
| Settings | `UserDefaults`. Never a secret: it's a readable file, also in backups |
| Private data | Application Support, with file protection |
| Something the user takes out | the document picker or share sheet, on their request |

## Keychain
- `kSecClassGenericPassword` with a fixed service and an account.
- Accessibility: `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` by default. `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` when background work needs the secret. `ThisDeviceOnly` keeps it out of other devices and out of a restore to a new phone.
- `SecItemAdd` returns `errSecDuplicateItem` when it's there: then `SecItemUpdate`. Don't delete and add, because a crash in between loses the secret.
- **Check every `OSStatus`.** `errSecItemNotFound` means "not there". `errSecInteractionNotAllowed` means "the phone is locked": the secret still exists. Mixing them up makes apps log people out or overwrite a key.
- Uninstalling usually leaves Keychain items behind. Apple promises nothing either way: handle an old item after a new install.
- Behind a protocol, with a fake in tests. Test the real Keychain once on a device with a passcode.

## Files and backups
- Files are protected until the first unlock by default. Use `.complete` for more, but then background work can't read them while the phone is locked.
- Application Support is part of iCloud and computer backups. Set `isExcludedFromBackup` when it shouldn't be, and do it again after the file is replaced.

## Secrets on screen
iOS has no official switch that blocks screenshots.
- App switcher: cover the content when the scene becomes `.inactive`. `.background` is too late for the picture.
- Recording and mirroring: watch the scene capture state (`UIScreen.isCaptured` before iOS 17), and cover the content while it's on.
- A sheet, an alert or the keyboard lies above your cover. Use a window of its own at a higher level, and close the keyboard.
- Tell the user that a screenshot is still possible.
- Pasteboard: set `.localOnly` and an `.expirationDate`, so that it doesn't travel to other devices and disappears.

## In code
- The secret is never in observable state longer than its screen needs it, never in logs, errors or `@SceneStorage`.
- A type that holds it has its own `description` and `debugDescription`.

## Store and network
- `PrivacyInfo.xcprivacy` lists the data you collect and the "required reason" APIs you call (`UserDefaults` is one of them), also those of your packages.
- Keep App Transport Security on. Each exception is for one domain, with a reason.
