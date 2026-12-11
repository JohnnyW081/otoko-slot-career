#!/usr/bin/env python3
"""把角色立绘做成「缓慢推拉 + 模糊延展」的短片，替换原来的 1 秒纯色占位。

背景：media/h_<id>_<n>.mp4 原本是 ffmpeg 生成的 1 秒纯色块（1979 字节），
玩家走到结局面谈环节只会看到一片深蓝灰。素材本身没有不当内容，
但也没有任何观感。这里改用已有的立绘 media/face_<id>.webp 做 Ken Burns，
零新增版权风险（立绘授权见 tools/credits.json）。

两个踩过的坑：
1. 立绘多为方图，硬裁成横屏会把主体切掉大半（试过把一栋写字楼放大成一片窗格，
   看不出是什么）。改成居中放完整原图、两侧补模糊背景，构图能保住。
2. 手机视口是 320x568 竖屏，`.scr-h video{object-fit:cover}` 下 16:9 横屏视频
   只能看到中间 37% 宽度，仍然是一片窗格。所以输出必须做成竖屏 9:16。

每段运镜交替（推近 / 拉远 / 横移），避免同角色的几段看着一样。

用法：
    python tools/make_videos.py             # 全部重做
    python tools/make_videos.py star bigco  # 只做指定角色
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / "media"
W, H = 360, 640          # 竖屏 9:16，匹配手机视口，避免 cover 裁掉主体
FPS = 25
SECONDS = 3
FRAMES = SECONDS * FPS

# (id, 段数) —— 与 data.js 的 girls[*].n 保持一致
GIRLS = [
    ("star", 6), ("unicorn", 3), ("bigco", 3), ("midco", 3), ("agency", 3),
    ("startup", 3), ("vendor", 3), ("peer", 3), ("local", 3), ("headhunt", 3),
    ("client", 3), ("friend", 3), ("rival", 3), ("mentor", 3), ("investor", 3),
    ("recruiter", 3), ("press", 3), ("partner", 3),
]


def motion(i):
    """三种运镜轮换。zoom 变化控制在 10% 内，慢到不晕。"""
    f = FRAMES
    kind = i % 3
    if kind == 0:      # 推近
        z = f"min(1.0+0.10/{f}*on,1.10)"
    elif kind == 1:    # 拉远
        z = f"max(1.10-0.10/{f}*on,1.00)"
    else:              # 保持放大，横向平移
        z = "1.08"
    x = "iw/2-(iw/zoom/2)"
    if kind == 2:
        x = f"(iw-iw/zoom)*(0.35+0.3*on/{f})"
    return f"zoompan=z='{z}':x='{x}':y='ih/2-(ih/zoom/2)':d={f}:s={W}x{H}:fps={FPS}"


def build_filter():
    # [bg] 原图放大铺满 + 强模糊当作背景；[fg] 原图等比缩到宽度 W 居中叠上去
    return (
        f"[0:v]scale={W}:{W}:force_original_aspect_ratio=increase,"
        f"crop={W}:{W},split=2[a][b];"
        f"[b]scale={W*2}:{H*2}:force_original_aspect_ratio=increase,crop={W}:{H},"
        f"boxblur=40:8,eq=brightness=-0.16:saturation=1.3[bg];"
        f"[a]scale={W}:-1[fg];"
        f"[bg][fg]overlay=0:(H-h)/2,"
    )


def make(src: Path, dst: Path, seg: int) -> bool:
    vf = (
        build_filter()
        + motion(seg)
        + ",vignette=PI/4.6,eq=saturation=1.03,format=yuv420p"
    )
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error",
             "-loop", "1", "-i", str(src),
             "-vf", vf, "-t", str(SECONDS),
             "-c:v", "libx264", "-crf", "27", "-preset", "medium",
             "-movflags", "+faststart", "-an",
             str(dst)],
            check=True, capture_output=True)
        return True
    except subprocess.CalledProcessError as e:
        print("  ffmpeg 失败:", e.stderr.decode("utf-8", "replace")[:300])
        return False


def main():
    only = set(sys.argv[1:])
    total = done = 0
    bytes_ = 0
    for gid, n in GIRLS:
        if only and gid not in only:
            continue
        src = MEDIA / f"face_{gid}.webp"
        if not src.exists():
            print(f"跳过 {gid}：没有立绘 {src.name}")
            continue
        for i in range(1, n + 1):
            total += 1
            dst = MEDIA / f"h_{gid}_{i}.mp4"
            if make(src, dst, i):
                done += 1
                bytes_ += dst.stat().st_size
                print(f"  {dst.name}  {dst.stat().st_size // 1024}KB")
    print(f"\n完成 {done}/{total}，合计 {bytes_ // 1024}KB")


if __name__ == "__main__":
    main()
