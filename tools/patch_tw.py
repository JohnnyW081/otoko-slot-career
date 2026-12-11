#!/usr/bin/env python3
"""补齐 zh-TW（繁体中文）译文包缺失的条目。

背景：引擎改文案后，zh-CN 通过 tools/zhcn_engine.py 手工补了 400+ 条，
但 zh-TW 一直缺这些键，繁体模式下会直接显示日文原文。

为什么不从日文重译：zhcn_engine.CN 里已有审校过的简体译文，
简体 -> 台湾正体（OpenCC s2twp，带词汇转换）比重新翻译稳，
也不会出现同一句两种译法。

用法：
    python tools/patch_tw.py            # 写入 lang.js
    python tools/patch_tw.py --check    # 只报告缺口，不改文件
"""
import json
import sys
from pathlib import Path

from opencc import OpenCC

from zhcn_engine import CN

ROOT = Path(__file__).resolve().parent.parent
LANG = ROOT / "lang.js"

CC = OpenCC("s2twp")

# OpenCC 覆盖不到、或台湾实际用语与转换结果不同的，手动校正（顺序敏感，长的先换）
FIX = [
    ("覆盤", "複盤"),
    ("項目", "專案"),
    ("項目經理", "專案經理"),
    ("調研", "調研"),
    ("視頻", "影片"),
    ("信息", "資訊"),
    ("軟件", "軟體"),
    ("網絡", "網路"),
    ("數據", "數據"),
    ("質量", "品質"),
    ("默認", "預設"),
    ("設置", "設定"),
    ("打印", "列印"),
    ("鼠標", "滑鼠"),
    ("內存", "記憶體"),
    ("硬盤", "硬碟"),
    ("芯片", "晶片"),
    ("人工智能", "人工智慧"),
    ("算法", "演算法"),
    ("服務器", "伺服器"),
    ("緩存", "快取"),
]

# 简繁转换会出错的整条覆盖（键 = 日文原文）
OVERRIDE = {
    # 「やめる」在中文里既是退出也是辞职，这里语境是退出游戏
    "やめる": "退出",
}


def load(path=LANG):
    s = path.read_text(encoding="utf-8")
    head = "window.I18N = "
    i = s.find(head) + len(head)
    data, end = json.JSONDecoder().raw_decode(s[i:])
    return data, (i, end)


def conv(text):
    out = CC.convert(text)
    for a, b in FIX:
        out = out.replace(a, b)
    return out


def main():
    check = "--check" in sys.argv
    data, span = load()
    cn = data["zh-CN"]["t"]
    tw = data["zh-TW"]["t"]

    missing = [k for k in cn if k not in tw]
    if not missing:
        print("zh-TW 无缺口")
        return

    patch, untranslated = {}, []
    for k in missing:
        if k in OVERRIDE:
            patch[k] = OVERRIDE[k]
        elif k in CN:
            patch[k] = conv(CN[k])
        else:
            # 没有简体底稿的，至少把原文塞进去，避免显示空白
            patch[k] = conv(cn[k])
            untranslated.append(k)

    print(f"zh-TW 缺口 {len(missing)} 条 -> 可补 {len(patch)} 条")
    for k in untranslated:
        print(f"  [无简体底稿，用转换结果] {k}")

    if check:
        for k in list(patch)[:10]:
            print(f"  {k}\n    => {patch[k]}")
        return

    tw.update(patch)
    # 按原有键序重建，保证 diff 稳定
    s = LANG.read_text(encoding="utf-8")
    i, end = span
    s = s[:i] + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + s[i + end:]
    LANG.write_text(s, encoding="utf-8")
    print(f"已写入 {LANG.name}，zh-TW 现在 {len(tw)} 条")


if __name__ == "__main__":
    main()
