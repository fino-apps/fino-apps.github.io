# Fino Apps

Fino Apps 是 Fino 生态的 GitHub Pages 首页。网站介绍 Fino CLI 的下载、安装和命令用法，说明内置 AI Skills，并展示使用 Fino 搭建的项目。Fino CLI 基于 Protobuf 契约生成 Go 后端、前端应用骨架和部署配置。

- GitHub Pages 发布地址：[fino-apps.github.io](https://fino-apps.github.io/)
- [Fino CLI 下载](https://github.com/fino-apps/fino-dist/releases)
- [AI Skills 清单](skills/README.md)
- 各产品的演示视频制作与更新统一使用 [skillhub-demo-video](skills/skillhub-demo-video/SKILL.md)，分镜、素材和播放配置见[官网演示视频维护](docs/demo-videos.md)
- [开源宣传清单与文案草稿](docs/launch-playbook.md)
- [AI 检索摘要 (`llms.txt`)](llms.txt)

## 站点文件

- `index.html` / `styles.css` / `site.js`：静态首页（含 SEO、Open Graph、Twitter Card 与 JSON-LD 结构化数据）
- `favicon.svg` / `og-image.svg` / `og-image.png`：站点图标与社交分享封面图（`1200×630` PNG）
- `robots.txt` / `sitemap.xml` / `llms.txt`：搜索引擎与 AI 搜索索引文件
- `skills/.optional/seo-and-geo` 与 `skills/.optional/oss-launch-copy`：面向官网维护和开源宣传的可选 Skill
