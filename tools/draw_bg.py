#!/usr/bin/env python3
"""程序化生成背景 / 框架 / 特效图（替代 Openverse 抓偏的照片）。

被抓偏的都是「大面积铺满屏幕」的图，语义错一眼就能看出来：
  cab_frame  → 一摞碗          （应为：老虎机金属外框）
  cab_rush   → 发光的抽象涂鸦   （应为：RUSH 状态霓虹边框）
  fz_bg      → Anzac Day 纪念碑 （应为：星空底）
  fz_stage   → 蕾丝桌布+笔记本  （应为：舞台）
  fz_curtain → 红丝绒帘（这个没偏，保留）
  suzu_big   → 抽象几何         （应为：铃铛）
  uranai     → 空               （应为：占卜卡背纹样）

画风：暗底 + 细网格/放射线 + 金色描边，跟游戏霓虹紫粉底协调。
用法: python tools/draw_bg.py
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
UI = ROOT / "ui"

GOLD = (255, 208, 84)
GOLD_D = (176, 126, 26)
DARK = (16, 9, 22)
DARK2 = (28, 16, 36)


def vgrad(size, top, bottom):
    w, h = size
    im = Image.new("RGB", size, top)
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / max(1, h - 1)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        d.line([(0, y), (w, y)], fill=c)
    return im


def noise_overlay(im, amount=10, seed=7):
    """细颗粒噪点，避免大面积纯色发假。"""
    rnd = random.Random(seed)
    px = im.load()
    w, h = im.size
    for _ in range(w * h // 26):
        x, y = rnd.randrange(w), rnd.randrange(h)
        r, g, b = px[x, y]
        n = rnd.randint(-amount, amount)
        px[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)))
    return im


def cab_frame(size=(700, 933)):
    """老虎机外框：只有边框，中心全透明（下面要透出转盘）。

    这张图是盖在转盘上的装饰层，若不透明会把内容全遮住。
    """
    w, h = size
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    inset = 14
    thick = 18
    # 主金边
    d.rounded_rectangle([inset, inset, w - 1 - inset, h - 1 - inset],
                        radius=26, outline=(226, 176, 78, 255), width=thick)
    # 内侧细线（增加金属感）
    d.rounded_rectangle([inset + thick + 6, inset + thick + 6,
                         w - 1 - inset - thick - 6, h - 1 - inset - thick - 6],
                        radius=16, outline=(120, 84, 28, 190), width=3)
    # 四角加粗亮块
    k = 46
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        x = inset + thick // 2 if sx > 0 else w - 1 - inset - thick // 2
        y = inset + thick // 2 if sy > 0 else h - 1 - inset - thick // 2
        d.line([x, y, x + sx * k, y], fill=(255, 226, 150, 255), width=thick)
        d.line([x, y, x, y + sy * k], fill=(255, 226, 150, 255), width=thick)
    return im


def cab_rush(size=(700, 945)):
    """RUSH 外框：粉紫霓虹光晕 + 发光边框，中心透明。"""
    from PIL import ImageChops

    w, h = size
    inset, thick = 14, 16
    # 光晕层
    glow = Image.new("RGBA", size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle([inset, inset, w - 1 - inset, h - 1 - inset],
                         radius=26, outline=(255, 90, 200, 255), width=thick)
    glow = glow.filter(ImageFilter.GaussianBlur(11))

    im = Image.new("RGBA", size, (0, 0, 0, 0))
    im = Image.alpha_composite(im, glow)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([inset, inset, w - 1 - inset, h - 1 - inset],
                        radius=26, outline=(255, 190, 240, 255), width=6)
    for cx, cy in ((inset, inset), (w - 1 - inset, inset), (inset, h - 1 - inset), (w - 1 - inset, h - 1 - inset)):
        d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=(255, 232, 150, 255))
    return im


def fz_bg(size=(1200, 1200)):
    """星空底：深紫渐变 + 星点 + 上部聚光。"""
    w, h = size
    im = vgrad(size, (26, 12, 34), (10, 5, 16))
    d = ImageDraw.Draw(im)
    rnd = random.Random(21)
    for _ in range(1400):
        x, y = rnd.randrange(w), rnd.randrange(h)
        r = rnd.choice([0, 0, 0, 1, 1, 2])
        b = rnd.randint(120, 255)
        col = (b, int(b * .92), int(b * .78)) if rnd.random() < .7 else (int(b * .8), int(b * .85), 255)
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)
    # 上部聚光
    halo = Image.new("L", size, 0)
    hd = ImageDraw.Draw(halo)
    for i in range(70, 0, -1):
        rr = i * 9
        hd.ellipse([w // 2 - rr, -rr // 2, w // 2 + rr, rr], fill=int(90 * (1 - i / 70)))
    halo = halo.filter(ImageFilter.GaussianBlur(60))
    tint = Image.new("RGB", size, (255, 214, 140))
    im = Image.composite(tint, im, halo.point(lambda v: v))
    return noise_overlay(im, 4, 9)


def fz_stage(size=(1200, 1200)):
    """舞台：底部亮起的光台 + 放射光束。"""
    w, h = size
    im = vgrad(size, (12, 6, 18), (34, 18, 42))
    d = ImageDraw.Draw(im)
    cx, cy = w // 2, int(h * .68)
    # 放射光束
    for i in range(26):
        a = math.pi + i * (math.pi / 25)
        x2 = cx + int(h * 1.1 * math.cos(a))
        y2 = cy + int(h * 1.1 * math.sin(a))
        col = (66, 40, 74) if i % 2 else (44, 26, 52)
        d.polygon([(cx, cy), (x2, y2), (x2 + 26, y2 + 26)], fill=col)
    # 光台
    for i in range(60):
        a = .5 + i * (.055)
        rw = int(w * a)
        rh = int(rw * .16)
        col = (int(120 + i * 2), int(90 + i * 1.6), int(40))
        d.ellipse([cx - rw, cy - rh, cx + rw, cy + rh], outline=col, width=2)
    d.ellipse([cx - int(w * .34), cy - int(w * .05), cx + int(w * .34), cy + int(w * .05)],
              fill=(255, 226, 160))
    im = im.filter(ImageFilter.GaussianBlur(.6))
    return im


def suzu_big(size=(900, 900)):
    """铃铛（抽签铃）：上半圆铃身 + 左侧高光 + 提手 + 铃舌。"""
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = size[0] // 2
    half = 240
    top = 250          # 铃身圆的顶部 y
    bot = top + half * 2   # 圆底 y，铃身取上半
    mid = top + half       # 铃体底边（圆心）
    # 顶部提手
    d.arc([cx - 60, top - 112, cx + 60, top + 16], 195, 345, fill=(176, 126, 26), width=24)
    # 铃身：上半圆（180°~360° 是上半）
    d.chord([cx - half, top, cx + half, bot], 180, 360, fill=(212, 156, 40))
    # 底边压厚
    d.rectangle([cx - half, mid - 26, cx + half, mid], fill=(176, 126, 26))
    # 左侧高光：底边内侧的小竖条
    d.rounded_rectangle([cx - half + 54, mid - 150, cx - half + 104, mid - 30],
                        radius=24, fill=(255, 226, 148))
    # 铃舌
    d.line([cx, mid, cx, mid + 148], fill=(150, 106, 20), width=24)
    d.ellipse([cx - 46, mid + 132, cx + 46, mid + 224], fill=(255, 208, 84))
    return im


def uranai(size=(800, 800)):
    """占卜卡背：深色底 + 星月纹样。"""
    w, h = size
    im = vgrad(size, (22, 14, 44), (34, 20, 52)).convert("RGBA")
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([18, 18, w - 19, h - 19], radius=26, outline=(150, 124, 200), width=4)
    d.rounded_rectangle([38, 38, w - 39, h - 39], radius=20, outline=(96, 78, 140), width=2)
    cx, cy = w // 2, h // 2
    # 月亮
    d.ellipse([cx - 96, cy - 96, cx + 96, cy + 96], fill=(206, 190, 250))
    d.ellipse([cx - 54, cy - 120, cx + 138, cy + 72], fill=(30, 18, 48))
    # 星点
    rnd = random.Random(5)
    for _ in range(90):
        x, y = rnd.randrange(48, w - 48), rnd.randrange(48, h - 48)
        if (x - cx) ** 2 + (y - cy) ** 2 < 130 ** 2:
            continue
        r = rnd.choice([1, 1, 2, 3])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(226, 214, 255))
    return im


def burst(size=(600, 600), rainbow=False):
    """中奖爆发光：中心亮核 + 放射线（透明底）。"""
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = size[0] // 2, size[1] // 2
    n = 48
    for i in range(n):
        a = 2 * math.pi * i / n
        r0, r1 = 40, 290 if i % 2 == 0 else 200
        if rainbow:
            hue = i / n
            col = (int(255 * abs(math.sin(hue * math.pi))),
                   int(200 * abs(math.sin((hue + .33) * math.pi))),
                   int(255 * abs(math.sin((hue + .66) * math.pi))), 235)
        else:
            col = (255, 208, 84, 240) if i % 2 == 0 else (255, 236, 170, 190)
        d.line([cx + r0 * math.cos(a), cy + r0 * math.sin(a),
                cx + r1 * math.cos(a), cy + r1 * math.sin(a)], fill=col, width=9)
    d.ellipse([cx - 46, cy - 46, cx + 46, cy + 46], fill=(255, 255, 240, 255))
    return im


def cut_frame(size=(600, 600), color=(255, 40, 90)):
    """结果页切图边框（斜切多边形描边，透明底）。"""
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    w, h = size
    pts = [(w * .16, h * .05), (w * .98, 0), (w * .98, h * .96), (0, h * .99)]
    d.line(pts + [pts[0]], fill=color + (235,), width=12, joint="curve")
    return im


def appicon(size=512):
    """应用图标：圆角底 + 公文包符号。"""
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * .22), fill=(28, 16, 38))
    d.rounded_rectangle([int(size * .1), int(size * .1), int(size * .9), int(size * .9)],
                        radius=int(size * .16), outline=GOLD, width=int(size * .018))
    s = size
    x0, y0, x1, y1 = s * .30, s * .40, s * .70, s * .68
    d.rounded_rectangle([x0, y0, x1, y1], radius=int(s * .035), outline=GOLD, width=int(s * .028))
    cx = s * .5
    d.arc([cx - s * .065, y0 - s * .075, cx + s * .065, y0 + s * .035], 180, 360,
          fill=GOLD, width=int(s * .026))
    return im


JOBS = [
    ("cab_frame", cab_frame, 88),
    ("cab_rush", cab_rush, 90),
    ("fz_bg", fz_bg, 84),
    ("fz_stage", fz_stage, 84),
    ("suzu_big", suzu_big, 90),
    ("uranai", uranai, 88),
    ("burst_gold", lambda s=(600, 600): burst(s, False), 88),
    ("burst_rainbow", lambda s=(600, 600): burst(s, True), 90),
    ("cut_red", lambda s=(600, 600): cut_frame(s, (255, 40, 90)), 90),
    ("cut_gold", lambda s=(600, 600): cut_frame(s, (255, 190, 50)), 90),
    ("cut_rainbow", lambda s=(600, 600): cut_frame(s, (150, 120, 255)), 90),
    ("appicon", appicon, 92),
]


def main() -> None:
    UI.mkdir(exist_ok=True)
    for name, fn, q in JOBS:
        im = fn()
        p = UI / f"{name}.webp"
        if im.mode == "RGBA":
            im.save(p, "WEBP", quality=q, method=6)
        else:
            im.save(p, "WEBP", quality=q, method=6)
        print(f"✓ {p.relative_to(ROOT)} {p.stat().st_size // 1024}KB {im.size} {im.mode}")


if __name__ == "__main__":
    main()
