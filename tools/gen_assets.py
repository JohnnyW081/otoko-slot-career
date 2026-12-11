#!/usr/bin/env python3
"""为职场人生版生成占位素材（覆盖原成人素材，全部 SFW）。

规则：
- 所有 webp：纯色卡 + 文件名标签，尺寸按用途区分
- 所有 mp4：1 秒纯色 H.264，风格统一（暂不使用 ffmpeg 时用最小 MKV 不行，这里调 ffmpeg）
"""
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
UI = ROOT / "ui"
MEDIA = ROOT / "media"

# 18 个伙伴 id -> 视频数
PARTNERS = {
    "star": 6, "unicorn": 3, "bigco": 3, "midco": 3, "agency": 3, "startup": 3,
    "vendor": 3, "peer": 3, "local": 3, "headhunt": 3, "client": 3, "friend": 3,
    "rival": 3, "mentor": 3, "investor": 3, "recruiter": 3, "press": 3, "partner": 3,
}

LOSE = ["lose_stuck", "lose_quietquit", "lose_burnt", "lose_debt",
        "lose_inflated", "lose_himo", "lose_fired", "lose_info", "lose_harass"]

UI_NAMES = ["logo", "uranai", "appicon", "title_bg",
            "bg_school", "bg_univ", "bg_office", "bg_night", "bg_hotel",
            "bg_rush", "btn", "burst_gold", "burst_rainbow",
            "cab_frame", "cab_rush", "cut_gold", "cut_rainbow", "cut_red",
            "fz_bg", "fz_curtain", "fz_stage", "suzu_big",
            "w_freeze", "w_fukkatsu", "w_kakusei", "w_kakutei", "w_rush"]
ICONS = ["face", "height", "money", "talk", "muscle", "chin", "crown", "lock"]

# 职场配色：沉稳蓝灰 + 金色点缀
PALETTES = {
    "bg_school": ((236, 240, 245), (70, 90, 120)),
    "bg_univ": ((232, 238, 243), (60, 85, 115)),
    "bg_office": ((235, 240, 248), (50, 75, 110)),
    "bg_night": ((38, 44, 58), (200, 210, 225)),
    "bg_hotel": ((242, 240, 236), (95, 80, 60)),
    "bg_rush": ((28, 34, 48), (255, 200, 70)),
    "title_bg": ((240, 243, 248), (45, 65, 100)),
}
DEFAULT_BG = ((240, 242, 246), (90, 105, 130))


def font(size):
    for p in ["C:/Windows/Fonts/msyh.ttc", "C:/Windows/Fonts/simhei.ttf",
              "C:/Windows/Fonts/arial.ttf"]:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def make_webp(label: str, size=(512, 512), colors=None) -> bytes:
    bg, fg = colors or DEFAULT_BG
    img = Image.new("RGB", size, bg)
    d = ImageDraw.Draw(img)
    w, h = size
    d.rectangle([10, 10, w - 11, h - 11], outline=fg, width=3)
    f1 = font(max(14, min(34, w // 18)))
    f2 = font(max(11, min(22, w // 30)))
    text = label.replace("ui/", "").replace("media/", "").replace(".webp", "")
    d.text((w // 2, h // 2 - 18), text, fill=fg, font=f1, anchor="mm")
    d.text((w // 2, h // 2 + 20), f"PLACEHOLDER {w}x{h}", fill=fg, font=f2, anchor="mm")
    from io import BytesIO
    buf = BytesIO()
    img.save(buf, "WEBP", quality=82, method=4)
    return buf.getvalue()


def make_mp4(path: Path, seconds=1) -> bool:
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error",
             "-f", "lavfi", "-i", f"color=c=0x2a3242:s=640x360:d={seconds}:r=10",
             "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
             str(path)],
            check=True, capture_output=True)
        return True
    except Exception as e:
        print("  ffmpeg 失败:", e)
        return False


def main():
    UI.mkdir(exist_ok=True)
    MEDIA.mkdir(exist_ok=True)
    created = 0

    # UI 图
    for name in UI_NAMES:
        p = UI / f"{name}.webp"
        if name.startswith("bg_") or name == "title_bg":
            size = (1200, 630)
            colors = PALETTES.get(name, DEFAULT_BG)
        elif name == "logo":
            size = (1501, 899)
            colors = PALETTES["title_bg"]
        elif name in ("fz_bg", "fz_curtain", "fz_stage", "suzu_big"):
            size = (900, 900)
        else:
            size = (512, 512)
        p.write_bytes(make_webp(f"ui/{name}.webp", size, colors if name in PALETTES or name == "logo" else None))
        created += 1

    # 能力图标
    for n in ICONS:
        p = UI / f"ic_{n}.webp"
        p.write_bytes(make_webp(f"ui/ic_{n}.webp", (160, 160)))
        created += 1

    # 羽毛粒子
    for i in range(8):
        p = UI / f"ft_{i}.webp"
        p.write_bytes(make_webp(f"ui/ft_{i}.webp", (96, 96)))
        created += 1

    # 多语言大字
    for base in ["logo", "w_freeze", "w_fukkatsu", "w_kakusei", "w_kakutei", "w_rush"]:
        for suf in ["tw", "en"]:
            p = UI / f"{base}_{suf}.webp"
            size = (1501, 899) if base == "logo" else (1200, 630)
            p.write_bytes(make_webp(f"ui/{base}_{suf}.webp", size))
            created += 1

    # 失败图
    for n in LOSE:
        p = UI / f"{n}.webp"
        p.write_bytes(make_webp(f"ui/{n}.webp", (800, 800)))
        created += 1

    # 伙伴脸图 + 割图 + 视频
    for pid, n in PARTNERS.items():
        p = MEDIA / f"face_{pid}.webp"
        p.write_bytes(make_webp(f"media/face_{pid}.webp", (512, 512)))
        created += 1
        for k in (1, 2, 3):
            p = MEDIA / f"cut_{pid}_{k}.webp"
            p.write_bytes(make_webp(f"media/cut_{pid}_{k}.webp", (512, 512)))
            created += 1
        for i in range(1, n + 1):
            p = MEDIA / f"h_{pid}_{i}.mp4"
            if make_mp4(p):
                created += 1

    print(f"created {created} files")
    total = sum(f.stat().st_size for f in ROOT.rglob("*") if f.is_file())
    print(f"size {total/1024/1024:.2f} MB")


if __name__ == "__main__":
    main()
