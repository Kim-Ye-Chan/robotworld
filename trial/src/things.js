// 상자·표지판·문·레버 같은 맵 위 물건과 메뉴(공구상자·상점·작업대).
// 물건 모듈: { solid?, init?, update?, usable?(e,w)->{label,use,r?}|null, hit?(e,w,{ang,dmg,weapon}) }
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, mods = {};
  const TH = RW.Things = {
    define(k, m) { mods[k] = m; }, get: k => mods[k], has: k => k in mods,
    usable(e, w) { if (e.onUse) return { label: e.label || '살펴보기', use: () => e.onUse(w, e) }; const m = mods[e.kind]; return m && m.usable ? m.usable(e, w) : null; },
  };
  const D = TH.define;
  // 조사: scene(대사 id) 또는 text
  D('sign', { solid: [-8, -8, 16, 8], usable: e => ({ label: e.label || '읽기', use: w => w.say(e.scene || [{ who: '', text: e.text || '…' }]) }) });
  D('look', { usable: (e, w) => w.test(e.when) ? { label: e.label || '살펴보기', r: e.r || 0, use: () => e.script ? w.run(e.script, e) : w.say(e.scene || [{ who: '', text: e.text || '…' }]) } : null });
  D('chest', { solid: [-14, -14, 28, 14], init(e, w) { e.key = 'chest_' + e.id; e.open = w.flag(e.key); }, usable: (e, w) => e.open || !w.test(e.when) ? null : { label: '열기', use: () => { e.open = true; w.set(e.key); w.sfx('item_get'); w.fx('open', e.x, e.y - 16); if (e.bits) { w.G.bits += e.bits; w.toast(`${e.bits} 비트 획득`, 'bit'); } for (const i of [].concat(e.item || [])) w.give(i); if (e.scene) w.say(e.scene); w.autosave = true; } } });
  const collect = (e, w) => {
    if (e.gone) return;
    e.gone = true;
    if (e.key) w.set(e.key);
    if (e.item === 'bit') {
      w.G.bits += e.n || 1; w.sfx('bit'); w.pop('+' + (e.n || 1), e.x, e.y - 14, '#ffe08a');
    } else w.give(e.item, e.n || 1);
  };
  D('pickup', {
    usable: (e, w) => e.manual && !e.gone && !e.z && U.dist(e, w.player) < 31
      ? { label: (e.item === 'bit' ? '비트' : RW.ITEMS[e.item].name) + ' 줍기', r: -9, use: () => collect(e, w) } : null,
    init(e, w) { if (e.id) { e.key = 'got_' + e.id; if (w.flag(e.key)) e.gone = true; } },
    update(e, w, dt) {
      if (e.vz !== undefined && (e.z > 0 || e.vz > 0)) { e.z += e.vz * dt; e.vz -= 420 * dt; w.move(e, (e.vx || 0) * dt, (e.vy || 0) * dt); if (e.z <= 0) { e.z = 0; e.vz = 0; e.vx = e.vy = 0; } return; }
      if (e.manual) return;
      e.age = (e.age || 0) + dt; const p = w.player, d = U.dist(e, p);
      if (e.age > .25 && d < 54 && !e.id && d > 1) { e.x += (p.x - e.x) / d * 150 * dt; e.y += (p.y - e.y) / d * 150 * dt; }
      if (d < 20 && (e.age > .15 || e.id)) collect(e, w);
    },
  });
  // 베면 흩어지는 덤불. 가끔 비트나 간식
  D('bush', { solid: [-12, -12, 24, 13], init(e, w) { if (e.id && w.flag('cut_' + e.id)) e.gone = true; e.rad = 14; }, hit(e, w) { w.fx('leaves', e.x, e.y - 10, { n: 14 }); w.sfx('hit_soft'); if (e.id) { w.set('cut_' + e.id); w.sfx('secret'); } const r = w.rng(); if (r < .3) w.drop('bit', e.x, e.y, 1 + Math.floor(w.rng() * 3)); else if (r < .36 && w.G.hp < w.G.maxHp) w.drop('fried_bug', e.x, e.y); w.remove(e); } });
  D('crate', { solid: [-13, -18, 26, 18], init(e, w) { if (e.id && w.flag('cut_' + e.id)) e.gone = true; e.rad = 14; e.hp = 2; }, hit(e, w, h) { e.flash = .1; e.hp -= Math.max(1, h.dmg); w.sfx('hit_soft'); w.fx('wood', e.x, e.y - 10, { n: 6 }); w.stop(.03); if (e.hp <= 0) { if (e.id) w.set('cut_' + e.id); w.sfx('rubble'); w.fx('wood', e.x, e.y - 10, { n: 16 }); if (e.item) w.drop(e.item, e.x, e.y); else w.drop('bit', e.x, e.y, 2 + Math.floor(w.rng() * 4)); w.remove(e); } } });
  // 레버·밸브: E로도, 쳐도 움직인다. script(w,e) 실행
  const flip = (e, w) => { if (e.on && !e.toggle) return; e.on = !e.on; if (e.flag) w.set(e.flag, e.on); w.sfx(e.kind); w.fx('spark', e.x, e.y - 14, { n: 4 }); if (e.onFlip) e.onFlip(w, e); if (e.script) w.run(e.script, e); };
  for (const k of ['lever', 'valve']) D(k, { solid: k === 'valve' ? [-15, -9, 30, 12] : [-9, -8, 18, 10], init(e, w) { e.rad = 12; e.on = !!(e.flag && w.flag(e.flag)); }, usable: e => e.on && !e.toggle ? null : { label: k === 'lever' ? '레버 당기기' : '밸브 돌리기', use: w => flip(e, w) }, hit: flip });
  // 문: openIf 조건이 서면 열린다
  D('gate', {
    init(e, w) { if (w.test(e.openIf || 'never')) { e.open = true; e.k = 1; } else e.block = { x: e.x - (e.gw || 32) / 2, y: e.y - (e.gh || 18), w: e.gw || 32, h: e.gh || 18 }; },
    update(e, w, dt) { if (!e.open && w.test(e.openIf || 'never')) { e.open = true; w.unblock(e); w.sfx('gate_open'); w.kick(3); w.fx('dust', e.x, e.y, { n: 12 }); } if (e.open) e.k = Math.min(1, (e.k || 0) + dt * 2); },
    usable: (e, w) => !e.open && (e.scene || RW.sayHint) ? { label: '문 살펴보기', r: Math.max(e.gw || 32, e.gh || 18) / 2 + 4, use: w2 => e.scene ? w2.say(e.scene) : RW.sayHint(w2, e) } : null,
  });
  // 상태에 따라 보이고 막는 큰 물건(낙석 더미 등)
  D('barrier', { init(e, w) { if (e.goneIf && w.test(e.goneIf)) e.gone = true; else e.block = { x: e.x - e.gw / 2, y: e.y - e.gh, w: e.gw, h: e.gh }; }, usable: e => ({ label: '살펴보기', r: Math.max(e.gw, e.gh) / 2, use: w => e.scene ? w.say(e.scene) : RW.sayHint(w, e) }) });
  // 미는 상자: 대고 걸으면 한 칸씩 움직인다. fits(e,w,x,y)로 갈 수 있는 곳을 더 좁히고, onMove(w,e)로 결과를 받는다
  D('pushbox', {
    init(e) { const s = e.size || 28; e.hw = e.hh = s / 2 - 1; e.oy = -s / 2; e.block = { x: e.x - s / 2, y: e.y - s, w: s, h: s }; e.push = 0; },
    update(e, w, dt) {
      const p = w.player, s = e.block.w;
      if (e.to) { const d = Math.hypot(e.to.x - e.x, e.to.y - e.y), st = 110 * dt; if (d <= st) { e.x = e.to.x; e.y = e.to.y; e.to = null; } else { e.x += (e.to.x - e.x) / d * st; e.y += (e.to.y - e.y) / d * st; } w.delBlock(e.block); e.block.x = e.x - s / 2; e.block.y = e.y - s; w.addBlock(e.block); if (!e.to && e.onMove) e.onMove(w, e); return; }
      const h = w.input.held, dx = (h.right ? 1 : 0) - (h.left ? 1 : 0), dy = (h.down ? 1 : 0) - (h.up ? 1 : 0);
      if (e.fixed || w.temp.noJump || !p.moving || p.pushed !== e.block || (dx && dy)) { e.push = 0; return; } e.push += dt; if (e.push < .28) return; e.push = 0; if (!this.shove(e, w, dx, dy)) w.sfx('clang', { vol: .4 });
    },
    // 밖에서 끌거나 떠미는 데도 쓴다
    shove(e, w, dx, dy) { if (e.to) return false; const s = e.block.w, x = e.x + dx * 32, y = e.y + dy * 32, ok = (e.sinks && w.kindAt(x, y - s / 2) >= 2 || !w.blocked(x, y - s / 2, s / 2 - 1, s / 2 - 1, !e.sinks, e)) && (!e.fits || e.fits(e, w, x, y)); const p = w.player; if (!ok || (Math.abs(p.x - x) < s / 2 + p.hw - 2 && Math.abs(p.y - (y - s / 2)) < s / 2 + p.hh - 2)) return false; e.to = { x, y }; w.sfx('rubble', { vol: .5 }); w.fx('dust', e.x, e.y, { n: 3 }); return true; },
  });
  D('bench', { solid: [-28, -20, 56, 20], usable: (e, w) => ({ label: '작업대', r: 12, use: () => e.script ? w.run(e.script, e) : RW.Menus.open(w, 'bench') }) });
  // 말 거는 상대. talk: 대사 id | 이벤트 id | (w,e)=>그중 하나
  D('npc', { usable: (e, w) => { const l = typeof e.talk === 'function' ? e.talk(w, e) : e.talk; return l ? { label: e.label || '말 걸기', r: 6, use: () => typeof l === 'string' && RW.Scripts[l] ? w.run(l, e) : w.say(l) } : null; }, update(e, w) { if (w.near(e, 90)) { const a = U.ang(e, w.player); e.dir = U.dir4(Math.cos(a), Math.sin(a)); } if (e.float) e.z = 6 + Math.sin(e.t * 2.4) * 3; } });

  // ---- 메뉴 ----
  const M = RW.Menus = {
    open(w, type, o = {}) { w.menu = Object.assign({ type, sel: 0, note: '' }, o); w.sfx('ui_open'); M.refresh(w); },
    close(w) { w.menu = null; w.sfx('ui_cancel'); w.player.buf = {}; },
    refresh(w) {
      const G = w.G, m = w.menu, own = k => Object.keys(G.items).filter(i => RW.ITEMS[i] && RW.ITEMS[i].kind === k);
      if (m.type === 'bag') m.rows = ['weapon', 'armor', 'heal', 'part', 'key'].flatMap(own).map(id => ({ id, n: G.items[id] }));
      if (m.type === 'shop') m.rows = [...m.goods.map(id => typeof id === 'string' ? { id, price: RW.ITEMS[id].price } : id), ...own('part').filter(i => RW.ITEMS[i].sell).map(id => ({ id, sell: RW.ITEMS[id].sell, n: G.items[id] }))];
      if (m.type === 'bench') m.rows = [...own('weapon'), ...own('armor')].filter(i => S.next(G, i)).map(id => ({ id, to: S.next(G, id), need: S.needs(G, id), can: S.canUpgrade(G, id) }));
      m.sel = U.clamp(m.sel, 0, Math.max(0, m.rows.length - 1));
    },
    step(w, inp) {
      const m = w.menu, pr = inp.pressed, n = m.rows.length;
      if (pr.includes('cancel') || pr.includes('menu')) return M.close(w);
      if (pr.includes('save') && m.type === 'bag') { w.menu = null; const ok = w.save(true); w.menu = m; m.note = ok ? '저장했다.' : '지금은 저장할 수 없다.'; }
      if (n && pr.includes('up')) { m.sel = (m.sel + n - 1) % n; m.note = ''; w.sfx('ui_move'); }
      if (n && pr.includes('down')) { m.sel = (m.sel + 1) % n; m.note = ''; w.sfx('ui_move'); }
      if (n && (pr.includes('act') || pr.includes('space') || pr.includes('attack'))) M.pick(w);
    },
    pick(w) {
      const G = w.G, m = w.menu, r = m.rows[m.sel], i = RW.ITEMS[r.id] || {};
      if (m.type === 'bag') {
        if (r.id === 'midair_photo') { M.close(w); w.run('s4_show_photo'); return; }
        if (RW.Tools && RW.Tools.owned(G).includes(r.id)) { G.tool = r.id; m.note = `${i.name}, L로 쓴다.`; w.sfx('ui_ok'); return; }
        if (i.kind === 'weapon' || i.kind === 'armor') { S.equip(G, r.id); m.note = i.name + ' 장착'; w.sfx('ui_ok'); }
        else if (i.kind === 'heal') { const u = S.useItem(G, r.id, w.rng); m.note = u.text; w.sfx(u.ok ? 'heal' : 'ui_cancel'); }
        else w.sfx('ui_cancel');
      } else if (m.type === 'shop') {
        if (r.sell) { S.takeItem(G, r.id); G.bits += r.sell; m.note = `${i.name} 판매 · +${r.sell} 비트`; w.sfx('bit'); }
        else if (G.bits < r.price) { m.note = '비트가 모자라다.'; w.sfx('ui_cancel'); }
        else if (r.boost) { G.bits -= r.price; r.boost(w); m.note = r.done; w.sfx('heal'); m.goods = m.goods.filter(q => q !== r); }
        else { G.bits -= r.price; const c = S.addItem(G, r.id); if (i.kind === 'weapon' || i.kind === 'armor') { S.equip(G, r.id); m.goods = m.goods.filter(q => q !== r.id); } m.note = `${i.name}${c > 1 ? ' ' + c + '개' : ''} 구입`; w.sfx('bit'); }
      } else if (m.type === 'bench') { const c = S.canUpgrade(G, r.id); if (c.ok) { const to = RW.ITEMS[r.to].name; S.upgrade(G, r.id); m.note = `${to} 완성.`; w.sfx('item_get'); w.autosave = true; } else { m.note = c.why; w.sfx('ui_cancel'); } }
      M.refresh(w);
    },
  };
  // 막힌 문을 몸으로 밀면(0.6초) 그 문의 글이 한 번 저절로 나온다
  RW.pushable = b => !!(b && b.owner && /push|_box$|^ironbox$|_log$/.test(b.owner.kind || '')); // 미는 물건 앞에서는 옆으로 비켜 가지 않는다
  RW.bump = (w, dt) => { const p = w.player, b = p.moving && p.pushed, e = b && (b.owner || w.ents.find(q => q.block === b)); if (!e || e.open || !/^(gate|barrier|s2_gate)$/.test(e.kind) || w.script || w.dialogue) { p.bumpT = 0; return; } p.bumpT = (p.bumpT || 0) + dt; if (p.bumpT > .6) { const k = (e.name || e.id || '') + Math.round(e.x) + (RW.hintFor(w, e) || '').length; p.bumpT = -99; if (e.bumped === k) return; e.bumped = k; RW.sayHint(w, e); } };
})(globalThis);
