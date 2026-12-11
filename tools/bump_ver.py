"""一键递增素材版本号。

改了 ui/ 下的图或 main.js 之后跑一次，浏览器才不会继续用旧缓存。

    python tools/bump_ver.py zhcn8d
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TARGETS = ["index.html", "style.css", "polish.css", "main.js"]


def main():
    if len(sys.argv) < 2:
        raise SystemExit("用法：python tools/bump_ver.py <新版本号>，例如 zhcn8d")
    ver = sys.argv[1]

    # 只匹配我们自己的版本串，避免误改 CDN 或其他 query
    pat = re.compile(r"(?<=[?&]v=)[A-Za-z0-9_.-]+")
    total = 0
    for name in TARGETS:
        p = ROOT / name
        if not p.exists():
            print(f"跳过（不存在）{name}")
            continue
        s = p.read_text(encoding="utf-8")
        s2, n = pat.subn(ver, s)
        if name == "main.js":
            s2, m = re.subn(r'ASSET_V = "[^"]*"', f'ASSET_V = "{ver}"', s2)
            n += m
        if n:
            p.write_text(s2, encoding="utf-8")
        total += n
        print(f"{name:12s} 替换 {n} 处")
    print(f"版本号 -> {ver}，共 {total} 处")


if __name__ == "__main__":
    main()
