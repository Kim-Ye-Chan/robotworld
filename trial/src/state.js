// 진행 상태, 아이템, 강화, 저장, 루트 판정. DOM을 쓰지 않는다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U;
  const VERSION = 2, KEY = 'robotworld-ext-v1';
  const it = id => RW.ITEMS[id];
  const newRecord = () => ({ pi: 0, endings: [], runs: 0 }); // 새 게임을 해도 남는 기록

  const S = RW.State = {
    newGame(record) {
      return {
        v: VERSION, map: 'cabin', x: 0, y: 0, dir: 0, hp: 20, maxHp: 20, lv: 1, exp: 0, bits: 0, time: 0,
        items: {}, weapon: null, armor: null, choco: 0, flags: {}, section: 1,
        record: Object.assign(newRecord(), record || {}),
      };
    },
    damage: (atk, def) => Math.max(1, Math.round(atk - def)),
    // 무기의 공격력. 레이저 검은 지금까지 얻은 무기 중 가장 높은 값보다 1 세다
    power: (G, id) => it(id).grows ? Math.max(it(id).atk, 1 + Object.keys(G.items).concat(G.flags.best_weapon || []).reduce((m, k) => it(k) && it(k).kind === 'weapon' && !it(k).grows ? Math.max(m, it(k).atk) : m, 0)) : it(id).atk,
    atk: G => (G.weapon && it(G.weapon) ? S.power(G, G.weapon) : 1) + (G.lv - 1),
    def: G => G.armor && it(G.armor) ? it(G.armor).def : 0,
    invTime: G => .6 + .15 * (G.armor && it(G.armor) ? it(G.armor).inv || 0 : 0),
    slowMods: [G => G.flags.acid_free ? .5 : 0], // 어시드 감속이 길어지는 까닭들
    slowTime: G => S.slowMods.reduce((a, f) => a + f(G), 3),
    isUpgraded: G => !!(G.weapon && it(G.weapon) && it(G.weapon).upgraded),
    // 손보기 두 단계. 손질은 언제나, 승격은 정의 루트에서 그리디의 손까지 뿌리친 뒤에만(docs/08 6.4)
    forgeOpen: G => !!(G.flags.forge_open || G.flags.coil_spent || (G.flags.hostile && G.flags.greedy_hand_refused && !G.flags.acid_repaired)),
    next: (G, id) => { const i = it(id); return !i ? null : S.forgeOpen(G) && i.forgeTo && it(i.forgeTo) ? i.forgeTo : i.upgradeTo && it(i.upgradeTo) ? i.upgradeTo : null; },
    // 그 물건이나, 그것을 손본 것을 갖고 있는가(가게가 다시 팔지 않게)
    has: (G, id) => Object.keys(G.items).some(k => k === id || (it(k) && (it(k).upgradeFrom === id || it(k).base === id))),
    count: (G, id) => G.items[id] || 0,
    addItem(G, id, n = 1) {
      if (!it(id)) throw new Error('없는 아이템: ' + id);
      const c = n * (it(id).give || 1); G.items[id] = S.count(G, id) + c;
      if (id === 'heart_screw') { const up = 4 * Math.floor(G.items[id] / 4) - 4 * Math.floor((G.items[id] - c) / 4); G.maxHp += up; if (up) G.hp = G.maxHp; } // 넷마다 심장이 단단해진다
      return c;
    },
    takeItem(G, id, n = 1) {
      if (S.count(G, id) < n) return false;
      G.items[id] -= n; if (!G.items[id]) delete G.items[id];
      if (!G.items[id]) { if (G.weapon === id) G.weapon = null; if (G.armor === id) G.armor = null; }
      return true;
    },
    equip(G, id) {
      const i = it(id); if (!i || !S.count(G, id) || (i.kind !== 'weapon' && i.kind !== 'armor')) return false;
      G[i.kind] = id; return true;
    },
    healAmount(G, id, rnd) {
      const h = it(id).heal;
      if (h === 'choco') return Math.max(it(id).min || 1, (it(id).base || 8) - G.choco);
      if (h === 'pi') return Number((it(id).digits || '31415926535897932384')[G.record.pi % (it(id).digits || '31415926535897932384').length]);
      if (Array.isArray(h)) return Math.floor(h[0] + (rnd || Math.random)() * (h[1] - h[0] + 1));
      return h;
    },
    useItem(G, id, rnd) {
      const i = it(id);
      if (!i || i.kind !== 'heal' || !S.count(G, id)) return { ok: false, text: '쓸 수 없다.' };
      if (G.hp >= G.maxHp) return { ok: false, text: '배가 부르다. 생명력이 가득하다.' };
      const n = S.healAmount(G, id, rnd);
      if (i.heal === 'choco') G.choco++;
      if (i.heal === 'pi') G.record.pi++;
      const before = G.hp; G.hp = Math.min(G.maxHp, G.hp + n); S.takeItem(G, id);
      return { ok: true, healed: G.hp - before, text: `${i.name} +${i.display || n}\n${i.useText || ''}`.trim() };
    },
    // 모자란 만큼을 가장 낭비 없이 채우는 회복품
    quickHeal(G) {
      const need = G.maxHp - G.hp; if (need <= 0) return null;
      let best = null, score = Infinity;
      for (const id of Object.keys(G.items)) {
        const i = it(id); if (!i || i.kind !== 'heal') continue;
        const n = Array.isArray(i.heal) ? (i.heal[0] + i.heal[1]) / 2 : S.healAmount(G, id);
        const s = Math.abs(need - n); if (s < score) { score = s; best = id; }
      }
      return best;
    },
    // 손질한 것을 승격할 때의 재료는 원래 물건의 것(스패너만 코일)이다
    needs: (G, id) => { const to = S.next(G, id), i = it(id); return to && it(to).upgraded ? (i.base || id) === 'wrench' ? { power_coil: 1 } : (i.base || id) === 'robe' ? { bent_plate: 1 } : i.need || {} : i.need || {}; },
    canUpgrade(G, id) {
      if (!S.next(G, id)) return { ok: false, why: '더 손볼 곳이 없다.' };
      if (!S.count(G, id)) return { ok: false, why: '갖고 있지 않다.' };
      const lack = Object.entries(S.needs(G, id)).filter(([k, n]) => S.count(G, k) < n);
      if (lack.length) return { ok: false, why: '모자란 부품: ' + lack.map(([k, n]) => `${it(k) ? it(k).name : k} ${S.count(G, k)}/${n}`).join(', ') };
      return { ok: true, why: '' };
    },
    upgrade(G, id) {
      if (!S.canUpgrade(G, id).ok) return false;
      const i = it(id), worn = G[i.kind] === id, to = S.next(G, id);
      for (const [k, n] of Object.entries(S.needs(G, id))) S.takeItem(G, k, n);
      if (i.kind === 'weapon' && !(G.flags.best_weapon && it(G.flags.best_weapon).atk >= i.atk)) G.flags.best_weapon = id;
      S.takeItem(G, id); S.addItem(G, to); if (worn) S.equip(G, to); if (to === 'laser_sword') { G.flags.coil_spent = true; } // 어시드를 고칠 길이 닫힌다
      G.flags['upgraded_' + (i.base || id)] = true; return true;
    },
    // 로봇을 부쉈을 때의 성장. 강화 도구로 부순 순간 불살이 닫힌다.
    onBreak(G, id) {
      G.flags['broke_' + id] = true; G.exp++;
      if (S.isUpgraded(G)) G.flags.used_upgraded_kill = true;
      const lv = Math.min(8, 1 + Math.floor(G.exp / 5)), up = lv - G.lv;
      if (up > 0) { G.lv = lv; G.maxHp += 2 * up; G.hp += 2 * up; }
      return up > 0;
    },
  };

  // 루트 판정: 위에서부터 먼저 맞는 규칙. 후속 섹션은 RW.Routes.rules.unshift(...)로 추가한다.
  RW.Routes = {
    rules: [
      { id: 'genocide', when: G => G.flags.used_upgraded_kill && Object.values(RW.SECTIONS).filter(s => G.flags['cleared_section_' + s.n]).every(s => s.enemies.every(e => G.flags['broke_' + e])) && G.lv >= 4 },
      { id: 'normal', when: G => !!G.flags.used_upgraded_kill },
      { id: 'pacifist', when: () => true },
    ],
    evaluate(G) { return this.rules.find(r => r.when(G)).id; },
  };
  RW.Endings = { defs: {}, define(id, def) { this.defs[id] = def; }, reach(G, id) { if (!G.record.endings.includes(id)) G.record.endings.push(id); } };

  // 1판의 저장: 너무 일찍 얻은 승격형을 손질한 것(없으면 원래 것)으로 되돌리고, 레이저 검에 들어갔던 코일을 돌려준다.
  // 그 도구로 부순 기록(탄 코어, 닫힌 불살)도 지운다. 정의 루트에서 이미 열렸을 저장은 그대로 둔다
  const early = s => {
    const f = s.flags || {}, I = s.items || {}; if (f.hostile && f.greedy_hand_refused) { f.forge_open = true; return s; } let any = false;
    for (const k of Object.keys(I)) { const i = it(k); if (!i || !i.upgraded) continue; const to = i.upgradeFrom === 'wrench' ? 'wrench_tuned' : i.upgradeFrom === 'robe' ? 'robe_patched' : i.upgradeFrom; if (/^(laser_sword|power_hammer|electric_spear)$/.test(k) && !f.acid_repaired) I.power_coil = 1; I[to] = (I[to] || 0) + I[k]; delete I[k]; if (s.weapon === k) s.weapon = to; if (s.armor === k) s.armor = to; any = true; if (to === 'wrench_tuned') f.wrench_tuned = true; }
    if (any) for (const k of Object.keys(f)) if (k === 'used_upgraded_kill' || k === 'upgraded_wrench' || /^burnt_/.test(k)) delete f[k]; return s;
  };

  // 저장. migrations[n]은 n판 저장을 n+1판으로 옮긴다.
  RW.Save = {
    VERSION, KEY,
    migrations: { 0: s => { s.v = 1; return s; }, 1: s => { s.v = 2; return early(s); } },
    valid(s) {
      const num = v => typeof v === 'number' && Number.isFinite(v);
      return !!s && typeof s === 'object' && num(s.v) && s.v >= 0 && s.v <= VERSION && !!(RW.MAPS && RW.MAPS[s.map]) && num(s.x) && num(s.y);
    },
    revive(raw) {
      if (!this.valid(raw)) return null;
      let s = JSON.parse(JSON.stringify(raw));
      while (s.v < VERSION) s = this.migrations[s.v](s);
      const G = Object.assign(S.newGame(s.record), s, { record: Object.assign(newRecord(), s.record || {}) });
      if (!G.items || typeof G.items !== 'object') G.items = {};
      if (!G.flags || typeof G.flags !== 'object') G.flags = {};
      for (const k of Object.keys(G.items)) if (!it(k) || !(G.items[k] > 0)) delete G.items[k]; // 이름이 바뀐 아이템으로 멈추지 않게
      for (const k of ['weapon', 'armor']) if (G[k] && !G.items[G[k]]) G[k] = null;
      G.maxHp = Math.max(1, G.maxHp | 0); G.hp = U.clamp(G.hp | 0, 1, G.maxHp);
      return G;
    },
    load(st) {
      try {
        const o = JSON.parse(st.getItem(KEY)); if (!o || typeof o !== 'object') return { game: null, record: newRecord() };
        return { game: this.revive(o.game), record: Object.assign(newRecord(), o.record || {}) };
      } catch { return { game: null, record: newRecord() }; }
    },
    store(st, G) {
      try { st.setItem(KEY, JSON.stringify({ game: G, record: G.record, by: RW.VERSION })); return true; } catch { return false; }
    },
  };
  void U;
})(globalThis);
