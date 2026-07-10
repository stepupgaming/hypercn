"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_1 = require("./index");
const SPEC = {
    schemaVersion: 1,
    video: { id: "gemmy-launch", width: 1080, height: 1920, fps: 30, theme: "midnight-ai" },
    defaults: { transition: { use: "soft-push", duration: "0.45s" }, motion: { energy: "medium", style: "premium" } },
    scenes: [
        { id: "introduction", use: "product-hero", duration: 3.0, content: { eyebrow: "Introducing", headline: "Gemmy Studio", description: "Autonomous content production." }, motion: { entrance: "blur-rise", camera: "slow-push" } },
        { id: "hook", use: "kinetic-headline", duration: 2.8, content: { headline: "Build the pipeline" }, motion: { staggerSeconds: 0.04 } },
        { id: "conclusion", use: "final-call-to-action", duration: 2.4, content: { headline: "Build the entire pipeline.", action: "Start creating." } },
    ],
};
(0, vitest_1.describe)("compiler", () => {
    (0, vitest_1.it)("produces a valid HyperFrames root composition", () => {
        const { result, errors } = (0, index_1.compile)(SPEC);
        (0, vitest_1.expect)(errors).toHaveLength(0);
        const root = result.rootHtml;
        (0, vitest_1.expect)(root).toContain('data-composition-id="gemmy-launch"');
        (0, vitest_1.expect)(root).toContain('data-width="1080"');
        (0, vitest_1.expect)(root).toContain('data-height="1920"');
        (0, vitest_1.expect)(root).toContain('class="clip"');
        (0, vitest_1.expect)(root).toContain('data-composition-src="compositions/introduction.html"');
        // GSAP loaded + window.__timelines used in sub-compositions
        (0, vitest_1.expect)(result.compositionFiles["compositions/introduction.html"]).toContain("window.__timelines");
        (0, vitest_1.expect)(result.compositionFiles["compositions/introduction.html"]).toContain("gsap.timeline({ paused: true })");
    });
    (0, vitest_1.it)("is deterministic — identical bytes across two compilations", () => {
        const a = (0, index_1.compile)(SPEC).result.rootHtml;
        const b = (0, index_1.compile)(SPEC).result.rootHtml;
        (0, vitest_1.expect)(a).toBe(b);
        const fa = (0, index_1.compile)(SPEC).result.compositionFiles["compositions/hook.html"];
        const fb = (0, index_1.compile)(SPEC).result.compositionFiles["compositions/hook.html"];
        (0, vitest_1.expect)(fa).toBe(fb);
    });
    (0, vitest_1.it)("emits managed regions with component markers", () => {
        const html = (0, index_1.compile)(SPEC).result.compositionFiles["compositions/introduction.html"];
        (0, vitest_1.expect)(html).toContain("<!-- @hfm:start component=product-hero");
        (0, vitest_1.expect)(html).toContain("@hfm:end -->");
    });
    (0, vitest_1.it)("reports an error for an unknown component", () => {
        const bad = { ...SPEC, scenes: [{ id: "x", use: "does-not-exist" }] };
        const { errors } = (0, index_1.compile)(bad);
        (0, vitest_1.expect)(errors).toHaveLength(1);
        (0, vitest_1.expect)(errors[0].message).toContain("unknown component");
    });
    (0, vitest_1.it)("escapes HTML in slot content (no injection / no broken markup)", () => {
        const evil = { ...SPEC, scenes: [{ id: "introduction", use: "product-hero", content: { headline: "<script>alert(1)</script>" } }] };
        const html = (0, index_1.compile)(evil).result.compositionFiles["compositions/introduction.html"];
        (0, vitest_1.expect)(html).not.toContain("<script>alert(1)</script>");
        (0, vitest_1.expect)(html).toContain("&lt;script&gt;");
    });
    (0, vitest_1.it)("writes a project to disk and computes the source map correctly", () => {
        const dir = require("node:os").tmpdir() + "/hfm-test-" + Date.now();
        const { result } = (0, index_1.compile)(SPEC, { outDir: dir });
        const fs = require("node:fs");
        (0, vitest_1.expect)(fs.existsSync(dir + "/index.html")).toBe(true);
        (0, vitest_1.expect)(fs.existsSync(dir + "/compositions/introduction.html")).toBe(true);
        const sm = result.sourceMap;
        (0, vitest_1.expect)(sm.totalFrames).toBe(30 * 3 + 30 * 2.8 + 30 * 2.4);
        (0, vitest_1.expect)(sm.scenes[0].component).toBe("product-hero");
    });
});
//# sourceMappingURL=compile.test.js.map