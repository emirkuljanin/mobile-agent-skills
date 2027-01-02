---
name: secrets-and-privacy
description: Keeps repositories, logs, tests and screenshots free of secrets and personal data, covering what is sensitive, where it may live, redaction, made-up fixtures, gitignore, secret scanning and what to do after a leak. Use when storing anything sensitive, adding logs, test data, demo data or screenshots, exporting data, or before a commit. For the platform code see android-secure-storage and ios-secure-storage.
metadata:
  group: workflow
  origin: used
---

# Secrets and privacy

> **This project's own rules** are in `docs/skills/secrets-and-privacy.md`, if that file exists. Read it too: where the two disagree, it wins.

Treat everything committed as published, also in a private repository: it gets cloned, forked and pasted into tools.

## 1. Make the table once per project (in AGENTS.md or docs/)
| Data | May live in | Never in |
|---|---|---|
| Tokens, keys, passwords | Keystore / Keychain | git, logs, errors, databases, screen state, analytics |
| Personal data (health, location, contacts, names) | the app's private storage | git, logs, crash reports, test fixtures |
| Identifiers (serial, device ID, email) | private storage, shown shortened | logs in full, screenshots, issues |
| CI secrets (signing, store keys) | the CI's secret store | workflow files, build logs |

## 2. Logging
- One `Log` interface. A build check or lint rule rejects the platform's log and `print` anywhere else.
- Release builds log nothing private. The simplest rule that holds: release builds log nothing.
- Every message goes through a redactor. Never log a request body, a response body or a raw payload.
- An error message never contains the secret. Override the text form of a class that holds one (`toString()` in Kotlin; `description` and `debugDescription` in Swift).

## 3. Fixtures, demo data and screenshots
- **Made up, always.** Write a small generator with a fixed seed. Never trim real data into a fixture: "anonymised" data often isn't.
- Screenshots, in tests and in the README, come from demo data only. Look at each one before committing it.
- Test keys are obviously fake (`0123456789abcdef…`) and are the only ones the scanner allows.

## 4. Guards
- `.gitignore`: databases, captures, logs, exports, `local.properties`, keystores, `*.p12`, `*.mobileprovision`, `.env`.
- `gitleaks` before each commit (git hook) and in CI. Add a rule for your own key format: the default rules don't know it.
- A hook that refuses data files by extension, because `git add -f` skips `.gitignore`.

## 5. AI tools
- What you paste into a chat leaves the machine. Never paste a real key or real user data, and don't let an agent read them "to check".
- Agents describe a problem in shapes and counts ("3 rows without a date"), not with the rows.

## 6. After a leak
1. Make the secret useless first (revoke or rotate). Deleting the commit isn't enough.
2. Tell the owner at once, with what leaked and since when.
3. Rewriting published history is the owner's decision.
4. Add the scanner rule that would have caught it.
