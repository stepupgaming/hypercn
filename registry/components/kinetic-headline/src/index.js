/**
 * kinetic-headline runtime (parity-pending reimplementation of Remocn's component).
 * Word-by-word staggered entrance. Deterministic: whitespace split only, no RNG.
 * When promoted to an exact port, the animation math must use @hfm/remotion-compat
 * to reproduce Remotion's interpolate/spring exactly (PRD §17).
 */
export function kineticHeadline(root, opts) {
  const { entrance = "rise", staggerSeconds = 0.04 } = opts || {};
  const words = root.querySelectorAll(".hfm-word");
  const tl = gsap.timeline({ paused: true });
  const fromVars =
    entrance === "slam"
      ? { opacity: 0, yPercent: -120, duration: 0.5, ease: "back.out(2)", stagger: staggerSeconds }
      : entrance === "blur"
        ? { opacity: 0, yPercent: 100, filter: "blur(12px)", duration: 0.7, ease: "power3.out", stagger: staggerSeconds }
        : { opacity: 0, yPercent: 120, rotateZ: 8, duration: 0.7, ease: "back.out(1.6)", stagger: staggerSeconds };
  tl.from(words, fromVars, 0);
  window.__timelines = window.__timelines || {};
  return tl;
}
