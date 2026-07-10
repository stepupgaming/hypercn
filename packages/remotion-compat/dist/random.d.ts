/**
 * Seeded pseudo-random number generation for deterministic animation.
 *
 * Exact ports must not use unseeded `Math.random()`. Remotion's `random(seed)`
 * produces a deterministic stream from a numeric or string seed. We provide a
 * mulberry32 PRNG with a string-hash (xmur3) so a port can reproduce the same
 * sequence the upstream component used, provided it pins the same algorithm
 * version (PRD §17.1).
 */
export declare class SeededRandom {
    private next;
    constructor(seed: number | string);
    /** Float in [0, 1). */
    nextFloat(): number;
    /** Float in [min, max). */
    range(min: number, max: number): number;
    /** Integer in [min, max]. */
    int(min: number, max: number): number;
    pick<T>(arr: readonly T[]): T;
}
/**
 * Stateless convenience matching Remotion's `random(seed)`.
 * `seed` may be a number, string, or array of (number|string) seeds.
 * Returns a deterministic float in [0, 1).
 */
export declare function random(seed: number | string | Array<number | string>): number;
//# sourceMappingURL=random.d.ts.map