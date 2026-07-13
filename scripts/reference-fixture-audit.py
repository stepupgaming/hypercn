#!/usr/bin/env python
"""Check generated props against explicit fixtures in the real Remotion harnesses.

Sources (pinned Remocn checkout):
- src/remotion/motion-batch-root.tsx (SCENES)
- scripts/port-render.mts (compFor)
Only explicit harness props are listed; config-default references are intentionally
outside this audit.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

EXPECTED = {
    "soft-blur-in": {"text": "Think different."},
    "per-character-rise": {"text": "One more thing."},
    "bottom-up-letters": {"text": "Shift"},
    "top-down-letters": {"text": "Signal"},
    "micro-scale-fade": {"text": "Welcome to motion."},
    "scale-down-fade": {"text": "Quietly refined."},
    "blur-out-up": {"text": "Clear in, airy out."},
    "focus-blur-resolve": {"text": "Focus resolves clearly."},
    "line-by-line-slide": {"text": "Think different.\nDo more."},
    "per-word-crossfade": {"fromText": "Old message here", "toText": "New message now"},
    "staggered-fade-up": {"text": "Ship faster with remocn"},
    "mask-reveal-up": {"text": "Designed to move.\nBuilt to focus."},
    "tracking-in": {"text": "tracking in"},
    "inline-highlight": {"before": "The ", "highlight": "quick", "after": " brown fox"},
    "strikethrough-replace": {"from": "obsolete", "to": "shipped"},
    "confetti": {"particleCount": 120, "seed": 7},
    "typewriter": {"text": "Ship faster with remocn."},
    "spring-scale-in": {"text": "Fast. Crisp. Fluid."},
    "value-swap": {"values": ["Instant", "Smooth", "Reliable"], "at": [30, 60]},
    "short-slide-down": {"text": "Build from above."},
    "marker-highlight": {"before": "Made for ", "highlight": "builders", "after": "."},
    "fade-through": {"fromText": "Calm transitions.", "toText": "Fade through content."},
    "shared-axis-y": {"fromText": "Layered navigation.", "toText": "Hierarchy made clear."},
    "shared-axis-z": {"fromText": "Zooming between states.", "toText": "Elevate and settle."},
    "shimmer-sweep": {"text": "Generating"},
}
PROPS_RE = re.compile(r"const props=(\{.*?\});\s*const cfg=", re.DOTALL)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--root",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "registry" / "components",
    )
    args = parser.parse_args()
    failures: list[str] = []
    for component_id, expected in EXPECTED.items():
        html = args.root / component_id / "src" / "index.html"
        match = PROPS_RE.search(html.read_text(encoding="utf-8", errors="ignore"))
        if not match:
            failures.append(f"{component_id}: missing const props JSON")
            continue
        actual = json.loads(match.group(1))
        for key, value in expected.items():
            if actual.get(key) != value:
                failures.append(
                    f"{component_id}.{key}: actual={actual.get(key)!r} expected={value!r}"
                )
    if failures:
        print(f"REFERENCE FIXTURE AUDIT FAIL failures={len(failures)}")
        print("\n".join(failures))
        return 1
    print(f"REFERENCE FIXTURE AUDIT PASS checked={len(EXPECTED)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
