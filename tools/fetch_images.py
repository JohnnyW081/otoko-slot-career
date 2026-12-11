#!/usr/bin/env python3
"""从 Openverse 抓取 CC0/PDM 素材，按语义匹配到职场人生版的 199 个素材位。

策略（参考 openverse-image-sourcing skill 的实测经验）：
1. 按主题建查询池，只取元数据，缓存成 pool.json（避免逐个搜索撞限流）
2. 过滤：尺寸、比例、敏感词、死链
3. 下载：优先 wikimedia 原图，Flickr 走 openverse thumb
4. 去重：像素哈希，不靠 URL/ID
5. 落盘署名：credits.json（标题/作者/协议/原始链接）

用法：
  python tools/fetch_images.py --pool      # 只建候选池
  python tools/fetch_images.py --download  # 下载并分配
  python tools/fetch_images.py --all
"""
import argparse
import hashlib
import json
import random
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from io import BytesIO
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POOL = ROOT / "tools" / "pool.json"
CREDITS = ROOT / "tools" / "credits.json"
DEAD = ROOT / "tools" / "dead.json"

PROXY = "http://127.0.0.1:10808"
API = "https://api.openverse.org/v1/images/"

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({"http": PROXY, "https": PROXY}),
    urllib.request.HTTPSHandler(context=ctx),
)
opener.addheaders = [("User-Agent", "career-slot-asset-fetcher/1.0")]

MIN_W, MIN_H = 500, 400
BLOCK = ["nude", "naked", "sexy", "porn", "adult", "fetish", "lingerie",
         "underwear", "crossdress", "sissy", "bikini", "erotic", "bra ",
         "police", "war", "weapon", "hitler", "nazi", "gun", "rifle",
         "dead", "corpse", "blood", "gore"]

# ---- 素材位 -> 查询词（按语义分组，不逐张搜）----
# 每个 slot 给一组候选查询，按优先级尝试
SKIN = {
    # 背景
    "ui/bg_school":      ["school classroom interior", "university lecture hall", "campus building"],
    "ui/bg_univ":        ["university campus library", "college classroom", "campus walkway"],
    "ui/bg_office":      ["modern office interior", "office desk workspace", "open plan office"],
    "ui/bg_night":       ["city skyline night", "night city lights", "office building night"],
    "ui/bg_hotel":       ["hotel lobby interior", "conference room table", "business meeting room"],
    "ui/bg_rush":        ["city lights bokeh", "abstract light streaks", "night skyline glow"],
    "ui/title_bg":       ["city skyline daytime", "modern architecture glass", "business district"],
    # logo / 大字（用抽象建筑流光）
    "ui/logo":           ["abstract architecture glass", "geometric building facade"],
    "ui/w_freeze":       ["light burst abstract", "star burst light"],
    "ui/w_fukkatsu":     ["energy light rays", "sunburst abstract"],
    "ui/w_kakusei":      ["golden light abstract", "lens flare gold"],
    "ui/w_kakutei":      ["gold light rays", "celebrate confetti"],
    "ui/w_rush":         ["rainbow light abstract", "colorful bokeh lights"],
    # 特效底图
    "ui/fz_bg":          ["theater stage curtain", "dark stage spotlights"],
    "ui/fz_curtain":     ["red velvet curtain", "stage curtain"],
    "ui/fz_stage":       ["empty stage lights", "concert stage"],
    "ui/suzu_big":       ["abstract gradient blue", "bokeh background dark"],
    "ui/burst_gold":     ["gold particles abstract", "golden sparkle"],
    "ui/burst_rainbow":  ["colorful light streaks", "prism rainbow light"],
    "ui/cut_gold":       ["gold silk texture", "golden gradient"],
    "ui/cut_rainbow":    ["rainbow gradient abstract", "colorful silk"],
    "ui/cut_red":        ["red silk texture", "red gradient abstract"],
    "ui/btn":            ["glossy button abstract", "glass reflective surface"],
    "ui/cab_frame":      ["metal texture brushed", "steel plate texture"],
    "ui/cab_rush":       ["neon light texture", "glowing lines dark"],
    "ui/uranai":         ["crystal ball fortune", "fortune telling card"],
    "ui/appicon":        ["briefcase business icon", "suitcase logo"],
    "ui/title_bg2":      ["city skyline daytime", "business district"],
    # 能力图标
    "ui/ic_face":        ["gear mechanism silhouette", "engine gear"],
    "ui/ic_height":      ["network connection abstract", "nodes lines network"],
    "ui/ic_money":       ["coins stack", "savings money"],
    "ui/ic_talk":        ["microphone podium", "presentation speaker"],
    "ui/ic_muscle":      ["heart pulse line", "fitness health abstract"],
    "ui/ic_chin":        ["crown gold", "leadership flag"],
    "ui/ic_crown":       ["crown gold", "trophy award"],
    "ui/ic_lock":        ["padlock closed", "secure lock metal"],
    # 败局图（负面氛围但 SFW）
    "ui/lose_stuck":     ["empty office desk", "abandoned desk chair"],
    "ui/lose_quietquit": ["empty chair office", "dark corridor office"],
    "ui/lose_burnt":     ["tired person desk laptop", "fatigue work"],
    "ui/lose_debt":      ["calculator finance documents", "empty wallet"],
    "ui/lose_inflated":  ["torn paper document", "shredded paper"],
    "ui/lose_himo":      ["couch living room home", "sofa empty room"],
    "ui/lose_fired":     ["empty meeting room", "closed door office"],
    "ui/lose_info":      ["data security server", "server room cables"],
    "ui/lose_harass":    ["courtroom gavel", "legal documents desk"],
}

# 伙伴（18）-> 场景/人物意象，用于 face 与 cut
PARTNER_Q = {
    "star":     ["corporate skyscraper", "glass office tower"],
    "unicorn":  ["startup coworking loft", "modern workspace laptop"],
    "bigco":    ["large office building", "corporate headquarters"],
    "midco":    ["factory workshop industry", "manufacturing plant"],
    "agency":   ["creative studio desk", "design office colorful"],
    "startup":  ["garage startup desk", "team working laptop"],
    "vendor":   ["warehouse logistics", "shipping boxes"],
    "peer":     ["business meeting handshake", "colleagues discussing"],
    "local":    ["small shop storefront", "local business street"],
    "headhunt": ["business card handshake", "interview office"],
    "client":   ["client meeting table", "contract signing"],
    "friend":   ["friends coffee cafe", "casual meeting cafe"],
    "rival":    ["office competition desk", "two people working"],
    "mentor":   ["senior manager office", "mentor teaching desk"],
    "investor": ["finance charts screen", "stock market monitor"],
    "recruiter":["job interview desk", "resume cv paper"],
    "press":    ["microphone press interview", "camera photographer"],
    "partner":  ["team meeting whiteboard", "collaboration office"],
}

# cut 三档：1=单色/冷调，2=中间，3=暖调/彩（用不同查询区分视觉层次）
CUT_TONE = {
    1: ["monochrome architecture", "grey concrete texture"],
    2: ["blue abstract texture", "cool tone background"],
    3: ["warm light interior", "golden hour window"],
}

LICENSES = "cc0,pdm"


def _get(url, timeout=45, retries=2):
    last = None
    for k in range(retries + 1):
        try:
            with opener.open(url, timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (429, 500, 502, 503):
                time.sleep(1.5 * (k + 1))
                continue
            break
        except Exception as e:
            last = e
            time.sleep(1.0 * (k + 1))
    return None


def search(q, pages=2, size=20):
    out = []
    for p in range(1, pages + 1):
        url = (API + "?q=" + urllib.parse.quote(q)
               + f"&page_size={size}&page={p}"
               + f"&license={LICENSES}&mature=false")
        raw = _get(url)
        if not raw:
            continue
        try:
            d = json.loads(raw)
        except Exception:
            continue
        for r in d.get("results", []):
            r["query"] = q
            out.append(r)
        if not d.get("results"):
            break
    return out


def good(r):
    w, h = r.get("width") or 0, r.get("height") or 0
    if w < MIN_W or h < MIN_H:
        return False
    ratio = w / h
    if not (0.5 <= ratio <= 2.4):
        return False
    text = " ".join(str(r.get(k) or "") for k in ("title", "tags", "creator")).lower()
    if any(b in text for b in BLOCK):
        return False
    return bool(r.get("url") or r.get("thumbnail"))


def build_pool():
    all_q = set()
    for qs in SKIN.values():
        all_q.update(qs)
    for qs in PARTNER_Q.values():
        all_q.update(qs)
    for qs in CUT_TONE.values():
        all_q.update(qs)

    pool = []
    for i, q in enumerate(sorted(all_q), 1):
        res = search(q)
        kept = [r for r in res if good(r)]
        pool.extend(kept)
        print(f"[{i:2d}/{len(all_q)}] {q:42s} {len(kept):3d}/{len(res)}", flush=True)
        time.sleep(0.35)

    # 去重（按 openverse id）
    seen, uniq = set(), []
    for r in pool:
        i = r.get("id")
        if i and i not in seen:
            seen.add(i)
            uniq.append(r)
    POOL.write_text(json.dumps(uniq, ensure_ascii=False), encoding="utf-8")
    print(f"\npool: {len(uniq)} unique candidates -> {POOL}")
    return uniq


def load_pool():
    if not POOL.exists():
        print("pool 不存在，先跑 --pool")
        sys.exit(1)
    return json.loads(POOL.read_text(encoding="utf-8"))


def fetch_bytes(pic):
    """按图源分流下载，返回 bytes 或 None。"""
    thumb = pic.get("thumbnail") or ""
    src = pic.get("url") or ""
    tries = []
    if "upload.wikimedia.org" in src:
        tries = [src, thumb]          # wikimedia 原图不限流
    elif "staticflickr" in src:
        tries = [thumb, src]          # Flickr 原图必 429
    else:
        tries = [src, thumb]
    for u in tries:
        if not u:
            continue
        b = _get(u, retries=1)
        if b and len(b) > 3000:
            return b
    return None


def pix_hash(img):
    return hashlib.md5(img.convert("RGB").resize((16, 16)).tobytes()).hexdigest()


def crop_to(img, ratio):
    from PIL import Image
    w, h = img.size
    if w / h > ratio:
        nw = int(h * ratio)
        return img.crop(((w - nw) // 2, 0, (w + nw) // 2, h))
    nh = int(w / ratio)
    return img.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))


def save_webp(img, dst, max_w=900, quality=84):
    from PIL import Image
    if img.width > max_w:
        img = img.resize((max_w, int(max_w * img.height / img.width)), Image.LANCZOS)
    img.convert("RGB").save(dst, "WEBP", quality=quality, method=4)


def download_all():
    from PIL import Image
    pool = load_pool()
    dead = set(json.loads(DEAD.read_text())) if DEAD.exists() else set()
    live = [r for r in pool if r.get("id") not in dead]
    by_q = {}
    for r in live:
        by_q.setdefault(r.get("query"), []).append(r)
    rng = random.Random(20261211)
    for lst in by_q.values():
        rng.shuffle(lst)

    credits = {}
    if CREDITS.exists():
        credits = json.loads(CREDITS.read_text(encoding="utf-8"))
    seen_pix = set()
    for v in credits.values():
        f = ROOT / v["file"]
        if f.exists():
            try:
                with Image.open(f) as im:
                    seen_pix.add(pix_hash(im))
            except Exception:
                pass

    newly_dead = []

    def assign(slot, queries, ratio, max_w=900):
        dst = ROOT / (slot if slot.endswith(".webp") else slot + ".webp")
        if slot in credits and dst.exists():
            return "skip"
        dst.parent.mkdir(parents=True, exist_ok=True)
        for q in queries:
            for pic in by_q.get(q, [])[:24]:
                raw = fetch_bytes(pic)
                if not raw:
                    newly_dead.append(pic.get("id"))
                    continue
                try:
                    im = Image.open(BytesIO(raw))
                    im.load()
                except Exception:
                    newly_dead.append(pic.get("id"))
                    continue
                if im.width < 300 or im.height < 250:
                    continue
                ph = pix_hash(im)
                if ph in seen_pix:
                    continue
                seen_pix.add(ph)
                out = crop_to(im, ratio)
                try:
                    save_webp(out, dst, max_w=max_w)
                except Exception:
                    continue
                credits[slot] = {
                    "file": str(dst.relative_to(ROOT)).replace("\\", "/"),
                    "title": pic.get("title") or "",
                    "credit": pic.get("creator") or "unknown",
                    "license": (pic.get("license") or "") + " " + (pic.get("license_version") or ""),
                    "source": pic.get("foreign_landing_url") or pic.get("url") or "",
                }
                return "ok"
        return "miss"

    slots = []
    for s, qs in SKIN.items():
        ratio = 4 / 3
        if s.startswith("ui/bg_") or s == "ui/title_bg":
            ratio = 1200 / 630
        elif s.startswith("ui/ic_"):
            ratio = 1.0
        elif s.startswith("ui/w_") or s == "ui/logo":
            ratio = 1200 / 630
        slots.append((s, qs, ratio, 900))

    # 多语言大字复用主 logo 图
    for base in ["w_freeze", "w_fukkatsu", "w_kakusei", "w_kakutei", "w_rush"]:
        for suf in ["tw", "en"]:
            slots.append((f"ui/{base}_{suf}", SKIN.get(f"ui/{base}", ["gold light abstract"]), 1200 / 630, 900))
    for suf in ["tw", "en"]:
        slots.append((f"ui/logo_{suf}", SKIN["ui/logo"], 1200 / 630, 900))

    # 伙伴 + cut
    for pid, qs in PARTNER_Q.items():
        slots.append((f"media/face_{pid}", qs, 1.0, 640))
        for k in (1, 2, 3):
            slots.append((f"media/cut_{pid}_{k}", qs[:1] + CUT_TONE[k], 1.0, 640))

    stats = {"ok": 0, "skip": 0, "miss": 0}
    for i, (slot, qs, ratio, mw) in enumerate(slots, 1):
        st = assign(slot, qs, ratio, mw)
        stats[st] += 1
        mark = {"ok": "✓", "skip": "=", "miss": "✗"}[st]
        print(f"[{i:3d}/{len(slots)}] {mark} {slot:26s}", flush=True)

    if newly_dead:
        dead |= {d for d in newly_dead if d}
        DEAD.write_text(json.dumps(sorted(dead), ensure_ascii=False, indent=1))
    CREDITS.write_text(json.dumps(credits, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{stats}")
    print(f"credits -> {CREDITS}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pool", action="store_true")
    ap.add_argument("--download", action="store_true")
    ap.add_argument("--all", action="store_true")
    a = ap.parse_args()
    if a.all or a.pool:
        build_pool()
    if a.all or a.download:
        download_all()
    if not (a.all or a.pool or a.download):
        ap.print_help()


if __name__ == "__main__":
    main()
