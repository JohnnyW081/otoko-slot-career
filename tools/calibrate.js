// 重新校准 TABLES：让实际出现率贴近各结局的 share 目标值
const fs = require('fs'), vm = require('vm');
const ctx = { console, Math, Date, Uint32Array, crypto: { getRandomValues: a => { a[0] = Math.floor(Math.random() * 1e9); return a; } } };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['tables.js', 'cups.js', 'engine.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
const E = ctx.Engine, N = E.ENDS.length;

// ---- 1. 采样 ----
const valsByYear = Array.from({ length: E.N }, () => []);
const samples = [];
const TRIALS = 6000;
for (let n = 0; n < TRIALS; n++) {
  const L = E.newLife({}); L.name = 'x';
  while (L.year < E.N) {
    const o = E.roll(L); E.apply(L, o); E.endYear(L, o);
    valsByYear[L.year - 1].push(L.vals.slice());
    const f = E.forkAt(L);
    if (f) E.choose(L, f, (n % 2) ? 'a' : 'b');
  }
  samples.push({ vals: L.vals.slice() });
}

// ---- 2. mean / sd ----
const last = valsByYear[E.N - 1];
const mean = [], sd = [];
for (let i = 0; i < 6; i++) {
  const col = last.map(v => v[i]);
  const m = col.reduce((a, b) => a + b, 0) / col.length;
  const s = Math.sqrt(col.reduce((a, b) => a + (b - m) ** 2, 0) / col.length) || 1;
  mean.push(+m.toFixed(3)); sd.push(+s.toFixed(3));
}
const Z = samples.map(sp => sp.vals.map((v, i) => (v - mean[i]) / sd[i]));
const Or = Z.map(z => { let s = 0; for (const x of z) s += x; return s / 6; });
const om = Or.reduce((a, b) => a + b, 0) / Or.length;
const osd = Math.sqrt(Or.reduce((a, b) => a + (b - om) ** 2, 0) / Or.length) || 1;
const O = Or.map(o => o / osd);

// ---- 3. q / qp ----
const PTS = 108, QP = [], Q = [];
for (let i = 0; i <= PTS; i++) QP.push(+(i / PTS).toFixed(4));
for (let y = 0; y < E.N; y++) {
  const arr = valsByYear[y].map(v => v.reduce((a, b) => a + b, 0)).sort((a, b) => a - b);
  const row = [];
  for (let i = 0; i <= PTS; i++) row.push(arr[Math.min(arr.length - 1, Math.round(i / PTS * (arr.length - 1)))]);
  Q.push(row);
}

// ---- 4. b 拟合 ----
const b = E.ENDS.map(e => Math.log(e.share));
const tsum = E.ENDS.reduce((a, e) => a + e.share, 0);
const want = E.ENDS.map(e => e.share / tsum);
const idx = { face: 0, height: 1, money: 2, talk: 3, muscle: 4, chin: 5 };
function logitOf(e, k, z, o) {
  let x = e.o * o * 1.2 + b[k];
  for (const n in e.f) x += e.f[n] * z[idx[n]] * .8;
  return x;
}
for (let iter = 0; iter < 120; iter++) {
  const acc = new Array(N).fill(0);
  for (let s = 0; s < Z.length; s++) {
    const z = Z[s], o = O[s];
    let mx = -Infinity; const g = [];
    for (let k = 0; k < N; k++) { const v = logitOf(E.ENDS[k], k, z, o); g.push(v); if (v > mx) mx = v; }
    let sum = 0; const pr = g.map(v => { const t = Math.exp(v - mx); sum += t; return t; });
    for (let k = 0; k < N; k++) acc[k] += pr[k] / sum;
  }
  for (let k = 0; k < N; k++) {
    const got = acc[k] / Z.length;
    b[k] += Math.log(Math.max(want[k], 1e-6) / Math.max(got, 1e-9)) * 0.08;
  }
}

const T = { qp: QP, q: Q, mean, sd, osd: +osd.toFixed(4), b: b.map(x => +x.toFixed(4)) };
fs.writeFileSync('tables.js', 'window.TABLES=' + JSON.stringify(T) + ';');
console.log('mean', mean);
console.log('sd', sd);
console.log('osd', T.osd);
console.log('b len', b.length, '(结局数', N, ')');
console.log('written tables.js');
