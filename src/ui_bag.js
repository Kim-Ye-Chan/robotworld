// 공구상자 창: 탭(공구 옷 먹을 것 부품 소지품 지도 할 일). 규칙은 RW.Menus가 갖고, 여기서는 보여 주고 고르는 줄만 옮긴다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, T = RW.TILE || 32, CELL = 4;
  const TABS = [['weapon', '공구'], ['armor', '옷'], ['heal', '먹을 것'], ['part', '부품'], ['key', '소지품'], ['map', '지도'], ['todo', '할 일']], ITEM = new Set(['weapon', 'armor', 'heal', 'part', 'key']);
  // ---- 가 본 만큼 드러나는 지도. G.seen[맵] = 4x4칸 묶음을 한 글자씩 적은 문자열 ----
  const Fog = RW.Fog = {
    size: m => [Math.ceil(m.w / CELL), Math.ceil(m.h / CELL)],
    get(G, m) { const [a, b] = Fog.size(m), s = G.seen && G.seen[m.id]; return typeof s === 'string' && s.length === a * b ? s : '0'.repeat(a * b); },
    // 화면에 든 칸을 표시한다. 바뀐 것이 있으면 참
    mark(G, m, x, y) { const [a, b] = Fog.size(m), s = Fog.get(G, m).split(''); let ch = false; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const cx = (i + .5) * CELL * T, cy = (j + .5) * CELL * T; if (Math.abs(cx - x) < 300 && Math.abs(cy - y) < 190 && s[j * a + i] !== '1') { s[j * a + i] = '1'; ch = true; } } if (ch) (G.seen = G.seen || {})[m.id] = s.join(''); return ch; },
    ratio(G, m) { const s = Fog.get(G, m); return (s.split('1').length - 1) / s.length; },
  };
  const COLOR = [[/sea|ocean/, '#2f6f9e'], [/water|lily|canal|pool|pond|stream/, '#4a94cf'], [/pit/, '#120b1c'], [/thicket/, '#24402f'], [/cave_top|void/, '#1a1226'], [/_(face|base|one)$|wall/, '#5b5266'], [/bridge|deck|wood|cabin|stairs|ladder|rug/, '#b98a56'], [/rail/, '#8d8a99'], [/path|sand|soil|dirt|rubble/, '#d2a274'], [/stone|plaza|metal|glass/, '#9a93a6'], [/cave|tunnel/, '#7d5748'], [/crop/, '#a9b04c'], [/forest|leaves/, '#4f7f48'], [/grass|flower|cliff_top/, '#7fae4a']];
  const colorOf = n => { for (const [re, c] of COLOR) if (re.test(n || '')) return c; return '#1a1226'; };
  // ---- 할 일. 겪은 것만 적힌다 ----
  const NOTES = RW.Notes = [
    { at: G => G.flags.oil_quest, done: G => G.flags.oil_paid, text: G => G.flags.oil_done ? '털비드에게 기름을 전했다. 메디카에게 알린다.' : '메디카가 맡긴 파란 기름을 털비드에게 전한다.' },
    { at: G => G.flags.seek_on || G.flags.seek_done, done: G => G.flags.seek_done, text: G => `숨바꼭질. 세 로봇을 마을에서 찾는다. 찾은 수 ${['secon', 'terby', 'firut'].filter(k => G.flags['seek_' + k]).length}/3` },
    { at: G => G.flags.dino_wound, done: G => G.flags.repaired_dinosor || G.flags.broke_dinosor, text: () => '숲의 큰 공룡. 벗겨진 옆구리를 덮을 질기고 초록색인 것이 필요하다.' },
    { at: G => G.flags.ev_wall, done: G => G.flags.egg2, text: G => `벽의 둥근 홈 다섯. 놓은 돌 ${G.flags.stones_in || 0}/5` },
    { at: G => G.section === 2 && (G.flags['repaired_s2_bubble#rescued'] || [1, 2, 3, 4].some(i => G.flags['s2_vest' + i])), done: G => G.flags.s2_vest_done, text: G => `레스쿠드가 궁금해하는 구명조끼 넷(하지 않아도 되는 일). 가라앉은 배의 기관실, 계단, 창고, 선실. 찾은 수 ${[1, 2, 3, 4].filter(i => G.flags['s2_vest' + i]).length}/4` },
    { at: G => G.section === 2 && G.flags.wreck_low_once, done: G => G.flags.plate_done, text: G => !G.flags.wreck_hatch ? '가라앉은 배: 아래층 창고의 상자를 발판 위로 민다.' : !G.flags.s2_key ? '가라앉은 배: 기관실 밸브로 물을 다시 채우고, 열린 격문을 헤엄쳐 넘는다.' : '가라앉은 배: 214호 선실을 살펴본다.' },
    { at: G => G.items.heart_screw, done: () => false, text: G => `심장 나사 ${(G.items.heart_screw || 0) % 4}/4. 넷이 모이면 생명력이 는다.` },
  ];
  const ledger = G => Object.keys(RW.ROBOTS).filter(id => !/^greedy|^clod/.test(id) && (G.flags['repaired_' + id] || G.flags['broke_' + id])).map(id => ({ id, name: RW.ROBOTS[id].name || id, ok: !!G.flags['repaired_' + id] }));
  const kindOf = r => { const k = r && (RW.ITEMS[r.id] || {}).kind; return ITEM.has(k) ? k : 'key'; };
  const Bag = RW.BagView = {
    TABS, tab: 0, NOTES, ledger, colorOf,
    id() { return TABS[this.tab][0]; },
    rows(m) { return m.rows.map((r, i) => ({ r, i })).filter(q => kindOf(q.r) === this.id()); },
    // 입력에서 탭 이동과 위아래를 먼저 처리하고, 나머지만 World로 넘긴다
    keys(inp, w, sfx) {
      const m = w.menu; if (!m || m.type !== 'bag') return inp; const out = []; if (!this.open) { this.open = true; this.fix(m); }
      for (const k of inp.pressed) {
        if (k === 'left' || k === 'right') { this.go(m, this.tab + (k === 'left' ? -1 : 1)); sfx('ui_move'); }
        else if (/^choice[1-7]$/.test(k)) { this.go(m, +k.slice(6) - 1); sfx('ui_move'); }
        else if (k === 'up' || k === 'down') { const L = this.rows(m); if (L.length) { const at = L.findIndex(q => q.i === m.sel), n = L.length; m.sel = L[((at < 0 ? 0 : at) + (k === 'up' ? n - 1 : 1)) % n].i; m.note = ''; sfx('ui_move'); } else { this.nudge = (this.nudge || 0) + (k === 'up' ? -38 : 38); this.dirty = Math.random(); } }
        else if (k === 'act' || k === 'space' || k === 'attack') { if (this.rows(m).some(q => q.i === m.sel)) out.push(k); }
        else out.push(k);
      }
      return { held: inp.held, pressed: out };
    },
    go(m, i) { this.nudge = 0; this.tab = (i + TABS.length) % TABS.length; m.note = ''; this.fix(m); },
    fix(m) { const L = this.rows(m); if (L.length && !L.some(q => q.i === m.sel)) m.sel = L[0].i; },
    // 장비를 바꾸면 달라지는 수치
    compare(G, id) { const i = RW.ITEMS[id], k = i.kind === 'weapon' ? 'atk' : i.kind === 'armor' ? 'def' : null; if (!k || G[i.kind] === id) return null; const now = RW.State[k](G), to = RW.State[k](Object.assign({}, G, { [i.kind]: id })); return { label: k === 'atk' ? '공격' : '방어', now, to, d: to - now }; },
  };
  void Bag;
})(globalThis);
