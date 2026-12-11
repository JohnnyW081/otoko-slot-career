#!/usr/bin/env python3
"""程序化生成能力图标 + 结局边框（替代 Openverse 抓错的风景照）。

为什么不用图库：CC0 图库里没有「专业力/人脉/存款」这类抽象概念图，
按语义搜索只会撞到齿轮、佛像、联合国照片这种风马牛不相及的图。
用 Pillow 直接画矢量图标，语义准确、风格统一、零授权风险。

画风：透明背景 + 圆角描边（stroke）+ 金色渐变，与游戏的粉紫霓虹底对抗清晰。
用法: python tools/draw_icons.py
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
UI = ROOT / "ui"

S = 512                       # 画布边长
M = 64                        # 留白
W = 26                        # 描边宽度
GOLD = (255, 210, 74, 255)
GOLD_D = (214, 158, 34, 255)
WHITE = (255, 255, 255, 255)


def canvas():
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def rr(d, box, r, **kw):
    d.rounded_rectangle(box, radius=r, **kw)


# ---------------- 各能力图标 ----------------

def ic_face(d):
    """专业力：公文包 + 锁扣"""
    x0, y0, x1, y1 = M + 10, 170, S - M - 10, S - M - 20
    rr(d, [x0, y0, x1, y1], 28, outline=GOLD, width=W)
    # 提手
    cx = S // 2
    d.arc([cx - 78, y0 - 62, cx + 78, y0 + 54], 180, 360, fill=GOLD, width=W)
    # 横向分隔线
    d.line([x0 + 6, y0 + 96, x1 - 6, y0 + 96], fill=GOLD_D, width=14)
    # 锁扣
    rr(d, [cx - 26, y0 + 74, cx + 26, y0 + 118], 8, outline=GOLD, width=12)


def ic_height(d):
    """人脉：三个人 + 连接线"""
    cy = S // 2
    # 中心人与两条连线
    for dx in (-150, 150):
        d.line([S // 2, cy, S // 2 + dx, cy - 70], fill=GOLD_D, width=12)
    pts = [(-150, -70, 58), (0, 0, 74), (150, -70, 58)]
    for dx, dy, r in pts:
        cx, cyy = S // 2 + dx, cy + dy
        d.ellipse([cx - r // 2, cyy - r - 54, cx + r // 2, cyy - 54], outline=GOLD, width=W)
        d.arc([cx - r, cyy - 22, cx + r, cyy + 132], 180, 360, fill=GOLD, width=W)


def ic_money(d):
    """存款：钱袋 + 日元符号"""
    x0, y0 = M + 30, 168
    x1, y1 = S - M - 30, S - M - 26
    pts = [(S // 2 - 92, y0), (S // 2 + 92, y0), (x1, y1), (x0, y1), (S // 2 - 92, y0)]
    d.line(pts, fill=GOLD, width=W, joint="curve")
    # 袋口束绳
    d.line([S // 2 - 92, y0, S // 2 + 92, y0], fill=GOLD, width=W)
    cx, cy = S // 2, y0 + 148
    d.line([cx - 60, cy - 44, cx, cy + 8], fill=GOLD_D, width=18)
    d.line([cx + 60, cy - 44, cx, cy + 8], fill=GOLD_D, width=18)
    d.line([cx, cy + 8, cx, cy + 62], fill=GOLD_D, width=18)
    d.line([cx - 42, cy + 18, cx + 42, cy + 18], fill=GOLD_D, width=15)


def ic_talk(d):
    """表达力：对话气泡 + 文字线"""
    x0, y0 = M + 6, M + 60
    x1, y1 = S - M - 90, S - M - 130
    rr(d, [x0, y0, x1, y1], 40, outline=GOLD, width=W)
    tail = [(x0 + 74, y1 - 6), (x0 + 74, y1 + 84), (x0 + 168, y1 - 6), (x0 + 74, y1 - 6)]
    d.line(tail, fill=GOLD, width=W, joint="curve")
    # 三条文字线
    for i, lg in enumerate((150, 190, 110)):
        yy = y0 + 62 + i * 50
        d.line([x0 + 52, yy, x0 + 52 + lg, yy], fill=GOLD_D, width=16)


def ic_muscle(d):
    """健康：心率折线 + 圆环"""
    cx, cy = S // 2, S // 2
    d.ellipse([M + 26, M + 26, S - M - 26, S - M - 26], outline=GOLD_D, width=14)
    pts = [(cx - 132, cy), (cx - 68, cy), (cx - 30, cy - 74),
           (cx + 12, cy + 76), (cx + 52, cy - 34), (cx + 88, cy), (cx + 132, cy)]
    d.line(pts, fill=GOLD, width=W, joint="curve")


def ic_chin(d):
    """影响力：放射星芒 + 中心圆"""
    cx, cy = S // 2, S // 2
    d.ellipse([cx - 62, cy - 62, cx + 62, cy + 62], outline=GOLD, width=W)
    for i in range(8):
        a = math.radians(i * 45)
        r0, r1 = 104, 162
        d.line([cx + r0 * math.cos(a), cy + r0 * math.sin(a),
                cx + r1 * math.cos(a), cy + r1 * math.sin(a)], fill=GOLD_D, width=20)


def ic_crown(d):
    """皇冠（RUSH 用）"""
    base_y = S - M - 40
    top_y = M + 96
    cx = S // 2
    pts = [(M + 36, base_y), (M + 36, top_y + 40), (cx - 96, base_y - 74),
           (cx, top_y), (cx + 96, base_y - 74), (S - M - 36, top_y + 40),
           (S - M - 36, base_y)]
    d.line(pts, fill=GOLD, width=W, joint="curve")
    d.line([M + 36, base_y, S - M - 36, base_y], fill=GOLD, width=W)
    for dx in (-96, 0, 96):
        d.ellipse([cx + dx - 16, top_y - 16, cx + dx + 16, top_y + 16], fill=GOLD)


def ic_lock(d):
    """锁"""
    x0, y0 = M + 66, S // 2 - 24
    x1, y1 = S - M - 66, S - M - 44
    rr(d, [x0, y0, x1, y1], 30, outline=GOLD, width=W)
    cx = S // 2
    d.arc([cx - 96, y0 - 150, cx + 96, y0 + 74], 180, 360, fill=GOLD, width=W)
    d.line([cx - 96, y0 + 22, cx - 96, y0 - 38], fill=GOLD, width=W)
    d.line([cx + 96, y0 + 22, cx + 96, y0 - 38], fill=GOLD, width=W)
    d.ellipse([cx - 20, y0 + 62, cx + 20, y0 + 102], fill=GOLD)
    d.line([cx, y0 + 92, cx, y0 + 132], fill=GOLD, width=18)


ICONS = {
    "ic_face": ic_face, "ic_height": ic_height, "ic_money": ic_money,
    "ic_talk": ic_talk, "ic_muscle": ic_muscle, "ic_chin": ic_chin,
    "ic_crown": ic_crown, "ic_lock": ic_lock,
}


# ---------------- 结局边框 ----------------

def frame(color, thick=14):
    """透明底 + 圆角描边。

    这张图会被 background-size:100% 100% 拉伸到竖卡比例（宽高~3:4），
    所以不能画方形折角（拉伸后会变成错位的方块），只能画纯圆角描边。
    """
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pad = 8
    # 外层微光
    d.rounded_rectangle([pad, pad, S - pad, S - pad], radius=34,
                        outline=color + (70,), width=thick + 16)
    # 主描边
    d.rounded_rectangle([pad, pad, S - pad, S - pad], radius=34,
                        outline=color + (240,), width=thick)
    return im


FRAMES = {
    "frame_ur": (255, 201, 60),      # 金
    "frame_ssr": (255, 255, 255),    # 白
    "frame_sr": (39, 224, 124),      # 绿
    "frame_r": (57, 170, 255),       # 蓝
    "frame_n": (150, 155, 170),      # 灰
}


def main() -> None:
    UI.mkdir(exist_ok=True)
    for name, fn in ICONS.items():
        im, d = canvas()
        fn(d)
        p = UI / f"{name}.webp"
        im.save(p, "WEBP", lossless=True, method=6)
        print(f"✓ {p.relative_to(ROOT)} {p.stat().st_size}B  {im.size}")

    for name, col in FRAMES.items():
        im = frame(col)
        p = UI / f"{name}.webp"
        im.save(p, "WEBP", lossless=True, method=6)
        print(f"✓ {p.relative_to(ROOT)} {p.stat().st_size}B  {im.size}")


if __name__ == "__main__":
    main()
