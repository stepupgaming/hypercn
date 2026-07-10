/**
 * Color parsing and interpolation, matching Remotion's `interpolateColor`
 * (default sRGB space; linear-space option available). Exact ports must use
 * the same color space the upstream component used, so both are provided.
 */
export type RGBA = [number, number, number, number];
export declare function parseColor(input: string): RGBA;
export type ColorSpace = "srgb" | "linear";
/**
 * Interpolate between two color strings. Returns an `rgba(...)` string.
 */
export declare function interpolateColor(from: string, to: string, progress: number, space?: ColorSpace): string;
//# sourceMappingURL=color.d.ts.map