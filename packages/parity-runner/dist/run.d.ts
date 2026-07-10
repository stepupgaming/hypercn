import type { ParityManifest } from "@hfm/schema";
export interface ParityRunOptions {
    referenceDir: string;
    candidateDir: string;
    outDir?: string;
    /** When true, also assert that two candidate renders are byte-identical (repeat-render). */
    repeatRender?: boolean;
    candidateDirB?: string;
}
export interface ParityRunReport {
    passed: boolean;
    component: string;
    resolution: {
        width: number;
        height: number;
    };
    fps: number;
    frames: number;
    fixtures: string[];
    frameMismatches: number;
    differingPixels: number;
    differingBytes: number;
    timingMismatches: number;
    audioSampleMismatches: number;
    repeatRenderMismatches: number;
    firstMismatch?: {
        frame: string;
        x: number;
        y: number;
    };
}
/**
 * Run the exact-parity gate over a reference/candidate frame directory.
 *
 * Pass condition (PRD §19.3/§19.4): every frame has `differingBytes === 0`.
 * No tolerance, threshold, SSIM, blur, or ignored regions are ever applied.
 * Reference frames are immutable once approved; changing them requires an
 * explicit command + new provenance record.
 */
export declare function runParity(manifest: ParityManifest, opts: ParityRunOptions): ParityRunReport;
//# sourceMappingURL=run.d.ts.map