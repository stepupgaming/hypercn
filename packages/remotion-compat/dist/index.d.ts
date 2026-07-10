export * from "./interpolate";
export * from "./easing";
export * from "./spring";
export * from "./color";
export * from "./random";
/**
 * Pinned upstream source-version compatibility record (PRD §17.1).
 *
 * Exact ports must declare which Remotion version + Remocn commit their
 * behavior reproduces. The compat package itself is versioned independently;
 * this constant is the default upstream pin the function implementations
 * currently match. A port may override per-component via its motion-contract.
 */
export declare const COMPAT_TARGET: {
    /** Remotion version whose animation semantics these functions reproduce. */
    readonly remotion: "4.0.0";
    /** HyperFrames Motion Kit compat package version. */
    readonly compat: string;
    /**
     * Per-function notes. Exact ports should assert these semantics in their
     * function-level compatibility tests (PRD §17.2) before any visual test.
     */
    readonly functions: readonly ["interpolate", "Easing.cubicBezier", "Easing.outBack", "spring(damped-harmonic-oscillator)", "interpolateColor(srgb|linear)", "random(seeded-mulberry32)"];
};
export type CompatTarget = typeof COMPAT_TARGET;
//# sourceMappingURL=index.d.ts.map