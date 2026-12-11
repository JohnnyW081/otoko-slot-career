# -*- coding: utf-8 -*-
"""给 zh-TW / en 补上 engine 改文案后遗留的 17 条模板串。

这些键在 engine.js / cups.js 里实际被 T() 调用，但三个语言包都没有，
导致运行时回退成日文原文（副标题、结果卡底栏、分享文案等）。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANG = ROOT / "lang.js"

P_JA = ("<p>本作は架空の職場人生シミュレーションです。登場する数値・結末・確率はすべてゲームバランスのために"
        "設計したもので、実際の統計や調査に基づくものではありません。</p>"
        "<p>当たりの出やすさ（マス1つ）：+0 10%／白 42%／青 28%／緑 13%／赤 5%／金 1.7%／虹 0.3%</p>"
        "<p>登場する人物・企業・団体はすべて架空であり、実在の組織とは関係ありません。</p></p>")

PATCH = {
    "zh-TW": {
        P_JA:
            "<p>本作為虛構的職場人生模擬遊戲。登場數值、結局與機率皆為遊戲平衡而設計，並非基於真實統計或調查。</p>"
            "<p>格子中獎機率（每 1 格）：+0 10%／白 42%／藍 28%／綠 13%／紅 5%／金 1.7%／彩虹 0.3%</p>"
            "<p>登場人物、企業、團體皆為虛構，與實際存在的組織無關。</p>",
        "{0}\u3000案件+{1}件\u3000収入+{2}": "{0}\u3000案件+{1}件\u3000收入+{2}",
        "{0}のキャリア（{1}回目）\\n「{2}」{3}\\nキャリア指数{4}・同世代66万人中{5}位\\n経手案件{6}件・収入{7}\\nこの結末になる確率 {8}%\\n#職場人生スロット": [
            "{0}的職涯（第{1}次）", "「{2}」{3}", "職涯指數{4}・同世代66萬人中第{5}名",
            "經手案件{6}件・收入{7}", "這個結局的機率 {8}%", "#職涯人生拉霸",
        ],
        "\u3000案件{0}件・収入{1}": "\u3000案件{0}件・收入{1}",
        "あなたの影響力 {0}（{1}）": "你的影響力 {0}（{1}）",
        "キャリアRUSH": "職涯 RUSH",
        "キャリアRUSH {0}年目": "職涯 RUSH 第 {0} 年",
        "キャリアRUSH\u3000{0}年目": "職涯 RUSH\u3000第 {0} 年",
        "キャリアRUSHが終わった…": "職涯 RUSH 結束了…",
        "キャリア指数": "職涯指數",
        "キャリア指数 {0}位": "職涯指數 第 {0} 名",
        "今回 +{0}件\u3000": "本次 +{0}件\u3000",
        "件": "件",
        "大学院生": "研究生",
        "案件 {0}件\u3000\u3000収入 {1}": "案件 {0}件\u3000\u3000收入 {1}",
        "案件{0}件\u3000収入{1}": "案件{0}件\u3000收入{1}",
        "経手案件": "經手案件",
    },
    "ko": {
        P_JA:
            "<p>본 작품은 가상의 직장인생 시뮬레이션입니다. 등장하는 수치·결말·확률은 모두 게임 밸런스를 위해 "
            "설계된 것이며, 실제 통계나 조사에 근거하지 않습니다.</p>"
            "<p>칸당 당첨 확률: +0 10%／흰 42%／파랑 28%／초록 13%／빨강 5%／금 1.7%／무지개 0.3%</p>"
            "<p>등장 인물·기업·단체는 모두 가상이며, 실존하는 조직과는 관계가 없습니다.</p>",
        "{0}\u3000案件+{1}件\u3000収入+{2}": "{0}\u3000건+{1}\u3000수입+{2}",
        "{0}のキャリア（{1}回目）\\n「{2}」{3}\\nキャリア指数{4}・同世代66万人中{5}位\\n経手案件{6}件・収入{7}\\nこの結末になる確率 {8}%\\n#職場人生スロット": [
            "{0}의 커리어 ({1}번째)", "「{2}」{3}", "커리어 지수 {4}・동세대 66만명 중 {5}위",
            "담당 건 {6}건・수입 {7}", "이 결말이 나올 확률 {8}%", "#직장인생슬롯",
        ],
        "\u3000案件{0}件・収入{1}": "\u3000건{0}・수입{1}",
        "あなたの影響力 {0}（{1}）": "당신의 영향력 {0}（{1}）",
        "キャリアRUSH": "커리어 RUSH",
        "キャリアRUSH {0}年目": "커리어 RUSH {0}년차",
        "キャリアRUSH\u3000{0}年目": "커리어 RUSH\u3000{0}년차",
        "キャリアRUSHが終わった…": "커리어 RUSH 종료…",
        "キャリア指数": "커리어 지수",
        "キャリア指数 {0}位": "커리어 지수 {0}위",
        "今回 +{0}件\u3000": "이번 +{0}건\u3000",
        "件": "건",
        "大学院生": "대학원생",
        "案件 {0}件\u3000\u3000収入 {1}": "건 {0}\u3000\u3000수입 {1}",
        "案件{0}件\u3000収入{1}": "건{0}\u3000수입{1}",
        "経手案件": "담당 건",
    },
    "en": {
        P_JA:
            "<p>This is a work of fiction: a career-life simulation. All stats, endings and odds are designed for game "
            "balance and are not based on real statistics or surveys.</p>"
            "<p>Odds per tile: +0 10% / white 42% / blue 28% / green 13% / red 5% / gold 1.7% / rainbow 0.3%</p>"
            "<p>All people, companies and organisations depicted are fictional.</p>",
        "{0}\u3000案件+{1}件\u3000収入+{2}": "{0}\u3000Projects +{1}\u3000Income +{2}",
        "{0}のキャリア（{1}回目）\\n「{2}」{3}\\nキャリア指数{4}・同世代66万人中{5}位\\n経手案件{6}件・収入{7}\\nこの結末になる確率 {8}%\\n#職場人生スロット": [
            "{0}'s Career (#{1})", "\"{2}\" {3}", "Career {4} · #{5} of 660K peers",
            "Projects {6} · Income {7}", "Odds of this ending: {8}%", "#CareerLifeSlot",
        ],
        "\u3000案件{0}件・収入{1}": "\u3000Projects {0} · Income {1}",
        "あなたの影響力 {0}（{1}）": "Your influence {0} ({1})",
        "キャリアRUSH": "Career RUSH",
        "キャリアRUSH {0}年目": "Career RUSH Yr {0}",
        "キャリアRUSH\u3000{0}年目": "Career RUSH\u3000Yr {0}",
        "キャリアRUSHが終わった…": "Career RUSH is over…",
        "キャリア指数": "Career Score",
        "キャリア指数 {0}位": "Career Score: #{0}",
        "今回 +{0}件\u3000": "This run +{0}\u3000",
        "件": "pcs",
        "大学院生": "Grad student",
        "案件 {0}件\u3000\u3000収入 {1}": "Projects {0}\u3000\u3000Income {1}",
        "案件{0}件\u3000収入{1}": "Projects {0}\u3000Income {1}",
        "経手案件": "Projects",
    },
}

# 分享文案是多行，用列表拼回带 \n 的字符串
for _lang, _d in PATCH.items():
    for _k in list(_d):
        _v = _d[_k]
        if isinstance(_v, list):
            _d[_k] = "\\n".join(_v)


def main() -> None:
    src = LANG.read_text(encoding="utf-8")
    data = json.loads(src[src.index("{"): src.rindex("}") + 1])
    for lang, patch in PATCH.items():
        if lang not in data:
            print(f"{lang} 不在译文包中，跳过")
            continue
        t = data[lang]["t"]
        for k, v in patch.items():
            t[k] = v
    out = (
        "// 訳（tools/build_lang.py が work/i18n/*.json から作る。手で直さない）\n"
        "// zh-CN は tools/make_zhcn.py が zh-TW から生成（繁体台湾語→简体大陆语）\n"
        "// zh-TW / en の模板串は tools/patch_lang.py が補う\n"
        "window.I18N = "
        + json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    LANG.write_text(out, encoding="utf-8")
    for lang in data:
        print(lang, "→", len(data[lang]["t"]), "条")


if __name__ == "__main__":
    main()
