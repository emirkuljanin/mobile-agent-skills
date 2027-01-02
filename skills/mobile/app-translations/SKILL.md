---
name: app-translations
description: Texts and translations in native Android and iOS apps, covering strings.xml and String Catalogs, plurals, whole sentences with placeholders, formats for dates and numbers, screen reader texts and automatic checks. Use when adding or changing any text a user can see or hear, adding a language, or fixing a layout that breaks in another language.
metadata:
  group: mobile
  origin: used
---

# Texts and translations

> **This project's own rules** are in `docs/skills/app-translations.md`, if that file exists. Read it too: where the two disagree, it wins.

## Rules
- **No visible text in code**, screen reader texts included. Android: `res/values/strings.xml`, plus `values-<lang>/`. iOS: a String Catalog (`Localizable.xcstrings`).
- Add every language **in the same change**. A missing key falls back silently, and nobody notices.
- Translate **whole sentences** with numbered placeholders (`%1$s`, `%2$d`; on iOS `%1$@`). Never glue parts together: the word order differs.
- Counts use plurals (`<plurals>`; "Vary by Plural" in the catalog). "1 days" is a bug.
- Dates, numbers and units come from the platform's formatter with the user's locale. A pattern written by hand goes in the translation file.
- Key names describe the place and the job (`history_empty_reason`), not the English text.
- The screen state holds a **key with its values**, not a finished string. Then a language change works, and tests don't depend on English.

## Errors
A translated sentence that says what happened and what to do. Technical detail comes after it, marked as detail, and never with private data.

## Checks worth automating
- each language has every key, with the same placeholders
- no string literal in screen code (Android Lint `HardcodedText` covers XML layouts only, **not Compose**: use a rule of your own)
- one UI test runs the main screens in the longest language
- the largest font size, and a right-to-left language if you plan one

## iOS extras
- Texts in `Info.plist` (permission reasons) are translated too, in `InfoPlist.xcstrings`.
- Check the built `.app` for the `.lproj` folders: a language missing from the project settings is left out without an error.

## Android extras
- Offer the per-app language setting (`generateLocaleConfig` in the Android Gradle Plugin).
- `tools:ignore="MissingTranslation"` needs a comment with the reason.
