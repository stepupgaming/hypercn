"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_1 = require("./index");
const GOOD = `<!doctype html>
<html><head><script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script></head>
<body>
<div id="root" data-composition-id="v" data-start="0" data-width="1920" data-height="1080" data-fps="30">
  <section class="clip hfm-hero" data-start="0" data-duration="5" data-track-index="0">Hi</section>
</div>
<script>
  const tl = gsap.timeline({ paused: true });
  tl.from("#root", { opacity: 0 });
  window.__timelines = window.__timelines || {};
  window.__timelines["v"] = tl;
</script>
</body></html>`;
const BAD = `<div id="root" data-width="100">
  <div class="clip" data-start="0">no duration</div>
  <script>
    const t = gsap.timeline({ paused: false });
    const now = Date.now();
    const r = Math.random();
    fetch("https://api.example.com/x");
  </script>
</div>`;
(0, vitest_1.describe)("validator", () => {
    (0, vitest_1.it)("accepts a well-formed deterministic composition", () => {
        const r = (0, index_1.validateHtml)(GOOD, "good.html");
        (0, vitest_1.expect)(r.valid).toBe(true);
        (0, vitest_1.expect)(r.diagnostics).toHaveLength(0);
    });
    (0, vitest_1.it)("flags missing root attributes, clip attributes, non-paused timeline", () => {
        const r = (0, index_1.validateHtml)(BAD, "bad.html");
        (0, vitest_1.expect)(r.valid).toBe(false);
        const codes = r.diagnostics.map((d) => d.code);
        (0, vitest_1.expect)(codes).toContain("HF_ROOT_MISSING_ATTR");
        (0, vitest_1.expect)(codes).toContain("HF_CLIP_MISSING_ATTR");
        (0, vitest_1.expect)(codes).toContain("HF_TIMELINE_NOT_PAUSED");
    });
    (0, vitest_1.it)("detects determinism violations", () => {
        const r = (0, index_1.validateHtml)(BAD, "bad.html");
        const codes = r.diagnostics.map((d) => d.code);
        (0, vitest_1.expect)(codes).toContain("DET_DATE_NOW");
        (0, vitest_1.expect)(codes).toContain("DET_MATH_RANDOM");
        (0, vitest_1.expect)(codes).toContain("DET_NETWORK_FETCH");
    });
    (0, vitest_1.it)("inspects structure of a good composition", () => {
        const info = (0, index_1.inspectHtml)(GOOD, "good.html");
        (0, vitest_1.expect)(info.compositionId).toBe("v");
        (0, vitest_1.expect)(info.width).toBe(1920);
        (0, vitest_1.expect)(info.height).toBe(1080);
        (0, vitest_1.expect)(info.fps).toBe(30);
        (0, vitest_1.expect)(info.clips).toHaveLength(1);
        (0, vitest_1.expect)(info.clips[0].duration).toBe(5);
        (0, vitest_1.expect)(info.determinismRisks).toHaveLength(0);
    });
});
//# sourceMappingURL=validator.test.js.map