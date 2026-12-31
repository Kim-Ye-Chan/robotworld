/* 악기 만들기. 외부 음원 없이 소리의 재료(배음, 비화성 진동, 잡음)를 계산해 짧은 샘플을 굽는다.
 * bank.get("piano", 60) → {ch:[Float32Array…], rate, m 원음 MIDI, loop 이음매 없는 되풀이 여부}
 * 이어지는 악기는 PADsynth(배음마다 폭을 주고 역푸리에 변환)라서 여럿이 켜는 울림이 나고 반복 이음매가 없다.
 * 뜯거나 치는 악기는 진동 방식마다 따로 줄어드는 사인의 합이다. DOM이 필요 없어 node에서 그대로 시험한다. */
(function (g) {
"use strict";
const RATE = 32000, N = 65536, hz = m => 440 * Math.pow(2, (m - 69) / 12);
let seed = 1; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296, sr = () => rnd() * 2 - 1;
const reseed = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; seed = h; };
/* 귀가 느끼는 크기(A 가중). 음역과 악기가 달라도 같은 세기로 들리게 맞춘다 */
const ear = f => { const q = f * f; return 1.2589 * (148693636 * q * q) / ((q + 424.36) * Math.sqrt((q + 11599.29) * (q + 544496.41)) * (q + 148693636)); };

/* 제자리 역푸리에 변환. 실수부는 왼쪽, 허수부는 오른쪽 소리가 된다 */
const TW = {};
function ifft(re, im) {
  const n = re.length; let t = TW[n]; if (!t) { t = TW[n] = [new Float64Array(n / 2), new Float64Array(n / 2)]; for (let i = 0; i < n / 2; i++) { t[0][i] = Math.cos(2 * Math.PI * i / n); t[1][i] = Math.sin(2 * Math.PI * i / n); } }
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
  for (let len = 2; len <= n; len <<= 1) { const h = len >> 1, st = n / len; for (let i = 0; i < n; i += len) for (let k = 0, w = 0; k < h; k++, w += st) { const a = i + k, b = a + h, c = t[0][w], s = t[1][w], x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
}
/* 울림통: [가운데Hz, 폭(옥타브), 세기]의 합 */
const body = (f, fs, base) => { let s = base; for (const [c, w, a] of fs) { const x = Math.log2(f / c) / w; s += a * Math.exp(-x * x); } return s; };
const VIOLIN = [[290, .4, .7], [480, .35, .9], [1100, .5, .6], [2700, .5, .8]], CELLO = [[110, .5, .5], [230, .4, .9], [420, .5, .8], [1300, .6, .6]], HORN = [[430, .8, 1.2]], REED = [[900, .6, 1], [2300, .5, .5]], VOX = [[560, .28, 1.3], [980, .25, .8], [2600, .3, .35]];
/* 이어지는 악기. h(n, f) n번째 배음의 세기, bw 배음의 폭(센트), air 숨소리, det 여러 벌로 어긋나게(센트) */
const HELD = {
  strings: { h: (n, f) => Math.pow(n, -1.05) * body(f, VIOLIN, .35), bw: 17, air: .004, top: 8500 },
  cello:   { h: (n, f) => Math.pow(n, -.95) * body(f, CELLO, .35), bw: 12, air: .005, top: 6000 },
  fiddle:  { h: (n, f) => Math.pow(n, -.9) * body(f, VIOLIN, .4), bw: 5, air: .008, top: 9000 },
  flute:   { h: n => [0, 1, .42, .2, .07, .035, .015, .008][n] || 0, bw: 3.5, air: .035, top: 7000 },
  clar:    { h: (n, f) => (n % 2 ? Math.pow(n, -1.1) : .09 * Math.pow(n, -.6)) * Math.exp(-f / 3200), bw: 3, air: .008, top: 7000 },
  brass:   { h: (n, f) => Math.pow(n, -.75) * body(f, HORN, .3) * Math.exp(-f / 2300), bw: 6, air: .004, top: 7000 },
  accord:  { h: (n, f) => Math.pow(n, -.85) * body(f, REED, .45) * Math.exp(-f / 4500), bw: 2.5, det: [-6, 5], air: .006, top: 8000 },
  organ:   { h: n => [0, 1, .7, .45, .35, .06, .2, 0, .14][n] || 0, bw: 3, sub: .4, air: .008, top: 7000 },
  lead8:   { h: (n, f) => Math.pow(n, -1) * Math.exp(-f / 2600), bw: 4, det: [-7, 0, 8], top: 7500 },
  pad:     { h: (n, f) => Math.pow(n, -1.25) * body(f, VOX, .3), bw: 30, air: .012, top: 5000 },
  dark:    { h: (n, f) => Math.pow(n, -1) * body(f, CELLO, .3) * Math.exp(-f / 1700), bw: 22, air: .006, top: 4000 }
};
function held(I, f0) {
  const re = new Float64Array(N), im = new Float64Array(N), df = RATE / N, add = (b, a) => { // 양쪽 귀에 서로 다른 위상
    if (b < 1 || b >= N / 2) return; const p = rnd() * 6.2832, q = p + sr() * 1.5, lr = a * Math.cos(p), li = a * Math.sin(p), rr = a * Math.cos(q), ri = a * Math.sin(q);
    re[b] += lr - ri; im[b] += li + rr; re[N - b] += lr + ri; im[N - b] += rr - li; };
  let loud = 0; const top = Math.min(I.top, 15000);
  for (const d of I.det || [0]) for (let n = I.sub ? 0 : 1; n < 90; n++) {
    const f = (n || .5) * f0 * Math.pow(2, d / 1200); if (f > top) break; const a = n ? I.h(n, f) : I.sub; if (a < 1e-4) continue;
    const w = Math.max(.6, (Math.pow(2, I.bw / 1200) - 1) * f / df), c = f / df, R = Math.ceil(w * 2.6); let e = 0; const g = []; for (let k = -R; k <= R; k++) { const b = Math.round(c) + k, x = (b - c) / w, v = Math.exp(-x * x); g.push([b, v]); e += v * v; }
    for (const [b, v] of g) add(b, a * v / Math.sqrt(e)); loud += a * a * Math.pow(ear(f), 2);
  }
  if (I.air) for (let b = Math.round(f0 * .8 / df); b < 9000 / df; b += 1) { const f = b * df; add(b, I.air * .045 * Math.exp(-Math.pow(Math.log2(f / Math.max(1400, f0 * 2)) / 1.5, 2)) * rnd()); }
  ifft(re, im); const k = .16 / Math.sqrt(loud) / Math.SQRT2, L = new Float32Array(N), Q = new Float32Array(N); let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(re[i]), Math.abs(im[i])); const s = Math.min(k, .9 / pk);
  for (let i = 0; i < N; i++) { L[i] = re[i] * s; Q[i] = im[i] * s; } return [L, Q];
}

/* 뜯고 치는 악기: 진동 방식 [배음비, 세기, 60dB 줄어드는 초]의 목록과 때리는 잡음 */
const string = (f, o) => { const v = []; for (let n = 1; n < o.n; n++) { const r = n * Math.sqrt(1 + (o.B || 0) * n * n), a = Math.abs(Math.sin(Math.PI * n * o.at)) * Math.pow(n, -o.p) * Math.exp(-n * f / o.cut); if (r * f > 14000 || a < 1e-4) continue; const T = o.T * Math.pow(220 / f, o.k || .5) / (1 + (o.damp || .2) * (n - 1)); v.push([r, a, T]); if (o.two) v.push([r * (1 + o.two), a * .6, T * 1.7]); } return v; };
const HIT = {
  piano:    { v: f => string(f, { n: 28, B: .00035, at: .13, p: .75, cut: 2600, T: 5.5, damp: .22, two: .0007 }), len: 3.2, knock: [.05, 700, .02], soft: .004 },
  harp:     { v: f => string(f, { n: 18, at: .28, p: 1.1, cut: 3200, T: 3.2, damp: .5 }), len: 2.4, knock: [.03, 1800, .006], soft: .003 },
  pluck:    { v: f => string(f, { n: 26, B: .0001, at: .17, p: .8, cut: 3600, T: 1.9, damp: .3, two: .0011 }), len: 1.7, knock: [.06, 2600, .006], soft: .0012 },
  bass:     { v: f => string(f, { n: 24, at: .2, p: .55, cut: 900, T: 1.5, damp: .16, k: .2 }), len: 1.6, knock: [.05, 500, .02], soft: .004 },
  musicbox: { v: f => [[1, 1, 2.2], [1.003, .35, 2.8], [2.01, .1, .9], [6.27, .16, .35], [3.02, .05, .6]], len: 2.4, knock: [.05, 5200, .004], soft: .0008 },
  vibes:    { v: f => [[1, 1, 3.4], [1.0012, .4, 3.8], [3.98, .16, 1.1], [9.9, .05, .25]], len: 3, knock: [.02, 1500, .008], soft: .003 },
  marimba:  { v: f => [[1, 1, .8], [3.93, .3, .28], [9.3, .1, .1]], len: .9, knock: [.09, 900, .012], soft: .0015 },
  glass:    { v: f => [[1, 1, 3.2], [1.004, .5, 3.6], [2.32, .3, 2.2], [4.25, .14, 1.2], [6.63, .05, .6]], len: 3, knock: [.01, 4000, .01], soft: .02 },
  steel:    { v: f => [[1, 1, 1.5], [1.006, .4, 1.8], [2.756, .55, .9], [5.404, .32, .5], [8.933, .16, .22]], len: 1.6, knock: [.12, 3800, .006], soft: .0006 }, // 울리는 렌치: 두 끝이 자유로운 쇠막대
  radio:    { v: f => string(f, { n: 10, at: .3, p: .7, cut: 2400, T: 2.2, damp: .2 }), len: 1.8, knock: [.05, 2400, .01], soft: .006, radio: true },
  timp:     { v: f => [[1, 1, 1.9], [1.5, .75, 1.4], [1.98, .5, 1], [2.44, .35, .8], [2.9, .2, .5], [.85, .3, .3]], len: 2, knock: [.35, 420, .03], soft: .002 }
};
function ring(out, f, a, T, from) { // 줄어드는 사인 하나(되먹임 계산이라 빠르다)
  const w = 2 * Math.PI * f / RATE, r = Math.pow(.001, 1 / (T * RATE)), c = 2 * r * Math.cos(w), q = r * r; let ph = sr() * .4, y1 = a * Math.sin(ph - w) / r, y2 = a * Math.sin(ph - 2 * w) / q;
  const end = Math.min(out.length, (from || 0) + Math.ceil(T * RATE * 1.3)); for (let i = from || 0; i < end; i++) { const y = c * y1 - q * y2; out[i] += y; y2 = y1; y1 = y; }
}
function puff(out, a, cut, T, from, hp) { let y = 0, z = 0; const k = 1 - Math.exp(-2 * Math.PI * cut / RATE), d = Math.exp(-6.9 / (T * RATE)), h = hp ? 1 - Math.exp(-2 * Math.PI * hp / RATE) : 0; let e = a / Math.sqrt(k); for (let i = from || 0; i < out.length && e > 1e-5; i++) { y += (sr() - y) * k; z += (y - z) * h; out[i] += (y - z) * e; e *= d; } }
const finish = (x, soft, tail) => { const s = Math.max(1, Math.round(soft * RATE)), t = Math.round((tail || .15) * RATE), n = x.length; for (let i = 0; i < s; i++) x[i] *= .5 - .5 * Math.cos(Math.PI * i / s); for (let i = 0; i < t; i++) x[n - 1 - i] *= i / t; return x; };
function hit(I, f0) {
  const x = new Float32Array(Math.round(I.len * RATE)); let loud = 0; const v = I.v(f0); for (const [r, a] of v) if (r * f0 < 14500) loud += Math.pow(a * ear(r * f0), 2); const k = .34 / Math.sqrt(loud);
  for (const [r, a, T] of v) if (r * f0 < 14500) ring(x, r * f0, a * Math.min(k, 1.1), T); if (I.knock) puff(x, I.knock[0], I.knock[1], I.knock[2] * 6);
  if (I.radio) { let lo = 0, hi = 0; for (let i = 0; i < x.length; i++) { const y = x[i]; hi += (y - hi) * .42; lo += (hi - lo) * .085; x[i] = Math.tanh((hi - lo) * 3.4) * .5; } } // 좁은 스피커
  let pk = 0; for (const y of x) pk = Math.max(pk, Math.abs(y)); if (pk > .95) for (let i = 0; i < x.length; i++) x[i] *= .95 / pk; return [finish(x, I.soft)];
}

/* 타악과 공구. 한 번씩만 울린다 */
const drop = (x, f0, f1, tau, a, T) => { let p = 0; const d = Math.exp(-6.9 / (T * RATE)); let e = a; for (let i = 0; i < x.length; i++) { p += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-i / (tau * RATE))) / RATE; x[i] += Math.sin(p) * e; e *= d; } };
const modes = (x, f, vs, from) => { for (const [r, a, T] of vs) ring(x, f * r, a, T, from); };
const DRUM = {
  k: [.7, x => { drop(x, 150, 58, .03, .75, .6); drop(x, 260, 118, .02, .35, .28); puff(x, .22, 900, .05); }],
  K: [1.8, x => { drop(x, 120, 44, .06, .7, 1.6); drop(x, 190, 88, .05, .4, .9); puff(x, .3, 500, .25); }],
  s: [.4, x => { modes(x, 186, [[1, .3, .16], [1.59, .2, .1]]); puff(x, .42, 6500, .26, 0, 900); }],
  h: [.12, x => { modes(x, 5200, [[1, .05, .06], [1.34, .05, .05], [1.71, .04, .04]]); puff(x, .3, 12000, .06, 0, 5200); }],
  y: [2.2, x => { const n = x.length; let z = 0; for (let i = 0; i < n; i++) { const u = i / n, w = sr(); z += (w - z) * .35; x[i] = (w - z) * .5 * Math.pow(u, 2.6) * (u > .96 ? (1 - u) / .04 : 1); } modes(x, 640, [[1, .02, 2]]); }],
  Y: [2.4, x => { modes(x, 410, [[1, .05, 1.6], [2.31, .06, 1.9], [3.87, .06, 1.7], [5.2, .05, 1.3], [7.9, .04, 1]]); puff(x, .5, 9000, 1.7, 0, 2200); }],
  t: [.35, x => { drop(x, 260, 178, .02, .55, .3); modes(x, 178, [[2.2, .15, .1]]); puff(x, .2, 2400, .03); }],
  T: [.8, x => { drop(x, 165, 84, .035, .7, .65); drop(x, 250, 146, .03, .3, .35); puff(x, .2, 1200, .05); }],
  w: [.2, x => { modes(x, 640, [[1, .5, .09], [2.57, .22, .05]]); puff(x, .16, 2600, .02); }],
  v: [.12, x => { modes(x, 1650, [[1, .28, .05], [1.7, .16, .03]]); puff(x, .2, 5000, .02); }],
  x: [.14, x => { puff(x, .34, 9000, .11, 0, 3600); finish(x, .018, .02); }],
  g: [1.8, x => { drop(x, 74, 46, .1, .5, 1.7); drop(x, 150, 97, .1, .2, 1.2); puff(x, .5, 170, 1.5); finish(x, .05); }],
  c: [.9, x => { modes(x, 742, [[1, .3, .55], [1.47, .24, .4], [2.09, .22, .32], [2.94, .14, .2], [4.1, .08, .12]]); puff(x, .2, 7000, .02, 0, 1800); }], // 렌치로 파이프를
  a: [1.3, x => { modes(x, 1180, [[1, .4, 1.1], [1.52, .22, .8], [2.76, .24, .6], [4.3, .1, .3]]); modes(x, 210, [[1, .3, .12]]); puff(x, .3, 9000, .015, 0, 2500); }], // 모루에 망치
  q: [.34, x => { for (let i = 0; i < 6; i++) { const t = Math.round((.012 + i * .046) * RATE); modes(x, 2300 + i * 60, [[1, .16, .03], [1.63, .1, .02]], t); puff(x, .12, 8000, .012, t, 2000); } }], // 톱니 손잡이
  p: [.6, x => { puff(x, .3, 5200, .4, 0, 1100); drop(x, 95, 62, .03, .45, .2); finish(x, .012); }], // 증기 피스톤
  r: [.5, x => { let z = 0, e = 0; for (let i = 0; i < x.length; i++) { if (rnd() < .0035) e = .3 + rnd() * .7; e *= .985; const w = sr(); z += (w - z) * .5; x[i] = (z * e * .55 + (w - z) * .035) * (1 - i / x.length); } finish(x, .004); }], // 라디오 잡음
  R: [4, x => { let z = 0, y = 0, e = 0; for (let i = 0; i < x.length; i++) { if (rnd() < .0012) e = rnd(); e *= .99; const w = sr(); z += (w - z) * .45; y += (z - y) * .1; const u = i / x.length; x[i] = (z - y) * (.1 + e * .4) * Math.min(1, u * 8, (1 - u) * 4); } }], // 길게 깔리는 잡음
  n: [.5, x => { for (const [t, a] of [[0, 1], [.06, .7], [.1, .8]]) modes(x, 3900 + t * 900, [[1, .06 * a, .05], [1.13, .05 * a, .05]], Math.round(t * RATE)); finish(x, .01); }] // 풀벌레
};
const memo = new Map(), STEP = 5;
/* 음역마다 하나씩만 굽고 사이의 음은 빠르기로 옮긴다 */
const zone = (inst, m) => DRUM[inst.slice(2)] && inst[1] === ":" ? 60 : Math.round(m / STEP) * STEP;
function get(inst, m) {
  const z = zone(inst, m), key = inst + z; let s = memo.get(key); if (s) return s; reseed(key);
  if (inst[1] === ":") { const D = DRUM[inst.slice(2)], x = new Float32Array(Math.round(D[0] * RATE)); D[1](x); let pk = 0; for (const y of x) pk = Math.max(pk, Math.abs(y)); if (pk > .95) for (let i = 0; i < x.length; i++) x[i] *= .95 / pk; s = { ch: [finish(x, .0006, .03)], rate: RATE, m: z, loop: false }; }
  else if (HELD[inst]) s = { ch: held(HELD[inst], hz(z)), rate: RATE, m: z, loop: true };
  else if (HIT[inst]) s = { ch: hit(HIT[inst], hz(z)), rate: RATE, m: z, loop: false };
  else return null;
  memo.set(key, s); return s;
}
const api = { get, zone, has: (i, m) => memo.has(i + zone(i, m)), names: [...Object.keys(HELD), ...Object.keys(HIT), ...Object.keys(DRUM).map(k => "d:" + k)], held: i => !!HELD[i], drum: k => !!DRUM[k], ear, hz, RATE };
const L = g.RW = g.RW || {}; L.AudioLib = L.AudioLib || {}; L.AudioLib.bank = api; if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
