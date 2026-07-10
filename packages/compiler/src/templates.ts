import type { MotionContract, SceneSpec } from "@hfm/schema";
import { fmt, deriveId } from "./deterministic";

export interface CompileContext {
  specVideoId: string;
  fps: number;
  width: number;
  height: number;
  theme?: Record<string, string>;
}

export interface ComponentTemplate {
  /** Component id, e.g. "product-hero". */
  id: string;
  contract: MotionContract;
  /**
   * Generate the scene body HTML + GSAP timeline JS for a given scene spec.
   * Must emit deterministic, seekable HyperFrames markup:
   *  - root clip element with class="clip" + data-start/data-duration/data-track-index
   *  - a paused GSAP timeline registered on window.__timelines
   */
  render(scene: SceneSpec, ctx: CompileContext): { html: string; timelineJs: string };
}

const BG = "var(--hfm-bg, #080A12)";
const TEXT = "var(--hfm-text, #FFFFFF)";
const MUTED = "var(--hfm-muted, #A4ABC0)";
const PRIMARY = "var(--hfm-primary, #8A7CFF)";

/** Emit a managed-region header/footer so `hfm diff/adopt/eject` can track it. */
function region(name: string, instance: string, version: string, html: string): string {
  return (
    `  <!-- @hfm:start component=${name} instance=${instance} version=${version} -->\n` +
    html +
    `\n  <!-- @hfm:end -->`
  );
}

export const COMPONENT_TEMPLATES: Record<string, ComponentTemplate> = {
  "product-hero": {
    id: "product-hero",
    contract: {
      schemaVersion: 1,
      name: "product-hero",
      version: "1.0.0",
      kind: "scene",
      provenance: { class: "original" },
      intent: ["product-introduction", "hero-title"],
      mood: ["premium", "confident"],
      formats: ["16:9", "9:16", "1:1"],
      duration: { recommendedSeconds: 3.0, minimumSeconds: 1.6, maximumSeconds: 5 },
      slots: {
        eyebrow: { type: "text", required: false, maximumCharacters: 24 },
        headline: { type: "text", required: true, maximumCharacters: 46 },
        description: { type: "text", required: false, maximumCharacters: 120 },
      },
      controls: {
        entrance: { type: "enum", values: ["blur-rise", "rise", "slam"], default: "blur-rise" },
      },
      compatibleTransitions: ["soft-push", "flash-through-white", "focus-pull"],
    },
    render(scene, ctx) {
      const content = (scene.content ?? {}) as Record<string, any>;
      const eyebrow = content.eyebrow ?? "Introducing";
      const headline = content.headline ?? "Untitled Product";
      const description = content.description ?? "";
      const entrance = (scene.motion?.entrance as string) ?? "blur-rise";
      const instanceId = deriveId({ video: { id: ctx.specVideoId } }, scene.id, "root");
      const duration = typeof scene.duration === "number" ? scene.duration : 3.0;
      const cam = scene.motion?.camera === "slow-push";
      const camTl = cam
        ? `\n    tl.from("#${instanceId}", { scale: 1.08, duration: ${fmt(duration)}, ease: "none" }, 0);`
        : "";

      const fromVars =
        entrance === "slam"
          ? `{ opacity: 0, y: -120, filter: "blur(0px)", duration: 0.5, ease: "back.out(2)" }`
          : entrance === "rise"
            ? `{ opacity: 0, y: 60, duration: 0.6, ease: "power2.out" }`
            : `{ opacity: 0, y: 40, filter: "blur(16px)", duration: 0.8, ease: "power2.out" }`;

      const html = `  <section id="${instanceId}" class="clip hfm-scene hfm-product-hero"
           data-start="0" data-duration="${fmt(duration)}" data-track-index="0"
           style="position:absolute; inset:0; display:flex; flex-direction:column;
                  align-items:center; justify-content:center; text-align:center;
                  background:${BG}; color:${TEXT}; padding:8%;">
      <p class="hfm-eyebrow" style="color:${PRIMARY}; letter-spacing:0.2em;
         text-transform:uppercase; font-size:${fmt(ctx.height * 0.022)}px; margin:0 0 2%;">${escapeHtml(eyebrow)}</p>
      <h1 class="hfm-headline" style="font-size:${fmt(ctx.height * 0.09)}px; line-height:1.05;
          margin:0; max-width:90%;">${escapeHtml(headline)}</h1>
      ${description ? `<p class="hfm-description" style="color:${MUTED}; font-size:${fmt(ctx.height * 0.032)}px; margin-top:3%; max-width:80%;">${escapeHtml(description)}</p>` : ""}
    </section>`;

      const timelineJs = `  (function(){
    const tl = gsap.timeline({ paused: true });
    tl.from("#${instanceId} .hfm-eyebrow", ${fromVars}, 0.1);${camTl}
    tl.from("#${instanceId} .hfm-headline", { opacity: 0, y: 40, filter: "blur(12px)", duration: 0.8, ease: "power3.out" }, 0.2);
    window.__timelines = window.__timelines || {};
    window.__timelines["${scene.id}"] = tl;
  })();`;

      return { html: region("product-hero", scene.id, "1.0.0", html), timelineJs };
    },
  },

  "kinetic-headline": {
    id: "kinetic-headline",
    contract: {
      schemaVersion: 1,
      name: "kinetic-headline",
      version: "1.0.0",
      kind: "component",
      provenance: {
        class: "parity-pending",
        sourceProject: "remocn",
        sourceComponent: "kinetic-headline",
        license: "MIT",
        attribution: "Remocn (MIT). Pending exact-port parity gate.",
      },
      intent: ["hero-title", "section-opener"],
      mood: ["bold", "modern", "energetic"],
      formats: ["16:9", "9:16", "1:1"],
      duration: { recommendedSeconds: 2.8, minimumSeconds: 1.6, maximumSeconds: 5 },
      slots: {
        headline: { type: "text", required: true, maximumCharacters: 46 },
        eyebrow: { type: "text", required: false, maximumCharacters: 24 },
      },
      controls: {
        entrance: { type: "enum", values: ["rise", "slam", "blur", "mask"], default: "rise" },
        intensity: { type: "number", minimum: 0, maximum: 1, default: 0.65 },
        staggerSeconds: { type: "number", minimum: 0, maximum: 0.2, default: 0.04 },
      },
      exactPort: false,
      compatibleTransitions: ["flash-through-white", "soft-push", "focus-pull"],
    },
    render(scene, ctx) {
      const content = (scene.content ?? {}) as Record<string, any>;
      const headline = (content.headline ?? "Headline").toString();
      const words = headline.split(/\s+/);
      const instanceId = deriveId({ video: { id: ctx.specVideoId } }, scene.id, "root");
      const duration = typeof scene.duration === "number" ? scene.duration : 2.8;
      const stagger = (scene.motion?.staggerSeconds as number) ?? 0.04;
      const wordSpans = words
        .map(
          (w: string, i: number) =>
            `      <span class="hfm-word" style="display:inline-block;">${escapeHtml(w)}</span>${i < words.length - 1 ? " " : ""}`,
        )
        .join("\n");
      const html = `  <section id="${instanceId}" class="clip hfm-scene hfm-kinetic-headline"
           data-start="0" data-duration="${fmt(duration)}" data-track-index="0"
           style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
                  background:${BG}; color:${TEXT}; padding:10%;">
      <h1 class="hfm-headline" style="font-size:${fmt(ctx.height * 0.1)}px; line-height:1.05; margin:0; text-align:center;">
${wordSpans}
      </h1>
    </section>`;

      const timelineJs = `  (function(){
    const tl = gsap.timeline({ paused: true });
    tl.from("#${instanceId} .hfm-word", { opacity: 0, yPercent: 120, rotateZ: 8, duration: 0.7, ease: "back.out(1.6)", stagger: ${fmt(stagger)} }, 0);
    window.__timelines = window.__timelines || {};
    window.__timelines["${scene.id}"] = tl;
  })();`;

      return { html: region("kinetic-headline", scene.id, "1.0.0", html), timelineJs };
    },
  },

  "final-call-to-action": {
    id: "final-call-to-action",
    contract: {
      schemaVersion: 1,
      name: "final-call-to-action",
      version: "1.0.0",
      kind: "scene",
      provenance: { class: "original" },
      intent: ["call-to-action"],
      mood: ["confident", "premium"],
      formats: ["16:9", "9:16", "1:1"],
      duration: { recommendedSeconds: 2.4, minimumSeconds: 1.2, maximumSeconds: 4 },
      slots: {
        headline: { type: "text", required: true, maximumCharacters: 40 },
        action: { type: "text", required: false, maximumCharacters: 24 },
      },
      compatibleTransitions: ["focus-pull", "soft-push"],
    },
    render(scene, ctx) {
      const content = (scene.content ?? {}) as Record<string, any>;
      const headline = content.headline ?? "Take action.";
      const action = content.action ?? "";
      const instanceId = deriveId({ video: { id: ctx.specVideoId } }, scene.id, "root");
      const duration = typeof scene.duration === "number" ? scene.duration : 2.4;
      const html = `  <section id="${instanceId}" class="clip hfm-scene hfm-cta"
           data-start="0" data-duration="${fmt(duration)}" data-track-index="0"
           style="position:absolute; inset:0; display:flex; flex-direction:column;
                  align-items:center; justify-content:center; text-align:center;
                  background:${BG}; color:${TEXT}; padding:10%;">
      <h1 class="hfm-headline" style="font-size:${fmt(ctx.height * 0.085)}px; margin:0;">${escapeHtml(headline)}</h1>
      ${action ? `<button class="hfm-cta-button" style="margin-top:4%; padding:2.5% 5%; border:none; border-radius:999px; background:${PRIMARY}; color:#fff; font-size:${fmt(ctx.height * 0.035)}px;">${escapeHtml(action)}</button>` : ""}
    </section>`;
      const timelineJs = `  (function(){
    const tl = gsap.timeline({ paused: true });
    tl.from("#${instanceId} .hfm-headline", { opacity: 0, y: 30, duration: 0.6, ease: "power2.out" }, 0);
    tl.from("#${instanceId} .hfm-cta-button", { opacity: 0, scale: 0.8, duration: 0.5, ease: "back.out(2)" }, 0.4);
    window.__timelines = window.__timelines || {};
    window.__timelines["${scene.id}"] = tl;
  })();`;
      return { html: region("final-call-to-action", scene.id, "1.0.0", html), timelineJs };
    },
  },
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
