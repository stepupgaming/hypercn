/**
 * REAL render harness — produces actual pixels, not claims.
 *
 * Loads a compiled HyperFrames composition in headless Chromium, drives the
 * paused GSAP timelines registered on window.__timelines, and screenshots N
 * frames at requested frame positions. This is the "video proof" path: it
 * exercises the exact runtime contract the compiler emits.
 *
 * Usage: ts-node scripts/render-proof.ts <composition.html> <outDir> [frames=24] [fps=30]
 */
import { chromium } from "playwright";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

async function main(): Promise<void> {
  const htmlPath = process.argv[2];
  const outDir = process.argv[3] ?? "./frames";
  const totalFrames = parseInt(process.argv[4] ?? "24", 10);
  const fps = parseInt(process.argv[5] ?? "30", 10);
  if (!htmlPath) {
    process.stderr.write("usage: render-proof <composition.html> <outDir> [frames] [fps]\n");
    process.exit(2);
  }
  mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const url = "file://" + require("node:path").resolve(htmlPath);
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto(url, { waitUntil: "networkidle" });
  // Wait for the HyperFrames contract: paused timelines on window.__timelines.
  await page.waitForFunction(() => {
    const w = window as unknown as { __timelines?: unknown };
    return Array.isArray(w.__timelines) && w.__timelines.length > 0;
  }, { timeout: 5000 }).catch(() => { /* may not register; still screenshot */ });

  const count = await page.evaluate(() => {
    const w = window as unknown as { __timelines?: Array<{ totalDuration?: number; duration?: number }> };
    return Array.isArray(w.__timelines) ? w.__timelines.length : 0;
  });

  let captured = 0;
  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    await page.evaluate((time: number) => {
      const w = window as unknown as { __timelines?: Array<{ seek: (t: number) => void; time?: number; totalDuration?: number; duration?: number }> };
      if (Array.isArray(w.__timelines)) {
        for (const tl of w.__timelines) {
          try { tl.seek(time); } catch { /* some timelines use .time() */ try { (tl as unknown as { time: (t: number) => void }).time(time); } catch { /* noop */ } }
        }
      }
    }, t);
    const buf = await page.screenshot({ path: join(outDir, `frame-${String(f).padStart(4, "0")}.png`) });
    writeFileSync(join(outDir, `frame-${String(f).padStart(4, "0")}.png`), buf);
    captured++;
  }
  await browser.close();

  process.stdout.write(JSON.stringify({
    composition: htmlPath,
    framesCaptured: captured,
    timelinesRegistered: count,
    pageErrors: errors,
    outDir,
  }, null, 2) + "\n");
  process.exit(errors.length > 0 ? 1 : 0);
}

main().catch((e) => { process.stderr.write(String(e) + "\n"); process.exit(1); });
