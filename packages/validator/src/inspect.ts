import type { DiagnosticCode, Diagnostic, InspectionResult, ValidationReport } from "./validator";
import { validateHtml } from "./validator";

/**
 * Inspect a HyperFrames composition and return a structured, machine-readable
 * summary (PRD §11.3). Used by `hfm inspect --json`.
 */
export function inspectHtml(html: string, file = "composition.html"): InspectionResult {
  const report = validateHtml(html, file);
  const result: InspectionResult = {
    clips: [],
    scripts: [],
    determinismRisks: report.diagnostics
      .filter((d) => d.category === "determinism")
      .map((d) => d.code as DiagnosticCode),
    networkRequests: [],
  };

  const root = html.match(/<div[^>]*id=["']root["'][^>]*data-composition-id=["']([^"']+)["'][^>]*>/i);
  if (root) result.compositionId = root[1];
  const id = root?.[0];
  if (id) {
    const w = id.match(/data-width=["'](\d+)["']/);
    const h = id.match(/data-height=["'](\d+)["']/);
    const fps = id.match(/data-fps=["'](\d+)["']/);
    if (w) result.width = Number(w[1]);
    if (h) result.height = Number(h[1]);
    if (fps) result.fps = Number(fps[1]);
  }

  const clipRe = /class=["'][^"']*\bclip\b[^"']*["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = clipRe.exec(html))) {
    const tag = m[0];
    const start = num(tag, "data-start");
    const dur = num(tag, "data-duration");
    const track = num(tag, "data-track-index");
    const hasRegion = /@hfm:start/.test(html);
    result.clips.push({ start, duration: dur, trackIndex: track, hasRegion });
  }

  const scriptRe = /<script[^>]*>([\s\S]*?)<\/script>/gi;
  while ((m = scriptRe.exec(html))) {
    if (m[1].trim()) result.scripts.push(m[1].trim().slice(0, 200));
  }

  const netRe = /\b(fetch|XMLHttpRequest|new\s+WebSocket)\b/g;
  while ((m = netRe.exec(html))) result.networkRequests.push(m[1]);

  return result;
}

function num(tag: string, attr: string): number {
  const m = tag.match(new RegExp(attr + '=["\']([-\\d.]+)["\']'));
  return m ? Number(m[1]) : NaN;
}

export type { Diagnostic, DiagnosticCode, InspectionResult, ValidationReport };
export { validateHtml };
