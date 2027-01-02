#!/usr/bin/env node
// Keeps the shared files of a project at a pinned version. Needs Node 18 or newer and git, and nothing else.
// The installer puts this file into the project as .agents/<source>.mjs, next to the lock file <source>.json.
// The same file is in both repositories (mobile-agent-skills and agent-confidence): change both.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const self = fileURLToPath(import.meta.url);
const usage = (name) => `node .agents/${name} <command>

  check              are the shared files still as installed? Offline. Fails when one was edited or is missing
  outdated           is there a newer version? Lists the new commits
  update [commit]    install the newest version, or this commit, with the choices in the lock file`;

/** Line endings don't count as a change: Git for Windows may turn LF into CRLF. */
export const hash = (text) => createHash("sha256").update(text.replaceAll("\r\n", "\n")).digest("hex");

/** git without the variables of a surrounding git hook, which would point it at the wrong repository. */
export function git(cwd, ...args) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));
  const r = spawnSync("git", args, { cwd, encoding: "utf8", env: { ...env, GIT_TERMINAL_PROMPT: "0" } });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), error: (r.stderr || r.error?.message || "").trim() };
}

const short = (commit) => commit?.slice(0, 7) ?? "unknown version";

/** What no longer matches the lock file. */
export function differences(project, lock) {
  const edited = [];
  const missing = [];
  for (const [file, installed] of Object.entries(lock.files)) {
    const path = join(project, file);
    if (!existsSync(path)) missing.push(file);
    else if (hash(readFileSync(path, "utf8")) !== installed) edited.push(file);
  }
  return { edited, missing };
}

function check(project, lock) {
  const { edited, missing } = differences(project, lock);
  for (const file of edited) console.log(`edited   ${file}`);
  for (const file of missing) console.log(`missing  ${file}`);
  if (!edited.length && !missing.length) {
    console.log(`${lock.source} ${short(lock.commit)}: ${Object.keys(lock.files).length} files as installed.`);
    return;
  }
  console.log(`
These files come from ${lock.repo} and are the same in every project.
Better for every project? Change them there, then update here. Only true here? Put it in the project's own files.
To get the shared version back: delete the file and run the update.`);
  process.exitCode = 1;
}

/** A full clone in a temporary folder, because the log between two versions is needed. */
function withClone(lock, use) {
  const clone = mkdtempSync(join(tmpdir(), "shared-"));
  try {
    const r = git(tmpdir(), "clone", "--quiet", lock.repo, clone);
    if (!r.ok) throw new Error(`Can't clone ${lock.repo}\n${r.error}`);
    return use(clone);
  } finally {
    rmSync(clone, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

/** Says what is between the pinned version and the target. Returns whether they differ. */
function news(clone, lock, target) {
  if (lock.commit === target) {
    console.log(`${lock.source} ${short(target)} is the version you have.`);
    return false;
  }
  const known = lock.commit && git(clone, "cat-file", "-e", `${lock.commit}^{commit}`).ok;
  console.log(`${lock.source}: ${short(lock.commit)} -> ${short(target)}`);
  if (!known) {
    console.log("  The installed version isn't in that repository, so there is no list of changes.");
    return true;
  }
  const log = git(clone, "log", "--format=  %h %s", `${lock.commit}..${target}`).out;
  console.log(log ? `  ${log}` : "  This is an older version than the one you have.");
  return true;
}

function outdated(lock) {
  withClone(lock, (clone) => {
    if (news(clone, lock, git(clone, "rev-parse", "HEAD").out)) console.log(`\nChanges: ${lock.repo}/compare/${short(lock.commit)}...main`);
  });
}

function update(project, lock, wanted = "HEAD") {
  withClone(lock, (clone) => {
    const target = git(clone, "rev-parse", "--verify", "--quiet", "--end-of-options", `${wanted}^{commit}`);
    if (!target.ok) throw new Error(`No such commit in ${lock.repo}: ${wanted}`);
    news(clone, lock, target.out);
    const moved = git(clone, "checkout", "--quiet", "--detach", target.out);
    if (!moved.ok) throw new Error(moved.error);
    const r = spawnSync(process.execPath, [join(clone, "install.mjs"), project], { stdio: "inherit" });
    if (r.status !== 0) throw new Error("The installer stopped. Look at the message above.");
    console.log("\nThese files tell an agent what to do: read `git diff` before you commit them.");
  });
}

function main() {
  const [command, value, ...more] = process.argv.slice(2);
  const name = basename(self);
  const known = ["check", "outdated", "update"].includes(command);
  if (!known || more.length || (value && command !== "update")) {
    console.log(usage(name));
    process.exitCode = command === "--help" ? 0 : 1;
    return;
  }
  const lockPath = self.replace(/\.mjs$/, ".json");
  if (!existsSync(lockPath)) throw new Error(`No lock file: ${lockPath}`);
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  const project = dirname(dirname(self));
  if (command === "check") check(project, lock);
  else if (command === "outdated") outdated(lock);
  else update(project, lock, value);
}

// Real paths, so that it also runs when it is started through a link.
if (existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === realpathSync(self)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
