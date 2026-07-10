import { loadRegistry, findEntry, type RegistryEntry } from "./registry";
import { out, type GlobalOptions } from "./cli-common";

export function cmdSearch(rest: string[], opts: GlobalOptions): number {
  const query = (rest.join(" ") || "").toLowerCase();
  const entries = loadRegistry().filter((e) => matchesQuery(e, query));
  if (opts.json) {
    out(
      entries.map((e) => ({
        id: e.id,
        kind: e.contract.kind,
        provenance: e.contract.provenance.class,
        exactPort: e.contract.exactPort ?? false,
        intent: e.contract.intent ?? [],
        mood: e.contract.mood ?? [],
        matchReason: matchReason(e, query),
      })),
      opts,
    );
  } else {
    if (entries.length === 0) {
      process.stdout.write("No components matched the query.\n");
    }
    entries.forEach((e, i) => {
      process.stdout.write(`${i + 1}. ${e.id}  [${e.contract.kind}/${e.contract.provenance.class}]\n`);
      process.stdout.write(`   Match: ${matchReason(e, query)}\n`);
    });
  }
  return entries.length > 0 || query === "" ? 0 : 7;
}

function matchesQuery(e: RegistryEntry, q: string): boolean {
  if (!q) return true;
  const c = e.contract;
  const hay = [
    e.id,
    c.kind,
    c.provenance.class,
    ...(c.intent ?? []),
    ...(c.mood ?? []),
    ...(c.compatibleTransitions ?? []),
  ]
    .join(" ")
    .toLowerCase();
  return q.split(/\s+/).every((tok) => hay.includes(tok));
}

function matchReason(e: RegistryEntry, _q: string): string {
  const c = e.contract;
  const intents = (c.intent ?? []).join(", ");
  const moods = (c.mood ?? []).join(", ");
  return `${c.kind} · ${c.provenance.class}${intents ? ` · intent: ${intents}` : ""}${moods ? ` · mood: ${moods}` : ""}`;
}

export function cmdInfo(rest: string[], opts: GlobalOptions): number {
  const id = rest[0];
  if (!id) {
    process.stderr.write("error: hfm info requires a component id\n");
    return 2;
  }
  const entry = findEntry(id);
  if (!entry) {
    process.stderr.write(`error: component "${id}" not found in registry\n`);
    return 7;
  }
  if (opts.json) {
    out(entry.contract, opts);
  } else {
    const c = entry.contract;
    process.stdout.write(`${c.name} (${c.kind})\n`);
    process.stdout.write(`  version:   ${c.version}\n`);
    process.stdout.write(`  provenance:${c.provenance.class}${c.exactPort ? " (EXACT PORT — parity-gated)" : ""}\n`);
    if (c.intent) process.stdout.write(`  intent:    ${c.intent.join(", ")}\n`);
    if (c.mood) process.stdout.write(`  mood:      ${c.mood.join(", ")}\n`);
    if (c.duration) process.stdout.write(`  duration:  ${c.duration.minimumSeconds}–${c.duration.maximumSeconds}s (rec ${c.duration.recommendedSeconds}s)\n`);
    if (c.slots) process.stdout.write(`  slots:     ${Object.keys(c.slots).join(", ")}\n`);
    if (c.controls) process.stdout.write(`  controls:  ${Object.keys(c.controls).join(", ")}\n`);
    if (c.constraints) c.constraints.forEach((s) => process.stdout.write(`  constraint: ${s}\n`));
  }
  return 0;
}

export function cmdList(opts: GlobalOptions): number {
  const entries = loadRegistry().sort((a, b) => a.contract.kind.localeCompare(b.contract.kind) || a.id.localeCompare(b.id));
  if (opts.json) {
    out(entries.map((e) => ({ id: e.id, kind: e.contract.kind, provenance: e.contract.provenance.class, exactPort: e.contract.exactPort ?? false })), opts);
  } else {
    const byKind: Record<string, number> = {};
    entries.forEach((e) => (byKind[e.contract.kind] = (byKind[e.contract.kind] ?? 0) + 1));
    process.stdout.write(`Registered components: ${entries.length}\n`);
    for (const [k, v] of Object.entries(byKind)) process.stdout.write(`  ${k}: ${v}\n`);
    entries.forEach((e) => process.stdout.write(`  - ${e.id.padEnd(24)} ${e.contract.provenance.class}${e.contract.exactPort ? "  [EXACT]" : ""}\n`));
  }
  return 0;
}
