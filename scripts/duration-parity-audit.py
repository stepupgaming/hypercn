#!/usr/bin/env python
"""Verify generated composition durations against real reference MP4 frame counts."""
from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path

DURATION_RE = re.compile(r'data-duration="([0-9.]+)"')
FPS_RE = re.compile(r'data-fps="([0-9.]+)"')


def frame_count(mp4: Path) -> int:
    raw = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-count_frames",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=nb_read_frames",
            "-of",
            "json",
            str(mp4),
        ],
        text=True,
    )
    return int(json.loads(raw)["streams"][0]["nb_read_frames"])


def main() -> int:
    parser = argparse.ArgumentParser()
    repo = Path(__file__).resolve().parents[1]
    parser.add_argument("--components", type=Path, default=repo / "registry" / "components")
    parser.add_argument("--comparisons", type=Path, default=repo / "comparisons")
    parser.add_argument("--ids", nargs="*")
    args = parser.parse_args()

    ids = args.ids or sorted(
        p.name for p in args.comparisons.iterdir() if (p / "reference.mp4").exists()
    )
    failures: list[str] = []
    checked = 0
    for component_id in ids:
        html = args.components / component_id / "src" / "index.html"
        ref = args.comparisons / component_id / "reference.mp4"
        if not html.exists() or not ref.exists():
            failures.append(f"{component_id}: missing HTML or reference MP4")
            continue
        source = html.read_text(encoding="utf-8", errors="ignore")
        dur_match = DURATION_RE.search(source)
        fps_match = FPS_RE.search(source)
        if not dur_match or not fps_match:
            failures.append(f"{component_id}: missing data-duration or data-fps")
            continue
        declared = round(float(dur_match.group(1)) * float(fps_match.group(1)))
        actual = frame_count(ref)
        checked += 1
        if declared != actual:
            failures.append(f"{component_id}: declared={declared} reference={actual}")

    if failures:
        print(f"DURATION AUDIT FAIL checked={checked} failures={len(failures)}")
        print("\n".join(failures))
        return 1
    print(f"DURATION AUDIT PASS checked={checked}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
