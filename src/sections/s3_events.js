// 기지, 연료동, 옛 연구동, 군항의 이벤트
(function (g) {
  'use strict';
  const RW = g.RW, S = RW.State, X = RW.Scripts, D = RW.Things.define, Z = RW.S3, T = 32, say = id => ({ say: id }), line = (who, text) => ({ say: [{ who, text }] });
  const obj0 = RW.Objective; RW.Objective = G => { const f = G.flags; if (G.section !== 3) return obj0 ? obj0(G) : ''; if (!f.s3_shade) return '북쪽 야자수 그늘까지 간다.'; if (!f.sos_done) return '나무 여섯을 밀어 O를 채운다.'; if (!f.s3_escaped) return '붉은 눈을 피해 숲으로 달린다.'; if (!f.s3_food_done) return '과일 다섯, 물고기 둘.'; if (!f.s3_night_past) return '북서쪽 동굴에서 밤을 넘긴다.'; if (!f.s3_taken) return '숲을 지나 북동쪽으로 간다. 쉬어도 된다.'; if (G.map === 's3_range' && !f.s3_three_done) return '두 눈빛을 잇는 선 위에 선다.'; if (!f.toolbox_back) return '창고에서 공구상자를 되찾는다.'; if (!f.s3_power) return '지하 연료동에서 관을 잠그고 전원을 돌린다.'; if (f.hostile && !f.titan_done) return '군항으로 간다.'; if (!f.s3_jener_over && !f.hostile) return '북쪽 지휘실 앞마당으로 간다.'; if (!f.s3_fire_over) return '서쪽 소각로로 간다.'; return '군항의 배에 오른다.'; };

  X.s3_base_enter = function* (w) {
    if (w.flag('s3_lift_return')) {
      w.set('s3_lift_return', false);
      const p = w.player; p.x = 48.6 * T; p.y = 39.65 * T; p.z = 0;
      w.look(p.x, p.y - 28, 1.18); w.sfx('clunk'); yield .35;
      yield* w.walk(p, 48.6 * T, 38.5 * T, 100, 1.2); w.camTo = null;
    }
    if (w.flag('ev_s3_base')) return; w.set('ev_s3_base'); if (w.G.stash) w.toast('병사들에게는 아직 명령이 남아 있다. 노란 시야를 피한다.'); };
  X.s3_need_tools = function* () { yield line('아론', '빈손으로는 못 내려간다. 공구상자부터.'); }; X.s3_incin_deny = function* () { yield line('', '문이 뜨겁다. 안에서 무언가 숨을 쉰다.'); };
  X.s3_toolbox = function* (w) { yield say('s3_toolbox'); Z.restore(w); w.set('toolbox_back'); w.sfx('item_get'); yield say('s3_hook'); w.set('has_hook'); if (!S.count(w.G, 'hook')) w.give('hook'); w.G.tool = 'hook'; if (!S.has(w.G, 'pliers')) { w.give('pliers'); if (!S.isUpgraded(w.G)) S.equip(w.G, 'pliers'); } w.toast('L 자석 갈고리: 쇠고리에는 내가 끌려가고, 쇠붙이는 끌려온다. R로 도구 바꾸기.'); w.autosave = true; };

  // ---- 연료동 ----
  const FUEL = { red: ['#643b41', '#aa5a51', '#e48366'], yellow: ['#665348', '#ad863e', '#d5b663'], black: ['#302d38', '#545564', '#a0a1a5'] };
  D('fuel_fixture', { init(e) {
    if (e.detail === 'pipe') {
      e.floorDraw = (b, q, w) => {
        const colors = FUEL[q.fuel], valve = w.find('valve', q.fuel), closed = w.flag(q.flag) && !valve?.turningFuel;
        const path = () => { b.beginPath(); for (const [i, [x, y]] of q.path.entries()) i ? b.lineTo(x * T, y * T) : b.moveTo(x * T, y * T); };
        b.save(); b.lineJoin = "bevel";
        for (const [color, width] of [['#27242c', 13], [colors[0], 10], [colors[1], 6]]) { path(); b.strokeStyle = color; b.lineWidth = width; b.stroke(); }
        if (!closed) { path(); b.strokeStyle = colors[2]; b.setLineDash([2, 16]); b.lineDashOffset = -w.time * 23; b.lineWidth = 2; b.stroke(); }
        b.restore();
      };
      return;
    }
    e.draw = (b, q, w) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      if (q.detail === 'lamp') {
        const on = w.flag('s3_power') && (w.temp.fuelPower ?? Infinity) >= q.order;
        b.fillStyle = '#33313d'; b.fillRect(x - 17, y - 27, 34, 9);
        b.fillStyle = on ? '#e4b17d' : '#625160'; b.fillRect(x - 14, y - 26, 28, 3);
        if (on) { b.fillStyle = '#efdbb3'; b.fillRect(x - 12, y - 25, 24, 1); }
      } else if (q.detail === 'cinders') {
        b.fillStyle = '#514147'; b.fillRect(x - 18, y - 1, 35, 4);
        b.fillStyle = '#372d33'; for (let i = 0; i < 9; i++) b.fillRect(x - 16 + i * 4, y - i % 3, 3, 2);
      } else {
        b.fillStyle = '#393442'; b.fillRect(x - 27, y - 58, 54, 61);
        b.fillStyle = '#77686d'; b.fillRect(x - 25, y - 55, 6, 55); b.fillRect(x + 19, y - 55, 6, 55);
        b.fillStyle = '#2f2a36'; b.fillRect(x - 17, y - 55, 34, 54);
        b.fillStyle = '#6b636d'; for (let i = 0; i < 7; i++) b.fillRect(x - 12, y - 50 + i * 7, 24, 2);
        b.fillStyle = '#d0a654'; b.fillRect(x - 25, y - 58, 50, 4);
        const rise = 8 + Math.round((w.temp.liftTravel || 0) * 40);
        b.fillStyle = '#a88351'; b.fillRect(x - 16, y - rise, 32, 8);
        b.fillStyle = '#c9a65d'; b.fillRect(x - 14, y - rise, 28, 2);
        for (let i = -15; i < 16; i += 8) { b.fillStyle = '#4d424e'; b.fillRect(x + i, y - rise + 3, 4, 3); }
      }
    };
  } });
  const valveDef = RW.Things.get('valve'), oldValve = valveDef.init;
  valveDef.init = (e, w) => {
    oldValve(e, w);
    const colors = w.map.id === 's3_under' && FUEL[e.name];
    if (!colors) return;
    e.draw = (b, q) => {
      const x = Math.round(q.x), y = Math.round(q.y) - 12;
      b.fillStyle = '#312b36'; b.fillRect(x - 4, y, 8, 12);
      b.save(); b.translate(x, y); b.rotate(q.turningFuel ? Math.round(q.turnAngle * 12) / 12 : q.on ? Math.PI / 4 : 0);
      b.fillStyle = '#292632'; b.fillRect(-13, -9, 26, 18); b.fillRect(-9, -13, 18, 26);
      b.fillStyle = q.on && !q.turningFuel ? colors[0] : colors[1];
      b.fillRect(-11, -7, 22, 14); b.fillRect(-7, -11, 14, 22);
      b.fillStyle = '#302b33'; b.fillRect(-6, -6, 12, 12);
      b.fillStyle = colors[2]; b.fillRect(-2, -8, 4, 16); b.fillRect(-8, -2, 16, 4);
      b.restore();
    };
  };
  X.s3_under_enter = function* (w) {
    if (w.flag('ev_s3_under')) return;
    w.set('ev_s3_under');
    const p = w.player;
    w.look(4.2 * T, 20.5 * T, 1.28);
    w.sfx('clunk'); yield .4; yield* w.walk(p, 4.7 * T, 20.5 * T, 93, 1.4);
    yield line('', '승강기가 덜컹하고 멈췄다. 빨강, 노랑, 검정 연료관이 벽을 타고 뻗어 있다.');
  };
  X.s3_under_rise = function* (w) {
    const p = w.player;
    w.look(3.1 * T, 20.5 * T - 25, 1.3);
    yield* w.walk(p, 2.65 * T, 20.5 * T, 95, 1.2);
    p.dir = 0; w.sfx('clunk');
    let progress = 0;
    yield () => {
      progress = Math.min(1, progress + RW.DT / .92);
      w.temp.liftTravel = progress; p.z = progress * 40;
      return progress >= 1;
    };
    w.set('s3_lift_return'); w.travel('s3_base', 'under');
  };
  X.s3_valve = function* (w, e) {
    const n = ['s3_v_red', 's3_v_yel', 's3_v_blk'].filter(k => w.flag(k)).length;
    e.turningFuel = true; e.turnAngle = 0;
    w.look(e.x, e.y - 8, 1.3);
    for (let i = 0; i < 6; i++) {
      e.turnAngle = i * Math.PI / 8;
      w.fx('smoke', e.x + 5, e.y - 18 - i, { n: 5 - i });
      if (i === 0) w.sfx('steam', { vol: .45 }); yield .1;
    }
    e.turningFuel = false;
    w.set('valves_closed', n); w.sfx('clunk'); w.toast('관을 잠갔다. ' + n + '/3'); w.autosave = true;
  };
  X.s3_power = function* (w, e) {
    if (w.flag('s3_power')) { e.on = true; yield line('', '전원은 군항으로 돌아가 있다.'); return; }
    if (!(w.G.flags.valves_closed > 0)) { e.on = false; yield line('아론', '압력이 전부 소각로로 간다. 관을 하나라도 잠가야 돌아가겠다.'); return; }
    w.set('s3_power'); w.sfx('charge'); w.kick(4);
    w.look(e.x + 30, e.y - 21, 1.1);
    for (let i = 0; i < 4; i++) {
      w.temp.fuelPower = i;
      const lamp = w.ents.find(q => q.detail === 'lamp' && q.order === i);
      if (lamp) { w.map.lights.push({ x: lamp.x, y: lamp.y - 12, r: 94, color: '#ffd79b' }); w.sfx('switch', { pitch: .72 + i * .1 }); }
      yield .22;
    }
    w.sfx('gate_open');
    w.temp.gridCut = { kind: 'gate', at: w.time }; yield .85;
    w.temp.gridCut = { kind: 'port', at: w.time }; w.sfx('charge', { vol: .3 }); yield .9;
    w.temp.gridCut = null; w.camTo = null;
    yield line('', w.G.flags.valves_closed >= 3 ? '세 관이 조용해졌다. 전원반의 군항 표시등이 켜진다.' : '군항 표시등이 켜졌다. 잠그지 않은 관에서는 아직 연료 흐르는 소리가 난다.');
    w.toast(w.flag('hostile') ? '지상동 북쪽을 지나 서쪽 문으로 나가면 군항이다.' : '지상동 북쪽 앞마당의 문이 열렸다.'); w.autosave = true;
  };
  D('rope', { init(e) { e.rad = 12; e.n = 0; e.onBurn = (w, q) => { if (q.gone) return; q.gone = true; w.fx('spark', q.x, q.y - 10, { n: 16 }); w.sfx('fire'); w.set('s3_rope'); w.toast('밧줄이 타서 격자가 올라간다.'); }; e.art = 'rope_net'; }, hit(e, w) { e.flash = .1; w.sfx('hit_soft'); if (++e.n >= 5) e.onBurn(w, e); }, usable: () => ({ label: '밧줄', use: w => w.toast('두껍다. 불이면 단번에 끊어지겠다.') }) });
  D('s3_envelopes', { init(e) { e.draw = (b, q) => {
    const x = Math.round(q.x), y = Math.round(q.y);
    b.fillStyle = '#473941'; b.fillRect(x - 17, y - 7, 34, 7);
    for (const [dx, dy] of [[-15, -7], [-13, -10], [-14, -12], [-11, -15], [-12, -17]]) {
      b.fillStyle = '#655654'; b.fillRect(x + dx, y + dy, 24, 8);
      b.fillStyle = '#c7ad88'; b.fillRect(x + dx + 1, y + dy, 23, 5);
    }
    b.fillStyle = '#f0d4a3'; b.fillRect(x - 11, y - 19, 21, 7);
    b.fillStyle = '#a58a6c'; b.fillRect(x - 4, y - 18, 6, 1); b.fillRect(x - 2, y - 17, 2, 1);
    b.fillStyle = '#9d594b'; b.fillRect(x - 2, y - 16, 3, 2);
  }; } });
  X.s3_letters = function* (w) {
    const pile = w.find('s3_envelopes'), p = w.player;
    const bot = w.robots('burner').filter(e => e.repaired && !e.gone).sort((a, b) => RW.U.dist(a, p) - RW.U.dist(b, p))[0];
    if (!pile) return;
    yield* w.walk(p, pile.x - 10, pile.y + 24, 80, 1.6); p.dir = 1;
    w.look(pile.x - 15, pile.y - 15, 1.65); w.temp.dialogueBottom = true;
    if (bot) {
      bot.fuelScene = true;
      yield* w.walk(bot, pile.x - 47, pile.y + 8, 100, 2.5); bot.dir = 3;
      yield say('burner_letters'); yield .45; yield line('아론', '…맨 위에 도로 놓을게.');
      bot.fuelScene = false;
    } else yield line('', '재 위에 봉투가 쌓여 있다. 맨 위의 종이만 깨끗하다.');
    w.camTo = null; w.temp.dialogueBottom = false; w.autosave = true;
  };
  X.s3_burn_rope = function* (w, bot, rope) {
    if (!rope || rope.gone) return;
    bot.fuelScene = true;
    w.look(rope.x, rope.y - 17, 1.25);
    yield* w.walk(bot, rope.x - 28, rope.y + 23, 125, 2.6); bot.dir = 3;
    w.bubble(bot, '이건 태워도 되는 거지.', 1.3); yield .7;
    bot.act = 'attack'; w.sfx('fire');
    for (let i = 0; i < 4; i++) { w.fx('spark', rope.x - 14 + i * 5, rope.y - 32 + i * 5, { n: 4 }); yield .13; }
    rope.onBurn(w, rope); yield .75;
    bot.act = null; bot.fuelScene = false; w.camTo = null; w.autosave = true;
  };
  // ---- 받는 이 없는 보고 ----
  D('s3_radio_detail', { init(e) { e.draw = (b, q, w) => {
    const x = Math.round(q.x), y = Math.round(q.y);
    if (q.detail === 'paper') {
      b.fillStyle = '#3b3541'; b.fillRect(x - 9, y - 19, 19, 16);
      b.fillStyle = '#dac9a5'; b.fillRect(x - 8, y - 21, 17, 15);
      b.fillStyle = '#7f7069'; for (let i = 0; i < 3; i++) b.fillRect(x - 5, y - 18 + 3 * i, 10 - i, 1);
      b.fillStyle = '#a64f4a'; b.fillRect(x + 1, y - 11, 4, 2);
    } else if (q.detail === 'microphone') {
      const holder = q.holder;
      const xx = holder ? Math.round(holder.x - 10) : x, yy = holder ? Math.round(holder.y - 30) : y - 20;
      b.fillStyle = '#4f4652'; b.fillRect(xx - 1, yy - 5, 3, 12);
      b.fillStyle = '#bfb6b5'; b.fillRect(xx - 3, yy - 8, 7, 6);
      b.fillStyle = '#ece0bc'; b.fillRect(xx - 2, yy - 7, 5, 1);
    } else if (w.temp.radioLit || w.flag('soldiers_reported')) {
      b.fillStyle = '#699579'; b.fillRect(x - 10, y - 31, 20, 7);
      b.fillStyle = '#b8deaa'; for (let i = 0; i < 3; i++) if (i !== Math.floor(w.time * 3) % 3) b.fillRect(x - 7 + 6 * i, y - 29, 3, 2);
    }
  }; } });
  X.s3_telegram = function* (w) { yield say('look_s3_telegram'); w.set('s3_read_telegram'); w.autosave = true; };
  X.s3_read_with_soldier = function* (w, e) {
    if (w.flag('s3_read_telegram') && !w.flag('s3_shared_telegram')) {
      yield say('s3_share_telegram'); w.set('s3_shared_telegram'); w.autosave = true; return;
    }
    if (w.flag('soldiers_reported')) { yield* X.s3_name(w, e); return; }
    const choices = ['다섯을 셌습니다. 여섯이 있는지 확인 중입니다.', '세다가 잊었습니다. 잊어도 됩니까?', '오늘은 셋에서 멈췄습니다. 제 뜻으로요.'];
    yield line('병사', choices[(e.n || 0) % choices.length]);
  };
  X.s3_radio = function* (w) {
    const p = w.player, f = w.G.flags, men = w.robots('sentry').filter(e => e.repaired && !e.gone);
    if (f.soldiers_reported) { yield line('', '수신기에 불이 켜져 있다. 이제 받는 이가 있다.'); return; }
    if (!men.length) { yield line('', '통신기가 꺼져 있다. 같이 들을 병사가 있으면 좋겠다.'); return; }
    const crystals = S.count(w.G, 'radio_crystal');
    if (crystals < 2) { yield line('아론', '무전 수정이 둘 있어야 켜지겠다. 지금은 ' + crystals + '개.'); return; }
    S.takeItem(w.G, 'radio_crystal', 2);
    w.sfx('radio'); w.temp.radioLit = true; w.temp.dialogueBottom = true;
    yield* w.walk(p, 17.1 * T, 22.2 * T, 100, 1.7); p.dir = 2;
    w.look(15.6 * T, 22 * T, 1.2);
    for (const [index, e] of men.entries()) {
      e.reporting = true;
      if (RW.U.dist(e, p) > 300) { e.x = 19.6 * T; e.y = 23.1 * T; }
      yield* w.walk(e, (11.8 + index * .86) * T, 23 * T, 175, 2.5); e.dir = 1;
    }
    yield { say: RW.DIALOGUE.s3_report.slice(0, 2) };
    const seated = !(yield* RW.S2.ask(w, '아론', '여기서 들으면 되겠지.', ['앉아 듣는다', '서서 듣는다']));
    p.sceneSeat = seated;
    const mic = w.add({ kind: 's3_radio_detail', x: 17.6 * T, y: 21.1 * T, detail: 'microphone' });
    for (const [i, e] of men.entries()) {
      const y = e.y; mic.holder = e;
      yield* w.walk(e, e.x, y - 13, 75, .45); e.dir = 3;
      const report = i === men.length - 1 ? '이상… 있었습니다. 좋은 쪽으로.' : '이상 없음.';
      w.bubble(e, report, 1.1); w.sfx('radio', { vol: .35 }); yield 1.2;
      yield* w.walk(e, e.x, y, 75, .45); e.dir = 1;
    }
    const last = men[men.length - 1], x = last.x, y = last.y;
    yield* w.walk(last, p.x - 30, p.y + 2, 90, 1.75); last.dir = 3;
    mic.holder = p; yield .35;
    const pick = yield* RW.S2.ask(w, '아론', '마이크를 받았다.', ['수고했어', '이제 쉬어', '말없이 경례한다']);
    yield* w.walk(last, x, y, 95, 1.75); last.dir = 1;
    if (pick === 0) yield say('s3_report_1');
    if (pick === 1) {
      yield say('s3_report_2');
      for (const e of men) { e.sceneSeat = true; w.sfx('step_wood', { vol: .3, pitch: .7 }); yield .17; }
    }
    if (pick === 2) {
      p.sceneSeat = false; p.dir = 2; p.sceneSalute = true;
      for (const soldier of men) { soldier.dir = 3; soldier.rowAnim = 'act_right'; soldier.rowFrame = 1; yield .14; }
      yield line('', '각도가 조금씩 달랐다. 아무도 자세를 고쳐 주지 않았다.');
    }
    p.sceneSalute = false; f.soldiers_reported = true; w.remove(mic);
    for (const e of men) { delete e.rowAnim; delete e.rowFrame; e.act = null; e.sceneSeat = false; e.reporting = false; e.home = { x: e.x, y: e.y }; }
    const hp = w.G.maxHp;
    w.give('heart_screw');
    if (w.G.maxHp > hp) { w.sfx('heal'); w.fx('repaired', p.x, p.y - 25); w.toast('생명력 ' + hp + ' → ' + w.G.maxHp); yield .8; }
    w.camTo = null; w.temp.dialogueBottom = false; p.sceneSeat = false;
    w.toast('병사들이 이름을 지어 달라고 한다. 말을 걸어 보자.'); w.autosave = true;
  };
  const NAMES = [['아침', '우산', '바람'], ['소금', '콩', '우산'], ['이상', '없음', '보고'], ['이상', '없음', '볕'], ['바위', '조개', '바람'], ['저녁', '점심', '단추'], ['모래', '파도', '등대'], ['끝', '다시', '안녕']];
  const NAME_REPLIES = [
    '그거, 제 겁니까? 반납 안 해도 됩니까?',
    '…옆 녀석이 이름 있다고 자랑했습니다. 이제 저도 있습니다.',
    '이름을 부르면 셋까지 안 세고 대답하겠습니다.',
    '어떻게 쓰는지요? 다 잊어도 그건 기억하겠습니다.',
  ];
  X.s3_name = function* (w, e) {
    const f = w.G.flags, k = 'name_sentry_' + e.key.replace(/\W/g, '_'); if (f[k]) { yield line(f[k], '이름을 불러 주셨습니다. 대답은, 네. 입니다.'); return; } const taken = Object.keys(f).filter(q => q.startsWith('name_sentry_')); const unused = n => !taken.some(q => f[q] === n); const pool = [...new Set([...NAMES[taken.length % NAMES.length], ...NAMES.flat()])].filter(unused).slice(0, 3);
    yield say('s3_names'); let pick = 0; w.say([{ who: '', text: '뭐라고 부를까?', choices: pool.map(n => ({ label: n })) }], () => { pick = w.lastChoice; }); yield () => !w.dialogue; f[k] = pool[pick]; w.sfx('item_get'); yield line(pool[pick], NAME_REPLIES[taken.length % NAME_REPLIES.length]);
    const all = Object.keys(f).filter(q => q.startsWith('name_sentry_')).map(q => f[q]); if (all.includes('이상') && all.includes('없음') && !f.ev_s3_pair) { f.ev_s3_pair = true; yield say('s3_name_pair'); } w.autosave = true;
  };

  // ---- 다섯 개의 문과 옛 연구동 ----
  D('s3_lab_door', { solid: [-18, -10, 36, 10], init(e) {
    e.draw = (b, q) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      b.fillStyle = '#3a3b4b'; b.fillRect(x - 18, y - 54, 36, 54);
      b.fillStyle = '#646276'; b.fillRect(x - 18, y - 54, 36, 3);
      b.fillRect(x - 18, y - 51, 2, 50);
      b.fillStyle = q.open ? '#16141e' : '#514f61'; b.fillRect(x - 15, y - 50, 30, 49);
      if (!q.open) {
        b.fillStyle = '#41414f'; b.fillRect(x - 12, y - 45, 24, 16); b.fillRect(x - 12, y - 25, 24, 20);
        b.fillStyle = '#9c8790'; b.fillRect(x + 6, y - 27, 6, 3);
        b.fillStyle = '#252531'; b.fillRect(x - 3, y - 39, 1, 1); b.fillRect(x + 4, y - 39, 1, 1);
      }
      if (q.open && q.index !== 2) {
        b.fillStyle = '#535061'; b.fillRect(x - 14, y - 48, 28, 45);
        b.fillStyle = '#383643'; for (let i = 0; i < 4; i++) b.fillRect(x - 13, y - 43 + 11 * i, 26, 1);
        b.fillStyle = '#6b687a'; b.fillRect(x - 17, y - 9, 28, 4);
      }
    };
  }, usable: () => ({ label: '문을 열어 본다', r: 9, use: (w, e) => w.run('s3_doors', e) }) });
  X.s3_doors = function* (w, e) {
    if (!e) return;
    if (!w.flag('ev_s3_doors')) { w.set('ev_s3_doors'); yield say('look_s3_doors'); }
    w.look(e.x, e.y - 26, 1.18);
    e.open = true;
    if (e.index === 2) {
      w.set('egg1_door'); w.set('zone_oldlab'); w.sfx('gate_open');
      yield .45;
      yield* w.walk(w.player, e.x, e.y - 3, 65, 1.4);
      w.travel('s3_oldlab', 'door'); return;
    }
    w.sfx('clang');
    yield .28;
    yield line('', '손잡이를 당기자 얇은 판이 내려앉았다. 뒤는 벽이다.');
    w.camTo = null;
  };
  const mark = (G, k, v) => { const a = G.record[k] = G.record[k] || []; if (!a.includes(v)) a.push(v); };
  X.s3_lab_enter = function* (w) { if (w.flag('ev_s3_lab')) return; w.set('ev_s3_lab'); mark(w.G, 'zones', 'z3'); yield line('', '전등이 저 혼자 켜진다. 의자가 저 혼자 돈다.'); };
  const SP = [[4.6, 6.4], [14.6, 12], [9.4, 6.2]];
  D('program', { init(e) {
    e.draw = (b, q, w) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      if (q.n === 2) {
        b.fillStyle = '#76ddaa'; b.fillRect(x - 6, y - 37, 2, 3); b.fillRect(x + 3, y - 37, 2, 3);
      } else if (q.n === 1 && Math.floor(w.time * 3) % 3 !== 0) {
        b.fillStyle = '#edbf7a'; b.fillRect(x - 4, y - 23, 8, 3);
      }
    };
  }, usable: (e) => ({ label: ['의자', '전등', '오락기'][e.n], r: 15, use: (w, q) => w.run('s3_program_hunt', q) }) });
  X.s3_program_hunt = function* (w, e) { const L = RW.DIALOGUE.s3_program; if (e.n < 2) { yield { say: [L[e.n]] }; e.n++; w.fx('slow', e.x, e.y - 10); w.sfx('teleport'); e.x = SP[e.n][0] * T; e.y = SP[e.n][1] * T; return; } w.say(L.slice(2)); yield () => !w.dialogue; w.set('s3_prog_seen'); e.gone = true; if (w.flag('program_accept')) w.give('program_box'); else w.add({ kind: 'look', x: 14 * T, y: 12 * T, r: 8, label: '말 걸기', script: 's3_program_again' }); w.autosave = true; };
  X.s3_program_again = function* (w) { if (!w.flag('s3_prog_left')) { w.set('s3_prog_left'); yield line('오락기', '내일 또 와. 내일은 금방 오니까.'); return; } yield say('s3_program_retry'); if (X.s7_program_max) yield* X.s7_program_max(w); else yield line('', '뼈는 반쯤 일어서다가 도로 누웠다.'); };
  X.s3_arcade = function* (w) { yield say('look_s3_arcade'); if (w.flag('egg5')) return;
    yield { say: [{ who: '', text: '오락기의 시작 버튼이 깜빡인다. 한 판 할까?', choices: [{ label: '그만둔다' }, { label: '시작한다' }] }] };
    if (w.lastChoice !== 1) return;
    let k = 0; yield () => { if (w.input.held.right) k += RW.DT / 4; if (w.input.pressed.includes('cancel')) k = 9; w.temp.hint = `D를 누르고 있기 · ${Math.min(100, Math.round(k * 100))}%`; return k >= 1; }; w.temp.hint = null; if (k > 8) return; yield say('s3_arcade_end'); w.set('egg5'); mark(w.G, 'eggs', 'e5'); w.autosave = true; };

  D('military_ferry', { init(e) {
    e.ox = e.x; e.oy = e.y;
    e.floorDraw = (b, q, w, renderer) => {
      const x = Math.round(q.x), y = Math.round(q.y + Math.sin(w.time * 2) * 2);
      const art = RW.PROPS.ship_mil, img = RW.Img.get(art.src);
      if (!img) return;
      b.save(); b.translate(x, y); 
      b.globalAlpha = .18;
      b.drawImage(img, ...art.rect, -art.anchor[0] + 3, -8, art.rect[2], 23);
      b.globalAlpha = 1; renderer.prop(b, art, 0, 0);
      for (const [i, dx] of [-42, -32, -22].entries()) {
        b.fillStyle = '#53646b'; b.fillRect(dx, -45, 8, 6);
        if (q.riders?.[i]) {
          const id = q.riders[i], sprite = RW.SPRITES[id];
          const sheet = sprite && RW.Img.get(sprite.src);
          if (sheet) {
            const [sw, sh] = sprite.cell;
            b.drawImage(sheet, sw + sprite.anchor[0] - 12, sprite.rows.down * sh + sprite.anchor[1] - 53,
              24, 31, dx + 1, -45, 6, 7);
          }
        }
        b.fillStyle = '#97a5a3'; b.fillRect(dx, -45, 7, 1);
      }
      b.restore();
      if (!q.released && q.mooringX) {
        const px = q.mooringX * T, py = q.mooringY * T;
        b.strokeStyle = '#514351'; b.lineWidth = 4;
        b.beginPath(); b.moveTo(px, py); b.quadraticCurveTo((px + x) / 2, py + 8, x - 37, y - 40); b.stroke();
        b.strokeStyle = '#a48b70'; b.lineWidth = 2; b.stroke();
        b.fillStyle = '#6b655f'; b.fillRect(px - 3, py - 7, 6, 13);
        b.fillStyle = '#ba9c73'; b.fillRect(px - 4, py - 3, 8, 1); b.fillRect(px - 4, py + 1, 8, 1);
      } else {
        b.fillStyle = 'rgba(167,216,223,.55)';
        for (let i = 0; i < 7; i++) {
          const trail = ((w.time * 39 + i * 15) % 92);
          b.fillRect(Math.round(x - 142 - trail), y + 2 + i % 3 * 4, 19 - i, 2);
        }
      }
    };
  } });

  // ---- 떠남 ----
  // 이 지역에서 부순 로봇 수(되살린 로봇은 빠진다)
  Z.lost3 = G => Object.keys(G.flags).filter(k => /^broke_(s3_|jener$)/.test(k)).length;
  X.s3_board = function* (w) {
    const f = w.G.flags; if (!(f.s3_fire_over || f.greedy_hand_taken)) { yield line('아론', '아직 갈 수 없다. 소각로가 울린다.'); return; }
    const p = w.player, ship = w.find('military_ferry'), chief = w.find('npc', 'jener');
    const log = f.repaired_log ? w.add({ kind: 'npc', sprite: 'log', name: 'log', x: 21 * T, y: 19.7 * T, dir: 3 }) : null;
    if (chief) { chief.x = 21.1 * T; chief.y = 20.15 * T; chief.dir = 3; }
    const named = Object.keys(f).filter(k => k.startsWith('name_sentry_')).map(k => f[k]);
    for (let i = 0; i < Math.min(3, named.length); i++) w.add({ kind: 'npc', sprite: 'sentry_fixed', x: (17.8 + i * .9) * T, y: 19.8 * T, dir: 3 });
    w.temp.sunset = .65; w.temp.dialogueBottom = true;
    yield* w.walk(p, 22.6 * T, 21.8 * T, 150, 3); p.dir = 2;
    if (w.acid) { w.acid.x = p.x - 32; w.acid.y = p.y + 15; w.acid.dir = 2; w.acid.form = 'script'; }
    w.look(22.2 * T, 20 * T, 1.15); yield .6; yield say('s3_leave');
    if (f.has_flare && !S.count(w.G, 'flare')) w.give('flare');
    if (named.length) yield line('병사들', named.map(n => n + ', 이상 없음.').join(' ') + ' 다만, 아쉬움이 있음.');
    if (ship) {
      ship.released = true; w.sfx('clunk');
      yield* w.walk(p, 23.5 * T, 21.4 * T, 104, 1.4);
      if (w.acid) yield* w.walk(w.acid, 24.6 * T, 21.7 * T, 125, 1.5);
      if (log) { yield* w.walk(log, 25.5 * T, 21.7 * T, 140, 1.5); w.remove(log); }
      ship.riders = [log && 'log', w.acid && 'acid', 'aaron'];
      w.temp.transportRiders = true;
      let depart = 0;
      yield () => { depart += RW.DT; ship.x = ship.ox + depart * depart * 56; return depart >= 1.55; };
    }
    // G3: 정의 루트의 셋째 관문. 하나라도 뿌리치지 않았으면 노멀로 돌아온다
    if (f.hostile && !(f.titan_done && f.greedy_hand_refused && Z.lost3(w.G) >= 3)) delete f.hostile; f.cleared_section_3 = true; f.section3_done = true; w.sfx('boss_rumble', { vol: .4 });
    const N = RW.SECTIONS[4]; if (N && N.start) { w.G.section = 4; w.travel(N.start.map, N.start.map === 's4_port' ? 'boat' : N.start.spawn); return; } w.temp.transportRiders = false; yield say('next_version'); w.autosave = true; w.emit({ chapterEnd: 3 });
  };
})(globalThis);
