#!/usr/bin/env python3
"""补齐 en（英文）译文包缺失的 424 条。

背景：引擎改版后新增的职场文案只在 zh-CN / zh-TW 补过，en 一直缺，
英文模式下这些键会回落日文原文（主界面会变成中/日混合）。

术语基准（与既有 en 译文一致）：
    Expertise / Network / Savings / Speaking / Health / Influence
    Career Index / Men your age / Spin / Save Image / Play Again

用法：
    python tools/patch_en.py            # 写入 lang.js
    python tools/patch_en.py --check    # 只报告缺口
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANG = ROOT / "lang.js"

EN = {
    # ---- 标题 / 门页 ----
    "職場人生スロット｜最年少役員の確率 0.4%": "Career Life Slots | 0.4% odds of becoming the youngest executive",
    "职场人生老虎机｜最年轻高管的几率 0.4%": "Career Life Slots | 0.4% odds of becoming the youngest executive",
    "15回まわして、あなたの30歳を決める。": "Spin 15 times. It decides where you stand at 30.",
    "15回まわして、あなたの30歳を決める。<br><b>最年少役員 0.4%</b>\u3000<i>平凡な日々 16%</i>":
        "Spin 15 times. It decides where you stand at 30.<br><b>Youngest exec 0.4%</b>\u3000<i>Ordinary life 16%</i>",
    "最年少役員 0.4%": "Youngest exec 0.4%",
    "平凡な日々 16%": "Ordinary life 16%",
    "このゲームは": "This game is",
    "このゲームは<br>架空の職場人生シミュレーションです": "This game is<br>a fictional career-life simulation",
    "架空の職場人生シミュレーションです": "a fictional career-life simulation",
    "はじめる": "Start",
    "やめる": "Quit",
    "影響力 解放": "Influence unlocked",
    "社会人になる": "Enter the workforce",
    "名字（留空就随机）": "Name (leave blank for random)",
    "運命のキャリアは…": "Your destined career is…",
    "30歳のあなたは…": "You at 30…",

    # ---- 六维 ----
    "専門力": "Expertise",
    "人脈": "Network",
    "貯蓄": "Savings",
    "発信力": "Speaking",
    "健康": "Health",
    "影響力": "Influence",

    # ---- 年份 ----
    "学生 1年目": "Year 1",
    "学生 2年目": "Year 2",
    "学生 3年目": "Year 3",
    "学生 4年目": "Year 4",
    "学生最終年": "Final year",
    "32歳": "Age 32",

    # ---- 结局标题（outcome） ----
    "最年少で上場企業の役員に": "Youngest executive at a listed company",
    "伝説の出世頭": "The legendary climber",
    "起業して株式上場": "Founded a company and took it public",
    "一夜にして億万長者": "Rich overnight",
    "大企業の部長に昇進": "Promoted to department head",
    "会議室の主役": "The star of the boardroom",
    "ヘッドハントで年収倍増": "Headhunted, salary doubled",
    "引き抜かれた男": "The one they poached",
    "海外拠点の責任者に": "Head of the overseas office",
    "世界をまたぐ男": "The man who spans the globe",
    "社内で一目置かれる専門家": "The expert everyone respects",
    "技術の生き字引": "A walking encyclopedia of tech",
    "副業が本業を超えた": "The side gig outgrew the day job",
    "二足のわらじの達人": "Master of two trades",
    "社外でも名前が知られた": "Known well beyond the company",
    "業界の有名人": "A name in the industry",
    "新規事業の責任者に": "Head of a new business",
    "0から1を作る男": "The man who built from zero",
    "チームリーダーに": "Became a team leader",
    "頼れる兄貴分": "The dependable big brother",
    "ベテラン社員として安定": "Steady as a veteran",
    "頼れる古参": "The reliable old hand",
    "フリーランスとして独立": "Went freelance",
    "自分の看板で食う": "Living off his own name",
    "小さな店を開いた": "Opened a small shop",
    "店主の朝は早い": "A shopkeeper's morning starts early",
    "平社員だが穏やかな毎日": "Still a rank-and-file, but at peace",
    "平凡こそ至福": "Ordinary is bliss",
    "10年目で後輩の下に": "Below his juniors by year ten",
    "出世コース脱落": "Fell off the promotion track",
    "静かに辞めていった": "Quietly walked away",
    "退職届の朝": "The morning of the resignation letter",
    "心をすり減らした": "Worn down to nothing",
    "燃え尽きた男": "The burnt-out man",
    "投資で失敗して借金": "Bad investments, then debt",
    "口座残高ゼロ": "Zero balance",
    "経歴を盛りすぎて露呈": "The padded résumé came apart",
    "信用を失った男": "The man who lost his credibility",
    "実家に戻って働かない": "Went home and stopped working",
    "居間にいる男": "The man on the living room couch",
    "横領で懲戒解雇": "Fired for embezzlement",
    "人事課の書類": "A letter from HR",
    "顧客情報の持ち出しがバレ": "Caught taking client data",
    "セキュリティ違反": "Security violation",
    "パワハラで訴えられた": "Sued for harassment",
    "被告席の男": "The man in the defendant's seat",

    # ---- 分支 ----
    "就職する？ 進学する？": "Get a job? Or keep studying?",
    "大学院へ": "Grad school",
    "専門力が伸びやすい": "Expertise grows faster",
    "就職する": "Get a job",
    "貯蓄が伸びやすい": "Savings grow faster",
    "社内勉強会に参加する？": "Join the company study group?",
    "参加する": "Join",
    "人脈と発信力が上がる": "Network and Speaking go up",
    "残業して貯める": "Work overtime and save",
    "貯蓄 +8": "Savings +8",
    "まとまったお金、どう使う？": "You have a lump sum. How to spend it?",
    "資格取得に投資": "Invest in a certification",
    "専門力 +14\u3000貯蓄 -12": "Expertise +14\u3000Savings -12",
    "健康に投資": "Invest in your health",
    "健康 +14\u3000貯蓄 -6": "Health +14\u3000Savings -6",
    "転職の誘いが来た": "A recruiter came calling",
    "今の会社に残る": "Stay where you are",
    "このまま昇進しやすい": "Easier promotion from here",
    "転職する": "Change jobs",
    "一発逆転を狙う": "Go for the comeback",

    # ---- 赛事：实习 ----
    "体育会インターン選考": "Athletic-club internship tryout",
    "体力勝負の現場研修": "On-site training, a test of stamina",
    "現場リーダー選出": "Choose the on-site leader",
    "他の応募者": "Other applicants",
    "普通の学生": "An ordinary student",
    "体育会出身": "Ex-athletic-club",
    "実業団の選手": "Corporate team athlete",
    "元アスリート": "Former athlete",
    "現役コーチ": "Active coach",

    # ---- 赛事：研讨课 ----
    "ゼミ合宿の幹事": "Study-camp organizer",
    "人望が試される": "Your popularity is tested",
    "ゼミのまとめ役": "Seminar coordinator",
    "前から1番目": "First from the front",
    "部活の副部長": "Club vice-captain",
    "ゼミ長": "Seminar chair",
    "学年の人気者": "Most popular in the year",

    # ---- 赛事：简报 ----
    "指導教授": "Your advisor",
    "プレゼン大会": "Presentation contest",
    "学祭のステージ": "Festival stage",
    "最優秀プレゼン賞": "Best presentation award",
    "緊張した学生": "A nervous student",
    "声が小さい学生": "A quiet-voiced student",
    "プレゼン強豪": "Presentation powerhouse",
    "起業サークル代表": "Startup club president",
    "プロの登壇者": "A professional speaker",

    # ---- 赛事：选举 ----
    "学園祭実行委員選挙": "Festival committee election",
    "実行委員長に当選": "Elected committee chair",
    "立候補しただけ": "Just ran for it",
    "野球部キャプテン": "Baseball team captain",
    "去年の副委員長": "Last year's vice chair",
    "成績トップ": "Top of the class",
    "現委員長": "The incumbent chair",

    # ---- 赛事：众筹 ----
    "クラウドファンディング": "Crowdfunding",
    "いまいくら集まる？": "How much can you raise?",
    "目標額達成": "Goal reached",
    "親戚だけ": "Family only",
    "理工系の学生": "Engineering student",
    "起業家の子息": "Child of a founder",
    "資産家の孫": "Grandchild of wealth",
    "投資ファンドの孫": "Child of a fund manager",

    # ---- 赛事：作品集 ----
    "ポートフォリオ審査": "Portfolio review",
    "就活前の腕試し": "A warm-up before job hunting",
    "最優秀作品": "Best work",
    "白紙の学生": "The student with a blank page",
    "作品数は多い": "Lots of pieces, little depth",
    "技術系サークル": "Tech club",
    "学年トップ": "Top of the year",
    "プロのデザイナー": "Professional designer",

    # ---- 赛事：黑客松 ----
    "ハッカソン": "Hackathon",
    "48時間で何か作れ": "Build something in 48 hours",
    "優勝チーム": "Winning team",
    "何もできない": "Couldn't build a thing",
    "1人で作る": "Build it alone",
    "2人のチーム": "A team of two",
    "学科の精鋭": "The department's best",
    "他大学の強豪": "Rivals from another school",
    "現役エンジニア": "A working engineer",

    # ---- 赛事：马拉松 ----
    "フルマラソン": "Full marathon",
    "寒い冬の42キロ": "42 km in the cold winter",
    "完走1位": "First to finish",
    "歩いている": "Still walking",
    "ゆるいサークル": "A laid-back club",
    "陸上部主将": "Track team captain",
    "体育会コーチ": "Athletic coach",

    # ---- 赛事：球赛 ----
    "球技大会": "Ball-sports tournament",
    "学年対抗の決勝": "Inter-year final",
    "学年優勝": "Year champion",
    "補欠のチーム": "The benchwarmer squad",
    "初戦の相手": "First-round opponent",
    "中堅チーム": "A mid-tier team",
    "強豪クラス": "The powerhouse class",
    "体育会クラス": "The athletic class",
    "教員チーム": "The teachers' team",

    # ---- 赛事：园游会 ----
    "模擬店売上対決": "Festival stall sales battle",
    "学祭の2日間": "Two days of the school festival",
    "売上1位": "Top seller",
    "教授の屋台": "The professor's stall",

    # ---- 商谈：新客户 ----
    "初めての顧客訪問": "First client visit",
    "大口契約を獲った": "Landed the big contract",
    "名刺を出す": "Offer your card",
    "課題をヒアリング": "Listen to their problem",
    "提案を持ち帰る": "Take the proposal back",
    "見積を出す": "Send a quote",
    "受注をもらう": "Win the order",
    "二次面談にする": "Set a second meeting",
    "門前払い": "Turned away at the door",
    "会ってくれない": "They won't meet",
    "話が続かない": "The talk dries up",
    "見積で止まり": "Stalled at the quote",
    "社内稟議で止まり": "Stuck in internal approval",
    "あと一歩で受注": "One step short of the order",

    # ---- 商谈：内部简报 ----
    "社内プレゼン": "Internal presentation",
    "資料を作る": "Build the deck",
    "声を届かせる": "Make yourself heard",
    "質疑に応える": "Handle the questions",
    "企画を認められる": "Get the plan approved",
    "予算をもらう": "Win the budget",
    "全社表彰": "Company-wide award",
    "資料が読めない": "Nobody can read the deck",
    "質問に詰まった": "Stumped by a question",
    "検討止まり": "Left at \"we'll consider it\"",
    "予算減額": "Budget cut",
    "部内で止まった": "Stopped inside the department",

    # ---- 商谈：项目 ----
    "長期プロジェクト": "Long-term project",
    "プロジェクト完遂": "Project delivered",
    "要件を固める": "Lock the requirements",
    "体制を組む": "Build the team",
    "進捗を回す": "Keep things moving",
    "課題を潰す": "Knock down issues",
    "品質を上げる": "Raise quality",
    "無事に納品": "Delivered on schedule",
    "要件が固まらない": "Requirements never settle",
    "体制が崩れた": "The team fell apart",
    "遅延が続く": "Delay after delay",
    "障害が残る": "Bugs left behind",
    "品質で叩かれ": "Hammered over quality",
    "納品直前で止まり": "Stopped right before delivery",

    # ---- 商谈：内部调动 ----
    "社内公募": "Internal job posting",
    "希望部署へ異動": "Transfer to your preferred team",
    "応募する": "Apply",
    "書類が通る": "Pass the paper screen",
    "一次面接": "First interview",
    "二次面接": "Second interview",
    "最終面接": "Final interview",
    "内定": "Offer secured",
    "応募を忘れた": "Forgot to apply",
    "一次で落ちた": "Cut after round one",
    "二次で落ちた": "Cut after round two",
    "最終で落ちた": "Cut at the final",
    "あと一歩で内定": "One step short of the offer",

    # ---- 商谈：预算 ----
    "年末の予算折衝": "Year-end budget negotiation",
    "予算を守り切った": "Held the budget",
    "数字を揃える": "Make the numbers line up",
    "根拠を示す": "Show the evidence",
    "上位に説明する": "Sell it upward",
    "現場を納得させる": "Win over the front line",
    "減額を防ぐ": "Block the cut",
    "全額確保": "Kept it all",
    "数字が合わない": "The numbers don't add up",
    "根拠が弱い": "Thin evidence",
    "説明が通らない": "The case won't fly",
    "減額された": "Cut",
    "半減した": "Halved",
    "先送りにされた": "Punted to next year",

    # ---- 商谈：同期 ----
    "同期との再会": "Reunion with a cohort-mate",
    "同期と協業開始": "Started working with your cohort",
    "名前を思い出す": "Recall the name",
    "近況を聞く": "Ask how they've been",
    "昔話で笑う": "Laugh over old stories",
    "2人で飲む": "Drinks for two",
    "人脈を繋ぐ": "Hook up the network",
    "一緒に仕事": "Work together",
    "話が噛み合わない": "You're talking past each other",
    "気まずい沈黙": "Awkward silence",
    "軽く流された": "Brushed off",
    "連絡が途切れた": "Lost touch",
    "あと一歩で協業": "One step short of partnering",

    # ---- 商谈：公司政治 ----
    "社内政治の駆け引き": "Office politics",
    "影響力の勝負": "A test of influence",
    "社内で一目置かれる存在": "Regarded across the company",
    "入社3年目": "Third year on the job",
    "先輩社員": "Senior colleague",
    "他部署のエース": "Ace of another department",
    "部長": "Department head",
    "役員": "Executive",
    "同期の年収くらべ": "Cohort salary showdown",
    "同期の年収王": "Best-paid of your cohort",
    "飲食店員": "Restaurant staff",
    "銀行員": "Bank clerk",

    # ---- 商谈：读书会 ----
    "社内勉強会": "Company study group",
    "人気の登壇者": "A popular speaker",
    "場を和ませる": "Warm up the room",
    "説明がうまい": "Explains well",
    "質問が鋭い": "Sharp questions",
    "知見を共有": "Share what you know",
    "2人で詰める": "Dig in as a pair",
    "講師を務める": "Take the lectern",
    "誰も聞いてない": "Nobody's listening",
    "説明が長い": "Talks too long",
    "質問がずれてる": "Questions miss the point",
    "時間切れ": "Out of time",
    "講師は無理だった": "Not cut out to teach",

    # ---- 商谈：体检 ----
    "健康診断ランキング": "Health checkup ranking",
    "数値で勝負": "Numbers decide it",
    "健康優良社員": "Healthiest employee",
    "ギリギリ再検査": "Barely needs a recheck",
    "要観察": "Watch list",
    "平均値": "Average",
    "良好": "Good",
    "優良": "Excellent",
    "驚異の数値": "Astonishing numbers",

    # ---- 商谈：简报王 ----
    "社内プレゼン王決定戦": "Company presentation championship",
    "勝つたびに取引先が増える": "Every win adds a client",
    "社内no.1 presenter": "The company's No.1 presenter",
    "後輩社員": "Junior colleague",
    "同期筆頭": "Top of your cohort",
    "社内講師": "In-house instructor",
    "課長代理": "Acting section chief",

    # ---- 商谈：大单 ----
    "大型商談バトル": "Big-deal showdown",
    "小口顧客": "Small client",
    "地元企業": "Local firm",
    "中堅企業": "Mid-size firm",
    "上場企業": "Listed company",
    "外資系": "Foreign-owned firm",
    "業界大手": "Industry leader",

    # ---- 商谈：研讨会 ----
    "業界カンファレンス": "Industry conference",
    "登壇のたびに人脈が増える": "Every talk grows your network",
    "カンファレンスの主役": "The star of the conference",
    "初登壇": "First time on stage",
    "若手枠": "Rising-star slot",
    "注目枠": "Spotlight slot",
    "実績枠": "Proven-track-record slot",
    "基調講演": "Keynote",
    "業界の顔": "The face of the industry",

    # ---- 商谈：重建 ----
    "事業再建プロジェクト": "Business turnaround project",
    "局面を1つずつ立て直せ": "Turn it around one stage at a time",
    "再建請負人": "The turnaround specialist",
    "現状把握": "Assess the situation",
    "課題整理": "Sort out the problems",
    "立て直し案": "The turnaround plan",
    "実行推進": "Drive execution",
    "関係者調整": "Align the stakeholders",
    "完全復活": "Full recovery",
    "3日で頓挫": "Collapsed in three days",
    "1局面で息切れ": "Gassed after stage one",
    "2局面で限界": "Maxed out at stage two",
    "3局面で停滞": "Stalled at stage three",
    "4局面で足踏み": "Marking time at stage four",
    "5局面で力尽きた": "Ran out at stage five",

    # ---- 商谈：管理岗考试 ----
    "管理職登用試験": "Management promotion exam",
    "最年少管理職": "Youngest manager",
    "適性検査": "Aptitude test",
    "面接": "Interview",
    "役員面談": "Executive interview",
    "志望動機が浅い": "Motivation too shallow",
    "緊張で固まった": "Froze up",
    "3秒で場が白けた": "Room went cold in three seconds",
    "あと一歩で昇進": "One step short of promotion",
    "席の隣": "The seat next to you",

    # ---- 商谈：理财 ----
    "資産運用バトル": "Money-management battle",
    "貯金だけ": "Savings only",
    "配当生活": "Living on dividends",

    # ---- 商谈：体态 ----
    "いちばん美しい体は誰だ": "Who has the best body?",
    "週1ジム": "Gym once a week",
    "去年のチャンピオン": "Last year's champion",
    "プロのトレーナー": "Professional trainer",
    "社内の人望No.1": "Most admired in the company",

    # ---- 日常 ----
    "名刺を整理": "Sort the business cards",
    "手書きメモ": "Handwritten notes",
    "食事に誘われる": "Invited to dinner",
    "朝まで残業": "Overtime till dawn",
    "机が空になる": "Desk gets cleared",
    "完璧な一日": "A perfect day",
    "机は空っぽ": "The desk is empty",
    "残業で終了": "Ended in overtime",
    "寝不足で翌日ダウン": "No sleep, down the next day",
    "あと一歩で称賛": "One step short of praise",

    # ---- 商谈：交流会 ----
    "業界交流会": "Industry mixer",
    "業界の繋がり王": "King of industry connections",
    "世間話が弾む": "Small talk flows",
    "名刺を交換": "Exchange cards",
    "連絡先を渡す": "Hand over your contact",
    "そのまま協業": "Straight into a partnership",
    "見向きもされない": "Nobody gives you a look",
    "名刺を失くされた": "They lost your card",
    "メールが返らない": "No reply to your email",
    "夏に一度だけ": "Once, in the summer",
    "業界最大手": "The industry's biggest",

    # ---- 客户台词 ----
    "この案件、うちと組みませんか": "Why not partner with us on this?",
    "ユニコーン企業": "Unicorn startup",
    "出資の話、前に進めましょう": "Let's move the funding forward",
    "長期の取引を前提でお願いします": "We're looking for a long-term partner",
    "中堅メーカー": "Mid-size manufacturer",
    "現場の声をちゃんと聞いてくれる": "You actually listen to the front line",
    "広告代理店": "Ad agency",
    "一緒に企画、作りましょうよ": "Let's build the plan together",
    "スタートアップ": "Startup",
    "スピード感、大事にしたいね": "Speed matters to us",
    "取引先ベンダー": "Vendor partner",
    "来月からよろしくお願いします": "Looking forward to working with you from next month",
    "同業他社": "A competitor",
    "そちらの手腕、前から見てました": "I've had my eye on your work for a while",
    "地元の会社": "A local company",
    "地域で長くやってます": "We've been here a long time",
    "ヘッドハンター": "Headhunter",
    "今のお給料、上がりますよ": "Your salary would go up",
    "大口顧客": "Major client",
    "あなたに任せたい案件があります": "There's a project I want you to lead",
    "大学の同期": "College cohort",
    "久しぶり。最近どうしてる？": "Long time no see. How've you been?",
    "社内のライバル": "Rival inside the company",
    "次のポスト、譲りませんよ": "I'm not giving up the next slot",
    "直属の上司": "Direct manager",
    "よく頑張ってるな": "You're doing well",
    "投資家": "Investor",
    "数字、見せてもらえますか": "Can I see the numbers?",
    "中途採用の面接官": "Experienced-hire interviewer",
    "志望動機を聞かせてください": "Tell me why you want this role",
    "取材記者": "Reporter",
    "少しお話いいですか": "Got a minute to talk?",
    "協業パートナー": "Partner",
    "Win-Win で行きましょう": "Let's make it a win-win",

    # ---- 转盘上的双行短词（格子窄，必须短） ----
    "なかなか\n好調": "Going\nwell",
    "手応え\nあり": "Feels\nright",
    "これは\nいける": "This one\nworks",
    "最高の\n出来": "Best\nwork yet",
    "大きな\n案件": "Big deal\nlanded",
    "決まった": "Locked in",
    "伝説級\nの成果": "Legendary\nresults",
    "業界を\n変えた": "Changed\nthe game",
    "誰もが\n知る": "Everyone\nknows it",
    "今日は\nついてる": "Lucky\nday",
    "この企画\nいける": "This plan\nwill fly",
    "これ、当たる\n予感しかない": "This is going\nto hit",

    # ---- 评价 ----
    "業界の伝説": "Industry legend",
    "超一流": "World-class",
    "一流": "First-rate",
    "安定": "Steady",
    "そこそこ": "So-so",
    "見習い": "Apprentice",
    "駆け出し": "Just starting",

    # ---- 结局长文案 ----
    "10年目で後輩の下。立ち止まったまま時が過ぎた": "By year ten he was below his juniors. Time passed while he stood still.",
    "静かに辞めていった。誰も止めなかった": "He left quietly. Nobody tried to stop him.",
    "心をすり減らした。笑顔を思い出せない": "Worn down to nothing. He can't remember how to smile.",
    "投資で失敗して借金。口座残高はゼロだった": "Bad investments, then debt. The account balance was zero.",
    "経歴を盛りすぎて露呈した。信用を失った": "The padded résumé fell apart. He lost all credibility.",
    "実家に戻って働かない。居間のソファが定位置になった": "Back home and not working. The living-room couch became his spot.",
    "横領で懲戒解雇。人事課から書類が届いた": "Fired for embezzlement. The letter came from HR.",
    "顧客情報の持ち出しがバレた。セキュリティ違反": "Caught taking client data out. A security violation.",
    "パワハラで訴えられた。被告席に立った": "Sued for harassment. He stood in the defendant's seat.",

    # ---- 未覆盖但引擎用到的模板 ----
    "10年目で後輩の下に": "By year ten, below his juniors",
}


def load(path=LANG):
    s = path.read_text(encoding="utf-8")
    head = "window.I18N = "
    i = s.find(head) + len(head)
    data, end = json.JSONDecoder().raw_decode(s[i:])
    return data, (i, end)


def main():
    check = "--check" in sys.argv
    data, span = load()
    cn = data["zh-CN"]["t"]
    en = data["en"]["t"]

    missing = [k for k in cn if k not in en]
    if not missing:
        print("en 无缺口")
        return

    covered = [k for k in missing if k in EN]
    left = [k for k in missing if k not in EN]
    print(f"en 缺口 {len(missing)} 条 / 本次可补 {len(covered)} 条 / 仍缺 {len(left)} 条")
    for k in left:
        print(f"  [未翻译] {k!r} -> {cn[k]!r}")

    if check:
        return

    for k in covered:
        en[k] = EN[k]

    s = LANG.read_text(encoding="utf-8")
    i, end = span
    s = s[:i] + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + s[i + end:]
    LANG.write_text(s, encoding="utf-8")
    print(f"已写入，en 现在 {len(en)} 条")


if __name__ == "__main__":
    main()
