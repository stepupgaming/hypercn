#!/usr/bin/env python
"""Build a 2-scene icon showcase: side-by-side Remocn vs Hypercn, 50 icons per scene.

Each scene: 1920x1080, 30 fps, 4 seconds (120 frames).
Remocn icons on the left, Hypercn icons on the right, 5 columns x 10 rows each.
"""
from __future__ import annotations
import json, re, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
CMP = ROOT / "comparisons"
SPLIT = json.loads((ROOT / "comparisons" / "icon-split-plan.json").read_text())
SCENE1 = SPLIT["scene1"]
SCENE2 = SPLIT["scene2"]
assert len(SCENE1) == 50 and len(SCENE2) == 50, (len(SCENE1), len(SCENE2))

W, H, FPS = 1920, 1080, 30
FRAMES = 120
COLS, ROWS = 5, 10
ICON_SIZE = 64
LABEL_GAP = 14
HEADER_H = 86
FOOTER_H = 42
PANEL_GAP = 24
INNER_PAD_X = 24
INNER_PAD_TOP = 18
INNER_PAD_BOTTOM = 14
SIDE_W = (W - PANEL_GAP) // 2
PANEL_INNER_H = H - HEADER_H - FOOTER_H
CELL_W = (SIDE_W - INNER_PAD_X * 2) // COLS
CELL_H = (PANEL_INNER_H - INNER_PAD_TOP - INNER_PAD_BOTTOM) // ROWS
ICON_ROW_H = ICON_SIZE + LABEL_GAP + 14

FONT_PATH = "C:/Windows/Fonts/arial.ttf"
FONT_BOLD = "C:/Windows/Fonts/arialbd.ttf"
font_label_bold = ImageFont.truetype(FONT_BOLD, 12)
font_header = ImageFont.truetype(FONT_BOLD, 28)
font_sub = ImageFont.truetype(FONT_PATH, 16)
font_panel = ImageFont.truetype(FONT_BOLD, 18)
font_panel_sub = ImageFont.truetype(FONT_PATH, 12)
font_footer = ImageFont.truetype(FONT_PATH, 13)

BG = (8, 11, 17)
PANEL_BG = (15, 20, 29)
PANEL_STROKE = (31, 40, 55)
REMOCN_ACCENT = (94, 180, 230)
HYPERCN_ACCENT = (119, 230, 182)
TEXT_BRIGHT = (245, 248, 252)
TEXT_DIM = (137, 151, 173)
TEXT_FAINT = (90, 104, 124)
REMOCN_BG_TINT = (13, 24, 33)
HYPERCN_BG_TINT = (13, 26, 22)


def probe_frames(path: Path) -> int:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=nb_frames", "-of", "json", str(path)],
        text=True, capture_output=True,
    )
    try:
        n = int(json.loads(out.stdout)["streams"][0].get("nb_frames") or 0)
    except Exception:
        n = 0
    if n <= 0:
        out2 = subprocess.run(
            ["ffmpeg", "-hide_banner", "-i", str(path), "-f", "null", "-",
             "-map", "0:v", "-count_frames"],
            text=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
        )
        m = re.search(r"frame=\s*(\d+)", out2.stderr)
        n = int(m.group(1)) if m else 0
    return n


def decode_video(path: Path) -> np.ndarray:
    n = probe_frames(path)
    raw = subprocess.check_output([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(path),
        "-vf", f"fps={FPS},scale={ICON_SIZE}:{ICON_SIZE}:flags=lanczos",
        "-frames:v", str(n), "-f", "rawvideo", "-pix_fmt", "rgba", "-",
    ])
    a = np.frombuffer(raw, dtype=np.uint8)
    expected = n * ICON_SIZE * ICON_SIZE * 4
    if a.size != expected:
        raise RuntimeError(f"decode frame mismatch {path}: {a.size} != {expected}")
    return a.reshape(n, ICON_SIZE, ICON_SIZE, 4).copy()


def cycle(arr: np.ndarray, total: int) -> np.ndarray:
    if arr.shape[0] == total:
        return arr
    if arr.shape[0] >= total:
        return arr[:total]
    out = np.empty((total, arr.shape[1], arr.shape[2], arr.shape[3]), dtype=arr.dtype)
    n = arr.shape[0]
    for i in range(total):
        out[i] = arr[i % n]
    return out


def load_icons(ids: list) -> dict:
    out = {}
    for i, id in enumerate(ids, 1):
        cand = cycle(decode_video(CMP / id / "candidate.mp4"), FRAMES)
        ref = cycle(decode_video(CMP / id / "reference.mp4"), FRAMES)
        out[id] = {"candidate": cand, "reference": ref}
        print(f"DECODE {i:2d}/100 {id}", flush=True)
    return out


def composite_icon(canvas: Image.Image, arr: np.ndarray, xy: tuple) -> None:
    """Cut the icon's own background (sampled from top-left corner) and
    alpha-blend only the foreground pixels onto the canvas."""
    icon = Image.fromarray(arr, "RGBA")
    r, g, b, _ = icon.split()
    rgb = Image.merge("RGB", (r, g, b))
    br, bg, bb = rgb.getpixel((0, 0))
    rgb_data = np.asarray(rgb, dtype=np.int16)
    diff = np.maximum(
        np.maximum(np.abs(rgb_data[:, :, 0] - br), np.abs(rgb_data[:, :, 1] - bg)),
        np.abs(rgb_data[:, :, 2] - bb),
    )
    mask = (diff > 18).astype(np.uint8) * 255
    new_alpha = Image.fromarray(mask, "L")
    icon_clean = Image.merge("RGBA", (r, g, b, new_alpha))
    canvas.alpha_composite(icon_clean, dest=xy)


def measure(d, text, font):
    b = d.textbbox((0, 0), text, font=font)
    return b[2] - b[0]


def draw_panel(d, left, top, header_label, header_sub, accent, panel_tint, icon_data, ids, frame):
    d.rounded_rectangle(
        (left, top, left + SIDE_W, top + PANEL_INNER_H),
        radius=14, fill=PANEL_BG, outline=PANEL_STROKE, width=1,
    )
    d.rectangle((left + 1, top + 1, left + SIDE_W - 1, top + 38), fill=panel_tint)
    d.rectangle((left + 1, top + 38, left + SIDE_W - 1, top + 39), fill=PANEL_STROKE)
    d.text((left + 18, top + 10), header_label, font=font_panel, fill=accent)
    d.text((left + 18 + measure(d, header_label, font_panel) + 12, top + 13),
           header_sub, font=font_panel_sub, fill=TEXT_FAINT)
    for i, id in enumerate(ids):
        row, col = divmod(i, COLS)
        cx = left + INNER_PAD_X + col * CELL_W
        cy = top + INNER_PAD_TOP + row * CELL_H
        cell_x = cx + 4
        cell_y = cy + 4
        cell_w = CELL_W - 8
        cell_h = CELL_H - 8
        if cell_w < 40 or cell_h < 40:
            continue
        # Stagger fade-in
        onset = i * 1.2
        local = frame - onset
        if local <= 0:
            alpha = 0
        elif local >= 15.0:
            alpha = 255
        else:
            alpha = int(255 * local / 15.0)
        cell = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
        cd = ImageDraw.Draw(cell)
        ix = (cell_w - ICON_SIZE) // 2
        iy = (cell_h - ICON_ROW_H) // 2
        icon_arr = icon_data[id][("candidate" if header_label == "HYPERCN" else "reference")][frame]
        composite_icon(cell, icon_arr, (ix, iy))
        name = id.removeprefix("icon-")
        maxw = cell_w - 12
        label = name
        while measure(cd, label, font_label_bold) > maxw and len(label) > 5:
            label = label[:-2] + "…"
        label_color = accent if alpha >= 255 else TEXT_FAINT
        tw = measure(cd, label, font_label_bold)
        cd.text(((cell_w - tw) // 2, iy + ICON_SIZE + LABEL_GAP), label,
                font=font_label_bold, fill=label_color)
        if alpha < 255:
            r, g, b, a = cell.split()
            a = a.point(lambda p: int(p * alpha / 255))
            cell = Image.merge("RGBA", (r, g, b, a))
        d.bitmap((cell_x, cell_y), cell)


def draw_scene(out_path: Path, scene_idx: int, ids: list, icon_data: dict,
               title: str, subtitle: str, total_scenes: int) -> None:
    enc = subprocess.Popen([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-an", "-c:v", "h264_nvenc", "-preset", "p5", "-tune", "hq",
        "-rc", "vbr", "-b:v", "3400k", "-maxrate", "4200k", "-bufsize", "8400k",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out_path),
    ], stdin=subprocess.PIPE)
    scene_accent = REMOCN_ACCENT if scene_idx == 1 else HYPERCN_ACCENT
    for frame in range(FRAMES):
        im = Image.new("RGB", (W, H), BG)
        d = ImageDraw.Draw(im)
        # Header
        d.text((42, 28), f"SCENE {scene_idx} OF {total_scenes}",
               font=font_sub, fill=scene_accent)
        d.text((42, 52), title, font=font_header, fill=TEXT_BRIGHT)
        d.text((42 + measure(d, title, font_header) + 16, 58),
               subtitle, font=font_sub, fill=TEXT_DIM)
        d.text((W - measure(d, "HYPERCN REMOTION PORT", font_sub) - 42, 28),
               "HYPERCN REMOTION PORT", font=font_sub, fill=TEXT_DIM)
        d.text((W - measure(d, f"FRAME {frame+1:03d} / {FRAMES}", font_sub) - 42, 52),
               f"FRAME {frame+1:03d} / {FRAMES}", font=font_sub, fill=TEXT_FAINT)
        # Two panels
        left_x = 0
        right_x = SIDE_W + PANEL_GAP
        draw_panel(d, left_x, HEADER_H, "REMOCN", "Reference render (Remotion)",
                   REMOCN_ACCENT, REMOCN_BG_TINT, icon_data, ids, frame)
        draw_panel(d, right_x, HEADER_H, "HYPERCN", "HyperFrames port",
                   HYPERCN_ACCENT, HYPERCN_BG_TINT, icon_data, ids, frame)
        # Footer
        fy = H - FOOTER_H + 10
        d.text((42, fy), "Side-by-side · 50 icons per scene · 5×10 grid · 64px each",
               font=font_footer, fill=TEXT_FAINT)
        d.text((W - measure(d, "hypercn.dev  ·  remocn.dev", font_footer) - 42, fy),
               "hypercn.dev  ·  remocn.dev", font=font_footer, fill=TEXT_FAINT)
        enc.stdin.write(np.asarray(im, dtype=np.uint8).tobytes())
    enc.stdin.close()
    if enc.wait() != 0:
        raise RuntimeError(f"encoder exit {enc.returncode}")


def main():
    OUT = Path("F:/tmp/hypercn-icon-scenes")
    OUT.mkdir(parents=True, exist_ok=True)
    all_ids = SCENE1 + SCENE2
    icon_data = load_icons(all_ids)
    s1 = OUT / "icon-scene-1.mp4"
    s2 = OUT / "icon-scene-2.mp4"
    draw_scene(s1, 1, SCENE1, icon_data, "Icons 1–50", "Activity → Lock", 2)
    print("SCENE1_DONE", s1)
    draw_scene(s2, 2, SCENE2, icon_data, "Icons 51–100", "Log Out → Zap", 2)
    print("SCENE2_DONE", s2)
    final = OUT / "hypercn-icon-showcase-2-scenes.mp4"
    lf = OUT / "concat.txt"
    lf.write_text("\n".join(
        f"file '{(OUT/f'icon-scene-{i}.mp4').as_posix()}'" for i in (1, 2)
    ) + "\n")
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
         "-f", "concat", "-safe", "0", "-i", str(lf),
         "-c", "copy", "-movflags", "+faststart", str(final)], check=True)
    for p in [s1, s2, final]:
        s = json.loads(subprocess.run(
            ["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
             "-show_entries", "stream=nb_read_frames,width,height,r_frame_rate",
             "-of", "json", str(p)], text=True, capture_output=True
        ).stdout)["streams"][0]
        print("PROBE", p.name, "frames", s["nb_read_frames"],
              f"{s['width']}x{s['height']}", s["r_frame_rate"])


if __name__ == "__main__":
    main()
