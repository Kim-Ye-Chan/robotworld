// 주요 인물의 서사를 플레이로 잇는다. 맵에 들어설 때 자리를 놓고, 가까이 가면 한 번씩 벌어진다
(function (g) {
  'use strict'; const RW = g.RW, X = RW.Scripts, U = RW.U, T = 32, say = id => ({ say: id });
  const trk = f => f.acid_repaired && f.met_track && !f.broke_track && !f.hostile, mis = f => f.repaired_mischet && !f.blackout_done, kind = f => !f.hostile;
  // 막히지 않은 가장 가까운 자리
  const free = (w, x, y) => { for (let r = 0; r < 200; r += 8) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, X2 = x * T + Math.cos(a) * r, Y2 = y * T + Math.sin(a) * r; if (!w.blocked(X2, Y2, 12, 8, true)) return { x: X2, y: Y2 }; } return { x: x * T, y: y * T }; };
  const follow = (w, name, sprite) => { if (w.ents.some(e => e.kind === 's2_friend' && e.name === name)) return; const q = free(w, w.player.x / T - 1, w.player.y / T); w.add({ kind: 's2_friend', name, sprite, x: q.x, y: q.y }); };
  const drop = (w, name) => { const e = w.find('s2_friend', name); if (e) e.gone = true; };
  // 견학하는 동안 조립실의 미스칩은 자리를 비운다. 먼저 가 버리면 거기서 기다린다
  const back = w => { drop(w, 'mischet'); const n = w.temp.misNpc; if (n) { w.temp.misNpc = null; n.gone = false; w.add(n); } };
  // spots: 가까이 가면 저절로. looks: E로 살펴본다. with: 같이 걷는 이
  const CAST = RW.CAST = {
    s4_midair: { spots: [['flyin_1', 39, 6, 70], ['flyin_2', 30, 4, 70], ['flyin_3', 21, 5, 70]].map(([id, x, y, r]) => ({ id: 'cast_' + id, x, y, r, if: (f, w) => f.ev_flyin_tour && !f.ev_flyin_meet && w.robots('flyin').some(e => e.state === 'greet'), run: function* (w) { const e = w.robots('flyin')[0]; w.look((e.x + w.player.x) / 2, w.player.y - 30, 1.3); w.sfx('wind', { vol: .4 }); yield say('cast_' + id); w.set('cast_' + id); const n = [1, 2, 3].filter(i => w.flag('cast_flyin_' + i)).length; w.camTo = null; if (n >= 3) { yield .4; w.fade = 1; yield .4; w.fade = 0; w.travel('s4_nest', 'home'); } else w.toast(`관광 ${n}/3`); } })) },
    s3_jungle: { with: { name: 'track', sprite: 'track', if: f => trk(f) && !f.s3_taken }, spots: [{ id: 'cast_track_1', x: 24, y: 36, r: 90, if: f => trk(f) && !f.s3_night_past }, { id: 'cast_track_2', x: 17, y: 29, r: 100, if: f => trk(f) && !f.s3_night_past }, { id: 'cast_track_3', x: 13, y: 16, r: 130, if: f => trk(f) && f.s3_night_past && !f.s3_taken }] },
    s4_fac_a: { looks: [{ id: 'cast_mis_sign1', x: 12, y: 32, label: '웃김 주의', if: f => !f.repaired_mischet }, { id: 'cast_mis_sign2', x: 22, y: 32, label: '점수판', if: f => !f.repaired_mischet }] },
    s4_fac_b: { with: { name: 'mischet', sprite: 'mischet', if: f => mis(f) && kind(f) && !f.cast_mis_tour3 }, spots: [['1', 24], ['2', 38], ['3', 52]].map(([n, x]) => ({ id: 'cast_mis_tour' + n, x, y: 8.4, r: 74, if: f => mis(f) && kind(f), after: w => { if (n === '3') { drop(w, 'mischet'); w.travel('s4_misroom', 'door'); } else w.sfx('talk', { pitch: 1.8 }); } })) },
    s5_gravity: { spots: [['1', 9, 7], ['2', 24, 8], ['3', 46, 10], ['4', 28, 38]].map(([n, x, y]) => ({ id: 'cast_naro_' + n, x, y, r: 110, if: kind, pre: w => { w.sfx('radio'); w.temp.hint = null; } })) },
    s2_repair: { looks: [{ id: 'cast_greedy_sea', x: 20.6, y: 19, label: '젖은 값표', if: f => !f.greedy_water_done }] },
    s3_incin: { looks: [{ id: 'cast_greedy_fire', x: 5, y: 8, label: '그을린 값표', if: f => !f.s3_fire_over }] },
    s4_rest: { looks: [{ id: 'cast_greedy_air', x: 9, y: 6, label: '값표', if: f => !f.greedy_air_done }] },
  };
  const enter0 = RW.World.prototype.enter; RW.World.prototype.enter = function (...a) {
    const r = enter0.apply(this, a); if (this.map && this.map.id === 's4_midair' && this.G.flags.ev_nest_asked && !this.G.flags.ev_flyin_meet && !this.G.flags.hostile) { this.G.flags.ev_flyin_tour = true; this.run('s4_deck_arrive'); } const c = CAST[this.map && this.map.id]; if (!c) return r; const f = this.G.flags; if (c.with && c.with.if(f)) { if (c.with.name === 'mischet') { const n = this.find('npc', 'mischet'); if (n) { this.remove(n); this.temp.misNpc = n; } } follow(this, c.with.name, c.with.sprite); }
    for (const q of c.npcs || []) if (q.if(f)) { const s0 = Object.values(this.map.spawns)[0], p = q.x === undefined ? free(this, this.player.x / T + 5, this.player.y / T) : free(this, q.x, q.y); void s0; this.add({ kind: 'npc', sprite: q.sprite, name: q.name, x: p.x, y: p.y, z: q.z || 0, float: !!q.z, dir: 0, label: q.label, talk: 'cast_npc', cast: q }); }
    for (const q of c.looks || []) if (q.if(f)) { const p = free(this, q.x, q.y); this.add({ kind: 'look', x: p.x, y: p.y, r: 10, label: q.label, art: RW.PROPS.sign ? undefined : null, script: 'cast_look', cast: q.id, draw: (b, e) => { b.fillStyle = '#1d1020'; b.fillRect(e.x - 8, e.y - 15, 16, 12); b.fillStyle = '#f0e2bd'; b.fillRect(e.x - 7, e.y - 14, 14, 10); b.fillStyle = '#8a6a44'; b.fillRect(e.x - 5, e.y - 12, 10, 1); b.fillRect(e.x - 5, e.y - 9, 7, 1); } }); } return r;
  };
  X.cast_look = function* (w, e) { yield say(e.cast); w.set(e.cast); };
  const step0 = RW.World.prototype.step; RW.World.prototype.step = function (...a) {
    const r = step0.apply(this, a), c = CAST[this.map && this.map.id]; if (!c || !c.spots || this.frame % 6 || this.mode !== 'play' || this.script || this.dialogue || this.menu || this.battle || this.fading || this.player.fall) return r; const f = this.G.flags, p = this.player; if (this.temp.misNpc && p.x > 48 * T && p.y > 15 * T) back(this);
    const q = c.spots.find(s => !f[s.id] && (s.any ? this.time > 5 : Math.hypot(p.x - s.x * T, p.y - s.y * T) < s.r) && s.if(f, this)); if (q) this.run(q.run || function* (w) { if (q.pre) q.pre(w); w.set(q.id); yield .2; yield say(q.id); if (q.end) yield say(q.end); if (q.after) q.after(w); w.autosave = true; }); return r;
  };

  // 탐색이 싸움의 답이 된다: 집과 길에서 본 것이 그 로봇의 고장을 미리 알려 준다. know_* 깃발이면 전투의 '살피기'가 이미 끝나 있다
  const CLUES = RW.CLUES = { know_log_lid: '감기지 않는 눈. 제 불빛에 제 눈이 부시다', know_jener_eye: '가려내는 눈. 거울 속의 자기까지 적으로 본다', know_flyin_gauge: '묶인 고도계. 0에서 움직이지 않는다', know_mischet_bellows: '웃음 풀무. 웃어도 소리가 나지 않는다', know_bioment_shoulder: '왼쪽 어깨. 오래전에 문을 들고 있었다', know_greedy_water_capsule: '물을 셀수록 화를 낸다. 물이 줄면 캡슐이 드러난다', know_greedy_fire_ember: '불을 가지려다 데었다. 심지 속에 캡슐이 있다', know_greedy_air_copy: '우리 집 컵을 센 적이 있다. 나를 흉내 내려 한다' };
  const step1 = RW.World.prototype.step; RW.World.prototype.step = function (...a) { const r = step1.apply(this, a); if (this.frame % 20 || this.battle || this.dialogue || this.script || this.mode !== 'play') return r; const f = this.G.flags; for (const k in CLUES) if (f[k] && !f['clue_' + k]) { f['clue_' + k] = true; if (!f['repaired_' + k.split('_')[1]]) { this.sfx('secret', { vol: .5 }); this.toast('단서 · ' + CLUES[k]); } break; } return r; };
  // ---- 플라인: 관광 세 군데를 함께 돌고, 높이를 묻는 순간 싸움이 된다 ----
  const meet0 = X.s4_flyin_meet; X.s4_flyin_meet = function* (w, e) { const f = w.G.flags; if (f.hostile || RW.State.count(w.G, 'invitation')) { yield* meet0(w, e); return; } if (f.ev_flyin_tour && f.cast_flyin_1 && f.cast_flyin_2 && f.cast_flyin_3) { yield { say: [{ who: '플라인', text: '우리 집, 마저 볼래? 방명록이 아직 심심해해.' }] }; w.travel('s4_nest', 'home'); return; } if (f.ev_flyin_tour) { yield { say: [{ who: '플라인', text: '관광 안내입니다! 바람개비, 북쪽 난간, 기념사진 찍는 곳! 순서는 자유예요!' }] }; return; } w.look((e.x + w.player.x) / 2, e.y - 10, 1.3); yield say('cast_flyin_start'); w.set('ev_flyin_tour'); w.toast('플라인과 전망대를 둘러본다. 동쪽 바람개비, 북쪽 난간, 서쪽 사진 찍는 곳.'); };
  function* flyinFight(w, e) { w.set('ev_flyin_meet'); w.emit({ music: null }); yield .5; w.toast('좌우로 피한다. 세 번 지나가면 난간에 앉아 숨을 고른다.'); RW.S4.beginDuel(w, e); }
  // 둥지: 삼 년 동안 아무도 온 적 없는 집. 여기서 바늘을 보고 만다
  X.s4_nest_in = function* (w) {
    if (w.flag('ev_flyin_meet') || w.flag('ev_nest_asked')) return; const again = w.flag('ev_nest'), p = w.player, e = w.add({ kind: 'npc', sprite: 'flyin', name: 'flyin_home', x: 7 * T, y: 10.6 * T, dir: 3, z: 10, talk: null }); if (again) { e.talk = 'cast_nest_ask'; e.label = '높이를 묻는다'; return; } yield .5; yield say('cast_nest_in'); w.set('ev_nest'); w.toast('플라인의 집을 둘러본다.'); e.talk = 'cast_nest_ask'; e.label = '높이를 묻는다'; void p;
  };
  X.s4_nest_deny = function* () { yield { say: [{ who: '아론', text: '아직 가지 말자. 플라인한테 물어볼 게 있어. 저 바늘 말이야.' }] }; };
  X.cast_nest_ask = function* (w) { const e = w.find('npc', 'flyin_home'); e.talk = null; w.look((e.x + w.player.x) / 2, e.y - 10, 1.5); w.emit({ music: null }); yield say('cast_nest_ask'); let t = 0; w.sfx('wind'); yield () => { t += RW.DT; e.z = (e.z || 0) + 150 * RW.DT; e.x += 190 * RW.DT; return t > 1.4; }; e.gone = true; w.camTo = null; w.set('ev_nest_asked'); w.toast('플라인이 다리 너머로 날아가 버렸다.'); w.autosave = true; };
  X.s4_deck_arrive = function* (w) { const e = w.robots('flyin')[0]; if (!e) return; const p = w.player; e.state = 'greet'; e.x = 34 * T; e.y = 6 * T; e.z = 40; yield* w.walk(p, 27 * T, 8 * T, 90, 4); p.dir = 3; w.look(30.5 * T, 6.6 * T, 1.3); yield .6; yield say('cast_flyin_fight'); yield* flyinFight(w, e); };
  // ---- 제네르의 복도 ----
  X.s3_hall_go = function* (w) { w.set('ev_s3_hall'); w.fade = 1; yield .4; w.fade = 0; w.travel('s3_hall', 'south'); };
  X.s3_hall_in = function* (w) { if (w.flag('ev_hall_in')) return; w.set('ev_hall_in'); yield .6; yield say('cast_hall_in'); };
  // ---- 미스칩의 방 ----
  X.s4_misroom_in = function* (w) { const n = w.add({ kind: 'npc', sprite: 'mischet', name: 'mischet', x: 6.4 * T, y: 7 * T, dir: 3, talk: 'cast_mis_bye' }); void n; if (w.flag('ev_misroom')) return; w.set('ev_misroom'); w.sfx('talk', { pitch: 1.8 }); yield .3; yield say('cast_mis_room'); w.toast('미스칩의 방을 구경한다.'); };
  // ---- 제네르의 편지 → 플라인 ----
  const board0 = X.s3_board; X.s3_board = function* (w) { const f = w.G.flags; if (f.repaired_jener && !f.hostile && f.s3_fire_over && !f.has_letter) { yield* X.cast_jener(w); } yield* board0(w); };
  X.cast_jener = function* (w) { const f = w.G.flags, n = w.find('npc', 'jener'), p = w.player; if (n) { yield* w.walk(p, n.x - 40, n.y + 8, 130, 5); p.dir = 3; w.look(n.x - 16, n.y - 12, 1.45); } yield say('cast_jener_write'); yield say('cast_jener_give'); f.has_letter = true; w.sfx('item_get'); w.toast('제네르의 편지를 받았다. 하늘에 있는 동생에게.'); w.camTo = null; w.autosave = true; };
  const port0 = RW.S3.portStart; RW.S3.portStart = w => { port0(w); const n = w.find('npc', 'jener'), f = w.G.flags; if (n && f.s3_fire_over && !f.has_letter) n.talk = 'cast_jener'; };
  X.cast_letter_ev = function* (w) { const f = w.G.flags; if (!f.has_letter || f.cast_letter_done || !f.repaired_flyin) return; yield .5; yield say('cast_letter'); yield say('cast_letter_' + (f.letter_a ? 'a' : f.letter_b ? 'b' : 'c')); yield say('cast_letter_end'); f.cast_letter_done = true; w.autosave = true; };
  // ---- 스킬더: 도면에 한 획 ----
  const sk0 = X.s4b_skilder; if (sk0) X.s4b_skilder = function* (w, e) { const f = w.G.flags, met = f.repaired_skilder; yield* sk0(w, e); if (f.repaired_skilder && !f.hostile && !f.cast_drawn) { yield met ? .1 : .6; w.look(6 * T, 10.4 * T, 1.45); yield say('cast_skil_draw'); yield say('cast_skil_end'); f.cast_drawn = true; w.sfx('repair_done'); w.camTo = null; w.autosave = true; } };
  void U;
})(globalThis);
