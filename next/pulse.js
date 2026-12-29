/* Listens to a whole song at once and writes down what the lights need: every beat, where the bars start, how full each bar is, and where it drops.
   The same code maps my own songs ahead of time and the playlist songs while they load. */
function pulse(x, sr, given) { // x: the song in mono, around 22 kHz is plenty. given: beats already known
  const N = 1024, H = Math.round(sr / 86), n = Math.max(8, Math.floor((x.length - N) / H)), T = i => (i * H + N / 2) / sr, fps = sr / H;
  // a plain FFT
  const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), win = new Float32Array(N), rev = new Uint16Array(N), bits = Math.log2(N);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N) }
  for (let i = 0; i < N; i++) { win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < bits; b++) r |= (i >> b & 1) << (bits - 1 - b); rev[i] = r }
  const re = new Float32Array(N), im = new Float32Array(N);
  const fft = o => { for (let i = 0; i < N; i++) { re[rev[i]] = x[o + i] * win[i]; im[i] = 0 } for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, q = N / s; for (let i = 0; i < N; i += s) for (let j = 0; j < h; j++) { const a = i + j, b = a + h, c = cos[j * q], d = sin[j * q], u = re[b] * c - im[b] * d, v = re[b] * d + im[b] * c; re[b] = re[a] - u; im[b] = im[a] - v; re[a] += u; im[a] += v } } };
  // 36 bands, evenly spread for the ear
  const B = 36, edge = Array.from({ length: B + 1 }, (_, i) => Math.max(1, Math.round(40 * (9500 / 40) ** (i / B) / sr * N))); for (let i = 1; i <= B; i++) edge[i] = Math.max(edge[i], edge[i - 1] + 1);
  const S = new Float32Array(n * B), E = new Float32Array(n), low = new Float32Array(n), mid = new Float32Array(n), high = new Float32Array(n), k = f => Math.max(1, Math.round(f / sr * N)), L0 = k(35), L1 = k(150), M0 = k(300), M1 = k(3000), H0 = k(5000), H1 = Math.min(N / 2, k(10500));
  for (let i = 0; i < n; i++) {
    fft(i * H); let e = 0, l = 0, m = 0, h = 0;
    for (let b = 0; b < B; b++) { let s = 0; for (let q = edge[b]; q < edge[b + 1] && q < N / 2; q++) s += re[q] * re[q] + im[q] * im[q]; S[i * B + b] = Math.log1p(8 * Math.sqrt(s / (edge[b + 1] - edge[b]))); e += s }
    for (let q = L0; q <= L1; q++) l += Math.hypot(re[q], im[q]); for (let q = M0; q < M1; q++) m += Math.hypot(re[q], im[q]); for (let q = H0; q < H1; q++) h += Math.hypot(re[q], im[q]);
    E[i] = Math.sqrt(e); low[i] = l; mid[i] = m; high[i] = h;
  }
  // what is new from one moment to the next
  const on = new Float32Array(n), kick = new Float32Array(n);
  for (let i = 2; i < n; i++) { let s = 0, l = 0; for (let b = 0; b < B; b++) { const d = S[i * B + b] - Math.max(S[(i - 1) * B + b], S[(i - 2) * B + b]) * .98; if (d > 0) { s += d; if (b < 8) l += d } } on[i] = s; kick[i] = l }
  const level = a => { const w = Math.round(fps * .7), out = new Float32Array(n); let s = 0; for (let i = -w; i < n; i++) { if (i + w < n) s += a[i + w]; if (i - w > 0) s -= a[i - w - 1]; if (i >= 0) out[i] = s / (Math.min(n - 1, i + w) - Math.max(0, i - w) + 1) } return out };
  const avg = level(on), o = new Float32Array(n); let sd = 0; for (let i = 0; i < n; i++) { o[i] = Math.max(0, on[i] - avg[i] * .9); sd += o[i] * o[i] } sd = Math.sqrt(sd / n) || 1; for (let i = 0; i < n; i++) o[i] /= sd;
  // how fast it is
  const lo = Math.round(fps * 60 / 190), hi = Math.round(fps * 60 / 58), ac = new Float32Array(hi * 4 + 2); for (let l = 1; l < ac.length; l++) { let s = 0; for (let i = l; i < n; i++) s += o[i] * o[i - l]; ac[l] = s / (n - l) }
  let best = lo, top = -1; const at = l => { const i = Math.floor(l), f = l - i; return i + 1 < ac.length ? ac[i] * (1 - f) + ac[i + 1] * f : 0 };
  for (let l = lo; l <= hi; l += .25) { const w = Math.exp(-.5 * (Math.log2(l / fps / .50) / .55) ** 2), s = (at(l) + .6 * at(l * 2) + .4 * at(l * 4) * (l * 4 < ac.length) + .25 * at(l * 3) * (l * 3 < ac.length)) * w; if (s > top) { top = s; best = l } }
  // follow it from the first beat to the last
  const C = new Float32Array(n), P = new Int32Array(n).fill(-1), a0 = Math.round(best * .55), a1 = Math.round(best * 1.9), pen = new Float32Array(a1 + 1); for (let d = a0; d <= a1; d++) pen[d] = -90 * Math.log(d / best) ** 2;
  const sm = i => .5 * o[i] + .25 * ((o[i - 1] || 0) + (o[i + 1] || 0));
  for (let i = 0; i < n; i++) { let m = 0, p = -1; for (let d = a0; d <= a1 && d <= i; d++) { const s = C[i - d] + pen[d]; if (s > m) { m = s; p = i - d } } C[i] = sm(i) + m; P[i] = p }
  let e = n - 1; for (let i = Math.max(0, n - Math.round(best * 1.5)); i < n; i++) if (C[i] > C[e] || e === n - 1 && C[i] >= C[e]) e = i;
  const F = []; for (let i = e; i >= 0; i = P[i]) F.unshift(i);
  const gaps = F.slice(1).map((f, i) => f - F[i]).sort((a, b) => a - b), g = (gaps[gaps.length >> 1] || best) / fps, end = x.length / sr;
  let b = F.map(i => { const a = o[i - 1] || 0, c = o[i], d = o[i + 1] || 0, q = a - 2 * c + d; return T(i + (Math.abs(q) > 1e-6 ? Math.max(-.5, Math.min(.5, .5 * (a - d) / q)) : 0)) });
  const full = []; let q = b[0]; while (q - g > 0) { q -= g; full.unshift(q) } b.forEach((t, i) => { if (i) { const m = Math.max(1, Math.round((t - b[i - 1]) / g)); for (let j = 1; j < m; j++) full.push(b[i - 1] + (t - b[i - 1]) * j / m) } full.push(t) }); q = b[b.length - 1]; while ((q += g) < end) full.push(q); b = given || full.map(t => t + .02);
  // which beat is the "one": where the bass lands and the harmony turns
  const I = t => Math.max(0, Math.min(n - 1, Math.round((t * sr - N / 2) / H))), mean = (i0, i1) => { const v = new Float32Array(B); for (let i = i0; i < i1; i++) for (let c = 0; c < B; c++) v[c] += S[i * B + c]; for (let c = 0; c < B; c++) v[c] /= Math.max(1, i1 - i0); return v };
  const M = b.map((t, i) => mean(I(t), Math.max(I(t) + 1, I(b[i + 1] ?? end)))), turn = b.map((_, i) => { if (i < 2 || i > b.length - 3) return 0; let s = 0; for (let c = 0; c < B; c++) s += Math.abs(M[i][c] + M[i + 1][c] - M[i - 1][c] - M[i - 2][c]); return s }), hit = b.map(t => { const i = I(t); return Math.max(kick[i - 1] || 0, kick[i], kick[i + 1] || 0) });
  const nz = a => { const m = a.reduce((s, v) => s + v, 0) / a.length || 1; return a.map(v => v / m) }, tu = nz(turn), hk = nz(hit), one = [0, 0, 0, 0]; b.forEach((_, i) => { one[i % 4] += Math.min(4, tu[i]) + .7 * Math.min(4, hk[i]) }); const down = one.indexOf(Math.max(...one));
  // how full each bar is, against the fullest part of the song
  const bars = []; for (let i = down - 4; i < b.length; i += 4) { const t0 = b[Math.max(0, i)] ?? 0, t1 = b[i + 4] ?? end; if (t1 <= 0 || i + 4 <= 0) continue; const i0 = I(t0), i1 = Math.max(i0 + 1, I(t1)); let s = 0, l = 0, hh = 0, oo = 0; for (let j = i0; j < i1; j++) { s += E[j]; l += low[j]; hh += high[j]; oo += on[j] } const m = i1 - i0; bars.push({ i, t: t0, s: s / m, l: l / m, h: hh / m, o: oo / m }) }
  const pc = (key, p) => { const a = bars.map(v => v[key]).sort((u, v) => u - v); return a[Math.min(a.length - 1, Math.floor(p * a.length))] || 1e-6 }, ref = { s: pc('s', .9), l: pc('l', .9), h: pc('h', .9), o: pc('o', .9) };
  for (const v of bars) v.f = .40 * Math.min(1.1, v.s / ref.s) + .25 * Math.min(1.1, v.l / ref.l) + .15 * Math.min(1.1, v.h / ref.h) + .20 * Math.min(1.1, v.o / ref.o);
  const f = bars.map((v, i) => { const a = [bars[i - 1]?.f ?? v.f, v.f, bars[i + 1]?.f ?? v.f].sort((p, q) => p - q); return .5 * a[1] + .5 * v.f }), lv = f.map(v => v > .80 ? 3 : v > .62 ? 2 : v > .40 ? 1 : 0), drops = [];
  for (let i = 1; i < lv.length; i++) { const was = (f[i - 1] + (f[i - 2] ?? f[i - 1])) / 2, now = (f[i] + (f[i + 1] ?? f[i])) / 2; if (now - was > .17 && lv[i] >= 2 && (!drops.length || i - drops[drops.length - 1] > 5)) drops.push(i) }
  // loudness of lows, middles and highs, twenty times a second
  const env = a => { const m = Math.floor(end * 20), v = new Float32Array(m); for (let i = 0; i < m; i++) { const j = I(i / 20); v[i] = Math.max(a[Math.max(0, j - 1)], a[j], a[Math.min(n - 1, j + 1)], a[Math.min(n - 1, j + 2)]) } const r = Float32Array.from(v).sort()[Math.floor(m * .97)] || 1; return Array.from(v, z => Math.min(1, z / r) ** .7) };
  const pk = [], hits = []; for (let i = 3; i < n - 3; i++) { let ok = o[i] > .6; for (let j = -7; j <= 7 && ok; j++) if (o[i + j] > o[i] || o[i + j] === o[i] && j < 0) ok = false; if (ok) pk.push(i) } const r9 = pk.map(i => o[i]).sort((p, q) => p - q)[Math.floor(pk.length * .95)] || 1; for (const i of pk) { const v = Math.min(9, Math.round(o[i] / r9 * 9)); if (v > 2) hits.push([T(i) + .02, v]) }
  return { g, b, hits, one: down, bars: bars.map(v => v.i), lv, drops, l: env(low), m: env(mid), h: env(high), d: end };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => { try { postMessage({ id: e.data.id, map: pulse(e.data.x, e.data.sr) }) } catch (err) { postMessage({ id: e.data.id, error: String(err) }) } };
if (typeof module !== 'undefined') module.exports = pulse;
