"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COMPONENT_TEMPLATES = void 0;
const deterministic_1 = require("./deterministic");
const BG = "var(--hfm-bg, #080A12)";
const TEXT = "var(--hfm-text, #FFFFFF)";
const MUTED = "var(--hfm-muted, #A4ABC0)";
const PRIMARY = "var(--hfm-primary, #8A7CFF)";
/** Emit a managed-region header/footer so `hfm diff/adopt/eject` can track it. */
function region(name, instance, version, html) {
    return (`  <!-- @hfm:start component=${name} instance=${instance} version=${version} -->\n` +
        html +
        `\n  <!-- @hfm:end -->`);
}
exports.COMPONENT_TEMPLATES = {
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
            const content = (scene.content ?? {});
            const eyebrow = content.eyebrow ?? "Introducing";
            const headline = content.headline ?? "Untitled Product";
            const description = content.description ?? "";
            const entrance = scene.motion?.entrance ?? "blur-rise";
            const instanceId = (0, deterministic_1.deriveId)({ video: { id: ctx.specVideoId } }, scene.id, "root");
            const duration = typeof scene.duration === "number" ? scene.duration : 3.0;
            const cam = scene.motion?.camera === "slow-push";
            const camTl = cam
                ? `\n    tl.from("#${instanceId}", { scale: 1.08, duration: ${(0, deterministic_1.fmt)(duration)}, ease: "none" }, 0);`
                : "";
            const fromVars = entrance === "slam"
                ? `{ opacity: 0, y: -120, filter: "blur(0px)", duration: 0.5, ease: "back.out(2)" }`
                : entrance === "rise"
                    ? `{ opacity: 0, y: 60, duration: 0.6, ease: "power2.out" }`
                    : `{ opacity: 0, y: 40, filter: "blur(16px)", duration: 0.8, ease: "power2.out" }`;
            const html = `  <section id="${instanceId}" class="clip hfm-scene hfm-product-hero"
           data-start="0" data-duration="${(0, deterministic_1.fmt)(duration)}" data-track-index="0"
           style="position:absolute; inset:0; display:flex; flex-direction:column;
                  align-items:center; justify-content:center; text-align:center;
                  background:${BG}; color:${TEXT}; padding:8%;">
      <p class="hfm-eyebrow" style="color:${PRIMARY}; letter-spacing:0.2em;
         text-transform:uppercase; font-size:${(0, deterministic_1.fmt)(ctx.height * 0.022)}px; margin:0 0 2%;">${escapeHtml(eyebrow)}</p>
      <h1 class="hfm-headline" style="font-size:${(0, deterministic_1.fmt)(ctx.height * 0.09)}px; line-height:1.05;
          margin:0; max-width:90%;">${escapeHtml(headline)}</h1>
      ${description ? `<p class="hfm-description" style="color:${MUTED}; font-size:${(0, deterministic_1.fmt)(ctx.height * 0.032)}px; margin-top:3%; max-width:80%;">${escapeHtml(description)}</p>` : ""}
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
            const content = (scene.content ?? {});
            const headline = (content.headline ?? "Headline").toString();
            const words = headline.split(/\s+/);
            const instanceId = (0, deterministic_1.deriveId)({ video: { id: ctx.specVideoId } }, scene.id, "root");
            const duration = typeof scene.duration === "number" ? scene.duration : 2.8;
            const stagger = scene.motion?.staggerSeconds ?? 0.04;
            const wordSpans = words
                .map((w, i) => `      <span class="hfm-word" style="display:inline-block;">${escapeHtml(w)}</span>${i < words.length - 1 ? " " : ""}`)
                .join("\n");
            const html = `  <section id="${instanceId}" class="clip hfm-scene hfm-kinetic-headline"
           data-start="0" data-duration="${(0, deterministic_1.fmt)(duration)}" data-track-index="0"
           style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
                  background:${BG}; color:${TEXT}; padding:10%;">
      <h1 class="hfm-headline" style="font-size:${(0, deterministic_1.fmt)(ctx.height * 0.1)}px; line-height:1.05; margin:0; text-align:center;">
${wordSpans}
      </h1>
    </section>`;
            const timelineJs = `  (function(){
    const tl = gsap.timeline({ paused: true });
    tl.from("#${instanceId} .hfm-word", { opacity: 0, yPercent: 120, rotateZ: 8, duration: 0.7, ease: "back.out(1.6)", stagger: ${(0, deterministic_1.fmt)(stagger)} }, 0);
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
            const content = (scene.content ?? {});
            const headline = content.headline ?? "Take action.";
            const action = content.action ?? "";
            const instanceId = (0, deterministic_1.deriveId)({ video: { id: ctx.specVideoId } }, scene.id, "root");
            const duration = typeof scene.duration === "number" ? scene.duration : 2.4;
            const html = `  <section id="${instanceId}" class="clip hfm-scene hfm-cta"
           data-start="0" data-duration="${(0, deterministic_1.fmt)(duration)}" data-track-index="0"
           style="position:absolute; inset:0; display:flex; flex-direction:column;
                  align-items:center; justify-content:center; text-align:center;
                  background:${BG}; color:${TEXT}; padding:10%;">
      <h1 class="hfm-headline" style="font-size:${(0, deterministic_1.fmt)(ctx.height * 0.085)}px; margin:0;">${escapeHtml(headline)}</h1>
      ${action ? `<button class="hfm-cta-button" style="margin-top:4%; padding:2.5% 5%; border:none; border-radius:999px; background:${PRIMARY}; color:#fff; font-size:${(0, deterministic_1.fmt)(ctx.height * 0.035)}px;">${escapeHtml(action)}</button>` : ""}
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
function escapeHtml(s) {
    return s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}
//# sourceMappingURL=templates.js.map