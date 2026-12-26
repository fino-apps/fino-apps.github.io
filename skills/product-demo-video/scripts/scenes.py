"""Build individual 1080p60 demo shots, then join them without re-encoding."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

FPS = 60
OUT = Path("build")
CURSORS = ("arrow", "hand", "text")


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)


def frames(path):
    return int(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=nb_frames", "-of", "csv=p=0", path
    ]))


def render(name, shot):
    folder = Path("scenes") / name
    inputs = [folder / shot["source"]]
    filters = "fps=60,scale=1920:1080:flags=lanczos,setsar=1"
    if shot.get("pointer"):
        pointer = folder / shot["pointer"]
        inputs.extend(Path("media") / (key + ".png") for key in CURSORS)
        filters += (
            f",format=yuv444p,sendcmd=f={pointer}[v];"
            "[1]scale=26:35[a];[2]scale=48:48[h];[3]scale=14:27[t];"
            "[v][a]overlay@c0=x=-100:format=yuv444[v1];"
            "[v1][h]overlay@c1=x=-100:format=yuv444[v2];"
            "[v2][t]overlay@c2=x=-100:format=yuv444"
        )
    start, end = shot.get("in", 0), shot.get("out")
    if start < 0 or (end is not None and end <= start):
        raise ValueError(f"{name}: invalid trim range")
    filters += f",trim=start={start}" + (f":end={end}" if end is not None else "")
    filters += ",setpts=PTS-STARTPTS,format=yuv420p"
    digest = hashlib.sha256(filters.encode())
    for file in inputs + ([pointer] if shot.get("pointer") else []):
        with file.open("rb") as stream:
            for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                digest.update(chunk)
    target = OUT / f"{name}.mp4"
    stamp = target.with_suffix(".sha256")
    if target.exists() and stamp.exists() and stamp.read_text() == digest.hexdigest():
        return target
    print("Rendering", name, flush=True)
    tmp = OUT / f"{name}.tmp.mp4"
    ffmpeg(*(arg for file in inputs for arg in ("-i", file)), "-filter_complex", filters,
           "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "15",
           "-threads", "6", "-bf", "0", "-video_track_timescale", "60000", tmp)
    if not frames(tmp):
        raise ValueError(f"{name}: no frames")
    tmp.replace(target)
    stamp.write_text(digest.hexdigest())
    return target


def timestamp(n):
    seconds, ms = divmod(round(n * 1000 / FPS), 1000)
    minutes, seconds = divmod(seconds, 60)
    return f"{minutes // 60:02}:{minutes % 60:02}:{seconds:02},{ms:03}"


def assemble(project, clips):
    timeline, captions, playlist = [], [], []
    total = 0
    for path, caption in clips:
        count = frames(path)
        start, stop = timestamp(total), timestamp(total + count)
        timeline.append(f"{start}  {stop}  {path.stem}  {caption}\n")
        if caption:
            captions.append(f"{len(captions)+1}\n{start} --> {stop}\n{caption}\n\n")
        playlist.append(f"file '{path.name}'\nduration {count / FPS:.9f}\n")
        total += count
    (OUT / "timeline.txt").write_text("".join(timeline))
    (OUT / "demo.srt").write_text("".join(captions))
    listing = OUT / "clips.txt"
    listing.write_text("".join(playlist))
    silent = OUT / "silent.mp4"
    ffmpeg("-f", "concat", "-i", listing, "-c", "copy", "-movflags", "+faststart", silent)
    if frames(silent) != total:
        raise ValueError("Unexpected frame count after concatenation")
    if project.get("music"):
        duration = total / FPS
        fade = min(2, duration)
        ffmpeg("-i", silent, "-stream_loop", "-1", "-i", project["music"],
               "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac",
               "-b:a", "192k", "-af", f"afade=t=out:st={duration-fade}:d={fade}",
               "-t", str(duration), "-movflags", "+faststart", OUT / "demo.mp4")
    print(f"{total} frames, {total / FPS:.3f}s")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scene", nargs="?", help="render only this scene")
    args = parser.parse_args()
    project = json.loads(Path("project.json").read_text())
    names = project["scenes"]
    if not names or len(set(names)) != len(names) or not all(
        re.fullmatch(r"[a-z0-9_-]+", n) and n not in ("demo", "silent") for n in names
    ):
        parser.error("Use unique scene IDs with lowercase letters, digits, - or _")
    if args.scene and args.scene not in names:
        parser.error("Unknown scene: " + args.scene)
    OUT.mkdir(exist_ok=True)
    clips = []
    for name in ([args.scene] if args.scene else names):
        shot = json.loads((Path("scenes") / name / "shot.json").read_text())
        clips.append((render(name, shot), shot.get("caption", "")))
    if args.scene:
        print(clips[0][0])
    else:
        assemble(project, clips)


if __name__ == "__main__":
    main()
