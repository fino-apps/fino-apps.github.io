---
name: seo-and-geo
description: 审查并补齐开源官网、文档站和 GitHub Pages 的技术 SEO 与 AI 搜索可见性（GEO），涵盖 meta、Open Graph、Twitter Card、结构化数据、favicon、robots.txt、sitemap.xml 和 llms.txt。不用于通用业务功能开发。
---

# SEO & GEO

面向开源项目官网、CLI 落地页与文档站，确保页面在搜索引擎、社交平台分享卡片和 AI 搜索助手中都能被准确抓取、展示与引用。

## 检查清单

1. **基础 Meta**
   - `<html lang="...">` 与正文语言一致。
   - `<title>` 简洁包含项目名和核心用途；`<meta name="description">` 用 1–2 句说清“是什么 + 解决什么问题”。
   - 设置 `<link rel="canonical" href="...">`、`<meta name="theme-color">` 与 `<link rel="icon">`。
2. **社交分享卡片（Open Graph / Twitter Card）**
   - 补齐 `og:type`、`og:title`、`og:description`、`og:url`、`og:image`、`og:site_name`、`og:locale`。
   - 补齐 `twitter:card`（优先 `summary_large_image`）、`twitter:title`、`twitter:description`、`twitter:image`。
   - 封面图建议 `1200×630`；对外发帖前优先导出 PNG/JPEG 版本以兼容微信、X、Slack、Discord 等平台。
3. **结构化数据与索引文件**
   - 首页可添加 `application/ld+json`（如 `SoftwareApplication` 或 `WebSite`），只填写已核实的 URL、平台和描述。
   - 站点根目录维护 `robots.txt`（指向 `sitemap.xml`）和 `sitemap.xml`。
4. **AI 搜索可见性（GEO）**
   - 维护根目录 `llms.txt`：用简洁 Markdown 写明项目定位、主要链接、真实安装/启动命令与核心能力。
   - 命令、版本号、下载链接与仓库地址必须与首页及 README 保持一致，不虚构未发布命令或外部链接。
5. **多语言扩展（可选）**
   - 新增英文页（如 `en/`）后，在互链页面补充 `hreflang`（`zh-CN`、`en`、`x-default`），并同步更新 `sitemap.xml`。

## 输出要求

- 报告缺失项、已修改文件、未自动验证的外部检查（如微信/X 卡片抓取预览）。
- 修改 HTML 后保持无障碍标签、语义化标题层级和零多余依赖。
