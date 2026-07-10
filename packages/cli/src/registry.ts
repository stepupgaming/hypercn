import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import type { MotionContract } from "@hfm/schema";

export interface RegistryEntry {
  /** Component id (directory name). */
  id: string;
  contract: MotionContract;
  /** Absolute path to the registry category directory. */
  dir: string;
  category: string;
}

const REGISTRY_ROOT = join(__dirname, "..", "..", "..", "registry");

/**
 * Load all registry entries by walking registry/<category>/<id>/motion-contract.json.
 * The CLI does NOT require a server: it reads local registry files (PRD §15.4).
 */
export function loadRegistry(): RegistryEntry[] {
  const entries: RegistryEntry[] = [];
  if (!existsSync(REGISTRY_ROOT)) return entries;
  for (const category of readdirSync(REGISTRY_ROOT)) {
    const catDir = join(REGISTRY_ROOT, category);
    if (!statSync(catDir).isDirectory()) continue;
    for (const id of readdirSync(catDir)) {
      const dir = join(catDir, id);
      const contractPath = join(dir, "motion-contract.json");
      if (!existsSync(contractPath)) continue;
      try {
        const contract = JSON.parse(readFileSync(contractPath, "utf8")) as MotionContract;
        entries.push({ id, contract, dir, category });
      } catch {
        // skip malformed contracts
      }
    }
  }
  return entries;
}

export function findEntry(id: string): RegistryEntry | undefined {
  return loadRegistry().find((e) => e.id === id);
}
