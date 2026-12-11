#!/usr/bin/env python3
"""素材质检：覆盖率 / 空白图 / 重复 / 尺寸 / 授权。模型看不到图，用程序化指标代替。"""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parent.parent
credits = json.load(open(ROOT / "tools" / "credits.json", encoding="utf-8"))


def rel(p):
    return str(p.relative_to(ROOT)).replace(chr(92), "/")


def main():
    recorded = set(i["file"] for i in credits.values())
    disk = [rel(f) for f in ROOT.rglob("*.webp")]
    unrecorded = [d for d in disk if d not in recorded]
    print(f"credits 条目: {len(credits)}")
    print(f"磁盘 webp  : {len(disk)}")
    print(f"未记录的图 : {len(unrecorded)}")
    for m in unrecorded[:5]:
        print("   ", m)

    blank, sizes = [], []
    for slot, info in credits.items():
        p = ROOT / info["file"]
        if not p.exists():
            blank.append((slot, "MISSING"))
            continue
        try:
            with Image.open(p) as im:
                im.load()
                sd = ImageStat.Stat(im.convert("L")).stddev[0]
                sizes.append((slot, im.size, p.stat().st_size))
                if sd < 8:
                    blank.append((slot, f"stddev={sd:.1f}"))
        except Exception as e:
            blank.append((slot, f"decode-err {e}"))
    print(f"\n空白/纯色图: {len(blank)}")
    for b in blank[:10]:
        print("   ", b)

    for sz in (16, 32):
        seen, dup = {}, 0
        for slot, info in credits.items():
            p = ROOT / info["file"]
            if not p.exists():
                continue
            with Image.open(p) as im:
                k = hashlib.md5(im.convert("RGB").resize((sz, sz)).tobytes()).hexdigest()
            if k in seen:
                dup += 1
                print(f"  重复(哈希{sz}): {slot} == {seen[k]}")
            else:
                seen[k] = slot
        print(f"哈希{sz} 重复数: {dup}")

    tiny = [s for s in sizes if s[2] < 5000]
    print(f"\n过小文件(<5KB): {len(tiny)}")
    for t in tiny[:5]:
        print("   ", t)
    print(f"过大文件(>400KB): {len([s for s in sizes if s[2] > 400000])}")

    lic = sorted(set(i["license"].split()[0] for i in credits.values()))
    print(f"\n授权类型: {lic}")
    noc = [k for k, i in credits.items() if not i["credit"] or i["credit"] == "unknown"]
    print(f"作者缺失: {len(noc)}")
    for n in noc[:5]:
        print("   ", n)

    if sizes:
        avg = sum(s[2] for s in sizes) / len(sizes)
        print(f"\n平均体积: {avg/1024:.1f} KB  总计: {sum(s[2] for s in sizes)/1024/1024:.2f} MB")


if __name__ == "__main__":
    main()
