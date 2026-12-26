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


def intro(title):
    digest = hashlib.sha256(title.encode())
    for name in ("intro.cjs", "composition.cjs", "template.txt", "assets/lib.png", "assets/gsap.min.js"):
        digest.update(Path(name).read_bytes())
    target = OUT / "lead.mp4"
    stamp = target.with_suffix(".sha256")
    if not target.exists() or not stamp.exists() or stamp.read_text() != digest.hexdigest():
        subprocess.run(["node", "intro.cjs"], check=True)
        if frames(target) != 3 * FPS:
            raise ValueError("Expected a 3 second intro")
        stamp.write_text(digest.hexdigest())
    return target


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
    filters += ",setpts=PTS-STARTPTS"
    if "duration" in shot:
        count = round(shot["duration"] * FPS)
        if count < 1:
            raise ValueError(f"{name}: invalid duration")
        # Trim source before padding: never borrow the next interaction.
        filters += f",tpad=stop_mode=clone:stop={count},trim=end_frame={count}"
    filters += ",format=yuv420p"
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
    if not tmp.stat().st_size or not frames(tmp):
        raise ValueError(f"{name}: no frames")
    tmp.replace(target)
    stamp.write_text(digest.hexdigest())
    return target


def timestamp(n):
    seconds, ms = divmod(round(n * 1000 / FPS), 1000)
    minutes, seconds = divmod(seconds, 60)
    return f"{minutes // 60:02}:{minutes % 60:02}:{seconds:02},{ms:03}"


def classic(clips, lengths):
    subprocess.run(["node", "frames.cjs"], check=True)
    start, stop = lengths[0], sum(lengths[:-1])
    layers = [f"file '{path.stem}.png'\nduration {n/FPS:.9f}\n"
              for (path, _), n in zip(clips[1:-1], lengths[1:-1])]
    (OUT / "layers.txt").write_text("".join(layers))
    graph = (
        "[0:v]split=3[a][b][c];"
        f"[a]trim=end_frame={start},setpts=PTS-STARTPTS[first];"
        f"[b]trim=start_frame={start}:end_frame={stop},setpts=PTS-STARTPTS,"
        "scale=1600:900:flags=lanczos,setsar=1,pad=1920:1080:160:44[screen];"
        "[screen][1:v]overlay=0:0[mid];"
        f"[c]trim=start_frame={stop},setpts=PTS-STARTPTS[last];"
        "[first][mid][last]concat=n=3:v=1:a=0,settb=1/60,setpts=N[v]"
    )
    ffmpeg("-i", OUT / "silent.mp4", "-f", "concat", "-safe", "0", "-i", OUT / "layers.txt",
           "-filter_complex", graph, "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast",
           "-crf", "15", "-r", "60", OUT / "classic.mp4")
    return OUT / "classic.mp4"


def assemble(project, clips):
    timeline, captions, playlist, lengths = [], [], [], []
    total = 0
    for path, caption in clips:
        count = frames(path)
        lengths.append(count)
        start, stop = timestamp(total), timestamp(total + count)
        timeline.append(f"{start}  {stop}  {path.stem}  {caption}\n")
        if caption:
            captions.append(f"{len(captions)+1}\n{start} --> {stop}\n{caption}\n\n")
        playlist.append(f"file '{path.name}'\nduration {count / FPS:.9f}\n")
        total += count
    (OUT / "timeline.txt").write_text("".join(timeline))
    (OUT / "demo.srt").write_text("".join(captions).rstrip("\n") + "\n")
    listing = OUT / "clips.txt"
    listing.write_text("".join(playlist))
    silent = OUT / "silent.mp4"
    ffmpeg("-f", "concat", "-i", listing, "-c", "copy", "-movflags", "+faststart", silent)
    if frames(silent) != total:
        raise ValueError("Unexpected frame count after concatenation")
    if project.get("classic"):
        silent = classic(clips, lengths)
        if frames(silent) != total:
            raise ValueError("Classic frame count mismatch")
    if project.get("music"):
        from music import prepare
        prepare(project["music"], OUT / "music.wav", total / FPS)
        ffmpeg("-i", silent, "-i", OUT / "music.wav", "-map", "0:v", "-map", "1:a",
               "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
               OUT / "demo.mp4")
    print(f"{total} frames, {total / FPS:.3f}s")


def check_join(name, shot, previous):
    path = Path("scenes", name, "capture.json")
    if not path.exists():
        return None
    capture = json.loads(path.read_text())
    if previous and max(abs(a-b) for a, b in zip(previous, capture["entry"])) > 4:
        print(f"复核 {name} 的指针衔接：{previous} → {capture['entry']}")
    if "in" in shot or "out" in shot or round(shot.get("duration", 60)*FPS) < capture["frames"]:
        print(f"复核 {name} 裁剪后的首尾位置")
        return None
    return capture["exit"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scene", nargs="?", help="render only this scene")
    args = parser.parse_args()
    project = json.loads(Path("project.json").read_text())
    entries = project["scenes"]
    names = [entry if isinstance(entry, str) else entry["id"] for entry in entries]
    if project.get("classic") and (len(names) < 3 or any(isinstance(e, str) for e in entries)):
        parser.error("Classic projects need inline intro, action and outro scenes")
    if not names or len(set(names)) != len(names) or not all(
        re.fullmatch(r"[a-z0-9_-]+", n) and n not in ("demo", "silent", "classic") for n in names
    ):
        parser.error("Use unique scene IDs with lowercase letters, digits, - or _")
    if args.scene and args.scene not in names:
        parser.error("Unknown scene: " + args.scene)
    if "title" in project:
        if names[0] != "lead" or entries[0] != {"id": "lead", "duration": 3}:
            parser.error("Use a 3 second lead without a baked-in source or duplicate caption")
        if not isinstance(project["title"], str) or not project["title"].strip():
            parser.error("请在 project.json 填写本期 title")
    OUT.mkdir(exist_ok=True)
    clips = []
    previous = None
    for name, entry in zip(names, entries):
        if args.scene and name != args.scene:
            continue
        if name == "lead" and "title" in project:
            clips.append((intro(project["title"]), project["title"]))
            continue
        shot = json.loads((Path("scenes") / name / "shot.json").read_text()) if isinstance(entry, str) else entry
        if "\n" in shot.get("caption", ""):
            parser.error(f"{name}: use a single-line caption")
        previous = check_join(name, shot, previous)
        clips.append((render(name, shot), shot.get("caption", "")))
    if args.scene:
        print(clips[0][0])
    else:
        assemble(project, clips)


if __name__ == "__main__":
    main()
