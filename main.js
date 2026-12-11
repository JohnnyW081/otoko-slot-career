// 男の人生スロット：画面と演出
(function () {
  const E = Engine, D = DATA, $ = id => document.getElementById(id), Z = LZ, T = LZ.T, Sound = window.Sound, Fx = window.Fx;
  const phone = $("phone"), cab = $("cab"), fx = Fx.create($("fx"));
  const { RAINBOW, GOLDS, PINKS } = Fx;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
  const fmt = n => Number(n).toLocaleString("ja-JP");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const retrig = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  const at = el => { const a = el.getBoundingClientRect(), b = phone.getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 }; };
  const tapOn = el => new Promise(r => el.addEventListener("click", r, { once: true }));
  const mem = {}, store = { get(k, d) { try { const v = localStorage.getItem("otoko_" + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } }, set(k, v) { mem[k] = v; try { localStorage.setItem("otoko_" + k, JSON.stringify(v)); } catch { } } };
  const man = Z.money;
  const ASSET_V = "zhcn15";   // 素材更新时同步改这里（与 index.html / *.css 的 ?v= 保持一致）
  const A = p => { p = Z.img(p); if (window.__A && window.__A[p]) return window.__A[p]; return p + (p.includes("?") ? "&" : "?") + "v=" + ASSET_V; };
  const DEV = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  const DEMO = DEV ? new URLSearchParams(location.search) : new URLSearchParams();
  // ズル防止：公開先では、計算の部品をコンソールから触れないように隠し、Object などの土台を凍らせる（確認用の道具が使うので、手元では ?guard の時だけ隠す）
  if (!DEV || DEMO.has("guard")) ["Engine", "DATA", "TABLES", "CUPS", "LZ", "T", "I18N", "Fx", "Sound"].forEach(k => { try { delete window[k]; } catch (e) { } });
  [Object, Array, Function].forEach(c => { try { Object.freeze(c.prototype); } catch (e) { } });
  const ICON = ["face", "height", "money", "talk", "muscle", "chin"];
  const FIC = { grad: "talk", job: "money", study: "talk", save: "money", cert: "face", gym: "muscle", stay: "money", move: "crown" };
  const TIERC = ["", "", "#39aaff", "#27e07c", "#ff2e4d", "#ffc93c", "#ffffff"];
  let L = null, U = { busy: false, skip: false, force: null, name: "", end: null, png: null };

  const show = id => { document.querySelectorAll(".scr").forEach(s => s.classList.toggle("on", s.id === id)); };
  function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 1800); }
  const wait = (ms, hard) => sleep(U.skip && !hard ? Math.min(ms, 25) : ms);
  const setBg = k => { $("bg").classList.toggle("is-title", k === "title_bg"); $("bg").style.backgroundImage = `url(${A("ui/" + k + ".webp")})`; };

  /* ---- スロット画面 ---- */
  const LO = [0, 1, 3, 5, 7, 10, 15], HI = [0, 2, 4, 6, 9, 13, 20];
  const cell = (t, g, cls = "") => t >= 5 ? `<div class="cell t${t} ${cls}"><b><u>+${g}</u><s>+${g}</s></b></div>` : `<div class="cell t${t} ${cls}"><b>+${g}</b></div>`;
  const randCell = cls => { const w = [6, 30, 24, 14, 7, 3, 1]; let u = Math.random() * 85, t = 0; while ((u -= w[t]) > 0 && t < 6) t++; return cell(t, rnd(LO[t], HI[t]), cls); };
  const locked = i => i === E.CH && L.year < E.SCHOOL;
  function valText(i) { const v = L.vals[i], a = L.year >= E.SCHOOL; return i === 2 && a ? Z.short(E.yen(v)) : i === 5 ? E.inflv(v) : v; }
  function buildRail() { $("rail").innerHTML = E.YEARS.map((_, i) => (i === E.SCHOOL ? '<i class="lamp sep"></i>' : "") + `<i class="lamp" data-i="${i}"></i>`).join(""); }
  function paintRail(now = L.year) { document.querySelectorAll(".rail .lamp[data-i]").forEach(el => { const i = +el.dataset.i; el.className = "lamp" + (L.lamps[i] != null ? " t" + L.lamps[i] : "") + (i === now ? " now" : ""); }); }
  function buildReels() {
    $("reels").innerHTML = E.ABIL.map(([, n], i) => `<div class="reel${i === L.good ? " good" : ""}" data-i="${i}"><div class="rhead"><img src="${A("ui/ic_" + (locked(i) ? "lock" : ICON[i]) + ".webp")}" alt=""><span class="rname">${locked(i) ? "？？？" : n}</span><b class="grade"></b><span class="val"></span></div><div class="win${locked(i) ? " locked" : ""}">${locked(i) ? `<img src="${A("ui/ic_lock.webp")}" alt="">` : `<div class="strip">${cell(0, "?", "mid").replace("+", "")}</div><i class="wfx"></i>`}</div><div class="gauge"><i></i></div></div>`).join("");
    E.ABIL.forEach((_, i) => paintPlate(i));
  }
  const reelEl = i => $("reels").children[i], winOf = i => reelEl(i).querySelector(".win");
  function paintPlate(i, anim) {
    const el = reelEl(i); if (locked(i)) return false;
    const v = L.vals[i], [, g, col] = E.gradeOf(v), ge = el.querySelector(".grade"), ch = ge.textContent && ge.textContent !== g;
    ge.textContent = g; ge.style.color = col; el.querySelector(".val").textContent = valText(i); const b = el.querySelector(".gauge i"); b.style.width = v + "%"; b.style.background = col; return anim && ch;
  }
  function marquee(t) { $("marquee").textContent = t; }
  function paintHud() {
    const y = Math.min(L.year, E.N - 1); $("yearMain").textContent = E.YEARS[y];
    $("yearSub").textContent = L.name + "　" + (y < E.SCHOOL ? T("学生") : L.freezeHit ? T("女優確定") : L.rush ? T("キャリアRUSH {0}年目", L.rush) : L.forks["22歳"] === "job" ? T("会社員") : y < 6 ? T("大学院生") : T("社会人")) + (L.year > E.SCHOOL ? T("　案件{0}件・収入{1}", fmt(L.bodies), man(L.earn)) : "");
    setBg(D.bg(y)); paintRail();
  }
  function paintTotal(a, b) { const t0 = performance.now(), el = $("totalNum"); (function st(n) { const k = Math.min(1, (n - t0) / 500); el.textContent = Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(st); })(t0); if (b > a) { const d = $("totalDelta"); d.textContent = "+" + (b - a); retrig(d, "show"); } }
  function paintRank() { const el = $("totalRank"), r = L.year ? E.rank(L) : null; el.innerHTML = r ? T("同い年の男<br>66万人中<b>{0}<small>位</small></b>", fmt(r)) : T("同い年の男<b>66<small>万人</small></b>"); }

  /* ---- 演出 ---- */
  function flash(c = "gold") { const f = $("ovFlash"); f.className = "ov-flash " + c; retrig(f, "go"); }
  function edge(c) { const e = $("ovEdge"); e.dataset.c = c; retrig(e, "go"); }
  function shake(k = "") { phone.classList.remove("shake", "shake-l", "shake-xl"); retrig(phone, "shake" + k); }
  function word(img, text, sub = "", long = false) { if (img && !Z.hasImg(img)) img = ""; const w = $("ovWord"), i = $("ovWordImg"); $("ovWordWi").hidden = !img; $("ovWordWi").style.display = img ? "" : "none"; if (img) { const u = A("ui/" + img + ".webp"); i.src = u; $("ovWordSh").style.setProperty("--m", `url(${u})`); } w.classList.toggle("long", !!long); $("ovWordText").textContent = img ? "" : text; $("ovWordSub").textContent = sub; retrig(w, "go"); }
  $("ovWord").addEventListener("animationend", e => { if (e.target.id === "ovWord") e.target.classList.remove("go"); });
  $("ovCut").addEventListener("animationend", e => { if (e.target.id === "ovCut") e.target.classList.remove("go"); });
  function cutIn(lv, who) {
    const c = $("ovCut"), adult = L.year >= E.SCHOOL; c.dataset.c = lv; c.classList.toggle("uranai", !adult);
    if (adult) { const g = who || pick(D.cuts), k = lv === 4 ? 1 : lv === 5 ? 2 : 3; $("cutImg").style.backgroundImage = `url(${A("media/cut_" + g + "_" + k + ".webp")})`; const ci = Math.floor(Math.random() * D.cutSay[lv].length); $("cutText").textContent = D.cutSay[lv][ci]; Sound.voice(`${g}_c${lv}${ci}`, 320); }
    else { $("cutImg").style.backgroundImage = `url(${A("ui/uranai.webp")})`; $("cutText").textContent = D.uranai[lv]; }
    $("cutText").style.fontSize = Math.min(10, 41 / Math.max(...$("cutText").textContent.split("\n").map(s => Z.vlen(s)))).toFixed(2) + "cqw";
    Sound.cut(lv); retrig(c, "go"); if (lv >= 5) shake();
  }
  function party(t) { if (t >= 6) { flash("rainbow"); fx.rain(RAINBOW, 140); shake("-l"); } else { flash("gold"); fx.rain(GOLDS, 80); shake(); } }
  // 光の爆発を、当たったマスの位置から出す
  function focusAt(c) { for (const id of ["ovFlash", "ovDim"]) { $(id).style.setProperty("--fx", c.x + "px"); $(id).style.setProperty("--fy", c.y + "px"); } }
  function burst(c, kind) { const b = $("ovBurst"), s = $("ovStreak"); for (const el of [b, s]) { el.style.setProperty("--bx", c.x + "px"); el.style.setProperty("--by", c.y + "px"); } b.className = "ov-burst " + kind; s.className = "ov-streak " + kind; retrig(b, "go"); retrig(s, "go"); }
  // 当たりの数字を手前に大きく出して、マスに収める
  function bigNum(c, t, g) { const n = $("ovNum"), w = phone.clientWidth, x = Math.max(w * .3, Math.min(w * .7, c.x)); n.className = "ov-num " + (t === 6 ? "rainbow" : "gold"); n.querySelector("u").textContent = n.querySelector("s").textContent = "+" + g; n.style.setProperty("--nx", x + "px"); n.style.setProperty("--ny", c.y + "px"); n.style.setProperty("--dx", (c.x - x) + "px"); retrig(n, "go"); }
  let auraT = 0; function aura(cls, ms) { const a = $("ovAura"); a.className = "ov-aura on " + cls; clearTimeout(auraT); auraT = setTimeout(() => a.classList.remove("on"), ms); }
  function spot(i, on) { document.querySelectorAll(".reel").forEach((r, k) => r.classList.toggle("hot", on && k === i)); phone.classList.toggle("focus", !!on); if (on) focusAt(at(winOf(i))); $("ovDim").classList.toggle("on", !!on); }
  function hit(c, t) {
    if (t === 3) fx.burst(c.x, c.y, { n: 12, colors: ["#27e07c", "#b9ffd9"], speed: 220, life: .5 });
    if (t === 4) { fx.burst(c.x, c.y, { n: 34, colors: ["#ff2e4d", "#ff9aa8", "#fff"], speed: 420 }); fx.ring(c.x, c.y, "#ff2e4d", 120, 8); shake(); }
    if (t === 5) { focusAt(c); burst(c, "gold"); flash("gold"); aura("goldy", 1500); fx.ring(c.x, c.y, "#fff3c0", 260, 5); setTimeout(() => fx.ring(c.x, c.y, "#ffc93c", 190, 3), 90); fx.burst(c.x, c.y, { n: 46, colors: GOLDS, kind: "spark", speed: 620, life: 1.1, size: 5, g: 160 }); fx.burst(c.x, c.y, { n: 54, colors: GOLDS, kind: "foil", speed: 460, life: 1.7, size: 3.4, g: 260 }); fx.burst(c.x, c.y, { n: 10, colors: ["#ffd98a"], kind: "bokeh", speed: 150, life: 1.6, size: 16, g: -30 }); shake(); }
    if (t === 6) { focusAt(c); burst(c, "rainbow"); flash("rainbow"); aura("", 3200); ["#ffffff", "#ff8ac8", "#8ad8ff", "#c9a0ff"].forEach((k, n) => setTimeout(() => fx.ring(c.x, c.y, k, 330 - n * 45, 6 - n), n * 85)); fx.burst(c.x, c.y, { n: 70, colors: RAINBOW.concat("#fff"), kind: "spark", speed: 780, life: 1.5, size: 6, g: 120 }); fx.burst(c.x, c.y, { n: 50, colors: RAINBOW, kind: "foil", speed: 560, life: 2, size: 3.6, g: 240 }); fx.burst(c.x, c.y, { n: 16, colors: RAINBOW, kind: "bokeh", speed: 190, life: 2.2, size: 20, g: -30 }); fx.rain(RAINBOW.concat("#fff"), 70, "foil"); shake("-l"); }
  }
  function startSpin(i) { const w = winOf(i); w.classList.remove("land", "slow", "reach6"); delete w.dataset.t; w.querySelector(".strip").className = "strip"; w.querySelector(".strip").innerHTML = Array.from({ length: 8 }, () => randCell()).join(""); w.classList.add("spinning"); }
  function stopReel(i, t, g, big) {
    const w = winOf(i); w.classList.remove("spinning", "slow", "reach6"); w.querySelector(".strip").className = "strip rest"; w.querySelector(".strip").innerHTML = randCell("ghost") + cell(t, g, "mid") + randCell("ghost"); w.dataset.t = t; retrig(w, "land");
    L.vals[i] = Math.min(100, L.vals[i] + g); const up = paintPlate(i, g > 0); if (!big) Sound.stop(t, i); if (up) setTimeout(() => Sound.grade(i), 130);
    hit(at(w), t); if (t >= 5 && !U.multi) bigNum(at(w), t, g);
  }
  async function reviveSeq(i, t, g) {
    const w = winOf(i); await sleep(500); spot(i, true); w.classList.add("dying"); Sound.yokoku(3); await sleep(650);
    Sound.cutoff(); retrig($("ovCrt"), "on"); await sleep(1350); $("ovCrt").classList.remove("on"); w.classList.remove("dying");
    flash("rainbow"); shake("-xl"); fx.rain(RAINBOW, 150); stopReel(i, t, g, true); Sound.kyuin("rush"); Sound.stop(t, i); await sleep(700); spot(i, false); word("w_fukkatsu", T("復活"), `${E.ABIL[i][1]} +${g}`); await sleep(1800);
  }
  // キャリアRUSH：幕が閉じる → 光の線 → 開くと虹色の世界
  let emT = 0; function emit(on) { clearInterval(emT); emT = 0; if (on) emT = setInterval(() => { if (document.hidden) return; const r = phone.getBoundingClientRect(); fx.rise(Math.random() * r.width, r.height + 20, Math.random() < .45 ? "heart" : Math.random() < .5 ? "bokeh" : "spark", pickA(PINKS.concat(RAINBOW))); }, 130); }
  const pickA = a => a[Math.floor(Math.random() * a.length)];
  function paintRush() { $("rushbar").innerHTML = "<em>RUSH</em>" + [1, 2, 3, 4].map(n => `<i class="${n <= L.rush ? "on" : ""}"></i>`).join("") + "<em>" + T("継続 60%") + "</em>"; }
  async function rushEnter() {
    marquee(""); Sound.cutoff(); retrig($("ovGate"), "go"); await sleep(620); Sound.drum(.5); await sleep(420);
    phone.classList.add("is-rush"); paintRush(); paintHud(); emit(true); Sound.rushIn(); setTimeout(() => Sound.bgm(true), 1700); shake("-l");
    const c = at(cab); focusAt(c); await sleep(120); burst(c, "rainbow"); aura("", 2600); word("w_rush", T("キャリアRUSH"), T("金と虹が出やすい"), true);
    fx.burst(c.x, c.y, { n: 80, colors: PINKS, kind: "heart", speed: 720, life: 2, size: 6, g: -10 }); fx.burst(c.x, c.y, { n: 60, colors: RAINBOW.concat("#fff"), kind: "spark", speed: 800, life: 1.6, size: 6, g: 40 }); fx.rain(PINKS.concat(RAINBOW), 60, "foil");
    await sleep(2100); $("ovGate").classList.remove("go"); marquee(T("キャリアRUSH　{0}年目", 1));
  }
  // フリーズ：止まる → 無音 → 鼓動 → 幕 → 舞台 → 女優降臨 → 6マスが順に虹 → 女優確定
  let ftLoaded = false; function loadFeathers() { if (ftLoaded) return; ftLoaded = true; fx.sprites(Array.from({ length: 8 }, (_, i) => { const m = new Image(); m.src = A(`ui/ft_${i}.webp`); return m; })); ["fz_curtain", "fz_stage", "fz_bg", "w_freeze", "w_kakutei"].forEach(k => { new Image().src = A(`ui/${k}.webp`); }); }
  let stT = 0; function star(on) { phone.classList.toggle("is-star", on); clearInterval(stT); stT = 0; if (on) { loadFeathers(); stT = setInterval(() => { if (!document.hidden && $("scrSlot").classList.contains("on")) { fx.feathers(1); const r = phone.getBoundingClientRect(); fx.rise(Math.random() * r.width, r.height + 10, Math.random() < .5 ? "bokeh" : "spark", pickA(GOLDS)); } }, 620); } }
  function popFlash() { const f = document.createElement("i"); f.className = "fz-pop"; f.style.left = 4 + Math.random() * 92 + "%"; f.style.top = 46 + Math.random() * 50 + "%"; $("ovFz").appendChild(f); Sound.shutter(); setTimeout(() => f.remove(), 520); }
  async function freezeSeq(o) {
    loadFeathers(); const z = $("ovFz"), strips = [...document.querySelectorAll(".win.spinning .strip")];
    await sleep(850);
    Sound.cutoff(); Sound.bgm(false); strips.forEach(s => s.style.animationPlayState = "paused"); phone.classList.add("fz-still"); marquee(""); await sleep(1500);   // 止まる・色が消える・無音
    z.className = "ov-fz on"; await sleep(1500);                                                                                                          // 真っ暗
    for (let k = 0; k < 2; k++) { Sound.heart(); retrig(z, k ? "b2" : "b1"); await sleep(k ? 1250 : 1050); }                                               // 鼓動
    $("fzCap").textContent = T("1000人に1人の、人生。"); z.classList.add("s2"); Sound.curtain(); await sleep(2500);                                             // 幕とスポットライト
    z.classList.add("s3"); Sound.grand(); await sleep(260); const c = { x: phone.clientWidth / 2, y: phone.clientHeight * .40 }; focusAt(c); flash("white"); // 幕が開く
    fx.feathers(34, true); fx.rain(GOLDS, 50, "foil"); for (let k = 0; k < 11; k++) setTimeout(popFlash, 250 + k * 190 + Math.random() * 120);
    await sleep(2100);
    const w = { x: c.x, y: phone.clientHeight * .5 }; focusAt(w); burst(w, "gold"); flash("gold"); Sound.kyuin("freeze"); Sound.boom(); shake("-l"); word("w_freeze", T("女優降臨"), T("女優との結婚が、決まった"), true); z.classList.add("s4");
    fx.burst(w.x, w.y, { n: 80, colors: GOLDS, kind: "spark", speed: 820, life: 1.8, size: 6, g: 60 }); fx.burst(w.x, w.y, { n: 60, colors: GOLDS, kind: "foil", speed: 620, life: 2.4, size: 3.6, g: 220 }); fx.feathers(16, true);
    await sleep(2700);
    z.classList.add("s5"); await sleep(620);                                                                                                               // 白く飛ばして台へ
    phone.classList.remove("fz-still"); strips.forEach(s => s.style.animationPlayState = ""); star(true); marquee(T("女優との結婚　確定")); $("yearSub").textContent = L.name + "　" + T("女優確定"); z.className = "ov-fz out"; await sleep(650); z.className = "ov-fz";
    U.multi = true; for (let i = 0; i < o.n; i++) { const p = at(winOf(i)); stopReelSoft(i, 6, o.gains[i]); Sound.cascade(i); fx.ring(p.x, p.y, "#fff", 150, 4); fx.burst(p.x, p.y, { n: 22, colors: RAINBOW.concat("#fff"), kind: "spark", speed: 420, life: 1.1, size: 4.5, g: 80 }); await sleep(190); } U.multi = false;
    await sleep(350); const q = at(cab); focusAt(q); burst(q, "rainbow"); setTimeout(() => burst(q, "gold"), 420); aura("goldy", 3600); Sound.rainbow(); shake("-l"); word("w_kakutei", T("女優確定"), T("全能力 +15"), true); fx.feathers(14, true); await sleep(2700); if (L.rush) Sound.bgm(true);
  }
  function stopReelSoft(i, t, g) { const w = winOf(i); w.classList.remove("spinning", "slow", "reach6"); w.querySelector(".strip").className = "strip rest"; w.querySelector(".strip").innerHTML = randCell("ghost") + cell(t, g, "mid") + randCell("ghost"); w.dataset.t = t; retrig(w, "land"); L.vals[i] = Math.min(100, L.vals[i] + g); paintPlate(i, true); }
  async function spinYear() {
    if (U.busy) { U.skip = true; return; } if (!L || L.year >= E.N) return;
    U.busy = true; U.skip = false; Sound.init(); Sound.press(); $("spinBtn").classList.add("busy");
    const f = U.force ?? U.see ?? null; U.force = null; if (U.see === "freeze" || U.see === "rush") U.see = null; const before = E.total(L), o = E.roll(L, f), y = L.year, lab = E.YEARS[y]; paintHud();
    delete cab.dataset.edge;
    if (o.rush === "in") { await rushEnter(); }
    else if (o.rush === "keep") { marquee(T("キャリアRUSH　{0}年目", L.rush)); paintRush(); const c = at(cab); focusAt(c); burst(c, "rainbow"); flash("pink"); aura("", 1600); word("", T("継続"), T("RUSH {0}年目", L.rush)); fx.burst(c.x, c.y, { n: 60, colors: PINKS, kind: "heart", speed: 520, life: 1.6, size: 5, g: -20 }); fx.burst(c.x, c.y, { n: 40, colors: RAINBOW, kind: "spark", speed: 640, life: 1.2, size: 5, g: 60 }); Sound.rushKeep(); paintHud(); await wait(1250, true); }
    else if (o.rush === "end") { phone.classList.add("drain"); Sound.bgm(false); Sound.rushEnd(); marquee(T("キャリアRUSHが終わった…")); await sleep(850); phone.classList.remove("is-rush"); emit(false); await sleep(250); phone.classList.remove("drain"); }
    else if (!L.rush) marquee(L.freezeHit ? T("{0}　女優確定", lab) : lab);
    for (let i = 0; i < o.n; i++) startSpin(i); Sound.spin();
    if (o.freeze) { await freezeSeq(o);
    } else {
      const lv = o.yokoku;
      if (lv) { Sound.yokoku(lv); if (lv <= 5) cab.dataset.edge = lv; if (lv >= 4) edge(lv); if (lv === 6) flash("rainbow"); if (o.cut) { cutIn(lv); await wait(1050, lv >= 5); } else await wait(lv >= 4 ? 520 : 260); }
      await wait(420);
      const SH = o.shown, order = [...Array(o.n).keys()].filter(i => SH[i] < 5).concat([...Array(o.n).keys()].filter(i => SH[i] >= 5));
      for (const i of order) {
        if (SH[i] >= 5) { spot(i, true); winOf(i).classList.add("slow"); if (SH[i] === 6) winOf(i).classList.add("reach6"); Sound.reach(); await wait(SH[i] === 6 ? 1500 : 1050, true); Sound.spinStop(); await sleep(SH[i] === 6 ? 240 : 130); }
        stopReel(i, SH[i], i === o.revive ? 0 : o.gains[i]);
        if (SH[i] === 6) { await sleep(950); spot(i, false); word("w_kakusei", T("覚醒"), `${E.ABIL[i][1]} +${o.gains[i]}`); await wait(1500, true); } else if (SH[i] === 5) { await wait(1050, true); spot(i, false); await wait(160, true); } else await wait(SH[i] === 4 ? 230 : 135);
      }
      Sound.spinStop();
      if (o.revive >= 0) await reviveSeq(o.revive, 6, o.gains[o.revive]);
      else if (o.tiers.every(t => t >= 4)) { word("", T("全開花"), T("全部のマスが大当たり")); party(6); await wait(1400, true); }
    }
    E.endYear(L, o); paintTotal(before, E.total(L)); paintRank(); await sleep(U.skip ? 150 : 420);
    await afterYear(); $("spinBtn").classList.remove("busy"); U.busy = false; U.skip = false;
  }
  async function afterYear() {
    if (L.year > E.SCHOOL) { const g = L.logs[L.year - 1]; marquee(T("{0}　案件+{1}件　収入+{2}", E.YEARS[L.year - 1], g[0], Z.short(g[1]))); paintHud(); }
    if (L.year >= E.N) { await sleep(400); return ending(); }
    if (L.cupNow) { const c = L.cupNow; L.cupNow = null; store.set("cups", [c.id, ...store.get("cups", []).filter(x => x !== c.id)].slice(0, 9)); await sleep(350); await cup(c); const g = L.logs[L.year - 1]; if (g && (c.add || c.money)) marquee(T("{0}　案件+{1}件　収入+{2}", E.YEARS[L.year - 1], g[0] + c.add, Z.short(g[1] + c.money))); }
    const f = E.forkAt(L); if (f) { await sleep(300); await fork(f); }
    if (L.year === E.SCHOOL && !L.vals[E.CH]) { await sleep(300); await unlock(); }
    buildIfNeeded(); paintRail(); show("scrSlot");
  }
  let built = -1; function buildIfNeeded() { const k = L.year >= E.SCHOOL ? 6 : 5; if (k !== built) { built = k; buildReels(); } }

  /* ---- 20歳の解放 ---- */
  async function unlock() {
    phone.classList.remove("is-rush"); emit(false); $("ulVal").textContent = ""; $("scrUnlock").classList.remove("open"); $("ulBtn").hidden = true; show("scrUnlock"); Sound.drum(1.2); await sleep(1100);
    $("scrUnlock").classList.add("open"); Sound.unlock(); flash("pink"); fx.rain(PINKS, 90, "heart"); shake("-l"); const v = E.unlockChin(L); await sleep(1200);
    $("ulVal").textContent = T("あなたの影響力 {0}（{1}）", E.inflv(v), E.gradeOf(v)[1]); $("ulBtn").hidden = false; await tapOn($("ulBtn")); Sound.press();
  }
  /* ---- 途中経過（1回戦〜決勝） ---- */
  async function cup(c) {
    phone.classList.remove("is-rush"); emit(false); Sound.bgm(false); spot(0, false);
    const jh = c.jh, gp = c.pay === "girls", duel = c.kind === "duel", lad = $("ladder"), res = $("cupRes"), tiles = $("cupTiles"), btn = $("cupBtn"); let fast = false; const w = ms => sleep(fast ? Math.min(ms, 50) : ms), speed = () => { fast = true; };
    const girl = c.girl ? pick(c.girl) : null, prize = gp ? D.prize.map(pick) : [];
    $("cupAge").textContent = c.age; $("cupTitle").textContent = c.title; $("cupSub").textContent = girl ? T("お相手：{0}", D.girls[girl].name) : c.sub; $("cupUse").innerHTML = T("勝負の能力") + "　" + c.k.map(i => { const [, g, col] = E.gradeOf(L.vals[i]); return `${E.ABIL[i][1]}<b style="color:${col}">${g}</b>`; }).join("　");
    lad.className = "ladder" + (gp ? " gp" : ""); lad.innerHTML = c.rows.map((r, i) => `<li><i>${E.ROUND[i]}</i>${gp ? `<u style="background-image:url(${pic(prize[i])});background-position:50% ${D.girls[prize[i]].py}%"></u>` : ""}<span>${gp ? `<small>${T(c.six ? "{0}を" : "{0}をかけて 対", D.girls[prize[i]].name)}</small>` : ""}${esc(r)}</span><em></em></li>`).join("");
    const face = $("scrCup").querySelector(".cup-h"); face.style.setProperty("--face", girl ? `url(${pic(girl)})` : gp ? "none" : `url(${A("ui/ic_" + ICON[c.k[0]] + ".webp")})`); face.style.setProperty("--py", girl ? D.girls[girl].py + "%" : "50%"); face.classList.toggle("has", !gp); face.classList.toggle("icon", !gp && !girl); $("cupTitle").style.fontSize = Math.min(4.4, (gp ? 38 : 25.6) / Z.vlen(c.title)).toFixed(2) + "cqh";
    res.className = "cup-res"; tiles.className = "cup-tiles"; btn.style.visibility = "hidden"; setBg(c.bg);
    const b0 = L.bodies - c.add, tile = (n, v, u, d = "") => `<div><small>${n}</small><p><b data-n="${v}">0</b>${u}</p><i>${d}</i></div>`, rankName = n => D.bodyName.find(x => n >= x[0])[1];
    tiles.innerHTML = jh ? tile(T("勝ち数"), c.wins, T("勝"), T(c.wins >= 5 ? "学校の伝説" : c.wins >= 3 ? "なかなか" : c.wins ? "ふつう" : "まだまだ")) + tile(T("キャリア指数"), E.total(L), "", T("66万人中 {0}位", fmt(E.rank(L)))) : tile(T("経手案件"), L.bodies, T("件"), (c.add ? T("今回 +{0}件　", c.add) : "") + rankName(L.bodies)) + (Z.lang !== "en" ? tile(T("稼いだお金"), L.earn, T("万円"), c.money ? T("今回 +{0}", man(c.money)) : T("キャリア指数 {0}位", fmt(E.rank(L)))) : tile(T("稼いだお金"), L.earn, "", c.money ? T("今回 +{0}", man(c.money)) : T("キャリア指数 {0}位", fmt(E.rank(L)))).replace("<b ", '<b data-m="1" '));
    show("scrCup"); $("scrCup").addEventListener("click", speed); Sound.drum(.6); await w(750);
    const rows = [...lad.children], good = T(duel ? "勝ち" : "成功"), bad = T(duel ? "敗退" : "失敗");
    for (let i = 0; i < c.out.length; i++) {
      const li = rows[i], last = i === 5; li.classList.add("now"); i >= 3 ? Sound.heart() : Sound.tap(); await w(i >= 4 ? 900 : i >= 2 ? 620 : 480); li.classList.remove("now");
      const q = at(li); if (c.out[i]) {
        li.classList.add("ok"); li.querySelector("em").textContent = good; Sound.stop(last ? 4 : Math.min(3, 1 + (i >> 1)), i); fx.burst(q.x, q.y, { n: 14 + i * 7, colors: i >= 3 ? GOLDS : PINKS, kind: i >= 3 ? "spark" : "heart", speed: 260 + i * 60, life: .9, size: 4.5, g: 60 }); if (i >= 3) fx.ring(q.x, q.y, "#ffe9a0", 120 + i * 24, 4); if (gp && i >= 3) shake(); await w(260 + i * 40);
      } else { li.classList.add("ng"); li.querySelector("em").textContent = bad; Sound.lose(); await w(520); }
    }
    rows.slice(c.out.length).forEach(li => li.classList.add("off"));
    $("cupKick").textContent = T(c.win ? (duel ? "6連勝" : "ぜんぶ成功") : duel ? "結果" : "ここまで"); $("cupLabel").textContent = c.label; res.classList.toggle("top", c.win); res.classList.add("on");
    if (c.win) { const q = at(res); focusAt(q); if (gp) { burst(q, "rainbow"); flash("rainbow"); aura("", 2600); Sound.rainbow(); fx.rain(RAINBOW.concat("#fff"), 90, "foil"); shake("-l"); } else { burst(q, "gold"); flash("gold"); aura("goldy", 1800); Sound.gold(); fx.rain(GOLDS, 60, "foil"); shake(); } if (girl) { await w(700); cutIn(5, girl); await w(1500); } }
    await w(350); tiles.classList.add("on"); tiles.querySelectorAll("b").forEach(b => { const n = +b.dataset.n, t0 = performance.now(), d = fast ? 120 : 800; (function st(t) { const k = Math.min(1, Math.max(0, t - t0) / d); b.textContent = (b.dataset.m ? man : fmt)(Math.round(n * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(st); })(t0); }); Sound.grade(0);
    await sleep(fast ? 300 : 900); $("scrCup").removeEventListener("click", speed); btn.style.visibility = ""; await tapOn(btn); Sound.press(); paintHud(); if (L.rush) { phone.classList.add("is-rush"); paintRush(); emit(true); Sound.bgm(true); }
  }
  /* ---- 分かれ道 ---- */
  async function fork(f) {
    $("fkAge").textContent = T(f.age); $("fkQ").textContent = f.q; const cs = [...document.querySelectorAll(".fcard")]; let sel = null;
    ["a", "b"].forEach((s, i) => { cs[i].className = "fcard"; cs[i].innerHTML = `<img src="${A("ui/ic_" + FIC[f[s].key] + ".webp")}" alt="">${esc(f[s].name)}<i>${esc(f[s].note)}</i>`; });
    const gf = f.needGf && L.gfId ? D.girls[L.gfId] : null, box = $("fkGf"); box.hidden = !gf; $("scrFork").classList.toggle("has-gf", !!gf);
    if (gf) { const col = (E.GRADES.find(g => g[1] === L.gfRank) || [, , "#fff"])[2]; $("gfPic").style.backgroundImage = `url(${pic(L.gfId)})`; $("gfPic").style.backgroundPosition = `50% ${gf.py}%`; $("gfName").textContent = D.gfLabel[L.gfId] || gf.name; $("gfRank").textContent = L.gfRank; box.style.setProperty("--rc", col); box.dataset.r = L.gfRank; $("gfScale").innerHTML = E.GRANK.map(r => `<li class="${r === L.gfRank ? "on" : ""}">${r}</li>`).join(""); cs[0].querySelector("i").innerHTML = T("約半分の確率で<br>この子と結ばれる"); cs[1].querySelector("i").innerHTML = T("CA以上の大物と<br>結婚しやすい"); }
    $("fkBtn").disabled = true; $("fkLabel").textContent = T("どちらかを選ぶ"); show("scrFork"); Sound.grade(0); flash("pink"); if (gf) { retrig(box, "go"); if ("SA".includes(L.gfRank)) setTimeout(() => { const q = at($("gfRank")); focusAt(q); burst(q, L.gfRank === "S" ? "rainbow" : "gold"); Sound.grade(2); fx.burst(q.x, q.y, { n: 40, colors: L.gfRank === "S" ? RAINBOW : GOLDS, kind: "spark", speed: 420, life: 1.1, size: 5, g: 60 }); }, 520); }
    const h = e => { const c = e.target.closest(".fcard"); if (!c) return; sel = c.dataset.side; Sound.tap(); cs.forEach(x => { x.classList.toggle("sel", x === c); x.classList.toggle("un", x !== c); }); $("fkBtn").disabled = false; $("fkLabel").textContent = f[sel].name; };
    cs.forEach(c => c.addEventListener("click", h)); while (!sel) await tapOn($("fkBtn")); cs.forEach(c => c.removeEventListener("click", h));
    Sound.press(); const c = at(cs[sel === "a" ? 0 : 1]); fx.burst(c.x, c.y, { n: 60, colors: PINKS, kind: "heart", speed: 500, life: 1 }); E.choose(L, f, sel); paintTotal(E.total(L), E.total(L)); await sleep(800);
    $("fkBtn").disabled = true; buildIfNeeded(); E.ABIL.forEach((_, i) => paintPlate(i)); marquee(`${T(f.age)} ${f[sel].name}`);
  }

  /* ---- 結末 ---- */
  const pic = id => A(`media/face_${id}.webp`);
  async function ending() {
    phone.classList.remove("is-rush"); emit(false); star(false); spot(0, false); Sound.bgm(false); fx.clear();
    const e = U.end = E.ending(L); U.life = (store.get("life", 0)) + 1; store.set("life", U.life);
    const girl = D.girls[e.id]; if (girl) { preload(e.id, 1).then(() => preload(e.id, 2)); new Image().src = pic(e.id); } const seen = new Set(store.get("seen", [])); if (girl) seen.add(e.id); store.set("seen", [...seen]);
    const sc = $("scrEnd"); sc.classList.remove("show"); $("enQ").textContent = T(e.group === "top" || e.group === "mid" ? "運命のキャリアは…" : "30歳のあなたは…"); $("enT").textContent = ""; $("enS").textContent = ""; $("enBtn").hidden = true; $("enPic").style.visibility = "hidden";
    const lose = D.lose[e.id] || ["lose_stuck", e.title]; setBg("bg_hotel"); show("scrEnd"); Sound.drum(2.0); await sleep(2000);
    $("enQ").textContent = ""; $("enPic").src = girl ? pic(e.id) : A(`ui/${lose[0]}.webp`); $("enPic").style.visibility = "visible"; $("enT").textContent = e.name; $("enS").textContent = girl ? T("「{0}」", girl.say) : lose[1];
    sc.classList.add("show"); Sound.fanfare(e.tier); if (girl) Sound.voice(e.id + "_say", 1100); if (e.tier === "ur" || e.tier === "ssr") party(6); else if (e.tier === "sr") party(5); else if (e.group === "top" || e.group === "mid") { flash("pink"); fx.rain(PINKS, 80, "heart"); } else if (e.tier === "x") { flash("pink"); shake(); }
    await sleep(1600); if (girl) await within(preload(e.id, 1), 9000); $("enBtn").hidden = false; await tapOn($("enBtn")); Sound.press();
    Sound.voiceStop(); if (girl) await hScene(e, girl);
    await result(e);
  }
  // H の動画を順に見せる（n 本）。失敗したら静止画
  // 公開先(Cloudflare)は動画の「少しずつ読み」に対応していない → iPhone の Safari は再生できないことがある。先に全部読んで手元の物(blob)を再生する
  const vFile = (id, n) => A(`media/h_${id}_${n}.mp4`), vMem = {}, useBlob = /^https?:$/.test(location.protocol) && !window.__A;
  function preload(id, n) {
    const u = vFile(id, n); if (!useBlob) return Promise.resolve(u); if (vMem[u]) return vMem[u].p;
    const m = vMem[u] = { url: null }; const get = k => fetch(u).then(r => { if (!r.ok) throw 0; return r.blob(); }).catch(e => k ? sleep(700).then(() => get(k - 1)) : Promise.reject(e));
    return m.p = get(2).then(b => m.url = URL.createObjectURL(b.type === "video/mp4" ? b : new Blob([b], { type: "video/mp4" }))).catch(() => { delete vMem[u]; return u; });
  }
  const vReady = (id, n) => useBlob ? (vMem[vFile(id, n)] || {}).url : vFile(id, n);
  const vDrop = keep => { for (const u in vMem) if (!u.includes(`h_${keep}_`) && vMem[u].url) { URL.revokeObjectURL(vMem[u].url); delete vMem[u]; } };
  const within = (p, ms) => Promise.race([p, sleep(ms)]);
  // Safari は同じ video の src を差しかえると2本目から絵が真っ黒になる（音だけ鳴る）→ 1本ごとに新しい video にする
  function nextVideo() {
    const old = $("hv"), v = document.createElement("video"); old.removeAttribute("id"); old.onerror = null; old.muted = true; old.pause();
    v.id = "hv"; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); v.loop = true; v.preload = "auto"; v.muted = Sound.muted;
    old.after(v); let gone = false; const drop = () => { if (gone) return; gone = true; old.remove(); old.removeAttribute("src"); old.load(); };   // 新しい絵が出てから前の動画を消す（黒い間を作らない）
    if (!old.getAttribute("src") || old.hidden) drop(); else { v.addEventListener("playing", () => setTimeout(drop, 60), { once: true }); v.addEventListener("error", drop, { once: true }); setTimeout(drop, 2500); }
    return v;
  }
  async function hScene(e, girl, only) {
    let v; const p = $("hpic"), n = girl.n; show("scrH"); vDrop(e.id); $("hName").textContent = girl.name;
    for (let i = 1; i <= n; i++) {
      p.hidden = true; let failed = false; v = nextVideo(); if (i === 1) v.poster = pic(e.id); v.onerror = () => { if (!v.getAttribute("src")) return; failed = true; v.hidden = true; p.hidden = false; p.src = pic(e.id); };
      { const go = u => { if (v !== $("hv")) return; v.src = u; $("hWait").hidden = true; v.play().catch(() => { if (v !== $("hv") || failed) return; v.muted = true; v.play().catch(() => { }); if (!Sound.muted) { $("hTap").hidden = false; $("hTap").onclick = ev => { ev.stopPropagation(); $("hTap").hidden = true; v.muted = false; v.play().catch(() => { }); }; } }); }; $("hTap").hidden = true; const u = vReady(e.id, i); if (u) go(u); else { $("hWait").hidden = false; v.poster = pic(e.id); preload(e.id, i).then(go); } }
      if (i < n) preload(e.id, i + 1).then(() => i + 1 < n && preload(e.id, i + 2)); $("hSay").textContent = i === 1 ? girl.say : ""; $("hSay").hidden = i !== 1; $("hLabel").textContent = i < n ? T("つぎへ（{0}/{1}）", i, n) : T("おわり"); const c = at($("hBtn")); fx.burst(c.x, c.y - 60, { n: 14, colors: PINKS, kind: "heart", speed: 200, g: -60, life: 1 });
      if (i < n && !vReady(e.id, i + 1)) { const lab = $("hLabel").textContent; $("hBtn").disabled = true; $("hLabel").textContent = T("読みこみ中…"); await within(preload(e.id, i + 1), 9000); $("hBtn").disabled = false; $("hLabel").textContent = lab; }
      await tapOn($("hBtn")); Sound.press(); if (failed && i < n) continue;
    }
    v.pause(); v.removeAttribute("src"); v.load(); $("hWait").hidden = $("hTap").hidden = true;
    if (D.lose[e.id] && D.lose[e.id][0]) { $("enQ").textContent = T("ところが…"); const sc = $("scrEnd"); sc.classList.remove("show"); $("enT").textContent = e.name; $("enS").textContent = D.lose[e.id][1]; $("enPic").src = A(`ui/${D.lose[e.id][0]}.webp`); $("enPic").style.visibility = "visible"; $("enBtn").hidden = true; show("scrEnd"); void sc.offsetWidth; sc.classList.add("show"); Sound.lose(); shake(); await sleep(1400); $("enBtn").hidden = false; await tapOn($("enBtn")); Sound.press(); }
  }

  /* ---- 結果カード ---- */
  const TIERIMG = { ur: "frame_ur", ssr: "frame_ssr", sr: "frame_sr", r: "frame_r", n: "frame_n", x: "frame_n" };
  const bodyN = e => E.finalBodies(L, e);
  async function result(e) {
    const c = $("card"), r = E.rank(L), t = E.total(L), girl = D.girls[e.id]; c.dataset.tier = e.tier;
    const artId = D.endArt[e.id] || (D.lose[e.id] || [])[0] || "lose_stuck", artIsFace = !artId.startsWith("lose_"), artUrl = artIsFace ? pic(artId) : A(`ui/${artId}.webp`); $("cArt").style.backgroundPosition = "50% 20%"; $("cArt").style.backgroundImage = `url(${artUrl})`; $("cFrame").src = A(`ui/${TIERIMG[e.tier]}.webp`);
    $("cLife").textContent = T("{0}回目の人生", U.life); $("cName").textContent = L.name; $("cTitle").textContent = e.title; $("cTitle").style.setProperty("--ts", (60 / Math.max(6.6, Z.vlen(e.title))).toFixed(2) + "cqw"); $("cEnd").textContent = e.name; $("cPct").textContent = T("この結末になる確率 {0}%", e.share);
    $("cTotal").textContent = t; $("cRank").textContent = T("{0}位", fmt(r));
    $("cAbil").innerHTML = E.ABIL.map(([, n], i) => { const [, g, col] = E.gradeOf(L.vals[i]); return `<li>${n}<b style="color:${col}">${g}</b><i>${valText(i)}</i></li>`; }).join("");
    $("cPips").innerHTML = Array.from({ length: 6 }, (_, i) => `<i class="${i <= L.talent ? "on" : ""}"></i>`).join(""); $("cFoot").textContent = T("案件{0}件　収入{1}", fmt(bodyN(e)), man(L.earn));
    $("after").textContent = e.id === "virgin" ? T("……まあ、次の人生がある。") : T("素質 {0}／6　金{1}回　虹{2}回　RUSH{3}回", L.talent + 1, L.counts.gold, L.counts.rainbow, L.counts.rush);
    $("againSub").textContent = T("{0}回目の人生へ", U.life + 1); setBg("title_bg"); show("scrRes"); document.querySelector(".res-scroll").scrollTop = 0; Sound.fanfare(e.tier); U.png = null;
  }
  function start() {
    L = E.newLife({}); L.name = U.name || Z.name(); L.avoid = store.get("cups", []); built = -1; buildRail(); buildIfNeeded(); paintHud(); $("totalNum").textContent = E.total(L); paintRank(); marquee(T("ボタンを押して1年をまわす")); phone.classList.remove("is-rush", "fz-still"); emit(false); star(false); $("ovFz").className = "ov-fz"; U.busy = U.skip = false; $("spinBtn").classList.remove("busy"); show("scrSlot"); window.__L = DEMO.has("demo") ? L : null;
    { const c = { cup1: 2, cup2: 6, cup3: 11, kanojo: 9 }, n = Object.keys(c).find(x => DEMO.has(x)); if (n) { L.onlyCup = DEMO.get(n); if (n === "kanojo") L.forceGf = true; window.__demo.jump(c[n]); marquee("確認用：ボタンを押すと出ます"); return; } }
    const k = ["freeze", "rush", "gold", "rainbow", "revive"].find(x => DEMO.has(x)); U.see = k ? { freeze: "freeze", rush: "rush", gold: 5, rainbow: 6, revive: "revive" }[k] : null; if (k) { window.__demo.jump(8); marquee("確認用：ボタンを押すと出ます"); }
  }

  /* ---- シェア・保存（カードを画像にする） ---- */
  const loadImg = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
  async function cardPNG() {
    const W = 720, H = 1080, cv = document.createElement("canvas"); cv.width = W * 1.5; cv.height = H * 1.5; const c = cv.getContext("2d"), e = U.end, girl = D.girls[e.id];
    c.scale(1.5, 1.5); c.imageSmoothingQuality = "high";
    const [fx0, ft, fb] = { r: [.046, .032, .033], sr: [.0355, .03, .031], ssr: [.042, .035, .033], ur: [.038, .036, .033] }[e.tier] || [.027, .019, .02];
    try { await Promise.all([document.fonts.load(`800 60px ${Z.font.lux}`, e.title), document.fonts.load(`700 24px ${Z.font.jp}`, e.name + L.name + T("キャリア指数") + T("この結末になる確率 {0}%", 1) + T("同い年の男 66万人中") + E.ABIL.map(a => a[1]).join("")), document.fonts.load("700 50px Oswald", "0123456789")]); } catch { }
    const notch = e.tier === "n" || e.tier === "x";
    c.fillStyle = "#12040d"; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); if (notch) { const x0 = W * fx0, x1 = W - x0, y0 = H * ft, y1 = H * (1 - fb), d = 40; [[x0 + d, y0], [x1 - d, y0], [x1 - d, y0 + 14], [x1 - 14, y0 + d], [x1, y0 + d], [x1, y1 - d], [x1 - 14, y1 - d], [x1 - d, y1 - 14], [x1 - d, y1], [x0 + d, y1], [x0 + d, y1 - 14], [x0 + 14, y1 - d], [x0, y1 - d], [x0, y0 + d], [x0 + 14, y0 + d], [x0 + d, y0 + 14]].forEach((q, n) => n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); } else c.roundRect ? c.roundRect(W * fx0, H * ft, W * (1 - 2 * fx0), H * (1 - ft - fb), 26) : c.rect(W * fx0, H * ft, W * (1 - 2 * fx0), H * (1 - ft - fb)); c.clip(); c.fillStyle = "#0a0309"; c.fillRect(0, 0, W, H);
    const _aid = D.endArt[e.id] || (D.lose[e.id] || [])[0] || "lose_stuck", _aurl = _aid.startsWith("lose_") ? A(`ui/${_aid}.webp`) : pic(_aid); const art = await loadImg(_aurl); if (art) { const k = Math.max(W / art.width, 760 / art.height), w = art.width * k, h = art.height * k; c.drawImage(art, (W - w) / 2, 0 - Math.max(0, h - 760) * (girl ? (girl.py ?? 10) / 100 : .2), w, h); }
    const gr = c.createLinearGradient(0, 180, 0, 760); gr.addColorStop(0, "rgba(10,0,8,.1)"); gr.addColorStop(.7, "rgba(10,0,8,.85)"); gr.addColorStop(1, "#0a0309"); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = "#0a0309"; c.fillRect(0, 800, W, H - 800); c.restore();
    const lg = await loadImg(A("ui/logo.webp")); if (lg) c.drawImage(lg, 84, 84, 210, 210 * lg.height / lg.width);
    const txt = (s, x, y, f, col = "#fff", al = "left") => { c.font = f; c.fillStyle = col; c.textAlign = al; c.shadowColor = "#000"; c.shadowBlur = 10; c.fillText(s, x, y); c.shadowBlur = 0; }, JP = Z.font.jp, DG = Z.font.lux;
    txt(L.name + "　" + T("{0}回目の人生", U.life), 104, 612, `700 26px ${JP}`); txt(e.title, 104, 685, `800 ${Math.min(64, 500 / Math.max(7, Z.vlen(e.title))).toFixed(0)}px ${DG}`, "#ffd24a"); txt(e.name, 104, 728, `700 30px ${JP}`); txt(T("この結末になる確率 {0}%", e.share), 104, 764, `700 26px ${JP}`, "#ff9bd0");
    txt(T("キャリア指数"), 104, 814, `700 22px ${JP}`); txt(String(E.total(L)), 104, 868, `700 58px Oswald`, "#ffd24a"); txt(T("同い年の男 66万人中"), 356, 814, `700 22px ${JP}`); txt(T("{0}位", fmt(E.rank(L))), 356, 868, `700 52px Oswald`, "#ffd24a");
    E.ABIL.forEach(([, n], i) => { const x = i % 2 ? 368 : 104, y = 906 + (i >> 1) * 32, [, g, col] = E.gradeOf(L.vals[i]); txt(n, x, y, `700 24px ${JP}`); txt(g, x + 130, y, `700 30px Oswald`, col); txt(String(valText(i)), x + 165, y, `600 22px Oswald`, "#ddd"); });
    txt(T("案件 {0}件　　収入 {1}", fmt(bodyN(e)), man(L.earn)), 360, 1010, `700 25px ${JP}`, "#ffe9c0", "center");
    const fr = await loadImg(A(`ui/${TIERIMG[e.tier]}.webp`)); if (fr) c.drawImage(fr, 0, 0, W, H);
    return new Promise(r => cv.toBlob(r, "image/png"));
  }
  const shareText = () => T("{0}のキャリア（{1}回目）\n「{2}」{3}\nキャリア指数{4}・同世代66万人中{5}位\n経手案件{6}件・収入{7}\nこの結末になる確率 {8}%\n#職場人生スロット", L.name, U.life, U.end.title, U.end.name, E.total(L), fmt(E.rank(L)), fmt(bodyN(U.end)), man(L.earn), U.end.share);
  $("saveBtn").onclick = async () => { Sound.tap(); U.png = U.png || await cardPNG(); const a = document.createElement("a"); a.href = URL.createObjectURL(U.png); a.download = "otoko-slot.png"; a.click(); toast(T("画像を保存しました")); };
  $("againBtn").onclick = () => { Sound.press(); start(); };

  /* ---- 見返し ---- */
  function album() {
    const seen = new Set(store.get("seen", [])); $("alGrid").innerHTML = Object.entries(D.girls).map(([id, g]) => `<button data-id="${id}" ${seen.has(id) ? "" : "disabled"} style="${seen.has(id) ? `background-image:url(${pic(id)})` : ""}">${seen.has(id) ? esc(g.name) : "？？？"}</button>`).join(""); show("scrAlbum");
  }
  $("alGrid").onclick = async e => { const b = e.target.closest("button[data-id]"); if (!b || b.disabled) return; const id = b.dataset.id, en = E.ENDS.find(x => x.id === id); Sound.init(); await hScene({ id, lose: 0 }, D.girls[id]); album(); };
  const back = () => { const t = U.end ? "scrRes" : "scrTitle"; show(t); };
  $("albumBtn").onclick = $("albumBtn2").onclick = () => { Sound.init(); album(); }; $("albumClose").onclick = back;

  /* ---- 連打しても画面が拡大しないようにする（iPhone の Safari は user-scalable=no を無視する） ---- */
  ["gesturestart", "gesturechange", "gestureend", "dblclick"].forEach(k => document.addEventListener(k, e => e.preventDefault(), { passive: false }));
  document.addEventListener("touchmove", e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  if (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) {
    let lt = 0, sx = 0, sy = 0, one = false;
    document.addEventListener("touchstart", e => { one = e.touches.length === 1; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true, capture: true });
    document.addEventListener("touchend", e => {   // 0.4秒以内の2回目のタップ：拡大だけ止めて、押した事にはする
      const t = e.changedTouches[0], now = Date.now(), quick = now - lt < 400, still = one && Math.hypot(t.clientX - sx, t.clientY - sy) < 12; lt = now;
      if (!quick || !still || !e.cancelable || e.target.closest("input,textarea,select,a")) return; e.preventDefault(); const el = document.elementFromPoint(t.clientX, t.clientY) || e.target; if (!el.closest("button:disabled")) el.click();
    }, { passive: false });
  }

  /* ---- 音・出典・始まり ---- */
  function sndLabel() { document.querySelectorAll("[data-snd]").forEach(b => b.textContent = T(Sound.muted ? "音 切" : "音 入")); }
  document.querySelectorAll("[data-snd]").forEach(b => b.onclick = e => { e.stopPropagation(); Sound.toggle(); sndLabel(); $("hv").muted = Sound.muted; });
  const W = E.ENDS; $("sheetBody").innerHTML = T(`<p>1人の人生の結末が、どの割合で出るかです。能力が高い人ほど上の結末が出やすく、全員を合わせるとこの割合になるように作ってあります。</p>`) + `<table>${W.map(e => `<tr><td>${e.name}</td><td>${e.share}%</td></tr>`).join("")}</table>` + T(`<p>本作は架空の職場人生シミュレーションです。登場する数値・結末・確率はすべてゲームバランスのために設計したもので、実際の統計や調査に基づくものではありません。</p><p>当たりの出やすさ（マス1つ）：+0 10%／白 42%／青 28%／緑 13%／赤 5%／金 1.7%／虹 0.3%</p><p>登場する人物・企業・団体はすべて架空であり、実在の組織とは関係ありません。</p></p>`);
  document.querySelectorAll("[data-sheet]").forEach(b => b.onclick = () => { $("sheet").hidden = false; }); $("sheetClose").onclick = () => $("sheet").hidden = true;
  $("spinBtn").onclick = spinYear; cab.onclick = () => { if (U.busy) U.skip = true; };
  addEventListener("keydown", e => { if (e.code === "Space" && $("scrSlot").classList.contains("on")) { e.preventDefault(); spinYear(); } });
  $("ttForm").onsubmit = e => { e.preventDefault(); Sound.init(); Sound.press(); U.name = $("ttName").value.trim().slice(0, Z.nameMax); store.set("name", U.name); start(); };
  // 別の画面から戻ったら、止まっている動画を動かす
  const vAwake = () => { const v = $("hv"); if (!document.hidden && $("scrH").classList.contains("on") && v.getAttribute("src") && v.paused) v.play().catch(() => { }); };
  document.addEventListener("visibilitychange", vAwake); addEventListener("pageshow", vAwake);
  $("ttName").value = store.get("name", ""); $("ttLife").textContent = T("{0}回目の人生", store.get("life", 0) + 1); sndLabel(); setBg("title_bg");
  $("gateYes").onclick = () => { store.set("adult", 1); show("scrTitle"); }; show(store.get("adult", 0) ? "scrTitle" : "scrGate");
  if ([...DEMO.keys()].some(k => k !== "guard") || window.__DEMO) window.__demo = { force: k => { U.force = k; }, U, get L() { return L; }, png: cardPNG, end: id => { const e = E.ENDS.find(x => x.id === id), o = E.ending; E.ending = () => e; L.year = E.N - 1; U.force = null; return e.name; }, unlock: () => { L.year = 4; unlock(); }, jump: y => { while (L.year < y) { if (L.year === E.SCHOOL && !L.vals[E.CH]) E.unlockChin(L); const f = E.forkAt(L); if (f) E.choose(L, f, "a"); const o = E.roll(L); E.apply(L, o); E.endYear(L, o); } L.cupNow = null; if (L.year >= E.SCHOOL && !L.vals[E.CH]) E.unlockChin(L); L.rush = 0; buildIfNeeded(); paintHud(); $("totalNum").textContent = E.total(L); paintRank(); show("scrSlot"); } };
})();
