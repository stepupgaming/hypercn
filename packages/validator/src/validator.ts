/**
 * Static validation + determinism scan for HyperFrames compositions.
 *
 * Two categories of diagnostics:
 *  - TECHNICAL: malformed HyperFrames structure (missing data-* attributes, etc.)
 *  - DETERMINISM: nondeterministic patterns that break repeat-render parity
 *    (Date.now(), unseeded Math.random(), render-time network fetches).
 *
 * Creative warnings (PRD §28) are intentionally out of scope for this package;
 * they belong to @hfm/creative-validator (future). Validator must never alter
 * exact-port parity status (PRD §28.2).
 */

export type DiagnosticCode =
  | "HF_ROOT_MISSING_ATTR"
  | "HF_CLIP_MISSING_ATTR"
  | "HF_TIMELINE_NOT_PAUSED"
  | "HF_TIMELINE_NOT_REGISTERED"
  | "HF_COMPOSITION_SRC_MISSING"
  | "DET_DATE_NOW"
  | "DET_MATH_RANDOM"
  | "DET_NETWORK_FETCH"
  | "DET_REMOTE_SCRIPT"
  | "DET_UNRESOLVED_FONT"
  | "DET_ASYNC_LAYOUT";

export type Severity = "error" | "warning";

export interface Diagnostic {
  code: DiagnosticCode;
  severity: Severity;
  category: "technical" | "determinism";
  message: string;
  /** 1-based line number when known. */
  line?: number;
  file?: string;
}

export interface ValidationReport {
  valid: boolean;
  diagnostics: Diagnostic[];
}

export interface InspectionResult {
  compositionId?: string;
  width?: number;
  height?: number;
  fps?: number;
  clips: Array<{ start: number; duration: number; trackIndex: number; hasRegion?: boolean }>;
  scripts: string[];
  determinismRisks: DiagnosticCode[];
  networkRequests: string[];
}

const DETERMINISM_NETWORK_CALLS = [
  /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/,
  /\bnavigator\.sendBeacon\b/,
  /\bnew\s+WebSocket\b/,
  /\bAudio\(['"]http/,
  /\bvideo\.(src|preload)/,
];

/**
 * Scan a HyperFrames HTML string for structural and determinism problems.
 * `html` may be a root composition or a sub-composition; pass `file` for context.
 */
export function validateHtml(html: string, file = "composition.html"): ValidationReport {
  const diagnostics: Diagnostic[] = [];
  const lines = html.split(/\r?\n/);

  // --- Structural: root composition element ---
  const rootMatch = html.match(/<div[^>]*id=["']root["'][^>]*>/i);
  if (rootMatch) {
    const rootTag = rootMatch[0];
    for (const attr of ["data-composition-id", "data-width", "data-height"]) {
      if (!rootTag.includes(attr)) {
        diagnostics.push(mk("HF_ROOT_MISSING_ATTR", "error", "technical", `root element missing ${attr}`, file, lineOf(lines, rootTag)));
      }
    }
  } else if (/data-composition-id=/.test(html)) {
    // sub-composition root may use a different tag; skip strict root check
  }

  // --- Structural: clips ---
  const clipRe = /class=["'][^"']*\bclip\b[^"']*["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = clipRe.exec(html))) {
    const tag = m[0];
    for (const attr of ["data-start", "data-duration", "data-track-index"]) {
      if (!tag.includes(attr)) {
        diagnostics.push(mk("HF_CLIP_MISSING_ATTR", "error", "technical", `clip element missing ${attr}`, file, lineOf(lines, tag)));
      }
    }
  }

  // --- Structural: composition src references ---
  const compSrcRe = /data-composition-src=["']([^"']+)["']/g;
  while ((m = compSrcRe.exec(html))) {
    const src = m[1];
    if (!src.endsWith(".html")) {
      diagnostics.push(mk("HF_COMPOSITION_SRC_MISSING", "warning", "technical", `composition src should reference an .html file: ${src}`, file));
    }
  }

  // --- GSAP timelines: must be paused and registered ---
  const timelineRe = /gsap\.timeline\s*\(([^)]*)\)/g;
  while ((m = timelineRe.exec(html))) {
    const args = m[1] ?? "";
    if (!/paused\s*:\s*true/.test(args)) {
      diagnostics.push(mk("HF_TIMELINE_NOT_PAUSED", "error", "technical", "GSAP timeline must be created with { paused: true }", file, lineOf(lines, m[0])));
    }
  }
  if (/gsap\.timeline/.test(html) && !/window\.__timelines/.test(html)) {
    diagnostics.push(mk("HF_TIMELINE_NOT_REGISTERED", "warning", "technical", "GSAP timeline created but not registered on window.__timelines", file));
  }

  // --- Determinism scan across the whole document ---
  scanDeterminism(html, file, diagnostics);

  return { valid: diagnostics.every((d) => d.severity !== "error"), diagnostics };
}

function scanDeterminism(html: string, file: string, diagnostics: Diagnostic[]): void {
  html.split(/\r?\n/).forEach((line, idx) => {
    if (/\bDate\.now\s*\(\s*\)/.test(line)) {
      diagnostics.push(mk("DET_DATE_NOW", "error", "determinism", "Date.now() breaks deterministic rendering", file, idx + 1));
    }
    if (/(^|[^.\w])Math\.random\s*\(\s*\)/.test(line) && !/\bseed/i.test(line)) {
      diagnostics.push(mk("DET_MATH_RANDOM", "error", "determinism", "unseeded Math.random() breaks deterministic rendering", file, idx + 1));
    }
    for (const re of DETERMINISM_NETWORK_CALLS) {
      if (re.test(line)) {
        diagnostics.push(mk("DET_NETWORK_FETCH", "error", "determinism", `render-time network call detected: ${re.source}`, file, idx + 1));
      }
    }
    if (/<script[^>]+src=["']https?:\/\//i.test(line) && !/gsap/i.test(line)) {
      diagnostics.push(mk("DET_REMOTE_SCRIPT", "warning", "determinism", `remote <script> in generated output (should be vendored): ${line.trim()}`, file, idx + 1));
    }
    if (/@import\s+url\(["']https?:/.test(line) || /url\(["']https?:\/\/[^"']*fonts\.googleapis/.test(line)) {
      diagnostics.push(mk("DET_UNRESOLVED_FONT", "error", "determinism", "network font import breaks canonical font parity", file, idx + 1));
    }
  });
}

function lineOf(lines: string[], nearTag: string): number | undefined {
  const idx = lines.findIndex((l) => l.includes(nearTag.slice(0, 40)));
  return idx >= 0 ? idx + 1 : undefined;
}

function mk(
  code: DiagnosticCode,
  severity: Severity,
  category: "technical" | "determinism",
  message: string,
  file: string,
  line?: number,
): Diagnostic {
  return { code, severity, category, message, line, file };
}
