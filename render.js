// 渲染看板为 PNG（供 GitHub Actions 在云端执行）
// 用法: node render.js <输出路径> [宽] [高]
// 默认 1448x1072 横屏（Paperwhite 3 / 7代）；其他机型按 README 分辨率表改参数
// 数据未就绪或拉取失败 -> 退出码 1（中止发布，保留上一次的好图）
const { chromium } = require("playwright");
const path = require("path");

const OUT = process.argv[2] || "dashboard.png";
const W = parseInt(process.argv[3] || "1448", 10);
const H = parseInt(process.argv[4] || "1072", 10);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto("file://" + path.resolve(__dirname, "dashboard.html"));

  try {
    await page.waitForFunction(() => window.__renderReady === true, { timeout: 45000 });
  } catch (e) {
    console.error("render failed: page data not ready within 45s");
    await browser.close();
    process.exit(1);
  }
  const failed = await page.evaluate(() => window.__renderFailed === true);
  if (failed) {
    console.error("render failed: weather fetch failed, keep last good image");
    await browser.close();
    process.exit(1);
  }

  await page.screenshot({ path: OUT, type: "png" });
  await browser.close();
  console.log("rendered:", OUT, `${W}x${H}`);
})();
