/**
 * Easing functions and cubic-bezier solver, faithful to Remotion's `Easing`
 * namespace. The cubic-bezier solver is Newton-Raphson + bisection, the same
 * approach browsers use for CSS `cubic-bezier()`, which is what exact ports
 * require for identical easing progression.
 */

export type EasingFunction = (input: number) => number;

function bezierComponent(t: number, a: number, b: number, c: number): number {
  // Cubic Bézier with endpoints P0=0 and P3=1, interior control points (a, b, c).
  // Standard form: 3(1-t)^2 t a + 3(1-t) t^2 b + t^3 c. Expanded in powers of t:
  //   c t^3 + (3b - 3c) t^2 + (3a - 6b + 3c) t + 0
  const mt = 1 - t;
  return 3 * mt * mt * t * a + 3 * mt * t * t * b + t * t * t * c;
}

/**
 * Build a cubic-bezier easing identical to CSS `cubic-bezier(x1,y1,x2,y2)`.
 * Control points x1,x2 are clamped to [0,1] by the CSS spec.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFunction {
  // CSS clamps the x control points to [0,1]; y control points are free.
  const cx1 = Math.min(1, Math.max(0, x1));
  const cx2 = Math.min(1, Math.max(0, x2));

  // X(t) uses the *x* control points; solving X(t)=x gives the parameter t.
  // Y(t) then uses the *y* control points to map t -> eased value.
  const sampleX = (t: number) => bezierComponent(t, cx1, cx2, 1);
  const sampleY = (t: number) => bezierComponent(t, y1, y2, 1);

  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;

    // Invert X(t) = x. sampleX(t) is monotonic increasing in t for valid
    // control points (cx1, cx2 clamped to [0,1]), so bisection is guaranteed to
    // converge and cannot diverge the way Newton-Raphson can.
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 40; i++) {
      const xEst = sampleX(t) - x;
      if (Math.abs(xEst) < 1e-9) break;
      if (xEst > 0) hi = t;
      else lo = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
}

export const Easing = {
  linear: (t: number) => t,
  ease: cubicBezier(0.25, 0.1, 0.25, 1),
  "in": cubicBezier(0.42, 0, 1, 1) as EasingFunction,
  out: cubicBezier(0, 0, 0.58, 1),
  "in-out": cubicBezier(0.42, 0, 0.58, 1),
  // Overshooting easings (Remotion Easing names).
  inQuad: (t: number) => t * t,
  outQuad: (t: number) => t * (2 - t),
  inOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  inCubic: (t: number) => t * t * t,
  outCubic: (t: number) => {
    const f = t - 1;
    return f * f * f + 1;
  },
  inOutCubic: (t: number) =>
    t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  // Back easings (overshoot) computed from a fixed overshoot constant.
  inBack: (t: number) => {
    const s = 1.70158;
    return t * t * ((s + 1) * t - s);
  },
  outBack: (t: number) => {
    const s = 1.70158;
    const f = t - 1;
    return f * f * ((s + 1) * f + s) + 1;
  },
  inOutBack: (t: number) => {
    const s = 1.70158 * 1.525;
    if (t < 0.5) {
      const f = t * 2;
      return (f * f * ((s + 1) * f - s)) / 2;
    }
    const f = t * 2 - 2;
    return (f * f * ((s + 1) * f + s) + 2) / 2;
  },
};

export type EasingName = keyof typeof Easing;
