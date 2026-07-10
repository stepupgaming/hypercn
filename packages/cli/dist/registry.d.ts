import type { MotionContract } from "@hfm/schema";
export interface RegistryEntry {
    /** Component id (directory name). */
    id: string;
    contract: MotionContract;
    /** Absolute path to the registry category directory. */
    dir: string;
    category: string;
}
/**
 * Load all registry entries by walking registry/<category>/<id>/motion-contract.json.
 * The CLI does NOT require a server: it reads local registry files (PRD §15.4).
 */
export declare function loadRegistry(): RegistryEntry[];
export declare function findEntry(id: string): RegistryEntry | undefined;
//# sourceMappingURL=registry.d.ts.map