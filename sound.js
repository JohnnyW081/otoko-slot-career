// 音は全部その場で作る（ファイルなし）。最初は切
(function (G) {
  let ctx, master, wet, bgmG = null, muted = true, bgmT = 0, tickT = 0, noiseBuf, voiceN = 0, voiceSrc, voiceEl, voiceBuf = {};
  let bgmWant = false, dead = -1, born = 0, dkT = 0, fadeT = 0;
  try { muted = sessionStorage.getItem("otoko_snd") !== "1"; } catch (e) { }   // 読みこみ直しになっても「音 入」を覚えておく（同じタブの間だけ）
  function build() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); wet = null; bgmG = null; dead = -1; born++;
    master = ctx.createGain(); master.gain.value = muted ? 0 : .8; const cp = ctx.createDynamicsCompressor(); master.connect(cp); cp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function init() { if (!ctx) build(); wake(); }
  // 別の画面へ行って戻った・動画を見た・電話が来た後などに、音の元が止まる（iPhone は "interrupted"）→ 触るたびに起こす。起きなければ作り直す
  function wake(hand) {
    if (!ctx) return; if (hand && dead >= 0 && ctx.currentTime > dead) { dead = -1; born = 1; } if (hand && dead >= 0 && born < 8) { const o = ctx; build(); try { o.close().catch(() => { }); } catch (e) { } if (bgmWant && !muted) S.bgm(true); }
    if (ctx.state !== "running") { try { const p = ctx.resume(); p && p.catch && p.catch(() => { }); } catch (e) { } }
    if (hand && !muted && !fadeT) { const c = ctx, t = c.currentTime; fadeT = setTimeout(() => { fadeT = 0; if (c === ctx && !document.hidden && c.currentTime === t) dead = t; }, 450); }   // 0.45秒たっても時間が進まない＝死んでいる
    try { if (navigator.audioSession) navigator.audioSession.type = muted ? "auto" : "playback"; } catch (e) { }
  }
  function tone(f, t, d, o = {}) { if (!ctx || muted) return; const T = ctx.currentTime + t, os = ctx.createOscillator(), g = ctx.createGain(); os.type = o.type || "triangle"; os.frequency.setValueAtTime(f, T); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(o.v || .12, T + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0005, T + d); os.connect(g); g.connect(master); os.start(T); os.stop(T + d + .05); }
  function noise(t, d, o = {}) { if (!ctx || muted) return; const T = ctx.currentTime + t, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = o.type || "lowpass"; f.frequency.setValueAtTime(o.f || 1200, T); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, T + d); g.gain.setValueAtTime(o.v || .2, T); g.gain.exponentialRampToValueAtTime(.0005, T + d); s.connect(f); f.connect(g); g.connect(master); s.start(T); s.stop(T + d); }
  // 響き（部屋の残響）を1回だけ作る
  function room() { if (wet) return wet; wet = ctx.createGain(); wet.gain.value = .42; const cv = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 1.3), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } cv.buffer = b; wet.connect(cv); cv.connect(master); return wet; }
  // キュイン：低い所から一瞬で駆け上がり、上で「イーン」と響く。f1=たどり着く高さ up=駆け上がる時間 len=長さ
  function kyu(t, o = {}) {
    if (!ctx || muted) return; const T = ctx.currentTime + t, f0 = o.f0 || 430, f1 = o.f1 || 2650, up = o.up || .115, len = o.len || .7, v = (o.v || .2) * 1.45;
    const out = ctx.createGain(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), sh = ctx.createBiquadFilter();
    hp.type = "highpass"; hp.frequency.value = 320; lp.type = "lowpass"; lp.Q.value = 5; lp.frequency.setValueAtTime(1500, T); lp.frequency.exponentialRampToValueAtTime(9500, T + up); lp.frequency.exponentialRampToValueAtTime(5200, T + len);
    sh.type = "peaking"; sh.Q.value = 2.4; sh.gain.value = 7; sh.frequency.setValueAtTime(f0 * 1.5, T); sh.frequency.exponentialRampToValueAtTime(f1 * 1.15, T + up);
    out.gain.setValueAtTime(.0001, T); out.gain.exponentialRampToValueAtTime(v * .55, T + .012); out.gain.exponentialRampToValueAtTime(v, T + up); out.gain.setValueAtTime(v, T + up + .03); out.gain.exponentialRampToValueAtTime(.0006, T + len);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = o.vib || 23; lg.gain.setValueAtTime(0, T); lg.gain.setValueAtTime(f1 * .013, T + up); lfo.connect(lg); lfo.start(T); lfo.stop(T + len);
    [[1, "sawtooth", .42, 0], [1, "square", .2, 9], [2, "triangle", .5, -6], [3.005, "sine", .28, 0], [.5, "sawtooth", .16, 0]].forEach(([r, type, g, det]) => { const os = ctx.createOscillator(), gg = ctx.createGain(); os.type = type; os.detune.value = det; os.frequency.setValueAtTime(f0 * r, T); os.frequency.exponentialRampToValueAtTime(f1 * r, T + up); os.frequency.setValueAtTime(f1 * r, T + len * .55); os.frequency.exponentialRampToValueAtTime(f1 * r * (o.tail || 1.02), T + len); lg.connect(os.frequency); gg.gain.value = g; os.connect(gg); gg.connect(hp); os.start(T); os.stop(T + len + .05); });
    hp.connect(sh); sh.connect(lp); lp.connect(out); out.connect(master); out.connect(room());
    noise(t, .05, { f: 4200, v: v * .9, type: "highpass" }); [1, 1.5, 2].forEach((r, i) => tone(f1 * r * .5, t + up + i * .045, .5, { v: v * .16, type: "sine" }));
  }
  const arp = (fs, st, v, d, t0 = 0, type = "square") => fs.forEach((f, i) => tone(f, t0 + i * st, d, { v, type }));
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  const S = {
    init, get muted() { return muted; },
    wake, toggle() { init(); muted = !muted; try { sessionStorage.setItem("otoko_snd", muted ? "0" : "1"); } catch (e) { } wake(true); if (master) master.gain.setTargetAtTime(muted ? 0 : .8, ctx.currentTime, .02); if (muted) { clearInterval(bgmT); bgmT = 0; S.voiceStop(); } else if (bgmWant) S.bgm(true); return muted; },
    // 女の子の声（media/v/<名>.m4a）。音が切なら鳴らさない。file:// では fetch できないので Audio で鳴らす
    voice(name, delay = 0) {
      if (!ctx || muted) return; const f = "media/v/" + name + ".m4a", url = (G.__A && G.__A[f]) || f, my = ++voiceN;
      const go = buf => { if (muted || my !== voiceN) return; const b = ctx.createBufferSource(), g = ctx.createGain(); b.buffer = buf; g.gain.value = 1.15; b.connect(g); g.connect(ctx.destination); b.start(ctx.currentTime + Math.max(0, delay - (performance.now() - t0)) / 1000); voiceSrc = b; };
      const t0 = performance.now(); try { voiceSrc && voiceSrc.stop(); } catch (e) { } try { voiceEl && voiceEl.pause(); } catch (e) { }
      if (voiceBuf[name]) return go(voiceBuf[name]);
      fetch(url).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((y, n) => ctx.decodeAudioData(a, y, n))).then(b => go(voiceBuf[name] = b)).catch(() => { setTimeout(() => { if (muted || my !== voiceN) return; const a = new Audio(url); voiceEl = a; a.play().catch(() => { }); }, Math.max(0, delay - (performance.now() - t0))); });
    },
    voiceStop() { voiceN++; try { voiceSrc && voiceSrc.stop(); } catch (e) { } try { voiceEl && voiceEl.pause(); } catch (e) { } },
    press() { noise(0, .05, { f: 3000, v: .25 }); tone(140, 0, .1, { to: 60, v: .3, type: "sine" }); },
    kyuin(k = 5) {
      if (k === 4) return kyu(0, { f1: 1700, v: .1, len: .4 });
      if (k === 5) return kyu(0, { f1: 2500, v: .22, len: .75 });
      if (k === 6) { kyu(0, { f1: 2250, v: .18, len: .34, up: .09 }); kyu(.2, { f1: 2650, v: .2, len: .36, up: .09 }); return kyu(.4, { f1: 3150, v: .25, len: 1.15, up: .12, tail: 1.05 }); }
      if (k === "hit5") return kyu(0, { f0: 620, f1: 2800, v: .25, len: .8, up: .08 });
      if (k === "hit6") { kyu(0, { f0: 560, f1: 3000, v: .25, len: .5, up: .075 }); return kyu(.17, { f0: 760, f1: 3500, v: .26, len: 1.3, up: .09, tail: 1.06 }); }
      if (k === "rush") { [2100, 2500, 2950].forEach((f, i) => kyu(i * .17, { f1: f, v: .2, len: .34, up: .085 })); return kyu(.53, { f1: 3300, v: .25, len: 1.2, tail: 1.05 }); }
      if (k === "freeze") { [1500, 1800, 2150, 2550, 3000].forEach((f, i) => kyu(i * .115, { f1: f, v: .15 + i * .015, len: .3, up: .07 })); return kyu(.6, { f0: 380, f1: 3600, v: .28, len: 2.2, up: .2, vib: 17, tail: 1.04 }); }
    },
    spin() { S.spinStop(); let k = 0; tickT = setInterval(() => tone(700 + (k++ % 3) * 60, 0, .025, { v: .022, type: "square" }), 62); },
    spinStop() { clearInterval(tickT); tickT = 0; },
    tap() { tone(900, 0, .04, { v: .05, type: "square" }); },
    stop(t, i) { if (t <= 3) { tone([180, 420, 560, 720][t], 0, .09, { v: [.06, .09, .1, .11][t], type: t ? "triangle" : "sine" }); noise(0, .03, { f: 1500, v: .1 }); return; } if (t === 4) { arp([N(72), N(76), N(79)], .05, .1, .25); noise(0, .15, { f: 800, v: .2 }); } if (t === 5) S.gold(); if (t === 6) S.rainbow(); },
    gold() { S.kyuin("hit5"); arp([72, 76, 79, 84, 88].map(N), .06, .085, .5, .5); tone(90, 0, .5, { to: 40, v: .35, type: "sine" }); for (let i = 0; i < 10; i++) tone(1800 + Math.random() * 1600, .2 + i * .07, .12, { v: .04, type: "sine" }); },
    rainbow() { S.kyuin("hit6"); S.boom(); arp([72, 76, 79, 84, 79, 84, 88, 91, 96].map(N), .075, .085, .7, .85); for (let i = 0; i < 24; i++) tone(1600 + Math.random() * 2600, .3 + i * .06, .2, { v: .04, type: "sine" }); },
    boom() { noise(0, 1.2, { f: 4000, to: 60, v: .7 }); tone(120, 0, 1.0, { to: 28, v: .7, type: "sine" }); },
    cutoff() { S.spinStop(); S.duck(true); clearTimeout(dkT); dkT = setTimeout(() => S.duck(false), 1500); noise(0, .018, { f: 9000, v: .5, type: "highpass" }); tone(1500, .004, .075, { to: 90, v: .34, type: "square" }); tone(3000, .004, .05, { to: 200, v: .12, type: "sawtooth" }); tone(62, .07, .2, { to: 38, v: .4, type: "sine" }); },
    yokoku(l) { for (let i = 0; i < l - 1; i++) tone(500 + l * 90 + i * 130, i * .07, .16, { v: .07, type: "sine" }); if (l >= 4) tone(120, 0, .5, { to: 900, v: .09, type: "sawtooth" }); if (l >= 5) S.kyuin(l); if (l >= 5) tone(200, .1, .7, { to: 1500, v: .05, type: "sawtooth" }); },
    cut(l) { noise(0, .25, { f: 8000, to: 400, v: .35, type: "highpass" }); tone(70, .02, .5, { v: .5, type: "sine" }); if (l >= 5) arp([76, 83].map(N), .09, .1, .4, .1); },
    reach() { S.spinStop(); let k = 0; tickT = setInterval(() => { tone(300 + k * 14, 0, .06, { v: .06, type: "square" }); k++; }, 120); tone(80, 0, 1.2, { to: 320, v: .12, type: "sawtooth" }); },
    grade(i) { tone(N(84) * (1 + i * .03), 0, .18, { v: .08 }); tone(N(88) * (1 + i * .03), .07, .25, { v: .08 }); },
    heart() { tone(58, 0, .22, { to: 36, v: .9, type: "sine" }); tone(52, .2, .26, { to: 30, v: .6, type: "sine" }); noise(0, .08, { f: 160, v: .35 }); },
    curtain() { noise(0, 2.4, { f: 300, to: 2600, v: .3, type: "bandpass" }); tone(55, 0, 2.6, { to: 110, v: .35, type: "sine", a: .6 }); },
    shutter() { noise(0, .03, { f: 6000, v: .28, type: "highpass" }); noise(.06, .04, { f: 3500, v: .2, type: "highpass" }); },
    grand() { [48, 55, 60, 64, 67, 72].forEach((n, i) => tone(N(n), i * .03, 3.6, { v: .1, type: i % 2 ? "triangle" : "sawtooth", a: .25 })); arp([72, 76, 79, 84, 88, 91, 96].map(N), .13, .1, 1.4, .3, "triangle"); for (let i = 0; i < 30; i++) tone(2000 + Math.random() * 3000, .5 + i * .08, .35, { v: .03, type: "sine" }); },
    cascade(i) { tone(N(72 + [0, 2, 4, 7, 9, 12][i]), 0, .6, { v: .14, type: "triangle" }); tone(N(84 + [0, 2, 4, 7, 9, 12][i]), 0, .5, { v: .08, type: "sine" }); noise(0, .1, { f: 5000, v: .12, type: "highpass" }); },
    rushIn() { S.kyuin("rush"); S.boom(); arp([67, 71, 74, 79, 83, 86, 91].map(N), .08, .09, .6, 1.0); },
    rushKeep() { S.kyuin(5); arp([74, 79, 83, 86].map(N), .07, .09, .4, .45); tone(90, 0, .4, { to: 40, v: .35, type: "sine" }); },
    rushEnd() { tone(500, 0, .7, { to: 60, v: .12, type: "sawtooth" }); },
    unlock() { noise(0, .08, { f: 5000, v: .4 }); tone(1200, 0, .08, { v: .12, type: "square" }); arp([72, 79, 84, 91].map(N), .1, .11, .6, .15); tone(60, .1, .8, { v: .5, type: "sine" }); },
    drum(d = 1.4) { let t = 0, g = .1; while (t < d) { noise(t, .07, { f: 500, v: .2 + t * .1 }); t += g; g = Math.max(.035, g * .97); } },
    fanfare(t) { if (t === "ur" || t === "ssr") { S.rainbow(); arp([60, 64, 67, 72, 76, 79, 84].map(N), .1, .12, .9, .35, "sawtooth"); } else if (t === "sr" || t === "r") S.gold(); else S.lose(); },
    lose() { arp([67, 66, 65, 60].map(N), .22, .1, .5, 0, "triangle"); },
    duck(on) { if (bgmG) bgmG.gain.setTargetAtTime(on ? 0 : .5, ctx.currentTime, .05); },
    bgm(on) { bgmWant = !!on; clearInterval(bgmT); bgmT = 0; if (!on || muted) return; init(); if (!bgmG) { bgmG = ctx.createGain(); bgmG.connect(master); } bgmG.gain.cancelScheduledValues(0); bgmG.gain.setValueAtTime(.5, ctx.currentTime); let i = 0; const seq = [57, 64, 69, 72, 76, 72, 69, 64, 55, 62, 67, 71, 74, 71, 67, 62, 53, 60, 65, 69, 72, 69, 65, 60, 55, 62, 67, 71, 76, 74, 71, 67]; const bar = () => { const n = seq[i % seq.length]; const o = ctx.createOscillator(), g = ctx.createGain(), T = ctx.currentTime; o.type = "square"; o.frequency.value = N(n + 12); g.gain.setValueAtTime(.035, T); g.gain.exponentialRampToValueAtTime(.0005, T + .2); o.connect(g); g.connect(bgmG); o.start(T); o.stop(T + .22); if (i % 4 === 0) { const k = ctx.createOscillator(), kg = ctx.createGain(); k.frequency.setValueAtTime(150, T); k.frequency.exponentialRampToValueAtTime(40, T + .12); kg.gain.setValueAtTime(.25, T); kg.gain.exponentialRampToValueAtTime(.001, T + .14); k.connect(kg); kg.connect(bgmG); k.start(T); k.stop(T + .15); } i++; }; bar(); bgmT = setInterval(bar, 104); }
  };
  ["pointerdown", "touchend", "click", "keydown"].forEach(k => addEventListener(k, () => wake(true), { capture: true, passive: true }));
  ["focus", "pageshow"].forEach(k => addEventListener(k, () => wake())); document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  G.Sound = S;
})(window);
