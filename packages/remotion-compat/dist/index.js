"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.COMPAT_TARGET = void 0;
__exportStar(require("./interpolate"), exports);
__exportStar(require("./easing"), exports);
__exportStar(require("./spring"), exports);
__exportStar(require("./color"), exports);
__exportStar(require("./random"), exports);
const pkg = require("../package.json");
/**
 * Pinned upstream source-version compatibility record (PRD §17.1).
 *
 * Exact ports must declare which Remotion version + Remocn commit their
 * behavior reproduces. The compat package itself is versioned independently;
 * this constant is the default upstream pin the function implementations
 * currently match. A port may override per-component via its motion-contract.
 */
exports.COMPAT_TARGET = {
    /** Remotion version whose animation semantics these functions reproduce. */
    remotion: "4.0.0",
    /** HyperFrames Motion Kit compat package version. */
    compat: pkg.version,
    /**
     * Per-function notes. Exact ports should assert these semantics in their
     * function-level compatibility tests (PRD §17.2) before any visual test.
     */
    functions: [
        "interpolate",
        "Easing.cubicBezier",
        "Easing.outBack",
        "spring(damped-harmonic-oscillator)",
        "interpolateColor(srgb|linear)",
        "random(seeded-mulberry32)",
    ],
};
//# sourceMappingURL=index.js.map