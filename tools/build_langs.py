#!/usr/bin/env python3
"""按依赖顺序重建全部译文包。

顺序不能颠倒：
  1. patch_lang.py  补基础键（模板串等）
  2. make_zhcn.py   繁体 -> 简体（zh-CN）
  3. patch_tw.py    简体 -> 繁体，补齐 zh-TW 缺口
  4. patch_en.py    补齐 en 缺口（人工英译表）

用法：python tools/build_langs.py
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STEPS = ["patch_lang.py", "make_zhcn.py", "patch_tw.py", "patch_en.py"]

for name in STEPS:
    print(f"\n=== {name} ===")
    r = subprocess.run([sys.executable, str(ROOT / "tools" / name)], cwd=ROOT)
    if r.returncode != 0:
        raise SystemExit(f"{name} 失败，中止")
print("\n全部完成")
