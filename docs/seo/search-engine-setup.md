# TiziHelp 搜索引擎接入与 SEO 运维指南

- **目标站点**：`https://tizihelp.top`
- **当前验证与收录状态**：`待站点部署后由站长完成所有权验证`（本文档仅记录上线接入流程、技术基线与追踪模板，不代表任何外部站长账号已完成验证或页面已被搜索引擎收录）
- **文档更新日期**：`2026-12-06`

---

## 一、上线前技术 SEO 基线核验

在向 Bing Webmaster Tools 与 Google Search Console 提交站点前，先确认静态构建产物满足以下条件：

| 检查项 | 本站实现与路径 | 验收标准 |
| --- | --- | --- |
| 站点规范域名 | `https://tizihelp.top`（强制 HTTPS） | `http://` 与 `www.` 统一 301 重定向至 `https://tizihelp.top` |
| URL 尾斜杠规范 | `astro.config.mjs` 已配置 `trailingSlash: 'always'` | 所有内链、Sitemap 与 `<link rel="canonical">` 统一以 `/` 结尾 |
| Robots 协议 | `public/robots.txt` → `https://tizihelp.top/robots.txt` | 允许抓取 `Allow: /`，声明 `Sitemap: https://tizihelp.top/sitemap-index.xml` |
| XML Sitemap | `@astrojs/sitemap` 生成 `dist/sitemap-index.xml` 与 `dist/sitemap-0.xml` | 不含 `/404/`、测试页与非规范 URL，单文件不超过 50,000 条 |
| HTML 直出与性能 | Astro 静态生成（SSG），`compressHTML: true` | 关键正文、标题、面包屑、FAQ 与表格均为纯 HTML 首屏直出，不依赖客户端 JS 渲染 |
| 结构化数据 | JSON-LD（WebSite / BreadcrumbList / Article / HowTo / FAQPage） | 与页面可见内容一致，上线后通过 Rich Results Test 验证无报错 |

---

## 二、Bing Webmaster Tools 接入与 Edge/Bing 中文优化

中文桌面端（尤其是 Windows 10/11 默认 Microsoft Edge 浏览器用户）大量搜索“机场推荐”“Windows 机场客户端”“Clash Verge 订阅失败”“系统代理无法上网”等需求直接落在 Bing 中文搜索。因此 Bing 是 TiziHelp 的核心自然流量渠道之一。

### 2.1 站点添加与所有权验证（状态：待站点部署后由站长完成所有权验证）

1. 访问 [Bing Webmaster Tools](https://www.bing.com/webmasters/) 并登录站长账号。
2. 选择 **手动添加站点**，输入 `https://tizihelp.top`（若已先完成 Google Search Console 验证，也可使用“从 GSC 导入”快速同步，但仍建议单独核验 DNS/文件）。
3. **推荐验证方式（二选一）**：
   - **DNS CNAME / TXT 验证（最稳妥）**：在域名 DNS 服务商（如 Cloudflare）添加 Bing 提供的 CNAME 或 TXT 记录，不依赖构建产物。
   - **XML 文件验证**：将下载的 `BingSiteAuth.xml` 放置于 `public/BingSiteAuth.xml`，重新构建部署后确认 `https://tizihelp.top/BingSiteAuth.xml` 返回 `200 OK`。
4. 点击验证，确认状态变更为“已验证”。

### 2.2 Sitemap 与 Robots 提交

1. 在 Bing Webmaster Tools 左侧进入 **站点地图 (Sitemaps)**。
2. 提交：`https://tizihelp.top/sitemap-index.xml`。
3. 如需加速首轮发现，也可额外检查子地图 `https://tizihelp.top/sitemap-0.xml` 的读取状态。
4. 进入 **配置我的站点 → robots.txt 测试工具**，输入 `https://tizihelp.top/`、`/airport/recommend/`、`/clients/clash-verge/`、`/help/subscription/` 确认均返回 `Allowed`。

### 2.3 IndexNow 实时推送配置

Bing 原生支持 [IndexNow](https://www.indexnow.org/) 协议，可在新页面发布或文章更新后立即通知 Bing（并同步至参与 IndexNow 的其他搜索引擎）。

1. **生成并托管密钥文件**：
   - 生成一个 32 位十六进制随机字符串作为 `INDEXNOW_KEY`（例如通过 `node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"`）。
   - 在 `public/<INDEXNOW_KEY>.txt` 创建纯文本文件，文件内容仅为该密钥本身（无多余空行）。
   - 部署后确认 `https://tizihelp.top/<INDEXNOW_KEY>.txt` 返回 `200 OK` 且内容完全匹配。
2. **本地干跑测试（无需外部密钥）**：
   ```powershell
   node scripts/indexnow/submit.mjs --dry-run --url https://tizihelp.top/airport/recommend/
   ```
   构建完成后也可对全站 Sitemap 做干跑校验：
   ```powershell
   node scripts/indexnow/submit.mjs --dry-run
   ```
3. **部署后正式提交（CI/CD 或本地发布后执行）**：
   ```powershell
   $env:INDEXNOW_KEY="你的32位密钥"
   npm run indexnow
   ```
   或仅推送本次更新的单页：
   ```powershell
   $env:INDEXNOW_KEY="你的32位密钥"
   node scripts/indexnow/submit.mjs --url https://tizihelp.top/help/dns/
   ```
4. **安全注意**：不要将真实 `INDEXNOW_KEY` 写入 Git 提交日志或脚本源码中，应通过 CI/CD Secret（如 Cloudflare Pages / GitHub Actions Secrets）注入环境变量。

### 2.4 Edge 默认 Bing 中文搜索优化要点

1. **标题与 H1 的精准词匹配**：Bing 对 `<title>` 与 `<h1>` 中核心查询词的字面匹配权重高于 Google；例如 Windows 客户端教程页应明确包含“Windows 机场客户端”“Clash Verge”“V2RayN”等自然中文表达。
2. **明确更新时间与维护状态**：在文章顶部展示可核验的 `更新日期`，对已停更软件（如原版 Clash / Clash for Windows）显著标注历史归档与替代方案，提升 Bing 点击率与停留时长。
3. **首屏直接给结论与排障清单**：Bing 摘要与 Copilot 引用偏好结构清晰的定义段落、对比表格与有序步骤列表（`<ol>` / `<table>`）。
4. **Canonical 与重复内容控制**：
   - 保持每页唯一 `<link rel="canonical" href="https://tizihelp.top/.../">`。
   - 对拼写变体词（如 `liunx机场客户端`）不单独拆垃圾页，统一指向规范路由 `/platform/linux/`，正文保持规范拼写 `Linux`。
5. **URL 检查与抓取控制**：上线首批核心页后，在 Bing **URL 检查 (URL Inspection)** 中抽检首页、`/airport/recommend/`、`/clients/clash-verge/`、`/platform/windows/`、`/help/subscription/`，确认渲染 HTML、Canonical 与移动适配均正常。

---

## 三、Google Search Console (GSC) 接入指南

### 3.1 媒体资源添加与验证（状态：待站点部署后由站长完成所有权验证）

1. 访问 [Google Search Console](https://search.google.com/search-console/) 并登录站长账号。
2. 选择 **网域 (Domain)** 资源类型（推荐），输入 `tizihelp.top`，可统一覆盖全协议与子路径数据。
3. 按提示在域名 DNS 面板添加 Google 提供的 `TXT` 验证记录，等待 DNS 生效后点击验证。
4. 可额外添加 **网址前缀 (URL-prefix)** 资源 `https://tizihelp.top/`，便于使用旧版工具或与外部报表对接。

### 3.2 Sitemap 提交与覆盖率检查

1. 在 GSC 左侧点击 **站点地图 (Sitemaps)**，输入 `sitemap-index.xml` 并提交。
2. 观察 **网页 (Pages)** 索引报告，重点关注：
   - `已发现 - 尚未编入索引`（通常需加强首页与枢纽页内链权重，并核查内容差异度）
   - `已抓取 - 尚未编入索引`（核查是否存在薄内容或高度相似页面）
   - `备用网页（有适当的规范标记）`（确认非尾斜杠或带参 URL 正确归并至规范 URL）

### 3.3 网址检查与核心网页指标 (Core Web Vitals)

1. 新发布或重大改版的核心落地页，可通过 GSC **网址检查** 执行“测试线上网址”并按需请求编入索引（避免对全站批量重复点按）。
2. 持续监控 **体验 → 核心网页指标** 与 **HTTPS** 报告，确保移动与桌面端 LCP < 2.5s、INP < 200ms、CLS < 0.1。

---

## 四、常规检查清单（每次发版后）

- [ ] `npm run audit:all` 全部通过（类型检查、数据校验、构建、SEO 审计、死链检查）。
- [ ] `https://tizihelp.top/robots.txt` 与 `https://tizihelp.top/sitemap-index.xml` 可正常访问。
- [ ] 新上线或更新的 URL 已通过 `npm run indexnow` 推送至 IndexNow。
- [ ] 抽检新增页面的 `<title>`、`<meta name="description">`、`<link rel="canonical">` 与 JSON-LD 无缺失或冲突。
- [ ] 在 Bing Webmaster Tools 与 GSC 中无新增 4xx/5xx 抓取错误。

---

## 五、搜索表现追踪模板（周度 / 月度复盘）

建议在站点完成验证并开始产生自然展示后，按周记录 Bing 与 Google 的核心指标，对照 `docs/seo/keyword-research.csv` 的 12 个词组迭代内容。

### 5.1 站点级流量与索引总览

| 周期 | 引擎 | 已索引页数 | 总展示 (Impressions) | 总点击 (Clicks) | 平均 CTR | 平均排名 (Avg Pos) | 异常/抓取报错数 | 本周主要动作 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| YYYY-Wxx | Bing | 待验证后填报 | — | — | — | — | — | 完成域名验证与 Sitemap/IndexNow 接入 |
| YYYY-Wxx | Google | 待验证后填报 | — | — | — | — | — | 完成网域验证与 Sitemap 提交 |

### 5.2 核心词组与重点落地页追踪

| 周期 | 关键词组 | 代表查询词 | 目标着陆页 | 引擎 | 展示 | 点击 | CTR | 平均排名 | 优化动作（标题/内链/内容补强） |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| YYYY-Wxx | 核心机场词 | 机场推荐 | `/airport/recommend/` | Bing / Google | — | — | — | — | — |
| YYYY-Wxx | Clash词 | Clash Verge Rev | `/clients/clash-verge/` | Bing / Google | — | — | — | — | — |
| YYYY-Wxx | Windows词 | 机场Windows客户端 | `/platform/windows/` | Bing / Google | — | — | — | — | — |
| YYYY-Wxx | 问题解决词 | Clash 无法连接怎么办 | `/help/connection/` | Bing / Google | — | — | — | — | — |
| YYYY-Wxx | AI与流媒体词 | ChatGPT机场 | `/guides/ai-streaming-network/` | Bing / Google | — | — | — | — | — |
