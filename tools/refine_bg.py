#!/usr/bin/env python3
"""针对性重抓「关键背景与面板图」，用更精准的查询词 + 标题相关性校验。

第一轮 pool 里很多图语义跑偏（Openverse 是 OR 匹配，"modern office interior"
会返回小木屋）。这里对最影响观感的 slot 做二次精修：
- 背景必须标题里出现相关词
- 功能性面板图（cab_frame/btn）优先纯纹理、暗色
"""
import json
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageStat

import fetch_images as F

CREDITS = F.CREDITS
ROOT = F.ROOT

# 语义排除：标题里出现这些词直接跳过（关键词碰撞的常见产物）
REJECT = ["server", "farm", "cabin", "log cabin", "cabinets", "mushroom",
          "tractor", "barn", "silo", "church", "temple", "mosque",
          "toilet", "restroom", "bathroom", "abandoned", "ruin", "derelict",
          "broken", "wreck", "screenshot", "poster", "logo", "text only"]

# slot -> (查询词列表, 必须命中的标题关键词, 宽高比, 最大宽, 亮度上限)
# 亮度上限：像素平均亮度，越低越暗（背景要暗才能看清文字）
REFINE = {
    "ui/bg_school":   (["school classroom interior", "classroom desks empty", "lecture hall seats"],
                       ["classroom", "lecture", "school", "class", "auditorium"], 1200/630, 1000, 190),
    "ui/bg_univ":     (["university library interior", "college campus building", "library reading room"],
                       ["university", "campus", "library", "college", "collegiate"], 1200/630, 1000, 190),
    "ui/bg_office":   (["office interior desks", "open plan office workspace", "corporate office floor"],
                       ["office", "workspace", "coworking", "desk"], 1200/630, 1000, 190),
    "ui/bg_night":    (["city skyline night lights", "night city aerial", "skyscrapers night"],
                       ["night", "skyline", "city", "cityscape", "dusk"], 1200/630, 1000, 160),
    "ui/bg_hotel":    (["hotel lobby interior", "conference room chairs table", "meeting room interior"],
                       ["hotel", "lobby", "conference", "meeting", "room"], 1200/630, 1000, 190),
    "ui/bg_rush":     (["bokeh lights dark background", "abstract light streaks night", "city lights bokeh"],
                       ["bokeh", "light", "lights", "abstract", "glow"], 1200/630, 1000, 150),
    "ui/title_bg":    (["city skyline business district", "modern city skyscrapers", "downtown skyline"],
                       ["skyline", "city", "downtown", "skyscraper", "district"], 1200/630, 1000, 180),
    "ui/cab_frame":   (["brushed metal texture dark", "steel plate texture", "dark metal surface"],
                       ["metal", "steel", "texture", "surface", "brushed"], 4/3, 700, 150),
    "ui/cab_rush":    (["neon light dark abstract", "glowing lines dark background", "purple neon glow"],
                       ["neon", "glow", "light", "dark", "abstract"], 4/3, 700, 130),
}


def brightness(img):
    return ImageStat.Stat(img.convert("L")).mean[0]


def main():
    credits = json.load(open(CREDITS, encoding="utf-8"))
    dead = set(json.load(open(F.DEAD, encoding="utf-8"))) if F.DEAD.exists() else set()

    for slot, (queries, must, ratio, max_w, max_bright) in REFINE.items():
        dst = ROOT / (slot + ".webp")
        got = None
        for q in queries:
            for r in F.search(q, pages=2):
                if not F.good(r) or r.get("id") in dead:
                    continue
                title = ((r.get("title") or "") + " " + " ".join(
                    t.get("name", "") if isinstance(t, dict) else str(t)
                    for t in (r.get("tags") or []))).lower()
                if not any(k in title for k in must):
                    continue
                if any(b in title for b in REJECT):
                    continue
                raw = F.fetch_bytes(r)
                if not raw:
                    dead.add(r.get("id"))
                    continue
                try:
                    im = Image.open(BytesIO(raw))
                    im.load()
                except Exception:
                    dead.add(r.get("id"))
                    continue
                if im.width < 500 or im.height < 400:
                    continue
                if brightness(im) > max_bright:
                    continue
                out = F.crop_to(im, ratio)
                F.save_webp(out, dst, max_w=max_w)
                credits[slot] = {
                    "file": slot + ".webp",
                    "title": r.get("title") or "",
                    "credit": r.get("creator") or "unknown",
                    "license": (r.get("license") or "") + " " + (r.get("license_version") or ""),
                    "source": r.get("foreign_landing_url") or r.get("url") or "",
                }
                got = r
                break
            if got:
                break
        b = f"{brightness(Image.open(dst).convert('L') and Image.open(dst)):.0f}" if got and dst.exists() else "-"
        print(("✓ " if got else "✗ ") + f"{slot:16s} {((got or {}).get('title') or '')[:40]:42s} bright={b}")

    CREDITS.write_text(json.dumps(credits, ensure_ascii=False, indent=1), encoding="utf-8")
    print("credits 更新完成")


if __name__ == "__main__":
    main()
