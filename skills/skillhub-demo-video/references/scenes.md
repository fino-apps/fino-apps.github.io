# 实录分镜工程

把 `scripts/scenes.py` 复制到工程根目录。在该目录运行命令，需要 Python 3、FFmpeg 和 ffprobe。输入使用 16:9 视频，输出为 1920×1080、60 fps。工程只混入配置的背景音乐，忽略录屏原声。

## 快速修改

1. 在 `build/timeline.txt` 找到镜头 ID。修改 `scenes/<ID>/shot.json`，保留原始录屏。
2. 运行 `python3 scenes.py return` 单独预览示例镜头，打开 `build/return.mp4` 检查。
3. 运行 `python3 scenes.py` 更新全片。未变的镜头复用缓存，合并时直接复制视频流。修改字幕或顺序不会重编码画面。

完整导出包含 `build/silent.mp4`、独立字幕 `build/demo.srt` 和时间表 `build/timeline.txt`。指定配乐时另有 `build/demo.mp4`，配乐随成片时长循环或截短，结尾淡出。交付前检查音轨和所有改动处的前后接点。

## 工程结构

`project.json` 按播放顺序列出镜头。可调整顺序、移除或新增 ID。每个 ID 对应独立目录，使用小写字母、数字、短横线或下划线，保留名为 `demo` 和 `silent`。没有配乐时省略 `music`。

```json
{
  "music": "media/music.wav",
  "scenes": ["return", "review", "finish"]
}
```

`scenes/return/shot.json` 的裁剪起止点使用本段原视频的秒数，包含起点、不含终点。省略两项时使用整段。每段字幕自动覆盖该段，省略 `caption` 可留空。

```json
{
  "source": "screen.mp4",
  "pointer": "pointer.txt",
  "in": 0.2,
  "out": 5.6,
  "caption": "回到 hello-world，点击右上角的「AI 推荐」"
}
```

- 替换画面时把新视频放入本段目录，更新 `source` 并检查裁剪范围。如果录屏已有指针，删除 `pointer` 字段。重新录制要保留上一段的结束状态和下一段的起始状态。
- 仅替换局部时，将原镜头拆为前段、替换段、后段，按顺序列入工程。前后段可通过 `../return/screen.mp4` 和 `../return/pointer.txt` 引用同一素材，分别设置裁剪点。
- `pointer.txt` 使用 FFmpeg sendcmd 格式，按本段原视频时间定位。坐标是 1080p 画布上光标图像的左上角。c0、c1、c2 依次对应 `media/` 中的 arrow.png、hand.png、text.png。切换形状时将之前的光标移到 x=-100。裁剪在合成指针后执行，原轨迹无需手动平移。轨迹路径使用简单英文文件名。
- `build/` 只存生成文件。修改编码参数、更新脚本或需要从零重建时，先移走该目录，再运行全片命令。保留各镜头素材、配置、配乐与脚本即可迁移。
