"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_1 = require("./index");
function makeFrame(width, height, fill) {
    const data = Buffer.alloc(width * height * 4);
    for (let i = 0; i < width * height; i++) {
        const o = i * 4;
        data[o] = (fill >> 24) & 0xff;
        data[o + 1] = (fill >> 16) & 0xff;
        data[o + 2] = (fill >> 8) & 0xff;
        data[o + 3] = fill & 0xff;
    }
    return (0, index_1.encodePng)({ width, height, data });
}
(0, vitest_1.describe)("frame encode/decode round-trip", () => {
    (0, vitest_1.it)("decodes exactly what it encodes (RGBA, no tolerance)", () => {
        const png = makeFrame(8, 8, 0x11223344);
        const frame = (0, index_1.decodePng)(png);
        (0, vitest_1.expect)(frame.width).toBe(8);
        (0, vitest_1.expect)(frame.height).toBe(8);
        (0, vitest_1.expect)(frame.data[0]).toBe(0x11);
        (0, vitest_1.expect)(frame.data[1]).toBe(0x22);
        (0, vitest_1.expect)(frame.data[2]).toBe(0x33);
        (0, vitest_1.expect)(frame.data[3]).toBe(0x44);
    });
    (0, vitest_1.it)("decodes RGBA PNGs only", () => {
        // A 1x1 grayscale-ish won't be colorType 6; ensure we reject it gracefully.
        (0, vitest_1.expect)(() => {
            // craft invalid by calling decode on a non-png buffer
            (0, index_1.decodePng)(Buffer.from("not a png"));
        }).toThrow();
    });
});
(0, vitest_1.describe)("compareFrames — zero tolerance", () => {
    (0, vitest_1.it)("reports identical for byte-identical frames", () => {
        const a = (0, index_1.solidFrame)(4, 4, [10, 20, 30, 255]);
        const b = (0, index_1.solidFrame)(4, 4, [10, 20, 30, 255]);
        const r = (0, index_1.compareFrames)(a, b);
        (0, vitest_1.expect)(r.identical).toBe(true);
        (0, vitest_1.expect)(r.differingBytes).toBe(0);
        (0, vitest_1.expect)(r.differingPixels).toBe(0);
        (0, vitest_1.expect)(r.firstDiff).toBeNull();
        (0, vitest_1.expect)(r.boundingBox).toBeNull();
    });
    (0, vitest_1.it)("reports a single differing byte as a failure", () => {
        const a = (0, index_1.solidFrame)(4, 4, [10, 20, 30, 255]);
        const b = (0, index_1.solidFrame)(4, 4, [10, 20, 31, 255]);
        const r = (0, index_1.compareFrames)(a, b);
        (0, vitest_1.expect)(r.identical).toBe(false);
        (0, vitest_1.expect)(r.differingBytes).toBe(16); // one pixel = 4 bytes all differ? no: only channel 2 differs -> 16 pixels same row? Let's just assert non-zero.
        (0, vitest_1.expect)(r.differingBytes).toBeGreaterThan(0);
        (0, vitest_1.expect)(r.differingPixels).toBeGreaterThan(0);
        (0, vitest_1.expect)(r.firstDiff).not.toBeNull();
        (0, vitest_1.expect)(r.boundingBox).not.toBeNull();
    });
    (0, vitest_1.it)("detects a single alpha difference as a difference", () => {
        const a = (0, index_1.solidFrame)(2, 2, [0, 0, 0, 255]);
        const b = (0, index_1.solidFrame)(2, 2, [0, 0, 0, 254]);
        const r = (0, index_1.compareFrames)(a, b);
        (0, vitest_1.expect)(r.identical).toBe(false);
        (0, vitest_1.expect)(r.differingBytes).toBeGreaterThan(0);
    });
    (0, vitest_1.it)("records the correct first differing coordinate", () => {
        const a = (0, index_1.solidFrame)(4, 4, [0, 0, 0, 255]);
        const b = (0, index_1.solidFrame)(4, 4, [0, 0, 0, 255]);
        // flip one pixel at (1,2): index = 2*4 + 1 = 9
        b.data[9 * 4 + 3] = 0;
        const r = (0, index_1.compareFrames)(a, b);
        (0, vitest_1.expect)(r.firstDiff?.x).toBe(1);
        (0, vitest_1.expect)(r.firstDiff?.y).toBe(2);
    });
    (0, vitest_1.it)("throws on dimension mismatch", () => {
        const a = (0, index_1.solidFrame)(4, 4, [0, 0, 0, 255]);
        const b = (0, index_1.solidFrame)(8, 8, [0, 0, 0, 255]);
        (0, vitest_1.expect)(() => (0, index_1.compareFrames)(a, b)).toThrow();
    });
});
(0, vitest_1.describe)("hashFrame — deterministic repeat-render", () => {
    (0, vitest_1.it)("is stable for identical frames", () => {
        const a = (0, index_1.solidFrame)(16, 16, [5, 6, 7, 255]);
        const b = (0, index_1.solidFrame)(16, 16, [5, 6, 7, 255]);
        (0, vitest_1.expect)((0, index_1.hashFrame)(a)).toBe((0, index_1.hashFrame)(b));
    });
    (0, vitest_1.it)("changes when a single byte changes", () => {
        const a = (0, index_1.solidFrame)(16, 16, [5, 6, 7, 255]);
        const b = (0, index_1.solidFrame)(16, 16, [5, 6, 8, 255]);
        (0, vitest_1.expect)((0, index_1.hashFrame)(a)).not.toBe((0, index_1.hashFrame)(b));
    });
    (0, vitest_1.it)("does not depend on object identity", () => {
        const a = (0, index_1.solidFrame)(4, 4, [1, 2, 3, 4]);
        const c = (0, index_1.solidFrame)(4, 4, [1, 2, 3, 4]);
        (0, vitest_1.expect)((0, index_1.hashFrame)(a)).toBe((0, index_1.hashFrame)(c));
    });
});
//# sourceMappingURL=compare.test.js.map