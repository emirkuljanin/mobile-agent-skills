#!/usr/bin/env node
// Copies skills into a project. Needs Node 18 or newer, and nothing else.
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { copyAll, filesIn, list, options, report } from "./lib/copy.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "skills");
const usage = `node install.mjs <project folder> [options]

  --groups kotlin,android   only these groups (default: all)
  --skills compose-ui       only these skills (adds to --groups when both are given)
  --tools claude,agents     where to put them (default: both)
                              agents = .agents/skills: Codex, Cursor, Copilot, Antigravity, Gemini CLI
                              claude = .claude/skills: Claude Code
  --templates               also AGENTS.md, CLAUDE.md and docs/, but only where they're missing
  --dry-run                 show what would happen
  --force                   overwrite files that you changed in the project
  --list                    show all skills`;

const folders = { agents: ".agents/skills", claude: ".claude/skills" };

export function allSkills() {
  return readdirSync(root).flatMap((group) => readdirSync(join(root, group)).map((name) => ({ group, name })));
}

function choose({ groups, skills }) {
  const all = allSkills();
  for (const g of groups) if (!all.some((s) => s.group === g)) throw new Error(`No such group: ${g}`);
  for (const n of skills) if (!all.some((s) => s.name === n)) throw new Error(`No such skill: ${n}`);
  if (!groups.length && !skills.length) return all;
  return all.filter((s) => groups.includes(s.group) || skills.includes(s.name));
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
  const tools = o.tools ? list(o.tools) : Object.keys(folders);
  for (const t of tools) if (!folders[t]) throw new Error(`Unknown tool: ${t} (use claude, agents)`);

  const plan = choose({ groups: list(o.groups), skills: list(o.skills) }).flatMap(({ group, name }) =>
    filesIn(join(root, group, name)).flatMap((file) =>
      tools.map((t) => ({ from: join(root, group, name, file), to: `${folders[t]}/${name}/${file}` }))));
  if (o.templates) {
    for (const file of filesIn(join(here, "templates")).filter((f) => !f.startsWith("rules/"))) {
      plan.push({ from: join(here, "templates", file), to: file, once: true });
    }
  }
  report(copyAll({
    project, plan, manifest: ".agents/mobile-agent-skills.json", source: "mobile-agent-skills",
    force: o.force, dryRun: o["dry-run"],
  }), o["dry-run"]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
