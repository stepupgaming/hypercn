import { describe, it, expect } from "vitest";
import { compile } from "./index";
import type { CompositionSpec } from "@hfm/schema";

const SPEC: CompositionSpec = {
  schemaVersion: 1,
  video: { id: "gemmy-launch", width: 1080, height: 1920, fps: 30, theme: "midnight-ai" },
  defaults: { transition: { use: "soft-push", duration: "0.45s" }, motion: { energy: "medium", style: "premium" } },
  scenes: [
    { id: "introduction", use: "product-hero", duration: 3.0, content: { eyebrow: "Introducing", headline: "Gemmy Studio", description: "Autonomous content production." }, motion: { entrance: "blur-rise", camera: "slow-push" } },
    { id: "hook", use: "kinetic-headline", duration: 2.8, content: { headline: "Build the pipeline" }, motion: { staggerSeconds: 0.04 } },
    { id: "conclusion", use: "final-call-to-action", duration: 2.4, content: { headline: "Build the entire pipeline.", action: "Start creating." } },
  ],
};

describe("compiler", () => {
  it("produces a valid HyperFrames root composition", () => {
    const { result, errors } = compile(SPEC);
    expect(errors).toHaveLength(0);
    const root = result.rootHtml;
    expect(root).toContain('data-composition-id="gemmy-launch"');
    expect(root).toContain('data-width="1080"');
    expect(root).toContain('data-height="1920"');
    expect(root).toContain('class="clip"');
    expect(root).toContain('data-composition-src="compositions/introduction.html"');
    // GSAP loaded + window.__timelines used in sub-compositions
    expect(result.compositionFiles["compositions/introduction.html"]).toContain("window.__timelines");
    expect(result.compositionFiles["compositions/introduction.html"]).toContain("gsap.timeline({ paused: true })");
  });

  it("is deterministic — identical bytes across two compilations", () => {
    const a = compile(SPEC).result.rootHtml;
    const b = compile(SPEC).result.rootHtml;
    expect(a).toBe(b);
    const fa = compile(SPEC).result.compositionFiles["compositions/hook.html"];
    const fb = compile(SPEC).result.compositionFiles["compositions/hook.html"];
    expect(fa).toBe(fb);
  });

  it("emits managed regions with component markers", () => {
    const html = compile(SPEC).result.compositionFiles["compositions/introduction.html"];
    expect(html).toContain("<!-- @hfm:start component=product-hero");
    expect(html).toContain("@hfm:end -->");
  });

  it("reports an error for an unknown component", () => {
    const bad = { ...SPEC, scenes: [{ id: "x", use: "does-not-exist" }] };
    const { errors } = compile(bad);
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain("unknown component");
  });

  it("escapes HTML in slot content (no injection / no broken markup)", () => {
    const evil = { ...SPEC, scenes: [{ id: "introduction", use: "product-hero", content: { headline: "<script>alert(1)</script>" } }] };
    const html = compile(evil).result.compositionFiles["compositions/introduction.html"];
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("writes a project to disk and computes the source map correctly", () => {
    const dir = require("node:os").tmpdir() + "/hfm-test-" + Date.now();
    const { result } = compile(SPEC, { outDir: dir });
    const fs = require("node:fs");
    expect(fs.existsSync(dir + "/index.html")).toBe(true);
    expect(fs.existsSync(dir + "/compositions/introduction.html")).toBe(true);
    const sm = result.sourceMap as any;
    expect(sm.totalFrames).toBe(30 * 3 + 30 * 2.8 + 30 * 2.4);
    expect(sm.scenes[0].component).toBe("product-hero");
  });
});
