/**
 * Easing functions and cubic-bezier solver, faithful to Remotion's `Easing`
 * namespace. The cubic-bezier solver is Newton-Raphson + bisection, the same
 * approach browsers use for CSS `cubic-bezier()`, which is what exact ports
 * require for identical easing progression.
 */
export type EasingFunction = (input: number) => number;
/**
 * Build a cubic-bezier easing identical to CSS `cubic-bezier(x1,y1,x2,y2)`.
 * Control points x1,x2 are clamped to [0,1] by the CSS spec.
 */
export declare function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFunction;
export declare const Easing: {
    linear: (t: number) => number;
    ease: EasingFunction;
    in: EasingFunction;
    out: EasingFunction;
    "in-out": EasingFunction;
    inQuad: (t: number) => number;
    outQuad: (t: number) => number;
    inOutQuad: (t: number) => number;
    inCubic: (t: number) => number;
    outCubic: (t: number) => number;
    inOutCubic: (t: number) => number;
    inBack: (t: number) => number;
    outBack: (t: number) => number;
    inOutBack: (t: number) => number;
};
export type EasingName = keyof typeof Easing;
//# sourceMappingURL=easing.d.ts.map