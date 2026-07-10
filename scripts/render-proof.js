/**
 * REAL render harness — produces actual pixels, not claims.
 * Loads a compiled HyperFrames composition in headless Chromium, drives the
 * paused GSAP timelines registered on window.__timelines, and screenshots N
 * frames. This is the "video proof" path.
 *
 * Usage: node scripts/render-proof.js <composition.html> <outDir> [frames=24] [fps=30]
 */
const { chromium } = require("playwright");
const { writeFileSync, mkdirSync } = require("node:fs");
const { join, resolve } = require("node:path");
const { PNG } = require("pngjs");

// Promote an RGB/RGBA PNG buffer to 32-bit RGBA so parity-core can compare it.
function toRGBA(buf) {
  const png = PNG.sync.read(buf);
  if (png.colorType === 6 && png.channels === 4) return png;
  const out = new PNG({ width: png.width, height: png.height });
  for (let i = 0; i < png.width * png.height; i++) {
    const si = i * png.channels;
    out.data[i * 4 + 0] = png.data[si + 0];
    out.data[i * 4 + 1] = png.data[si + 1];
    out.data[i * 4 + 2] = png.data[si + 2];
    out.data[i * 4 + 3] = png.channels === 4 ? png.data[si + 3] : 255;
  }
  return out;
}

async function main() {
  const htmlPath = process.argv[2];
  const outDir = process.argv[3] || "./frames";
  const totalFrames = parseInt(process.argv[4] || "24", 10);
  const fps = parseInt(process.argv[5] || "30", 10);
  if (!htmlPath) {
    process.stderr.write("usage: render-proof <composition.html> <outDir> [frames] [fps]\n");
    process.exit(2);
  }
  mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const url = "file://" + resolve(htmlPath);
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => {
    const w = window;
    return w.__timelines && Object.keys(w.__timelines).length > 0;
  }, { timeout: 8000 }).catch(() => {});

  const count = await page.evaluate(() => {
    const w = window;
    return w.__timelines ? Object.keys(w.__timelines).length : 0;
  });

  let captured = 0;
  const states = [];
  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    await page.evaluate((time) => {
      const w = window;
      const tls = w.__timelines;
      if (tls) {
        for (const k of Object.keys(tls)) {
          const tl = tls[k];
          try { tl.seek(time); } catch (e) {
            try { tl.time(time); } catch (e2) { /* noop */ }
          }
        }
      }
    }, t);
    // Force a synchronous reflow + paint of the new timeline state.
    await page.evaluate(() => {
      void document.body.offsetHeight; // force layout
      return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    const shot = await page.screenshot();
    const rgba = toRGBA(shot);
    writeFileSync(join(outDir, `frame-${String(f).padStart(4, "0")}.png`), PNG.sync.write(rgba));
    captured++;
    // Capture the GSAP-written inline styles as deterministic per-frame proof
    // of motion (headless screenshot compositing can be stale; inline styles
    // are written synchronously by GSAP on seek and are the source of truth).
    const state = await page.evaluate(() => {
      const grab = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        return { style: el.getAttribute("style"), opacity: getComputedStyle(el).opacity };
      };
      return {
        headline: grab("#hfm-1iewtvy .hfm-headline"),
        eyebrow: grab("#hfm-1iewtvy .hfm-eyebrow"),
        root: grab("#hfm-1iewtvy"),
      };
    });
    states.push({ frame: f, time: t, ...state });
  }
  await browser.close();

  writeFileSync(join(outDir, "state.json"), JSON.stringify(states, null, 2));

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
