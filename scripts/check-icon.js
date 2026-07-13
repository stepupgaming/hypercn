const { chromium } = require("C:/Projects/stake-studio-3/node_modules/playwright");
const path = require("path");
const id = process.argv[2] || "icon-activity";
const frame = Number(process.argv[3] || 7);
const html = `file://${path.resolve("registry/components", id, "src/index.html")}`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 200, height: 200 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push("PAGEERR " + e.message));
  await page.goto(html, { waitUntil: "networkidle" });
  await page.evaluate((f) => { Object.values(window.__timelines)[0].seek(f / 30); }, frame);
  await page.waitForTimeout(200);
  const info = await page.evaluate(() => {
    const fx = document.getElementById("fx");
    const path = fx.querySelector("path");
    if (!path) return { error: "no path" };
    const cs = getComputedStyle(path);
    return {
      strokeDasharray: path.getAttribute("stroke-dasharray"),
      strokeDashoffset: path.getAttribute("stroke-dashoffset"),
      computedDasharray: cs.strokeDasharray,
      transform: cs.transform.slice(0, 30),
      parentSvg: fx.querySelector("svg") ? fx.querySelector("svg").getAttribute("viewBox") : null,
    };
  });
  console.log("ERRORS:", JSON.stringify(errs.slice(0, 3)));
  console.log(JSON.stringify(info, null, 1));
  await browser.close();
})();
