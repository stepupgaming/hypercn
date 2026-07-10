import { describe, it, expect } from "vitest";
import { validateHtml, inspectHtml } from "./index";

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

describe("validator", () => {
  it("accepts a well-formed deterministic composition", () => {
    const r = validateHtml(GOOD, "good.html");
    expect(r.valid).toBe(true);
    expect(r.diagnostics).toHaveLength(0);
  });

  it("flags missing root attributes, clip attributes, non-paused timeline", () => {
    const r = validateHtml(BAD, "bad.html");
    expect(r.valid).toBe(false);
    const codes = r.diagnostics.map((d) => d.code);
    expect(codes).toContain("HF_ROOT_MISSING_ATTR");
    expect(codes).toContain("HF_CLIP_MISSING_ATTR");
    expect(codes).toContain("HF_TIMELINE_NOT_PAUSED");
  });

  it("detects determinism violations", () => {
    const r = validateHtml(BAD, "bad.html");
    const codes = r.diagnostics.map((d) => d.code);
    expect(codes).toContain("DET_DATE_NOW");
    expect(codes).toContain("DET_MATH_RANDOM");
    expect(codes).toContain("DET_NETWORK_FETCH");
  });

  it("inspects structure of a good composition", () => {
    const info = inspectHtml(GOOD, "good.html");
    expect(info.compositionId).toBe("v");
    expect(info.width).toBe(1920);
    expect(info.height).toBe(1080);
    expect(info.fps).toBe(30);
    expect(info.clips).toHaveLength(1);
    expect(info.clips[0].duration).toBe(5);
    expect(info.determinismRisks).toHaveLength(0);
  });
});
