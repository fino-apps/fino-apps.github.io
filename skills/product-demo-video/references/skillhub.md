# skillhub 与 WorkBuddy · 40 秒案例

品牌写作 skillhub，技能名为 ego-browser。沿用经典浅色主题、1920×1080、60 fps。修订时先确认当前界面和用户指定的保留项。

| 时间 | 操作和画面 | 核对重点 |
|---|---|---|
| 0–3 秒 | 展示完整技能库，轻推镜头 | 首帧标题「一个 skillhub，管理所有 AI Skills」 |
| 3–7 秒 | WorkBuddy 只显示来自市场的技能 | 提问引出官方来源，记住卡片位置 |
| 7–13 秒 | 在「发现 → 总榜」搜索 ego-browser，点击预览 | 指向 citrolabs/ego-lite，避免选错同名条目 |
| 13–17 秒 | 展开来源版本，短暂展示市场版详情 | 审批、审计和结果验证是可调用的辅助功能 |
| 17–22 秒 | 勾选 skills/ego-browser，保存并添加到 WorkBuddy | 使用隔离演示数据，避免覆盖同名技能 |
| 22–27 秒 | 回到同一视角，高亮「用户自定义」与「来自市场」 | 两个版本都可见，回应开头的问题 |
| 27–32 秒 | 在「我的助手 → WorkBuddy」打开技能详情，点击「复制示例」 | 直接看到「已复制」，不用返回技能库 |
| 32–37 秒 | 模拟在 WorkBuddy 新建任务、粘贴并发送 | 使用按钮实际复制的原文，留出阅读时间 |
| 37–40 秒 | 品牌与官网收尾 | 音乐自然淡出 |

## 更新官网时

- 从仓库根目录读取 `skillhub/index.html`、`site.js` 和 `assets/videos/skillhub-workbuddy.srt`。优先从用户已有的 HyperFrames 工程开始，仓库中的 MP4 和 SRT 不能代替编辑工程。
- 正片、字幕、封面共用 `assets/videos/skillhub-workbuddy` 文件名前缀，扩展名依次为 .mp4、.srt、.webp。静音预览使用 `assets/videos/skillhub-preview.mp4`。
- 已有 40 秒配乐在正片中。仅修改画面且时长不变时可复用该音轨，无需再次延长 30 秒的 fino-demo。
- 同步页面「快速开始」步骤和提问示例。若保留原首帧，比较新旧画面后沿用原封面。检查预览与弹窗均引用正确资源。
