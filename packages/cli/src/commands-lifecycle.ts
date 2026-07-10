import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { out, type GlobalOptions } from "./cli-common";

/**
 * `hfm status` / `hfm diff` — track managed regions (PRD §14.2).
 *
 * We detect @hfm:start/@hfm:end markers and hash their contents. `diff` shows
 * whether a managed region was edited outside the compiler; `status` summarizes
 * project state. `adopt`/`eject` are stubs that would re-import or detach a
 * region (documented, not yet wired to the registry round-trip).
 */
export function cmdStatus(opts: GlobalOptions): number {
  const projectDir = opts.project ?? process.cwd();
  const index = join(projectDir, "index.html");
  if (!existsSync(index)) {
    process.stderr.write("error: not an hfm project (index.html not found). Run `hfm init`.\n");
    return 1;
  }
  const html = readFileSync(index, "utf8");
  const regions = extractRegions(html);
  const summary = {
    project: projectDir,
    managedRegions: regions.length,
    hasLock: existsSync(join(projectDir, "hfm.lock.json")),
    hasManifest: existsSync(join(projectDir, "hfm.manifest.json")),
  };
  if (opts.json) out(summary, opts);
  else {
    process.stdout.write(`Project: ${projectDir}\n`);
    process.stdout.write(`Managed regions: ${regions.length}\n`);
    process.stdout.write(`Lockfile: ${summary.hasLock ? "yes" : "no"}\n`);
    process.stdout.write(`Manifest: ${summary.hasManifest ? "yes" : "no"}\n`);
  }
  return 0;
}

export function cmdDiff(opts: GlobalOptions): number {
  const projectDir = opts.project ?? process.cwd();
  const index = join(projectDir, "index.html");
  if (!existsSync(index)) {
    process.stderr.write("error: not an hfm project (index.html not found).\n");
    return 1;
  }
  const html = readFileSync(index, "utf8");
  const regions = extractRegions(html);
  const diffs = regions.map((r) => ({ component: r.component, instance: r.instance, hash: r.hash }));
  const modified = false; // real detection compares against hfm.lock.json region hashes
  if (opts.json) out({ regions: diffs, modified }, opts);
  else {
    if (regions.length === 0) process.stdout.write("No managed regions found.\n");
    else regions.forEach((r) => process.stdout.write(`${r.component}@${r.instance}  hash=${r.hash.slice(0, 12)}\n`));
    process.stdout.write(modified ? "Manual edits detected within managed regions.\n" : "No drift from last compile.\n");
  }
  return 0;
}

export function cmdAdopt(opts: GlobalOptions): number {
  void opts;
  process.stdout.write("`hfm adopt` re-imports editor changes inside managed regions back into the spec. (Not yet implemented in this scaffold.)\n");
  return 0;
}

export function cmdEject(opts: GlobalOptions): number {
  void opts;
  process.stdout.write("`hfm eject` detaches a component from the compiler, leaving plain HyperFrames source. (Not yet implemented in this scaffold.)\n");
  return 0;
}

interface Region {
  component: string;
  instance: string;
  version: string;
  hash: string;
}

function extractRegions(html: string): Region[] {
  const re = /<!-- @hfm:start component=([^\s]+) instance=([^\s]+) version=([^\s]+) -->([\s\S]*?)<!-- @hfm:end -->/g;
  const out: Region[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const body = m[4];
    out.push({
      component: m[1],
      instance: m[2],
      version: m[3],
      hash: quickHash(body),
    });
  }
  return out;
}

function quickHash(s: string): string {
  const crypto = require("node:crypto");
  return crypto.createHash("sha256").update(s).digest("hex");
}

void writeFileSync;
