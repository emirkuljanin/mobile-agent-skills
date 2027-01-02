#!/usr/bin/env node
// Copies skills into a project. Needs Node 18 or newer, and nothing else.
import { existsSync, readdirSync, realpathSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { copyAll, filesIn, list, merge, options, readLock, report } from "./lib/copy.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "skills");
const usage = `node install.mjs <project folder> [options]

The choices are saved in .agents/mobile-agent-skills.json. Later runs add to them, or repeat them when you give none.

  --groups kotlin,android   only these groups (default the first time: all)
  --skills compose-ui       only these skills (adds to --groups when both are given)
  --tools claude,agents     where to put them (default: both)
                              agents = .agents/skills: Codex, Cursor, Copilot, Antigravity, Gemini CLI
                              claude = .claude/skills: Claude Code
  --templates               also AGENTS.md, CLAUDE.md and docs/, but only where they're missing
  --dry-run                 show what would happen
  --force                   overwrite files that you changed in the project
  --list                    show all skills`;

const source = "mobile-agent-skills";
const folders = { agents: ".agents/skills", claude: ".claude/skills" };

export function allSkills() {
  return readdirSync(root).flatMap((group) => readdirSync(join(root, group)).map((name) => ({ group, name })));
}

function choose({ groups = [], skills = [] }) {
  const all = allSkills();
  for (const g of groups) if (!all.some((s) => s.group === g)) throw new Error(`No such group: ${g}`);
  for (const n of skills) if (!all.some((s) => s.name === n)) throw new Error(`No such skill: ${n}`);
  if (!groups.length && !skills.length) return all;
  return all.filter((s) => groups.includes(s.group) || skills.includes(s.name));
}

/** Saved choices without what this repository no longer has: its files are removed below, not an error. */
function stillShared({ groups = [], skills = [], tools = [] }) {
  const all = allSkills();
  return { groups: groups.filter((g) => all.some((s) => s.group === g)), skills: skills.filter((n) => all.some((s) => s.name === n)), tools };
}

function main() {
  const o = options(process.argv.slice(2), {
    values: ["groups", "skills", "tools"], flags: ["templates", "dry-run", "force", "list", "help"],
  });
  if (o.list) return allSkills().forEach((s) => console.log(`${s.group.padEnd(10)}${s.name}`));
  if (o.help || o._.length !== 1) {
    console.log(usage);
    process.exitCode = o.help ? 0 : 1;
    return;
  }
  const project = resolve(o._[0]);
  if (!existsSync(project) || !statSync(project).isDirectory()) throw new Error(`Not a folder: ${project}`);
  if (project === here) throw new Error("That's this repository. Give the folder of your app.");
  const given = { groups: list(o.groups), skills: list(o.skills), tools: list(o.tools) };
  choose(given); // stops at a typing mistake
  const saved = readLock(project, source)?.choices;
  const choices = merge(saved && stillShared(saved), given);
  // Nothing chosen, now or before, means everything. Said by name, so that the next run knows it too.
  if (!choices.groups.length && !choices.skills.length) choices.groups = [...new Set(allSkills().map((s) => s.group))].sort();
  if (!choices.tools.length) choices.tools = Object.keys(folders).sort();
  const { tools } = choices;
  for (const t of tools) if (!folders[t]) throw new Error(`Unknown tool: ${t} (use claude, agents)`);

  const plan = choose(choices).flatMap(({ group, name }) =>
    filesIn(join(root, group, name)).flatMap((file) =>
      tools.map((t) => ({ from: join(root, group, name, file), to: `${folders[t]}/${name}/${file}` }))));
  if (o.templates) {
    for (const file of filesIn(join(here, "templates")).filter((f) => !f.startsWith("rules/"))) {
      plan.push({ from: join(here, "templates", file), to: file, once: true });
    }
  }
  report(copyAll({
    project, root: here, plan, source, choices, force: o.force, dryRun: o["dry-run"],
  }), o["dry-run"]);
}

// Real paths, so that it also runs when it is started through a link.
if (existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
