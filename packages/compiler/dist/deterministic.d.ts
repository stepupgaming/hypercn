/**
 * Deterministic output helpers (PRD §16.3 / §16.4).
 *
 * All generated identifiers, ordering, and floating-point serialization must be
 * stable across runs so the compiler produces byte-identical source files given
 * the same spec + lockfile + compiler version. No `Math.random()` in output
 * generation.
 */
/** Stable string hash (FNV-1a) for deterministic ID derivation. */
export declare function stableHash(input: string): string;
/**
 * Deterministic identifier for a scene/element. Derived from a fixed seed
 * (project + scene id + key) so recompiles produce identical names.
 */
export declare function deriveId(spec: {
    video: {
        id: string;
    };
}, sceneId: string, key: string): string;
/** Stable floating-point serialization: consistent number of decimals, no sci notation. */
export declare function fmt(n: number, decimals?: number): string;
/** Deterministic CSS color string from hex (no OS-dependent formatting). */
export declare function cssColor(hex: string): string;
/** Seconds string -> frames (deterministic, rounded). */
export declare function durationToFrames(seconds: number, fps: number): number;
/** Stable JSON serialization with sorted keys (deterministic regardless of insertion order). */
export declare function stableJson(value: unknown): string;
//# sourceMappingURL=deterministic.d.ts.map