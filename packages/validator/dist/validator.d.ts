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
export type DiagnosticCode = "HF_ROOT_MISSING_ATTR" | "HF_CLIP_MISSING_ATTR" | "HF_TIMELINE_NOT_PAUSED" | "HF_TIMELINE_NOT_REGISTERED" | "HF_COMPOSITION_SRC_MISSING" | "DET_DATE_NOW" | "DET_MATH_RANDOM" | "DET_NETWORK_FETCH" | "DET_REMOTE_SCRIPT" | "DET_UNRESOLVED_FONT" | "DET_ASYNC_LAYOUT";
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
    clips: Array<{
        start: number;
        duration: number;
        trackIndex: number;
        hasRegion?: boolean;
    }>;
    scripts: string[];
    determinismRisks: DiagnosticCode[];
    networkRequests: string[];
}
/**
 * Scan a HyperFrames HTML string for structural and determinism problems.
 * `html` may be a root composition or a sub-composition; pass `file` for context.
 */
export declare function validateHtml(html: string, file?: string): ValidationReport;
//# sourceMappingURL=validator.d.ts.map