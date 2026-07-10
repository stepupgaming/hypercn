"use strict";
/**
 * Deterministic output helpers (PRD §16.3 / §16.4).
 *
 * All generated identifiers, ordering, and floating-point serialization must be
 * stable across runs so the compiler produces byte-identical source files given
 * the same spec + lockfile + compiler version. No `Math.random()` in output
 * generation.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.stableHash = stableHash;
exports.deriveId = deriveId;
exports.fmt = fmt;
exports.cssColor = cssColor;
exports.durationToFrames = durationToFrames;
exports.stableJson = stableJson;
/** Stable string hash (FNV-1a) for deterministic ID derivation. */
function stableHash(input) {
    let h = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
        h ^= input.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
}
/**
 * Deterministic identifier for a scene/element. Derived from a fixed seed
 * (project + scene id + key) so recompiles produce identical names.
 */
function deriveId(spec, sceneId, key) {
    return `hfm-${stableHash(`${spec.video.id}:${sceneId}:${key}`)}`;
}
/** Stable floating-point serialization: consistent number of decimals, no sci notation. */
function fmt(n, decimals = 4) {
    if (!Number.isFinite(n))
        return "0";
    // Round half away from zero to a fixed precision, then trim trailing zeros.
    const factor = 10 ** decimals;
    const rounded = Math.round(n * factor) / factor;
    let s = rounded.toFixed(decimals);
    if (s.includes("."))
        s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s;
}
/** Deterministic CSS color string from hex (no OS-dependent formatting). */
function cssColor(hex) {
    return hex.trim();
}
/** Seconds string -> frames (deterministic, rounded). */
function durationToFrames(seconds, fps) {
    return Math.round(seconds * fps);
}
/** Stable JSON serialization with sorted keys (deterministic regardless of insertion order). */
function stableJson(value) {
    return JSON.stringify(sortKeys(value));
}
function sortKeys(v) {
    if (Array.isArray(v))
        return v.map(sortKeys);
    if (v && typeof v === "object") {
        const out = {};
        for (const k of Object.keys(v).sort()) {
            out[k] = sortKeys(v[k]);
        }
        return out;
    }
    return v;
}
//# sourceMappingURL=deterministic.js.map