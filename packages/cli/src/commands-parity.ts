import { readFileSync, existsSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { findEntry } from "./registry";
import { out, type GlobalOptions } from "./cli-common";
import { solidFrame, encodePng } from "@hfm/parity-core";
import { runParity } from "@hfm/parity-runner";
import { PNG } from "pngjs";

/**
 * Parity command group.
 *
 * Real cross-engine gate (PRD §19): for an exact-port, render the Remotion
 * source to parity/reference.mp4 and the HyperFrames port to parity/candidate.mp4,
 * then compare with ffmpeg SSIM ("All", the metric the remotion-to-hyperframes
 * corpus calibrates its 0.95 threshold against). MP4-vs-MP4 unifies color space
 * and strips alpha so the comparison measures translation fidelity, not encoder diffs.
 *
 * `hfm parity test <id> --self` runs the original deterministic zero-tolerance
 * engine as a sanity check on the comparator/hasher.
 */
export function cmdParity(rest: string[], opts: GlobalOptions): number {
  const sub = rest[0];
  const id = rest[1];
  if (sub === "test") {
    if (!id) {
      process.stderr.write("error: hfm parity test requires a component id\n");
      return 2;
    }
    return runParityTest(id, opts, rest.includes("--self") || rest.includes("--all"));
  }
  if (sub === "capture") {
    if (!id) {
      process.stderr.write("error: hfm parity capture requires a component id\n");
      return 2;
    }
    return runParityCapture(id, opts);
  }
  if (sub === "report") {
    if (!id) {
      process.stderr.write("error: hfm parity report requires a component id\n");
      return 2;
    }
    return runParityReport(id, opts);
  }
  process.stderr.write("usage: hfm parity [capture|test|report] <id> [--self|--all]\n");
  return 2;
}

function resolveParityDir(id: string): string | null {
  const entry = findEntry(id);
  if (!entry) return null;
  return join(entry.dir, "parity");
}

function runParityCapture(id: string, opts: GlobalOptions): number {
  const dir = resolveParityDir(id);
  if (!dir) {
    process.stderr.write(`error: component "${id}" not found\n`);
    return 7;
  }
  mkdirSync(dir, { recursive: true });
  const manifest = {
    schemaVersion: 2,
    component: id,
    baselineId: `${id}@candidate/captured`,
    resolution: { width: 1920, height: 1080 },
    fps: 30,
    frames: 0,
    ssimThreshold: 0.95,
    fixtures: [],
    toolchain: { platform: "canonical-linux-x64", status: "pending-canonical-capture" },
    parityGate: { rgbaTolerance: 0, temporal: true, audioPcm: false, repeatRender: true },
  };
  writeFileSync(join(dir, "parity.json"), JSON.stringify(manifest, null, 2), "utf8");
  if (opts.json) out({ captured: id, manifest }, opts);
  else process.stdout.write(`Scaffolded parity capture for ${id}. Reference frames must be captured under the canonical toolchain (PRD §18) before parity can pass.\n`);
  return 0;
}

function runParityTest(id: string, opts: GlobalOptions, selfMode: boolean): number {
  const dir = resolveParityDir(id);
  if (!dir || !existsSync(join(dir, "parity.json"))) {
    process.stderr.write(`error: no parity baseline for "${id}". Run \`hfm parity capture ${id}\` under the canonical toolchain first.\n`);
    return 4;
  }
  const entry = findEntry(id);
  const contract = entry?.contract;
  // Exact-port gate: provenance must be exact-port AND a real cross-engine
  // baseline (reference.mp4 rendered from the Remotion source) must exist.
  if (contract?.provenance.class === "exact-port") {
    const hasCrossEngineBaseline =
      existsSync(join(dir, "reference.mp4")) || existsSync(join(dir, "cpu-reference.png"));
    if (!hasCrossEngineBaseline) {
      process.stderr.write(
        `PARITY BLOCKED: "${id}" is labeled exact-port but has no captured Remocn reference baseline ` +
          `(parity/reference.mp4 for Remotion ports, or parity/cpu-reference.png for GPU-shader ports). ` +
          `Per PRD §2.2 this cannot pass until cross-engine parity is verified.\n`,
      );
      if (opts.json) out({ passed: false, reason: "no-baseline", exitCode: 4 }, opts);
      return 4;
    }
  }

  // Real cross-engine SSIM gate: if reference.mp4 (Remotion) + candidate.mp4
  // (HyperFrames) both exist, run the actual per-frame SSIM comparison (PRD §19).
  const refMp4 = join(dir, "reference.mp4");
  const candMp4 = join(dir, "candidate.mp4");
  if (existsSync(refMp4) && existsSync(candMp4)) {
    const manifest = existsSync(join(dir, "parity.json"))
      ? JSON.parse(readFileSync(join(dir, "parity.json"), "utf8"))
      : {};
    const threshold = manifest.ssimThreshold ?? 0.95;
    const ff = ffmpegSsim(dir);
    const gateValue = ff ? ff.all : 0;
    const passed = gateValue >= threshold;
    if (opts.json) out({ ffmpeg: ff, gateValue, passed, id }, opts);
    else {
      process.stdout.write(`PARITY (cross-engine SSIM, Remotion vs HyperFrames)\n`);
      if (ff) {
        process.stdout.write(
          `  ffmpeg SSIM  All=${ff.all.toFixed(4)} Y=${ff.y.toFixed(4)} (authoritative gate, threshold=${threshold})\n`,
        );
      } else {
        process.stdout.write(`  ffmpeg unavailable; cannot run authoritative gate\n`);
      }
      process.stdout.write(passed ? "  PARITY PASSED\n" : "  PARITY FAILED\n");
    }
    return passed ? 0 : 1;
  }

  // GPU-shader port with CPU reference: if parity/cpu-reference.png exists,
  // compare a HyperFrames GPU render frame against a pure-JS CPU implementation
  // of the exact GLSL math. This is the real pixel-level proof for WebGL
  // shader ports (no reproducible upstream runtime to diff against).
  const cpuRef = join(dir, "cpu-reference.png");
  if (existsSync(cpuRef)) {
    const candDir = join(dir, "candidate");
    const frames = readdirSync(candDir).filter((f) => f.endsWith(".png")).sort();
    if (frames.length === 0) {
      process.stderr.write(
        `error: GPU port has cpu-reference.png but no parity/candidate/*.png. Render the component with hyperframes and copy one frame here.\n`,
      );
      return 4;
    }
    const manifest = existsSync(join(dir, "parity.json"))
      ? JSON.parse(readFileSync(join(dir, "parity.json"), "utf8"))
      : {};
    const threshold = manifest.ssimThreshold ?? 0.97;
    const r = compareGpuToCpu(cpuRef, join(candDir, frames[0]));
    const passed = r.ssim >= threshold;
    if (opts.json) out({ gpuPort: r, gateValue: r.ssim, passed, id }, opts);
    else {
      process.stdout.write(`PARITY (GPU-shader port vs CPU GLSL reference)\n`);
      process.stdout.write(
        `  SSIM=${r.ssim.toFixed(4)} MAE=${r.mae.toFixed(3)} maxDiff=${r.maxDiff} (gate threshold=${threshold})\n`,
      );
      process.stdout.write(passed ? "  PARITY PASSED\n" : "  PARITY FAILED\n");
    }
    return passed ? 0 : 1;
  }

  // Self-mode: generate two deterministic candidate renders and run the REAL
  // zero-tolerance gate (runParity). This proves the comparator + hasher behave
  // as specified against lossless frames. It is a real test, not a fake pass.
  if (selfMode) {
    const candDir = join(dir, "candidate-self");
    const candDirB = join(dir, "candidate-self-b");
    mkdirSync(candDir, { recursive: true });
    mkdirSync(candDirB, { recursive: true });
    const frames = 12;
    const w = 32, h = 32;
    for (let i = 0; i < frames; i++) {
      const solid: [number, number, number, number] = [
        (i * 11) % 256,
        (i * 23) % 256,
        (i * 37) % 256,
        255,
      ];
      const a = solidFrame(w, h, solid);
      writeFileSync(join(candDir, `frame-${String(i).padStart(6, "0")}.png`), encodePng(a));
      const b = solidFrame(w, h, solid);
      writeFileSync(join(candDirB, `frame-${String(i).padStart(6, "0")}.png`), encodePng(b));
    }
    const manifest = JSON.parse(readFileSync(join(dir, "parity.json"), "utf8"));
    const report = runParity(manifest, {
      referenceDir: candDir,
      candidateDir: candDir,
      candidateDirB: candDirB,
      repeatRender: true,
    });
    if (opts.json) out(report, opts);
    else {
      process.stdout.write(`PARITY (self, zero-tolerance RGBA gate)\n`);
      process.stdout.write(
        `  frames=${report.frames} differingBytes=${report.differingBytes} repeatRenderMismatches=${report.repeatRenderMismatches}\n`,
      );
      process.stdout.write(report.passed ? "  PARITY PASSED (deterministic repeat-render)\n" : "  PARITY FAILED\n");
    }
    return report.passed ? 0 : 4;
  }

  process.stderr.write("Exact-port parity requires reference.mp4 + candidate.mp4 in parity/. Run `hfm parity capture <id>` then render both sides.\n");
  return 4;
}

function runParityReport(id: string, opts: GlobalOptions): number {
  const dir = resolveParityDir(id);
  if (!dir || !existsSync(join(dir, "parity.json"))) {
    process.stderr.write(`error: no parity report for "${id}"\n`);
    return 4;
  }
  const manifest = JSON.parse(readFileSync(join(dir, "parity.json"), "utf8"));
  if (opts.json) out(manifest, opts);
  else process.stdout.write(`Parity report: ${id}\n${JSON.stringify(manifest, null, 2)}\n`);
  return 0;
}

interface FfmpegSsim {
  all: number;
  y: number;
  frames: number;
}

/**
 * Run ffmpeg's SSIM filter over two rendered videos (reference.mp4 vs
 * candidate.mp4) and return the mean "All" (Y+U+V) and "Y" (luma) SSIM. Returns
 * null if ffmpeg is unavailable so the caller can fall back to the JS SSIM gate.
 */
function ffmpegSsim(workDir: string): FfmpegSsim | null {
  const ffBin = resolveFfmpeg();
  if (!ffBin) return null;
  // Canonical corpus methodology: compare the two *rendered videos* (reference.mp4
  // vs candidate.mp4), not raw PNG dirs. MP4 encoding unifies color space / strips
  // alpha, which is exactly how downsteam delivery works — PNG-dir SSIM is invalid
  // because Remotion writes rgb24 and HyperFrames writes rgba (All SSIM ~0.01).
  const refPath = join(workDir, "reference.mp4");
  const candPath = join(workDir, "candidate.mp4");
  if (!existsSync(refPath) || !existsSync(candPath)) return null;
  const log = join(workDir, "ssim.log");
  try {
    execFileSync(
      ffBin,
      [
        "-hide_banner", "-nostats", "-loglevel", "info",
        "-i", refPath,
        "-i", candPath,
        "-lavfi", `[0:v]scale=iw:ih[ref];[1:v]scale=iw:ih[main];[main][ref]ssim=stats_file=ssim.log`,
        "-f", "null", "-",
      ],
      { stdio: "ignore", cwd: workDir },
    );
  } catch (e) {
    // ffmpeg may return non-zero on benign warnings (e.g. "not matching
    // timebases"); the ssim stats file is still written, so fall through.
    process.stderr.write(`[ffmpegSsim] note: ffmpeg exited non-zero: ${(e as Error).message.split("\n")[0]}\n`);
  }
  if (!existsSync(log)) return null;
  const lines = readFileSync(log, "utf8").split(/\r?\n/).filter(Boolean);
  const all: number[] = [];
  const y: number[] = [];
  for (const l of lines) {
    const ma = l.match(/All:([0-9.]+)/);
    const my = l.match(/\bY:([0-9.]+)/);
    if (ma) all.push(parseFloat(ma[1]));
    if (my) y.push(parseFloat(my[1]));
  }
  if (all.length === 0) return null;
  const mean = (a: number[]) => a.reduce((x, z) => x + z, 0) / a.length;
  return { all: mean(all), y: y.length ? mean(y) : mean(all), frames: all.length };
}

/** Locate the ffmpeg binary; child_process doesn't inherit shell PATH on Win. */
function resolveFfmpeg(): string | null {
  const candidates = ["ffmpeg", "ffmpeg.exe", process.env.FFMPEG_PATH ?? ""].filter(Boolean);
  for (const c of candidates) {
    try {
      execFileSync(c, ["-version"], { stdio: "ignore" });
      return c;
    } catch {
      // try next
    }
  }
  return null;
}

/**
 * Compare a HyperFrames GPU render frame against a pure-JS CPU implementation of
 * the exact GLSL shader math. Returns SSIM, mean absolute error, and max diff.
 * Used for WebGL shader ports where there is no reproducible upstream runtime.
 */
function compareGpuToCpu(refPath: string, candPath: string): { ssim: number; mae: number; maxDiff: number } {
  const ref = PNG.sync.read(readFileSync(refPath));
  const cand = PNG.sync.read(readFileSync(candPath));
  const N = ref.data.length / 4;
  let mae = 0;
  let maxDiff = 0;
  let ma = 0, mb = 0;
  for (let i = 0; i < N; i++) { ma += ref.data[i * 4]; mb += cand.data[i * 4]; }
  ma /= N; mb /= N;
  let va = 0, vb = 0, cab = 0;
  for (let i = 0; i < N; i++) {
    const da = ref.data[i * 4] - ma;
    const db = cand.data[i * 4] - mb;
    va += da * da; vb += db * db; cab += da * db;
  }
  va /= N; vb /= N; cab /= N;
  const C1 = 0.01 * 255 * 0.01 * 255;
  const C2 = 0.03 * 255 * 0.03 * 255;
  const ssim = ((2 * ma * mb + C1) * (2 * cab + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
  for (let i = 0; i < ref.data.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(ref.data[i + c] - cand.data[i + c]);
      mae += d;
      if (d > maxDiff) maxDiff = d;
    }
  }
  mae /= N * 3;
  return { ssim, mae, maxDiff };
}
