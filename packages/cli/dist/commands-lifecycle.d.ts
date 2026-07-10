import { type GlobalOptions } from "./cli-common";
/**
 * `hfm status` / `hfm diff` — track managed regions (PRD §14.2).
 *
 * We detect @hfm:start/@hfm:end markers and hash their contents. `diff` shows
 * whether a managed region was edited outside the compiler; `status` summarizes
 * project state. `adopt`/`eject` are stubs that would re-import or detach a
 * region (documented, not yet wired to the registry round-trip).
 */
export declare function cmdStatus(opts: GlobalOptions): number;
export declare function cmdDiff(opts: GlobalOptions): number;
export declare function cmdAdopt(opts: GlobalOptions): number;
export declare function cmdEject(opts: GlobalOptions): number;
//# sourceMappingURL=commands-lifecycle.d.ts.map