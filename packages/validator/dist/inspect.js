"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateHtml = void 0;
exports.inspectHtml = inspectHtml;
const validator_1 = require("./validator");
Object.defineProperty(exports, "validateHtml", { enumerable: true, get: function () { return validator_1.validateHtml; } });
/**
 * Inspect a HyperFrames composition and return a structured, machine-readable
 * summary (PRD §11.3). Used by `hfm inspect --json`.
 */
function inspectHtml(html, file = "composition.html") {
    const report = (0, validator_1.validateHtml)(html, file);
    const result = {
        clips: [],
        scripts: [],
        determinismRisks: report.diagnostics
            .filter((d) => d.category === "determinism")
            .map((d) => d.code),
        networkRequests: [],
    };
    const root = html.match(/<div[^>]*id=["']root["'][^>]*data-composition-id=["']([^"']+)["'][^>]*>/i);
    if (root)
        result.compositionId = root[1];
    const id = root?.[0];
    if (id) {
        const w = id.match(/data-width=["'](\d+)["']/);
        const h = id.match(/data-height=["'](\d+)["']/);
        const fps = id.match(/data-fps=["'](\d+)["']/);
        if (w)
            result.width = Number(w[1]);
        if (h)
            result.height = Number(h[1]);
        if (fps)
            result.fps = Number(fps[1]);
    }
    const clipRe = /class=["'][^"']*\bclip\b[^"']*["'][^>]*>/gi;
    let m;
    while ((m = clipRe.exec(html))) {
        const tag = m[0];
        const start = num(tag, "data-start");
        const dur = num(tag, "data-duration");
        const track = num(tag, "data-track-index");
        const hasRegion = /@hfm:start/.test(html);
        result.clips.push({ start, duration: dur, trackIndex: track, hasRegion });
    }
    const scriptRe = /<script[^>]*>([\s\S]*?)<\/script>/gi;
    while ((m = scriptRe.exec(html))) {
        if (m[1].trim())
            result.scripts.push(m[1].trim().slice(0, 200));
    }
    const netRe = /\b(fetch|XMLHttpRequest|new\s+WebSocket)\b/g;
    while ((m = netRe.exec(html)))
        result.networkRequests.push(m[1]);
    return result;
}
function num(tag, attr) {
    const m = tag.match(new RegExp(attr + '=["\']([-\\d.]+)["\']'));
    return m ? Number(m[1]) : NaN;
}
//# sourceMappingURL=inspect.js.map