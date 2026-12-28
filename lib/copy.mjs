// Copies files into a project without ever overwriting something that was changed there.
// The same file is in both repositories (mobile-agent-skills and agent-confidence): change both.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, chmodSync } from "node:fs";
import { dirname, join } from "node:path";

/** Line endings don't count as a change: Git for Windows may turn LF into CRLF. */
export const hash = (text) => createHash("sha256").update(text.replaceAll("\r\n", "\n")).digest("hex");

export function filesIn(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? filesIn(join(dir, entry.name), `${prefix}${entry.name}/`)
      : [`${prefix}${entry.name}`]);
}

/**
 * plan: [{ from: absolute path, to: path inside the project, once: only if missing }]
 * The manifest remembers what was installed, so a later run can tell "old version" from "changed by you".
 */
export function copyAll({ project, plan, manifest, source, force = false, dryRun = false }) {
  const manifestPath = join(project, manifest);
  const known = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")).files : {};
  const result = { added: [], updated: [], same: [], kept: [] };
  const files = { ...known };
  for (const { from, to, once } of plan) {
    const text = readFileSync(from, "utf8");
    const target = join(project, to);
    if (existsSync(target)) {
      const current = hash(readFileSync(target, "utf8"));
      if (current === hash(text)) {
        result.same.push(to);
        files[to] = current;
        continue;
      }
      if (once || (current !== known[to] && !force)) {
        result.kept.push(to);
        continue;
      }
      result.updated.push(to);
    } else {
      result.added.push(to);
    }
    files[to] = hash(text);
    if (dryRun) continue;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
    if (text.startsWith("#!")) chmodSync(target, 0o755);
  }
  if (!dryRun && plan.length > 0) {
    mkdirSync(dirname(manifestPath), { recursive: true });
    const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)));
    writeFileSync(manifestPath, `${JSON.stringify({ source, files: sorted }, null, 2)}\n`);
  }
  return result;
}

export function report({ added, updated, same, kept }, dryRun) {
  const say = (title, list) => list.length && console.log(`${title} (${list.length})\n${list.map((f) => `  ${f}`).join("\n")}`);
  say(dryRun ? "Would add" : "Added", added);
  say(dryRun ? "Would update" : "Updated", updated);
  say("Kept, because your version is different", kept);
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
