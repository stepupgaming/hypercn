import { describe, it, expect } from "vitest";
import {
  validateAgainstSchema,
  loadSchemaFile,
  SCHEMA_FILES,
} from "./index";

describe("minimal JSON schema validator", () => {
  it("accepts a valid composition spec", () => {
    const schema = loadSchemaFile(SCHEMA_FILES.compositionSpec);
    const spec = {
      schemaVersion: 1,
      video: { id: "t", width: 1080, height: 1920, fps: 30 },
      scenes: [{ id: "a", use: "product-hero" }],
    };
    const r = validateAgainstSchema(spec, schema);
    expect(r.valid).toBe(true);
  });

  it("rejects unknown extra properties", () => {
    const schema = loadSchemaFile(SCHEMA_FILES.compositionSpec);
    const spec = {
      schemaVersion: 1,
      video: { id: "t", width: 1080, height: 1920, fps: 30 },
      scenes: [{ id: "a", use: "product-hero" }],
      bogus: 1,
    };
    const r = validateAgainstSchema(spec, schema);
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => /additional property/.test(e.message))).toBe(true);
  });

  it("rejects wrong schemaVersion const", () => {
    const schema = loadSchemaFile(SCHEMA_FILES.compositionSpec);
    const spec = {
      schemaVersion: 2,
      video: { id: "t", width: 1080, height: 1920, fps: 30 },
      scenes: [{ id: "a", use: "product-hero" }],
    };
    expect(validateAgainstSchema(spec, schema).valid).toBe(false);
  });

  it("validates a motion contract with exact-port provenance", () => {
    const schema = loadSchemaFile(SCHEMA_FILES.motionContract);
    const contract = {
      schemaVersion: 1,
      name: "kinetic-headline",
      version: "1.0.0",
      kind: "component",
      provenance: { class: "exact-port", sourceProject: "remocn", sourceCommit: "abc", sourceComponent: "kinetic-headline" },
    };
    expect(validateAgainstSchema(contract, schema).valid).toBe(true);
  });

  it("rejects a bad provenance class enum", () => {
    const schema = loadSchemaFile(SCHEMA_FILES.motionContract);
    const contract = {
      schemaVersion: 1,
      name: "x",
      version: "1.0.0",
      kind: "component",
      provenance: { class: "totally-fake" },
    };
    const r = validateAgainstSchema(contract, schema);
    expect(r.valid).toBe(false);
  });

  it("enforces rgbaTolerance const 0 in parity manifest", () => {
    const schema = loadSchemaFile(SCHEMA_FILES.parityManifest);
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
    expect(validateAgainstSchema(manifest, schema).valid).toBe(false);
  });
});
