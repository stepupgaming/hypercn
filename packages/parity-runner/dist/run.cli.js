#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const run_1 = require("./run");
/**
 * CLI entry for the parity lab. Invoked by `hfm parity test` under the hood,
 * or directly: hfm-parity-run --manifest parity.json --reference ref/ --candidate cand/
 */
function main() {
    const argv = process.argv.slice(2);
    const get = (k) => {
        const i = argv.indexOf(k);
        return i >= 0 ? argv[i + 1] : undefined;
    };
    const manifestPath = get("--manifest") ?? "parity.json";
    const referenceDir = get("--reference");
    const candidateDir = get("--candidate");
    const candidateDirB = get("--candidate-b");
    const outDir = get("--out");
    if (!referenceDir || !candidateDir) {
        process.stderr.write("usage: hfm-parity-run --manifest parity.json --reference <dir> --candidate <dir> [--candidate-b <dir>] [--out <dir>]\n");
        process.exit(2);
    }
    if (!(0, node_fs_1.existsSync)(manifestPath)) {
        process.stderr.write(`error: manifest not found: ${manifestPath}\n`);
        process.exit(7);
    }
    const manifest = JSON.parse((0, node_fs_1.readFileSync)(manifestPath, "utf8"));
    const report = (0, run_1.runParity)(manifest, {
        referenceDir,
        candidateDir,
        candidateDirB,
        outDir,
        repeatRender: !!candidateDirB,
    });
    process.stdout.write(`Reference: ${manifest.baselineId}\n`);
    process.stdout.write(`Candidate: ${candidateDir}\n`);
    process.stdout.write(`Resolution: ${report.resolution.width}x${report.resolution.height}\n`);
    process.stdout.write(`FPS: ${report.fps}\n`);
    process.stdout.write(`Frames: ${report.frames}\n`);
    process.stdout.write(`Fixtures: ${report.fixtures.length}\n\n`);
    process.stdout.write(`Frame mismatches: ${report.frameMismatches}\n`);
    process.stdout.write(`Differing pixels: ${report.differingPixels}\n`);
    process.stdout.write(`Differing RGBA bytes: ${report.differingBytes}\n`);
    process.stdout.write(`Timing mismatches: ${report.timingMismatches}\n`);
    process.stdout.write(`Audio sample mismatches: ${report.audioSampleMismatches}\n`);
    process.stdout.write(`Repeat-render mismatches: ${report.repeatRenderMismatches}\n`);
    if (report.firstMismatch) {
        process.stdout.write(`\nFirst mismatch: ${report.firstMismatch.frame} @ (${report.firstMismatch.x}, ${report.firstMismatch.y})\n`);
    }
    process.stdout.write(`\n${report.passed ? "PARITY PASSED" : "PARITY FAILED"}\n`);
    process.exit(report.passed ? 0 : 4);
}
void node_path_1.join;
main();
//# sourceMappingURL=run.cli.js.map