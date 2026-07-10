import { describe, it, expect } from "vitest";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runParity } from "./run";
import { encodePng, solidFrame } from "@hfm/parity-core";
import type { ParityManifest } from "@hfm/schema";

function makeManifest(): ParityManifest {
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

function writeFrames(dir: string, frames: ReturnType<typeof solidFrame>[]): void {
  mkdirSync(dir, { recursive: true });
  frames.forEach((f, i) => writeFileSync(join(dir, `frame-${String(i).padStart(6, "0")}.png`), encodePng(f)));
}

describe("parity-runner", () => {
  it("passes when reference and candidate are byte-identical", () => {
    const base = join(mkdtempSync(join(tmpdir(), "parity-")), "run");
    const ref = join(base, "ref");
    const cand = join(base, "cand");
    const frames = [solidFrame(4, 4, [1, 2, 3, 255]), solidFrame(4, 4, [4, 5, 6, 255]), solidFrame(4, 4, [7, 8, 9, 255])];
    writeFrames(ref, frames);
    writeFrames(cand, frames);
    const report = runParity(makeManifest(), { referenceDir: ref, candidateDir: cand });
    expect(report.passed).toBe(true);
    expect(report.differingBytes).toBe(0);
    expect(report.frameMismatches).toBe(0);
  });

  it("fails when a single byte differs (zero tolerance)", () => {
    const base = join(mkdtempSync(join(tmpdir(), "parity-")), "run");
    const ref = join(base, "ref");
    const cand = join(base, "cand");
    const frames = [solidFrame(4, 4, [1, 2, 3, 255]), solidFrame(4, 4, [4, 5, 6, 255]), solidFrame(4, 4, [7, 8, 9, 255])];
    const candFrames = frames.map((f) => ({ ...f, data: Buffer.from(f.data) }));
    candFrames[1].data[0] = 200; // flip one byte
    writeFrames(ref, frames);
    writeFrames(cand, candFrames);
    const report = runParity(makeManifest(), { referenceDir: ref, candidateDir: cand });
    expect(report.passed).toBe(false);
    expect(report.differingBytes).toBeGreaterThan(0);
    expect(report.frameMismatches).toBe(1);
    expect(report.firstMismatch?.frame).toContain("frame-000001");
  });

  it("fails on frame-count mismatch (temporal parity)", () => {
    const base = join(mkdtempSync(join(tmpdir(), "parity-")), "run");
    const ref = join(base, "ref");
    const cand = join(base, "cand");
    writeFrames(ref, [solidFrame(4, 4, [1, 1, 1, 255])]);
    writeFrames(cand, [solidFrame(4, 4, [1, 1, 1, 255]), solidFrame(4, 4, [1, 1, 1, 255])]);
    const report = runParity(makeManifest(), { referenceDir: ref, candidateDir: cand });
    expect(report.passed).toBe(false);
    expect(report.timingMismatches).toBeGreaterThan(0);
  });
});
