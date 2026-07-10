/** Exit-code contract (PRD §31.3). */
export declare const EXIT: {
    readonly SUCCESS: 0;
    readonly GENERAL_FAILURE: 1;
    readonly INVALID_INPUT: 2;
    readonly VALIDATION_FAILURE: 3;
    readonly PARITY_FAILURE: 4;
    readonly DETERMINISM_FAILURE: 5;
    readonly MISSING_DEPENDENCY: 6;
    readonly REGISTRY_FAILURE: 7;
    readonly COMPILATION_FAILURE: 8;
};
export interface GlobalOptions {
    json?: boolean;
    yes?: boolean;
    noInput?: boolean;
    strict?: boolean;
    output?: string;
    project?: string;
    registry?: string;
    offline?: boolean;
    from?: string;
}
export declare function parseGlobalArgs(argv: string[]): {
    args: string[];
    opts: GlobalOptions;
};
export declare function out(data: unknown, opts: GlobalOptions): void;
//# sourceMappingURL=cli-common.d.ts.map