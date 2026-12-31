// 길에서 걸려 오는 무전과 전화. 헤어진 친구가 헤어진 뒤에도 이야기에 남아 있게 한다. 한 번씩만, 조용할 때만 온다
(function (g) {
  'use strict'; const RW = g.RW, F = f => f; void F;
  const L = s => s.trim().split('\n').map(x => { const i = x.indexOf('|'), who = x.slice(0, i); return { who: ({ '-': '', 아: '아론', 어: '어시드', 바: '바이오먼트' })[who] ?? who, text: x.slice(i + 1) }; }), log = f => f.repaired_log && !f.broke_log, trk = f => f.has_phone && !f.broke_track, bio = f => f.bioment_test_done && !f.broke_bioment;
  RW.CALLS = [
    { id: 'log_mid', map: 's4_midair', if: log, via: '라디오에서 무전이 들어온다', say: L(`로그|들리나. 로그다. 네가 탄 것은 내 화면에 안 나온다. 하늘은 관할이 아니라서.
아|잘 도착했어. 근데 하늘이야. 버스를 잘못 탔어.
로그|…잘못 탄 것은 규정에 없다. 높은가?
아|엄청.
로그|양말은.
아|신었어.
로그|이상 없음.`) },
    { id: 'track_rest', map: 's4_rest', if: trk, via: '전화가 울린다', say: L(`트래크|여보세요! 나야! 여기 어디게? 나도 몰라! 그래서 전화했어!
아|나는 구름 위야. 폭풍 와서 갇혔어.
트래크|갇힌 이야기는 여행기에서 제일 길게 쓰는 데야. 천천히 해.
트래크|…있잖아. 걔는, 잘 있어?
아|어시드? 바꿔 줄까?
트래크|아니! 됐어! 그냥 물어본 거야! 끊는다!`) },
    { id: 'bio_city', map: 's4_undercloud', if: f => log(f) && bio(f), via: '라디오에서 무전이 들어온다', say: L(`로그|산 쪽 마을에서 물어 왔다. 덩치 큰 초록색이다. 인간 아이가 이 바다를 지났느냐고.
아|바이오먼트!
로그|지났다고 했다. 밥을 먹었느냐고 물었다. 먹었다고 했다. 몇 그릇이냐고 물었다.
아|뭐라고 했어?
로그|세 그릇. 한참 말이 없더군. 그러고는 나무에 적어야겠다고 했다. 무슨 뜻인가?
아|…우리끼리 아는 거야.`) },
    { id: 'jener_fly', map: 's5_gate', if: f => log(f) && f.cast_letter_done, via: '라디오에서 무전이 들어온다', say: L(`로그|섬의 장군이 부두에 서 있다. 사흘째다. 동생이 내려온다고 했다더군.
아|플라인이 정말 간대?
로그|어제는 삼백 미터까지 내려왔다가 올라갔다고 한다. 오늘은 이백. 장군은 매일 숫자를 적는다. “이상 없음. 다만, 가까워지고 있음.”`) },
    { id: 'log_last', map: 's5_archive', if: f => log(f) && f.ev_log_home, via: '라디오에서 무전이 들어온다', say: L(`로그|거기서부터는 무전이 안 닿는다고 들었다.
아|응. 그럴 거야.
로그|열두 번째 화면을 껐다. 볼 만큼 봤다. 자리가 하나 비었다.
로그|하늘을 비추게 돌려 놓았다. 아무것도 안 보인다. 그래도 켜 두겠다.`) },
  ];
  const step0 = RW.World.prototype.step; RW.World.prototype.step = function (...a) {
    const r = step0.apply(this, a), t = this.temp; if (!t || this.frame % 30) return r; const f = this.G.flags; if (this.mode !== 'play' || this.script || this.dialogue || this.menu || this.battle || this.fading || f.hostile || this.time < 7 || this.robots().some(e => e.aggro && !e.repaired && !e.broken)) return r;
    const c = RW.CALLS.find(q => q.map === this.map.id && !f['call_' + q.id] && q.if(f)); if (c && RW.Scripts) { f['call_' + c.id] = true; this.run('radio_call', c); } return r;
  };
  RW.callScript = function* (w, c) { w.sfx('radio'); w.toast(c.via + '.', c.via[0] === '전' ? undefined : 'radio'); yield .8; yield { say: c.say }; w.sfx('ui_ok', { vol: .5 }); w.autosave = true; };
})(globalThis);
