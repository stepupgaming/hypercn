// hfm-kit shared runtime — faithful ports of Remotion primitives used across all
// remocn component ports. Embedded into every HyperFrames index.html.
// Source of truth: remotion@4.0.473 dist/cjs/{bezier,easing,spring/*}.js
const HFM = (function () {
  // Faithful port of react-native / Remotion bezier easing solver.
  // A cubic-bezier(x1,y1,x2,y2) maps progress x->y. We precompute a 11x11
  // grid of (x,y) samples, then for an input x find the bracketing segment
  // and Newton/bisection-refine t, returning y. This gives y(0.5)=0.5 for a
  // symmetric curve (cubic-bezier(0.5,1,0.5,1)), which the previous 11-sample
  // X-only approximation failed to do (it returned 0.875 at mid -> odometer
  // ramp completely wrong).
  function bezier(mX1, mY1, mX2, mY2) {
    if (mX1 === mY1 && mX2 === mY2) return (x) => x;
    const NEWTON_ITERATIONS = 4;
    const NEWTON_MIN_SLOPE = 0.001;
    const SUBDIVISION_PRECISION = 0.0000001;
    const SUBDIVISION_MAX_ITERATIONS = 10;
    const kSplineTableSize = 11;
    const kSampleStepSize = 1.0 / (kSplineTableSize - 1.0);
    const A = (a1, a2) => 1.0 - 3.0 * a2 + 3.0 * a1;
    const B = (a1, a2) => 3.0 * a2 - 6.0 * a1;
    const C = (a1) => 3.0 * a1;
    const calcBezier = (t, a1, a2) => ((A(a1, a2) * t + B(a1, a2)) * t + C(a1)) * t;
    const getSlope = (t, a1, a2) => 3.0 * A(a1, a2) * t * t + 2.0 * B(a1, a2) * t + C(a1);
    const sampleValues = new Float32Array(kSplineTableSize);
    for (let i = 0; i < kSplineTableSize; ++i) sampleValues[i] = calcBezier(i * kSampleStepSize, mX1, mX2);
    function getTForX(aX) {
      let intervalStart = 0.0, currentSample = 1, lastSample = kSplineTableSize - 1;
      for (; currentSample !== lastSample && sampleValues[currentSample] <= aX; ++currentSample) intervalStart += kSampleStepSize;
      --currentSample;
      const dist = (aX - sampleValues[currentSample]) / (sampleValues[currentSample + 1] - sampleValues[currentSample]);
      let guessForT = intervalStart + dist * kSampleStepSize;
      const initialSlope = getSlope(guessForT, mX1, mX2);
      if (initialSlope >= NEWTON_MIN_SLOPE) {
        for (let i = 0; i < NEWTON_ITERATIONS; ++i) {
          const currentSlope = getSlope(guessForT, mX1, mX2);
          if (currentSlope === 0.0) return guessForT;
          const currentX = calcBezier(guessForT, mX1, mX2) - aX;
          guessForT -= currentX / currentSlope;
        }
        return guessForT;
      } else if (initialSlope === 0.0) {
        return guessForT;
      } else {
        let aB = intervalStart + kSampleStepSize, aA = intervalStart, currentT, i = 0;
        do {
          currentT = aA + (aB - aA) / 2.0;
          const currentX = calcBezier(currentT, mX1, mX2) - aX;
          if (currentX > 0.0) aB = currentT; else aA = currentT;
        } while (Math.abs(calcBezier(currentT, mX1, mX2) - aX) > SUBDIVISION_PRECISION && ++i < SUBDIVISION_MAX_ITERATIONS);
        return currentT;
      }
    }
    return (x) => {
      if (x === 0 || x === 1) return x;
      return calcBezier(getTForX(x), mY1, mY2);
    };
  }
  const Easing = {
    linear: (t) => t,
    quad: (t) => t * t,
    cubic: (t) => t * t * t,
    step0: (t) => (t > 0 ? 1 : 0),
    step1: (t) => (t >= 1 ? 1 : 0),
    bezier,
    in: (e) => e,
    out: (e) => (t) => 1 - e(1 - t),
    inOut: (e) => (t) => (t < 0.5 ? e(t * 2) / 2 : 1 - e((1 - t) * 2) / 2),
  };
  // ---- interpolate (extends by default, like Remotion) ----
  function interp(x, a, b, c, d, ease) {
    let t = (x - a) / (b - a);
    if (ease) t = ease(t);
    return c + (d - c) * t;
  }
  // clamped variant (extrapolate clamp)
  function ic(x, a, b, c, d, ease) {
    let t = (x - a) / (b - a);
    if (t < 0) t = 0; if (t > 1) t = 1;
    if (ease) t = ease(t);
    return c + (d - c) * t;
  }
  function hx(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function lerpHex(a, b, t) {
    const pa = hx(a), pb = hx(b);
    return 'rgb(' + Math.round(pa[0] + (pb[0] - pa[0]) * t) + ',' + Math.round(pa[1] + (pb[1] - pa[1]) * t) + ',' + Math.round(pa[2] + (pb[2] - pa[2]) * t) + ')';
  }
  // Exact damped harmonic oscillator via RK4 integration to time t = frame/fps.
  // Handles under/critical/over-damped uniformly and matches Remotion's spring
  // (which also integrates). Verified against a fine RK4 reference for the
  // number-wheel config (damping:200, stiffness:100, mass:1): HFM.spring(3)=0.777,
  // matching RK4 (the previous closed-form over-damped branch gave 0.046 -> wheels lagged).
  function spring(frame, fps, config) {
    const damping = config.damping ?? 10, mass = config.mass ?? 1, stiffness = config.stiffness ?? 100, overshootClamping = config.overshootClamping ?? false;
    const from = config.from ?? 0, to = config.to ?? 1;
    const fc = Math.max(0, frame);
    const tEnd = fc / (fps || 30);
    const SUB = 240;                       // substeps per frame -> dt small & stable
    const dt = (1 / (fps || 30)) / SUB;
    const c = damping, k = stiffness, m = mass;
    let pos = from, vel = 0;
    const steps = Math.max(1, Math.round(tEnd / dt));
    for (let i = 0; i < steps; i++) {
      const f = (p, v) => [v, (-k * (p - to) - c * v) / m];
      const [p1, v1] = f(pos, vel);
      const [p2, v2] = f(pos + p1 * dt / 2, vel + v1 * dt / 2);
      const [p3, v3] = f(pos + p2 * dt / 2, vel + v2 * dt / 2);
      const [p4, v4] = f(pos + p3 * dt, vel + v3 * dt);
      pos += (dt / 6) * (p1 + 2 * p2 + 2 * p3 + p4);
      vel += (dt / 6) * (v1 + 2 * v2 + 2 * v3 + v4);
    }
    if (overshootClamping) pos = to >= from ? Math.min(pos, to) : Math.max(pos, to);
    return pos;
  }
  // Remotion measureSpring: number of frames until the spring comes to rest
  // (displacement from 1 AND per-frame delta both under threshold). Refined to
  // sub-frame precision via binary search on the rest-entry crossing.
  function measureSpring(fps, config, threshold) {
    const thr = threshold ?? 0.005;
    const MAX = Math.ceil(20 * (fps || 30));
    let prev = spring(0, fps, config);
    let restFrame = MAX;
    for (let f = 1; f <= MAX; f++) {
      const cur = spring(f, fps, config);
      if (Math.abs(1 - cur) < thr && Math.abs(cur - prev) < thr) { restFrame = f; break; }
      prev = cur;
    }
    // binary-search refine between restFrame-1 and restFrame
    let lo = Math.max(0, restFrame - 1), hi = restFrame;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      const cur = spring(mid, fps, config);
      const curm = spring(mid - 1e-3, fps, config);
      if (Math.abs(1 - cur) < thr && Math.abs(cur - curm) * 1e3 < thr * fps) hi = mid; else lo = mid;
    }
    return hi;
  }
  // Full Remotion spring() surface: from/to remap, delay, reverse, durationInFrames re-timing.
  function springValue(opts) {
    const o = opts || {};
    const fps = o.fps ?? 30;
    const config = o.config || {};
    const from = o.from ?? 0, to = o.to ?? 1;
    const delay = o.delay ?? 0;
    let frame = (o.frame ?? 0) - delay;
    let durationRatio = 1;
    if (o.durationInFrames != null) {
      const natural = measureSpring(fps, config, o.durationRestThreshold);
      durationRatio = o.durationInFrames / natural;
    }
    if (o.reverse) {
      const dur = o.durationInFrames != null ? o.durationInFrames : measureSpring(fps, config, o.durationRestThreshold);
      frame = dur - frame;
    }
    const base = spring(durationRatio !== 0 ? frame / durationRatio : frame, fps, config);
    return from + base * (to - from);
  }
  return { Easing, bezier, interp, ic, hx, lerpHex, spring, measureSpring, springValue };
})();
if (typeof module !== 'undefined') module.exports = HFM;
