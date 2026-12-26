#!/bin/sh
# Generate a silent web preview and a lossless poster from frame zero.
set -eu
if [ "$#" -ne 3 ]; then
  echo "Usage: sh web-assets.sh master.mp4 preview.mp4 poster.webp" >&2
  exit 2
fi
ffmpeg -nostdin -v error -xerror -n -i "$1" \
  -map 0:v:0 -an -vf "fps=30,scale='min(960,iw)':-2:flags=lanczos" \
  -c:v libx264 -pix_fmt yuv420p -preset fast -crf 24 -movflags +faststart "$2" \
  -map 0:v:0 -frames:v 1 -c:v libwebp -lossless 1 "$3"
for file in "$@"; do
  ffprobe -v error -show_entries format=filename,duration:stream=codec_name,width,height,avg_frame_rate "$file"
done
