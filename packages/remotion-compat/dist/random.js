"use strict";
/**
 * Seeded pseudo-random number generation for deterministic animation.
 *
 * Exact ports must not use unseeded `Math.random()`. Remotion's `random(seed)`
 * produces a deterministic stream from a numeric or string seed. We provide a
 * mulberry32 PRNG with a string-hash (xmur3) so a port can reproduce the same
 * sequence the upstream component used, provided it pins the same algorithm
 * version (PRD §17.1).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SeededRandom = void 0;
exports.random = random;
function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
        h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    return () => {
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        h ^= h >>> 16;
        return h >>> 0;
    };
}
function mulberry32(a) {
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
class SeededRandom {
    constructor(seed) {
        const s = typeof seed === "string" ? xmur3(seed)() : seed >>> 0;
        this.next = mulberry32(s);
    }
    /** Float in [0, 1). */
    nextFloat() {
        return this.next();
    }
    /** Float in [min, max). */
    range(min, max) {
        return min + (max - min) * this.next();
    }
    /** Integer in [min, max]. */
    int(min, max) {
        return Math.floor(this.range(min, max + 1));
    }
    pick(arr) {
        return arr[Math.floor(this.next() * arr.length)];
    }
}
exports.SeededRandom = SeededRandom;
/**
 * Stateless convenience matching Remotion's `random(seed)`.
 * `seed` may be a number, string, or array of (number|string) seeds.
 * Returns a deterministic float in [0, 1).
 */
function random(seed) {
    const key = Array.isArray(seed) ? seed.join("-") : seed.toString();
    return new SeededRandom(key).nextFloat();
}
//# sourceMappingURL=random.js.map