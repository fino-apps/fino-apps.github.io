#!/bin/sh
set -eu
dest=${1:?请提供新的工程目录}
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
media="$root/assets/project/assets"
if [ ! -d "$media" ]; then
  media="${SKILLHUB_VIDEO_ASSETS:-$HOME/.codex/skills/skillhub-demo-video/assets/project/assets}"
fi
test -f "$media/score.wav" || { echo "请将 SKILLHUB_VIDEO_ASSETS 指向完整母版的 assets 目录" >&2; exit 1; }
media=$(cd "$media" && pwd)
case "${2:-}" in
  --recording)
    ref=${SKILLHUB_VIDEO_REFERENCE:-"$root/../../assets/videos/skillhub-usage.mp4"}
    test -f "$ref" || { echo "请用 SKILLHUB_VIDEO_REFERENCE 指定尾板为 3 秒的已确认母片" >&2; exit 1; }
    ref=$(cd "$(dirname "$ref")" && pwd)/$(basename "$ref")
    mkdir "$dest"
    cd "$dest"
    mkdir -p media assets scenes/outro
    for f in scenes.py validate.py music.py capture.cjs web-assets.sh; do cp "$root/scripts/$f" .; done
    cp "$root"/assets/recording/* "$root/assets/base/template.txt" "$root/assets/base/composition.cjs" .
    cp "$media/score.wav" media/
    for f in lib.png gsap.min.js logo.png; do cp "$media/$f" assets/; done
    ffmpeg -v error -sseof -3 -i "$ref" -an -c:v libx264 -crf 12 scenes/outro/screen.mp4
    exit 0 ;;
  '') folder=base; files=story.json ;;
  --reference) folder=project; files=STORYBOARD.md ;;
  *) echo '用法 new.sh 新目录 [--recording|--reference]' >&2; exit 2 ;;
esac
mkdir "$dest"
cp "$root/assets/project/hyperframes.json" "$dest/"
for f in template.txt make.cjs "$files"; do cp "$root/assets/$folder/$f" "$dest/"; done
if [ "$folder" = base ]; then
  cp "$root/scripts/music.py" "$root/assets/base/composition.cjs" "$dest/"
  mkdir "$dest/assets"
  for f in logo.png gsap.min.js score.wav lib.png rank.png focus.png type0.png type1.png type2.png type3.png type4.png type5.png type6.png type7.png type8.png type9.png type10.png result.png hover.png preview.png vers.png sel.png; do
    cp "$media"/$f "$dest/assets/"
  done
else
  cp -R "$media" "$dest/assets"
fi
cd "$dest"
node make.cjs
