# Kindle 墨水屏看板 · 云端渲染

> 构建在 GitHub Actions 上的无服务器看板：定时把天气/日历版面渲染成 Kindle 显存格式，
> 通过 GitHub Pages 分发，由越狱后的 Kindle 客户端拉取并在墨水屏上绘制。

## 架构

```
GitHub Actions（每 15 分钟）
  ├─ Playwright 渲染 dashboard.html → dashboard.png（1448×1072 横屏）
  ├─ 转成 8-bit 灰度显存 raw（1472×1072 = 1,577,984 字节）
  └─ gzip 压缩 → dashboard.raw.gz（约 50KB，主分发格式）
        ↓ GitHub Pages
Kindle 客户端：curl 拉取 .gz → 解压校验 → 写 /dev/fb0 → FBInk 刷新
```

`dashboard.raw`（未压缩）同时保留，便于调试；`dashboard.png` 用于浏览器预览。

## 文件

| 路径 | 说明 |
|---|---|
| `dashboard.html` | 看板版面与数据拉取（Open-Meteo 天气/空气质量，无 API Key） |
| `render.js` | Playwright 截图脚本：`node render.js <out.png> [宽] [高]` |
| `.github/workflows/render.yml` | Actions 流水线：定时渲染 → 转 raw → gzip → 部署 Pages |

## 数据源（全部免费、免注册、无隐私）

- 天气/预报：`api.open-meteo.com`
- 空气质量：`air-quality-api.open-meteo.com`
- 版面中的坐标使用的是城市级粗坐标，不涉及精确位置信息。

## 配置

- **刷新频率**：改 `.github/workflows/render.yml` 的 `cron`（默认 15 分钟；公开仓库 Actions 免费）
- **版面**：改 `dashboard.html` 的 CSS 与脚本；时钟/设备信息留白区域与 Kindle 客户端约定一致
- **分辨率**：不同机型改 `render.yml` 中 `render.js` 与 PIL 的宽高参数（横屏）
  | 机型 | 渲染宽高 |
  |---|---|
  | PW3 / 7 代（默认） | 1448×1072 |
  | PW4/5（11 代）| 1648×1236 |
  | Oasis 2/3 | 1680×1264 |

## 部署

1. 新建公开仓库（公开仓库 Actions/Pages 免费）
2. 把本目录三个文件/目录（`dashboard.html`、`render.js`、`.github/workflows/render.yml`）推到 `main`
3. 仓库 Settings → Pages → Source 选 **GitHub Actions**
4. Actions 页手动跑一次 `render-dashboard`，之后由 cron 自动运行

## 隐私与安全

本仓库只包含通用版面与公开数据源代码，**不包含任何账号、密钥、Token、个人位置或设备凭证**。
Kindle 端连接信息与客户端脚本见设备侧说明，不进入本仓库。
