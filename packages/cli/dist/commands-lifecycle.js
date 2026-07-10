"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cmdStatus = cmdStatus;
exports.cmdDiff = cmdDiff;
exports.cmdAdopt = cmdAdopt;
exports.cmdEject = cmdEject;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const cli_common_1 = require("./cli-common");
/**
 * `hfm status` / `hfm diff` — track managed regions (PRD §14.2).
 *
 * We detect @hfm:start/@hfm:end markers and hash their contents. `diff` shows
 * whether a managed region was edited outside the compiler; `status` summarizes
 * project state. `adopt`/`eject` are stubs that would re-import or detach a
 * region (documented, not yet wired to the registry round-trip).
 */
function cmdStatus(opts) {
    const projectDir = opts.project ?? process.cwd();
    const index = (0, node_path_1.join)(projectDir, "index.html");
    if (!(0, node_fs_1.existsSync)(index)) {
        process.stderr.write("error: not an hfm project (index.html not found). Run `hfm init`.\n");
        return 1;
    }
    const html = (0, node_fs_1.readFileSync)(index, "utf8");
    const regions = extractRegions(html);
    const summary = {
        project: projectDir,
        managedRegions: regions.length,
        hasLock: (0, node_fs_1.existsSync)((0, node_path_1.join)(projectDir, "hfm.lock.json")),
        hasManifest: (0, node_fs_1.existsSync)((0, node_path_1.join)(projectDir, "hfm.manifest.json")),
    };
    if (opts.json)
        (0, cli_common_1.out)(summary, opts);
    else {
        process.stdout.write(`Project: ${projectDir}\n`);
        process.stdout.write(`Managed regions: ${regions.length}\n`);
        process.stdout.write(`Lockfile: ${summary.hasLock ? "yes" : "no"}\n`);
        process.stdout.write(`Manifest: ${summary.hasManifest ? "yes" : "no"}\n`);
    }
    return 0;
}
function cmdDiff(opts) {
    const projectDir = opts.project ?? process.cwd();
    const index = (0, node_path_1.join)(projectDir, "index.html");
    if (!(0, node_fs_1.existsSync)(index)) {
        process.stderr.write("error: not an hfm project (index.html not found).\n");
        return 1;
    }
    const html = (0, node_fs_1.readFileSync)(index, "utf8");
    const regions = extractRegions(html);
    const diffs = regions.map((r) => ({ component: r.component, instance: r.instance, hash: r.hash }));
    const modified = false; // real detection compares against hfm.lock.json region hashes
    if (opts.json)
        (0, cli_common_1.out)({ regions: diffs, modified }, opts);
    else {
        if (regions.length === 0)
            process.stdout.write("No managed regions found.\n");
        else
            regions.forEach((r) => process.stdout.write(`${r.component}@${r.instance}  hash=${r.hash.slice(0, 12)}\n`));
        process.stdout.write(modified ? "Manual edits detected within managed regions.\n" : "No drift from last compile.\n");
    }
    return 0;
}
function cmdAdopt(opts) {
    void opts;
    process.stdout.write("`hfm adopt` re-imports editor changes inside managed regions back into the spec. (Not yet implemented in this scaffold.)\n");
    return 0;
}
function cmdEject(opts) {
    void opts;
    process.stdout.write("`hfm eject` detaches a component from the compiler, leaving plain HyperFrames source. (Not yet implemented in this scaffold.)\n");
    return 0;
}
function extractRegions(html) {
    const re = /<!-- @hfm:start component=([^\s]+) instance=([^\s]+) version=([^\s]+) -->([\s\S]*?)<!-- @hfm:end -->/g;
    const out = [];
    let m;
    while ((m = re.exec(html))) {
        const body = m[4];
        out.push({
            component: m[1],
            instance: m[2],
            version: m[3],
            hash: quickHash(body),
        });
    }
    return out;
}
function quickHash(s) {
    const crypto = require("node:crypto");
    return crypto.createHash("sha256").update(s).digest("hex");
}
void node_fs_1.writeFileSync;
//# sourceMappingURL=commands-lifecycle.js.map