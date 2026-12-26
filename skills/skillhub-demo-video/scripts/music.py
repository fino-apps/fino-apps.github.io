"""Fit an authorized local score, preserving the original attack and decay."""
from pathlib import Path
import shutil
import subprocess
import sys


def prepare(source, target, seconds):
    length = float(subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries',
        'stream=duration', '-of', 'csv=p=0', source]))
    if abs(seconds-length) < .001 and Path(source).suffix.lower() == '.wav':
        shutil.copyfile(source, target)
        return
    fade = min(1.2, seconds/4)
    cut = (seconds+fade)/2
    if cut > length:
        raise ValueError('原配乐太短，请提供更长的授权音轨')
    graph = (f'[0:a]atrim=end={cut},asetpts=PTS-STARTPTS[a];'
             f'[1:a]atrim=start={length-cut},asetpts=PTS-STARTPTS[b];'
             f'[a][b]acrossfade=d={fade}:c1=qsin:c2=qsin')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', source, '-i', source,
                    '-filter_complex', graph, target], check=True)


if __name__ == '__main__':
    prepare(sys.argv[1], sys.argv[2], float(sys.argv[3]))
