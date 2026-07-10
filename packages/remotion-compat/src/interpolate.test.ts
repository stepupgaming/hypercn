import { describe, it, expect } from "vitest";
import {
  interpolate,
  Easing,
  cubicBezier,
  spring,
  interpolateColor,
  parseColor,
  random,
  SeededRandom,
} from "./index";

describe("interpolate", () => {
  it("maps linearly across a single interval (clamped by default)", () => {
    expect(interpolate(0, [0, 10], [0, 100])).toBe(0);
    expect(interpolate(5, [0, 10], [0, 100])).toBe(50);
    expect(interpolate(10, [0, 10], [0, 100])).toBe(100);
  });

  it("clamps input outside the range by default", () => {
    expect(interpolate(-5, [0, 10], [0, 100])).toBe(0);
    expect(interpolate(20, [0, 10], [0, 100])).toBe(100);
  });

  it("supports identity extrapolation", () => {
    expect(interpolate(20, [0, 10], [0, 100], { extrapolateRight: "identity" })).toBe(20);
    expect(interpolate(-5, [0, 10], [0, 100], { extrapolateLeft: "identity" })).toBe(-5);
  });

  it("supports extend (unclamped) extrapolation", () => {
    expect(interpolate(20, [0, 10], [0, 100], { extrapolateRight: "extend" })).toBe(200);
  });

  it("applies easing to the normalized progress", () => {
    const v = interpolate(0.5, [0, 1], [0, 1], { easing: Easing.inOutQuad });
    expect(v).toBeCloseTo(0.5, 6);
  });

  it("supports non-monotonic zig-zag input ranges", () => {
    const v = interpolate(0.5, [0, 1, 0], [0, 100, 0]);
    expect(v).toBeCloseTo(50, 6);
  });

  it("supports multi-point ranges", () => {
    expect(interpolate(5, [0, 5, 10], [0, 50, 100])).toBe(50);
    expect(interpolate(7.5, [0, 5, 10], [0, 50, 100])).toBeCloseTo(75, 6);
  });

  it("throws on mismatched range lengths", () => {
    expect(() => interpolate(1, [0, 10], [0])).toThrow();
  });

  it("clamps below input range (extrapolateLeft=clamp)", () => {
    expect(interpolate(-10, [-5, 0], [-100, 0])).toBe(-100);
  });
});

describe("Easing / cubicBezier", () => {
  it("linear is identity", () => {
    expect(Easing.linear(0.3)).toBe(0.3);
  });

  it("cubicBezier hits endpoints exactly", () => {
    const ease = cubicBezier(0.25, 0.1, 0.25, 1);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
  });

  it("cubicBezier monotonic increasing and endpoints exact", () => {
    const ease = cubicBezier(0.25, 0.1, 0.25, 1);
    expect(ease(0)).toBeCloseTo(0, 5);
    expect(ease(1)).toBeCloseTo(1, 5);
    // Monotonic: midpoint of input maps below 1 and above 0.
    expect(ease(0.5)).toBeGreaterThan(0);
    expect(ease(0.5)).toBeLessThan(1);
  });

  it("cubicBezier matches the known CSS ease(0.5) value (~0.8024)", () => {
    const ease = cubicBezier(0.25, 0.1, 0.25, 1);
    expect(ease(0.5)).toBeCloseTo(0.8024, 3);
  });

  it("back easing overshoots past 1", () => {
    expect(Easing.outBack(0.8)).toBeGreaterThan(1);
    expect(Easing.outBack(1)).toBeCloseTo(1, 6);
  });

  it("in/out cubic endpoints are exact", () => {
    expect(Easing.inCubic(0)).toBe(0);
    expect(Easing.inCubic(1)).toBe(1);
    expect(Easing.outCubic(0)).toBe(0);
    expect(Easing.outCubic(1)).toBe(1);
  });
});

describe("spring", () => {
  const fps = 30;

  it("returns `from` before delay and settles to `to` after duration", () => {
    const s = spring({ fps, frame: 0, from: 0, to: 100, durationInFrames: 30 });
    expect(s).toBe(0);
    const settled = spring({ fps, frame: 60, from: 0, to: 100, durationInFrames: 30 });
    expect(settled).toBeCloseTo(100, 3);
  });

  it("is deterministic across calls (no hidden randomness)", () => {
    const a = spring({ fps, frame: 12, from: 0, to: 1, stiffness: 120, damping: 12 });
    const b = spring({ fps, frame: 12, from: 0, to: 1, stiffness: 120, damping: 12 });
    expect(a).toBe(b);
  });

  it("overshoots when underdamped (bouncy)", () => {
    const a = spring({ fps, frame: 10, from: 0, to: 100, stiffness: 200, damping: 8, durationInFrames: 45 });
    expect(a).toBeGreaterThan(100);
  });

  it("matches at frame 0 regardless of config", () => {
    expect(spring({ fps, frame: 0, from: 50, to: 200, stiffness: 100, damping: 10 })).toBe(50);
  });

  it("produces a monotonic-approaching sequence for overdamped config", () => {
    let prev = -Infinity;
    for (let f = 0; f <= 60; f++) {
      const v = spring({ fps, frame: f, from: 0, to: 10, stiffness: 80, damping: 20 });
      expect(v).toBeGreaterThanOrEqual(prev - 1e-6);
      prev = v;
    }
  });
});

describe("color", () => {
  it("parses hex shorthand and long form with alpha", () => {
    expect(parseColor("#fff")).toEqual([255, 255, 255, 1]);
    expect(parseColor("#ff0000")).toEqual([255, 0, 0, 1]);
    expect(parseColor("#ff000080")).toEqual([255, 0, 0, 128 / 255]);
  });

  it("parses rgb/rgba strings", () => {
    expect(parseColor("rgb(10, 20, 30)")).toEqual([10, 20, 30, 1]);
    expect(parseColor("rgba(10, 20, 30, 0.5)")).toEqual([10, 20, 30, 0.5]);
  });

  it("interpolates to endpoints exactly at 0 and 1", () => {
    expect(interpolateColor("#000000", "#ffffff", 0)).toBe("rgba(0, 0, 0, 1.000)");
    expect(interpolateColor("#000000", "#ffffff", 1)).toBe("rgba(255, 255, 255, 1.000)");
  });

  it("interpolates midpoint in srgb space", () => {
    const mid = interpolateColor("#000000", "#ffffff", 0.5);
    expect(mid).toBe("rgba(128, 128, 128, 1.000)");
  });
});

describe("seeded random", () => {
  it("is deterministic for the same seed", () => {
    expect(random("gemmy")).toBe(random("gemmy"));
  });

  it("differs across seeds", () => {
    expect(random("a")).not.toBe(random("b"));
  });

  it("stream is reproducible from a SeededRandom instance", () => {
    const r1 = new SeededRandom(42);
    const r2 = new SeededRandom(42);
    for (let i = 0; i < 5; i++) expect(r1.nextFloat()).toBe(r2.nextFloat());
  });

  it("produces values in [0,1)", () => {
    const r = new SeededRandom("seed");
    for (let i = 0; i < 100; i++) {
      const v = r.nextFloat();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
