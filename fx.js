// 光の粒・輪・紙ふぶき（canvas）
(function (G) {
  const RAINBOW = ["#ff3d6e", "#ff9d3d", "#ffe14a", "#3dff9a", "#3dc8ff", "#9a6bff"], GOLDS = ["#fff3b0", "#ffd24a", "#ffb020", "#fff"], PINKS = ["#ff2f9e", "#ff8ac8", "#fff", "#ffd24a"];
  function create(cv) {
    const c = cv.getContext("2d"), ps = []; let sp = []; let raf = 0, last = 0, W = 0, H = 0, dpr = 1;
    function size() { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
    addEventListener("resize", size); size();
    function heart(x, y, s) { c.beginPath(); c.moveTo(x, y + s * .3); c.bezierCurveTo(x - s, y - s * .6, x - s * .5, y - s * 1.2, x, y - s * .5); c.bezierCurveTo(x + s * .5, y - s * 1.2, x + s, y - s * .6, x, y + s * .3); c.fill(); }
    // 光の玉（ぼかした絵を1回だけ作って使い回す）
    const cache = {}; function glow(col) { if (cache[col]) return cache[col]; const s = document.createElement("canvas"); s.width = s.height = 64; const g = s.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(.16, col); r.addColorStop(.42, col + "55"); r.addColorStop(1, col + "00"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return cache[col] = s; }
    const bk = {}; function bokeh(col) { if (bk[col]) return bk[col]; const s = document.createElement("canvas"); s.width = s.height = 96; const g = s.getContext("2d"), r = g.createRadialGradient(48, 48, 20, 48, 48, 46); r.addColorStop(0, col + "30"); r.addColorStop(.82, col + "66"); r.addColorStop(.94, col + "aa"); r.addColorStop(1, col + "00"); g.fillStyle = r; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill(); return bk[col] = s; }
    const hex = c => c.length === 4 ? "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c;
    function step(t) {
      const dt = Math.max(0, Math.min(.04, (t - last) / 1000 || .016)); last = t; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i]; p.t += dt; const k = p.t / p.life; if (k >= 1) { ps.splice(i, 1); continue; }
        if (p.kind === "ring") { c.globalAlpha = (1 - k) * .8; c.strokeStyle = p.color; c.lineWidth = p.w * (1 - k); c.beginPath(); c.arc(p.x, p.y, p.r * (1 - Math.pow(1 - k, 3)), 0, 7); c.stroke(); continue; }
        p.vy += p.g * dt; p.vx *= .985; p.vy *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; c.globalAlpha = k < .7 ? 1 : (1 - k) / .3; c.fillStyle = p.color;
        if (p.kind === "feather") { const im = sp[p.n % Math.max(1, sp.length)]; p.x += Math.sin(p.t * 1.7 + p.rot * 3) * 34 * dt; const sw = Math.sin(p.t * 1.4 + p.rot) * .7; c.save(); c.globalCompositeOperation = "source-over"; c.globalAlpha = Math.min(1, p.t * 2.5) * (k < .8 ? 1 : (1 - k) / .2) * p.al; c.translate(p.x, p.y); c.rotate(sw + p.rot); c.scale(Math.cos(p.t * 1.1 + p.rot) * .35 + .75, 1); if (im && im.naturalWidth) { const h = p.s * 2 * im.naturalHeight / im.naturalWidth; c.drawImage(im, -p.s, -h / 2, p.s * 2, h); } c.restore(); }
        else if (p.kind === "spark") { const tw = .55 + .45 * Math.sin(p.t * 26 + p.rot * 5), s = p.s * 3.4 * (1 - k * .5); c.globalAlpha = (k < .6 ? 1 : (1 - k) / .4) * tw; c.drawImage(glow(hex(p.color)), p.x - s, p.y - s, s * 2, s * 2); c.drawImage(glow("#ffffff"), p.x - s * 2, p.y - s * .10, s * 4, s * .20); c.drawImage(glow("#ffffff"), p.x - s * .10, p.y - s * 2, s * .20, s * 4); }
        else if (p.kind === "bokeh") { const s = p.s * (1 + k * .5); c.globalAlpha = Math.sin(Math.PI * Math.min(1, k)) * .34; c.drawImage(bokeh(hex(p.color)), p.x - s, p.y - s, s * 2, s * 2); }
        else if (p.kind === "foil") { const f = Math.cos(p.rot * 2.4); c.save(); c.globalCompositeOperation = "source-over"; c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, f); c.fillStyle = Math.abs(f) > .86 ? "#fff" : p.color; c.fillRect(-p.s * .7, -p.s, p.s * 1.4, p.s * 2); c.restore(); if (Math.abs(f) > .9) { const s = p.s * 3; c.globalAlpha *= .8; c.drawImage(glow(hex(p.color)), p.x - s, p.y - s, s * 2, s * 2); } }
        else if (p.kind === "heart") { c.save(); c.globalAlpha *= .5; const s = p.s * 4; c.drawImage(glow(hex(p.color)), p.x - s, p.y - s, s * 2, s * 2); c.restore(); c.globalAlpha = k < .7 ? .95 : (1 - k) / .3; heart(p.x, p.y, p.s * 1.6); }
        else if (p.kind === "rect") { c.save(); c.globalCompositeOperation = "source-over"; c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.rot * 2)); c.fillRect(-p.s, -p.s * .6, p.s * 2, p.s * 1.2); c.restore(); }
        else if (p.kind === "star") { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.s, -.8, p.s * 2, 1.6); c.fillRect(-.8, -p.s, 1.6, p.s * 2); c.restore(); }
        else { c.beginPath(); c.arc(p.x, p.y, p.s * (1 - k * .5), 0, 7); c.fill(); }
      }
      c.globalAlpha = 1; raf = ps.length ? requestAnimationFrame(step) : 0;
    }
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    const R = a => a[Math.floor(Math.random() * a.length)];
    return {
      burst(x, y, o = {}) { const n = o.n || 30; for (let i = 0; i < n && ps.length < 700; i++) { const a = Math.random() * 6.283, v = (o.speed || 400) * (.25 + Math.random() * .75); ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 420, life: (o.life || .8) * (.6 + Math.random() * .6), t: 0, s: (o.size || 2.6) * (.6 + Math.random() * .9), color: R(o.colors || PINKS), kind: o.kind, rot: Math.random() * 6, vr: (Math.random() - .5) * 8 }); } go(); },
      sprites(a) { sp = a; },
      feathers(n, fast) { for (let i = 0; i < n && ps.length < 600; i++) ps.push({ kind: "feather", x: Math.random() * W, y: fast ? -30 - Math.random() * H * .9 : -40, vx: (Math.random() - .5) * 30, vy: (fast ? 70 : 40) + Math.random() * 60, g: 6, life: 7 + Math.random() * 4, t: 0, s: 9 + Math.random() * Math.random() * 34, al: .55 + Math.random() * .45, color: "#fff", n: Math.floor(Math.random() * 8), rot: Math.random() * 6.28, vr: 0 }); go(); },
      rise(x, y, kind, color) { if (ps.length < 500) ps.push({ x, y, vx: (Math.random() - .5) * 40, vy: -70 - Math.random() * 120, g: -18, life: 4 + Math.random() * 2, t: 0, s: kind === "bokeh" ? 8 + Math.random() * 18 : 2.4 + Math.random() * 3.2, color, kind, rot: Math.random() * 6, vr: (Math.random() - .5) * 2 }); go(); },
      ring(x, y, color, r = 200, w = 10) { ps.push({ kind: "ring", x, y, color, r, w, t: 0, life: .55 }); go(); },
      rain(colors, n = 80, kind = "rect") { for (let i = 0; i < n && ps.length < 700; i++) ps.push({ x: Math.random() * W, y: -20 - Math.random() * H * .6, vx: (Math.random() - .5) * 60, vy: 160 + Math.random() * 200, g: 60, life: 2.4 + Math.random(), t: 0, s: 3 + Math.random() * 3, color: R(colors), kind, rot: Math.random() * 6, vr: (Math.random() - .5) * 9 }); go(); },
      clear() { ps.length = 0; }
    };
  }
  G.Fx = { create, RAINBOW, GOLDS, PINKS };
})(window);
