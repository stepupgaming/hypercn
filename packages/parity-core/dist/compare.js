"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodePng = decodePng;
exports.encodePng = encodePng;
exports.hashFrame = hashFrame;
exports.compareFrames = compareFrames;
exports.encodeAbsDiff = encodeAbsDiff;
exports.ssim = ssim;
exports.compareSequenceSsim = compareSequenceSsim;
const pngjs_1 = require("pngjs");
const node_crypto_1 = require("node:crypto");
/** Decode a PNG file buffer into a normalized RGBA FrameBuffer. */
function decodePng(buffer) {
    const png = pngjs_1.PNG.sync.read(buffer);
    if (png.colorType !== 6) {
        throw new Error(`parity-core: expected RGBA (colorType 6) PNG, got colorType ${png.colorType}. ` +
            `Non-RGBA frames must be promoted to RGBA before comparison.`);
    }
    return { width: png.width, height: png.height, data: Buffer.from(png.data) };
}
/** Encode an RGBA FrameBuffer back to a PNG file buffer. */
function encodePng(frame) {
    const png = new pngjs_1.PNG({ width: frame.width, height: frame.height });
    png.data.set(frame.data);
    return pngjs_1.PNG.sync.write(png);
}
/** FNV-1a style stable hash (hex) of RGBA bytes — used for deterministic repeat-render checks. */
function hashFrame(frame) {
    return (0, node_crypto_1.createHash)("sha256").update(frame.data).digest("hex");
}
/**
 * Compare two RGBA frames, byte-for-byte.
 *
 * Pass condition (PRD §19.3 / §19.4): `differingBytes === 0`.
 * No tolerance, threshold, SSIM, blur, or ignored regions are ever applied.
 */
function compareFrames(reference, candidate, options = {}) {
    const { collectAll = false, maxCollected = 50 } = options;
    if (reference.width !== candidate.width || reference.height !== candidate.height) {
        throw new Error(`parity-core: dimension mismatch ${reference.width}x${reference.height} vs ` +
            `${candidate.width}x${candidate.height}`);
    }
    const { width, height } = reference;
    const ref = reference.data;
    const cand = candidate.data;
    const diffImage = encodeAbsDiff(ref, cand, width, height);
    let differingPixels = 0;
    let differingBytes = 0;
    let firstDiff = null;
    let collected = 0;
    let box = null;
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
        if (!changed)
            continue;
        differingPixels++;
        const x = i % width;
        const y = Math.floor(i / width);
        if (!firstDiff) {
            firstDiff = {
                x,
                y,
                bytes: [ref[o], ref[o + 1], ref[o + 2], ref[o + 3]],
                reference: [ref[o], ref[o + 1], ref[o + 2], ref[o + 3]],
                candidate: [cand[o], cand[o + 1], cand[o + 2], cand[o + 3]],
            };
        }
        if (collectAll || collected < maxCollected) {
            collected++;
        }
        if (!box)
            box = { x1: x, y1: y, x2: x, y2: y };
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
function encodeAbsDiff(ref, cand, width, height) {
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
function buildGaussianKernel(radius, sigma) {
    const size = radius * 2 + 1;
    const k = new Float64Array(size);
    let sum = 0;
    for (let i = -radius; i <= radius; i++) {
        const v = Math.exp(-(i * i) / (2 * sigma * sigma));
        k[i + radius] = v;
        sum += v;
    }
    for (let i = 0; i < size; i++)
        k[i] /= sum;
    return k;
}
function ssimChannel(ref, cand, w, h, ch, kernel, radius, c1, c2) {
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
function ssim(reference, candidate, opts = {}) {
    const radius = opts.radius ?? 5;
    const sigma = opts.sigma ?? 1.5;
    const L = opts.L ?? 255;
    const k1 = opts.k1 ?? 0.01;
    const k2 = opts.k2 ?? 0.03;
    if (reference.width !== candidate.width || reference.height !== candidate.height) {
        throw new Error(`parity-core: SSIM dimension mismatch ${reference.width}x${reference.height} vs ` +
            `${candidate.width}x${candidate.height}`);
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
/**
 * Compare two index-aligned frame sequences, report per-frame SSIM distribution
 * and pass/fail against `threshold` (default 0.95 — the canonical
 * remotion-to-hyperframes corpus value).
 */
function compareSequenceSsim(reference, candidate, threshold = 0.95) {
    if (reference.length !== candidate.length) {
        throw new Error(`parity-core: frame count mismatch ${reference.length} vs ${candidate.length}`);
    }
    const perFrame = [];
    for (let i = 0; i < reference.length; i++) {
        perFrame.push(ssim(reference[i], candidate[i]).mean);
    }
    const sorted = [...perFrame].sort((a, b) => a - b);
    const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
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
//# sourceMappingURL=compare.js.map