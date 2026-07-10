/**
 * blur-rise primitive runtime.
 * Deterministically animates `opacity`, `y`, and `filter: blur()` from start to end
 * using a paused GSAP timeline registered on window.__timelines.
 * Do NOT use Date.now() or unseeded Math.random() here (PRD §5.4).
 */
export function blurRise(target, opts) {
  const { blurStart = 16, distance = 40, duration = 0.8 } = opts || {};
  const tl = gsap.timeline({ paused: true });
  tl.from(target, { opacity: 0, y: distance, filter: `blur(${blurStart}px)`, duration, ease: "power2.out" }, 0);
  window.__timelines = window.__timelines || {};
  return tl;
}
