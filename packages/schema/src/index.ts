import { SCHEMA_VERSION } from "./types";

export * from "./types";
export * from "./validate";

export const SCHEMA_FILES = {
  compositionSpec: "composition-spec.json",
  motionContract: "motion-contract.json",
  parityManifest: "parity-manifest.json",
} as const;

export const CURRENT_SCHEMA_VERSION = SCHEMA_VERSION;
