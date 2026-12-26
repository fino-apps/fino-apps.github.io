# 新片与复刻

## HyperFrames 新片

从技能根目录执行。使用新的工作目录。仓库版通过已安装的完整包或 SKILLHUB_VIDEO_ASSETS 获取母版素材。

```sh
SKILL_DIR="$PWD"
sh scripts/new.sh /tmp/new-demo
cd /tmp/new-demo
# 在副本中改 story.json 和界面图后重建
node make.cjs
python3 "$SKILL_DIR/scripts/validate.py"
# 使用工程或技能目录可解析的 Playwright，可用 HYPERFRAMES_BROWSER_PATH 指定 Chromium
node "$SKILL_DIR/scripts/layout.cjs"
HF="$HOME/.codex/skills/hyperframes/scripts/plugin-cli.mjs"
node "$HF" lint
node "$HF" check
node "$HF" snapshot . --at "$(cat snapshots.txt)"
node "$HF" render . --fps 60 --workers 3 --skill=hyperframes -o master.mp4
python3 "$SKILL_DIR/scripts/validate.py" master.mp4
sh "$SKILL_DIR/scripts/web-assets.sh" master.mp4 preview.mp4 poster.webp
```

- 默认生成一份可运行的搜索示例，必须换成本期真实案例。在 story.json 中修改 title 和 scenes。旧版数组放入 scenes，补充本期 title。assets/lib.png 使用无标题产品截图，保留片头版式、片尾、配色和动效函数。每项的 seconds 是该镜头完整时长，包含动作和反馈。全长为所有镜头之和加首尾各 3 秒。增删镜头自动顺延，不能把 40 秒参考片简单拉伸。
- 每个镜头需要 caption、seconds、screen。界面图放在 assets，填写不含 .png 的文件名。camera 为 [倍率,中心横坐标,中心纵坐标]，不填则沿用上一个机位。click 或 move 二选一，使用 1280×720 CSS 坐标。hover 为点击前的悬停图。typing 为按输入顺序排列的图片名。result 为真实反馈图。连续操作时，上一幕 result 通常就是下一幕 screen。窗口切换、长滚动和复杂原生动画优先采集实录，必要时沿用参考工程的独立场景代码，勿用静帧硬切模拟滚动。
- 字幕每句建议 8–20 字，每秒 4–7 个汉字，至少 1.5 秒。长英文名结合实际字宽复核。检查网页中各 .caption span 的 scrollWidth 和实际显示宽度，左右至少各留 64 像素，溢出时改短文字。交付前搜索旧案例名称，核对无关截图和未使用素材，旧案例专用资源不要打进新包。
- score.wav 是获准使用的原 40 秒素材，保持不变。生成器重建 music.wav，保留首尾并用 1.2 秒交叉淡化适配中段。听感优先，若节拍错位则另行调整剪接点。使用独立配乐时先完成构建，再替换 music.wav 并重新验证。
- 对照上一期首帧、正常机位、按钮特写、结果和尾板做并排检查。用 FFmpeg 的 scale、hstack、tile 生成对照图。检查实际渲染的文字与动画，layout.cjs 检查数字字面量 tap 调用的指针与标记坐标，不能判断按钮的真实语义。静态检查不能替代回放。按 production.md 完成动态验收及官网派生文件。

## 复刻原片

使用 `sh scripts/new.sh 新目录 --reference`。原有 40 秒 WorkBuddy 定制工程逐字保留，其中绝对时点只服务复刻和局部修订。更换主题、改变结构或时长时使用上面的新片流程。production.md 的 caps、names、固定快照时间和配乐还原命令仅适用于原片。
