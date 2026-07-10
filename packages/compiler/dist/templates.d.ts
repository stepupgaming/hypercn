import type { MotionContract, SceneSpec } from "@hfm/schema";
export interface CompileContext {
    specVideoId: string;
    fps: number;
    width: number;
    height: number;
    theme?: Record<string, string>;
}
export interface ComponentTemplate {
    /** Component id, e.g. "product-hero". */
    id: string;
    contract: MotionContract;
    /**
     * Generate the scene body HTML + GSAP timeline JS for a given scene spec.
     * Must emit deterministic, seekable HyperFrames markup:
     *  - root clip element with class="clip" + data-start/data-duration/data-track-index
     *  - a paused GSAP timeline registered on window.__timelines
     */
    render(scene: SceneSpec, ctx: CompileContext): {
        html: string;
        timelineJs: string;
    };
}
export declare const COMPONENT_TEMPLATES: Record<string, ComponentTemplate>;
//# sourceMappingURL=templates.d.ts.map