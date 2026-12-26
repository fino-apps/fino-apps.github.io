"""Validate a HyperFrames project, a recording project or an exported bundle."""
import argparse
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory


def check(ok, message):
    if not ok:
        raise SystemExit(message)


def probe(path):
    data = subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', path])
    return json.loads(data)['streams']


def duration(stream):
    return float(stream['duration'])


def seconds(stamp):
    h, m, s, ms = map(int, re.split('[:,]', stamp))
    return 3600*h + 60*m + s + ms/1000


def subtitles(path, expected, title):
    previous = 0
    for i, block in enumerate(path.read_text().strip().split('\n\n'), 1):
        lines = block.splitlines()
        check(len(lines) == 3 and lines[0] == str(i) and lines[2].strip(), f'字幕异常 {i}')
        if i == 1 and title is not None:
            check(lines[2] == title and title.strip(), '标题与首条字幕不一致，请重建')
        start, end = map(seconds, lines[1].split(' --> '))
        check(previous <= start < end and (i > 1 or start == 0), f'字幕时间异常 {i}')
        previous = end
    check(abs(previous - expected) < .001, '尾板字幕未对齐')


def project_duration():
    if Path('project.json').exists():
        rows = Path('build/timeline.txt').read_text().splitlines()
        project = json.loads(Path('project.json').read_text())
        entries = project['scenes']
        ids = [e if isinstance(e, str) else e["id"] for e in entries]
        check([r.split()[2] for r in rows] == ids, '请先重建时间轴')
        previous = 0
        for row, entry in zip(rows, entries):
            start, end, name, *caption = row.split(maxsplit=3)
            shot = json.loads(Path('scenes', name, 'shot.json').read_text()) if isinstance(entry, str) else entry
            check(seconds(start) == previous and seconds(end) > previous, f'{name} 时间轴不连续')
            text = project['title'] if name == 'lead' and 'title' in project else shot.get('caption', '')
            check(''.join(caption) == text.strip(), f'{name} 字幕已修改，请重建')
            if 'duration' in shot:
                check(abs(seconds(end)-previous-shot['duration']) <= 1/60, f'{name} 镜头时长不符')
            previous = seconds(end)
        return previous, Path('build/demo.srt'), project.get('title')
    html = Path('index.html').read_text()
    expected = float(re.search(r'<main [^>]*data-duration="([\d.]+)"', html)[1])
    for path in re.findall(r'(?:src="|url\()(assets/[^")]+)', html):
        check(Path(path).is_file(), '缺少素材 '+path)
    music = re.search(r'<audio [^>]*src="([^"]+)"', html)[1]
    check(abs(duration(probe(music)[0])-expected) <= .02, '配乐时长不符')
    story = Path('story.json')
    config = json.loads(story.read_text()) if story.exists() else {}
    return expected, Path('tour.srt'), config.get('title') if isinstance(config, dict) else None


def video(path, expected, preview=False):
    streams = probe(path)
    videos = [s for s in streams if s['codec_type'] == 'video']
    audio = [s for s in streams if s['codec_type'] == 'audio']
    check(len(videos) == 1 and len(audio) == (0 if preview else 1), f'{path} 音视频轨数量异常')
    v = videos[0]
    width, height, fps = (960, 540, 30) if preview else (1920, 1080, 60)
    check((v['width'], v['height'], v['codec_name'], v['avg_frame_rate']) ==
          (width, height, 'h264', f'{fps}/1'), f'{path} 编码、画幅或帧率异常')
    check(abs(int(v['nb_frames'])-round(expected*fps)) <= 1, f'{path} 帧数异常')
    check(abs(duration(v)-expected) < .05, f'{path} 时长异常')
    if audio:
        a = audio[0]
        check(a['codec_name'] == 'aac' and abs(duration(a)-duration(v)) < .05
              and abs(duration(a)-expected) < .05, '音画时长或编码异常')
    # Ignore the caption strip so subtitle changes cannot conceal a frozen screen.
    filters = 'blackdetect=d=0.1,crop=iw*0.8:ih*0.8:iw*0.1:ih*0.05,freezedetect=n=-50dB:d=3'
    args = ['ffmpeg', '-nostats', '-xerror', '-i', path, '-vf', filters]
    if audio:
        args += ['-af', 'volumedetect']
    log = subprocess.run([*args, '-f', 'null', '-'], check=True, stderr=subprocess.PIPE, text=True).stderr
    for line in log.splitlines():
        if any(key in line for key in ('black_start:', 'freeze_', 'mean_volume:', 'max_volume:')):
            print(path, line)
    if audio:
        peak = re.search(r'max_volume: (\S+) dB', log)
        check(peak and float(peak[1]) > -90, '配乐全程静音或无法检测音量')


def first_frame(path):
    return subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-frames:v', '1',
                                    '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'])


def poster_matches(master, poster):
    # Reproduce the exporter's color conversion before comparing decoded pixels.
    with TemporaryDirectory() as folder:
        reference = Path(folder) / 'frame.webp'
        subprocess.run(['ffmpeg', '-v', 'error', '-i', master, '-frames:v', '1',
                        '-c:v', 'libwebp', '-lossless', '1', reference], check=True)
        return first_frame(reference) == first_frame(poster)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('master', nargs='?', type=Path)
    parser.add_argument('--seconds', type=float, help='独立验收时指定计划时长，配合 --srt')
    for key in ('srt', 'preview', 'poster'):
        parser.add_argument('--'+key, type=Path)
    args = parser.parse_args()
    if args.seconds is not None:
        check(args.srt and args.master, '独立验收需提供主片和 --srt')
        expected, srt, title = args.seconds, args.srt, None
    else:
        expected, srt, title = project_duration()
    check(30 <= expected <= 60, '总时长超出 30–60 秒')
    subtitles(args.srt or srt, expected, title)
    if args.master:
        video(args.master, expected)
    if args.preview:
        video(args.preview, expected, True)
    if args.poster:
        check(args.master and probe(args.poster)[0]['codec_name'] == 'webp', '需要主片和 WebP 封面')
        check(poster_matches(args.master, args.poster), '封面与主片首帧不一致')
    print(f'{expected:g} 秒，所选检查通过。请复核静止、黑场和音量提示，并回放。')


if __name__ == '__main__':
    main()
