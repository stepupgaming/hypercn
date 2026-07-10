import { readdirSync, readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { decodePng, compareFrames, hashFrame, encodePng, type FrameBuffer } from "@hfm/parity-core";
import type { ParityManifest } from "@hfm/schema";

export interface ParityRunOptions {
  referenceDir: string;
  candidateDir: string;
  outDir?: string;
  /** When true, also assert that two candidate renders are byte-identical (repeat-render). */
  repeatRender?: boolean;
  candidateDirB?: string;
}

export interface ParityRunReport {
  passed: boolean;
  component: string;
  resolution: { width: number; height: number };
  fps: number;
  frames: number;
  fixtures: string[];
  frameMismatches: number;
  differingPixels: number;
  differingBytes: number;
  timingMismatches: number;
  audioSampleMismatches: number;
  repeatRenderMismatches: number;
  firstMismatch?: { frame: string; x: number; y: number };
}

/**
 * Run the exact-parity gate over a reference/candidate frame directory.
 *
 * Pass condition (PRD §19.3/§19.4): every frame has `differingBytes === 0`.
 * No tolerance, threshold, SSIM, blur, or ignored regions are ever applied.
 * Reference frames are immutable once approved; changing them requires an
 * explicit command + new provenance record.
 */
export function runParity(manifest: ParityManifest, opts: ParityRunOptions): ParityRunReport {
  const refFrames = loadFrameSet(opts.referenceDir);
  const candFrames = loadFrameSet(opts.candidateDir);
  const report: ParityRunReport = {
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
    const ref = decodePng(readFileSync(refFrames[i]));
    const cand = decodePng(readFileSync(candFrames[i]));
    const r = compareFrames(ref, cand);
    if (!r.identical) {
      report.passed = false;
      report.frameMismatches++;
      report.differingPixels += r.differingPixels;
      report.differingBytes += r.differingBytes;
      if (!report.firstMismatch && r.firstDiff) {
        report.firstMismatch = { frame: refFrames[i], x: r.firstDiff.x, y: r.firstDiff.y };
      }
      if (opts.outDir) {
        mkdirSync(opts.outDir, { recursive: true });
        writeFileSync(join(opts.outDir, `diff-${i}.png`), encodePng(r.diffImage));
      }
    }
  }

  // Repeat-render determinism (PRD §25): candidate A vs candidate B must hash equal.
  if (opts.repeatRender && opts.candidateDirB) {
    const b = loadFrameSet(opts.candidateDirB);
    const m = Math.min(candFrames.length, b.length);
    for (let i = 0; i < m; i++) {
      const fa: FrameBuffer = decodePng(readFileSync(candFrames[i]));
      const fb: FrameBuffer = decodePng(readFileSync(b[i]));
      if (hashFrame(fa) !== hashFrame(fb)) {
        report.passed = false;
        report.repeatRenderMismatches++;
      }
    }
  }

  return report;
}

function loadFrameSet(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".png"))
    .sort()
    .map((f) => join(dir, f));
}
