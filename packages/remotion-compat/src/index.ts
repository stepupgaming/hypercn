export * from "./interpolate";
export * from "./easing";
export * from "./spring";
export * from "./color";
export * from "./random";

const pkg = require("../package.json") as { version: string };

/**
 * Pinned upstream source-version compatibility record (PRD §17.1).
 *
 * Exact ports must declare which Remotion version + Remocn commit their
 * behavior reproduces. The compat package itself is versioned independently;
 * this constant is the default upstream pin the function implementations
 * currently match. A port may override per-component via its motion-contract.
 */
export const COMPAT_TARGET = {
  /** Remotion version whose animation semantics these functions reproduce. */
  remotion: "4.0.0",
  /** HyperFrames Motion Kit compat package version. */
  compat: pkg.version,
  /**
   * Per-function notes. Exact ports should assert these semantics in their
   * function-level compatibility tests (PRD §17.2) before any visual test.
   */
  functions: [
    "interpolate",
    "Easing.cubicBezier",
    "Easing.outBack",
    "spring(damped-harmonic-oscillator)",
    "interpolateColor(srgb|linear)",
    "random(seeded-mulberry32)",
  ],
} as const;

export type CompatTarget = typeof COMPAT_TARGET;

