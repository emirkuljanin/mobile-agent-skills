---
name: feature-parity
description: Keeps a native Android app (Kotlin) and a native iOS app (Swift) in step without shared code, covering one shared spec, shared test cases as JSON, a parity table, and what should differ per platform on purpose. Use when a feature exists or will exist in both apps, when porting a feature between Kotlin and Swift, or when the two apps give different results.
metadata:
  group: mobile
  origin: new
---

# Two native apps, one behaviour

> **This project's own rules** are in `docs/skills/feature-parity.md`, if that file exists. Read it too: where the two disagree, it wins.

Without shared code, the same rule is written twice and drifts. What you share is the **spec and the examples**, not the implementation.

## Shared (one place, both apps follow it)
- `docs/product.md`: what each screen shows, the defaults, the empty reasons.
- **Rules with numbers:** formulas, limits, rounding, sorting, date boundaries.
- **Test cases as JSON** in `shared-tests/<rule>.json`, read by both test suites:
  ```json
  { "rule": "delivery-fee", "version": 1, "cases": [
    { "name": "just under the free limit", "in": { "total": "499.99", "currency": "NOK" }, "out": { "fee": "49.00" } },
    { "name": "exactly at the limit",      "in": { "total": "500.00", "currency": "NOK" }, "out": { "fee": "0.00" } }
  ] }
  ```
  Amounts are strings, so that no parser rounds them. A new edge case goes in the JSON first, and then both apps must pass it.
- API contracts, analytics names, translation keys.

## Different on purpose
Navigation, back behaviour, date pickers, share sheets, permissions, haptics, typography, settings. Follow each platform. A list of deliberate differences in `docs/product.md` stops the next agent from "fixing" them.

## The parity table (`docs/status.md`)
| Feature | Android | iOS | Difference, and why |
|---|---|---|---|
| History list | done | done | - |
| Background refresh | done | partly | iOS decides when it runs |

## Porting a feature
1. Read the spec and the JSON cases, then the other app's **tests**, then its code.
2. Port the behaviour, not the lines. Kotlin's `Flow` becomes `AsyncSequence` or observable state, whatever fits.
3. Write the tests first from the JSON cases.
4. Found a bug in the original? Fix both, or write it down. Never copy it silently.

## Where the two usually disagree
| Topic | Kotlin / Android | Swift / iOS |
|---|---|---|
| `Int` | 32 bits | 64 bits |
| Integer overflow | wraps silently | crashes (use `&+` to wrap) |
| String length | UTF-16 units | user-visible characters (`count`) |
| Rounding `.5` | `roundToInt()` rounds up | `.rounded()` rounds away from zero |
| First day of the week, 12/24 h | from `Locale` | from `Locale` and the user's own setting |
| Missing JSON field | default value, or an exception | `nil` for optionals, or a thrown error |
| Decimal numbers for money | `BigDecimal` | `Decimal` |

Put a case in the shared JSON for each row that your rule touches.
