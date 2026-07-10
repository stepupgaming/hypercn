import type { DiagnosticCode, Diagnostic, InspectionResult, ValidationReport } from "./validator";
import { validateHtml } from "./validator";
/**
 * Inspect a HyperFrames composition and return a structured, machine-readable
 * summary (PRD §11.3). Used by `hfm inspect --json`.
 */
export declare function inspectHtml(html: string, file?: string): InspectionResult;
export type { Diagnostic, DiagnosticCode, InspectionResult, ValidationReport };
export { validateHtml };
//# sourceMappingURL=inspect.d.ts.map