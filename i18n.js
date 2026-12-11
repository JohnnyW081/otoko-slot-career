// 言語の切り替え（日本語・简体中文・繁體中文・English）。訳は lang.js（window.I18N）
// 選び方：?lang=en など → 前に選んだ言語 → ブラウザの言語。日本語のときは何も変えない
(function (G) {
  const LANGS = [["zh-CN", "简体中文"], ["zh-TW", "繁體中文"], ["ja", "日本語"], ["en", "English"]], CODES = LANGS.map(l => l[0]);
  let q = null, saved = null;
  try { q = new URLSearchParams(location.search).get("lang"); } catch (e) { }
  try { saved = JSON.parse(localStorage.getItem("otoko_lang")); } catch (e) { }
  /* 默认简体中文：简体用 zh-CN，繁体用 zh-TW，其它语言按浏览器首选项 */
  const guess = () => {
    for (const l of (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "zh-CN"])) {
      const s = String(l).toLowerCase();
      if (s.startsWith("ja")) return "ja";
      if (s.startsWith("zh-hant") || s.startsWith("zh-tw") || s.startsWith("zh-hk") || s.startsWith("zh-mo")) return "zh-TW";
      if (s.startsWith("zh")) return "zh-CN";
      if (s.startsWith("en")) return "en";
    }
    return "zh-CN";
  };
  const lang = CODES.includes(q) ? q : CODES.includes(saved) ? saved : guess();
  const PACK = (G.I18N || {})[lang] || {}, DICT = PACK.t || {}, miss = new Set();
  const T = (s, ...a) => {
    let r = s;
    if (lang !== "ja") { if (Object.prototype.hasOwnProperty.call(DICT, s)) r = DICT[s]; else miss.add(s); }
    return a.length ? r.replace(/\{(\d)\}/g, (_, i) => a[i]) : r;
  };

  /* ---- お金・名前・文字の幅 ---- */
  const fmt = n => Number(n).toLocaleString("ja-JP"), one = x => x.toFixed(1).replace(/\.0$/, "");
  const MONEY = {   // v は「万円」の数
    ja: v => v >= 10000 ? one(v / 10000) + "億円" : fmt(v) + "万円",
    "zh-CN": v => v >= 10000 ? one(v / 10000) + "亿日元" : fmt(v) + "万日元",
    "zh-TW": v => v >= 10000 ? one(v / 10000) + "億日圓" : fmt(v) + "萬日圓",
    en: v => "¥" + (v >= 10000 ? fmt(Math.round(v / 100)) + "M" : v >= 100 ? one(v / 100) + "M" : fmt(v * 10) + "K"),
  };
  const SHORT = { ja: v => fmt(v) + "万", "zh-CN": v => fmt(v) + "万", "zh-TW": v => fmt(v) + "萬", en: MONEY.en };
  const NAMES = {
    ja: [["佐藤", "鈴木", "高橋", "田中", "伊藤", "山本", "中村", "小林"], ["太郎", "翔太", "大輝", "健一", "悠斗", "拓也", "蓮", "直樹"]],
    "zh-CN": [["王", "李", "张", "刘", "陈", "杨", "黄", "赵"], ["伟", "强", "磊", "洋", "浩", "鑫", "晨", "昊"]],
    "zh-TW": [["陳", "林", "黃", "張", "李", "王", "吳", "劉"], ["志明", "家豪", "冠宇", "俊傑", "建宏", "承恩", "宇翔", "柏翰"]],
    en: [[""], ["James", "Mike", "Ryan", "Kevin", "Jake", "Chris", "Tom", "Alex", "Daniel", "Eric"]],
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const vlen = s => [...String(s)].reduce((a, c) => a + (c.codePointAt(0) < 0x2e80 ? .56 : 1), 0);   // 英字は日本語の約半分の幅
  const FONT = {
    ja: { jp: "'Noto Sans JP','Hiragino Sans',sans-serif", lux: "'Shippori Mincho B1','Hiragino Mincho ProN',serif" },
    "zh-CN": { jp: "'Noto Sans SC','Noto Sans JP','PingFang SC',sans-serif", lux: "'Noto Serif SC','Shippori Mincho B1',serif", css: "Noto+Sans+SC:wght@500;700;900&family=Noto+Serif+SC:wght@700;900", root: `--jp:"Noto Sans SC","Noto Sans JP";--dg:"Noto Sans SC";--dgw:900;--lux:"Noto Serif SC","Shippori Mincho B1",serif` },
    "zh-TW": { jp: "'Noto Sans TC','Noto Sans JP','PingFang TC',sans-serif", lux: "'Noto Serif TC','Shippori Mincho B1',serif", css: "Noto+Sans+TC:wght@500;700;900&family=Noto+Serif+TC:wght@700;900", root: `--jp:"Noto Sans TC","Noto Sans JP";--dg:"Noto Sans TC";--dgw:900;--lux:"Noto Serif TC","Shippori Mincho B1",serif` },
    en: { jp: "'Noto Sans JP','Hiragino Sans',sans-serif", lux: "'Shippori Mincho B1','Hiragino Mincho ProN',serif" },
  }[lang];

  /* ---- 字の入った絵（ロゴ・大当たりの文字）。訳した絵が無い物は、日本語の絵を出さずに文字で出す ---- */
  const LOC = ["logo", "w_freeze", "w_fukkatsu", "w_kakusei", "w_kakutei", "w_rush"], SUF = { "zh-CN": "cn", "zh-TW": "tw", en: "en" }[lang], HAVE = new Set(PACK.imgs || []);
  const hasImg = k => lang === "ja" || !LOC.includes(k) || HAVE.has(k);
  const img = p => { const m = /^ui\/([a-z_]+)\.webp$/.exec(p); return m && SUF && LOC.includes(m[1]) && HAVE.has(m[1]) ? `ui/${m[1]}_${SUF}.webp` : p; };

  G.LZ = { lang, T, miss, fmt, money: MONEY[lang], short: SHORT[lang], vlen, font: FONT, nameMax: lang === "en" ? 12 : 8, img, hasImg, name: () => { const [s, g] = NAMES[lang]; return pick(s) + pick(g); } };
  G.T = T;
  if (lang === "ja") return;

  /* ---- ゲームの中の文章（表示だけに使う所）を訳す。分かれ道の年（f.age）は計算の鍵なので変えない ---- */
  const E = G.Engine, D = G.DATA;
  E.ABIL.forEach(a => { a[1] = T(a[1]); });
  E.YEARS.forEach((y, i) => { E.YEARS[i] = T(y); });
  E.ROUND.forEach((y, i) => { E.ROUND[i] = T(y); });
  E.ENDS.forEach(e => { e.name = T(e.name); e.title = T(e.title); });
  E.FORKS.forEach(f => { f.q = T(f.q); for (const s of ["a", "b"]) { f[s].name = T(f[s].name); f[s].note = T(f[s].note); } });
  const done = new Set();   // 1回戦敗退〜準優勝の並びは、全部の大会で同じ配列を使っている
  const arr = a => { if (!a || done.has(a)) return; done.add(a); a.forEach((x, i) => { a[i] = T(x); }); };
  E.CUPS.forEach(g => { g.age = T(g.age); g.list.forEach(c => { c.title = T(c.title); if (c.sub) c.sub = T(c.sub); c.win = T(c.win); arr(c.rows); arr(c.lose); }); });
  Object.values(D.girls).forEach(g => { g.name = T(g.name); g.say = T(g.say); });
  for (const k in D.cutSay) D.cutSay[k] = D.cutSay[k].map(s => T(s));
  for (const k in D.uranai) D.uranai[k] = T(D.uranai[k]);
  for (const k in D.gfLabel) D.gfLabel[k] = T(D.gfLabel[k]);
  D.bodyName.forEach(b => { b[1] = T(b[1]); });
  for (const k in D.lose) D.lose[k][1] = T(D.lose[k][1]);

  /* ---- 字の形（中国語・韓国語の字が入った書体を足す） ---- */
  if (FONT.css) {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = `https://fonts.googleapis.com/css2?family=${FONT.css}&display=swap`; document.head.appendChild(l);
    const s = document.createElement("style"); s.textContent = `:root{${FONT.root}}`; document.head.appendChild(s);
  }
  document.documentElement.lang = lang;
})(window);

/* ---- 画面の文字を訳す・言語のボタン（日本語でもボタンは出す） ---- */
(function (G) {
  const { lang, T } = G.LZ, JA = /[ぁ-んァ-ヶ一-龠]/;
  if (lang !== "ja") {
    document.title = T(document.title);
    const HTML = ["#scrGate .gate-box p", ".tt-sub", ".cta-pts i", "#ctaOk .ok-btm em", "#ctaOk .ok-btm i"];
    HTML.forEach(s => document.querySelectorAll(s).forEach(el => { el.innerHTML = T(el.innerHTML.trim()); }));
    const root = document.getElementById("phone"), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), ns = [];
    while (w.nextNode()) ns.push(w.currentNode);
    ns.forEach(n => { const s = n.nodeValue.trim(); if (s && JA.test(s) && !n.parentElement.closest(HTML.join(","))) n.nodeValue = n.nodeValue.replace(s, T(s)); });
    root.querySelectorAll("[placeholder],[alt],[aria-label]").forEach(el => ["placeholder", "alt", "aria-label"].forEach(a => { const v = el.getAttribute(a); if (v && JA.test(v)) el.setAttribute(a, T(v)); }));
    root.querySelectorAll('img[src="ui/logo.webp"]').forEach(el => { el.src = G.LZ.img("ui/logo.webp"); });
    const nm = document.getElementById("ttName"); if (nm) nm.maxLength = G.LZ.nameMax;
  }
  const LANGS = [["zh-CN", "简体中文"], ["zh-TW", "繁體中文"], ["ja", "日本語"], ["en", "English"]];
  const row = () => { const d = document.createElement("div"); d.className = "langs"; d.setAttribute("role", "group"); d.setAttribute("aria-label", "Language"); d.innerHTML = LANGS.map(([c, n]) => `<button type="button" data-lang="${c}" lang="${c}"${c === lang ? ' aria-pressed="true"' : ""}>${n}</button>`).join(""); return d; };
  const go = c => {
    if (c === lang) return;
    try { localStorage.setItem("otoko_lang", JSON.stringify(c)); } catch (e) { }
    const u = new URL(location.href); if (u.searchParams.has("lang")) { u.searchParams.set("lang", c); location.replace(u.href); } else location.reload();
  };
  [document.querySelector("#scrGate .gate-box"), document.getElementById("scrTitle")].forEach(h => { if (!h) return; const r = row(); h.appendChild(r); r.addEventListener("click", e => { const b = e.target.closest("button[data-lang]"); if (b) { e.stopPropagation(); go(b.dataset.lang); } }); });
})(window);
