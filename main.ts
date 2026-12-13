// SHADEFALL COMMAND — grader dossier builder.
// Reads the entry tree read-only and writes a deterministic dossier into
// MAKEFUN_OUTPUT_DIR (a mount point: never delete the directory itself).
import { readdirSync, readFileSync, writeFileSync, mkdirSync, chmodSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL(".", import.meta.url).pathname;
const out = process.env.MAKEFUN_OUTPUT_DIR || join(root, "dossier-out");
mkdirSync(out, { recursive: true });
try { chmodSync(out, 0o755); } catch {}

const skip = new Set([".git", "node_modules", "dossier-out"]);
function walk(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (skip.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) found.push(...walk(p));
    else found.push(p);
  }
  return found;
}
const files = walk(root).sort();
const parts: string[] = [
  "# SHADEFALL COMMAND — dossier",
  "Turn-based tactics: strike from the moving eclipse shadow, damage x2.",
  "96 unit forms, 96 abilities, 96 foes, 12 bosses, 24 battles, 96 relics, 16 terrains.",
  "",
];
for (const f of files) {
  const rel = relative(root, f);
  const buf = readFileSync(f);
  parts.push(`## ${rel} (${buf.length} bytes)`);
  if (/\.(js|ts|html|md|json)$/.test(rel) || rel === "LICENSE") {
    parts.push("```", buf.toString("utf8"), "```");
  } else {
    parts.push(`[binary ${buf.length} bytes, head ${buf.subarray(0, 16).toString("hex")}]`);
  }
  parts.push("");
}
const dossier = parts.join("\n");
const target = join(out, "dossier.md");
writeFileSync(target, dossier);
try { chmodSync(target, 0o644); } catch {}
console.log(`dossier ${dossier.length} bytes, ${files.length} files -> ${target}`);
