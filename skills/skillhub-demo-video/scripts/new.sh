#!/bin/sh
set -eu
dest=${1:?请提供新的工程目录}
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
media="$root/assets/project/assets"
if [ ! -d "$media" ]; then
  media="${SKILLHUB_VIDEO_ASSETS:-$HOME/.codex/skills/skillhub-demo-video/assets/project/assets}"
fi
test -f "$media/score.wav" || { echo "请将 SKILLHUB_VIDEO_ASSETS 指向完整母版的 assets 目录" >&2; exit 1; }
case "${2:-}" in
  '') folder=base; files=story.json ;;
  --reference) folder=project; files=STORYBOARD.md ;;
  *) echo '用法 new.sh 新目录 [--reference]' >&2; exit 2 ;;
esac
mkdir "$dest"
cp "$root/assets/project/hyperframes.json" "$dest/"
for f in template.txt make.cjs "$files"; do cp "$root/assets/$folder/$f" "$dest/"; done
if [ "$folder" = base ]; then
  mkdir "$dest/assets"
  for f in logo.png gsap.min.js score.wav lib.png rank.png focus.png type0.png type1.png type2.png type3.png type4.png type5.png type6.png type7.png type8.png type9.png type10.png result.png hover.png preview.png vers.png sel.png; do
    cp "$media"/$f "$dest/assets/"
  done
else
  cp -R "$media" "$dest/assets"
fi
cd "$dest"
node make.cjs
