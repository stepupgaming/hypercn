"use strict";
/**
 * Color parsing and interpolation, matching Remotion's `interpolateColor`
 * (default sRGB space; linear-space option available). Exact ports must use
 * the same color space the upstream component used, so both are provided.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseColor = parseColor;
exports.interpolateColor = interpolateColor;
function parseColor(input) {
    const s = input.trim();
    if (s.startsWith("#")) {
        const hex = s.slice(1);
        if (hex.length === 3) {
            const r = parseInt(hex[0] + hex[0], 16);
            const g = parseInt(hex[1] + hex[1], 16);
            const b = parseInt(hex[2] + hex[2], 16);
            return [r, g, b, 1];
        }
        if (hex.length === 6 || hex.length === 8) {
            const r = parseInt(hex.slice(0, 2), 16);
            const g = parseInt(hex.slice(2, 4), 16);
            const b = parseInt(hex.slice(4, 6), 16);
            const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
            return [r, g, b, a];
        }
        throw new Error(`parseColor: unsupported hex color "${s}"`);
    }
    const m = s.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
        const parts = m[1].split(/[,/]/).map((p) => parseFloat(p.trim()));
        const [r, g, b] = parts;
        const a = parts.length >= 4 ? parts[3] : 1;
        return [r, g, b, a];
    }
    throw new Error(`parseColor: unsupported color "${s}"`);
}
function srgbToLinear(c) {
    const cs = c / 255;
    return cs <= 0.04045 ? cs / 12.92 : Math.pow((cs + 0.055) / 1.055, 2.4);
}
function linearToSrgb(c) {
    const v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, v)) * 255);
}
function lerp(a, b, t) {
    return a + (b - a) * t;
}
/**
 * Interpolate between two color strings. Returns an `rgba(...)` string.
 */
function interpolateColor(from, to, progress, space = "srgb") {
    const a = parseColor(from);
    const b = parseColor(to);
    const mix = (i) => {
        if (space === "linear") {
            return linearToSrgb(lerp(srgbToLinear(a[i]), srgbToLinear(b[i]), progress));
        }
        return Math.round(lerp(a[i], b[i], progress));
    };
    const alpha = lerp(a[3], b[3], progress);
    return `rgba(${mix(0)}, ${mix(1)}, ${mix(2)}, ${alpha.toFixed(3)})`;
}
//# sourceMappingURL=color.js.map