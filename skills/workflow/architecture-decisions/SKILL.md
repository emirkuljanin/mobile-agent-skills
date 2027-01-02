---
name: architecture-decisions
description: When and how to write an architecture decision record (ADR), covering the triggers, a one-page format, and how to change or supersede one. Use before adding a module, plugin, large library or new storage for data or secrets, before changing how layers talk to each other, or when someone asks why the project is built the way it is.
metadata:
  group: workflow
  origin: used
---

# Architecture decisions

> **This project's own rules** are in `docs/skills/architecture-decisions.md`, if that file exists. Read it too: where the two disagree, it wins.

An ADR stops the next agent, or you in six months, from undoing a decision without knowing why it was made.

## Write one before coding when you
- add a module, target or build plugin
- add a library that brings native code, replaces an approach an ADR chose, or touches crypto, payments or private data
- change where data or secrets live
- change who may call whom
- change a pinned version in a way that limits other choices
- pick one of two platforms' ways of doing something, and the apps will differ

Don't write one for a choice you can undo in an hour. One line under "Decisions I made" is enough.

## Format (one page: `docs/adr/0000-template.md`)
- **Context:** the problem and the limits. Facts, with a link when they come from outside.
- **Decision:** what we do, in the present tense.
- **Consequences:** what gets easier, what gets harder, and **what would make us look at it again**.
- **Alternatives considered:** each with the reason it lost.

## Rules
- Next free number, never reused. Add a row to the index in `docs/adr/README.md`.
- The status is Proposed until the owner accepts it. An agent never accepts its own ADR.
- A new decision **supersedes** the old one: a new file, and one status line changed in the old one. Fix factual errors any time, with the date.
- Can the decision be checked by a machine? Then add the check in the same change, and link both ways.
