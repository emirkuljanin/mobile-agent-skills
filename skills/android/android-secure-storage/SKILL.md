---
name: android-secure-storage
description: Storing secrets and private data on Android, covering the Android Keystore, encrypting with AES-GCM, DataStore, backups and data extraction rules, FLAG_SECURE, the clipboard, exports and safe handling of a key that can't be read. Use when storing a token, key or personal data, showing a secret on screen, or changing backup or export.
metadata:
  group: android
  origin: used
---

# Secure storage on Android

> **This project's own rules** are in `docs/skills/android-secure-storage.md`, if that file exists. Read it too: where the two disagree, it wins.

## Where things go
| What | Where |
|---|---|
| Secret (token, key) | encrypted with a key from the Android Keystore, in private storage |
| Settings | DataStore |
| Private data | database or files in the app's own folder |
| Something the user takes out | a file they choose with the system picker, never a silent copy |

## Keystore pattern
- Create an AES-256-GCM key in `AndroidKeyStore`. It can't be exported. Encrypt the secret with it and store the ciphertext with its IV.
- Let the cipher make a **new IV for each encryption**. Reusing one breaks GCM.
- `EncryptedSharedPreferences` is deprecated: don't start with it.
- Behind an interface: `suspend fun store / load / delete`. Tests use a fake; one instrumented test uses the real Keystore.
- Keystore calls can be slow or fail: never on the main thread.

## When the secret can't be read
A Keystore key can disappear (restored backup, some vendor updates, a changed lock screen if you tied the key to it).
- "Not there" and "there but unreadable" are **different results**. Report unreadable only when that's certain, not after one failed try.
- Never overwrite an unreadable secret on your own. Ask the user, and say what they lose.
- Is it the only copy in the world? Then store it **before** you use it anywhere, and offer a backup.

## Handling in memory and UI
- Never in a `StateFlow`, `SavedStateHandle`, navigation argument, log or exception text.
- A class that holds it overrides `toString()`. A `data class` prints everything.
- A screen that shows it sets `FLAG_SECURE`, which blocks screenshots and the picture in recent apps. Clear the flag when leaving.
- Clipboard: mark it with `ClipDescription.EXTRA_IS_SENSITIVE`, and clear it afterwards if it's still yours.

## Backups
- Decide on purpose. `android:allowBackup="false"` stops the cloud backup; from Android 12, `dataExtractionRules` also controls transfer from phone to phone.
- If backups are on, exclude the encrypted secret: its Keystore key doesn't come along, so it would arrive unreadable.

## Network
HTTPS only (the default), no trust-all code "for testing", and no secret in a URL. Certificate pinning only with a plan for the day the certificate changes.
