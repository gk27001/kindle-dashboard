# Kindle 墨水屏看板 · 云端渲染

> 构建在 GitHub Actions 上的无服务器看板：定时把“天气 + 日期”大字海报渲染成 Kindle 显存格式，
> 通过 GitHub Pages 分发，由越狱后的 Kindle 客户端拉取并在墨水屏上绘制。

## 架构

```
GitHub Actions（每 15 分钟）
  ├─ Playwright 渲染 dashboard.html → dashboard.png（1448×1072 横屏）
  ├─ 转成 8-bit 灰度显存 raw（1472×1072 = 1,577,984 字节）
  └─ gzip 压缩 → dashboard.raw.gz（约 50–60KB，主分发格式）
        ↓ GitHub Pages
Kindle 客户端：curl 拉取 .gz → 解压校验 → 写 /dev/fb0 → FBInk 刷新
```

`dashboard.raw`（未压缩）同时保留，便于调试；`dashboard.png` 用于浏览器预览。
设备端每 30 分钟拉一次、仅在内容变化时刷新屏幕（23:00–07:00 静默，0 点后跨日补拉一次）。

## 版面（V11 圆体对称大字海报）

- **左右 50/50 等宽**（2px 竖线正居中）；天气与日期**同一字号体系**，**圆体**（站酷庆科黄油体，woff2 子集 12KB 在 `fonts/`）
  - 主数字 **320px**（温度、`12`、`20`；温度 JS 按宽度自动缩小保底，从 CSS 字号起缩）
  - 次级 **160px**（`晴`、`月`/`日`、`周日`）
  - 底部 **68px**（最高/最低、已过%）、小标题 **46px**（今日天气 / 2026 年）
- 色阶：`#111` 主数字 → `#3a3a3a` 月/日 → `#4f4f4f` 周日 → `#555` 标签
- **底部通栏**：`距元旦 12 天 · 距春节 48 天`（数字 86px / 标签 60px），上方分隔线
- 右上角 `.warn-slot` 为设备端低电量提示保留位（仅电量 <20% 时绘制，平时空白）
- 无时钟、无曲线、无卡片：屏幕只在天气数据更新时刷新（省电）

### 渲染稳定性

- 天气接口超时 10 秒、失败重试 3 次；成功/失败都会设置 `window.__renderReady`（失败另设 `window.__renderFailed`）
- `render.js` 用 `waitForFunction(__renderReady)` 等数据就绪后截图；超时或 `__renderFailed` 为真时退出码 1，
  工作流中止，Pages 保留上一张好图（设备不会拉到“获取失败”版面）

## 文件

| 路径 | 说明 |
|---|---|
| `dashboard.html` | 看板版面与数据拉取（Open-Meteo 天气，无 API Key） |
| `render.js` | Playwright 截图脚本：`node render.js <out.png> [宽] [高]` |
| `fonts/zcool-subset.woff2` | 圆体子集字库（ZCOOL QingKe HuangYou，仅含看板用字；换文案需重新子集化） |
| `.github/workflows/render.yml` | 流水线：定时渲染 → 转 raw → gzip → 部署 Pages |

## 配置

- **刷新频率**：改 `.github/workflows/render.yml` 的 `cron`（默认 15 分钟；公开仓库免费）
- **版面**：改 `dashboard.html` 的样式与脚本；右上角 `.warn-slot` 为设备端低电量提示保留位，保持空白
- **分辨率**：不同机型改 `render.yml` 中 `render.js` 与 Pillow 的宽高（横屏）
  | 机型 | 渲染宽高 |
  |---|---|
  | PW3 / 7 代（默认） | 1448×1072 |
  | PW4/5（11 代）| 1648×1236 |
  | Oasis 2/3 | 1680×1264 |

## 部署

1. 新建公开仓库（公开仓库 Actions/Pages 免费）
2. 把 `dashboard.html`、`render.js`、`.github/workflows/render.yml` 推到 `main`
3. 仓库 Settings → Pages → Source 选 **GitHub Actions**
4. Actions 页手动跑一次 `render-dashboard`，之后由 cron 自动运行

## 隐私与安全

本仓库只包含通用版面与公开数据源代码，**不包含任何账号、密钥、Token、精确定位或设备凭证**。
坐标使用城市级粗坐标；Kindle 端连接信息与客户端脚本不进入本仓库。
