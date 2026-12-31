// 읽기 전용 상태 요약(자동 플레이 검사용)
(function (g) {
  'use strict';
  const RW = g.RW, r = v => Math.round(v * 10) / 10;
  // 전투 요약: 화면에 보이는 것만, JSON으로 옮길 수 있게. 공격마다 번호(n)를 붙여 이어 볼 수 있다
  let ids = 0; const drop = new Set(['def', 'gen', 'wait', 'ent', 'queue', 'done']);
  const battle = b => { if (!b) return null; for (const a of b.attacks) a.n = a.n || ++ids; const q = JSON.parse(JSON.stringify(b, (k, v) => drop.has(k) || typeof v === 'function' ? undefined : v)); q.uses = Object.entries(b.def.items || {}).filter(([, d]) => !d.when || d.when(b)).map(([k]) => k); q.place = b.place.map(p => ({ id: p.id, label: p.label, used: p.used, good: !p.when || p.when(b) })); return q; };
  RW.debug = {
    battle,
    snapshot(w = RW.world) {
      if (!w || !w.map || (RW.screen && RW.screen !== 'game')) return { mode: RW.screen || 'title', version: RW.VERSION };
      const G = w.G, p = w.player, d = w.dialogue, t = w.promptTarget;
      return {
        version: RW.VERSION, mode: w.mode, battle: battle(w.battle), cling: p.cling || 0, map: w.map.id, x: r(p.x), y: r(p.y), z: r(p.z), floor: p.lv || 0, dir: p.dir, aim: r(p.aim), hp: G.hp, maxHp: G.maxHp, lv: G.lv, bits: G.bits, inv: r(p.inv), fall: !!p.fall, attacking: !!p.atk,
        items: { ...G.items }, weapon: G.weapon, armor: G.armor, tool: G.tool || null, flags: { ...G.flags }, route: RW.Routes.evaluate(G), endings: [...G.record.endings],
        script: !!w.script, fading: !!w.fading, slow: w.slowT > 0, slowReady: !!w.acid && w.slowCd <= 0, acid: w.acid ? { x: r(w.acid.x), y: r(w.acid.y), form: w.acid.form } : null,
        dialogue: d ? { id: d.id, who: d.who, text: d.text, ready: w.lineDone, choices: d.choices ? d.choices.map(c => c.label) : null, sel: d.sel } : null,
        menu: w.menu ? { type: w.menu.type, sel: w.menu.sel, rows: w.menu.rows.map(q => q.id), note: w.menu.note } : null,
        prompt: t ? { label: t.label, kind: t.e.kind, id: t.e.id || t.e.name || null, fix: !!t.fix } : null,
        ents: w.ents.map(e => ({ kind: e.kind, id: e.id || e.item || e.name || null, x: r(e.x), y: r(e.y), z: r(e.z || 0), hp: e.hp, state: e.state, face: r(e.face || 0), exposed: r(e.exposed || 0), fix: r(e.fix || 0), repaired: !!e.repaired, broken: !!e.broken, aggro: !!e.aggro, hidden: !!e.hidden, on: !!e.on, open: !!e.open })),
        hazards: w.hazards.map(h => ({ kind: h.kind || null, shape: h.shape, x: r(h.x), y: r(h.y), r: h.r, x2: h.x2 && r(h.x2), y2: h.y2 && r(h.y2), w: h.w, ang: h.ang, arc: h.arc, warn: r(h.warn), jumpable: !!h.jumpable })),
      };
    },
  };
})(globalThis);
