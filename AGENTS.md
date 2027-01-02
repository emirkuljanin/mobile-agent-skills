# Working on this repository

Playbooks for AI coding agents, plus a small installer. `README.md` explains the use.

- This is the one source for several projects. A general improvement is made here first, never only in a project's copy. What's true for one project stays in that project.
- One skill is `skills/<group>/<name>/SKILL.md`. The name is unique across all groups.
- The front matter has `name`, `description` (what it covers, and "Use when …"), `group` and `origin` (`used`, `adapted` or `new`). Never write `used` for something that nobody has used in a real project.
- A skill holds rules that are true for every project, under 120 lines. No project names, no version numbers that will be old in a month.
- Write plainly: what to do, then why in half a sentence. Mark what isn't verified.
- A new skill also gets a row in the README.
- The line under a skill's title names the project's own file, `docs/skills/<name>.md`. A new skill needs it too.
- `lib/copy.mjs` and `lib/project.mjs` are the same files as in agent-confidence. Change both. `project.mjs` gets copied into the projects, so it may import nothing but Node's own modules.
- Check: `node --test tests/*.test.mjs`
- No secrets, no personal data, nothing about a real user or device.
