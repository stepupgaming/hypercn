"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const index_1 = require("./index");
(0, vitest_1.describe)("minimal JSON schema validator", () => {
    (0, vitest_1.it)("accepts a valid composition spec", () => {
        const schema = (0, index_1.loadSchemaFile)(index_1.SCHEMA_FILES.compositionSpec);
        const spec = {
            schemaVersion: 1,
            video: { id: "t", width: 1080, height: 1920, fps: 30 },
            scenes: [{ id: "a", use: "product-hero" }],
        };
        const r = (0, index_1.validateAgainstSchema)(spec, schema);
        (0, vitest_1.expect)(r.valid).toBe(true);
    });
    (0, vitest_1.it)("rejects unknown extra properties", () => {
        const schema = (0, index_1.loadSchemaFile)(index_1.SCHEMA_FILES.compositionSpec);
        const spec = {
            schemaVersion: 1,
            video: { id: "t", width: 1080, height: 1920, fps: 30 },
            scenes: [{ id: "a", use: "product-hero" }],
            bogus: 1,
        };
        const r = (0, index_1.validateAgainstSchema)(spec, schema);
        (0, vitest_1.expect)(r.valid).toBe(false);
        (0, vitest_1.expect)(r.errors.some((e) => /additional property/.test(e.message))).toBe(true);
    });
    (0, vitest_1.it)("rejects wrong schemaVersion const", () => {
        const schema = (0, index_1.loadSchemaFile)(index_1.SCHEMA_FILES.compositionSpec);
        const spec = {
            schemaVersion: 2,
            video: { id: "t", width: 1080, height: 1920, fps: 30 },
            scenes: [{ id: "a", use: "product-hero" }],
        };
        (0, vitest_1.expect)((0, index_1.validateAgainstSchema)(spec, schema).valid).toBe(false);
    });
    (0, vitest_1.it)("validates a motion contract with exact-port provenance", () => {
        const schema = (0, index_1.loadSchemaFile)(index_1.SCHEMA_FILES.motionContract);
        const contract = {
            schemaVersion: 1,
            name: "kinetic-headline",
            version: "1.0.0",
            kind: "component",
            provenance: { class: "exact-port", sourceProject: "remocn", sourceCommit: "abc", sourceComponent: "kinetic-headline" },
        };
        (0, vitest_1.expect)((0, index_1.validateAgainstSchema)(contract, schema).valid).toBe(true);
    });
    (0, vitest_1.it)("rejects a bad provenance class enum", () => {
        const schema = (0, index_1.loadSchemaFile)(index_1.SCHEMA_FILES.motionContract);
        const contract = {
            schemaVersion: 1,
            name: "x",
            version: "1.0.0",
            kind: "component",
            provenance: { class: "totally-fake" },
        };
        const r = (0, index_1.validateAgainstSchema)(contract, schema);
        (0, vitest_1.expect)(r.valid).toBe(false);
    });
    (0, vitest_1.it)("enforces rgbaTolerance const 0 in parity manifest", () => {
        const schema = (0, index_1.loadSchemaFile)(index_1.SCHEMA_FILES.parityManifest);
        const manifest = {
            schemaVersion: 1,
            component: "x",
            baselineId: "b",
            resolution: { width: 1920, height: 1080 },
            fps: 30,
            frames: 120,
            fixtures: ["default"],
            toolchain: {},
            parityGate: { rgbaTolerance: 2, temporal: true, audioPcm: false, repeatRender: true },
        };
        (0, vitest_1.expect)((0, index_1.validateAgainstSchema)(manifest, schema).valid).toBe(false);
    });
});
//# sourceMappingURL=validate.test.js.map