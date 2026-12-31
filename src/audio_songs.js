/* 악보 1: 프롤로그, 전투, 1섹션. 쓰는 법은 docs/사운드가이드.md 5절.
 * @이름 설정: k 으뜸음, mode 음계, bpm, m 한 마디 박수, lead ctr pad arp 악기, ap bp 반주 꼴, op 낮은 현의 되풀이(oi 악기), dp 타악, rev 울림, o 옥타브, once 한 번만
 * 구간 A B C: 첫 줄 화음(도수), 둘째 줄 선율(도수). form 구간:주선율 악기:뺄 성부:옥타브:세기
 * 아론의 주제: 5, 2. 1 3 | 6. 5 2 | 5, 2. 3 5 | 4 3 2 …  2도에서 멈춰 끝을 맺지 못한다. 대답 구절은 ending_true(악보 2)에만 있다. */
(function (g) {
"use strict";
const SONGS = `
@prologue_1 k=62 mode=lyd bpm=66 lead=flute ctr= pad=pad arp=glass ap=sparse bp=long dp=void rev=.7 o=1
A 1 2 1 5s 6 2 4 5s
  5,h 2h | 1h 3h | 2w | rw | 5,h 3h | 2h 6,h | 1q. 7,e 6,h | rw
form A:flute:a:0:.7 A:strings::0:.85
@prologue_2 k=62 mode=maj bpm=84 lead=piano ctr=cello pad=strings arp=harp ap=up8 bp=long dp=workshop rev=.35
A 1 4 6 5 1 4 2 5s
  5,q 2q. 1e 3q | 4q. 3e 6,h | 1e 2e 3q 5q 3q | 2h. 5,q | 5,q 2q. 1e 3q | 6q. 5e 4h | 4e 3e 2q 1q 6,q | 2w
form A:musicbox:c:1:.8 A:clar
@prologue_3 k=62 mode=min bpm=112 lead=marimba ctr=clar pad=dark arp=pluck ap=machine bp=oom op=gear oi=cello dp=line rev=.2
A 1 1 4 4 1 6 4 5
  1e re 5,e re 1e re 3e re | 1e re 5,e re 1e re 2e re | 4e re 1e re 4e re 6e re | 4e re 1e re 4e re 3e re | 5,q 2q. 1e 3q | 1e re 5,e re 1e re 3e re | 4e re 1e re 4e re 6e re | 5e re 2e re 5e re 4e re
form A::c:0:.8 A:clar::0:1
@prologue_4 k=62 mode=min bpm=100 lead=brass ctr=strings pad=dark arp=pluck ap=drive bp=pulse op=drive16 oi=cello dp=revolt rev=.35
A 1 6 4 5M 1 6 4 5M
  1h rq b2e 1e | 1h 6,h | 4q. 3e 4q 6q | 5h #7,h | 5,q 2q. 1e 3q | 6q. 5e 3h | 4q 6q 1^q 6q | #7w
form A:cello:a:0:.8 A:brass::0:1.1
@prologue_5 k=65 mode=maj bpm=66 lead=piano ctr=cello pad=strings arp=piano ap=sparse bp=long dp=none rev=.4
A 1 5 6 4+5 6 3 4 5s
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 3q 2h | 3q. 2e 1q 6,q | 7,h 5,h | 6,q 1q 4q 3q | 2w
form A:piano:c:0:.8 A:fiddle::0:.9
@prologue_6 k=65 mode=maj bpm=66 lead=radio ctr= pad=pad arp=radio ap=sparse bp=long dp=static rev=.2
A 1 5s 6 5s
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 3q 2h
Z 5s 5s 5s 5s
  2h rh | rw | rw | rw
form A::pab Z::apb:0:.6
@battle_in k=62 mode=min bpm=132 lead=fiddle ctr=brass pad=dark arp=steel ap=rush bp=hitin dp=enter rev=.3 once=1
A 1p
  5,e 2e 1e 3e 5h
form A
@boss_in k=62 mode=min bpm=100 lead=brass ctr=strings pad=dark arp=steel ap=rush bp=hitin dp=enterboss rev=.45 once=1
A 1p
  1,q b2,e 1,e 5,h
form A
@battle k=62 mode=min bpm=132 lead=fiddle ctr=brass pad=strings arp=piano ap=stab bp=drive op=drive332 oi=cello dp=fight rev=.18
A 1 1 6 7 1 3 4 5M
  5,e 2q. 1e 3q. | 2e 1e 7,e 1e 2h | 6,e 3q. 2e 1q. | 2e 3e 4e 2e 7,h | 5,e 2q. 1e 3q. | 5e 4e 3e 4e 5h | 6q. 5e 4q 3q | 2h #7,h
B 6 7 1 1 6 7 5M 5M
  3h 5q 3q | 4h 2h | 1q. 3e 5h | 5h. 4e 3e | 6h 5q 3q | 4q. 5e 6q 7q | #7h 5h | 5h. rq
C 1 4 1 5M 1 4 6+7 1
  1^e re 7e 1^e re 5e 3e 5e | 6e re 5e 6e re 4e 2e 4e | 5e re 4e 5e re 3e 1e 3e | 2e 3e 2e 1e #7,h | 1^e re 7e 1^e re 3^e 2^e 1^e | 6q. 7e 1^q 6q | 5q 4e 3e 4q 2q | 1h. rq
form A:fiddle:c:0:.9 A:brass:::1 B:strings::0:.95 C:fiddle:::1.05 B:clar:c:0:.85 C:brass:::1.05
@repair k=65 mode=maj bpm=80 m=3 lead=musicbox ctr=cello pad=strings arp=piano ap=waltz bp=long dp=bench rev=.22
A 1 6 4 5 1 3 4 1
  5,q 2e 1e 3q | 3h 1q | 6,e 1e 4q. 3e | 2h. | 5,q 2e 1e 3q | 5h 3q | 4e 3e 1q 6,q | 1h.
B 4 5 3 6 2 5 1 5s
  6q 5e 4e 1q | 2h 4q | 3q. 2e 3e 5e | 1h. | 4q 3e 2e 6,q | 7,h 2q | 1h 3q | 2h.
form A:musicbox:cp B:clar:c A:piano B:musicbox
@win_fix k=62 mode=maj bpm=104 lead=clar ctr=strings pad=strings arp=harp ap=up8 bp=walk dp=soft rev=.35 once=1
A 1 4 2+5s 1
  5,e 2q 1e 3e 5q. | 6q. 5e 1^h | 2^q 6q 5q 2q | 3w
form A
@win_break k=62 mode=min bpm=92 lead=cello ctr= pad=dark arp=piano ap=sparse bp=long dp=fallen rev=.6 once=1
A 1 6 4 1p
  1q 5,h. | 6,h 3,h | 4,q 6,h 5,q | 2h 1h
form A
@title k=62 mode=maj bpm=76 lead=flute ctr=strings pad=pad arp=harp ap=up8 bp=long dp=radio rev=.35
A 1 5 6 4+5 1 3 4 5s
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 3q 2h | 5,q 2q. 1e 3q | 6q. 7e 5h | 4q 3e 2e 6,q 1q | 2w
B 3 6 4 5 6 1 2 5
  3^q. 2^e 7q 5q | 6h. 5q | 4q. 5e 6q 1^q | 7h 5h | 3^q. 2^e 1^q 6q | 5h. 3q | 4q 6q 5q 4q | 2h. rq
form A:radio:cb::.9 A:piano:d B:flute A:strings:::1.05
@cabin k=65 mode=maj bpm=92 m=3 lead=flute ctr=cello pad=strings arp=piano ap=waltz bp=waltz dp=clock rev=.25
A 1 4 6 5 1 6 2 1
  5,q 2e 1e 3q | 6q 5e 2q. | 5,q 1e 2e 3q | 2h. | 5,q 2e 1e 3q | 5q 4e 3e 1q | 6,q 1e 3e 2q | 1h.
B 1 3 4 1 2 1 5 5
  3e 4e 5q 1^q | 7e 6e 5h | 4e 5e 6q 4q | 3h. | 2e 3e 4q 6q | 5q. 3e 1q | 2q 4e 3e 7,q | 2h.
form A:musicbox:c A:clar B:fiddle A:flute:d B:piano
@forest k=64 mode=dor bpm=96 lead=flute ctr=clar pad=strings arp=harp ap=leaf bp=walk dp=forest rev=.35
A 1 4 4 7 1 3 5 1
  5,q 2q. 1e 3q | 6q. 5e 2h | 4e 5e 6q 5q 3q | 4h. rq | 5,q 2q. 1e 3q | 7q. 6e 5h | 4e 3e 1e 3e 2q 7,q | 1w
B 1 4 3 7 7 1 4 5
  1^h 7q 5q | 6q. 5e 4h | 3q 5q 7q 1^q | 2^h. 1^q | 7h 6q 4q | 5q. 4e 3h | 4q 6q 5e 4e 3e 4e | 2w
C 1 4 4 5 3 4 1 5
  3h 2q 1q | 6,h. 1q | 4h 3q 1q | 2h. rq | 3h 5q 4q | 6h. 5q | 4q 2q 3q 1q | 2w
form A:flute:c B:clar C:fiddle:d A:pluck B:flute
@village k=67 mode=maj bpm=112 lead=clar ctr=marimba pad=accord arp=pluck ap=off bp=oom dp=village rev=.15
A 1 4 4 5 6 1 5 1
  5e 3e 5e 6e 5q 3q | 2e 3e 4e 2e 1h | 6,e 1e 2e 4e 3q 1q | 2h. 5,q | 5e 3e 5e 6e 1^q 6q | 5e 4e 3e 4e 5h | 4e 3e 2e 1e 7,q 2q | 1h. rq
B 1 2 4 1 6 4 5 5
  5,q 2q. 1e 3q | 6q. 5e 2h | 4q 6q. 5e 4q | 3h 5h | 5,q 2q. 1e 3q | 6q. 7e 1^h | 7e 6e 5e 4e 3q 4q | 2w
C 6 4 4 5 1 4 2 5
  1^q 7e 6e 7q 5q | 6q 5e 4e 5q 3q | 4e 5e 6e 7e 1^q 6q | 7h. 5q | 3^e 2^e 1^q 7e 6e 5q | 6e 5e 4q 3e 2e 1q | 2e 3e 4e 5e 6q 4q | 5w
form A:clar:p:0:.85 B:fiddle C:marimba A:accord:p B:clar:::1.05
@tunnel k=60 mode=min bpm=72 lead=clar ctr=glass pad=dark arp=vibes ap=drip bp=pulse op=creep oi=cello dp=cave rev=.6
A 1 1 5 5 6 4 5 5
  5,h 2h | 1h. 3q | 2w | rh 5,h | 6,h 3h | 2h. 1q | 7,w | rw
B 1 3 1 5 4 6 6 5M
  1^h. 7q | 5h. 4q | 3q 4q 5q 3q | 2w | 4h. 3q | 1h. 7,q | 6,q 7,q 1q 3q | 2w
form A:clar:c B:cello:::.9 A:glass B:strings:a
@boss_greedy k=62 mode=min bpm=146 lead=brass ctr=strings pad=dark arp=piano ap=stab bp=gallop op=gallop16 oi=cello dp=boss rev=.22
A 1 1 6 5M 1 4 5M 1
  1q. b2e 1q 5,q | 1e 3e 5q 4q 3q | 4q. 3e 1q 6,q | 5,h #7,h | 1q. b2e 1q 5q | 6q. 5e 4q 3q | 2e 3e 4q #7,q 2q | 1h. rq
B 1 4 4 1 1 3 4 5M
  5,q 2q. 1e 3q | 6q. 5e 2h | 4q 1^q. 7e 6q | 5h. 4q | 5,q 2q. 1e 3q | 7q. 6e 5h | 6q 5q 4q 3q | 2w
C 1 6 4 5M 1 3 4 5M
  1^e 1^e rq 7e 7e rq | 6e 6e rq 5q 3q | 4q. 3e 2q 4q | 5h #7h | 1^e 1^e rq 2^e 2^e rq | 3^q. 2^e 1^q 7q | 6q 4q 5q 2q | #7,w
form A:brass:c B:strings C:brass A:fiddle::1 B:brass:::1.05
@alone k=57 mode=min bpm=66 lead=piano ctr= pad=strings arp=piano ap=sparse bp=long dp=heart rev=.5
A 1 6 4 5 1 3 4 5
  5,h 2h | 1h 3h | 6h. 5q | 2w | 5,h 2h | 3h 5h | 4q 3q 1h | 2w
B 7 4 6 4 7 6 5 1
  7q 6q 5h | 4q 3q 2h | 1q 2q 3q 5q | 4w | 7q 6q 5h | 1^h 5h | 4q. 3e 2q 7,q | 1w
form A:piano:pd:1 B:cello:d A:clar B:piano
@forest_deep from=forest k=61 bpm=78 dp=cave bp=long rev=.5
form C:clar:d A:vibes:b C:cello B:flute:d
@greenhouse from=village k=65 bpm=90 pad=strings ap=up8 bp=long dp=bubble4 rev=.3
form B:marimba:d C:flute A:musicbox:d B:vibes
@village_night from=village k=62 bpm=66 pad=strings ctr=cello arp=harp ap=leaf bp=long dp=night rev=.45
form B:flute:c B:vibes C:clar:c A:musicbox::0:.8
@tunnel_rest from=cabin k=62 bpm=74 arp=harp dp=bubble rev=.5
form A:piano:cb B:clar A:vibes B:musicbox:b
@greedy_final from=boss_greedy k=64 bpm=160
form C:brass B:fiddle::1 A:brass B:strings C:fiddle::1
@ending from=title k=67 bpm=84 dp=soft
form A:strings B:flute A:musicbox:d B:strings
`;
const L = g.RW = g.RW || {}; L.AudioLib = L.AudioLib || {}; (L.AudioLib.songs = L.AudioLib.songs || []).push(SONGS); if (typeof module !== "undefined" && module.exports) module.exports = SONGS;
})(typeof window !== "undefined" ? window : globalThis);
