"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SCHEMA_VERSION = void 0;
exports.isProvenanceExactPort = isProvenanceExactPort;
exports.SCHEMA_VERSION = 1;
function isProvenanceExactPort(p) {
    return p.class === "exact-port";
}
//# sourceMappingURL=types.js.map