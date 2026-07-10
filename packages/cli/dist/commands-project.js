"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cmdInit = cmdInit;
exports.cmdAdd = cmdAdd;
exports.cmdCreate = cmdCreate;
exports.cmdCompile = cmdCompile;
exports.cmdInspect = cmdInspect;
exports.cmdValidate = cmdValidate;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const registry_1 = require("./registry");
const cli_common_1 = require("./cli-common");
const compiler_1 = require("@hfm/compiler");
const validator_1 = require("@hfm/validator");
const compiler_2 = require("@hfm/compiler");
function cmdInit(rest, opts) {
    const projectName = rest[0] ?? "hfm-project";
    const dir = (0, node_path_1.join)(process.cwd(), opts.project ?? projectName);
    (0, node_fs_1.mkdirSync)(dir, { recursive: true });
    (0, node_fs_1.mkdirSync)((0, node_path_1.join)(dir, "compositions"), { recursive: true });
    (0, node_fs_1.mkdirSync)((0, node_path_1.join)(dir, "assets"), { recursive: true });
    const meta = { name: projectName, id: projectName, created: "deterministic", tool: "hfm" };
    (0, node_fs_1.writeFileSync)((0, node_path_1.join)(dir, "hfm.project.json"), JSON.stringify(meta, null, 2), "utf8");
    if (opts.json)
        (0, cli_common_1.out)({ created: dir }, opts);
    else
        process.stdout.write(`Initialized HyperFrames Motion Kit project at ${dir}\n`);
    return 0;
}
function cmdAdd(rest, opts) {
    const id = rest[0];
    if (!id) {
        process.stderr.write("error: hfm add requires a component id\n");
        return 2;
    }
    const entry = (0, registry_1.findEntry)(id);
    if (!entry) {
        process.stderr.write(`error: component "${id}" not found in registry\n`);
        return 7;
    }
    const dest = (0, node_path_1.join)(process.cwd(), opts.project ?? ".", "components", id);
    (0, node_fs_1.mkdirSync)(dest, { recursive: true });
    // Copy-paste ownership (PRD §5.7): copy source into the consumer's project.
    const srcFiles = ["motion-contract.json", "agent.md", "README.md"];
    for (const f of srcFiles) {
        const from = (0, node_path_1.join)(entry.dir, f);
        if ((0, node_fs_1.existsSync)(from))
            (0, node_fs_1.copyFileSync)(from, (0, node_path_1.join)(dest, f));
    }
    // Also copy src/ if present.
    const srcDir = (0, node_path_1.join)(entry.dir, "src");
    if ((0, node_fs_1.existsSync)(srcDir)) {
        (0, node_fs_1.mkdirSync)((0, node_path_1.join)(dest, "src"), { recursive: true });
        for (const f of listFiles(srcDir)) {
            (0, node_fs_1.copyFileSync)((0, node_path_1.join)(srcDir, f), (0, node_path_1.join)(dest, "src", f));
        }
    }
    if (opts.json)
        (0, cli_common_1.out)({ added: id, dest, provenance: entry.contract.provenance.class }, opts);
    else
        process.stdout.write(`Added ${id} (${entry.contract.provenance.class}) to ${dest}\n`);
    return 0;
}
function cmdCreate(rest, opts) {
    // Accept `hfm create --from <spec> [--output <dir>]` (flags may appear in any order).
    const getFlag = (name) => {
        const i = rest.indexOf(name);
        return i >= 0 ? rest[i + 1] : undefined;
    };
    const specPath = getFlag("--from") ?? opts.from ?? rest.find((a) => !a.startsWith("--") && a.endsWith(".json")) ?? rest.find((a) => !a.startsWith("--") && a.endsWith(".yaml"));
    if (!specPath || !(0, node_fs_1.existsSync)(specPath)) {
        process.stderr.write("error: hfm create requires an existing --from <spec.yaml|json>\n");
        return 2;
    }
    let spec;
    try {
        const raw = (0, node_fs_1.readFileSync)(specPath, "utf8");
        spec = specPath.endsWith(".json") ? JSON.parse(raw) : parseMinimalYaml(raw);
    }
    catch (e) {
        process.stderr.write(`error: failed to read spec: ${e.message}\n`);
        return 2;
    }
    const outDir = opts.output ?? (0, node_path_1.join)(process.cwd(), spec.video.id);
    const { result, errors } = (0, compiler_1.compile)(spec, { outDir });
    if (errors.length > 0) {
        process.stderr.write("Compilation produced errors:\n");
        errors.forEach((e) => process.stderr.write(`  - ${e.sceneId}: ${e.message}\n`));
        return 8;
    }
    if (opts.json)
        (0, cli_common_1.out)({ project: outDir, files: Object.keys(result.compositionFiles).concat(["index.html", "styles.css"]), manifest: result.manifest }, opts);
    else {
        process.stdout.write(`Created HyperFrames project at ${outDir}\n`);
        process.stdout.write(`  - index.html (root composition)\n`);
        process.stdout.write(`  - ${Object.keys(result.compositionFiles).length} scene composition(s)\n`);
        process.stdout.write(`  - styles.css, hfm.manifest.json, hfm.sourcemap.json, hfm.lock.json\n`);
    }
    return 0;
}
function cmdCompile(rest, opts) {
    // Reuse create with a project dir argument.
    return cmdCreate(rest, opts);
}
function cmdInspect(rest, opts) {
    const file = rest[0];
    if (!file) {
        process.stderr.write("error: hfm inspect requires a composition .html path\n");
        return 2;
    }
    if (!(0, node_fs_1.existsSync)(file)) {
        process.stderr.write(`error: file not found: ${file}\n`);
        return 2;
    }
    const html = (0, node_fs_1.readFileSync)(file, "utf8");
    const info = (0, validator_1.inspectHtml)(html, file);
    if (opts.json)
        (0, cli_common_1.out)(info, opts);
    else {
        process.stdout.write(`Composition: ${info.compositionId ?? "(none)"}\n`);
        process.stdout.write(`Size: ${info.width ?? "?"}x${info.height ?? "?"} @ ${info.fps ?? "?"}fps\n`);
        process.stdout.write(`Clips: ${info.clips.length}\n`);
        info.clips.forEach((c, i) => process.stdout.write(`  [${i}] start=${c.start} dur=${c.duration} track=${c.trackIndex}\n`));
        if (info.determinismRisks.length)
            process.stdout.write(`Determinism risks: ${info.determinismRisks.join(", ")}\n`);
        else
            process.stdout.write(`Determinism risks: none\n`);
    }
    return 0;
}
function cmdValidate(rest, opts) {
    const file = rest[0];
    if (!file) {
        process.stderr.write("error: hfm validate requires a composition .html path\n");
        return 2;
    }
    if (!(0, node_fs_1.existsSync)(file)) {
        process.stderr.write(`error: file not found: ${file}\n`);
        return 2;
    }
    const html = (0, node_fs_1.readFileSync)(file, "utf8");
    const report = (0, validator_1.validateHtml)(html, file);
    if (opts.json)
        (0, cli_common_1.out)(report, opts);
    else {
        if (report.valid) {
            process.stdout.write(`OK: ${file} is valid (${report.diagnostics.length} diagnostics).\n`);
        }
        else {
            process.stdout.write(`FAIL: ${file}\n`);
            report.diagnostics.forEach((d) => process.stdout.write(`  [${d.severity}] ${d.code}: ${d.message}${d.line ? ` (line ${d.line})` : ""}\n`));
        }
    }
    return report.valid ? 0 : report.diagnostics.some((d) => d.category === "determinism") ? 5 : 3;
}
// --- helpers ---
function listFiles(dir) {
    const { readdirSync, statSync } = require("node:fs");
    const { join } = require("node:path");
    return readdirSync(dir).filter((f) => statSync(join(dir, f)).isFile());
}
/** Minimal YAML reader sufficient for the spec (no external deps, deterministic). */
function parseMinimalYaml(text) {
    // Delegate to JSON.parse if the body is JSON-like; otherwise throw a clear error.
    const trimmed = text.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("["))
        return JSON.parse(trimmed);
    throw new Error("YAML parsing requires a YAML loader; pass --from with a .json spec or add a YAML dependency. (minimal stub)");
}
void compiler_2.COMPONENT_TEMPLATES;
//# sourceMappingURL=commands-project.js.map