#!/usr/bin/env python3
"""Stand-in for yt-dlp used by the extraction tests: video details, a short test video and English captions."""
import json
import os
import subprocess
import sys

args = sys.argv[1:]
out = args[args.index("-o") + 1] if "-o" in args else ""
if "--dump-single-json" in args:
    print(json.dumps({"title": "Test Quiz", "channel": "Tester", "duration": 16, "extractor_key": "Youtube",
                      "webpage_url": "https://www.youtube.com/watch?v=abcdefghijk", "description": "A zoom quiz"}))
elif "--write-subs" in args:
    with open(out.replace("%(ext)s", "en.srt"), "w") as f:
        f.write("1\n00:00:01,000 --> 00:00:03,000\nWhat is this?\n\n2\n00:00:06,000 --> 00:00:08,000\nIt's a test card\n")
elif "+ba" in args[args.index("-f") + 1]:
    print("ERROR: the extraction asked for the video's sound")
    sys.exit(1)
else:
    print("[download]  50.0% of 1.00MiB")
    ffmpeg = os.environ["FAKE_FFMPEG"]
    run = subprocess.run([ffmpeg, "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=5", "-t", "16",
                          "-pix_fmt", "yuv420p", "-y", out.replace("%(ext)s", "mp4")])
    sys.exit(run.returncode)
