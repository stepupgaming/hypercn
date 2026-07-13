// Render ONE id with a specific headless-shell executable (engine-alignment test).
// Usage: node render-det-exe.js <id> <exePath>
const puppeteer = require("C:/Projects/hyperframes/shorts-motion-pack/node_modules/puppeteer");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const id = process.argv[2];
const exe = process.argv[3];
if (!id || !exe) { console.error("usage: node render-det-exe.js <id> <exePath>"); process.exit(1); }
const ROOT = path.resolve(__dirname, "..");
const htmlPath = path.join(ROOT, "registry/components", id, "src", "index.html");
const FRAMES = path.join(ROOT, "_frames", id + "_exe");
const OUT = path.join(ROOT, "comparisons", id, "candidate_exe.mp4");

(async () => {
  const html = fs.readFileSync(htmlPath, "utf8");
  const W = Number(html.match(/data-width="(\d+)"/)?.[1] || 1280);
  const H = Number(html.match(/data-height="(\d+)"/)?.[1] || 720);
  const dur = Number(html.match(/data-duration="([\d.]+)"/)?.[1] || 3);
  const FPS = Number(html.match(/data-fps="(\d+)"/)?.[1] || 30);
  const N = Math.max(1, Math.round(dur * FPS));
  fs.mkdirSync(FRAMES, { recursive: true });
  if (fs.existsSync(OUT)) fs.unlinkSync(OUT);

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: exe,
    args: [
      "--no-sandbox", "--disable-setuid-sandbox",
      "--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader",
      "--force-color-profile=srgb",
    ],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto("file://" + htmlPath, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForFunction(() => window.__hfmReady === true, { timeout: 15000 });
  const tlKey = await page.evaluate(() => Object.keys(window.__timelines || {})[0]);
  for (let i = 0; i < N; i++) {
    await page.evaluate(({ k, f, fps }) => {
      const tl = window.__timelines[k];
      if (tl && tl.seek) tl.seek(f / fps);
    }, { k: tlKey, f: i, fps: FPS });
    await page.screenshot({ path: path.join(FRAMES, `frame-${String(i).padStart(5, "0")}.png`), clip: { x: 0, y: 0, width: W, height: H } });
  }
  await browser.close();
  execSync(`ffmpeg -y -framerate ${FPS} -i "${FRAMES}/frame-%05d.png" -c:v libx264 -pix_fmt yuv420p -crf 18 -preset slow -movflags +faststart "${OUT}"`, { stdio: "pipe" });
  fs.rmSync(FRAMES, { recursive: true });
  console.log(`WROTE ${OUT} frames: ${N} (${W}x${H})`);
})().catch((e) => { console.error(e); process.exit(1); });
