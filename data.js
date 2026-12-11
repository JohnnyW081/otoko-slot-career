// シーン・パートナー・素材の対応（media/ の中身）
// 職場人生スロット版：すべて企業・業界・人物イラストのメタファーで構成
window.DATA = {
  bg: i => i < 4 ? "bg_school" : i < 7 ? "bg_univ" : i < 10 ? "bg_office" : i < 13 ? "bg_night" : "bg_hotel",
  // 「パートナー企業／取引先」→ 顔グラとカットイン素材
  girls: {
    star:     { name: "業界最大手", py: 33, n: 6, say: "この案件、うちと組みませんか" },
    unicorn:  { name: "ユニコーン企業", py: 41, n: 3, say: "出資の話、前に進めましょう" },
    bigco:    { name: "上場企業", py: 37, n: 3, say: "長期の取引を前提でお願いします" },
    midco:    { name: "中堅メーカー", py: 29, n: 3, say: "現場の声をちゃんと聞いてくれる" },
    agency:   { name: "広告代理店", py: 36, n: 3, say: "一緒に企画、作りましょうよ" },
    startup:  { name: "スタートアップ", py: 33, n: 3, say: "スピード感、大事にしたいね" },
    vendor:   { name: "取引先ベンダー", py: 24, n: 3, say: "来月からよろしくお願いします" },
    peer:     { name: "同業他社", py: 25, n: 3, say: "そちらの手腕、前から見てました" },
    local:    { name: "地元の会社", py: 34, n: 3, say: "地域で長くやってます" },
    headhunt: { name: "ヘッドハンター", py: 23, n: 3, say: "今のお給料、上がりますよ" },
    client:   { name: "大口顧客", py: 26, n: 3, say: "あなたに任せたい案件があります" },
    friend:   { name: "大学の同期", py: 32, n: 3, say: "久しぶり。最近どうしてる？" },
    rival:    { name: "社内のライバル", py: 18, n: 3, say: "次のポスト、譲りませんよ" },
    mentor:   { name: "直属の上司", py: 23, n: 3, say: "よく頑張ってるな" },
    investor: { name: "投資家", py: 26, n: 3, say: "数字、見せてもらえますか" },
    recruiter:{ name: "中途採用の面接官", py: 28, n: 3, say: "志望動機を聞かせてください" },
    press:    { name: "取材記者", py: 30, n: 3, say: "少しお話いいですか" },
    partner:  { name: "協業パートナー", py: 22, n: 3, say: "Win-Win で行きましょう" },
  },
  // カットイン（media/cut_<id>_1 白黒 / _2 中間 / _3 カラー）—— 演出段階の色味違い
  cuts: ["star", "unicorn", "bigco", "midco", "agency", "startup", "vendor", "peer", "local", "headhunt", "client", "friend", "rival", "mentor", "investor", "recruiter", "press", "partner"],
  cutSay: { 4: ["なかなか\n好調", "手応え\nあり", "これは\nいける"], 5: ["最高の\n出来", "大きな\n案件", "決まった"], 6: ["伝説級\nの成果", "業界を\n変えた", "誰もが\n知る"] },
  // 途中経過：大会で勝つと得られる「相手企業」
  prize: [["startup"], ["midco", "startup"], ["agency", "client"], ["bigco"], ["unicorn", "peer"], ["star", "investor", "press"]],
  gfLabel: { friend: "大学の同期", midco: "中堅メーカー", mentor: "直属の上司" },
  bodyName: [[100, "業界の伝説"], [50, "超一流"], [20, "一流"], [8, "安定"], [3, "そこそこ"], [1, "見習い"], [0, "駆け出し"]],
  uranai: { 4: "今日は\nついてる", 5: "この企画\nいける", 6: "これ、当たる\n予感しかない" },

  // 結末ごとのカード絵（media/face_* または ui/lose_*）
  // 職場版は「結末＝職業的な到達点」なので、partners の顔をイメージに流用する
  endArt: {
    vp: "star", ipo: "unicorn", director: "bigco", jump: "headhunt",
    overseas: "press", expert: "mentor", sidehustle: "startup", influencer: "peer",
    pm: "client", manager: "midco", senior: "vendor", si: "partner",
    cafe: "local", steady: "friend", stuck: "lose_stuck", quietquit: "lose_quietquit",
    burnt: "lose_burnt", debt: "lose_debt", inflated: "lose_inflated",
    himo: "lose_himo", fired: "lose_fired", info: "lose_info", harass: "lose_harass",
  },
  lose: {
    stuck: ["lose_stuck", "10年目で後輩の下。立ち止まったまま時が過ぎた"],
    quietquit: ["lose_quietquit", "静かに辞めていった。誰も止めなかった"],
    burnt: ["lose_burnt", "心をすり減らした。笑顔を思い出せない"],
    debt: ["lose_debt", "投資で失敗して借金。口座残高はゼロだった"],
    inflated: ["lose_inflated", "経歴を盛りすぎて露呈した。信用を失った"],
    himo: ["lose_himo", "実家に戻って働かない。居間のソファが定位置になった"],
    fired: ["lose_fired", "横領で懲戒解雇。人事課から書類が届いた"],
    info: ["lose_info", "顧客情報の持ち出しがバレた。セキュリティ違反"],
    harass: ["lose_harass", "パワハラで訴えられた。被告席に立った"],
  },
  rows: { 0: "学生のうちは、自分をみがく時期" }
};
