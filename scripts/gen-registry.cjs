#!/usr/bin/env node
/**
 * Registry generator for HyperFrames Motion Kit.
 *
 * Emits, for each descriptor in DESCRIPTORS:
 *   registry/<kind>s/<id>/motion-contract.json
 *   registry/<kind>s/<id>/agent.md
 *   registry/<kind>s/<id>/README.md
 *   registry/<kind>s/<id>/src/index.js
 *   registry/<kind>s/<id>/parity/parity.json
 *   registry/<kind>s/<id>/license/NOTICE
 *   registry/<kind>s/<id>/fixtures/README.md   (only if descriptor.fixtures=true)
 *
 * Every emitted entry is HONEST about parity:
 *   - original / experimental / inspired-by entries are exactPort=false and
 *     provenance.class is NOT "exact-port".
 *   - Remocn-derived entries are provenance.class="parity-pending" and
 *     exactPort=false, with baselineId referencing a pinned (NOT-yet-captured)
 *     Remocn commit and status="pending-canonical-capture".
 *   - NO entry is ever labeled exact-port (no real Remocn baseline exists here).
 *
 * Run: node scripts/gen-registry.cjs   (idempotent; overwrites)
 */
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const REG = path.join(ROOT, "registry");

function kindDir(kind) {
  // primitives/components/scenes/compositions
  return kind === "composition" ? "compositions" : `${kind}s`;
}

function write(rel, content) {
  const full = path.join(REG, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
  return full;
}

function contractJson(d) {
  const c = {
    schemaVersion: 1,
    name: d.id,
    version: d.version || "1.0.0",
    kind: d.kind,
    provenance: d.provenance,
  };
  if (d.intent) c.intent = d.intent;
  if (d.mood) c.mood = d.mood;
  if (d.formats) c.formats = d.formats;
  if (d.duration) c.duration = d.duration;
  if (d.slots) c.slots = d.slots;
  if (d.controls) c.controls = d.controls;
  // Hard rule: never emit exactPort true unless an exact-port provenance class.
  c.exactPort = d.provenance.class === "exact-port";
  if (d.constraints) c.constraints = d.constraints;
  if (d.compatibleTransitions) c.compatibleTransitions = d.compatibleTransitions;
  return JSON.stringify(c, null, 2) + "\n";
}

function agentMd(d) {
  const prov =
    d.provenance.class === "parity-pending"
      ? `parity-pending (${d.provenance.sourceProject || "Remocn"}-inspired, ${d.provenance.license || "MIT"})`
      : d.provenance.class;
  const lines = [];
  lines.push(`# ${d.id}`);
  lines.push("");
  lines.push(`**Kind:** ${d.kind} · **Provenance:** ${prov}`);
  lines.push("");
  if (d.provenance.class === "parity-pending") {
    lines.push(
      "> STATUS: This is a reimplementation of " +
        `${d.provenance.sourceProject || "Remocn"}'s \`${d.provenance.sourceComponent || d.id}\`. ` +
        "It is **NOT** an `exact-port` until it passes the zero-difference RGBA parity gate " +
        "under the canonical toolchain (PRD §2.2). Until then its provenance class is " +
        "`parity-pending` and must not be relabeled.",
    );
    lines.push("");
  }
  if (d.purpose) {
    lines.push("## Purpose");
    lines.push(d.purpose);
    lines.push("");
  }
  if (d.good || d.bad) {
    if (d.good) {
      lines.push("## Good use cases");
      d.good.forEach((g) => lines.push(`- ${g}`));
      lines.push("");
    }
    if (d.bad) {
      lines.push("## Bad use cases");
      d.bad.forEach((g) => lines.push(`- ${g}`));
      lines.push("");
    }
  }
  if (d.slots) {
    lines.push("## Slots");
    for (const [k, v] of Object.entries(d.slots)) {
      const req = v.required ? "required" : "optional";
      const mc = v.maximumCharacters ? ` (<= ${v.maximumCharacters} chars)` : "";
      lines.push(`- \`${k}\` (${v.type}, ${req}${mc})`);
    }
    lines.push("");
  }
  if (d.controls) {
    lines.push("## Controls");
    for (const [k, v] of Object.entries(d.controls)) {
      if (v.type === "enum") lines.push(`- \`${k}\` (enum): ${v.values.join(" | ")} — default ${v.default}`);
      else if (v.type === "boolean") lines.push(`- \`${k}\` (bool): default ${v.default}`);
      else lines.push(`- \`${k}\` (${v.type}, ${v.minimum ?? "–"}..${v.maximum ?? "–"}): default ${v.default}`);
    }
    lines.push("");
  }
  if (d.constraints) {
    lines.push("## Constraints");
    d.constraints.forEach((s) => lines.push(`- ${s}`));
    lines.push("");
  }
  if (d.compatibleTransitions) {
    lines.push("## Compatible transitions");
    lines.push(d.compatibleTransitions.join(", "));
    lines.push("");
  }
  lines.push("## Render requirements");
  lines.push("- Deterministic; no `Date.now()`, no unseeded `Math.random()`, no network fonts (PRD §5.4).");
  lines.push("- Paused GSAP timeline registered on `window.__timelines`.");
  lines.push("");
  if (d.provenance.class === "parity-pending") {
    lines.push("## Exact-port path");
    lines.push("1. Pin the upstream Remocn commit (remocn#<sha>).");
    lines.push("2. Capture canonical lossless frames under the canonical toolchain.");
    lines.push("3. Port DOM/CSS/animation math; reproduce interpolate/spring exactly via @hfm/remotion-compat.");
    lines.push("4. Run `hfm parity test " + d.id + "` — zero differing RGBA bytes required.");
    lines.push('5. Only then set provenance.class = "exact-port" and exactPort = true.');
    lines.push("");
  }
  return lines.join("\n");
}

function readmeMd(d) {
  const prov =
    d.provenance.class === "parity-pending"
      ? `**parity-pending** (not yet an exact port — Remocn-inspired, ${d.provenance.license || "MIT"}).`
      : `\`${d.provenance.class}\`${d.provenance.class === "original" ? " — no upstream claim." : "."}`;
  return (
    `# ${d.id}\n\n` +
    `${d.kindDescription || "A HyperFrames Motion Kit " + d.kind + "."} ` +
    `Deterministic, paused-GSAP.\n\n` +
    `## Install\n\`\`\`\nhfm add ${d.id}\n\`\`\`\n\n` +
    `## Provenance\n${prov}\n`
  );
}

function parityJson(d) {
  const isRemocn = d.provenance.class === "parity-pending";
  const manifest = {
    schemaVersion: 1,
    component: d.id,
    baselineId: isRemocn
      ? `remocn:${d.id}@commit/PINNED_COMMIT`
      : `${d.id}@candidate/pending`,
    resolution: { width: 1920, height: 1080 },
    fps: 30,
    frames: 0,
    fixtures: d.parityFixtures || [],
    ...(isRemocn ? { expectedHashes: {} } : {}),
    toolchain: {
      platform: "canonical-linux-x64",
      ...(isRemocn ? { remocnCommit: "PINNED_COMMIT" } : {}),
      status: "pending-canonical-capture",
    },
    parityGate: { rgbaTolerance: 0, temporal: true, audioPcm: false, repeatRender: true },
  };
  return JSON.stringify(manifest, null, 2) + "\n";
}

function notice(d) {
  if (d.provenance.class === "parity-pending") {
    return (
      `# Remocn attribution\n\n` +
      `Source project: ${d.provenance.sourceProject || "Remocn"} — ${d.provenance.license || "MIT"} License.\n` +
      `Component: ${d.provenance.sourceComponent || d.id}.\n\n` +
      `This HyperFrames reimplementation is provided under the MIT terms of the upstream ` +
      `project. It is NOT certified as an exact port. Do not imply endorsement by the ` +
      `${d.provenance.sourceProject || "Remocn"} maintainers.\n\n` +
      `When exact-port parity is achieved, this NOTICE must remain and the component's ` +
      `provenance.class must be updated to "exact-port" with the pinned upstream commit.\n`
    );
  }
  return `Original HyperFrames Motion Kit ${d.kind}. No third-party code. Apache-2.0 / MIT-compatible.\n`;
}

function fixturesMd(d) {
  const list = (d.parityFixtures || ["default"]).join(", ");
  return (
    `# ${d.id} fixture matrix (PRD §20)\n\n` +
    `Fixtures: ${list}.\n\n` +
    `Each fixture is rendered to lossless frame-000000.png … under the canonical ` +
    `toolchain before it may be marked exact. This ${d.kind} is ` +
    `${d.provenance.class === "original" ? "original (not subject to the exact-port gate, but must still pass determinism/repeat-render checks)" : "parity-pending (must pass zero-difference parity before relabeling)"}.\n`
  );
}

function srcJs(d) {
  return d.src;
}

// ---------------------------------------------------------------------------
// DESCRIPTORS
// ---------------------------------------------------------------------------
const DESCRIPTORS = require("./registry-descriptors.cjs");

let count = 0;
for (const d of DESCRIPTORS) {
  const base = `${kindDir(d.kind)}/${d.id}`;
  write(`${base}/motion-contract.json`, contractJson(d));
  write(`${base}/agent.md`, agentMd(d));
  write(`${base}/README.md`, readmeMd(d));
  write(`${base}/src/index.js`, srcJs(d));
  write(`${base}/parity/parity.json`, parityJson(d));
  write(`${base}/license/NOTICE`, notice(d));
  if (d.fixtures) write(`${base}/fixtures/README.md`, fixturesMd(d));
  count++;
  process.stdout.write(`wrote ${base}\n`);
}
process.stdout.write(`\nGenerated ${count} registry entries.\n`);
