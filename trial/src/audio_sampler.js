/* 새 악보(audio_score)와 악기(audio_bank)를 잇는다. audio.js의 재생기가 부른다.
 * LIB.song(id) → 재생기가 읽는 곡 {id, events, seconds, loop, rev, gain, need}, LIB.sampler(E, group) → 샘플 하나를 울리는 함수
 * 곡마다의 gain은 시험용 계산(LIB.level)으로 평균 음량을 맞춘 값이다. 사람 귀로 맞춘 값이 아니다 */
(function (g) {
"use strict";
const Q = g.RW = g.RW || {}, LIB = Q.AudioLib = Q.AudioLib || {}, node = typeof module !== "undefined" && module.exports;
if (node) { if (!LIB.bank) require("./audio_bank.js"); if (!LIB.score) require("./audio_score.js"); }
const PART = { lead: .5, counter: .27, pad: .17, arp: .22, bass: .42, ost: .24, drums: .4 }, PAN = { counter: -.28, arp: .3, ost: -.18, pad: .1 };
const GAIN = /*GAIN*/{"prologue_1":1,"prologue_2":0.8,"prologue_3":0.84,"prologue_4":0.72,"prologue_5":0.91,"prologue_6":2.98,"battle_in":0.77,"boss_in":0.78,"battle":0.82,"repair":0.69,"win_fix":0.87,"win_break":0.75,"title":1.26,"cabin":0.61,"forest":1.02,"village":1,"tunnel":0.75,"boss_greedy":0.73,"alone":0.91,"forest_deep":0.74,"greenhouse":0.86,"village_night":0.64,"tunnel_rest":0.84,"greedy_final":0.77,"ending":0.68,"undersea":0.73,"johnny_ho":0.93,"island":1.12,"base":0.75,"industrial":0.73,"midair":1.22,"factory":1.1,"space_lab":0.9,"space":0.79,"mars":0.97,"second_earth":0.95,"ending_true":1.15,"ending_normal":0.83,"prison":0.73,"junkyard":0.98,"glitch":1.11,"boss_genre":0.89,"boss_power_log":0.81,"boss_track":0.89,"boss_skilder":0.89,"boss_naro":0.96,"game_over":0.78,"sea":0.83}/*GAIN*/, memo = {};
LIB.hasSong = id => LIB.score.themes.includes(id);
LIB.song = id => {
  if (memo[id]) return memo[id]; const s = LIB.score.score(id), seen = new Set(), need = [];
  for (const e of s.events) { const m = e.m || 60, k = e.i + "|" + LIB.bank.zone(e.i, m); if (!seen.has(k)) { seen.add(k); need.push([e.i, m]); } }
  return (memo[id] = { id, sampled: true, events: s.events, seconds: s.seconds, loop: s.loop, rev: s.rev * .8, gain: GAIN[id] || 1, need });
};
// 한 번에 ms만큼만 굽는다. 다 구웠으면 참
LIB.bake = (s, ms) => { const t = Date.now(); while (s.need.length) { LIB.bank.get(...s.need[0]); s.need.shift(); if (Date.now() - t >= ms) return !s.need.length; } return true; };
const shape = (e, s) => { const held = LIB.bank.held(e.i), rate = Math.pow(2, ((e.m || 60) - s.m) / 12), full = s.ch[0].length / s.rate / rate, drum = e.p === "drums"; return { held, rate, a: held ? (e.p === "pad" ? Math.min(.3, e.len * .3) : Math.min(.06, e.len * .3)) : .002, hold: held ? e.len : drum ? full : Math.min(full, Math.max(.3, e.len * 1.25)), r: held ? (e.p === "pad" ? .5 : .16) : drum ? .02 : .22, full }; };
LIB.sampler = (E, group) => {
  const ctx = E.ctx, bufs = new Map();
  return (e, t, dest) => {
    const s = LIB.bank.get(e.i, e.m || 60); if (!s) return; let b = bufs.get(s); if (!b) { b = ctx.createBuffer(s.ch.length, s.ch[0].length, s.rate); s.ch.forEach((x, i) => b.getChannelData(i).set(x)); bufs.set(s, b); }
    const h = shape(e, s), q = group(), env = q.add(ctx.createGain()), n = ctx.createBufferSource(), v = e.v * (PART[e.p] || .3), end = t + (h.held ? h.hold + h.r : Math.min(h.full, h.hold + h.r));
    n.buffer = b; n.playbackRate.value = h.rate; n.loop = !!s.loop; env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(v, t + h.a); env.gain.setValueAtTime(v, Math.max(t + h.a, Math.min(t + h.hold, end - .01))); env.gain.linearRampToValueAtTime(0, end); n.connect(env);
    if (PAN[e.p] && ctx.createStereoPanner) { const p = q.add(ctx.createStereoPanner()); p.pan.value = PAN[e.p]; env.connect(p); p.connect(dest); } else env.connect(dest); q.src(n, t, end + .02);
  };
};
// 시험용: 잔향 없이 섞어 평균 음량과 최대값을 잰다
LIB.level = (id, sec = 40) => {
  const R = 16000, s = LIB.score.score(id), N = Math.ceil(Math.min(sec, s.seconds) * R), out = new Float32Array(N), g0 = GAIN[id] || 1;
  for (const e of s.events) { const at = e.at * R | 0; if (at >= N) break; const b = LIB.bank.get(e.i, e.m || 60); if (!b) throw new Error("없는 악기 " + e.i); const h = shape(e, b), x = b.ch[0], step = h.rate * b.rate / R, len = Math.min(N - at, (h.hold + h.r) * R | 0), v = e.v * (PART[e.p] || .3) * g0;
    for (let i = 0; i < len; i++) { let p = i * step; if (p >= x.length) { if (!b.loop) break; p %= x.length; } const T = i / R; out[at + i] += x[p | 0] * v * (T < h.a ? T / h.a : T > h.hold ? Math.max(0, 1 - (T - h.hold) / h.r) : 1); } }
  let q = 0, pk = 0; for (const y of out) { q += y * y; pk = Math.max(pk, Math.abs(y)); } return { db: 10 * Math.log10(q / N + 1e-12), peak: pk };
};
if (node) module.exports = LIB;
})(typeof window !== "undefined" ? window : globalThis);
