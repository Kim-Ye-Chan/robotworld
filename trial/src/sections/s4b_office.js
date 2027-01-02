// 4섹션 공장 편: 스킬더의 떨리는 손(고치지 않는 편이 나은 고장), 원장, 전커의 부품과 어린이 작업대
(function (g) {
  'use strict';
  const RW = g.RW, X = RW.Scripts, D = RW.Things.define, T = 32, say = id => ({ say: id }), part = (...a) => RW.S4BFac.part(...a);
  // 고칠 수는 있다. 다만 손이 멎는 만큼 창밖의 새 로봇들이 똑같아진다
  D('s4b_newbot', { init(e) { const V = [['villager_a', 1, 1], ['villager_b', 1.12, .9], ['villager_c', .85, 1.05], ['villager_a', .9, 1.2], ['villager_c', 1.2, 1], ['villager_b', .8, .8]]; e.draw = (b, q, w, r) => { const i = q.n, one = (w.temp.same || 0) * 6 > i, v = one ? V[0] : V[i], x = q.x + (w.temp.stopped ? 0 : (w.time * 9) % 40) - 20; r.shadow(b, x, q.y, 11, 4, .3); r.sprite(b, v[0], one ? 0 : [0, 2, 0, 3, 0, 2][i], 0, x, q.y, { sx: v[1] * .83, sy: v[2] * .83, rot: one ? 0 : Math.sin(w.time * (1 + i * .3) + i) * .07 }); }; } });
  D('s4b_hand', { init(e) { e.fix = 0; e.draw = (b, q, w) => { const k = (1 - q.fix) * 2.5, x = Math.round(q.x + Math.sin(w.time * 46) * k), y = q.y; b.fillStyle = '#1d1020'; b.fillRect(x - 7, y - 6, 14, 9); b.fillStyle = '#e8eef6'; b.fillRect(x - 5, y - 5, 10, 6); b.fillStyle = '#9fdcff'; b.fillRect(x - 4, y - 5, 8, 2); if (q.fix > 0 && q.show) { b.fillStyle = '#1d1020'; b.fillRect(q.x - 27, y - 74, 54, 7); b.fillStyle = '#9df0a8'; b.fillRect(q.x - 26, y - 73, Math.round(52 * q.fix), 5); } }; } });
  X.s4b_skilder = function* (w, e) {
    const f = w.G.flags, L = 's4_skilder_office', p = w.player; if (f.repaired_skilder) { yield say((w.temp.sk = (w.temp.sk || 0) + 1) % 2 ? 's4b_skilder_again' : 's4b_skilder_again2'); return; }
    w.look(e.x + 30, e.y - 10, 1.35); yield part(w, L, 0, 4); const h = w.add({ kind: 's4b_hand', x: e.x + 24, y: e.y + 1, z: 0 }); h.y = e.y + 1; w.sfx('creak', { vol: .4 }); yield part(w, L, 4, 5); yield say('s4b_hand_ask');
    w.look(13 * T, 10.4 * T, 1); w.temp.hint = 'E를 누르고 있기 · 언제든 뗄 수 있다'; h.show = true; let idle = 0, tick = 0, began = false, line = 0; // 손과 창밖을 한 화면에
    yield () => {
      const on = w.input.held.act; if (on) { began = true; idle = 0; h.fix = Math.min(1, h.fix + RW.DT / 4.2); const n = Math.floor(h.fix * 14); if (n !== tick) { tick = n; w.sfx('repair_tick', { pitch: 1.2 - h.fix * .6 }); } } else { idle += RW.DT; if (began) h.fix = Math.max(0, h.fix - RW.DT * .7); }
      w.temp.same = h.fix; if (line === 0 && h.fix > .3) { line = 1; w.toast('손이 조용해진다. 창밖의 로봇 하나가 옆 로봇과 똑같아졌다.'); } if (line === 1 && h.fix > .65) { line = 2; w.toast('하나 더. 또 하나 더.'); w.sfx('power_down', { vol: .4 }); }
      return h.fix >= .95 || (began && !on && idle > .5) || idle > 6;
    };
    const stop = h.fix >= .95; h.show = false; w.temp.hint = null; if (stop) { w.temp.stopped = true; w.look(24 * T, 11 * T, 1.2); yield .7; yield say('s4b_hand_stop'); } else yield say('s4b_hand_let');
    w.temp.same = 0; w.temp.stopped = false; h.fix = 0; w.look(e.x + 20, e.y - 10, 1.4); f[stop ? 'skilder_hand_stop' : 'skilder_hand_let'] = true;
    yield part(w, L, 5, 9); for (let i = 0; i < 5; i++) { w.sfx('craft', { vol: .6 }); w.fx('wood', p.x, p.y - 16, { n: 4 }); yield .18; } h.fix = .75; yield part(w, L, 9); w.give('smart_glasses'); w.autosave = true;
  };
  X.s4b_ledger = function* (w) { const n = (w.G.record && w.G.record.m_glitch) | 0; yield say('s4b_look_ledger'); if (n) { yield say('s4b_look_ledger_erased'); yield { say: [{ who: '', text: `지운 줄이 ${n}개다. 지우개 가루까지 가지런히 모아 두었다.` }] }; } };
  X.s4b_tag = function* (w, e) { const f = w.G.flags; yield say(e.scene); if (!f.quest_junker) return; f['s4_tag' + e.n] = true; if (f.s4_tag1 && f.s4_tag2 && f.s4_tag3 && !f.s4_tags) { f.s4_tags = true; yield say('s4b_tag_done'); } };
  X.s4b_kidbench = function* (w) { const f = w.G.flags; if (!f.saw_junker_back) { yield say('s4b_kidbench_early'); return; } const was = f.egg7; yield say('junker_bench'); if (!was) { const r = w.G.record; r.eggs = Array.isArray(r.eggs) ? r.eggs : []; if (!r.eggs.includes('e7')) r.eggs.push('e7'); w.sfx('secret'); w.autosave = true; } };
})(globalThis);
