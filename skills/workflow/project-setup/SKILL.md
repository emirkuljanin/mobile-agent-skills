---
name: project-setup
description: Sets up a new or existing native mobile project so that any AI coding agent can work in it, covering AGENTS.md as the single source of truth, product.md, status.md, ADRs, hard stops, the standard check and reminders per folder. Use when starting a project, when adding AI agents to an existing one, or when agents keep asking the same questions or breaking the same rules.
metadata:
  group: workflow
  origin: used
---

# Set up a project for AI agents

> **This project's own rules** are in `docs/skills/project-setup.md`, if that file exists. Read it too: where the two disagree, it wins.

Goal: an agent that has never seen the project can read four files and do good work. Templates are in this skill collection's `templates/` folder.

## The files
| File | Answers | Rule |
|---|---|---|
| `AGENTS.md` | How do we work here, and what is never allowed? | The single source of truth, for every tool. Under about 200 lines |
| `CLAUDE.md`, `GEMINI.md`, … | - | One line that points to `AGENTS.md`. Never a second copy of the rules |
| `docs/product.md` | What should it do? What does "build X" mean? | The spec. Agents read it instead of asking |
| `docs/status.md` | What exists already? What was never tested? | Updated with every feature |
| `docs/adr/` | Why is it like this? | One page per decision that is hard to undo |

## Steps
1. **Read before you write.** In an existing project, find out the modules, the commands that really work, and the style. Run the build once. Write down only what you saw.
2. **Copy the templates** and fill them in. Remove a section that has nothing to say.
3. **Ask the owner once, for everything only they know:**
   - What must never happen (the non-negotiables)?
   - What needs their yes every time (the hard stops)?
   - May agents commit? Push? To which branch?
   - What is private?
4. **Pin the toolchain** in one place, and list the versions in `AGENTS.md`.
5. **Write the standard check:** one block of commands that proves the project is healthy. Run it. If it doesn't pass today, that's the first task.
6. **Turn rules into checks.** A rule that only exists as text gets forgotten. For each non-negotiable, ask whether a test, a linter or a git hook can check it.

## Writing rules that agents follow
- Say what to do, then why in half a sentence. "Repositories return `Result`; the screen decides the text" beats "handle errors well".
- One place per rule. Everything else links to it.
- Use the project's real names and paths.
- Delete a rule that a tool already enforces with a good message.
- When an agent gets something wrong twice, fix the file, not only the code.

## Hard stops: a good starting list
- deleting or overwriting user data
- changing a non-negotiable or an accepted ADR
- new tools on the machine, or a bump of a pinned version
- anything that costs money, or that other people see (a release, a post, a message)
- weakening a check to make it pass

Everything not on the list, the agent decides and reports. A list that is too long trains everyone to say yes without reading.
