# Fino Apps 开源宣传清单与文案草稿

这份文档汇总了对外宣传 Fino CLI 与生态项目（如 SkillHub）时的发帖前检查项和各渠道文案草稿。发布前请核对版本号、下载链接与配图。

## 发帖前检查清单

- [ ] 实测首页「安装 Fino」「安装插件并生成服务」「启动服务」命令，确认与最新 Release 一致
- [x] 已从 `og-image.svg` 导出 `1200×630` 的 `og-image.png`，并在 `index.html` 中引用 `og-image.png`（兼容微信、X、Slack、Discord 卡片预览）
- [ ] 录制一段 30–60 秒的终端 Demo GIF（`fino create` → `fino build --targets=service` → 启动并访问示例 API）
- [ ] 确认 `SkillHub` 仓库 README 已有功能截图和使用说明

---

## 渠道一：V2EX（分享创造）

**标题备选**
- 做了一个用 Protobuf 契约 + AI Skills 搭建 Go 微服务的 CLI：Fino
- 用 AI 写 Go 微服务总是跑偏？我整理了一套契约驱动的脚手架和 Skills

**正文草稿**

```markdown
最近在用 AI 辅助写 Go 微服务时，发现一个常见痛点：只靠对话生成代码，前后端接口、目录结构和部署配置很容易越改越乱。

所以我做了 Fino（官网：https://fino-apps.github.io/ ），核心思路很简单：

1. **Protobuf 契约驱动**：一份 `proto/` 定义数据类型与服务接口，统一生成 `go/`、`backend/` 和 `deploy/`。
2. **标准可维护代码**：生成目录清晰、归属明确，保留扩展点和合并标记，不绑定黑盒运行时。
3. **开箱内置 AI Skills**：`fino create` 时会一并安装工程、设计、安全等 Skills（`.agents/skills` / `.claude/skills`），让 AI 助手直接按契约和代码归属协作。

目前还基于 Fino 做了个单机 Skill 管理工具 SkillHub（https://github.com/fino-apps/skillhub ），用来从本地或 GitHub 收录、对比和导出 Skill。

CLI 下载与使用指南：https://fino-apps.github.io/
所有公开仓库：https://github.com/fino-apps

目前处于早期迭代阶段，支持 macOS（arm64/amd64）和 Linux（x86-64），欢迎大家试用、提 Issue 或吐槽哪里用起来不够顺手。
```

---

## 渠道二：掘金 / 知乎

**标题备选**
- 从 Protobuf 到 Go 微服务：用 Fino 和 AI Skills 搭建可维护的服务骨架
- 为什么我用 Protobuf 契约 + Skills 来规范 AI 写 Go 微服务？

**正文结构**
1. **痛点**：Vibe Coding 写 Demo 很快，但项目一旦开始加接口、改前端、补部署，AI 很容易破坏原有边界。
2. **方案**：用 `proto/` 当单一事实源 + `fino` 生成 `go/` `backend/` `deploy/` + 内置 Skills 约束 AI 行为。
3. **3 步跑通**：贴上官网的 `fino create` → `fino doctor` → `fino build` → 启动服务命令，附上终端截图/GIF。
4. **实战案例**：介绍 `SkillHub`（它解决了什么问题、目录结构如何保持清晰）。
5. **反馈与链接**：官网、Releases、SkillHub 仓库、Issue 入口。

---

## 渠道三：Show HN（补充英文页或英文 README 后发）

**标题**
`Show HN: Fino – Protobuf-driven Go microservice CLI with built-in AI coding skills`

**正文草稿**
```text
Hi HN,

I built Fino, a CLI that generates Go backend services, frontend skeletons, and deployment configs from Protobuf contracts, bundled with AI coding skills for assistants like Claude and Codex.

The goal is to keep AI-assisted development maintainable: instead of letting an agent invent new layouts or drift between APIs and configs, `proto/` stays the single source of truth while generated code and user code keep clear ownership boundaries.

Quick workflow:
  fino create && cd hello-world
  fino doctor --targets=service
  fino build --targets=service

Website (zh-CN for now): https://fino-apps.github.io/
Releases: https://github.com/fino-apps/fino-dist/releases
Example app built with Fino (SkillHub): https://github.com/fino-apps/skillhub

I'd love feedback on the workflow, generated layout, and what skills would make this more useful for Go teams.
```

---

## 渠道四：X / 短动态

```text
用 AI 写 Go 微服务容易越改越乱？

我做了 Fino：
- Protobuf 契约驱动，统一生成 go/ backend/ deploy/
- 代码归属清晰，不锁死黑盒框架
- 内置 8 个工程/设计/安全 AI Skills

快速开始 & 示例项目 SkillHub：
https://fino-apps.github.io/
```
