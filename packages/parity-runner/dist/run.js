"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runParity = runParity;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const parity_core_1 = require("@hfm/parity-core");
/**
 * Run the exact-parity gate over a reference/candidate frame directory.
 *
 * Pass condition (PRD §19.3/§19.4): every frame has `differingBytes === 0`.
 * No tolerance, threshold, SSIM, blur, or ignored regions are ever applied.
 * Reference frames are immutable once approved; changing them requires an
 * explicit command + new provenance record.
 */
function runParity(manifest, opts) {
    const refFrames = loadFrameSet(opts.referenceDir);
    const candFrames = loadFrameSet(opts.candidateDir);
    const report = {
        passed: true,
        component: manifest.component,
        resolution: manifest.resolution,
        fps: manifest.fps,
        frames: Math.max(refFrames.length, candFrames.length),
        fixtures: manifest.fixtures,
        frameMismatches: 0,
        differingPixels: 0,
        differingBytes: 0,
        timingMismatches: 0,
        audioSampleMismatches: 0,
        repeatRenderMismatches: 0,
    };
    if (refFrames.length !== candFrames.length) {
        report.passed = false;
        report.frameMismatches = Math.abs(refFrames.length - candFrames.length);
        report.timingMismatches = 1;
    }
    const n = Math.min(refFrames.length, candFrames.length);
    for (let i = 0; i < n; i++) {
        const ref = (0, parity_core_1.decodePng)((0, node_fs_1.readFileSync)(refFrames[i]));
        const cand = (0, parity_core_1.decodePng)((0, node_fs_1.readFileSync)(candFrames[i]));
        const r = (0, parity_core_1.compareFrames)(ref, cand);
        if (!r.identical) {
            report.passed = false;
            report.frameMismatches++;
            report.differingPixels += r.differingPixels;
            report.differingBytes += r.differingBytes;
            if (!report.firstMismatch && r.firstDiff) {
                report.firstMismatch = { frame: refFrames[i], x: r.firstDiff.x, y: r.firstDiff.y };
            }
            if (opts.outDir) {
                (0, node_fs_1.mkdirSync)(opts.outDir, { recursive: true });
                (0, node_fs_1.writeFileSync)((0, node_path_1.join)(opts.outDir, `diff-${i}.png`), (0, parity_core_1.encodePng)(r.diffImage));
            }
        }
    }
    // Repeat-render determinism (PRD §25): candidate A vs candidate B must hash equal.
    if (opts.repeatRender && opts.candidateDirB) {
        const b = loadFrameSet(opts.candidateDirB);
        const m = Math.min(candFrames.length, b.length);
        for (let i = 0; i < m; i++) {
            const fa = (0, parity_core_1.decodePng)((0, node_fs_1.readFileSync)(candFrames[i]));
            const fb = (0, parity_core_1.decodePng)((0, node_fs_1.readFileSync)(b[i]));
            if ((0, parity_core_1.hashFrame)(fa) !== (0, parity_core_1.hashFrame)(fb)) {
                report.passed = false;
                report.repeatRenderMismatches++;
            }
        }
    }
    return report;
}
function loadFrameSet(dir) {
    if (!(0, node_fs_1.existsSync)(dir))
        return [];
    return (0, node_fs_1.readdirSync)(dir)
        .filter((f) => f.endsWith(".png"))
        .sort()
        .map((f) => (0, node_path_1.join)(dir, f));
}
//# sourceMappingURL=run.js.map