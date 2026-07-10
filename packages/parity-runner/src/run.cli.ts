#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { runParity } from "./run";
import type { ParityManifest } from "@hfm/schema";

/**
 * CLI entry for the parity lab. Invoked by `hfm parity test` under the hood,
 * or directly: hfm-parity-run --manifest parity.json --reference ref/ --candidate cand/
 */
function main(): void {
  const argv = process.argv.slice(2);
  const get = (k: string) => {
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
  if (!existsSync(manifestPath)) {
    process.stderr.write(`error: manifest not found: ${manifestPath}\n`);
    process.exit(7);
  }
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as ParityManifest;
  const report = runParity(manifest, {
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

void join;
main();
