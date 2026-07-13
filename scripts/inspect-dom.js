const { chromium } = require("C:/Projects/stake-studio-3/node_modules/playwright");
const path = require("path");
const id = process.argv[2] || "volumetric-rays";
const file = `file://${path.resolve("comparisons", id, "candidate_frames")}`;
// use the actual index.html via file://
const html = `file://${path.resolve("registry/components", id, "src/index.html")}`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  page.on("pageerror", (e) => errs.push("PAGEERR " + e.message));
  await page.goto(html, { waitUntil: "networkidle" });
  // drive to frame ~45
  await page.evaluate(() => { window.__timelines && Object.values(window.__timelines)[0].seek(1.5); });
  await page.waitForTimeout(300);
  const info = await page.evaluate(() => {
    const fx = document.getElementById("fx");
    const divs = [...fx.querySelectorAll("div")];
    return divs.map((d, i) => {
      const cs = getComputedStyle(d);
      return {
        i,
        opacity: cs.opacity,
        filter: cs.filter,
        webkitBackgroundClip: cs.webkitBackgroundClip,
        backgroundClip: cs.backgroundClip,
        backgroundImage: cs.backgroundImage.slice(0, 60),
        fontFamily: cs.fontFamily.slice(0, 40),
        transform: cs.transform.slice(0, 40),
        color: cs.color,
      };
    });
  });
  console.log("ERRORS:", JSON.stringify(errs.slice(0, 5)));
  console.log(JSON.stringify(info, null, 1));
  await browser.close();
})();
