/**
 * Frame-to-time conversion and frame-domain helpers.
 *
 * These mirror Remotion's `useCurrentFrame` / `useVideoConfig` contract:
 * `frame` is an integer-or-fractional frame index and `fps` defines the
 * number of frames per second. Animation functions in this package always
 * take a `frame` number (not wall-clock time) so renders are deterministic.
 */
export type ExtrapolateType = "extend" | "clamp" | "identity";
export interface InterpolateOptions {
    extrapolateLeft?: ExtrapolateType;
    extrapolateRight?: ExtrapolateType;
    easing?: (input: number) => number;
}
/**
 * Find the two bracketing indices of `inputRange` that contain `input`.
 * Supports monotonic *and* non-monotonic (zig-zag) ranges, matching Remotion.
 */
export declare function findRange(input: number, inputRange: readonly number[]): [number, number] | null;
/**
 * Faithful port of Remotion's `interpolate`.
 *
 * @see https://www.remotion.dev/docs/interpolate
 */
export declare function interpolate(input: number, inputRange: readonly number[], outputRange: readonly number[], options?: InterpolateOptions): number;
//# sourceMappingURL=interpolate.d.ts.map