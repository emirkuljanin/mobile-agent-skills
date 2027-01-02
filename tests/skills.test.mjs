// node --test tests/
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { filesIn, hash } from "../lib/copy.mjs";
import { git } from "../lib/project.mjs";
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

test("a skill points to the project's own rules", () => {
  for (const skill of skills) assert.ok(text(skill).includes(`\`docs/skills/${skill.name}.md\``), skill.name);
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
    assert.match(install("--groups", "kotlin", "--dry-run").stdout, /Would add \(5\)/);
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
    assert.match(install().stdout, /Kept.*\(2\)/, "without options it repeats the saved choices");
    assert.match(install("--skills", "kotlin-testing", "--force").stdout, /Updated \(2\)/);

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

test("check, outdated and update", () => {
  const temp = mkdtempSync(join(tmpdir(), "shared-test-"));
  const shared = join(temp, "shared");
  const project = join(temp, "project");
  const node = (...args) => {
    const r = spawnSync(process.execPath, args, { encoding: "utf8" });
    return { status: r.status, out: r.stdout + r.stderr };
  };
  const save = (title) => {
    git(shared, "add", "-A");
    const r = git(shared, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "commit", "-qm", title);
    assert.ok(r.ok, r.error);
    return git(shared, "rev-parse", "HEAD").out;
  };
  const tool = (...args) => node(join(project, ".agents/mobile-agent-skills.mjs"), ...args);
  const lockFile = join(project, ".agents/mobile-agent-skills.json");
  const lock = () => JSON.parse(readFileSync(lockFile, "utf8"));
  const skill = (name) => join(project, ".claude/skills", name, "SKILL.md");
  const source = (name) => join(shared, "skills/kotlin", name, "SKILL.md");
  try {
    for (const part of ["install.mjs", "lib", "skills", ".gitattributes"]) cpSync(join(repo, part), join(shared, part), { recursive: true });
    cpSync(join(repo, "templates/docs"), join(project, "docs"), { recursive: true });
    git(shared, "init", "-q", "-b", "main");
    const first = save("First version");

    assert.equal(node(join(shared, "install.mjs"), project, "--groups", "kotlin", "--tools", "claude").status, 0);
    assert.equal(lock().commit, first);
    assert.deepEqual(lock().choices, { groups: ["kotlin"], skills: [], tools: ["claude"] });
    assert.match(tool("check").out, /3 files as installed/);
    writeFileSync(lockFile, JSON.stringify({ ...lock(), repo: shared }));
    assert.match(tool("outdated").out, /is the version you have/);

    // The shared repository changes one skill and drops the other.
    appendFileSync(source("kotlin-testing"), "\nA new shared rule.\n");
    rmSync(join(shared, "skills/kotlin/kotlin-conventions"), { recursive: true });
    const second = save("Second version");
    assert.match(tool("outdated").out, /Second version/);
    assert.ok(existsSync(skill("kotlin-conventions")), "outdated changes nothing");
    const updated = tool("update");
    assert.equal(updated.status, 0, updated.out);
    assert.match(updated.out, /Second version[\s\S]*Updated \(1\)[\s\S]*Removed, no longer shared \(1\)/);
    assert.match(readFileSync(skill("kotlin-testing"), "utf8"), /A new shared rule/);
    assert.ok(!existsSync(join(project, ".claude/skills/kotlin-conventions")));
    assert.equal(lock().commit, second);

    // Back to an exact version.
    assert.match(tool("update", first).out, /older version[\s\S]*Added \(1\)/);
    assert.equal(lock().commit, first);

    // An edited copy is noticed, and an update keeps it.
    appendFileSync(skill("kotlin-testing"), "\nOnly here.\n");
    rmSync(skill("kotlin-conventions"));
    const checked = tool("check");
    assert.equal(checked.status, 1);
    assert.match(checked.out, /edited {3}\.claude\/skills\/kotlin-testing\/SKILL\.md\nmissing {2}\.claude\/skills\/kotlin-conventions/);
    symlinkSync(project, join(temp, "link"), "junction");
    assert.equal(node(join(temp, "link/.agents/mobile-agent-skills.mjs"), "check").status, 1, "also through a link");
    assert.match(tool("update").out, /Kept, because your version is different \(1\)/);
    assert.match(readFileSync(skill("kotlin-testing"), "utf8"), /Only here/);
    assert.equal(tool("check").status, 1, "still noticed after the update");

    assert.match(tool("update", "no-such-commit").out, /No such commit/);
    assert.equal(tool("upgrade").status, 1);
  } finally {
    rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});

test("install: mistakes stop with a message", () => {
  const run = (...args) => spawnSync(process.execPath, [join(repo, "install.mjs"), ...args], { encoding: "utf8" });
  assert.match(run(tmpdir(), "--groups", "kotln").stderr, /No such group: kotln/);
  assert.match(run(tmpdir(), "--tool", "claude").stderr, /Unknown option --tool/);
  assert.match(run(join(tmpdir(), "does-not-exist-1")).stderr, /Not a folder/);
  assert.equal(run().status, 1);
});
