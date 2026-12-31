/* 효과음 표와 대사 음색. 소리를 내는 코드는 audio.js */
(function (g) {
"use strict";
const SI = "sine", TR = "triangle", SQ = "square", SW = "sawtooth", LP = "lowpass", HP = "highpass", BP = "bandpass";
/* ================= 효과음 =================
 * O(파형, 시작Hz, 끝Hz, 길이, 세기, {t 지연, a 시작시간, vib:[Hz,깊이]})
 * N(필터, 시작Hz, 끝Hz, Q, 길이, 세기, {…}) 잡음 */
const O = (w, f0, f1, d, v, x) => Object.assign({ w, f0, f1, d, v }, x), N = (ft, f0, f1, q, d, v, x) => Object.assign({ w: "noise", ft, f0, f1, q, d, v }, x);
const seq = (w, fs, gap, d, v, t0) => fs.map((f, i) => O(w, f, f, d, v, { t: (t0 || 0) + i * gap }));
const rep = (n, gap, fn) => { const out = []; for (let i = 0; i < n; i++) for (const l of fn(i)) { l.t = (l.t || 0) + i * gap; out.push(l); } return out; };
const FX = {
  step_grass: [N(BP, 2600, 1500, .8, .07, .22), N(HP, 5000, 4000, .5, .04, .08, { t: .03 })],
  step_dirt: [N(LP, 700, 300, .8, .08, .4), O(SI, 110, 70, .05, .15)],
  step_wood: [O(TR, 210, 130, .06, .3), N(BP, 900, 600, 2, .04, .2)],
  step_metal: [O(SQ, 520, 480, .05, .07), O(SI, 1370, 1340, .12, .1), N(HP, 3000, 3000, .7, .03, .12)],
  step_stone: [N(BP, 1500, 900, 1.5, .045, .28), O(SI, 160, 110, .04, .14)],
  swing: [N(BP, 700, 2600, 1.4, .14, .45, { a: .03 })],
  swing2: [N(BP, 1000, 3600, 1.4, .17, .5, { a: .03 }), O(TR, 330, 660, .12, .16, { a: .02 })],
  hit: [O(SQ, 340, 90, .1, .3), N(HP, 1800, 900, .7, .07, .4), O(SI, 1180, 1120, .2, .12)],
  hit_soft: [N(LP, 900, 200, .8, .13, .6), O(SI, 130, 55, .12, .45)],
  clang: [O(SQ, 890, 870, .16, .12), O(SI, 2310, 2280, .35, .16), O(SI, 3470, 3450, .22, .09), N(HP, 4000, 4000, .7, .03, .3)],
  clunk: [O(SQ, 190, 70, .13, .35), O(TR, 620, 410, .1, .25), N(LP, 1600, 500, 1, .08, .4)],
  guard: [O(TR, 260, 170, .1, .4), N(BP, 1300, 700, 1.5, .08, .3)],
  parry: [O(SI, 1568, 1568, .4, .22), O(SI, 2349, 2349, .5, .16, { t: .04 }), N(HP, 5000, 7000, .7, .06, .25)],
  jump: [O(TR, 240, 520, .16, .32)],
  land: [N(LP, 600, 200, .8, .09, .45), O(SI, 120, 60, .08, .3)],
  dust: [N(LP, 1400, 400, .7, .22, .25, { a: .03 })],
  fall: [O(TR, 700, 110, .55, .32), N(BP, 900, 200, 1, .5, .12)],
  hurt: [O(SW, 420, 130, .2, .25), N(LP, 1500, 400, .7, .1, .35)],
  heal: seq(SI, [523, 659, 880], .08, .25, .24),
  repair_tick: [O(TR, 740, 700, .045, .2), N(BP, 3200, 2800, 3, .03, .2)],
  repair_loop: [N(BP, 2300, 2700, 5, .05, .35), O(SQ, 330, 300, .04, .1), O(TR, 740, 700, .04, .14, { t: .07 })],
  repair_done: [...seq(TR, [392, 587, 523, 659, 1047], .085, .28, .24), O(SI, 1568, 1568, .5, .1, { t: .36 })],
  repair_break: [O(SQ, 440, 160, .16, .2), N(BP, 1800, 500, 2, .12, .3)],
  jolt_warn: rep(3, .07, () => [O(SQ, 1400, 1500, .03, .1), N(HP, 5000, 5000, 1, .02, .15)]),
  jolt: [N(BP, 3500, 1200, 3, .22, .5), O(SW, 160, 90, .22, .28, { vib: [60, 60] })],
  expose: [O(SI, 988, 988, .12, .26), O(SI, 1480, 1480, .3, .24, { t: .09 })],
  robot_break: [N(LP, 3500, 250, .8, .5, .6), O(SQ, 240, 40, .4, .28), O(SI, 1900, 700, .35, .1), ...rep(4, .09, i => [N(BP, 2600 - i * 350, 1500, 4, .05, .3, { t: .12 })])],
  pickup: seq(TR, [784, 1175], .06, .12, .24),
  bit: seq(SQ, [1319, 1760], .045, .08, .09),
  item_get: [...seq(TR, [392, 587, 523, 659], .12, .3, .24), ...[784, 988, 1175].map(f => O(SI, f, f, .8, .12, { t: .48 }))],
  ui_move: [O(TR, 660, 660, .035, .18)], ui_ok: seq(TR, [660, 990], .05, .09, .2), ui_cancel: seq(TR, [520, 390], .05, .09, .2),
  ui_open: [N(BP, 1200, 2600, 2, .07, .2), O(TR, 330, 495, .1, .2)],
  save: seq(SI, [587, 740, 880, 1175], .09, .35, .2),
  door: [N(BP, 400, 700, 3, .28, .4, { a: .05 }), O(TR, 130, 80, .1, .4, { t: .26 })],
  lever: [O(SQ, 180, 120, .05, .25), N(BP, 1500, 900, 3, .1, .3, { t: .05 }), O(TR, 95, 70, .12, .5, { t: .15 })],
  valve: rep(3, .11, i => [N(BP, 1100 + i * 200, 1500, 6, .08, .5), O(SW, 300 + i * 40, 340, .06, .08)]),
  water_flow: [N(LP, 900, 1500, .8, 1.3, .35, { a: .3 }), N(BP, 2200, 2600, 1, 1.1, .12, { a: .4 })],
  gate_open: [N(LP, 400, 250, 1, .9, .55, { a: .1 }), O(SW, 62, 48, .9, .22, { a: .1 }), O(TR, 90, 45, .25, .6, { t: .85 })],
  rubble: rep(5, .08, i => [N(LP, 1100 - i * 130, 300, 1, .12, .4)]),
  explode: [N(LP, 2600, 90, .7, .8, .85), O(SI, 120, 32, .6, .6), N(HP, 3000, 1000, .7, .08, .35)],
  slow_on: [O(SI, 880, 220, .55, .3), O(TR, 440, 110, .6, .18), N(LP, 3000, 300, 1, .5, .15)],
  slow_off: [O(SI, 220, 880, .32, .28), O(TR, 110, 440, .32, .16)],
  acid_beep: seq(SQ, [784, 1047], .07, .06, .1),
  acid_repair: [N(BP, 3000, 1800, 4, .12, .3), ...seq(SI, [294, 440, 392, 494], .14, .35, .24, .12)],
  radio: rep(4, .075, i => [N(BP, 2400 + (i % 2) * 900, 1800, 3, .05, .35)]),
  rev: [O(SW, 80, 340, .5, .22, { a: .05 }), N(BP, 500, 1800, 2, .5, .18, { a: .1 })],
  bonk: [O(TR, 320, 95, .14, .5), O(SQ, 160, 80, .07, .2)],
  creak: [O(SW, 330, 410, .2, .12, { a: .04, vib: [27, 60] }), N(BP, 1700, 2100, 8, .18, .3, { a: .04 })],
  slam: [O(SI, 130, 38, .3, .7), N(LP, 1200, 150, .8, .22, .6)],
  toy_wind: rep(4, .06, i => [O(SQ, 900 + i * 60, 880, .02, .12), N(HP, 3500, 3500, 1, .015, .2)]),
  toy_unwind: rep(6, .06, i => [O(SQ, 1100 - i * 110, 700, .03, .1)]),
  root: [N(LP, 500, 1400, 1.5, .3, .5, { a: .05 }), O(TR, 70, 160, .28, .4, { a: .03 })],
  grind: [N(BP, 1500, 2100, 4, .3, .5, { a: .03 }), O(SW, 110, 130, .3, .2, { vib: [35, 25] })],
  drill: [O(SW, 150, 210, .3, .26, { a: .02, vib: [48, 50] }), N(BP, 2400, 2900, 3, .28, .28)],
  erupt: [N(LP, 500, 2600, 1, .35, .7, { a: .04 }), O(SI, 60, 150, .25, .5)],
  stone_kick: [O(TR, 420, 190, .07, .4), N(BP, 1900, 1100, 2, .06, .35)],
  skitter: rep(6, .035, i => [N(BP, 3000 + (i % 3) * 500, 2600, 5, .018, .4)]),
  drop: [O(TR, 900, 180, .22, .2), O(SI, 1250, 1200, .25, .18, { t: .2 }), N(HP, 2500, 2500, 1, .05, .3, { t: .2 })],
  growl: [O(SW, 75, 58, .55, .35, { a: .08, vib: [23, 18] }), N(LP, 500, 300, 2, .5, .3, { a: .08 })],
  roar: [O(SW, 170, 62, .9, .38, { a: .06, vib: [31, 30] }), N(LP, 1800, 400, 1.5, .9, .5, { a: .06 }), O(SQ, 85, 45, .8, .18)],
  tail: [N(BP, 400, 1500, 1, .25, .55, { a: .07 }), O(SI, 100, 45, .2, .5, { t: .2 })],
  clod_hop: [O(SI, 120, 230, .1, .35), N(LP, 800, 500, 1, .08, .25)],
  clod_break: [N(LP, 1500, 300, .8, .18, .6), O(SI, 150, 60, .1, .3)],
  falling_rock: [O(SI, 700, 260, .35, .14), N(LP, 1000, 180, .8, .22, .65, { t: .33 }), O(SI, 110, 45, .2, .5, { t: .33 })],
  gapped_warn: seq(SQ, [880, 880], .08, .045, .12),
  boss_rumble: [N(LP, 160, 110, 1, 1.1, .9, { a: .25 }), O(SI, 44, 38, 1.1, .45, { a: .2 })],
  boss_slam: [O(SI, 110, 27, .6, .85), N(LP, 2200, 80, .8, .55, .75), O(SQ, 70, 35, .2, .25)],
  boss_throw: [N(BP, 250, 1400, .9, .4, .6, { a: .08 }), O(SW, 90, 200, .35, .2, { a: .05 })],
  boss_pull: [N(BP, 1600, 260, 1, .9, .5, { a: .5 }), O(TR, 50, 110, .9, .35, { a: .5 })],
  boss_hurt: [O(SW, 260, 70, .4, .32, { vib: [18, 30] }), N(LP, 2400, 300, 1, .3, .5), O(SQ, 520, 140, .2, .15)],
  shield: [O(SI, 440, 660, .35, .26), O(TR, 880, 1320, .3, .12), N(HP, 3500, 5000, 1, .12, .2)],
  craft: rep(3, .13, i => [O(TR, 520 + i * 90, 480, .06, .3), N(HP, 2800, 2800, 1, .04, .3), O(SI, 1650 + i * 200, 1650, .12, .1)]),
  crossbow_shot: [O(TR, 190, 90, .09, .45), N(BP, 1400, 4200, 1.2, .16, .45), O(SW, 620, 240, .06, .16)],
  crossbow_hit: [O(SI, 1760, 1740, .55, .3), O(SI, 2637, 2620, .4, .16), N(HP, 2500, 1500, .7, .06, .5), O(SQ, 210, 90, .08, .3)],
  capsule: [O(SW, 370, 410, .45, .14, { a: .04, vib: [38, 70] }), O(SQ, 742, 800, .45, .05, { a: .04, vib: [31, 90] })],
  secret: [...seq(SI, [330, 494, 440, 554], .1, .3, .22), O(TR, 1109, 1109, .5, .1, { t: .4 })],
  death: [...seq(TR, [440, 392, 294, 220], .19, .4, .26), O(SI, 110, 55, .9, .35, { t: .6 })],
  throw: [N(BP, 600, 2000, 1.2, .2, .45, { a: .03 }), O(TR, 220, 380, .12, .2)],
  water: [N(BP, 900, 500, 1.2, .3, .5, { a: .01 }), O(SI, 380, 900, .09, .2, { t: .06 }), O(SI, 520, 1200, .07, .14, { t: .16 })],
  wind: [N(BP, 420, 900, 1.6, 1.4, .5, { a: .6 })],
  electric: rep(5, .045, i => [N(BP, 4200 - i * 300, 2500, 4, .035, .5), O(SW, 120, 110, .035, .15)]),
  laser: [O(SW, 1900, 260, .24, .24), O(SI, 2600, 400, .2, .18)],
  // 뒤 섹션에서 쓸 여분
  teleport: [O(SI, 300, 2400, .22, .2), O(SI, 2400, 300, .25, .16, { t: .2 })],
  alarm: rep(2, .32, () => [O(SQ, 740, 740, .14, .13), O(SQ, 554, 554, .14, .13, { t: .16 })]),
  stomp: [O(SI, 95, 40, .16, .6), O(SI, 1150, 1120, .1, .08), N(LP, 900, 200, 1, .1, .4)],
  charge: [O(SW, 110, 880, .8, .18, { a: .3 }), O(SI, 220, 1760, .8, .14, { a: .3 })],
  power_down: [O(SW, 440, 38, 1.1, .24), O(SQ, 220, 30, 1.1, .1)],
  fire: [N(LP, 1300, 700, 1, .5, .5, { a: .08 }), N(HP, 3200, 2600, 1, .3, .1, { a: .05 })]
};
const FX_ALIAS = { block: "guard", break: "robot_break", slow_start: "slow_on", slow_end: "slow_off", item: "pickup", menu_move: "ui_move", menu_ok: "ui_ok", menu_cancel: "ui_cancel", crossbow: "crossbow_shot", explosion: "explode" };
/* 같은 소리를 다시 낼 수 있는 최소 간격(초). 기본 .045 */
const COOL = { repair_loop: .17, repair_tick: .04, talk: .035, wind: 1.1, water_flow: 1.1, boss_rumble: .8, creak: .12, capsule: .35, radio: .25, drill: .2, grind: .2, bit: .03 };
/* 효과음별 음량 맞춤: 브라우저로 잰 값 */
const FXGAIN = { step_grass: 2.66, step_dirt: 1.86, step_wood: 1.16, step_metal: 1.68, step_stone: 2.26, swing: 2.43, swing2: 1.55, hit: 2.19, hit_soft: 1.43, clang: 2.57, clunk: 1.78, guard: 2.26, parry: 1.32, jump: 1.41, land: 1.78, dust: 2.45, fall: 1.14, hurt: 3.35, heal: 0.89, repair_tick: 2.26, repair_loop: 2.02, repair_done: 1.08, repair_break: 2.37, jolt_warn: 2.37, jolt: 2.24, expose: 1.05, robot_break: 1.05, pickup: 1.70, bit: 1.30, item_get: 0.86, ui_move: 2.88, ui_ok: 1.07, ui_cancel: 1.07, ui_open: 2.02, save: 0.88, door: 0.88, lever: 0.65, valve: 2.63, water_flow: 0.52, gate_open: 0.56, rubble: 2.69, explode: 0.85, slow_on: 0.88, slow_off: 1.45, acid_beep: 2.40, acid_repair: 0.93, radio: 2.37, rev: 0.79, bonk: 1.48, creak: 1.32, slam: 0.87, toy_wind: 1.60, toy_unwind: 1.82, root: 0.85, grind: 1.48, drill: 1.16, erupt: 0.82, stone_kick: 1.76, skitter: 1.93, drop: 1.05, growl: 0.42, roar: 0.88, tail: 0.57, clod_hop: 1.35, clod_break: 1.82, falling_rock: 0.65, gapped_warn: 2.92, boss_rumble: 0.36, boss_slam: 0.74, boss_throw: 1.12, boss_pull: 0.53, boss_hurt: 1.58, shield: 1.51, craft: 1.23, crossbow_shot: 1.95, crossbow_hit: 1.16, capsule: 0.83, secret: 1.11, death: 0.71, throw: 1.95, water: 1.06, wind: 0.72, electric: 2.57, laser: 2.14, teleport: 1.29, alarm: 1.07, stomp: 0.98, charge: 0.56, power_down: 1.07, fire: 1.10, talk: 1.91 };

/* 대사 글자 소리: [파형, 기준Hz, 흔들림(반음), 길이] */
const VOICE = {
  aaron: [TR, 420, 2, .045], acid: [SQ, 700, 1, .035], bioment: [SI, 190, 3, .07], medica: [SI, 560, 4, .05], toyrup: [SQ, 880, 7, .03],
  firut: [TR, 300, 3, .045], secon: [TR, 500, 5, .025], terby: [SW, 340, 6, .05], prat: [TR, 160, 2, .06], construp: [SQ, 120, 1, .06],
  dicker: [SW, 210, 3, .04], spanner: [SQ, 610, 3, .03], dinosor: [SW, 80, 2, .08], greedy: [SW, 260, 6, .05], greedy_earth: [SW, 95, 5, .08],
  father: [SI, 150, 1, .08], radio: [SQ, 1150, 9, .02], track: [TR, 640, 4, .04], log: [SI, 280, 3, .06], power_log: [SW, 230, 1, .06], genre: [SQ, 105, 0, .06],
  flain: [SI, 470, 6, .045], skilder: [TR, 135, 2, .05], mischet: [SQ, 760, 8, .028], naro: [SI, 830, 5, .05], narrator: [SI, 330, 0, .03]
};
function voiceOf(who) {
  if (VOICE[who]) return VOICE[who];
  if (!who) return VOICE.narrator;
  let h = 7; for (const c of String(who)) h = (h * 31 + c.charCodeAt(0)) >>> 0; // 등록되지 않은 이름도 늘 같은 목소리
  return [[TR, SQ, SI][h % 3], 140 + h % 700, 1 + (h >> 4) % 6, .03 + (h >> 7) % 4 / 100];
}
const api = { FX, FX_ALIAS, COOL, FXGAIN, VOICE, voiceOf };
const L = g.RW = g.RW || {}; L.AudioLib = L.AudioLib || {}; L.AudioLib.fx = api; if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
