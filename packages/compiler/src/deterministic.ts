/**
 * Deterministic output helpers (PRD §16.3 / §16.4).
 *
 * All generated identifiers, ordering, and floating-point serialization must be
 * stable across runs so the compiler produces byte-identical source files given
 * the same spec + lockfile + compiler version. No `Math.random()` in output
 * generation.
 */

/** Stable string hash (FNV-1a) for deterministic ID derivation. */
export function stableHash(input: string): string {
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
export function deriveId(spec: { video: { id: string } }, sceneId: string, key: string): string {
  return `hfm-${stableHash(`${spec.video.id}:${sceneId}:${key}`)}`;
}

/** Stable floating-point serialization: consistent number of decimals, no sci notation. */
export function fmt(n: number, decimals = 4): string {
  if (!Number.isFinite(n)) return "0";
  // Round half away from zero to a fixed precision, then trim trailing zeros.
  const factor = 10 ** decimals;
  const rounded = Math.round(n * factor) / factor;
  let s = rounded.toFixed(decimals);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s;
}

/** Deterministic CSS color string from hex (no OS-dependent formatting). */
export function cssColor(hex: string): string {
  return hex.trim();
}

/** Seconds string -> frames (deterministic, rounded). */
export function durationToFrames(seconds: number, fps: number): number {
  return Math.round(seconds * fps);
}

/** Stable JSON serialization with sorted keys (deterministic regardless of insertion order). */
export function stableJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}
function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v as Record<string, unknown>).sort()) {
      out[k] = sortKeys((v as Record<string, unknown>)[k]);
    }
    return out;
  }
  return v;
}
