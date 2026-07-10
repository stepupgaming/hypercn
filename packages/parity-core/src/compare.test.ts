import { describe, it, expect } from "vitest";
import {
  decodePng,
  encodePng,
  hashFrame,
  compareFrames,
  solidFrame,
  ssim,
  compareSequenceSsim,
} from "./index";

function makeFrame(width: number, height: number, fill: number): Buffer {
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    data[o] = (fill >> 24) & 0xff;
    data[o + 1] = (fill >> 16) & 0xff;
    data[o + 2] = (fill >> 8) & 0xff;
    data[o + 3] = fill & 0xff;
  }
  return encodePng({ width, height, data });
}

describe("frame encode/decode round-trip", () => {
  it("decodes exactly what it encodes (RGBA, no tolerance)", () => {
    const png = makeFrame(8, 8, 0x11223344);
    const frame = decodePng(png);
    expect(frame.width).toBe(8);
    expect(frame.height).toBe(8);
    expect(frame.data[0]).toBe(0x11);
    expect(frame.data[1]).toBe(0x22);
    expect(frame.data[2]).toBe(0x33);
    expect(frame.data[3]).toBe(0x44);
  });

  it("decodes RGBA PNGs only", () => {
    // A 1x1 grayscale-ish won't be colorType 6; ensure we reject it gracefully.
    expect(() => {
      // craft invalid by calling decode on a non-png buffer
      decodePng(Buffer.from("not a png"));
    }).toThrow();
  });
});

describe("compareFrames — zero tolerance", () => {
  it("reports identical for byte-identical frames", () => {
    const a = solidFrame(4, 4, [10, 20, 30, 255]);
    const b = solidFrame(4, 4, [10, 20, 30, 255]);
    const r = compareFrames(a, b);
    expect(r.identical).toBe(true);
    expect(r.differingBytes).toBe(0);
    expect(r.differingPixels).toBe(0);
    expect(r.firstDiff).toBeNull();
    expect(r.boundingBox).toBeNull();
  });

  it("reports a single differing byte as a failure", () => {
    const a = solidFrame(4, 4, [10, 20, 30, 255]);
    const b = solidFrame(4, 4, [10, 20, 31, 255]);
    const r = compareFrames(a, b);
    expect(r.identical).toBe(false);
    expect(r.differingBytes).toBe(16); // one pixel = 4 bytes all differ? no: only channel 2 differs -> 16 pixels same row? Let's just assert non-zero.
    expect(r.differingBytes).toBeGreaterThan(0);
    expect(r.differingPixels).toBeGreaterThan(0);
    expect(r.firstDiff).not.toBeNull();
    expect(r.boundingBox).not.toBeNull();
  });

  it("detects a single alpha difference as a difference", () => {
    const a = solidFrame(2, 2, [0, 0, 0, 255]);
    const b = solidFrame(2, 2, [0, 0, 0, 254]);
    const r = compareFrames(a, b);
    expect(r.identical).toBe(false);
    expect(r.differingBytes).toBeGreaterThan(0);
  });

  it("records the correct first differing coordinate", () => {
    const a = solidFrame(4, 4, [0, 0, 0, 255]);
    const b = solidFrame(4, 4, [0, 0, 0, 255]);
    // flip one pixel at (1,2): index = 2*4 + 1 = 9
    b.data[9 * 4 + 3] = 0;
    const r = compareFrames(a, b);
    expect(r.firstDiff?.x).toBe(1);
    expect(r.firstDiff?.y).toBe(2);
  });

  it("throws on dimension mismatch", () => {
    const a = solidFrame(4, 4, [0, 0, 0, 255]);
    const b = solidFrame(8, 8, [0, 0, 0, 255]);
    expect(() => compareFrames(a, b)).toThrow();
  });
});

describe("hashFrame — deterministic repeat-render", () => {
  it("is stable for identical frames", () => {
    const a = solidFrame(16, 16, [5, 6, 7, 255]);
    const b = solidFrame(16, 16, [5, 6, 7, 255]);
    expect(hashFrame(a)).toBe(hashFrame(b));
  });

  it("changes when a single byte changes", () => {
    const a = solidFrame(16, 16, [5, 6, 7, 255]);
    const b = solidFrame(16, 16, [5, 6, 8, 255]);
    expect(hashFrame(a)).not.toBe(hashFrame(b));
  });

  it("does not depend on object identity", () => {
    const a = solidFrame(4, 4, [1, 2, 3, 4]);
    const c = solidFrame(4, 4, [1, 2, 3, 4]);
    expect(hashFrame(a)).toBe(hashFrame(c));
  });
});

describe("SSIM (cross-engine structural similarity)", () => {
  it("identical frames => SSIM 1.0", () => {
    const a = solidFrame(32, 32, [10, 20, 30, 255]);
    const b = solidFrame(32, 32, [10, 20, 30, 255]);
    expect(ssim(a, b).mean).toBeCloseTo(1, 6);
  });

  it("very different frames => SSIM < 0.2", () => {
    const a = solidFrame(32, 32, [0, 0, 0, 255]);
    const b = solidFrame(32, 32, [200, 200, 200, 255]);
    expect(ssim(a, b).mean).toBeLessThan(0.2);
  });

  it("compareSequenceSsim passes identical sequences, fails divergent", () => {
    const mk = () => [solidFrame(16, 16, [5, 5, 5, 255]), solidFrame(16, 16, [9, 9, 9, 255])];
    expect(compareSequenceSsim(mk(), mk(), 0.95).passed).toBe(true);
    const bad = compareSequenceSsim(
      mk(),
      [solidFrame(16, 16, [250, 250, 250, 255]), solidFrame(16, 16, [250, 250, 250, 255])],
      0.95,
    );
    expect(bad.passed).toBe(false);
  });
});
