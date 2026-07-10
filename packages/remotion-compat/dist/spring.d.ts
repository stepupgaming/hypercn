/**
 * Faithful port of Remotion's `spring()` animation function.
 *
 * Remotion's spring is a time-domain damped harmonic oscillator (the same
 * physics react-spring uses). Given an initial position `from`, target `to`,
 * stiffness, damping, mass, and optional initial velocity, it returns the
 * interpolated value at `frame`.
 *
 * When `durationInFrames` is supplied the spring is configured to settle at
 * that frame (Remotion's "fit to duration" behavior): the damping constant is
 * solved so the envelope decays to ~0.1% at `durationInFrames`, then the free
 * oscillator is evaluated at the real frame time. No time remapping is applied,
 * so overshoot is preserved exactly.
 */
export interface SpringConfig {
    damping?: number;
    mass?: number;
    stiffness?: number;
    overshootClamping?: boolean;
    restSpeed?: number;
    restDelta?: number;
    delay?: number;
}
export interface SpringOptions extends SpringConfig {
    fps: number;
    frame: number;
    from?: number;
    to?: number;
    durationInFrames?: number;
}
export declare function spring(options: SpringOptions): number;
//# sourceMappingURL=spring.d.ts.map