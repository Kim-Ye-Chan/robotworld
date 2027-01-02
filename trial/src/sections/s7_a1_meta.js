// 새 게임에도 남는 기록(meta)과 히든 루트 판정. 위쪽 절반은 순수 함수다: 받은 것을 바꾸지 않고 새 기록을 돌려준다.
// 기록은 G.record에 있고, 저장 파일에서는 진행(game)과 따로 적힌다.
(function (g) {
  'use strict';
  const RW = g.RW, S = RW.State, Save = RW.Save, KEY = Save.KEY, PAST = KEY + '-past';
  const EGGS = [
    { id: 1, name: '다섯 번째 채널', hint: '아침마다 노래가 잡히는 물건' }, { id: 2, name: '사백십사', hint: '터널에서 가장 조용한 방의 벽' }, { id: 3, name: '거꾸로 가는 시계', hint: '유리 아래에서 늦게 걷는 것' }, { id: 4, name: '여섯 다리 소', hint: '굴마을 우물' },
    { id: 5, name: '옛날 아론', hint: '옛 연구동의 오락기' }, { id: 6, name: '간판 뒤', hint: '하늘 도시의 환영 인사, 그 뒷면' }, { id: 7, name: '완성!', hint: '공장에서 가장 낮은 작업대' }, { id: 8, name: '첫 장', hint: '나로의 옛 컴퓨터, 아주 오래된 날짜' },
  ];
  const ZONES = [{ id: 'burrow', name: '굴마을', hint: '흙이 마른 화분 밑' }, { id: 'dump', name: '폐기장', hint: '그림자가 멈춘 곳의 배수구' }, { id: 'oldlab', name: '옛 연구동', hint: '똑같은 문 다섯 가운데 하나' }, { id: 'undercloud', name: '구름 아래층', hint: '하늘에서 떨어진 것들이 가는 곳' }];
  const ENDS = {
    end_true: ['난 혼자가 아니다', 'm_true'], end_normal_mercy: ['스무 번', 'm_normal'], end_normal_break: ['조용한 궤도', 'm_normal'], end_justice: ['정의', 'm_justice', 'm_locked'],
    end_hiding: ['은신', 'm_hiding'], end_prison: ['감옥', 'm_prison'], end_escape: ['감옥 밖', 'm_escape'], end_glitch: ['되감기'],
  };
  const STEPS = [{ scrap_heart: 1 }, { pressure_valve: 2 }, { heat_plate: 2 }, { fine_gear: 2 }];
  const list = (r, k) => (r && Array.isArray(r[k]) ? r[k] : []);

  const M = RW.Meta = {
    EGGS, ZONES, ENDS, STEPS,
    // ---- 순수 함수 ----
    // 이번 여행의 깃발에서 새로 찾은 것만 기록에 더한다
    sync(rec, flags) {
      const got = [], eggs = list(rec, 'eggs'), zones = list(rec, 'zones');
      for (const e of EGGS) if (flags['egg' + e.id] && !eggs.includes(e.id)) got.push({ kind: 'egg', id: e.id, name: e.name });
      for (const z of ZONES) if (flags['zone_' + z.id] && !zones.includes(z.id)) got.push({ kind: 'zone', id: z.id, name: z.name });
      if (!got.length) return { rec, got };
      return { rec: Object.assign({}, rec, { eggs: [...eggs, ...got.filter(q => q.kind === 'egg').map(q => q.id)], zones: [...zones, ...got.filter(q => q.kind === 'zone').map(q => q.id)] }), got };
    },
    complete: rec => EGGS.every(e => list(rec, 'eggs').includes(e.id)) && ZONES.every(z => list(rec, 'zones').includes(z.id)),
    ready: (rec, items) => M.complete(rec) && !!(items && items.hack_device > 0),
    reach(rec, id) {
      const d = ENDS[id], ends = list(rec, 'endings'), r = Object.assign({}, rec, { endings: ends.includes(id) ? [...ends] : [...ends, id] });
      if (d) for (const k of d.slice(1)) r[k] = true; if (id === 'end_glitch') r.m_glitch = (r.m_glitch || 0) + 1; return r;
    },
    unlock(rec, how) { if (how !== 'win' && how !== 'repair') throw new Error('모르는 방법: ' + how); return Object.assign({}, rec, { m_locked: false, m_scar: how }); },
    // 다음 수리에 필요한 부품. 없으면 null(다 고쳤다)
    scrapNeed: rec => STEPS[(rec && rec.scrap_steps) || 0] || null,
    scrapStep(rec, items) {
      const need = M.scrapNeed(rec); if (!need || Object.entries(need).some(([k, n]) => !((items || {})[k] >= n))) return { ok: false, rec, need };
      const n = ((rec && rec.scrap_steps) || 0) + 1; return { ok: true, use: Object.assign({}, need), rec: Object.assign({}, rec, { scrap_steps: n }), done: n >= STEPS.length };
    },
    ecoBroken: f => Object.keys(f).filter(k => { if (!f[k] || !k.startsWith('broke_')) return false; const id = k.slice(6), d = RW.ROBOTS[id]; return d ? d.region === 'eco' : /^(forest|village|greenhouse|trio_house|tunnel_\w+)[:#]/.test(id); }).length,
    g1: f => !f.acid_repaired && !!f.attacked_bioment && M.ecoBroken(f) >= 5,
    rematch: (rec, f) => !!(rec && rec.m_prison) && !f.broke_track && M.g1(f),
    // 맵과 대사가 읽을 수 있게 새 여행의 깃발로 옮긴다
    flagsFor(rec) {
      const f = {}, r = rec || {}; for (const k of ['m_true', 'm_normal', 'm_justice', 'm_prison', 'm_escape', 'm_hiding']) if (r[k]) f[k] = true;
      if (r.m_scar) f['m_scar_' + r.m_scar] = true; if (r.m_glitch) f.m_glitch = r.m_glitch; return f;
    },
    notebook(rec) {
      const q = (a, k) => a.map(d => { const found = list(rec, k).includes(d.id); return { id: d.id, found, name: found ? d.name : '', hint: d.hint }; });
      return { eggs: q(EGGS, 'eggs'), zones: q(ZONES, 'zones'), ends: Object.entries(ENDS).map(([id, d]) => { const found = list(rec, 'endings').includes(id); return { id, found, name: found ? d[0] : '' }; }) };
    },
    // 로봇이 없는 도시에서 시작하는 진행. prev의 물건을 그대로 들고 있다
    lockedGame(rec, prev, at) {
      const G = base.newGame(rec), p = at || { x: 27.5 * 32 + 16, y: 4 * 32 + 16 }; Object.assign(G, { map: 's7_empty', x: p.x, y: p.y, lv: 8, maxHp: 34, hp: 34 });
      if (prev) { for (const k of ['items', 'weapon', 'armor', 'tool', 'choco', 'bits', 'time', 'run']) if (prev[k] !== undefined) G[k] = k === 'items' ? Object.assign({}, prev.items) : prev[k]; G.lv = Math.max(8, prev.lv || 1); G.hp = G.maxHp = Math.max(34, prev.maxHp || 0); }
      for (const [kind, id] of [['weapon', 'laser_sword'], ['armor', 'sturdy_robe']]) if (!G[kind]) { if (!G.items[id]) G.items[id] = 1; G[kind] = id; }
      Object.assign(G.flags, M.flagsFor(rec), { locked_world: true, ev_wake: true, got_gear: true, acid_decided: true, acid_left: true }); return G;
    },
    // 되감긴 뒤 돌아온 지난 여행: 어긋남이 가라앉아 있다
    settle(game) {
      const q = JSON.parse(JSON.stringify(game)), f = q.flags || {}; for (const k of ['glitch_active', 'glitch_step', 'got_call', 'skilder_held', 's7_prison_stage', 's7_from_plaza']) delete f[k]; if (q.items) delete q.items.world_scrap;
      if (/^s7_(edge|roof|fac|prison)/.test(q.map)) Object.assign(q, { map: 'cabin', x: 540, y: 282, dir: 2 }); q.hp = q.maxHp; return q;
    },

    // ---- 저장 ----
    read(st, key = KEY) { try { const o = JSON.parse(st.getItem(key)); return o && typeof o === 'object' ? o : null; } catch { return null; } },
    write(st, o, key = KEY) { try { st.setItem(key, JSON.stringify(o)); return true; } catch { return false; } },
    // 진행은 그대로 두고 기록만 적는다
    persist(st, rec) { if (!st) return false; const o = M.read(st) || { game: null }; o.record = rec; return M.write(st, o); },
    past(st) { const o = M.read(st, PAST); return o && o.game && Save.valid(o.game) ? o.game : null; },
    keepPast(st, next) { // 다른 여행이 저장 자리를 차지하기 직전에 앞 여행을 옮겨 둔다. 빈 도시의 저장은 옮기지 않는다
      const o = M.read(st), a = o && o.game; if (!a || !Save.valid(a) || (a.flags || {}).locked_world) return;
      const other = a.run === undefined ? !(next.time >= a.time) : a.run !== next.run; // 번호가 없는 옛 저장은 흐른 시간으로 가른다
      if (other || (next.flags.locked_world && !(a.flags || {}).locked_world)) M.write(st, { game: a }, PAST);
    },
    swap(st) {
      const o = M.read(st), p = M.past(st); if (!p || !o || (o.record && o.record.m_locked)) return false;
      const cur = o.game && Save.valid(o.game) && !(o.game.flags || {}).locked_world ? o.game : null; o.game = M.settle(p); if (!M.write(st, o)) return false; M.write(st, { game: cur }, PAST); return true;
    },
    // 기록까지 모두 지우기. 소리 같은 설정은 진행이 아니므로 남긴다
    wipe(st) { let ok = true; for (const k of [KEY, PAST]) try { if (st.removeItem) st.removeItem(k); else st.setItem(k, 'null'); } catch { ok = M.write(st, null, k) && ok; } return ok; },
  };

  // ---- 엔진에 얹기 ----
  const base = { newGame: S.newGame, load: Save.load, store: Save.store, reach: RW.Endings.reach };
  S.newGame = rec => { if (rec && rec.m_locked) { const G = M.lockedGame(rec); G.record.runs = (G.record.runs || 0) + 1; G.run = G.record.runs; return G; } const G = base.newGame(rec); G.record.runs = (G.record.runs || 0) + 1; G.run = G.record.runs; Object.assign(G.flags, M.flagsFor(G.record)); return G; };
  Save.load = function (st) {
    const r = base.load.call(Save, st); if (r.game) { r.game.record = r.record; for (const k of Object.keys(r.game.flags)) if (/^m_/.test(k)) delete r.game.flags[k]; Object.assign(r.game.flags, M.flagsFor(r.record)); }
    if (r.record.m_locked && !(r.game && r.game.flags.locked_world)) { const run = r.game && r.game.run; r.game = M.lockedGame(r.record, r.game); r.game.run = run; } return r;
  };
  Save.store = function (st, G) { M.keepPast(st, G); return base.store.call(Save, st, G); };
  RW.Endings.reach = function (G, id) { G.record = M.reach(G.record, id); };
  for (const id of Object.keys(ENDS)) if (!RW.Endings.defs[id]) RW.Endings.define(id, { name: ENDS[id][0] });
})(globalThis);
