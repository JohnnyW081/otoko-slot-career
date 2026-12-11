#!/usr/bin/env python3
"""把 lang.js 的成人向文案换成职场题材（日/繁中/韩/英 四语）。

策略：按日文原文 key 精确替换 value，key 本身保持不动
（main.js 用日文原文做 T() 查找键，改 key 就得同步改代码）。
"""
import json
from pathlib import Path

# key(日文原) -> (zh-TW, ko, en)
MAP = {
    # ---- 能力 / 状态 ----
    "顔": ("專業力", "전문성", "Expertise"),
    "身長": ("人脈", "인맥", "Network"),
    "お金": ("存款", "저축", "Savings"),
    "トーク": ("表達力", "발표력", "Speaking"),
    "筋肉": ("健康", "건강", "Health"),
    "チンコ": ("影響力", "영향력", "Influence"),

    # ---- 结局名 ----
    "女優と結婚": ("當上最年輕高管", "최연소 임원 등극", "Youngest Executive"),
    "グラドルと結婚": ("創業並成功上市", "창업 후 상장", "Founder & IPO"),
    "AV女優と結婚": ("升上大企業部長", "대기업 부장 승진", "Made Director"),
    "女子アナと結婚": ("被挖角年薪翻倍", "스카우트되어 연봉 2배", "Headhunted, Pay Doubled"),
    "元トップアイドルと結婚": ("成為海外據點負責人", "해외 거점 책임자", "Overseas Lead"),
    "人気配信者と結婚": ("成為受人敬重的專家", "존경받는 전문가", "Respected Expert"),
    "社長令嬢と結婚": ("副業收入超越本業", "부업이 본업을 추월", "Side Hustle Pays More"),
    "CAと結婚": ("在業界打出名號", "업계에서 이름을 알림", "Industry Name"),
    "保育士と結婚": ("當上新事業負責人", "신사업 책임자", "New Business Lead"),
    "看護師と結婚": ("升上團隊主管", "팀 리더로 승진", "Became Team Lead"),
    "元同級生と結婚": ("資深員工，穩定生活", "베테랑 사원, 안정적 생활", "Steady Veteran"),
    "アプリの子と結婚": ("獨立成為自由工作者", "프리랜서로 독립", "Went Freelance"),
    "会社の同僚と結婚": ("開了一家小店", "작은 가게를 열었다", "Opened a Small Shop"),
    "彼女あり（結婚まだ）": ("平凡卻安穩的日子", "평범하지만 평온한 나날", "Ordinary, Peaceful Days"),
    "セフレだけ": ("十年後被後輩超越", "10년 차에 후배에게 밀림", "Passed By Juniors"),
    "不倫がバレて慰謝料": ("安靜地辭職離開", "조용히 퇴사했다", "Quietly Resigned"),
    "美人局にあう": ("心力交瘁", "마음이 지쳤다", "Burnt Out"),
    "風俗通い": ("投資失利背上債務", "투자 실패로 빚더미", "Lost It All Investing"),
    "ヒモ": ("履歷造假被抓包", "이력서 과장이 들통", "Resume Lies Exposed"),
    "推し活に全財産": ("回老家啃老", "본가로 돌아가 백수", "Moved Home, No Job"),
    "アプリ疲れで彼女なし": ("挪用公款遭懲戒解雇", "횡령으로 징계 해고", "Fired for Embezzlement"),
    "童貞": ("洩漏客戶資料被查", "고객 정보 유출 적발", "Client Data Leak"),
    "痴漢で逮捕": ("職場霸凌被起訴", "직장 괴롭힘으로 피소", "Sued for Harassment"),
    "盗撮で逮捕": ("黑函風波", "내부 고발 사건", "Whistleblower Scandal"),
    "援助交際で逮捕": ("負責專案全面崩盤", "프로젝트 완전 붕괴", "Project Collapsed"),

    # ---- 结局称号 ----
    "国民の旦那": ("傳說的升職王", "전설의 승진왕", "Legendary Climber"),
    "日本一うらやましい男": ("一夜致富", "하룻밤에 부자", "Rich Overnight"),
    "毎晩が本番": ("會議室的主角", "회의실의 주인공", "Boardroom Star"),
    "朝の顔を独占": ("被挖角的人才", "스카우트된 인재", "The Poached One"),
    "推しを嫁にした男": ("跨越國境的男人", "국경을 넘는 남자", "Crosses Borders"),
    "炎上しても愛してる": ("技術活字典", "기술 사전", "Walking Manual"),
    "逆玉の輿": ("雙棲達人", "투잡 달인", "Dual-Career Master"),
    "ファーストクラスの夫": ("業界名人", "업계 유명인", "Industry Famous"),
    "毎日よしよし": ("從 0 到 1 的男人", "0에서 1을 만드는 남자", "Zero to One"),
    "24時間看病つき": ("可靠的大哥", "믿음직한 형", "Reliable Mentor"),
    "同窓会の勝ち組": ("可靠的老鳥", "듬직한 베테랑", "Trusted Veteran"),
    "右スワイプの奇跡": ("以自己名號吃飯", "자기 이름으로 먹고산다", "Own Name, Own Brand"),
    "社内恋愛成就": ("老闆的早晨很早", "사장의 아침은 이르다", "Early Mornings"),
    "プロポーズ待ち": ("平凡即是幸福", "평범이 곧 행복", "Ordinary Is Bliss"),
    "夜だけの男": ("升職路線脫軌", "승진 코스 이탈", "Off the Fast Track"),
    "300万円の夜": ("辭職信的那個早晨", "사직서를 쓰던 아침", "The Morning I Quit"),
    "高すぎた一夜": ("燃燒殆盡", "번아웃", "Burnt Out"),
    "名誉会員": ("帳戶餘額歸零", "잔고 제로", "Balance Zero"),
    "飼われた男": ("信用掃地", "신용 실추", "Trust Destroyed"),
    "石油王（元）": ("客廳裡的兒子", "거실에 있는 아들", "Son on the Couch"),
    "既読スルー名人": ("人事課的文件", "인사과 서류", "HR Paperwork"),
    "魔法使い": ("資安違規", "보안 위반", "Security Breach"),
    "電車の敵": ("被告席", "피고석", "The Defendant"),
    "画面の向こうの敵": ("內部舉報", "내부 고발", "The Whistle"),
    "人生終了": ("專案崩盤", "프로젝트 붕괴", "Project Down"),

    # ---- 分支 / 事件 ----
    "進路、どうする？": ("要就業還是升學？", "취업할까 진학할까?", "Job or Grad School?"),
    "大学": ("讀研究所", "대학원", "Grad School"),
    "顔とトークが伸びやすい": ("專業力和表達力容易成長", "전문성과 발표력이 잘 큼", "Expertise & Speaking grow"),
    "就職": ("就業", "취업", "Get a Job"),
    "お金が伸びやすい": ("存款容易成長", "저축이 잘 큼", "Savings grow faster"),
    "合コンに誘われた": ("要參加社內讀書會嗎？", "사내 스터디 참여할까?", "Join the Study Group?"),
    "行く": ("參加", "참여", "Join"),
    "モテ期が来やすい": ("人脈和表達力上升", "인맥과 발표력 상승", "Network & Speaking up"),
    "家で貯金": ("加班存錢", "야근해서 저축", "Work OT and Save"),
    "お金 +8": ("存款 +8", "저축 +8", "Savings +8"),
    "全財産、どこに使う？": ("這筆錢怎麼用？", "이 돈을 어떻게 쓸까?", "How to Spend It?"),
    "美容整形": ("考證照投資", "자격증 투자", "Get Certified"),
    "顔 +14　お金 -12": ("專業力 +14　存款 -12", "전문성 +14　저축 -12", "Expertise +14, Savings -12"),
    "筋トレ": ("投資健康", "건강에 투자", "Invest in Health"),
    "筋肉 +14　お金 -6": ("健康 +14　存款 -6", "건강 +14　저축 -6", "Health +14, Savings -6"),
    "彼女がいる。でも…": ("有公司來挖角", "스카우트 제안이 왔다", "A Headhunter Calls"),
    "添い遂げる": ("留在原公司", "현 회사에 남는다", "Stay Put"),
    "この子と結ばれやすい": ("比較容易升遷", "승진하기 쉬움", "Better odds of promotion"),
    "別れる": ("轉職", "이직한다", "Switch Jobs"),
    "もっと上をねらう": ("賭一把逆轉", "한 방 역전을 노린다", "Go for the Big Win"),

    # ---- 赛事 ----
    "腕ずもう大会": ("體育會實習選拔", "체육회 인턴 선발", "Sports Internship"),
    "背くらべ大会": ("社團宿營總幹事", "동아리 합숙 총무", "Club Retreat Lead"),
    "漫才グランプリ": ("簡報大賽", "프레젠테이션 대회", "Pitch Contest"),
    "生徒会長選挙": ("學生會長選舉", "학생회장 선거", "Student Council Race"),
    "お年玉バトル": ("群眾募資", "크라우드펀딩", "Crowdfunding"),
    "写真うつり選手権": ("作品集審查", "포트폴리오 심사", "Portfolio Review"),
    "給食 早食い大会": ("黑客松", "해커톤", "Hackathon"),
    "マラソン大会": ("全馬", "풀마라톤", "Full Marathon"),
    "騎馬戦": ("球類大賽", "구기 대회", "Ball Tournament"),
    "屋台の売り上げ勝負": ("園遊會攤位營業額對決", "축제 부스 매출 대결", "Festival Sales Battle"),
    "合コンの夜": ("第一次拜訪客戶", "첫 고객 방문", "First Client Visit"),
    "バレンタイン": ("社內簡報", "사내 프레젠테이션", "Internal Pitch"),
    "夏の海ナンパ": ("長期專案", "장기 프로젝트", "Long-Term Project"),
    "マッチングアプリ": ("社內公開招募", "사내 공모", "Internal Opening"),
    "クリスマスイブ": ("年末預算協商", "연말 예산 협의", "Year-End Budget Talks"),
    "元同級生と再会": ("與同期重逢", "동기와 재회", "Reunion with Peers"),
    "銭湯チンコくらべ": ("辦公室政治的角力", "사내 정치 줄다리기", "Office Politics"),
    "同い年の給料勝負": ("同期年收對決", "동기 연봉 대결", "Peer Salary Battle"),
    "カラオケの夜": ("社內讀書會", "사내 스터디", "Study Group"),
    "ベンチプレス大会": ("健康檢查排行", "건강검진 순위", "Health Check Ranking"),
    "モテ男グランプリ": ("社內簡報王決定戰", "사내 프레젠테이션 왕", "Internal Pitch King"),
    "タワマンパーティー": ("大型商談對決", "대형 상담 대결", "Big Deal Battle"),
    "1日ホスト体験": ("業界研討會", "업계 콘퍼런스", "Industry Conference"),
    "夜の6人抜き": ("事業重建專案", "사업 재건 프로젝트", "Turnaround Project"),
    "AV男優オーディション": ("管理職任用考試", "관리직 등용 시험", "Management Exam"),
    "営業成績バトル": ("業績大賽", "영업 성과 배틀", "Sales Results Battle"),
    "投資バトル": ("投資理財對決", "자산운용 배틀", "Asset Battle"),
    "ベストボディ大会": ("最佳體態大賽", "베스트 보디 대회", "Best Body Contest"),
    "社内バレンタイン": ("社內人氣票選", "사내 인기 투표", "Office Popularity"),
    "婚活パーティー": ("業界交流會", "업계 교류회", "Industry Mixer"),
    "デートにさそう": ("約去喝一杯", "한잔 하자고 하기", "Ask for a Drink"),
    "手をつなぐ": ("交換名片", "명함 교환", "Swap Cards"),
    "キスをする": ("邀約吃飯", "식사 초대", "Invite to Dinner"),
    "部屋にさそう": ("約下次深談", "다음 심층 미팅", "Book a Deep Dive"),
    "抱く": ("簽下合約", "계약 성사", "Close the Deal"),
    "海の宿で抱く": ("無事完成交付", "무사히 납품", "Deliver on Time"),
    "延長して抱く": ("留下來繼續談", "남아서 계속 협의", "Stay and Negotiate"),
    "その夜に抱く": ("當天就簽約", "그날 바로 계약", "Same-Day Signing"),
    "その日に抱いた": ("當天就簽約", "그날 바로 계약", "Same-Day Signing"),
    "ニ人で抜ける": ("兩人私下談", "둘이서 따로 이야기", "Talk One-on-One"),
    "2人で抜ける": ("兩人私下談", "둘이서 따로 이야기", "Talk One-on-One"),
    "2人きりになる": ("兩人單獨談", "단둘이 이야기", "One-on-One"),

    # ---- RUSH / 演出 ----
    "モテ期RUSH": ("事業 RUSH", "커리어 RUSH", "Career RUSH"),
    "モテ期RUSH {0}年目": ("事業 RUSH 第{0}年", "커리어 RUSH {0}년 차", "Career RUSH Year {0}"),
    "モテ期RUSH　{0}年目": ("事業 RUSH　第{0}年", "커리어 RUSH　{0}년 차", "Career RUSH　Year {0}"),
    "モテ期が終わった…": ("事業 RUSH 結束了…", "커리어 RUSH가 끝났다…", "The RUSH is over..."),
    "モテ度": ("事業指數", "커리어 지수", "Career Score"),
    "モテ度の順位 {0}位": ("事業指數排名 第{0}名", "커리어 지수 순위 {0}위", "Career rank #{0}"),
    "抱いた女": ("經手案件", "진행한 프로젝트", "Projects Delivered"),
    "抱いた{0}人　稼ぎ{1}": ("完成{0}個案件　賺了{1}", "프로젝트 {0}건　수익 {1}", "{0} projects · Earned {1}"),
    "抱いた {0}人　　稼ぎ {1}": ("完成 {0} 個案件　　賺了 {1}", "프로젝트 {0}건　　수익 {1}", "{0} projects  ·  Earned {1}"),
    "　抱いた{0}人・稼ぎ{1}": ("　完成{0}個案件・收入{1}", "　프로젝트 {0}건・수익 {1}", "  · {0} projects · Earned {1}"),
    "{0}　抱いた+{1}人　稼ぎ+{2}": ("{0}　案件+{1}件　收入+{2}", "{0}　프로젝트 +{1}건　수익 +{2}", "{0} · Projects +{1} · Earned +{2}"),
    "あなたのチンコ {0}cm（{1}）": ("你的影響力 {0}（{1}）", "당신의 영향력 {0} ({1})", "Your Influence {0} ({1})"),
    "チンコ 解放": ("影響力 解放", "영향력 해방", "Influence Unlocked"),
    "大人になる": ("進入職場", "사회인이 되다", "Enter the Workforce"),

    # ---- 舞台 / 文案 ----
    "男の人生スロット｜女優と結婚できる確率 0.3%": ("職涯人生拉霸｜最年輕高管的機率 0.4%", "커리어 인생 슬롯｜최연소 임원 확률 0.4%", "Career Life Slot | Odds of Making Executive: 0.4%"),
    "男の人生スロット": ("職涯人生拉霸", "커리어 인생 슬롯", "Career Life Slot"),
    "15回まわして、男の人生を決める。<br><b>女優と結婚 0.3%</b>　<i>童貞 17%</i>": ("轉 15 次，決定你的一生。<br><b>當上高管 0.4%</b>　<i>平凡收場 16%</i>", "15번 돌려 인생을 결정한다.<br><b>임원 등극 0.4%</b>　<i>평범한 결말 16%</i>", "15 spins decide your life.<br><b>Executive 0.4%</b>　<i>Ordinary 16%</i>"),
    "このゲームには<br>大人向けの絵と動画が出ます": ("這是一款職場人生模擬遊戲", "직장인 인생 시뮬레이션 게임입니다", "A career-life simulation game"),
    "18歳以上です": ("開始遊戲", "게임 시작", "Start"),
    "18歳未満です": ("離開", "나가기", "Leave"),
    "人生をはじめる": ("開始人生", "인생 시작", "Start Life"),
    "1回目の人生": ("第一次人生", "첫 번째 인생", "Life #1"),
    "確率と出典": ("機率與來源", "확률과 출처", "Odds & Sources"),
    "動画の見返し": ("回顧紀錄", "다시 보기", "Replay"),
    "まわす": ("轉動", "돌리기", "Spin"),
    "今の彼女": ("目前合作方", "현재 파트너", "Current Partner"),
    "ランク": ("等級", "등급", "Rank"),
    "つぎへ": ("下一步", "다음", "Next"),
    "31歳": ("30歲", "30세", "Age 30"),
    "つづき": ("繼續", "계속", "Continue"),
    "タップで音を出す": ("點擊開啟音效", "탭해서 소리 켜기", "Tap for Sound"),
    "素質": ("資質", "자질", "Talent"),
    "Xでシェア": ("分享到 X", "X로 공유", "Share on X"),
    "画像を保存": ("儲存圖片", "이미지 저장", "Save Image"),
    "もう1回": ("再來一次", "한 번 더", "Play Again"),
    "閉じる": ("關閉", "닫기", "Close"),
    "名前（空欄ならおまかせ）": ("名字（空白則隨機）", "이름 (비우면 자동)", "Name (blank = random)"),
    "学生": ("學生", "학생", "Student"),
    "大学生": ("研究生", "대학원생", "Grad Student"),
    "社会人": ("社會人", "사회인", "Worker"),
    "女優確定": ("高管確定", "임원 확정", "Executive Locked"),
    "運命の相手は…": ("你的未來是…", "당신의 미래는…", "Your future is..."),
    "31歳のあなたは…": ("30歲的你…", "30살의 당신은…", "At 30, you are..."),
    "ほかのゲーム": ("其他遊戲", "다른 게임", "More Games"),
}

# 需要整段替换的说明文（旧 key 是完整 HTML 串）
ABOUT_KEY_FRAGMENT = "<p>独身52%"


def main():
    path = Path("lang.js")
    raw = path.read_text(encoding="utf-8")
    head_end = raw.find("{")
    head = raw[:head_end]
    data = json.loads(raw[head_end:].rstrip().rstrip(";"))

    # ko 已从译文包移除；缺哪个就跳过哪个，各语言取值的下标保持不变
    langs = [l for l in ["zh-TW", "ko", "en"] if l in data]
    applied = {l: 0 for l in langs}
    not_found = []

    for lang in langs:
        t = data[lang]["t"]
        for ja_key, vals in MAP.items():
            if ja_key in t:
                t[ja_key] = vals[["zh-TW", "ko", "en"].index(lang)]
                applied[lang] += 1
            else:
                not_found.append(ja_key)

        # 整段替换「確率と出典」说明（按前缀定位）
        for k in list(t.keys()):
            if k.startswith(ABOUT_KEY_FRAGMENT):
                prefix = k
                if lang == "zh-TW":
                    new = ("<p>本作為虛構的職場人生模擬遊戲。各項數值與結局機率皆為遊戲平衡而設計，"
                           "不代表任何真實統計。</p>"
                           "<p>格子中獎機率（每 1 格）：+0 10%／白 42%／藍 28%／綠 13%／紅 5%／金 1.7%／彩虹 0.3%</p>"
                           "<p>所有登場人物與企業皆為虛構，與實際存在的組織無關。</p>")
                elif lang == "ko":
                    new = ("<p>본 작품은 가상의 커리어 인생 시뮬레이션 게임입니다. 수치와 결말 확률은 "
                           "게임 밸런스를 위한 설계이며 실제 통계가 아닙니다.</p>"
                           "<p>칸별 당첨 확률: +0 10% / 흰색 42% / 파랑 28% / 초록 13% / 빨강 5% / 금 1.7% / 무지개 0.3%</p>"
                           "<p>등장 인물과 기업은 모두 가상이며 실제 조직과 무관합니다.</p>")
                else:
                    new = ("<p>This is a fictional career-life simulation. All values and ending odds are "
                           "designed for game balance and do not represent real statistics.</p>"
                           "<p>Per-reel hit odds: +0 10% / White 42% / Blue 28% / Green 13% / Red 5% / Gold 1.7% / Rainbow 0.3%</p>"
                           "<p>All characters and companies are fictional and unrelated to real organizations.</p>")
                t[new if False else k] = new
                applied[lang] += 1
                break

    out = head + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";"
    path.write_text(out, encoding="utf-8")

    for lang in langs:
        print(f"{lang}: 替换 {applied[lang]} 条")
    if not_found:
        print("未命中 key:", sorted(set(not_found))[:10])


if __name__ == "__main__":
    main()
