"""生成社媒分享卡片 ogp.jpg（1200x630）。

用现有 bg_office 当背景，压暗后叠标题。标题文案与 index.html 的 <title> 保持一致，
改标题时记得重跑本脚本。

用法：python tools/draw_ogp.py
"""
import io
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1200, 630
PINK = (255, 61, 168)
GOLD = (255, 210, 74)
FONT_DIR = "C:/Windows/Fonts"


def font(size, bold=True):
    """优先中文字体，缺字时 PIL 会自动回退，这里只需挑一个能显示汉字的。"""
    for name in (["msyhbd.ttc", "msyh.ttc"] if bold else ["msyh.ttc"]) + ["simhei.ttf"]:
        p = os.path.join(FONT_DIR, name)
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def main():
    # 背景：铺满裁切后强压暗，保证文字可读
    bg = Image.open(os.path.join(ROOT, "ui", "bg_office.webp")).convert("RGB")
    k = max(W / bg.width, H / bg.height)
    bg = bg.resize((int(bg.width * k), int(bg.height * k)), Image.LANCZOS)
    bg = bg.crop(((bg.width - W) // 2, (bg.height - H) // 2,
                  (bg.width - W) // 2 + W, (bg.height - H) // 2 + H))
    bg = bg.filter(ImageFilter.GaussianBlur(3))
    bg = Image.blend(bg, Image.new("RGB", (W, H), (12, 6, 20)), 0.50)

    d = ImageDraw.Draw(bg)
    # 底部渐变加重，标题区更干净
    for y in range(int(H * 0.45), H):
        t = (y - H * 0.45) / (H * 0.55)
        d.line([(0, y), (W, y)], fill=(10, 4, 16), width=1)
        bg.paste(Image.blend(bg.crop((0, y, W, y + 1)),
                             Image.new("RGB", (W, 1), (10, 4, 16)), t * 0.40), (0, y))

    d = ImageDraw.Draw(bg)
    d.rounded_rectangle([52, 52, W - 52, H - 52], radius=28,
                        outline=(255, 210, 74, 90), width=2)

    d.text((96, 150), "职场人生 · 老虎机", font=font(40), fill=GOLD)
    d.text((96, 228), "S L O T   O F   L I F E", font=font(88), fill=(255, 255, 255))

    d.rounded_rectangle([96, 350, 96 + 520, 352], radius=1, fill=PINK)
    d.text((96, 390), "转出你的下一年人生", font=font(46), fill=(255, 235, 250))
    d.text((96, 470), "6 项能力 · 30 场赛事 · 23 种结局", font=font(32, False),
           fill=(200, 190, 215))
    # 右下角身份标，别让右半张空着
    d.text((W - 96, H - 120), "career-slot", font=font(30, False),
           fill=(255, 210, 74), anchor="ra")

    out = os.path.join(ROOT, "ogp.jpg")
    bg.save(out, "JPEG", quality=88, optimize=True)
    print(f"ogp.jpg {W}x{H} {os.path.getsize(out) // 1024}KB")


if __name__ == "__main__":
    main()
