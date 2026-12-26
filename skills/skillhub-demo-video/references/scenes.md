# 实录分镜工程

## 新片

需要 Python 3、FFmpeg、ffprobe、Node.js 和 Playwright Chromium。让工程目录能解析 `playwright`，也可用 `NODE_PATH` 指向既有 node_modules。使用系统 Chrome 时设置 `HYPERFRAMES_BROWSER_PATH`。从技能目录执行：

```sh
sh scripts/new.sh /tmp/new-demo --recording
cd /tmp/new-demo
```

初始化优先读取随包的 `assets/project/assets/score.wav`，缺失时用 `SKILLHUB_VIDEO_ASSETS` 或本机完整安装包。片头使用素材包中的无标题产品截图 `lib.png` 和原版动效。尾板默认取仓库 skillhub-usage.mp4 的最后 3 秒。独立安装或其他品牌用 `SKILLHUB_VIDEO_REFERENCE` 指定尾板来源，核对截图、品牌和尾板字幕。

填写 `project.json` 顶层 `title`，保留首项 `{"id":"lead","duration":3}`。执行 `python3 scenes.py lead` 可预览片头。标题或截图改变时自动更新片头缓存。旧工程如果沿用已带文字的片头，先用新版初始化副本，迁移中段素材及分镜，避免标题叠字。

在 `project.json` 中保留首尾两项，替换示例中段。每项的 `id` 对应 `scenes/<id>/`，`source` 相对该目录。使用 16:9 视频。先实录再定时长。

```json
{"id":"ranking","source":"screen.mp4","in":0.2,"out":4.1,"duration":4,"caption":"展开技能，查看调用来源"}
```

`in`、`out` 是素材时间，单位秒，含起点、不含终点。先裁剪再适配可选的 `duration`。过短补末帧，过长截尾，不自动加速。检查动作、反馈和阅读时间，长等待应在原素材中分段剪掉。

## Web 采集

在工程内写本期操作脚本。为独立 Chromium 页面设置 1280×720 CSS 视口、DPR 2、经典浅色。先完成导航和演示数据准备。以下代码放在已有页面的异步函数内：

```js
const {scene, click, visible, hold} = await require('./capture.cjs')(page)
await scene('ranking', async () => {
  await click(page.getByRole('button', {name:'展开 fino 明细'}))
  await visible(page.getByText('按模型分布', {exact:true}).first())
  await hold(1800)
})
```

同一页面连续调用 `scene`，可用 `move(locator)`、`scrollTo(locator)` 和 `type(locator, text)`。每次只更新对应的 screen.mp4 和 capture.json。先将目标滚入视口，停稳再点击。录制器按 Chromium 实际帧时间采样到 60 fps，在页面叠加鼠标，勿再配置 pointer。整页导航后重新初始化，跨应用和已有系统指针的画面直接使用原生录屏。录制失败保留 take 目录供本地排查，交付时排除。

## 合成和验收

```sh
python3 scenes.py ranking  # 单镜头原画，按实际 ID 替换
python3 scenes.py
python3 validate.py build/demo.mp4
sh web-assets.sh build/demo.mp4 build/preview.mp4 build/poster.webp
python3 validate.py build/demo.mp4 --preview build/preview.mp4 --poster build/poster.webp
```

新片以 project.json 为唯一分镜和字幕来源。先看 build/timeline.txt，重新录制时恢复该镜头前的应用状态。相邻采集坐标偏差超过 4 CSS 像素会提示复核，裁剪后需人工检查实际接点。复用未变镜头的编码缓存，完整合成时重绘经典外框和中段字幕，导出 build/demo.mp4、build/demo.srt。build/silent.mp4 是包装前的中间文件。忽略录屏原声，按实际配乐长度保留首尾并交叉淡化，试听接缝。配乐过短时另备授权音轨。

仅有交付文件时，用 `python3 scripts/validate.py master.mp4 --seconds 57 --srt demo.srt --preview preview.mp4 --poster poster.webp`，将 57 换为分镜计划时长。检查器在产品窗口内检测静止，排除字幕带。黑场、长静止和音量需结合真实播放复核。发布使用独立文件名，首次导出后换新路径，避免覆盖已确认版本。

## 兼容已有工程

老工程继续用字符串 ID 列表和 `scenes/<id>/shot.json`，保留已有后期脚本。升级时一起复制 scenes.py、music.py、validate.py。未开启 classic 时不会自动加框或烧录字幕，需校验后期输出的最终主片。ID 仅用小写字母、数字、短横线和下划线，保留 demo、silent、classic。

- 替换画面时把新视频放入本段目录，更新 `source` 并检查裁剪范围。如果录屏已有指针，删除 `pointer` 字段。重新录制要保留上一段的结束状态和下一段的起始状态。
- 仅替换局部时，将原镜头拆为前段、替换段、后段，按顺序列入工程。前后段可通过 `../return/screen.mp4` 和 `../return/pointer.txt` 引用同一素材，分别设置裁剪点。
- `pointer.txt` 使用 FFmpeg sendcmd 格式，按本段原视频时间定位。坐标是 1080p 画布上光标图像的左上角。c0、c1、c2 依次对应 `media/` 中的 arrow.png、hand.png、text.png。切换形状时将之前的光标移到 x=-100。裁剪在合成指针后执行，原轨迹无需手动平移。轨迹路径使用简单英文文件名。
- `build/` 只存生成文件。修改编码参数、更新脚本或需要从零重建时，先移走该目录，再运行全片命令。保留各镜头素材、配置、配乐与脚本即可迁移。
