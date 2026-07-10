"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_1 = require("./index");
(0, vitest_1.describe)("interpolate", () => {
    (0, vitest_1.it)("maps linearly across a single interval (clamped by default)", () => {
        (0, vitest_1.expect)((0, index_1.interpolate)(0, [0, 10], [0, 100])).toBe(0);
        (0, vitest_1.expect)((0, index_1.interpolate)(5, [0, 10], [0, 100])).toBe(50);
        (0, vitest_1.expect)((0, index_1.interpolate)(10, [0, 10], [0, 100])).toBe(100);
    });
    (0, vitest_1.it)("clamps input outside the range by default", () => {
        (0, vitest_1.expect)((0, index_1.interpolate)(-5, [0, 10], [0, 100])).toBe(0);
        (0, vitest_1.expect)((0, index_1.interpolate)(20, [0, 10], [0, 100])).toBe(100);
    });
    (0, vitest_1.it)("supports identity extrapolation", () => {
        (0, vitest_1.expect)((0, index_1.interpolate)(20, [0, 10], [0, 100], { extrapolateRight: "identity" })).toBe(20);
        (0, vitest_1.expect)((0, index_1.interpolate)(-5, [0, 10], [0, 100], { extrapolateLeft: "identity" })).toBe(-5);
    });
    (0, vitest_1.it)("supports extend (unclamped) extrapolation", () => {
        (0, vitest_1.expect)((0, index_1.interpolate)(20, [0, 10], [0, 100], { extrapolateRight: "extend" })).toBe(200);
    });
    (0, vitest_1.it)("applies easing to the normalized progress", () => {
        const v = (0, index_1.interpolate)(0.5, [0, 1], [0, 1], { easing: index_1.Easing.inOutQuad });
        (0, vitest_1.expect)(v).toBeCloseTo(0.5, 6);
    });
    (0, vitest_1.it)("supports non-monotonic zig-zag input ranges", () => {
        const v = (0, index_1.interpolate)(0.5, [0, 1, 0], [0, 100, 0]);
        (0, vitest_1.expect)(v).toBeCloseTo(50, 6);
    });
    (0, vitest_1.it)("supports multi-point ranges", () => {
        (0, vitest_1.expect)((0, index_1.interpolate)(5, [0, 5, 10], [0, 50, 100])).toBe(50);
        (0, vitest_1.expect)((0, index_1.interpolate)(7.5, [0, 5, 10], [0, 50, 100])).toBeCloseTo(75, 6);
    });
    (0, vitest_1.it)("throws on mismatched range lengths", () => {
        (0, vitest_1.expect)(() => (0, index_1.interpolate)(1, [0, 10], [0])).toThrow();
    });
    (0, vitest_1.it)("handles negative frames", () => {
        (0, vitest_1.expect)((0, index_1.interpolate)(-1, [-5, 0], [-100, 0])).toBe(-100);
    });
});
(0, vitest_1.describe)("Easing / cubicBezier", () => {
    (0, vitest_1.it)("linear is identity", () => {
        (0, vitest_1.expect)(index_1.Easing.linear(0.3)).toBe(0.3);
    });
    (0, vitest_1.it)("cubicBezier hits endpoints exactly", () => {
        const ease = (0, index_1.cubicBezier)(0.25, 0.1, 0.25, 1);
        (0, vitest_1.expect)(ease(0)).toBe(0);
        (0, vitest_1.expect)(ease(1)).toBe(1);
    });
    (0, vitest_1.it)("cubicBezier is symmetric mid for the standard ease curve", () => {
        const ease = (0, index_1.cubicBezier)(0.25, 0.1, 0.25, 1);
        (0, vitest_1.expect)(ease(0.5)).toBeCloseTo(0.5, 2);
    });
    (0, vitest_1.it)("back easing overshoots past 1", () => {
        (0, vitest_1.expect)(index_1.Easing.outBack(0.8)).toBeGreaterThan(1);
        (0, vitest_1.expect)(index_1.Easing.outBack(1)).toBeCloseTo(1, 6);
    });
    (0, vitest_1.it)("in/out cubic endpoints are exact", () => {
        (0, vitest_1.expect)(index_1.Easing.inCubic(0)).toBe(0);
        (0, vitest_1.expect)(index_1.Easing.inCubic(1)).toBe(1);
        (0, vitest_1.expect)(index_1.Easing.outCubic(0)).toBe(0);
        (0, vitest_1.expect)(index_1.Easing.outCubic(1)).toBe(1);
    });
});
(0, vitest_1.describe)("spring", () => {
    const fps = 30;
    (0, vitest_1.it)("returns `from` before delay and settles to `to` after duration", () => {
        const s = (0, index_1.spring)({ fps, frame: 0, from: 0, to: 100, durationInFrames: 30 });
        (0, vitest_1.expect)(s).toBe(0);
        const settled = (0, index_1.spring)({ fps, frame: 60, from: 0, to: 100, durationInFrames: 30 });
        (0, vitest_1.expect)(settled).toBeCloseTo(100, 3);
    });
    (0, vitest_1.it)("is deterministic across calls (no hidden randomness)", () => {
        const a = (0, index_1.spring)({ fps, frame: 12, from: 0, to: 1, stiffness: 120, damping: 12 });
        const b = (0, index_1.spring)({ fps, frame: 12, from: 0, to: 1, stiffness: 120, damping: 12 });
        (0, vitest_1.expect)(a).toBe(b);
    });
    (0, vitest_1.it)("overshoots when underdamped (bouncy)", () => {
        const a = (0, index_1.spring)({ fps, frame: 10, from: 0, to: 100, stiffness: 200, damping: 8, durationInFrames: 45 });
        (0, vitest_1.expect)(a).toBeGreaterThan(100);
    });
    (0, vitest_1.it)("matches at frame 0 regardless of config", () => {
        (0, vitest_1.expect)((0, index_1.spring)({ fps, frame: 0, from: 50, to: 200, stiffness: 100, damping: 10 })).toBe(50);
    });
    (0, vitest_1.it)("produces a monotonic-approaching sequence for overdamped config", () => {
        let prev = -Infinity;
        for (let f = 0; f <= 60; f++) {
            const v = (0, index_1.spring)({ fps, frame: f, from: 0, to: 10, stiffness: 80, damping: 20 });
            (0, vitest_1.expect)(v).toBeGreaterThanOrEqual(prev - 1e-6);
            prev = v;
        }
    });
});
(0, vitest_1.describe)("color", () => {
    (0, vitest_1.it)("parses hex shorthand and long form with alpha", () => {
        (0, vitest_1.expect)((0, index_1.parseColor)("#fff")).toEqual([255, 255, 255, 1]);
        (0, vitest_1.expect)((0, index_1.parseColor)("#ff0000")).toEqual([255, 0, 0, 1]);
        (0, vitest_1.expect)((0, index_1.parseColor)("#ff000080")).toEqual([255, 0, 0, 128 / 255]);
    });
    (0, vitest_1.it)("parses rgb/rgba strings", () => {
        (0, vitest_1.expect)((0, index_1.parseColor)("rgb(10, 20, 30)")).toEqual([10, 20, 30, 1]);
        (0, vitest_1.expect)((0, index_1.parseColor)("rgba(10, 20, 30, 0.5)")).toEqual([10, 20, 30, 0.5]);
    });
    (0, vitest_1.it)("interpolates to endpoints exactly at 0 and 1", () => {
        (0, vitest_1.expect)((0, index_1.interpolateColor)("#000000", "#ffffff", 0)).toBe("rgba(0, 0, 0, 1.000)");
        (0, vitest_1.expect)((0, index_1.interpolateColor)("#000000", "#ffffff", 1)).toBe("rgba(255, 255, 255, 1.000)");
    });
    (0, vitest_1.it)("interpolates midpoint in srgb space", () => {
        const mid = (0, index_1.interpolateColor)("#000000", "#ffffff", 0.5);
        (0, vitest_1.expect)(mid).toBe("rgba(128, 128, 128, 1.000)");
    });
});
(0, vitest_1.describe)("seeded random", () => {
    (0, vitest_1.it)("is deterministic for the same seed", () => {
        (0, vitest_1.expect)((0, index_1.random)("gemmy")).toBe((0, index_1.random)("gemmy"));
    });
    (0, vitest_1.it)("differs across seeds", () => {
        (0, vitest_1.expect)((0, index_1.random)("a")).not.toBe((0, index_1.random)("b"));
    });
    (0, vitest_1.it)("stream is reproducible from a SeededRandom instance", () => {
        const r1 = new index_1.SeededRandom(42);
        const r2 = new index_1.SeededRandom(42);
        for (let i = 0; i < 5; i++)
            (0, vitest_1.expect)(r1.nextFloat()).toBe(r2.nextFloat());
    });
    (0, vitest_1.it)("produces values in [0,1)", () => {
        const r = new index_1.SeededRandom("seed");
        for (let i = 0; i < 100; i++) {
            const v = r.nextFloat();
            (0, vitest_1.expect)(v).toBeGreaterThanOrEqual(0);
            (0, vitest_1.expect)(v).toBeLessThan(1);
        }
    });
});
//# sourceMappingURL=interpolate.test.js.map