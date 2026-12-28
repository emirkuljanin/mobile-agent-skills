// node --test tests/
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { filesIn, hash } from "../lib/copy.mjs";
import { allSkills } from "../install.mjs";

const repo = fileURLToPath(new URL("..", import.meta.url));
const read = (...path) => readFileSync(join(repo, ...path), "utf8").replaceAll("\r\n", "\n");
const skills = allSkills();
const names = skills.map((s) => s.name);
const text = ({ group, name }) => read("skills", group, name, "SKILL.md");

test("each skill has valid front matter", () => {
  assert.equal(new Set(names).size, names.length, "names are unique: they end up in one folder");
  for (const skill of skills) {
    const [, head] = text(skill).match(/^---\n([\s\S]*?)\n---\n/) ?? assert.fail(`${skill.name}: no front matter`);
    const field = (name) => head.match(new RegExp(`^\\s*${name}: (.+)$`, "m"))?.[1];
    assert.equal(field("name"), skill.name, `${skill.name}: name is the folder name`);
    assert.match(skill.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.equal(field("group"), skill.group, `${skill.name}: group`);
    assert.match(field("origin") ?? "", /^(used|adapted|new)$/, `${skill.name}: origin`);
    const description = field("description") ?? "";
    assert.ok(description.length <= 1024, `${skill.name}: description is ${description.length} characters`);
    assert.match(description, /\bUse (it |this )?(first |before |when|for|whenever)/, `${skill.name}: says when to use it`);
    assert.doesNotMatch(description, /: /, `${skill.name}: ": " breaks the YAML`);
  }
});

test("skills are short, and closed code blocks", () => {
  for (const skill of skills) {
    const body = text(skill);
    assert.ok(body.split("\n").length <= 120, `${skill.name} is too long: split it`);
    assert.equal(body.match(/^\s*```/gm)?.length % 2 || 0, 0, `${skill.name}: open code block`);
  }
});

test("the README lists each skill with its origin", () => {
  for (const skill of skills) {
    const origin = text(skill).match(/origin: (\w+)/)[1];
    assert.match(read("README.md"), new RegExp(`\\[${skill.name}\\]\\(skills/${skill.group}/${skill.name}/SKILL\\.md\\).*\\| ${origin} \\|`), skill.name);
  }
});

test("a skill only names skills that exist", () => {
  const prefixes = /^(android|ios|kotlin|swift|app|compose|feature|toolchain|architecture|project|secrets|release)-[a-z-]+$/;
  const known = new Set([...names, "app-debug"]);
  for (const skill of skills) {
    for (const [, name] of text(skill).matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)) {
      if (prefixes.test(name)) assert.ok(known.has(name), `${skill.name} names ${name}`);
    }
  }
});

test("install: adds, updates, and keeps what you changed", () => {
  const project = mkdtempSync(join(tmpdir(), "skills-"));
  const install = (...args) => spawnSync(process.execPath, [join(repo, "install.mjs"), project, ...args], { encoding: "utf8" });
  try {
    assert.match(install("--groups", "kotlin", "--dry-run").stdout, /Would add \(4\)/);
    assert.deepEqual(filesIn(project), [], "a dry run writes nothing");

    assert.equal(install("--groups", "kotlin", "--skills", "compose-ui", "--templates").status, 0);
    for (const folder of [".agents", ".claude"]) {
      for (const name of ["kotlin-conventions", "kotlin-testing", "compose-ui"]) {
        assert.ok(existsSync(join(project, folder, "skills", name, "SKILL.md")));
      }
      assert.ok(!existsSync(join(project, folder, "skills", "swiftui")));
    }
    assert.ok(existsSync(join(project, "docs/adr/0000-template.md")));

    // Same text with Windows line endings is not a change. An own line is.
    const windows = join(project, ".claude/skills/kotlin-testing/SKILL.md");
    writeFileSync(windows, readFileSync(windows, "utf8").replaceAll("\n", "\r\n"));
    const mine = join(project, ".agents/skills/compose-ui/SKILL.md");
    appendFileSync(mine, "\nMy own rule.\n");
    appendFileSync(join(project, "AGENTS.md"), "\nMy project.\n");
    const again = install("--groups", "kotlin", "--skills", "compose-ui", "--templates");
    assert.match(again.stdout, /Kept, because your version is different \(2\)/);
    assert.match(readFileSync(mine, "utf8"), /My own rule/);

    // A file that differs from what was installed is yours, until you say --force.
    const manifest = join(project, ".agents/mobile-agent-skills.json");
    const file = ".agents/skills/kotlin-testing/SKILL.md";
    writeFileSync(join(project, file), "old version\n");
    assert.match(install("--skills", "kotlin-testing").stdout, /Kept.*\(1\)/);
    assert.match(install("--skills", "kotlin-testing", "--force").stdout, /Updated \(1\)/);

    // An older version that nobody touched gets updated.
    writeFileSync(join(project, file), "old version\n");
    const json = JSON.parse(readFileSync(manifest, "utf8"));
    json.files[file] = hash("old version\n");
    writeFileSync(manifest, JSON.stringify(json));
    assert.match(install("--skills", "kotlin-testing").stdout, /Updated \(1\)/);
    assert.notEqual(readFileSync(join(project, file), "utf8"), "old version\n");
    assert.match(readFileSync(join(project, "AGENTS.md"), "utf8"), /My project/);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("install: mistakes stop with a message", () => {
  const run = (...args) => spawnSync(process.execPath, [join(repo, "install.mjs"), ...args], { encoding: "utf8" });
  assert.match(run(tmpdir(), "--groups", "kotln").stderr, /No such group: kotln/);
  assert.match(run(tmpdir(), "--tool", "claude").stderr, /Unknown option --tool/);
  assert.match(run(join(tmpdir(), "does-not-exist-1")).stderr, /Not a folder/);
  assert.equal(run().status, 1);
});
