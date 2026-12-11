// 男の人生スロット：計算だけ（画面を持たない）。乱数は L.rng()。割合合わせの結果は tables.js（tools/calibrate.js が書く）
(function (G) {
  // 読みこんだ時の Math・乱数・表を持っておく（あとからコンソールで Math.random や TABLES を差し替えても、結果は変わらない）
  const Math = Object.freeze(Object.getOwnPropertyNames(G.Math).reduce((o, k) => (o[k] = G.Math[k], o), {}));
  const NOW = Date.now, U32 = Uint32Array, CR = G.crypto && G.crypto.getRandomValues ? G.crypto.getRandomValues.bind(G.crypto) : null, TB = G.TABLES;
  const seed = () => { try { if (CR) return CR(new U32(1))[0]; } catch (e) { } return (NOW() ^ Math.floor(Math.random() * 4294967296)) >>> 0; };
  const ABIL =[["face", "専門力"], ["height", "人脈"], ["money", "貯蓄"], ["talk", "発信力"], ["muscle", "健康"], ["chin", "影響力"]];
  const CH = 5;                                   // 影響力の番号（社会人になってから伸びる）
  const YEARS = ["学生 1年目", "学生 2年目", "学生 3年目", "学生 4年目", ...Array.from({ length: 11 }, (_, i) => (22 + i) + "歳")];
  const SCHOOL = 4, N = YEARS.length;             // 学生4回＋20〜30歳の11回
  const GRADES = [[90, "S", "#ff5ec8"], [80, "A", "#d94ae0"], [70, "B", "#ff4d3d"], [60, "C", "#ff9320"], [50, "D", "#e8c21a"], [40, "E", "#46c455"], [20, "F", "#4aaef0"], [0, "G", "#9aa0b5"]];
  const BASE = [10, 42, 28, 13, 5, 1.7, 0.3], LO = [0, 1, 3, 5, 7, 10, 15], HI = [0, 2, 4, 6, 9, 13, 20];
  const TAL_P = [.25, .30, .25, .13, .05, .02], TAL_M = [.80, .91, 1, 1.10, 1.22, 1.36];
  const STAGE = i => i < SCHOOL ? 1.12 : .90;
  const RUSH_P = .10, RUSH_KEEP = .60, RUSH_MAX = 4, FREEZE_P = .001;
  const COHORT = 660000;

  // 結末。f は能力との関係（標準化した値に掛ける重み）。o=全体の強さへの重み。share は%
  const ENDS = [
    // UR —— 万里挑一
    { id: "vp",        name: "最年少で上場企業の役員に", title: "伝説の出世頭",     share: .4,  group: "top",    tier: "ur",  o: 1.1, f: { face: .7, talk: .6, money: .5, height: .4 } },
    { id: "ipo",       name: "起業して株式上場",         title: "一夜にして億万長者", share: .5, group: "top",    tier: "ur",  o: 1.0, f: { money: 1.2, talk: .6, face: .4 } },
    // SSR —— 少数精鋭
    { id: "director",  name: "大企業の部長に昇進",       title: "会議室の主役",     share: .8,  group: "top",    tier: "ssr", o: .9,  f: { face: .6, talk: .7, money: .4 } },
    { id: "jump",      name: "ヘッドハントで年収倍増",   title: "引き抜かれた男",   share: 1.0, group: "top",    tier: "ssr", o: .8,  f: { face: 1.0, money: .7 } },
    { id: "overseas",  name: "海外拠点の責任者に",       title: "世界をまたぐ男",   share: .9,  group: "top",    tier: "ssr", o: .8,  f: { talk: 1.0, face: .6 } },
    { id: "expert",    name: "社内で一目置かれる専門家", title: "技術の生き字引",   share: 1.2, group: "top",    tier: "ssr", o: .7,  f: { face: 1.2 } },
    { id: "sidehustle",name: "副業が本業を超えた",       title: "二足のわらじの達人", share: 1.0, group: "top",  tier: "ssr", o: .6,  f: { money: .8, talk: .6 } },
    { id: "influencer",name: "社外でも名前が知られた",   title: "業界の有名人",     share: .8,  group: "top",    tier: "ssr", o: .6,  f: { talk: 1.1, face: .5 } },
    { id: "pm",        name: "新規事業の責任者に",       title: "0から1を作る男",   share: 1.5, group: "mid",    tier: "sr",  o: .6,  f: { face: .7, talk: .6, money: .3 } },
    // SR —— 順調
    { id: "manager",   name: "チームリーダーに",         title: "頼れる兄貴分",     share: 5,   group: "mid",    tier: "r",   o: .3,  f: { talk: .5, face: .3 } },
    { id: "senior",    name: "ベテラン社員として安定",   title: "頼れる古参",       share: 8,   group: "mid",    tier: "r",   o: .2,  f: { face: .4, muscle: .3 } },
    { id: "si",        name: "フリーランスとして独立",   title: "自分の看板で食う", share: 6,   group: "mid",    tier: "r",   o: .25, f: { face: .5, money: .4 } },
    { id: "cafe",      name: "小さな店を開いた",         title: "店主の朝は早い",   share: 7,   group: "mid",    tier: "r",   o: .2,  f: { money: .5, talk: .4 } },
    { id: "steady",    name: "平社員だが穏やかな毎日",   title: "平凡こそ至福",     share: 14,  group: "mid",    tier: "r",   o: 0,   f: { muscle: .4 } },
    // N —— 落ちこぼれ
    { id: "stuck",     name: "10年目で後輩の下に",       title: "出世コース脱落",   share: 10,  group: "low",    tier: "n",   o: -.3, f: { face: -.5 } },
    { id: "quietquit", name: "静かに辞めていった",       title: "退職届の朝",       share: 8,   group: "low",    tier: "n",   o: -.4, f: { talk: -.4 } },
    { id: "burnt",     name: "心をすり減らした",         title: "燃え尽きた男",     share: 6,   group: "low",    tier: "n",   o: -.5, f: { muscle: -.6 } },
    { id: "debt",      name: "投資で失敗して借金",       title: "口座残高ゼロ",     share: 4,   group: "low",    tier: "n",   o: -.5, f: { money: -.6 } },
    { id: "inflated",  name: "経歴を盛りすぎて露呈",     title: "信用を失った男",   share: 3,   group: "low",    tier: "n",   o: -.4, f: { talk: -.3, face: -.5 } },
    { id: "himo",      name: "実家に戻って働かない",     title: "居間にいる男",     share: 5,   group: "low",    tier: "n",   o: -.6, f: { money: -.9, muscle: -.4 } },
    // X —— 反面
    { id: "fired",     name: "横領で懲戒解雇",           title: "人事課の書類",     share: .6,  group: "jam",    tier: "x",   o: -.3, f: { money: .5, face: -.6 } },
    { id: "info",      name: "顧客情報の持ち出しがバレ", title: "セキュリティ違反", share: .5,  group: "jam",    tier: "x",   o: -.3, f: { face: -.4 } },
    { id: "harass",    name: "パワハラで訴えられた",     title: "被告席の男",       share: .4,  group: "jam",    tier: "x",   o: -.3, f: { talk: -.6 } },
  ];
  // 分かれ道。at=その回を回す前。mul=能力の伸び, add=その場の増減
  const FORKS = [
    { at: 4, age: "22歳", q: "就職する？ 進学する？", a: { key: "grad", name: "大学院へ", note: "専門力が伸びやすい", mul: { face: 1.3, talk: 1.1 }, add: { money: -5 } }, b: { key: "job", name: "就職する", note: "貯蓄が伸びやすい", mul: { money: 1.5, muscle: 1.1 } } },
    { at: 6, age: "24歳", q: "社内勉強会に参加する？", a: { key: "study", name: "参加する", note: "人脈と発信力が上がる", add: { money: -3, talk: 6, height: 4 }, rush: .25 }, b: { key: "save", name: "残業して貯める", note: "貯蓄 +8", add: { money: 8 } } },
    { at: 8, age: "26歳", q: "まとまったお金、どう使う？", a: { key: "cert", name: "資格取得に投資", note: "専門力 +14　貯蓄 -12", add: { face: 14, money: -12 } }, b: { key: "gym", name: "健康に投資", note: "健康 +14　貯蓄 -6", add: { muscle: 14, money: -6 } } },
    { at: 10, age: "28歳", q: "転職の誘いが来た", a: { key: "stay", name: "今の会社に残る", note: "このまま昇進しやすい" }, b: { key: "move", name: "転職する", note: "一発逆転を狙う" }, needGf: true },
  ];
  // 26歳の時の彼女。ランクは「結末の出にくさ」で決める。w=出やすさ
  const GFS = [["star", "S", .4], ["unicorn", "S", .4], ["bigco", "A", 2.6], ["midco", "B", 6], ["agency", "B", 6], ["startup", "C", 17], ["vendor", "D", 18], ["peer", "D", 14], ["local", "E", 22]], GRANK = ["S", "A", "B", "C", "D", "E"], KEEP_P = .42;
  // 途中経過の大会。at=その回を回したあと。勝ち上がり6段
  const ROUND = ["1回戦", "2回戦", "3回戦", "準々決勝", "準決勝", "決勝"];
  const CUPS = G.CUPS;

  function createRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const rnd = (L, a, b) => a + Math.floor(L.rng() * (b - a + 1));
  const pickW = (L, w) => { let s = 0; for (const x of w) s += x; let u = L.rng() * s; for (let i = 0; i < w.length; i++) { u -= w[i]; if (u < 0) return i; } return w.length - 1; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gradeOf = v => GRADES.find(g => v >= g[0]);
  const cm = v => Math.round(155 + v * .36);      // 旧：身高换算，已成职场版不再使用（保留给旧存档）
  const yen = v => v < 10 ? 80 + v * 12 : Math.round((200 + Math.pow(v / 100, 2.2) * 2800) / 10) * 10;   // 年収(万円)
  const inflv = v => Math.round(v * 10 + 200);    // 影響力の見せ方（社内スコア風）

  const gauss = L => Math.sqrt(-2 * Math.log(1 - L.rng())) * Math.cos(2 * Math.PI * L.rng()), sigm = x => 1 / (1 + Math.exp(-x));
  function poisson(L, m) { if (m > 25) return Math.max(0, Math.round(m + Math.sqrt(m) * gauss(L))); const e = Math.exp(-m); let k = 0, p = 1; do { k++; p *= L.rng(); } while (p > e); return k - 1; }
  // キャリア力（0〜100）。社会人1年あたりの案件数と収入（万円）
  const charm = L => (L.vals[0] * 1.0 + L.vals[3] * 1.2 + L.vals[1] * .4 + L.vals[4] * .4 + L.vals[5] * .4 + L.vals[2] * .4) / 3.8;
  function yearBodies(L) { const m = charm(L) + (14 - L.year) * 2; return Math.min(9, poisson(L, .55 * Math.exp((m - 47) / 9) * L.luck * (L.rush ? 1.8 : 1))); }
  function yearEarn(L) { const st = L.forks["18歳"] === "univ" && L.year < 6; return Math.round(yen(L.vals[2]) * (st ? .3 : 1) * (.9 + L.rng() * .2) / 10) * 10; }
  // 伸びている能力の大会ほど出やすい（avoid＝最近出たものは出にくい）。only＝確認用
  function pickCup(L, g) {
    const z = L.vals.map((v, i) => (v - g.m[i]) / g.s[i]), n = g.at < SCHOOL ? 5 : 6, av = z.slice(0, n).reduce((a, b) => a + b, 0) / n, avoid = L.avoid || [];
    const c = L.onlyCup && g.list.find(c => c.id === L.onlyCup) || g.list[pickW(L, g.list.map(c => Math.exp(1.5 * (c.k.reduce((a, i) => a + z[i], 0) / c.k.length - av)) * (avoid.includes(c.id) ? .12 : 1)))];
    return { c, t: c.k.reduce((a, i) => a + z[i], 0) / c.k.length * (c.k.length > 1 ? 1.2 : 1) };
  }
  function runCup(L, g) {
    const { c, t } = pickCup(L, g), pen = 0;
    const th = t * .95 + pen + gauss(L) * .5, out = []; let i = 0;
    for (; i < 6; i++) { const w = L.rng() < sigm(th - g.o0 - g.step * i); out.push(w); if (!w) break; }
    const win = i === 6, add = c.pay === "girl" ? (win ? 1 : 0) : c.pay === "girls" ? i : 0, money = c.pay === "money" ? i * c.yen : 0; L.bodies += add; L.earn += money;
    return L.cups[g.at] = { ...c, age: g.age, jh: g.at < SCHOOL, out, wins: i, win, label: win ? c.win : c.lose[i], add, money };
  }
  // 最終的な実績数（案件・受賞・リリース数）を能力から推定
  function finalBodies(L, e) { const n = { steady: 3, stuck: 2, quietquit: 1, burnt: 1, himo: 0 }[e.id]; return L.bodies + (n == null ? 1 : n); }

  function newLife(o = {}) {
    const L = { rng: o.rng || createRng(seed()) };
    L.good = rnd(L, 0, 5); L.bad = (L.good + rnd(L, 1, 5)) % 6;
    L.vals = ABIL.map((_, i) => i === CH ? 0 : rnd(L, 3, 8));
    L.talent = pickW(L, TAL_P); L.year = 0; L.rush = 0; L.rushBoost = 0; L.mul = {}; L.forks = {}; L.lamps = []; L.rushYears = [];
    L.freezeYear = L.rng() < FREEZE_P ? rnd(L, SCHOOL, N - 1) : -1;
    L.counts = { gold: 0, rainbow: 0, rush: 0, revive: 0, freeze: 0, bloom: 0 }; L.gf = null; L.gfId = null; L.peakRush = 0; L.bodies = 0; L.earn = 0; L.logs = []; L.cups = {}; L.cupNow = null; L.luck = Math.exp(gauss(L) * .55);
    return L;
  }
  const open = L => L.year >= SCHOOL ? 6 : 5;
  const total = L => Math.round(L.vals.reduce((a, b) => a + b, 0));

  function unlockChin(L) { L.vals[CH] = rnd(L, 8, 30); return L.vals[CH]; }   // 社会人1年目で影響力が解禁

  function roll(L, force) {
    const y = L.year, adult = y >= SCHOOL, freeze = adult && (force === "freeze" || y === L.freezeYear); let rush = null;
    if (freeze || L.freezeHit) { L.rush = 0; L.rushBoost = 0; }
    else if (adult) {
      if (L.rush > 0) { if (L.rush < RUSH_MAX && L.rng() < RUSH_KEEP) { L.rush++; rush = "keep"; } else { L.rush = 0; rush = "end"; } }
      if (!L.rush && rush !== "end" && (force === "rush" || L.rng() < RUSH_P + L.rushBoost)) { L.rush = 1; rush = "in"; }
      L.rushBoost = 0; L.peakRush = Math.max(L.peakRush, L.rush);
    }
    const n = open(L), m = TAL_M[L.talent] * STAGE(y) * (L.rush ? 1.6 : 1);
    let tiers = Array.from({ length: n }, (_, i) => {
      const v = L.vals[i], k = ABIL[i][0], mm = m * (i === L.good ? 1.25 : i === L.bad ? .8 : 1) * (L.mul[k] || 1) * (v >= 85 ? .6 : v >= 70 ? .8 : 1);
      return pickW(L, BASE.map((w, j) => w * Math.pow(mm, j)));
    });
    if (typeof force === "number") { const j = rnd(L, 0, n - 1); tiers = tiers.map((t, i) => i === j ? force : Math.min(t, Math.max(1, force - 1))); }
    if (force === "bloom") tiers = tiers.map(t => Math.max(t, 4));
    if (freeze) tiers = tiers.map(() => 6);
    let revive = -1;
    if (force === "revive") { revive = rnd(L, 0, n - 1); tiers[revive] = 6; } else if (!freeze && L.rng() < .33) revive = tiers.indexOf(6);
    const gains = tiers.map((t, i) => clamp(freeze ? 15 : rnd(L, LO[t], HI[t]), 0, 100 - L.vals[i]));
    const shown = tiers.map((t, i) => i === revive ? 0 : t), best = Math.max(...tiers), bestShown = Math.max(...shown);
    const r = L.rng(); let yokoku = 0;
    if (bestShown === 6) yokoku = 6; else if (bestShown === 5) yokoku = r < .75 ? 5 : r < .88 ? 4 : 0; else if (bestShown === 4) yokoku = r < .5 ? 4 : r < .7 ? 3 : 0; else if (bestShown === 3) yokoku = r < .3 ? 3 : r < .45 ? 2 : 0; else yokoku = r < .04 ? 4 : r < .12 ? 2 : 0;
    const cut = yokoku === 6 || (yokoku === 5 && L.rng() < .65) || (yokoku === 4 && L.rng() < .35);
    return { tiers, gains, shown, revive, rush, freeze, best, yokoku, cut, n };
  }
  function apply(L, o) { for (let i = 0; i < o.n; i++) L.vals[i] = clamp(L.vals[i] + o.gains[i], 0, 100); }
  function endYear(L, o) {
    const y = L.year, c = L.counts; L.lamps[y] = o.best; L.rushYears[y] = L.rush > 0;
    for (const t of o.tiers) { if (t === 5) c.gold++; if (t === 6) c.rainbow++; }
    if (o.rush === "in") c.rush++; if (o.revive >= 0) c.revive++; if (o.freeze) { c.freeze++; L.freezeHit = true; } if (!o.freeze && o.tiers.every(t => t >= 4)) c.bloom++;
    if (y >= SCHOOL) { const b = yearBodies(L), m = yearEarn(L); L.bodies += b; L.earn += m; L.logs[y] = [b, m]; }
    L.year++;
    const cp = CUPS.find(c => c.at === L.year); L.cupNow = cp ? runCup(L, cp) : null;
  }
  function pickGf(L, z) { const k = (z - GFMID) / 13; return GFS[pickW(L, GFS.map(([, r, w]) => w * Math.exp(k * (4 - GRANK.indexOf(r)) * .55)))]; }
  // 分かれ道が来るか。26歳は「彼女がいる人」だけ（彼女がいるかはここで決まる）
  function forkAt(L) {
    const f = FORKS.find(f => f.at === L.year && !(f.age in L.forks)); if (!f || (f.needGf && L.freezeHit)) return null;
    if (f.needGf) { const z = (L.vals[0] + L.vals[3] * 1.2 + L.vals[1] * .5 + L.vals[2] * .3) / 3; L.gf = L.rng() < 1 / (1 + Math.exp(-(z - GFMID) / 5)); if (L.forceGf) L.gf = true; if (!L.gf) { L.forks[f.age] = null; return null; } const g = pickGf(L, z); L.gfId = g[0]; L.gfRank = g[1]; }
    return f;
  }
  const GFMID = 38;
  function choose(L, f, side) {
    const c = f[side]; L.forks[f.age] = c.key;
    for (const k in c.mul || {}) L.mul[k] = (L.mul[k] || 1) * c.mul[k];
    ABIL.forEach(([k], i) => { if (c.add && c.add[k]) L.vals[i] = clamp(L.vals[i] + c.add[k], 0, 100); });
    if (c.rush) L.rushBoost = c.rush;
  }

  /* ---- 結末 ---- */
  function feats(L, T) { const z = L.vals.map((v, i) => (v - T.mean[i]) / T.sd[i]); let s = 0; for (const x of z) s += x; return { z, o: (s / 6) / T.osd }; }
  function logits(L, T) {
    const { z, o } = feats(L, T), idx = { face: 0, height: 1, money: 2, talk: 3, muscle: 4, chin: 5 };
    return ENDS.map((e, k) => {
      if ((e.id === "stuck" || e.id === "quietquit") && L.earn > 8000 && L.vals[0] > 70) return -Infinity;   // 実績十分なら落ちこぼれにならない
      let x = e.o * o * 1.2 + (T.b ? T.b[k] : Math.log(e.share)); for (const n in e.f) x += e.f[n] * z[idx[n]] * .8;
      if (L.forks["28歳"] === "stay") x += (e.group === "mid" || e.id === "manager") ? .6 : 0;
      if (L.forks["28歳"] === "move") x += e.tier === "ssr" || e.tier === "ur" ? .9 : (e.group === "low" ? .4 : -.3);
      return x;
    });
  }
  function probs(L, T) { const g = logits(L, T), m = Math.max(...g); let s = 0; const p = g.map(x => { const v = Math.exp(x - m); s += v; return v; }); return p.map(v => v / s); }
  function ending(L, T = TB || G.TABLES) {
    if (L.freezeHit) return ENDS[0];
    return ENDS[pickW(L, probs(L, T))];
  }
  // 同世代66万人の中の順位（キャリア指数＝能力の合計）
  function rank(L, T = TB || G.TABLES) {                                                // その年の終わりの全員と比べる（q=年ごとの合計の分位点）
    const q = T.q[clamp(L.year, 1, N) - 1], P = T.qp, t = L.vals.reduce((a, b) => a + b, 0) + L.good / 10; let i = 0; while (i < q.length && q[i] <= t) i++;
    let p; if (i === 0) p = 0; else if (i >= q.length) p = 1; else { const a = q[i - 1], b = q[i]; p = P[i - 1] + (P[i] - P[i - 1]) * (b > a ? (t - a) / (b - a) : 1); }
    return clamp(Math.round((1 - p) * COHORT) + 1, 1, COHORT);
  }

  G.Engine = { ABIL, CH, YEARS, SCHOOL, N, GRADES, ENDS, FORKS, CUPS, ROUND, GRANK, finalBodies, charm, COHORT, FREEZE_P, createRng, newLife, open, total, unlockChin, roll, apply, endYear, forkAt, choose, probs, ending, rank, gradeOf, cm, yen, inflv };
})(typeof window !== "undefined" ? window : globalThis);
