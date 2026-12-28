# <App name>: guide for AI coding agents

<One sentence: what the app is, and for whom.> Native Android (Kotlin) <and/or> native iOS (Swift).

This file is the single source of truth for every AI coding agent. `CLAUDE.md` and similar files only point here.

## How to work here
- For any "add/build/show/make X" request, start with the `add-feature` skill. Skills are Markdown playbooks in `.agents/skills/<name>/SKILL.md` (the same files are in `.claude/skills/` for Claude Code). If your tool doesn't load them by itself, open the file and follow it.
- **Don't ask what a request means.** Resolve it with `docs/product.md`, build it, and list your choices under "Decisions I made".
- Say what you **verified** and what you **didn't**, every time.
- **Hard stops. Ask first, and only for these:**
  - deleting or overwriting user data, on any device
  - changing a non-negotiable or an accepted ADR, or weakening a check
  - new tools on the machine, or bumps of pinned versions
  - tags, releases, store uploads, messages, and anything that costs money
  - <pushing to `main`? decide this>

## Non-negotiables
1. No secret and no real user data in git, logs, tests or screenshots (`secrets-and-privacy` skill).
2. <What must never happen in this app?>
3. Pinned toolchain: bumps go through the `toolchain-upgrade` skill.

## Repo map
```
<folder>/   <what it owns, and what it must not do>
docs/       product.md (what to build), status.md (what exists), adr/ (why)
```

## Layering
`Screen → ViewModel / Model → Repository → data source`. <Rules that matter here, one line each.>

## Toolchain (pinned)
- <Kotlin · Android Gradle Plugin · Gradle · compile/target/min SDK · JDK>
- <Xcode · Swift · minimum iOS>

## The standard check (run all of it)
```bash
<commands that prove the project is healthy>
gitleaks git --staged
```

## Definition of done
- [ ] The standard check passes
- [ ] Tests cover the new behaviour, and were seen failing where it matters
- [ ] Texts exist in every language
- [ ] Docs updated: `status.md`, and `product.md` or an ADR when needed
- [ ] Looked at on an emulator, simulator or phone, or listed as not verified
- [ ] The reply lists **Decisions I made**, **Verified** and **Not verified**

## Git
- Title line that says precisely what changed, then a few short bullets.
- <Who may push where. Branch or straight to main.>
- Never skip hooks, force-push or rewrite published history.

## Glossary
- **<Term>:** <what it means here>
