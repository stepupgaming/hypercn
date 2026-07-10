import { mkdirSync, writeFileSync, readFileSync, existsSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { findEntry } from "./registry";
import { out, type GlobalOptions } from "./cli-common";
import { compile } from "@hfm/compiler";
import { validateHtml, inspectHtml } from "@hfm/validator";
import type { CompositionSpec } from "@hfm/schema";
import { COMPONENT_TEMPLATES } from "@hfm/compiler";

export function cmdInit(rest: string[], opts: GlobalOptions): number {
  const projectName = rest[0] ?? "hfm-project";
  const dir = join(process.cwd(), opts.project ?? projectName);
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(dir, "compositions"), { recursive: true });
  mkdirSync(join(dir, "assets"), { recursive: true });
  const meta = { name: projectName, id: projectName, created: "deterministic", tool: "hfm" };
  writeFileSync(join(dir, "hfm.project.json"), JSON.stringify(meta, null, 2), "utf8");
  if (opts.json) out({ created: dir }, opts);
  else process.stdout.write(`Initialized HyperFrames Motion Kit project at ${dir}\n`);
  return 0;
}

export function cmdAdd(rest: string[], opts: GlobalOptions): number {
  const id = rest[0];
  if (!id) {
    process.stderr.write("error: hfm add requires a component id\n");
    return 2;
  }
  const entry = findEntry(id);
  if (!entry) {
    process.stderr.write(`error: component "${id}" not found in registry\n`);
    return 7;
  }
  const dest = join(process.cwd(), opts.project ?? ".", "components", id);
  mkdirSync(dest, { recursive: true });
  // Copy-paste ownership (PRD §5.7): copy source into the consumer's project.
  const srcFiles = ["motion-contract.json", "agent.md", "README.md"];
  for (const f of srcFiles) {
    const from = join(entry.dir, f);
    if (existsSync(from)) copyFileSync(from, join(dest, f));
  }
  // Also copy src/ if present.
  const srcDir = join(entry.dir, "src");
  if (existsSync(srcDir)) {
    mkdirSync(join(dest, "src"), { recursive: true });
    for (const f of listFiles(srcDir)) {
      copyFileSync(join(srcDir, f), join(dest, "src", f));
    }
  }
  if (opts.json) out({ added: id, dest, provenance: entry.contract.provenance.class }, opts);
  else process.stdout.write(`Added ${id} (${entry.contract.provenance.class}) to ${dest}\n`);
  return 0;
}

export function cmdCreate(rest: string[], opts: GlobalOptions): number {
  // Accept `hfm create --from <spec> [--output <dir>]` (flags may appear in any order).
  const getFlag = (name: string): string | undefined => {
    const i = rest.indexOf(name);
    return i >= 0 ? rest[i + 1] : undefined;
  };
  const specPath = getFlag("--from") ?? opts.from ?? rest.find((a) => !a.startsWith("--") && a.endsWith(".json")) ?? rest.find((a) => !a.startsWith("--") && a.endsWith(".yaml"));
  if (!specPath || !existsSync(specPath)) {
    process.stderr.write("error: hfm create requires an existing --from <spec.yaml|json>\n");
    return 2;
  }
  let spec: CompositionSpec;
  try {
    const raw = readFileSync(specPath, "utf8");
    spec = specPath.endsWith(".json") ? JSON.parse(raw) : parseMinimalYaml(raw) as CompositionSpec;
  } catch (e) {
    process.stderr.write(`error: failed to read spec: ${(e as Error).message}\n`);
    return 2;
  }
  const outDir = opts.output ?? join(process.cwd(), spec.video.id);
  const { result, errors } = compile(spec, { outDir });
  if (errors.length > 0) {
    process.stderr.write("Compilation produced errors:\n");
    errors.forEach((e) => process.stderr.write(`  - ${e.sceneId}: ${e.message}\n`));
    return 8;
  }
  if (opts.json) out({ project: outDir, files: Object.keys(result.compositionFiles).concat(["index.html", "styles.css"]), manifest: result.manifest }, opts);
  else {
    process.stdout.write(`Created HyperFrames project at ${outDir}\n`);
    process.stdout.write(`  - index.html (root composition)\n`);
    process.stdout.write(`  - ${Object.keys(result.compositionFiles).length} scene composition(s)\n`);
    process.stdout.write(`  - styles.css, hfm.manifest.json, hfm.sourcemap.json, hfm.lock.json\n`);
  }
  return 0;
}

export function cmdCompile(rest: string[], opts: GlobalOptions): number {
  // Reuse create with a project dir argument.
  return cmdCreate(rest, opts);
}

export function cmdInspect(rest: string[], opts: GlobalOptions): number {
  const file = rest[0];
  if (!file) {
    process.stderr.write("error: hfm inspect requires a composition .html path\n");
    return 2;
  }
  if (!existsSync(file)) {
    process.stderr.write(`error: file not found: ${file}\n`);
    return 2;
  }
  const html = readFileSync(file, "utf8");
  const info = inspectHtml(html, file);
  if (opts.json) out(info, opts);
  else {
    process.stdout.write(`Composition: ${info.compositionId ?? "(none)"}\n`);
    process.stdout.write(`Size: ${info.width ?? "?"}x${info.height ?? "?"} @ ${info.fps ?? "?"}fps\n`);
    process.stdout.write(`Clips: ${info.clips.length}\n`);
    info.clips.forEach((c, i) => process.stdout.write(`  [${i}] start=${c.start} dur=${c.duration} track=${c.trackIndex}\n`));
    if (info.determinismRisks.length) process.stdout.write(`Determinism risks: ${info.determinismRisks.join(", ")}\n`);
    else process.stdout.write(`Determinism risks: none\n`);
  }
  return 0;
}

export function cmdValidate(rest: string[], opts: GlobalOptions): number {
  const file = rest[0];
  if (!file) {
    process.stderr.write("error: hfm validate requires a composition .html path\n");
    return 2;
  }
  if (!existsSync(file)) {
    process.stderr.write(`error: file not found: ${file}\n`);
    return 2;
  }
  const html = readFileSync(file, "utf8");
  const report = validateHtml(html, file);
  if (opts.json) out(report, opts);
  else {
    if (report.valid) {
      process.stdout.write(`OK: ${file} is valid (${report.diagnostics.length} diagnostics).\n`);
    } else {
      process.stdout.write(`FAIL: ${file}\n`);
      report.diagnostics.forEach((d) => process.stdout.write(`  [${d.severity}] ${d.code}: ${d.message}${d.line ? ` (line ${d.line})` : ""}\n`));
    }
  }
  return report.valid ? 0 : report.diagnostics.some((d) => d.category === "determinism") ? 5 : 3;
}

// --- helpers ---
function listFiles(dir: string): string[] {
  const { readdirSync, statSync } = require("node:fs");
  const { join } = require("node:path");
  return readdirSync(dir).filter((f: string) => statSync(join(dir, f)).isFile());
}

/** Minimal YAML reader sufficient for the spec (no external deps, deterministic). */
function parseMinimalYaml(text: string): unknown {
  // Delegate to JSON.parse if the body is JSON-like; otherwise throw a clear error.
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return JSON.parse(trimmed);
  throw new Error("YAML parsing requires a YAML loader; pass --from with a .json spec or add a YAML dependency. (minimal stub)");
}

void COMPONENT_TEMPLATES;
