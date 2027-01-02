/* 악보 → 음표. audio_songs*.js의 글을 읽어 성부별 음표와 시간 순서의 사건으로 푼다. 소리와 무관한 순수 계산 */
(function (g) {
"use strict";
const Q = g.RW = g.RW || {}, LIB = Q.AudioLib = Q.AudioLib || {}, node = typeof module !== "undefined" && module.exports;
if (node && !LIB.songs) { require("./audio_songs.js"); require("./audio_songs2.js"); }
const SONGS = (LIB.songs || []).join("\n");
const THEME_ALIAS = { greedy_earth: "boss_greedy" };

/* 베이스 꼴: [박, 길이, 화음음(0근음 1셋째 2다섯째 3옥타브), 세기] */
const BASS = {
  long: [[0, 4, 0, .8]],
  waltz: [[0, 2, 0, .8], [2, 1, 2, .5]],
  walk: [[0, 1.5, 0, .8], [1.5, .5, 2, .5], [2, 1, 3, .65], [3, 1, 2, .55]],
  oom: [[0, .75, 0, .85], [1, .5, 2, .45], [2, .75, 2, .7], [3, .5, 0, .45]],
  pulse: [[0, .9, 0, .8], [1, .9, 0, .45], [2, .9, 0, .65], [3, .9, 2, .45]],
  gallop: [[0, .45, 0, .9], [.5, .2, 0, .5], [.75, .2, 0, .55], [1, .45, 0, .8], [1.5, .45, 3, .6], [2, .45, 0, .85], [2.5, .2, 0, .5], [2.75, .2, 0, .55], [3, .45, 2, .75], [3.5, .45, 3, .6]],
  drive: [[0, .45, 0, .9], [.5, .45, 0, .55], [1, .45, 3, .7], [1.5, .45, 0, .55], [2, .45, 0, .8], [2.5, .45, 2, .6], [3, .45, 3, .7], [3.5, .45, 2, .55]],
  march: [[0, .8, 0, .9], [1, .4, 0, .5], [2, .8, 2, .8], [3, .4, 2, .5], [3.5, .4, 0, .5]],
  sync: [[0, 1, 0, .85], [1.5, .9, 2, .65], [2.5, .4, 3, .6], [3, .9, 2, .6]],
  tres: [[0, 1.4, 0, .9], [1.5, 1.4, 0, .8], [3, .9, 3, .75]],
  hitin: [[0, 4, 0, 1]]
};
/* 펼침화음: [한 음 길이, 화음음 번호들(-1 쉼, 묶으면 함께 친다), 옥타브(기본 1)] */
const ARP = {
  up8: [.5, [0, 1, 2, 3, 4, 3, 2, 1]], waltz: [1, [-1, 1, 2, -1, 2, 1]], leaf: [.5, [0, 2, 1, -1, 3, 2, -1, 1]], off: [.5, [-1, 1, -1, 2, -1, 1, -1, 3]],
  drip: [1, [-1, -1, 3, -1, -1, 4, -1, -1]], drive: [.5, [0, 0, 2, 0, 1, 0, 2, 1]], sparse: [1, [0, 2, 3, 1]], wave3: [.5, [0, 1, 2, 3, 2, 1]],
  sync: [.5, [0, -1, 2, 1, -1, 3, 2, -1]], sonar: [.5, [3, -1, -1, -1, -1, -1, 2, -1]], machine: [.25, [0, -1, 2, 1, 3, -1, 2, 1, 0, 2, -1, 1, 3, 2, 1, -1]],
  rush: [.25, [0, 1, 2, 3, 4, 5, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1]], stab: [.25, [[0, 1, 2], -1, -1, [0, 1, 2], -1, -1, [1, 2, 3], -1, -1, -1, [0, 1, 2], -1, [1, 2, 3], -1, -1, -1], 0]
};
/* 낮은 현의 되풀이(긴장 층): [한 음 길이, 화음음 번호들, 힘주는 자리들] */
const OST = {
  gear: [.5, [0, 2, 0, 3, 0, 2, 0, 2], [0, 3, 6]], drive332: [.25, [0, 0, 0, 2, 0, 0, 3, 0, 0, 0, 2, 0, 3, 2, 1, 2], [0, 3, 6, 10, 12]], drive16: [.25, [0, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0, 2, 0, 1, 0], [0, 4, 8, 12]],
  gallop16: [.25, [0, -1, 0, 0, 2, -1, 0, 0, 0, -1, 0, 0, 3, -1, 2, 1], [0, 4, 8, 12]], creep: [1, [0, -1, 1, -1, 0, -1, 2, -1], [0]], tres16: [.5, [0, 0, 2, 0, 0, 3, 0, 2], [0, 3, 6]]
};
/* 타악: 16분음표 한 칸, 숫자는 세기(1~9), 마디보다 짧으면 되풀이. 이름 뒤 숫자는 그 층부터 들린다(k2 = 2층부터).
 * ! 하나만 적으면 구간마다 한 번(y는 구간 끝으로 차오르는 심벌, 나머지는 구간 첫 박).
 * k 북 K 큰북 s 작은북 h 가는 쇠 Y 심벌 y 차오르는 심벌 t 손북 T 톰 w 나무 v 테두리 x 셰이커 g 땅울림
 * c 렌치로 파이프 a 모루 q 톱니 손잡이 p 증기 r 라디오 잡음 R 길게 깔리는 잡음 n 풀벌레 */
const DRUM = {};
`none
radio r=4.........3..... x=........2.......
clock w=4...2...2... v=......2.....
bench w=3...1...1... q=............................................3... c=..................................2.....
forest w=3.....2...3..... x=3.1.2.1.3.1.2.12 t=5.......3..3....
village k=6.......5....... w=....4..2....4.3. x=3.2.3.2.3.2.3.2. t=..3...3.4.3...3.
night n=5.......3.....4.........5....... x=2.......1.......
cave g=5............... w=..........2..... c=......................................2.........................
line k=7...5...7...5... c=....5.......5..3 p=......4.......4. a=..............5................. x=3.2.3.2.3.2.3.2.
workshop w=....3.......2... a=........2....................... x=2...1...2...1... q=..............................................2.................
revolt K=8.......5....... T2=....4..5....5.7. s=..............2.4.....2.2.4.4.6. a=........5....... Y=!
static R=3...............................................................
enter K=9.....8.....9... a=9.....7......... T=..5.6.7.8....... s=....4.5.6.8..... Y=!
enterboss K=9.......8....... a=......6.....8... T=4.4.5.5.6.6.7.8. g=9.... Y=!
fallen g=6............................... c=........................................4.......................
fight k=8.....5...6..... x=3.2.3.2.3.2.3.2. c=......2........3 k2=...6....7..5.7.. s2=....7.......8..3 a2=............6............6..5... T3=..5.5...6.5.7.7. h3=5.4.5.4.5.4.5.4. Y=! y=!
boss K=8.......6....... g=5............... c=............3... k2=9..6..7.8..6.7.. s2=....8.......8.4. a2=......6.......7. T3=5.5.6.5.5.6.7.8. h3=5.4.5.4.5.4.5.4. Y=! y=!
warmarch K=8.......7....... s=5..34.4.6..34.44 a2=....6.......6... T3=..5...5...5.6.7. Y=! y=!
chase k=7...5...7...5... x=3.3.3.3.3.3.3.3. s2=....6.......6..4 h2=..3...3...3..33. T3=......5.....5.6. Y=!
rock k=8.....6.8....... s=....7.......7... h=4.2.4.2.4.2.4.2. a2=..............5.
heart g=4..3............
bubble w=..2.......2. x=2...1...1...
bubble4 w=3.....2.....2... x=2...1...2...1...
rain x=212121312121 g=3...........
waves x=2.3.4.5.4.3.
island t=6..4..5...4.5... x=3.2.3.2.3.2.3.2. w=....4..3....4...
march s=6..34.4.6..34.44 K=7.......7.......
machine k=8...6...8...6... c=....4.......4..2 h=3.33..3.3.33..3. p=..............4.
glide k=6.......6....... h=..3...3...3...3. x=3...2...3...2...
pulse k=6...4...6...4... h=..2...2...2..22.
void g=3...............................
dust x=3..2....3..2.... t=5.......3.......
soft k=4.......3....... x=2.1.2.1.2.1.2.1. v=........2.......
cell c=3............................... g=3...............
junk c=6.....3...4..... k=7.......6....... T=......4.......5. q=..............................4.
glitch k=8..8..5....8.8.. c=....5..2.....4.3 r=..6.......5..... h=4444..4.4.444...
tres K=9.....8.....7... s=......5.....8... h=4.3.3.4.3.3.4.3. a2=............7... T3=..5.5...5.5.6.7.
heavy g=7............... K=8.......8..6.... s2=........8....... a=..............4. T3=....5.5.....6.7.`.split("\n").forEach(l => {
  const [name, ...xs] = l.trim().split(/\s+/); DRUM[name] = xs.map(x => { const [k, pat] = x.split("="); return [k[0], pat, +k[1] || 0]; });
});

const MODES = { maj: [0,2,4,5,7,9,11], min: [0,2,3,5,7,8,10], dor: [0,2,3,5,7,9,10], mix: [0,2,4,5,7,9,10], lyd: [0,2,4,6,7,9,11] };
const LEN = { w: 4, h: 2, q: 1, e: .5, s: .25 }, mod = (a, n) => ((a % n) + n) % n;
const T = {};
(function parseSongs() {
  let cur = null, sec = null;
  for (const raw of SONGS.split("\n")) {
    const l = raw.trim(); if (!l || (l[0] === "#" && raw[0] !== " ")) continue;
    if (l[0] === "@") {
      const [name, ...kv] = l.slice(1).split(/\s+/), o = {};
      for (const x of kv) { const [k, v] = x.split("="); o[k] = v !== "" && !isNaN(v) ? +v : v; }
      cur = T[name] = Object.assign({ m: 4, o: 0 }, o.from ? T[o.from] : null, o);
    } else if (raw[0] === " ") cur[sec].lead = l;
    else if (l.startsWith("form ")) cur.form = l.slice(5).split(/\s+/);
    else { sec = l[0]; cur[sec] = { chords: l.slice(2) }; }
  }
})();
function pitch(th, step, acc) { return th.k + MODES[th.mode][mod(step, 7)] + 12 * Math.floor(step / 7) + (acc || 0); }
function parseLead(txt, th, id) {
  const out = []; let t = 0;
  txt.split("|").forEach((bar, bi) => {
    let sum = 0;
    for (const tok of bar.trim().split(/\s+/)) {
      const x = /^([#b]?)([1-7])([\^,]*)([whqes])(\.?)$|^r([whqes])(\.?)$/.exec(tok);
      if (!x) throw new Error(id + " 악보 오류: " + tok);
      const d = LEN[x[4] || x[6]] * (x[5] || x[7] ? 1.5 : 1);
      if (x[2]) {
        let s = +x[2] - 1; for (const c of x[3]) s += c === "^" ? 7 : -7;
        out.push({ t: t + sum, d, s, m: pitch(th, s, x[1] === "#" ? 1 : x[1] === "b" ? -1 : 0) });
      }
      sum += d;
    }
    if (Math.abs(sum - th.m) > 1e-9) throw new Error(id + " " + (bi + 1) + "마디 길이 " + sum);
    t += sum;
  });
  return out;
}
const QUAL = { M: [0, 4, 7], m: [0, 3, 7], d: [0, 3, 6], s: [0, 5, 7], t: [0, 2, 7], p: [0, 7, 12] };
function parseChords(txt, th) {
  const out = []; let t = 0;
  for (const bar of txt.split(/\s+/)) {
    const xs = bar.split("+"), d = th.m / xs.length;
    for (const x of xs) {
      const r = +x[0] - 1, root = pitch(th, r), iv = QUAL[x[1]] || [0, pitch(th, r + 2) - root, pitch(th, r + 4) - root];
      out.push({ t, d, pcs: iv.map(i => mod(root + i, 12)) }); t += d;
    }
  }
  return out;
}
const semi = (a, b) => { const x = Math.abs(a - b) % 12; return x === 1 || x === 11; };

/* 대선율: 주선율이 길게 머물 때 움직이고, 움직일 때 머문다. 화음음 중에서 가깝고 반대로 가는 음을 고른다. */
function counterLine(chords, lead) {
  const out = []; let prev = 64, prevLead = 72;
  const pick = (c, t, d, avoid) => {
    const over = lead.filter(n => Math.min(n.t + n.d, t + d) - Math.max(n.t, t) > .24);
    const top = over.length ? Math.min(...over.map(n => n.m)) : 80, dir = over.length ? over[0].m - prevLead : 0;
    let best = null, bs = 1e9;
    for (let m = 52; m <= 74; m++) {
      if (!c.pcs.includes(m % 12) || m === avoid || over.some(n => semi(n.m, m))) continue;
      const mv = m - prev, cost = Math.abs(mv) + (m > top - 3 ? 5 : 0) + (over.some(n => n.m % 12 === m % 12) ? 3 : 0) + (dir * mv > 0 ? 1.5 : 0) + Math.abs(m - 63) * .25;
      if (cost < bs) { bs = cost; best = m; }
    }
    if (best !== null) { out.push({ t, d, m: best }); prev = best; }
    if (over.length) prevLead = over[over.length - 1].m;
  };
  for (const c of chords) {
    const end = c.t + c.d, held = lead.find(n => n.d >= 1.5 && n.t >= c.t && n.t + n.d <= end + 1e-9), h = held ? held.t - c.t : 0;
    if (held && c.d >= 3 && h + 1 < c.d) {
      let t = c.t;
      for (const x of [h + 1, h + 1.5, h + 2].filter(x => x < c.d).concat(c.d)) { pick(c, t, c.t + x - t, prev); t = c.t + x; }
    } else pick(c, c.t, c.d);
  }
  return out;
}
/* 화음 자리바꿈: 앞 화음에서 가장 적게 움직이는 자리 */
function voicings(chords) {
  let prev = null;
  return chords.map(c => {
    let best, bs = 1e9;
    for (let i = 0; i < 3; i++) for (let lo = 50; lo < 62; lo++) {
      if (lo % 12 !== c.pcs[i]) continue;
      const v = [lo]; for (let k = 1; k < 3; k++) v.push(v[k - 1] + (mod(c.pcs[(i + k) % 3] - v[k - 1], 12) || 12));
      if (v[2] > 76) continue;
      const cost = (prev ? v.reduce((s, x, k) => s + Math.abs(x - prev[k]), 0) : 0) + Math.abs(v[1] - 61) * .6;
      if (cost < bs) { bs = cost; best = v; }
    }
    return (prev = best);
  });
}

const cache = {}, ERR = { lead: .012, counter: .014, pad: .02, arp: .009, bass: .006, ost: .006, drums: .004 };
/* 곡 하나를 {parts, chords, events, seconds …}로 푼다. t와 d는 박, events의 at과 len은 초.
 * events에는 사람의 손처럼 조금씩 어긋난 시간과 세기가 들어간다(늘 같은 값이라 시험할 수 있다) */
function score(id) {
  id = THEME_ALIAS[id] || id;
  if (cache[id]) return cache[id];
  const th = T[id]; if (!th) return null;
  const parts = { lead: [], counter: [], pad: [], arp: [], bass: [], ost: [], drums: [] }, chords = [], secs = [], spb = 60 / th.bpm; let t0 = 0;
  th.form.forEach((f, fi) => {
    const [name, inst, omit = "", oct = 0, force] = f.split(":"), has = p => !omit.includes(p), w = +force || [.88, .95, 1, .95, 1][fi % 5];
    const ch = parseChords(th[name].chords, th), lead = parseLead(th[name].lead, th, id), len = ch[ch.length - 1].t + ch[ch.length - 1].d, up = th.o + +oct;
    secs.push(t0); for (const n of lead) { n.m += up * 12; n.s += up * 7; }
    const shape = t => w * (.6 + .2 * Math.sin(Math.PI * t / len) + .07 * Math.sin(Math.PI * (t % (th.m * 2)) / (th.m * 2)) + (t % th.m === 0 ? .1 : t % 1 === 0 ? .04 : 0));
    if (has("l")) for (const n of lead) parts.lead.push({ t: t0 + n.t, d: n.d, m: n.m, s: n.s, v: Math.min(1, shape(n.t)), i: inst || th.lead });
    if (th.ctr && has("c")) for (const n of counterLine(ch, lead)) parts.counter.push({ t: t0 + n.t, d: n.d, m: n.m, v: .5 * shape(n.t) + .12, i: th.ctr });
    const vo = voicings(ch);
    ch.forEach((c, ci) => {
      const v = vo[ci], at = t0 + c.t, tones = [0, mod(c.pcs[1] - c.pcs[0], 12), mod(c.pcs[2] - c.pcs[0], 12) || 12, 12];
      chords.push({ t: at, d: c.d, pcs: c.pcs });
      if (has("p")) for (const m of v) parts.pad.push({ t: at, d: c.d, m, v: .42 * w, i: th.pad });
      if (has("b")) {
        const root = 31 + mod(c.pcs[0] - 31, 12);
        for (const [b, d, k, x] of BASS[th.bp]) if (b < c.d) parts.bass.push({ t: at + b, d: Math.min(d, c.d - b), m: root + tones[k], v: x * w, i: d >= 2 || th.pad === "dark" && d >= .8 ? "cello" : "bass" });
      }
      if (th.op && has("o")) {
        const [st, ix, hard] = OST[th.op], root = 38 + mod(c.pcs[0] - 38, 12), n = Math.round(c.d / st), off = Math.round(c.t / st);
        for (let k = 0; k < n; k++) { const q = (k + off) % ix.length; if (ix[q] >= 0) parts.ost.push({ t: at + k * st, d: st, m: root + tones[ix[q]], v: (hard.includes(q) ? .8 : .5) * w, i: th.oi }); }
      }
      if (has("a")) {
        const [st, ix, lift = 1] = ARP[th.ap], n = Math.round(c.d / st), off = ix.length % n ? Math.round(c.t / st) : ix.length > n ? Math.round(c.t / st) : 0;
        for (let k = 0; k < n; k++) for (const j of [].concat(ix[(k + off) % ix.length])) if (j >= 0) parts.arp.push({ t: at + k * st, d: st, m: v[j % 3] + 12 * Math.floor(j / 3) + 12 * lift, v: (k % 4 ? .36 : .48) * w, i: th.arp });
      }
    });
    if (has("d")) for (const [k, pat, y] of DRUM[th.dp]) {
      if (pat === "!") { const back = Math.min(len, 2.15 / spb); parts.drums.push({ t: k === "y" ? t0 + len - back : t0, k, v: k === "y" ? .55 : .5 * w, y }); continue; }
      for (let q = 0; q < len * 4; q++) {
        const fill = q >= len * 4 - 4 && (k === "s" || k === "T"), c = pat[q % pat.length], x = fill ? 4 + q % 4 : c === "." ? 0 : +c; // 구간 끝 한 박은 채워 넣기로 다음을 예고한다
        if (x) parts.drums.push({ t: t0 + q / 4, k, v: Math.min(1, x / 9 * w * (q % 32 > 15 && q % 4 ? .85 : 1)), y });
      }
    }
    t0 += len;
  });
  const events = []; let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const rnd = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  for (const p in parts) for (const n of parts[p]) {
    const late = (rnd() + rnd()) / 2 * ERR[p] + (p === "lead" ? .006 : 0), at = n.t * spb;
    events.push({ at: Math.max(0, at + late), len: (n.d || 0) * spb, p: n.y ? p + n.y : p, m: n.m, v: Math.min(1, n.v * (1 + rnd() * .09)), i: n.k ? "d:" + n.k : n.i });
  }
  events.sort((a, b) => a.at - b.at);
  return (cache[id] = { id, bpm: th.bpm, meter: th.m, bars: t0 / th.m, beats: t0, seconds: t0 * spb, bar: th.m * spb, key: th.k, loop: !th.once, rev: th.rev, chords, parts, events, secs: secs.map(t => t * spb) });
}
const api = { score, themes: Object.keys(T), THEME_ALIAS };
LIB.score = api; if (node) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
