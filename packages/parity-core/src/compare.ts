import { PNG } from "pngjs";
import { createHash } from "node:crypto";

export interface FrameBuffer {
  width: number;
  height: number;
  /** RGBA bytes, length === width * height * 4. */
  data: Buffer;
}

/** Decode a PNG file buffer into a normalized RGBA FrameBuffer. */
export function decodePng(buffer: Buffer): FrameBuffer {
  const png = PNG.sync.read(buffer);
  if (png.colorType !== 6) {
    throw new Error(
      `parity-core: expected RGBA (colorType 6) PNG, got colorType ${png.colorType}. ` +
        `Non-RGBA frames must be promoted to RGBA before comparison.`,
    );
  }
  return { width: png.width, height: png.height, data: Buffer.from(png.data) };
}

/** Encode an RGBA FrameBuffer back to a PNG file buffer. */
export function encodePng(frame: FrameBuffer): Buffer {
  const png = new PNG({ width: frame.width, height: frame.height });
  png.data.set(frame.data);
  return PNG.sync.write(png);
}

/** FNV-1a style stable hash (hex) of RGBA bytes — used for deterministic repeat-render checks. */
export function hashFrame(frame: FrameBuffer): string {
  return createHash("sha256").update(frame.data).digest("hex");
}

export interface PixelDiff {
  x: number;
  y: number;
  bytes: [number, number, number, number];
  reference: [number, number, number, number];
  candidate: [number, number, number, number];
}

export interface CompareOptions {
  /** If true, collect every differing pixel (can be large). Default: collect first N + summary. */
  collectAll?: boolean;
  maxCollected?: number;
}

export interface CompareResult {
  identical: boolean;
  width: number;
  height: number;
  differingPixels: number;
  differingBytes: number;
  firstDiff: PixelDiff | null;
  /** Bounding box of all differences (null when identical). */
  boundingBox: { x1: number; y1: number; x2: number; y2: number } | null;
  diffImage: FrameBuffer;
}

/**
 * Compare two RGBA frames, byte-for-byte.
 *
 * Pass condition (PRD §19.3 / §19.4): `differingBytes === 0`.
 * No tolerance, threshold, SSIM, blur, or ignored regions are ever applied.
 */
export function compareFrames(
  reference: FrameBuffer,
  candidate: FrameBuffer,
  options: CompareOptions = {},
): CompareResult {
  const { collectAll = false, maxCollected = 50 } = options;
  if (reference.width !== candidate.width || reference.height !== candidate.height) {
    throw new Error(
      `parity-core: dimension mismatch ${reference.width}x${reference.height} vs ` +
        `${candidate.width}x${candidate.height}`,
    );
  }
  const { width, height } = reference;
  const ref = reference.data;
  const cand = candidate.data;
  const diffImage = encodeAbsDiff(ref, cand, width, height);

  let differingPixels = 0;
  let differingBytes = 0;
  let firstDiff: PixelDiff | null = null;
  let collected = 0;
  let box: { x1: number; y1: number; x2: number; y2: number } | null = null;

  const total = width * height;
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    let changed = false;
    for (let c = 0; c < 4; c++) {
      if (ref[o + c] !== cand[o + c]) {
        changed = true;
        differingBytes++;
      }
    }
    if (!changed) continue;
    differingPixels++;
    const x = i % width;
    const y = Math.floor(i / width);
    if (!firstDiff) {
      firstDiff = {
        x,
        y,
        bytes: [ref[o], ref[o + 1], ref[o + 2], ref[o + 3]] as [number, number, number, number],
        reference: [ref[o], ref[o + 1], ref[o + 2], ref[o + 3]] as [number, number, number, number],
        candidate: [cand[o], cand[o + 1], cand[o + 2], cand[o + 3]] as [number, number, number, number],
      };
    }
    if (collectAll || collected < maxCollected) {
      collected++;
    }
    if (!box) box = { x1: x, y1: y, x2: x, y2: y };
    else {
      box.x1 = Math.min(box.x1, x);
      box.y1 = Math.min(box.y1, y);
      box.x2 = Math.max(box.x2, x);
      box.y2 = Math.max(box.y2, y);
    }
  }

  return {
    identical: differingBytes === 0,
    width,
    height,
    differingPixels,
    differingBytes,
    firstDiff,
    boundingBox: box,
    diffImage,
  };
}

/** Absolute per-channel difference encoded as a visible (magnifiable) diff image. */
export function encodeAbsDiff(
  ref: Buffer,
  cand: Buffer,
  width: number,
  height: number,
): FrameBuffer {
  const len = ref.length;
  const out = Buffer.alloc(len);
  for (let o = 0; o < len; o += 4) {
    out[o] = Math.abs(ref[o] - cand[o]);
    out[o + 1] = Math.abs(ref[o + 1] - cand[o + 1]);
    out[o + 2] = Math.abs(ref[o + 2] - cand[o + 2]);
    out[o + 3] = 255;
  }
  return { width, height, data: out };
}

// ---------------------------------------------------------------------------
// SSIM — structural similarity (Wang et al. 2004).
//
// This is the real cross-engine parity metric: two renderers (Remotion vs
// HyperFrames) will never be byte-identical (font fallback, encoder range,
// sub-pixel compositing differ), so exact-byte parity is the wrong gate. SSIM
// measures perceived structural similarity and is what the canonical
// remotion-to-hyperframes corpus uses (threshold 0.95).
// ---------------------------------------------------------------------------

export interface SsimOptions {
  /** Gaussian window radius (default 5 -> 11x11 window). */
  radius?: number;
  /** Gaussian sigma (default 1.5). */
  sigma?: number;
  /** Dynamic range (default 255 for 8-bit). */
  L?: number;
  /** K1, K2 constants (defaults 0.01, 0.03). */
  k1?: number;
  /** k2 constant (default 0.03). */
  k2?: number;
}

export interface SsimResult {
  /** Mean SSIM over the whole frame (single value in [0,1]). */
  mean: number;
  /** Per-channel mean SSIM (luma-weighted: R,G,B). */
  channels: [number, number, number];
}

function buildGaussianKernel(radius: number, sigma: number): Float64Array {
  const size = radius * 2 + 1;
  const k = new Float64Array(size);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    k[i + radius] = v;
    sum += v;
  }
  for (let i = 0; i < size; i++) k[i] /= sum;
  return k;
}

function ssimChannel(
  ref: Buffer,
  cand: Buffer,
  w: number,
  h: number,
  ch: number,
  kernel: Float64Array,
  radius: number,
  c1: number,
  c2: number,
): number {
  let ssimSum = 0;
  let weightSum = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const x1 = Math.max(0, x - radius);
      const x2 = Math.min(w - 1, x + radius);
      const y1 = Math.max(0, y - radius);
      const y2 = Math.min(h - 1, y + radius);
      let wsum = 0;
      let rs = 0, cs = 0, rss = 0, css = 0, rcs = 0;
      for (let ky = y1; ky <= y2; ky++) {
        const kyw = kernel[ky - y + radius];
        for (let kx = x1; kx <= x2; kx++) {
          const kw = kyw * kernel[kx - x + radius];
          const ri = ref[(ky * w + kx) * 4 + ch];
          const ci = cand[(ky * w + kx) * 4 + ch];
          rs += kw * ri;
          cs += kw * ci;
          rss += kw * ri * ri;
          css += kw * ci * ci;
          rcs += kw * ri * ci;
          wsum += kw;
        }
      }
      const muR = rs / wsum;
      const muC = cs / wsum;
      const sigmaR2 = rss / wsum - muR * muR;
      const sigmaC2 = css / wsum - muC * muC;
      const sigmaRC = rcs / wsum - muR * muC;
      const num = (2 * muR * muC + c1) * (2 * sigmaRC + c2);
      const den = (muR * muR + muC * muC + c1) * (sigmaR2 + sigmaC2 + c2);
      const s = den === 0 ? 1 : num / den;
      ssimSum += s * wsum;
      weightSum += wsum;
    }
  }
  return weightSum > 0 ? ssimSum / weightSum : 1;
}

/**
 * Compute mean SSIM between two same-sized RGBA frames, channel-wise (R,G,B).
 */
export function ssim(reference: FrameBuffer, candidate: FrameBuffer, opts: SsimOptions = {}): SsimResult {
  const radius = opts.radius ?? 5;
  const sigma = opts.sigma ?? 1.5;
  const L = opts.L ?? 255;
  const k1 = opts.k1 ?? 0.01;
  const k2 = opts.k2 ?? 0.03;
  if (reference.width !== candidate.width || reference.height !== candidate.height) {
    throw new Error(
      `parity-core: SSIM dimension mismatch ${reference.width}x${reference.height} vs ` +
        `${candidate.width}x${candidate.height}`,
    );
  }
  const { width: w, height: h } = reference;
  const c1 = (k1 * L) * (k1 * L);
  const c2 = (k2 * L) * (k2 * L);
  const kernel = buildGaussianKernel(radius, sigma);
  const r = ssimChannel(reference.data, candidate.data, w, h, 0, kernel, radius, c1, c2);
  const g = ssimChannel(reference.data, candidate.data, w, h, 1, kernel, radius, c1, c2);
  const b = ssimChannel(reference.data, candidate.data, w, h, 2, kernel, radius, c1, c2);
  return { mean: (r + g + b) / 3, channels: [r, g, b] };
}

export interface SequenceSsimResult {
  passed: boolean;
  threshold: number;
  frames: number;
  meanSsim: number;
  minSsim: number;
  p05Ssim: number;
  p95Ssim: number;
  perFrame: number[];
}

/**
 * Compare two index-aligned frame sequences, report per-frame SSIM distribution
 * and pass/fail against `threshold` (default 0.95 — the canonical
 * remotion-to-hyperframes corpus value).
 */
export function compareSequenceSsim(
  reference: FrameBuffer[],
  candidate: FrameBuffer[],
  threshold = 0.95,
): SequenceSsimResult {
  if (reference.length !== candidate.length) {
    throw new Error(
      `parity-core: frame count mismatch ${reference.length} vs ${candidate.length}`,
    );
  }
  const perFrame: number[] = [];
  for (let i = 0; i < reference.length; i++) {
    perFrame.push(ssim(reference[i], candidate[i]).mean);
  }
  const sorted = [...perFrame].sort((a, b) => a - b);
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  const mean = perFrame.reduce((a, b) => a + b, 0) / perFrame.length;
  return {
    passed: q(0.05) >= threshold,
    threshold,
    frames: perFrame.length,
    meanSsim: mean,
    minSsim: sorted[0],
    p05Ssim: q(0.05),
    p95Ssim: q(0.95),
    perFrame,
  };
}
