// hfm-kit shared runtime — faithful ports of Remotion primitives used across all
// remocn component ports. Embedded into every HyperFrames index.html.
// Source of truth: remotion@4.0.473 dist/cjs/{bezier,easing,spring/*}.js
const HFM = (function () {
  // ---- bezier (react-native port, supports overshoot x outside [0,1]) ----
  function a(x1, x2) { return 1 - 3 * x2 + 3 * x1; }
  function b(x1, x2) { return 3 * x2 - 6 * x1; }
  function c(x1) { return 3 * x1; }
  function calc(t, x1, x2) { return ((a(x1, x2) * t + b(x1, x2)) * t + c(x1)) * t; }
  function slope(t, x1, x2) { return 3 * a(x1, x2) * t * t + 2 * b(x1, x2) * t + c(x1); }
  function binarySub(aX, aA, aB, x1, x2) {
    let t, i = 0, A = aA, B = aB, x;
    do { t = A + (B - A) / 2; x = calc(t, x1, x2) - aX; if (x > 0) B = t; else A = t; }
    while (Math.abs(x) > 1e-7 && ++i < 10);
    return t;
  }
  function newton(aX, g, x1, x2) {
    let t = g;
    for (let i = 0; i < 4; i++) {
      const s = slope(t, x1, x2); if (s === 0) return t;
      t -= (calc(t, x1, x2) - aX) / s;
    }
    return t;
  }
  function bezier(mX1, mY1, mX2, mY2) {
    if (mX1 === mY1 && mX2 === mY2) return (x) => Math.min(1, Math.max(0, x));
    const S = 11, step = 1 / (S - 1);
    const samp = new Float32Array(S);
    for (let i = 0; i < S; i++) samp[i] = calc(i * step, mX1, mX2);
    function tForX(x) {
      let start = 0, cur = 1;
      for (; cur !== S - 1 && samp[cur] <= x; cur++) start += step;
      cur--;
      const dist = (x - samp[cur]) / (samp[cur + 1] - samp[cur]);
      const g = start + dist * step, s0 = slope(g, mX1, mX2);
      if (s0 >= 0.001) return newton(x, g, mX1, mX2);
      if (s0 === 0) return g;
      return binarySub(x, start, start + step, mX1, mX2);
    }
    return (x) => {
      const cx = Math.min(1, Math.max(0, x));
      if (cx === 0) return 0; if (cx === 1) return 1;
      return calc(tForX(cx), mY1, mY2);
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
  // ---- spring (exact Remotion damped oscillator, frame-stepped) ----
  function advance(a, now, cfg) {
    const { toValue, lastTimestamp, current, velocity } = a;
    const dt = Math.min(now - lastTimestamp, 64);
    const c = cfg.damping, m = cfg.mass, k = cfg.stiffness;
    const v0 = -velocity, x0 = toValue - current;
    const zeta = c / (2 * Math.sqrt(k * m)), omega0 = Math.sqrt(k / m), omega1 = omega0 * Math.sqrt(1 - zeta * zeta);
    const t = dt / 1000, s1 = Math.sin(omega1 * t), c1 = Math.cos(omega1 * t);
    const env = Math.exp(-zeta * omega0 * t);
    const uf1 = env * (s1 * ((v0 + zeta * omega0 * x0) / omega1) + x0 * c1);
    const uPos = toValue - uf1, uVel = zeta * omega0 * uf1 - env * (c1 * (v0 + zeta * omega0 * x0) - omega1 * x0 * s1);
    const ce = Math.exp(-omega0 * t), cp = toValue - ce * (x0 + (v0 + omega0 * x0) * t), cV = ce * (v0 * (t * omega0 - 1) + t * x0 * omega0 * omega0);
    return { toValue, prevPosition: current, lastTimestamp: now, current: zeta < 1 ? uPos : cp, velocity: zeta < 1 ? uVel : cV };
  }
  function spring(frame, fps, config) {
    const damping = config.damping ?? 10, mass = config.mass ?? 1, stiffness = config.stiffness ?? 100, overshootClamping = config.overshootClamping ?? false;
    const from = 0, to = 1;
    let fc = Math.max(0, frame);
    let anim = { lastTimestamp: 0, current: from, toValue: to, velocity: 0, prevPosition: 0 };
    const uneven = fc % 1;
    for (let f = 0; f <= Math.floor(fc); f++) {
      let ff = f; if (f === Math.floor(fc)) ff = f + uneven;
      const now = (ff / fps) * 1000;
      anim = advance(anim, now, { damping, mass, stiffness });
    }
    let inner = overshootClamping ? (to >= from ? Math.min(anim.current, to) : Math.max(anim.current, to)) : anim.current;
    return inner;
  }
  return { Easing, bezier, interp, ic, hx, lerpHex, spring };
})();
if (typeof module !== 'undefined') module.exports = HFM;
