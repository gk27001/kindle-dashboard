// 渲染看板为 PNG（供 GitHub Actions 在云端执行）
// 用法: node render.js <输出路径> [宽] [高]
// 默认 1448x1072 横屏（Paperwhite 3 / 7代）；其他机型按 README 分辨率表改参数
const { chromium } = require("playwright");
const path = require("path");

const OUT = process.argv[2] || "dashboard.png";
const W = parseInt(process.argv[3] || "1448", 10);
const H = parseInt(process.argv[4] || "1072", 10);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto("file://" + path.resolve(__dirname, "dashboard.html"));
  // 等天气数据渲染完成
  await page.waitForTimeout(4000);
  await page.screenshot({ path: OUT, type: "png" });
  await browser.close();
  console.log("rendered:", OUT, `${W}x${H}`);
})();
