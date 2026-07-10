"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const node_fs_1 = require("node:fs");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const run_1 = require("./run");
const parity_core_1 = require("@hfm/parity-core");
function makeManifest() {
    return {
        schemaVersion: 1,
        component: "demo",
        baselineId: "demo@baseline",
        resolution: { width: 4, height: 4 },
        fps: 30,
        frames: 3,
        fixtures: ["default"],
        toolchain: { platform: "canonical-linux-x64" },
        parityGate: { rgbaTolerance: 0, temporal: true, audioPcm: false, repeatRender: true },
    };
}
function writeFrames(dir, frames) {
    (0, node_fs_1.mkdirSync)(dir, { recursive: true });
    frames.forEach((f, i) => (0, node_fs_1.writeFileSync)((0, node_path_1.join)(dir, `frame-${String(i).padStart(6, "0")}.png`), (0, parity_core_1.encodePng)(f)));
}
(0, vitest_1.describe)("parity-runner", () => {
    (0, vitest_1.it)("passes when reference and candidate are byte-identical", () => {
        const base = (0, node_path_1.join)((0, node_fs_1.mkdtempSync)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "parity-")), "run");
        const ref = (0, node_path_1.join)(base, "ref");
        const cand = (0, node_path_1.join)(base, "cand");
        const frames = [(0, parity_core_1.solidFrame)(4, 4, [1, 2, 3, 255]), (0, parity_core_1.solidFrame)(4, 4, [4, 5, 6, 255]), (0, parity_core_1.solidFrame)(4, 4, [7, 8, 9, 255])];
        writeFrames(ref, frames);
        writeFrames(cand, frames);
        const report = (0, run_1.runParity)(makeManifest(), { referenceDir: ref, candidateDir: cand });
        (0, vitest_1.expect)(report.passed).toBe(true);
        (0, vitest_1.expect)(report.differingBytes).toBe(0);
        (0, vitest_1.expect)(report.frameMismatches).toBe(0);
    });
    (0, vitest_1.it)("fails when a single byte differs (zero tolerance)", () => {
        const base = (0, node_path_1.join)((0, node_fs_1.mkdtempSync)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "parity-")), "run");
        const ref = (0, node_path_1.join)(base, "ref");
        const cand = (0, node_path_1.join)(base, "cand");
        const frames = [(0, parity_core_1.solidFrame)(4, 4, [1, 2, 3, 255]), (0, parity_core_1.solidFrame)(4, 4, [4, 5, 6, 255]), (0, parity_core_1.solidFrame)(4, 4, [7, 8, 9, 255])];
        const candFrames = frames.map((f) => ({ ...f, data: Buffer.from(f.data) }));
        candFrames[1].data[0] = 200; // flip one byte
        writeFrames(ref, frames);
        writeFrames(cand, candFrames);
        const report = (0, run_1.runParity)(makeManifest(), { referenceDir: ref, candidateDir: cand });
        (0, vitest_1.expect)(report.passed).toBe(false);
        (0, vitest_1.expect)(report.differingBytes).toBeGreaterThan(0);
        (0, vitest_1.expect)(report.frameMismatches).toBe(1);
        (0, vitest_1.expect)(report.firstMismatch?.frame).toContain("frame-000001");
    });
    (0, vitest_1.it)("fails on frame-count mismatch (temporal parity)", () => {
        const base = (0, node_path_1.join)((0, node_fs_1.mkdtempSync)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "parity-")), "run");
        const ref = (0, node_path_1.join)(base, "ref");
        const cand = (0, node_path_1.join)(base, "cand");
        writeFrames(ref, [(0, parity_core_1.solidFrame)(4, 4, [1, 1, 1, 255])]);
        writeFrames(cand, [(0, parity_core_1.solidFrame)(4, 4, [1, 1, 1, 255]), (0, parity_core_1.solidFrame)(4, 4, [1, 1, 1, 255])]);
        const report = (0, run_1.runParity)(makeManifest(), { referenceDir: ref, candidateDir: cand });
        (0, vitest_1.expect)(report.passed).toBe(false);
        (0, vitest_1.expect)(report.timingMismatches).toBeGreaterThan(0);
    });
});
//# sourceMappingURL=run.test.js.map