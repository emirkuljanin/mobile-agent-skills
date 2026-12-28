# Reminders per folder

A few lines that a tool loads by itself when an agent opens a matching file. They only point to the skill that holds the full rule.

- **Claude Code:** `.claude/rules/<name>.md`, with `paths:` as below.
- **Cursor:** `.cursor/rules/<name>.mdc`, with `globs:` instead.
- **GitHub Copilot:** `.github/instructions/<name>.instructions.md`, with `applyTo:`.
- **Other tools:** put an `AGENTS.md` in the folder itself.

```markdown
---
paths:
  - "**/data/secure/**/*.kt"
  - "Packages/Data/Sources/**/Keychain*.swift"
---
# Secrets
You opened code that handles a secret. Follow `android-secure-storage` or `ios-secure-storage` first:
- Never in logs, errors or screen state.
- "Not there" and "can't be read" are different results.
```
