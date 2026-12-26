"""Run inside a generated project: python3 validate.py [master.mp4]."""
import json
import re
import subprocess
import sys
from pathlib import Path


def check(ok, message):
    if not ok:
        raise SystemExit(message)


def probe(path):
    data = subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', path])
    return json.loads(data)['streams']


html = Path('index.html').read_text()
duration = float(re.search(r'<main [^>]*data-duration="([\d.]+)"', html)[1])
check(30 <= duration <= 60, '总时长超出 30–60 秒')
for path in re.findall(r'(?:src="|url\()(assets/[^")]+)', html):
    check(Path(path).is_file(), '缺少素材 '+path)
music = re.search(r'<audio [^>]*src="([^"]+)"', html)[1]
check(abs(float(probe(music)[0]['duration'])-duration) <= .02, '配乐时长不符')
previous = 0
for i, block in enumerate(Path('tour.srt').read_text().strip().split('\n\n'), 1):
    number, timing, caption = block.splitlines()
    def seconds(stamp):
        h, m, s, ms = map(int, re.split('[:,]', stamp))
        return 3600*h+60*m+s+ms/1000
    start, end = map(seconds, timing.split(' --> '))
    check(int(number)==i and previous<=start<end<=duration and caption.strip(), '字幕异常 '+number)
    check(i>1 or start==0, '首帧字幕缺失')
    previous = end
check(previous==duration, '尾板字幕未对齐')
print('工程检查通过', duration, '秒')
if len(sys.argv)==1:
    sys.exit()
video = sys.argv[1]
streams = probe(video)
v, = [s for s in streams if s['codec_type']=='video']
a, = [s for s in streams if s['codec_type']=='audio']
check((v['width'],v['height'],v['codec_name'],v['avg_frame_rate'],a['codec_name']) ==
      (1920,1080,'h264','60/1','aac'), '主片编码或画幅异常')
check(abs(int(v['nb_frames'])-duration*60)<=1, '帧数异常')
check(all(abs(float(s['duration'])-duration)<.05 for s in (a,v)), '音画时长异常')
log = subprocess.run(['ffmpeg','-nostats','-xerror','-i',video,'-vf',
                      'blackdetect=d=0.1,freezedetect=n=-50dB:d=3','-af','volumedetect',
                      '-f','null','-'], check=True, stderr=subprocess.PIPE, text=True).stderr
for line in log.splitlines():
    if any(key in line for key in ('black_start:', 'freeze_', 'mean_volume:', 'max_volume:')):
        print(line)
print('主片解码通过。请复核上面的静止、黑场和音量提示。')
