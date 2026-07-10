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

interface SolvedSpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
  overshootClamping: boolean;
  delay: number;
}

function generateDefaultSpringConfig(): SolvedSpringConfig {
  return { stiffness: 100, damping: 10, mass: 1, overshootClamping: false, delay: 0 };
}

/** Closed-form oscillator value at time `time` seconds. */
function oscillatorRaw(
  time: number,
  x0: number,
  velocity: number,
  w0: number,
  zeta: number,
): number {
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const A = x0;
    const B = (velocity + zeta * w0 * x0) / wd;
    return Math.exp(-zeta * w0 * time) * (A * Math.cos(wd * time) + B * Math.sin(wd * time));
  }
  if (zeta === 1) {
    const A = x0;
    const B = velocity + w0 * x0;
    return Math.exp(-w0 * time) * (A + B * time);
  }
  const wd = w0 * Math.sqrt(zeta * zeta - 1);
  const A = x0;
  const B = (velocity + zeta * w0 * x0) / wd;
  return Math.exp(-zeta * w0 * time) * (A * Math.cosh(wd * time) + B * Math.sinh(wd * time));
}

export function spring(options: SpringOptions): number {
  const fps = options.fps;
  const frame = options.frame;
  if (!fps) throw new Error("spring: fps is required");

  const cfg: SolvedSpringConfig = { ...generateDefaultSpringConfig(), ...options };
  const from = options.from ?? 0;
  const to = options.to ?? 1;
  const delay = cfg.delay ?? 0;
  const velocity = 0; // Remotion spring uses initial velocity 0 unless derived from sequence.

  if (frame < delay) return from;

  // Duration-fit: solve damping so the envelope decays to ~0.1% at durationInFrames.
  let stiffness = cfg.stiffness;
  let damping = cfg.damping;
  if (options.durationInFrames !== undefined) {
    const durationRealtime = options.durationInFrames / fps;
    if (durationRealtime > 0) {
      stiffness = cfg.stiffness;
      const w0 = Math.sqrt(stiffness / cfg.mass);
      // zeta * w0 * D = ln(1000) => envelope ~ 0.001 at D
      const zeta = Math.log(1000) / (w0 * durationRealtime);
      damping = 2 * zeta * w0 * cfg.mass;
    }
  }

  const w0 = Math.sqrt(stiffness / cfg.mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * cfg.mass));
  const time = (frame - delay) / fps;

  let value = to + oscillatorRaw(time, from - to, velocity, w0, zeta);

  if (cfg.overshootClamping && zeta <= 1) {
    value = from < to ? Math.min(value, to) : Math.max(value, to);
  }
  return value;
}
