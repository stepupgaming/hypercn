/**
 * Registry descriptors for the HyperFrames Motion Kit.
 *
 * Each descriptor emits a full fileset via scripts/gen-registry.cjs.
 * HONESTY CONTRACT (PRD §2.2 / §10.6):
 *   - No entry gets provenance.class "exact-port" (no real Remocn baseline exists).
 *   - Remocn-derived entries use class "parity-pending" and exactPort:false.
 *   - original/experimental/inspired-by entries are exactPort:false by default.
 *
 * The `src` field is a *real*, deterministic paused-GSAP runtime. It must NOT
 * use Date.now(), unseeded Math.random(), or network fonts (PRD §5.4).
 */
module.exports = [
  // ===================== PRIMITIVES =====================
  {
    id: "fade-clip",
    kind: "primitive",
    version: "1.0.0",
    provenance: { class: "original", attribution: "HyperFrames Motion Kit original primitive." },
    intent: ["transition", "soft-cut", "breath"],
    mood: ["calm", "editorial"],
    formats: ["16:9", "9:16", "1:1", "4:5"],
    duration: { recommendedSeconds: 0.5, minimumSeconds: 0.2, maximumSeconds: 1.2 },
    slots: { target: { type: "text", required: true } },
    controls: {
      opacityStart: { type: "number", minimum: 0, maximum: 1, default: 0 },
      duration: { type: "number", minimum: 0.2, maximum: 2, default: 0.5 },
    },
    constraints: ["Avoid long fades on fast-cut sequences.", "Pair with a single focal element."],
    compatibleTransitions: ["soft-push", "focus-pull", "flash-through-white"],
    fixtures: true,
    parityFixtures: ["default", "min-duration", "max-duration"],
    src: `/**
 * fade-clip primitive runtime.
 * Deterministic opacity fade using a paused GSAP timeline on window.__timelines.
 * No Date.now(), no unseeded Math.random(), no network fonts (PRD §5.4).
 */
export function fadeClip(target, opts) {
  const { opacityStart = 0, duration = 0.5 } = opts || {};
  const tl = gsap.timeline({ paused: true });
  tl.fromTo(
    target,
    { opacity: opacityStart },
    { opacity: 1, duration, ease: "power1.inOut" },
    0,
  );
  window.__timelines = window.__timelines || {};
  window.__timelines.fadeClip = tl;
  return tl;
}
`,
  },
  {
    id: "scale-pop",
    kind: "primitive",
    version: "1.0.0",
    provenance: { class: "original", attribution: "HyperFrames Motion Kit original primitive." },
    intent: ["emphasis", "reveal", "punch"],
    mood: ["playful", "energetic"],
    formats: ["16:9", "9:16", "1:1", "4:5"],
    duration: { recommendedSeconds: 0.45, minimumSeconds: 0.2, maximumSeconds: 0.9 },
    slots: { target: { type: "text", required: true } },
    controls: {
      scaleStart: { type: "number", minimum: 0.5, maximum: 1, default: 0.8 },
      overshoot: { type: "boolean", default: true },
      duration: { type: "number", minimum: 0.2, maximum: 1.5, default: 0.45 },
    },
    constraints: ["Keep scaleStart >= 0.5 to avoid jarring pop-in.", "Single focal element only."],
    compatibleTransitions: ["soft-push", "flash-through-white"],
    fixtures: true,
    parityFixtures: ["default", "min-duration", "no-overshoot"],
    src: `/**
 * scale-pop primitive runtime.
 * Deterministic scale entrance with optional back overshoot. Paused GSAP.
 */
export function scalePop(target, opts) {
  const { scaleStart = 0.8, overshoot = true, duration = 0.45 } = opts || {};
  const tl = gsap.timeline({ paused: true });
  tl.fromTo(
    target,
    { scale: scaleStart, opacity: 0 },
    {
      scale: 1,
      opacity: 1,
      duration,
      ease: overshoot ? "back.out(2)" : "power2.out",
    },
    0,
  );
  window.__timelines = window.__timelines || {};
  window.__timelines.scalePop = tl;
  return tl;
}
`,
  },

  // ===================== COMPONENTS =====================
  {
    // Honest Remocn-derived: parity-pending, NOT exact-port.
    id: "typewriter-line",
    kind: "component",
    version: "1.0.0",
    provenance: {
      class: "parity-pending",
      sourceProject: "remocn",
      sourceComponent: "typewriter-line",
      license: "MIT",
      attribution:
        "Remocn (MIT). Faithful reimplementation attempt; NOT yet an exact-port until it passes the zero-difference parity gate (PRD §2.2).",
    },
    intent: ["caption", "terminal-reveal", "code-demo"],
    mood: ["technical", "editorial"],
    formats: ["16:9", "9:16", "1:1"],
    duration: { recommendedSeconds: 2.4, minimumSeconds: 1, maximumSeconds: 6 },
    slots: {
      text: { type: "text", required: true, maximumCharacters: 120 },
      caret: { type: "boolean", required: false, default: true },
    },
    controls: {
      speed: { type: "enum", values: ["slow", "normal", "fast"], default: "normal" },
      charsPerSecond: { type: "number", minimum: 5, maximum: 60, default: 28 },
    },
    constraints: ["Use a monospace font for code-style reveals.", "Keep text inside the title-safe region."],
    compatibleTransitions: ["soft-push", "focus-pull"],
    fixtures: true,
    parityFixtures: ["default", "short", "long", "fast", "slow", "no-caret"],
    src: `/**
 * typewriter-line component runtime (parity-pending reimplementation of Remocn's
 * typewriter-line). Deterministic: reveals one character per tick using a fixed
 * charsPerSecond schedule (no RNG, no Date.now()). When promoted to exact-port,
 * the reveal math must reproduce Remocn's frame-accurate cadence.
 */
export function typewriterLine(root, opts) {
  const { speed = "normal", charsPerSecond = 28, caret = true } = opts || {};
  const cps = speed === "fast" ? 50 : speed === "slow" ? 14 : charsPerSecond;
  const text = root.querySelector(".hfm-tw-text");
  const full = text ? text.textContent || "" : "";
  const tl = gsap.timeline({ paused: true });
  if (text) {
    // Frame-accurate character reveal via stepped opacity on a per-char wrapper.
    const chars = full.split("");
    text.textContent = "";
    const span = document.createElement("span");
    span.className = "hfm-tw-text";
    text.replaceWith(span);
    chars.forEach((ch, i) => {
      const c = document.createElement("span");
      c.textContent = ch;
      c.style.opacity = "0";
      span.appendChild(c);
      tl.to(c, { opacity: 1, duration: 0.001, ease: "none" }, i / cps);
    });
  }
  if (caret) {
    const c = root.querySelector(".hfm-tw-caret");
    if (c) tl.fromTo(c, { opacity: 1 }, { opacity: 0, duration: 0.4, repeat: -1, yoyo: true }, 0);
  }
  window.__timelines = window.__timelines || {};
  window.__timelines.typewriterLine = tl;
  return tl;
}
`,
  },
  {
    // Honest Remocn-derived: parity-pending, NOT exact-port.
    id: "split-text-reveal",
    kind: "component",
    version: "1.0.0",
    provenance: {
      class: "parity-pending",
      sourceProject: "remocn",
      sourceComponent: "split-text-reveal",
      license: "MIT",
      attribution:
        "Remocn (MIT). Faithful reimplementation attempt; NOT yet an exact-port until it passes the zero-difference parity gate (PRD §2.2).",
    },
    intent: ["section-opener", "title-reveal", "editorial"],
    mood: ["editorial", "elegant"],
    formats: ["16:9", "9:16", "1:1"],
    duration: { recommendedSeconds: 2.2, minimumSeconds: 1.2, maximumSeconds: 4.5 },
    slots: { headline: { type: "text", required: true, maximumCharacters: 60 } },
    controls: {
      direction: { type: "enum", values: ["up", "down", "left", "mask"], default: "up" },
      staggerSeconds: { type: "number", minimum: 0, maximum: 0.15, default: 0.03 },
    },
    constraints: ["Split on whitespace and existing word boundaries only.", "Max two font families."],
    compatibleTransitions: ["soft-push", "focus-pull", "flash-through-white"],
    fixtures: true,
    parityFixtures: ["default", "short", "long", "dir-down", "dir-left", "dir-mask"],
    src: `/**
 * split-text-reveal component runtime (parity-pending reimplementation of
 * Remocn's split-text-reveal). Deterministic line/word split (whitespace only).
 * Uses @hfm/remotion-compat-style easing via gsap. Not yet an exact-port.
 */
export function splitTextReveal(root, opts) {
  const { direction = "up", staggerSeconds = 0.03 } = opts || {};
  const offset =
    direction === "down" ? 60 : direction === "left" ? 80 : 0;
  const axis = direction === "left" ? "xPercent" : "yPercent";
  const words = root.querySelectorAll(".hfm-word");
  const tl = gsap.timeline({ paused: true });
  const fromVars = { opacity: 0, [axis]: direction === "up" ? -offset : offset, duration: 0.7, ease: "power3.out", stagger: staggerSeconds };
  tl.from(words, fromVars, 0);
  window.__timelines = window.__timelines || {};
  window.__timelines.splitTextReveal = tl;
  return tl;
}
`,
  },

  // ===================== SCENES =====================
  {
    id: "testimonial-card",
    kind: "scene",
    version: "1.0.0",
    provenance: { class: "original" },
    intent: ["social-proof", "quote", "brand-trust"],
    mood: ["premium", "editorial", "calm"],
    formats: ["16:9", "9:16", "1:1"],
    duration: { recommendedSeconds: 4, minimumSeconds: 2.5, maximumSeconds: 7 },
    slots: {
      quote: { type: "text", required: true, maximumCharacters: 200 },
      author: { type: "text", required: true, maximumCharacters: 40 },
      role: { type: "text", required: false, maximumCharacters: 40 },
    },
    controls: {
      entrance: { type: "enum", values: ["blur-rise", "fade-clip", "scale-pop"], default: "blur-rise" },
      layout: { type: "enum", values: ["centered", "left"], default: "centered" },
    },
    constraints: ["Keep the quote inside the title-safe region.", "Author line must be <= 40 chars."],
    compatibleTransitions: ["soft-push", "focus-pull"],
    fixtures: true,
    parityFixtures: ["default", "min-duration", "max-duration", "layout-left", "no-role"],
    src: `/**
 * testimonial-card scene runtime (original). Composes blur-rise + a steady
 * hold. Deterministic: no RNG, no Date.now(), no network fonts.
 */
export function testimonialCard(root, opts) {
  const { entrance = "blur-rise" } = opts || {};
  const quote = root.querySelector(".hfm-quote");
  const meta = root.querySelector(".hfm-meta");
  const tl = gsap.timeline({ paused: true });
  if (entrance === "scale-pop" && quote) {
    tl.from(quote, { scale: 0.8, opacity: 0, duration: 0.5, ease: "back.out(1.6)" }, 0);
  } else if (quote) {
    tl.from(quote, { y: 40, opacity: 0, filter: "blur(12px)", duration: 0.8, ease: "power2.out" }, 0);
  }
  if (meta) tl.from(meta, { opacity: 0, y: 20, duration: 0.6, ease: "power1.out" }, 0.4);
  tl.to({}, { duration: 1 }, 0); // hold
  window.__timelines = window.__timelines || {};
  window.__timelines.testimonialCard = tl;
  return tl;
}
`,
  },
  {
    id: "feature-grid",
    kind: "scene",
    version: "1.0.0",
    provenance: { class: "original" },
    intent: ["feature-list", "capability-showcase", "explainer"],
    mood: ["confident", "modern", "technical"],
    formats: ["16:9", "1:1"],
    duration: { recommendedSeconds: 5, minimumSeconds: 3, maximumSeconds: 9 },
    slots: {
      heading: { type: "text", required: true, maximumCharacters: 46 },
      items: { type: "list", required: true, maximumCount: 6 },
    },
    controls: {
      staggerSeconds: { type: "number", minimum: 0, maximum: 0.2, default: 0.08 },
      entrance: { type: "enum", values: ["rise", "scale-pop", "fade-clip"], default: "rise" },
    },
    constraints: ["Max 6 items.", "Keep each item label <= 24 chars.", "Headline in title-safe region."],
    compatibleTransitions: ["soft-push", "focus-pull"],
    fixtures: true,
    parityFixtures: ["default", "min-duration", "max-duration", "stagger-off", "six-items"],
    src: `/**
 * feature-grid scene runtime (original). Staggered item entrance, deterministic.
 */
export function featureGrid(root, opts) {
  const { staggerSeconds = 0.08, entrance = "rise" } = opts || {};
  const heading = root.querySelector(".hfm-heading");
  const items = root.querySelectorAll(".hfm-item");
  const tl = gsap.timeline({ paused: true });
  if (heading) tl.from(heading, { y: 30, opacity: 0, duration: 0.6, ease: "power2.out" }, 0);
  const fromVars =
    entrance === "scale-pop"
      ? { scale: 0.85, opacity: 0, duration: 0.5, ease: "back.out(1.6)", stagger: staggerSeconds }
      : entrance === "fade-clip"
        ? { opacity: 0, duration: 0.5, ease: "power1.inOut", stagger: staggerSeconds }
        : { y: 40, opacity: 0, duration: 0.6, ease: "power3.out", stagger: staggerSeconds };
  if (items.length) tl.from(items, fromVars, 0.3);
  window.__timelines = window.__timelines || {};
  window.__timelines.featureGrid = tl;
  return tl;
}
`,
  },

  // ===================== COMPOSITIONS =====================
  {
    id: "product-walkthrough",
    kind: "composition",
    version: "1.0.0",
    provenance: { class: "original" },
    intent: ["product-demo", "feature-tour"],
    mood: ["confident", "modern", "premium"],
    formats: ["16:9", "9:16"],
    duration: { recommendedSeconds: 12, minimumSeconds: 8, maximumSeconds: 20 },
    slots: {
      productName: { type: "text", required: true, maximumCharacters: 46 },
      tagline: { type: "text", required: false, maximumCharacters: 120 },
    },
    controls: { energy: { type: "enum", values: ["low", "medium", "high"], default: "medium" } },
    constraints: ["Scenes must connect with compatible transitions only.", "Keep productName <= 46 chars."],
    compatibleTransitions: ["soft-push", "focus-pull", "flash-through-white"],
    fixtures: false,
    src: `/**
 * product-walkthrough composition (original).
 * Composition-level runtime wires scene timelines together on window.__timelines.
 * Deterministic; relies on sub-scene timelines being pre-registered.
 */
export function productWalkthrough(ctx, opts) {
  const { energy = "medium" } = opts || {};
  const master = gsap.timeline({ paused: true });
  const sceneA = window.__timelines?.productHero;
  const sceneB = window.__timelines?.featureGrid;
  if (sceneA) master.add(sceneA, 0);
  const gap = energy === "high" ? 0.1 : energy === "low" ? 0.5 : 0.25;
  if (sceneB) master.add(sceneB, (sceneA ? sceneA.duration() : 0) + gap);
  window.__timelines = window.__timelines || {};
  window.__timelines.productWalkthrough = master;
  return master;
}
`,
  },
  {
    id: "explainer-short",
    kind: "composition",
    version: "1.0.0",
    provenance: { class: "experimental", attribution: "HyperFrames Motion Kit experimental composition." },
    intent: ["explainer", "social-clip"],
    mood: ["playful", "editoral", "modern"],
    formats: ["9:16", "1:1"],
    duration: { recommendedSeconds: 30, minimumSeconds: 15, maximumSeconds: 60 },
    slots: {
      topic: { type: "text", required: true, maximumCharacters: 60 },
      steps: { type: "list", required: true, maximumCount: 5 },
    },
    controls: { pace: { type: "enum", values: ["slow", "normal", "snappy"], default: "normal" } },
    constraints: ["Vertical-first: design for 9:16 first.", "Caption every step."],
    compatibleTransitions: ["soft-push", "flash-through-white"],
    fixtures: false,
    src: `/**
 * explainer-short composition (experimental, vertical-first).
 */
export function explainerShort(ctx, opts) {
  const { pace = "normal" } = opts || {};
  const master = gsap.timeline({ paused: true });
  const scenes = ["hook", "step1", "step2", "step3", "cta"]
    .map((n) => window.__timelines?.[n])
    .filter(Boolean);
  const step = pace === "snappy" ? 2.2 : pace === "slow" ? 4.5 : 3.2;
  scenes.forEach((s, i) => master.add(s, i * step));
  window.__timelines = window.__timelines || {};
  window.__timelines.explainerShort = master;
  return master;
}
`,
  },
];
