// Copies files into a project without ever overwriting something that was changed there.
// The same file is in both repositories (mobile-agent-skills and agent-confidence): change both.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync, chmodSync } from "node:fs";
import { dirname, join } from "node:path";
import { git, hash } from "./project.mjs";

export { hash };

export function filesIn(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? filesIn(join(dir, entry.name), `${prefix}${entry.name}/`)
      : [`${prefix}${entry.name}`]);
}

const lockFile = (project, source) => join(project, ".agents", `${source}.json`);

/** The lock file of an earlier run, or null. */
export function readLock(project, source) {
  const path = lockFile(project, source);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
}

/** The choices of this run added to those of earlier ones, so that one commit is true for all files. */
export function merge(before = {}, now = {}) {
  const names = [...new Set([...Object.keys(before), ...Object.keys(now)])];
  return Object.fromEntries(names.map((n) => [n, [...new Set([...(before[n] ?? []), ...(now[n] ?? [])])].sort()]));
}

/** The commit of this copy of the repository, or null when it isn't a clean clone. */
function commitOf(root) {
  const top = git(root, "rev-parse", "--show-prefix");
  if (!top.ok || top.out !== "" || git(root, "status", "--porcelain").out !== "") return null;
  return git(root, "rev-parse", "HEAD").out || null;
}

/**
 * plan: [{ from: absolute path, to: path inside the project, once: only if missing, and then it belongs to the project }]
 * The lock file remembers the version, the choices and a hash per file, so a later run can tell "old version" from
 * "changed by you", and what the shared repository no longer has.
 */
export function copyAll({ project, root, plan, source, choices, force = false, dryRun = false }) {
  const before = readLock(project, source);
  const known = before?.files ?? {};
  const all = [...plan, { from: join(root, "lib/project.mjs"), to: `.agents/${source}.mjs` }];
  const result = { added: [], updated: [], same: [], kept: [], removed: [], left: [] };
  const files = {};
  for (const { from, to, once } of all) {
    const text = readFileSync(from, "utf8");
    const target = join(project, to);
    const now = hash(text);
    if (existsSync(target)) {
      const current = hash(readFileSync(target, "utf8"));
      if (current === now) {
        result.same.push(to);
        if (!once) files[to] = now;
        continue;
      }
      if (once || (current !== known[to] && !force)) {
        result.kept.push(to);
        // The hash of the shared version: `check` goes on reporting the difference.
        if (!once) files[to] = now;
        continue;
      }
      result.updated.push(to);
    } else {
      result.added.push(to);
    }
    if (!once) files[to] = now;
    if (dryRun) continue;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
    if (text.startsWith("#!")) chmodSync(target, 0o755);
  }
  // A lock file without choices is from before they were saved: nobody knows what this run leaves out.
  const planned = new Set(all.map((p) => p.to));
  for (const to of Object.keys(known).filter((f) => !planned.has(f))) {
    const target = join(project, to);
    if (!before.choices) files[to] = known[to];
    else if (existsSync(target)) remove({ target, to, unchanged: hash(readFileSync(target, "utf8")) === known[to], result, dryRun });
  }
  if (!dryRun) {
    const repo = before?.repo ?? `https://github.com/emirkuljanin/${source}`;
    const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)));
    const lock = { source, repo, commit: commitOf(root), choices, files: sorted };
    mkdirSync(join(project, ".agents"), { recursive: true });
    writeFileSync(lockFile(project, source), `${JSON.stringify(lock, null, 2)}\n`);
  }
  return result;
}

function remove({ target, to, unchanged, result, dryRun }) {
  (unchanged ? result.removed : result.left).push(to);
  if (!unchanged || dryRun) return;
  rmSync(target);
  try {
    rmdirSync(dirname(target));
  } catch {
    // Not empty: something of the project is in there too.
  }
}

export function report({ added, updated, same, kept, removed, left }, dryRun) {
  const say = (title, list) => list.length && console.log(`${title} (${list.length})\n${list.map((f) => `  ${f}`).join("\n")}`);
  say(dryRun ? "Would add" : "Added", added);
  say(dryRun ? "Would update" : "Updated", updated);
  say(dryRun ? "Would remove, no longer shared" : "Removed, no longer shared", removed);
  say("Kept, because your version is different", kept);
  say("Yours now: no longer shared, and you changed it", left);
  console.log(`${same.length} already up to date.`);
}

/** --name value, --name=value and --flag. Unknown options stop the run instead of being ignored. */
export function options(argv, { values = [], flags = [] }) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const [, name, inline] = argv[i].match(/^--([a-z-]+)(?:=(.*))?$/) ?? [];
    if (!name) out._.push(argv[i]);
    else if (flags.includes(name)) out[name] = true;
    else if (values.includes(name)) {
      const value = inline ?? argv[++i];
      if (value === undefined) throw new Error(`--${name} needs a value`);
      out[name] = value;
    } else throw new Error(`Unknown option --${name}`);
  }
  return out;
}

export const list = (value) => (value ?? "").split(",").map((s) => s.trim()).filter(Boolean);
