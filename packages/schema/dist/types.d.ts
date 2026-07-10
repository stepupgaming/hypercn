export declare const SCHEMA_VERSION: 1;
export type AspectRatio = "16:9" | "9:16" | "1:1" | "4:5";
export type ProvenanceClass = "exact-port" | "original" | "inspired-by" | "reinterpretation" | "experimental" | "parity-pending";
export type ArtifactKind = "primitive" | "component" | "scene" | "composition";
export type EnergyLevel = "low" | "medium" | "high";
export type MotionStyle = "restrained" | "confident" | "urgent" | "elegant" | "editorial" | "playful" | "technical" | "cinematic" | "energetic" | "minimal" | "premium";
export interface Provenance {
    class: ProvenanceClass;
    sourceProject?: string;
    sourceCommit?: string;
    sourceComponent?: string;
    license?: string;
    attribution?: string;
}
export interface SlotDef {
    type: "text" | "image" | "video" | "audio" | "list" | "color" | "number" | "boolean";
    required: boolean;
    maximumCharacters?: number;
    maximumCount?: number;
    default?: unknown;
}
export interface ControlDef {
    type: "enum" | "number" | "boolean" | "string";
    values?: string[];
    minimum?: number;
    maximum?: number;
    default?: unknown;
}
export interface DurationHint {
    recommendedSeconds: number;
    minimumSeconds: number;
    maximumSeconds: number;
}
export interface MotionContract {
    schemaVersion: number;
    name: string;
    version: string;
    kind: ArtifactKind;
    provenance: Provenance;
    intent?: string[];
    mood?: string[];
    formats?: AspectRatio[];
    duration?: DurationHint;
    slots?: Record<string, SlotDef>;
    controls?: Record<string, ControlDef>;
    constraints?: string[];
    compatibleTransitions?: string[];
    /** True when this is an exact port that must pass the zero-difference parity gate. */
    exactPort?: boolean;
}
export interface CompositionSpec {
    schemaVersion: number;
    video: {
        id: string;
        width: number;
        height: number;
        fps: number;
        theme?: string;
        durationPolicy?: "content-aware" | "fixed";
    };
    defaults?: {
        transition?: {
            use: string;
            duration: string;
        };
        motion?: {
            energy?: EnergyLevel;
            style?: MotionStyle;
            reducedMotionFallback?: boolean;
        };
    };
    scenes: SceneSpec[];
    designTokens?: DesignTokenSet;
}
export interface SceneSpec {
    id: string;
    use: string;
    duration?: number | "auto";
    content?: Record<string, unknown>;
    motion?: Record<string, unknown>;
}
export interface DesignTokenSet {
    colors?: Record<string, string>;
    typography?: Record<string, string>;
    shape?: Record<string, number>;
    motion?: Record<string, number | string>;
}
export interface ParityManifest {
    schemaVersion: number;
    component: string;
    baselineId: string;
    resolution: {
        width: number;
        height: number;
    };
    fps: number;
    frames: number;
    fixtures: string[];
    /** Per-fixture expected frame-hashes (filled by the parity lab, immutable once approved). */
    expectedHashes?: Record<string, string[]>;
    toolchain: {
        platform: string;
        chromium?: string;
        hyperframes?: string;
        remocnCommit?: string;
    };
    parityGate: {
        rgbaTolerance: 0;
        temporal: boolean;
        audioPcm: boolean;
        repeatRender: boolean;
    };
}
export declare function isProvenanceExactPort(p: Provenance): boolean;
//# sourceMappingURL=types.d.ts.map