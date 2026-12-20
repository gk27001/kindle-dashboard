# Kindle 墨水屏看板 · 云端渲染

> 构建在 GitHub Actions 上的无服务器看板：定时把「桌面信息看板」渲染成 Kindle 显存格式，
> 通过 GitHub Pages 分发，由越狱后的 Kindle 客户端拉取并在墨水屏上绘制。

## 架构

```
GitHub Actions（每 15 分钟）
  ├─ Playwright 渲染 dashboard.html → dashboard.png（1448×1072 横屏）
  ├─ 转成 8-bit 灰度显存 raw（1472×1072 = 1,577,984 字节）
  └─ gzip 压缩 → dashboard.raw.gz（约 30–50KB，主分发格式）
        ↓ GitHub Pages
Kindle 客户端：curl 拉取 .gz → 解压校验 → 写 /dev/fb0 → FBInk 刷新
```

`dashboard.raw`（未压缩）同时保留，便于调试；`dashboard.png` 用于浏览器预览。
设备端每 30 分钟拉一次、仅在内容变化时刷新屏幕（23:00–07:00 静默，0 点后跨日补拉一次）。

## 版面（V12 桌面信息看板）

字体：站酷庆科黄油体（ZCOOL QingKe HuangYou），子集 woff2 在 `fonts/`。

- **顶栏**：`2026 年 12 月 20 日 周日` · `更新 HH:MM` · 右侧 360×52 为设备端电量·背光预留位
- **左列**：`现在` 卡（左上时钟区由设备端分钟绘制 + 温度 168px + 天气 + 体感 + 高/低温）/
  `今日详情` 六宫格（湿度·风速·气压·云量·紫外线·降水概率）/ 倒计时（元旦·春节）+ 年进度条
- **右列**：`未来 24 小时` 温度曲线（顶部 ☾/☀ 昼夜图标 + 每 4h 温度标注 + 3h 时间刻度 + 降水概率柱；无灰底）/
  `未来 7 天` 卡片（天气图标 + 天气 + 高低温，今天反白）/ `日出·日落·空气质量`
- 数据源：Open-Meteo 天气 + 空气质量 API（无 Key）；失败自动重试 3 次

### 渲染稳定性

- 天气/空气接口超时 10 秒、失败重试 3 次；成功/失败都会设置 `window.__renderReady`（失败另设 `window.__renderFailed`）
- `render.js` 用 `waitForFunction(__renderReady)` 等数据就绪后截图；超时或 `__renderFailed` 为真时退出码 1，
  工作流中止，Pages 保留上一张好图（设备不会拉到“获取失败”版面）

## 文件

| 路径 | 说明 |
|---|---|
| `dashboard.html` | 看板版面与数据拉取（Open-Meteo 天气 + 空气质量） |
| `render.js` | Playwright 截图脚本：`node render.js <out.png> [宽] [高]` |
| `fonts/zcool-subset.woff2` | 圆体子集字库（仅含看板用字；换文案需重新子集化） |
| `.github/workflows/render.yml` | 流水线：定时渲染 → 转 raw → gzip → 部署 Pages |

## 配置

- **刷新频率**：改 `.github/workflows/render.yml` 的 `cron`（默认 15 分钟；公开仓库免费）
- **版面**：改 `dashboard.html` 的样式与脚本；右侧 `.dev-slot`（360×52）为设备端电量·背光预留位，保持空白；
  左上 `.clock-zone` 为设备端时钟预留位，保持空白
- **分辨率**：不同机型改 `render.yml` 中 `render.js` 与 Pillow 的宽高（横屏）
  | 机型 | 渲染宽高 |
  |---|---|
  | PW3 / 7 代（默认） | 1448×1072 |
  | PW4/5（11 代）| 1648×1236 |
  | Oasis 2/3 | 1680×1264 |

## 部署

1. 新建公开仓库（公开仓库 Actions/Pages 免费）
2. 把 `dashboard.html`、`render.js`、`fonts/`、`.github/workflows/render.yml` 推到 `main`
3. 仓库 Settings → Pages → Source 选 **GitHub Actions**
4. Actions 页手动跑一次 `render-dashboard`，之后由 cron 自动运行

## 隐私与安全

本仓库只包含通用版面与公开数据源代码，**不包含任何账号、密钥、Token、精确定位或设备凭证**。
坐标使用城市级粗坐标；Kindle 端连接信息与客户端脚本不进入本仓库。
