// 의견 보내기: 쓴 글에 지금 자리와 상황을 붙여 개발자가 보는 문서로 보낸다. 못 보내면 이 기기에 두었다가 다음에 다시 보낸다
(function (g) {
  'use strict';
  const RW = g.RW = g.RW || {}, KEY = 'robotworld.feedback', DRAFT = KEY + '.draft', F = RW.Feedback = {
    // 보내는 순간의 상황. 이름이나 연락처처럼 사람을 가리키는 것은 넣지 않는다
    state(w) {
      const n = g.navigator || {}, o = { 판: RW.RELEASE ? RW.RELEASE.version : RW.VERSION, 때: new Date().toISOString(), 화면: `${g.innerWidth || 0}x${g.innerHeight || 0}`, 휴대폰: !!(RW.Touch && RW.Touch.on), 기기: String(n.userAgent || '').slice(0, 160) }; if (!w || !w.map) return Object.assign(o, { 어디서: '제목 화면' });
      const G = w.G, f = G.flags, p = w.player, b = w.battle, near = w.ents.filter(e => !e.gone && !e.hidden && Math.hypot(e.x - p.x, e.y - p.y) < 110 && (e.name || e.id || e.kind)).slice(0, 8).map(e => [e.kind, e.name || e.id || ''].join(':'));
      return Object.assign(o, { 맵: `${w.map.name} (${w.map.id})`, 자리: [+(p.x / 32).toFixed(1), +(p.y / 32).toFixed(1)], 할일: RW.Objective ? RW.Objective(G) : '', 길: f.hostile ? '정의' : f.acid_repaired ? '어시드와 함께' : f.acid_left ? '혼자' : '아직', 섹션: G.section || 1, 생명력: `${G.hp}/${G.maxHp}`, 논시간: Math.round(G.time / 60) + '분', 도구: G.tool || '없음', 싸움: b ? `${b.foe.id} ${b.phase} ${b.turn}차례` : '아님', 대화: w.dialogue ? String((w.dialogue.lines && w.dialogue.lines[w.dialogue.i] || {}).text || '').slice(0, 60) : '아님', 곁에: near, 소지품: G.items, 표시: Object.keys(f).filter(k => f[k]) });
    },
    // 문서에서 읽기 쉬운 글
    body(text, s) { const { 표시: fl, 소지품: it, 곁에: nr, ...top } = s; return `${text}\n\n---\n${Object.entries(top).map(([k, v]) => `- ${k}: ${v}`).join('\n')}${nr && nr.length ? `\n- 곁에: ${nr.join(', ')}` : ''}${it ? `\n- 소지품: ${Object.entries(it).map(([k, n]) => k + '×' + n).join(', ')}` : ''}${fl ? `\n- 표시: ${fl.join(' ')}` : ''}`; },
    // 주소로 넘기는 글은 길이에 한도가 있다. 넘치면 맨 뒤의 표시부터 줄인다
    issue(repo, text, s) { const title = `[의견] ${s.맵 || s.어디서} · ${text.replace(/\s+/g, ' ').slice(0, 40)}`, q = Object.assign({}, s, { 표시: (s.표시 || []).slice() }); let u; do { u = `https://github.com/${repo}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(F.body(text, q))}`; if (u.length < 7000 || !q.표시.length) break; q.표시 = q.표시.slice(Math.ceil(q.표시.length * .2)); } while (true); return u; },
    waiting() { try { return JSON.parse(g.localStorage.getItem(KEY)) || []; } catch { return []; } },
    keep(L) { try { g.localStorage.setItem(KEY, JSON.stringify(L.slice(-20))); } catch { /* 저장을 막아 둔 기기 */ } },
    async post(m) {
      const c = RW.FEEDBACK, d = new g.FormData(), ctrl = new g.AbortController();
      const timeout = g.setTimeout(() => ctrl.abort(), 12000);
      d.append(c.text, m.text);
      d.append(c.state, m.state);
      try { await g.fetch(c.form, { method: 'POST', mode: 'no-cors', body: d, signal: ctrl.signal }); }
      finally { g.clearTimeout(timeout); }
    },
    draft(text) {
      try {
        if (text === undefined) return g.sessionStorage.getItem(DRAFT) || '';
        if (text) g.sessionStorage.setItem(DRAFT, text);
        else g.sessionStorage.removeItem(DRAFT);
      } catch { return ''; }
    },
    // 'sent' 보냈다 | 'open' 이슈 창을 열었다 | 'kept' 나중에 보내려고 남겨 두었다 | 'copied' 보낼 곳이 없어 복사했다
    async send(text, w) {
      const c = RW.FEEDBACK || {}, s = F.state(w), m = { text, state: F.body('', s).trim() };
      if (c.form) { try { await F.post(m); return 'sent'; } catch { F.keep([...F.waiting(), m]); return 'kept'; } }
      if (c.repo) { const t = g.open(F.issue(c.repo, text, s), '_blank'); if (t) return 'open'; } try { await g.navigator.clipboard.writeText(F.body(text, s)); } catch { /* 복사를 막아 둔 기기 */ } return 'copied';
    },
    async flush() { const L = F.waiting(); if (!L.length || !(RW.FEEDBACK || {}).form) return; const left = []; for (const m of L) try { await F.post(m); } catch { left.push(m); } F.keep(left); },
    // 글 쓰는 창
    open(w, done) {
      const doc = g.document, b = doc.createElement('div'); b.id = 'fb'; b.innerHTML = '<form><h2>의견 보내기</h2><p>막힌 곳, 이상한 점, 좋았던 점을 적어 주세요. 지금 있는 곳과 진행 상황이 함께 갑니다.</p><textarea maxlength="2000" rows="5" placeholder="예) 문이 열렸는데 지나갈 수 없어요."></textarea><details><summary>함께 보내는 것</summary><pre></pre></details><div class="bt"><button type="button" class="no">닫기</button><button type="submit">보내기</button></div><p class="st" role="status"></p></form>';
      const t = b.querySelector('textarea'), st = b.querySelector('.st'), go = b.querySelector('[type=submit]'); b.querySelector('pre').textContent = F.body('', F.state(w)).replace(/^\s*---\n/, ''); for (const n of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'touchmove', 'touchstart']) b.addEventListener(n, e => { e.stopPropagation(); if (n === 'keydown' && e.key === 'Escape') close(); });
      const close = () => { b.remove(); if (done) done(); }; b.querySelector('.no').onclick = close;
      t.value = F.draft();
      t.addEventListener('input', () => F.draft(t.value));
      b.querySelector('form').onsubmit = async e => {
        e.preventDefault();
        if (go.disabled) return;
        const v = t.value.trim();
        if (!v) { st.textContent = '한 줄이라도 적어 주세요.'; t.focus(); return; }
        go.disabled = true;
        st.textContent = '보내는 중…';
        try {
          const r = await F.send(v, w);
          st.textContent = { sent: '보냈습니다. 고맙습니다.', open: '새 창에서 초록색 단추를 누르면 전달됩니다.', kept: '지금은 보낼 수 없어 이 기기에 남겨 두었습니다. 다음에 게임을 열 때 다시 보냅니다.', copied: '보낼 곳을 열지 못해 글을 복사했습니다.' }[r];
          if (r !== 'copied' && F.draft().trim() === v) {
            F.draft('');
            if (t.value.trim() === v) t.value = '';
          }
        } catch {
          st.textContent = '전송이 끝나지 않았습니다. 글을 남겨 두었습니다.';
        } finally { go.disabled = false; }
      };
      doc.body.append(b); t.focus();
    },
  };
  if (typeof module !== 'undefined') module.exports = F; if (g.document && g.fetch) setTimeout(() => F.flush(), 5000);
})(globalThis);
