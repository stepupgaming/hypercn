export interface FrameBuffer {
    width: number;
    height: number;
    /** RGBA bytes, length === width * height * 4. */
    data: Buffer;
}
/** Decode a PNG file buffer into a normalized RGBA FrameBuffer. */
export declare function decodePng(buffer: Buffer): FrameBuffer;
/** Encode an RGBA FrameBuffer back to a PNG file buffer. */
export declare function encodePng(frame: FrameBuffer): Buffer;
/** FNV-1a style stable hash (hex) of RGBA bytes — used for deterministic repeat-render checks. */
export declare function hashFrame(frame: FrameBuffer): string;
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
    boundingBox: {
        x1: number;
        y1: number;
        x2: number;
        y2: number;
    } | null;
    diffImage: FrameBuffer;
}
/**
 * Compare two RGBA frames, byte-for-byte.
 *
 * Pass condition (PRD §19.3 / §19.4): `differingBytes === 0`.
 * No tolerance, threshold, SSIM, blur, or ignored regions are ever applied.
 */
export declare function compareFrames(reference: FrameBuffer, candidate: FrameBuffer, options?: CompareOptions): CompareResult;
/** Absolute per-channel difference encoded as a visible (magnifiable) diff image. */
export declare function encodeAbsDiff(ref: Buffer, cand: Buffer, width: number, height: number): FrameBuffer;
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
/**
 * Compute mean SSIM between two same-sized RGBA frames, channel-wise (R,G,B).
 */
export declare function ssim(reference: FrameBuffer, candidate: FrameBuffer, opts?: SsimOptions): SsimResult;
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
export declare function compareSequenceSsim(reference: FrameBuffer[], candidate: FrameBuffer[], threshold?: number): SequenceSsimResult;
//# sourceMappingURL=compare.d.ts.map