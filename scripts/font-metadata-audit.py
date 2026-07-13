#!/usr/bin/env python
"""Reject generated bundles that embed unapproved or mislabeled font binaries.

The approved hashes come from the exact Latin normal faces exposed by the pinned
@remotion/google-fonts package in C:/Projects/remocn-upstream. Every matching
@font-face declaration must also explicitly declare font-style:normal.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import re
from pathlib import Path

APPROVED_SHA256 = {
    "Geist": "19f9c92546aa300c312235e3125af1b81394d8db9a4bc4a425cd5b641d2d54e1",
    "GeistMono": "af61b969e7f999969f6af576e584ee85dca301a008a76be1251d172d56b9904c",
    "Inter": "3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62",
    "JetBrainsMono": "18be452724bfdc236c074ca94a249a7f41a86752c7d04ab258ce9ed5651f6a7e",
    "Manrope": "a30ddcd349703aff7464c34bef3fffdff405ee50c113440d7c8693c02d210972",
}
FACE_RE = re.compile(
    r'@font-face\{font-family:"(?P<family>[^"]+)";'
    r'src:url\(data:font/woff2;base64,(?P<data>[A-Za-z0-9+/=]+)\) '
    r'format\("woff2"\);(?P<tail>[^}]*)\}'
)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--root",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "registry" / "components",
    )
    args = parser.parse_args()

    failures: list[str] = []
    checked_faces = 0
    checked_files = 0
    for html in sorted(args.root.glob("*/src/index.html")):
        text = html.read_text(encoding="utf-8", errors="ignore")
        faces = list(FACE_RE.finditer(text))
        if not faces:
            continue
        checked_files += 1
        for face in faces:
            family = face.group("family")
            expected = APPROVED_SHA256.get(family)
            if expected is None:
                continue
            checked_faces += 1
            actual = hashlib.sha256(base64.b64decode(face.group("data"))).hexdigest()
            if actual != expected:
                failures.append(f"{html}: {family} hash {actual} != {expected}")
            if "font-style:normal;" not in face.group("tail"):
                failures.append(f"{html}: {family} lacks explicit font-style:normal")

    if failures:
        print(f"FONT AUDIT FAIL files={checked_files} faces={checked_faces} failures={len(failures)}")
        print("\n".join(failures))
        return 1
    print(f"FONT AUDIT PASS files={checked_files} faces={checked_faces}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
