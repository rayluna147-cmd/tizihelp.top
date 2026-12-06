# TiziHelp｜梯子帮助中心（`https://tizihelp.top`）

TiziHelp（梯子帮助）是面向中文用户的网络服务帮助中心与机场使用知识平台，围绕 **2026机场推荐**、**2026梯子推荐**、多平台客户端百科、分步订阅配置教程、网络故障诊断与协议线路知识构建。

- **正式生产域名**：`https://tizihelp.top`
- **视觉设计语言**：`MONOCHROME SERVICE MANUAL`（高级黑白灰专业帮助手册风：`#F4F5F5` / `#181A1B` / `#777D80` / `#D9DDDF` / `#202427`）
- **技术栈**：Astro 5 + TypeScript + Content Collections + Markdown/MDX + Pagefind + 原生 CSS + Sitemap + RSS

---

## 1. 本地安装

环境要求：Node.js 20+ 与 npm 10+。

```bash
git clone <你的 GitHub 仓库地址>
cd tizihelp.top
npm install
```

## 2. 本地运行（开发模式）

```bash
npm run dev
```

默认访问地址：`http://localhost:4321/`。

## 3. 构建生产站点与 Pagefind 索引

```bash
npm run build
```

构建产物输出至 `dist/` 目录，包含：
- 全部静态 HTML 页面
- `dist/sitemap-index.xml` 与 `dist/sitemap-0.xml`
- `dist/robots.txt`、`dist/_redirects`、`dist/_headers`
- `dist/rss.xml` 与 `dist/search-index.json`
- `dist/pagefind/` 中文全文检索索引

## 4. 本地预览生产构建

```bash
npm run preview
```

默认预览地址：`http://localhost:4321/`。

## 5. 质量与 SEO 自动化检查

```bash
npm run check         # Astro & TypeScript 类型检查
npm run audit:data    # 品牌数据库与文章 Frontmatter 校验
npm run audit:seo     # 全站 Title/H1/Description/Canonical/JSON-LD 检查并生成 docs/seo/title-audit.csv
npm run audit:links   # 全站内部链接完整性检查
npm run audit:all     # 一键执行全部检查与构建
```

---

## 6. 无限扩展机场品牌数据库维护说明

所有品牌档案统一存放在 `src/data/brands/records/*.json`，通过 `src/data/brands/index.ts` 动态加载，**新增品牌无需修改首页或任何页面源代码**：

1. 复制 `src/data/brands/records/brand-01.json` 并重命名为 `brand-07.json`（或对应 slug）。
2. 填写真实核验后的套餐价格、流量配额、线路、协议、节点地区、官方网址与真实推广链接（商业链接自动输出 `rel="sponsored noopener noreferrer"`）。
3. 将 `verificationStatus` 更新为 `"verified"` 并将 `editorialRankEligible` 设为 `true`（未核验品牌不得入榜）。
4. 运行 `npm run audit:all` 校验并重新构建。

---

## 7. GitHub 上传步骤

> 注意：未经用户明确授权，本项目不会自动推送到远程仓库。请由站长在本地确认后手动执行：

```bash
git init
git branch -M main
git add .
git commit -m "feat: TiziHelp v2.0 SEO upgrade & full help center build"
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

## 8. Cloudflare Pages 连接与部署配置

1. 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 选择对应的 GitHub 仓库与分支：
   - **Production branch**：`main`
   - **Build command**：`npm run build`
   - **Build output directory**：`dist`
   - **Node version 环境变量**：`NODE_VERSION=20`（或 `22` / `24`）
3. 点击 **Save and Deploy** 完成首次构建。

## 9. 自定义域名绑定（`tizihelp.top`）

1. 在 Cloudflare Pages 项目内进入 **Custom domains** → **Set up a custom domain**。
2. 输入 `tizihelp.top`，按提示完成 CNAME / APEX 记录自动配置。
3. 如需支持 `www.tizihelp.top`，建议在 Cloudflare Redirect Rules 中配置 301 重定向至 `https://tizihelp.top/$1`，确保唯一规范域名。

## 10. HTTPS 配置

1. 在 Cloudflare SSL/TLS 设置中选择 **Full (strict)**。
2. 开启 **Always Use HTTPS** 与 **Automatic HTTPS Rewrites**。
3. 验证 `https://tizihelp.top/`、`https://tizihelp.top/sitemap-index.xml` 与 `https://tizihelp.top/robots.txt` 均通过 HTTPS 正常返回 `200 OK`。

## 11. Google Search Console 验证与 Sitemap 提交

详细操作见 [docs/seo/search-engine-setup.md](docs/seo/search-engine-setup.md)：
1. 访问 Google Search Console，选择 **Domain** 属性添加 `tizihelp.top`，通过 Cloudflare DNS TXT 记录完成所有权验证。
2. 在 **Sitemaps** 中提交 `https://tizihelp.top/sitemap-index.xml`。
3. 使用 URL 检查工具测试 `/` 与 `/ladder/recommend/` 的实时抓取与结构化数据。

## 12. Bing Webmaster Tools 与 IndexNow 配置

详细操作见 [docs/seo/search-engine-setup.md](docs/seo/search-engine-setup.md)：
1. 访问 Bing Webmaster Tools，添加 `https://tizihelp.top`（支持直接从 GSC 导入或 DNS/HTML 验证）。
2. 提交 `https://tizihelp.top/sitemap-index.xml`。
3. 生成 32 位十六进制 IndexNow Key，将其保存为 `public/<KEY>.txt`（内容仅为该 Key），重新部署后验证 `https://tizihelp.top/<KEY>.txt` 可公开访问。
4. 本地或 CI 执行推送（支持 `--dry-run` 预检）：

```powershell
$env:INDEXNOW_KEY="你的32位Key"
node scripts/indexnow/submit.mjs --dry-run
node scripts/indexnow/submit.mjs
```

---

## 目录结构

```text
tizihelp.top/
├── public/                 # Favicon、原创 SVG Logo、robots.txt、_redirects、_headers
├── src/
│   ├── components/         # Header、Footer、DeviceSelector、BrandFilterTable、DocRenderer
│   ├── content/            # 56 篇深度文章（articles / guides / help / knowledge / reviews）
│   ├── data/               # 无限扩展品牌数据库（records/*.json）、客户端/平台/故障目录
│   ├── layouts/            # BaseLayout、DocumentLayout
│   ├── pages/              # 全站路由、搜索接口、RSS、404
│   ├── styles/             # tokens.css、global.css、article.css
│   └── utils/              # site.ts、schema.ts、seo-titles.ts、content.ts
├── scripts/
│   ├── audit/              # validate-data.mjs、seo-audit.mjs、check-links.mjs
│   └── indexnow/           # submit.mjs
└── docs/
    ├── seo/                # keyword-research.csv、title-audit.csv、search-engine-setup.md
    └── quality/            # acceptance-report.md
```
