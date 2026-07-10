import { type GlobalOptions } from "./cli-common";
/**
 * Parity command group.
 *
 * Real cross-engine gate (PRD §19): for an exact-port, render the Remotion
 * source to parity/reference.mp4 and the HyperFrames port to parity/candidate.mp4,
 * then compare with ffmpeg SSIM ("All", the metric the remotion-to-hyperframes
 * corpus calibrates its 0.95 threshold against). MP4-vs-MP4 unifies color space
 * and strips alpha so the comparison measures translation fidelity, not encoder diffs.
 *
 * `hfm parity test <id> --self` runs the original deterministic zero-tolerance
 * engine as a sanity check on the comparator/hasher.
 */
export declare function cmdParity(rest: string[], opts: GlobalOptions): number;
//# sourceMappingURL=commands-parity.d.ts.map