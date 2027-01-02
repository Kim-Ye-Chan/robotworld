/* 로봇월드 사운드. 외부 파일 없이 WebAudio로 합성한다.
 * 1) 악보(순수 데이터) → 2) score(): 음표 배열로 풀기 → 3) create(): 재생기
 * 쓰는 법과 이름 목록은 docs/사운드가이드.md */
(function (g) {
"use strict";

/* ================= 1. 악보 =================
 * @이름 뒤에 설정(k 으뜸음 MIDI, mode 음계, m 한 마디 박수, ctr 대선율 악기, ap/bp/dp 반주·베이스·타악 꼴, rev 울림, o 옥타브).
 * A B C 구간은 화음 한 줄, 선율 한 줄.
 * 선율: 음계의 도수로 적는다. 5,q = 아래 5도음 4분음표, 1^h = 위 1도음 2분음표, #4e = 반음 올린 8분음표, rq = 쉼표. 길이 w h q e s, 점은 1.5배.
 * 화음: 마디마다 도수 하나, +는 마디를 균등 분할. 뒤에 M 장 m 단 d 감 s sus4 t sus2 p 5도만. 없으면 음계대로.
 * form: 구간[:주선율 악기[:뺄 성부[:옥타브]]]  성부 l주선율 c대선율 p화음 a펼침 b베이스 d타악
 *
 * 아론의 주제: 5, 2. 1 3 | 6. 5 2 | 5, 2. 3 5 | 4 3 2 …  2도에서 멈춰 끝을 맺지 못한다.
 * 대답 구절(6, 3. 2 4 | 1^. 7 5 | 6 5 3 2 | 1)은 ending_true에만 있다. */
const SONGS = `
@title k=62 mode=maj bpm=76 lead=flute ctr=strings pad=pad arp=harp ap=up8 bp=long dp=radio rev=.35
A 1 5 6 4+5 1 3 4 5s
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 3q 2h | 5,q 2q. 1e 3q | 6q. 7e 5h | 4q 3e 2e 6,q 1q | 2w
B 3 6 4 5 6 1 2 5
  3^q. 2^e 7q 5q | 6h. 5q | 4q. 5e 6q 1^q | 7h 5h | 3^q. 2^e 1^q 6q | 5h. 3q | 4q 6q 5q 4q | 2h. rq
form A:radio:cba A:flute:d B:flute A:strings
@cabin k=65 mode=maj bpm=92 m=3 lead=flute ctr=clar pad=pad arp=harp ap=waltz bp=waltz dp=clock rev=.25
A 1 4 6 5 1 6 2 1
  5,q 2e 1e 3q | 6q 5e 2q. | 5,q 1e 2e 3q | 2h. | 5,q 2e 1e 3q | 5q 4e 3e 1q | 6,q 1e 3e 2q | 1h.
B 1 3 4 1 2 1 5 5
  3e 4e 5q 1^q | 7e 6e 5h | 4e 5e 6q 4q | 3h. | 2e 3e 4q 6q | 5q. 3e 1q | 2q 4e 3e 7,q | 2h.
form A:musicbox:cb A:flute B:musicbox A:clar:d
@forest k=64 mode=dor bpm=96 lead=flute ctr=clar pad=pad arp=pluck ap=leaf bp=walk dp=forest rev=.3
A 1 4 4 7 1 3 5 1
  5,q 2q. 1e 3q | 6q. 5e 2h | 4e 5e 6q 5q 3q | 4h. rq | 5,q 2q. 1e 3q | 7q. 6e 5h | 4e 3e 1e 3e 2q 7,q | 1w
B 1 4 3 7 7 1 4 5
  1^h 7q 5q | 6q. 5e 4h | 3q 5q 7q 1^q | 2^h. 1^q | 7h 6q 4q | 5q. 4e 3h | 4q 6q 5e 4e 3e 4e | 2w
C 1 4 4 5 3 4 1 5
  3h 2q 1q | 6,h. 1q | 4h 3q 1q | 2h. rq | 3h 5q 4q | 6h. 5q | 4q 2q 3q 1q | 2w
form A:flute B:clar C:flute:d A:pluck
@village k=67 mode=maj bpm=112 lead=clar ctr=marimba pad=pad arp=pluck ap=off bp=oom dp=village rev=.15
A 1 4 4 5 6 1 5 1
  5e 3e 5e 6e 5q 3q | 2e 3e 4e 2e 1h | 6,e 1e 2e 4e 3q 1q | 2h. 5,q | 5e 3e 5e 6e 1^q 6q | 5e 4e 3e 4e 5h | 4e 3e 2e 1e 7,q 2q | 1h. rq
B 1 2 4 1 6 4 5 5
  5,q 2q. 1e 3q | 6q. 5e 2h | 4q 6q. 5e 4q | 3h 5h | 5,q 2q. 1e 3q | 6q. 7e 1^h | 7e 6e 5e 4e 3q 4q | 2w
C 6 4 4 5 1 4 2 5
  1^q 7e 6e 7q 5q | 6q 5e 4e 5q 3q | 4e 5e 6e 7e 1^q 6q | 7h. 5q | 3^e 2^e 1^q 7e 6e 5q | 6e 5e 4q 3e 2e 1q | 2e 3e 4e 5e 6q 4q | 5w
form A:clar B:flute C:marimba A:musicbox B:clar
@tunnel k=60 mode=min bpm=72 lead=clar ctr=glass pad=dark arp=glass ap=drip bp=pulse dp=cave rev=.55
A 1 1 5 5 6 4 5 5
  5,h 2h | 1h. 3q | 2w | rh 5,h | 6,h 3h | 2h. 1q | 7,w | rw
B 1 3 1 5 4 6 6 5M
  1^h. 7q | 5h. 4q | 3q 4q 5q 3q | 2w | 4h. 3q | 1h. 7,q | 6,q 7,q 1q 3q | 2w
form A:clar:c B:clar A:glass B:strings:a
@boss_greedy k=62 mode=min bpm=152 lead=brass ctr=strings pad=dark arp=pluck ap=drive bp=gallop dp=boss rev=.15
A 1 4 6 5M 1 4 5M 1
  1e 1e 3e 1e 5q 4e 3e | 2e 2e 4e 2e 6q 5e 4e | 3e 5e 1^q. 7e 6q | 5h. rq | 1e 1e 3e 1e 5q 6e 7e | 1^q. 7e 6q 4q | 5e 4e 3e 4e 2q #7,q | 1h. rq
B 1 4 4 1 1 3 4 5M
  5,q 2q. 1e 3q | 6q. 5e 2h | 4q 1^q. 7e 6q | 5h. 4q | 5,q 2q. 1e 3q | 7q. 6e 5h | 6q 5q 4q 3q | 2w
C 1 6 4 5M 1 3 4 5M
  1^e 1^e rq 7e 7e rq | 6e 6e rq 5q 3q | 4q. 3e 2q 4q | 5h #7h | 1^e 1^e rq 2^e 2^e rq | 3^q. 2^e 1^q 7q | 6q 4q 5q 2q | #7,w
form A:brass B:strings C:brass A:lead8 B:brass
@battle k=62 mode=dor bpm=136 lead=lead8 ctr=clar pad=dark arp=pluck ap=drive bp=drive dp=rock rev=.12
A 1 1 4 5 1 3 4 1
  5,q 2q. 1e 3q | 4e 5e 4e 3e 1q 5q | 6q. 5e 4q 3q | 2h. rq | 5,q 2q. 1e 3q | 7q 5e 4e 5h | 4e 3e 1e 3e 4q 6q | 5h. rq
B 1 4 3 7 1 4 1 1
  1^q. 7e 5q 7q | 6q. 4e 1h | 3q 5q 7q 5q | 4h 2h | 1^q. 7e 5q 2^q | 1^q 6q 4h | 3e 4e 5e 4e 3q 1q | 1h. rq
form A B:brass A:strings:a B
@alone k=57 mode=min bpm=66 lead=piano ctr= pad=pad arp=piano ap=sparse bp=long dp=heart rev=.5
A 1 6 4 5 1 3 4 5
  5,h 2h | 1h 3h | 6h. 5q | 2w | 5,h 2h | 3h 5h | 4q 3q 1h | 2w
B 7 4 6 4 7 6 5 1
  7q 6q 5h | 4q 3q 2h | 1q 2q 3q 5q | 4w | 7q 6q 5h | 1^h 5h | 4q. 3e 2q 7,q | 1w
form A:piano:pd:1 B:piano:d A:clar B:piano
@undersea k=63 mode=lyd bpm=100 m=3 lead=vibes ctr=flute pad=pad arp=harp ap=wave3 bp=long dp=bubble rev=.5
A 1 2 1 3 1 2 3 1
  5,q 2e 1e 3q | 6q 5e 2q. | 3e 5e 7q 6q | 5h. | 5,q 2e 1e 3q | 4q 3e 2e 6q | 7q 5e 3e 2q | 3h.
B 6 3 2 6 6 5 2 5
  1^h 7q | 5h 6q | 4h 3q | 3h. | 1^q 2^q 3^q | 2^h 7q | 6q 7e 6e 4q | 5h.
form A:vibes B:flute A:musicbox B:strings A:vibes
@johnny_ho k=67 mode=min bpm=80 m=3 lead=accord ctr=strings pad=pad arp=harp ap=waltz bp=waltz dp=rain rev=.4
A 1 4 6 5 1 4 5 1
  1q 3q 5q | 4h 3q | 2q 3q 1q | 5,h. | 5,q 2e 1e 3q | 6q 5e 4q. | 4q 2q 7,q | 1h.
B 3 6 4 1 4 1 5 5M
  5q 1^q 7q | 6h 5q | 4q 6q 5q | 3h. | 4q 5q 6q | 5h 1q | 2q 4q 3e 2e | 2h.
form A:accord B:flute A:musicbox:b B:accord A:strings
@island k=62 mode=mix bpm=104 lead=marimba ctr=flute pad=pad arp=pluck ap=sync bp=sync dp=island rev=.2 o=1
A 1 4 7 1 1 4 7 1
  1e 3e 5e 3e 6q 5q | 4e 5e 3e 1e 2h | 7,e 2e 4e 2e 5q 4q | 3h. rq | 5,q 2q. 1e 3q | 6q. 5e 2h | 4e 3e 2e 1e 7,q 2q | 1h. rq
B 1 4 4 5 7 1 4 5
  5h 6q 7q | 1^h 5h | 4q. 5e 6q 4q | 5w | 7q. 6e 5q 4q | 3q 5q 1^h | 6q 4q 2q 4q | 2w
form A B:flute A:pluck:d B:clar
@base k=61 mode=min bpm=92 lead=clar ctr=brass pad=dark arp=lead8 ap=sonar bp=march dp=march rev=.3
A 1 1 4 5M 1 4 4+5M 1
  1e re 1e 3e 2q 1q | 5,h. rq | 1e re 1e 3e 4q 3q | 2h. rq | 5,q 2q. 1e 3q | 6q. 5e 4h | 3q 1q 2q #7,q | 1h. rq
B 1 7 6 3 4 4 5M 1
  5e 5e 5e 6e 5q 3q | 4e 4e 4e 5e 4q 2q | 3q. 4e 5q 1^q | 7h. 5q | 6q. 5e 4q 3q | 2q. 3e 4q 6q | 5q 4q 2q #7,q | 1h. rq
form A:clar:c B:brass A:strings B:clar
@industrial k=66 mode=dor bpm=120 lead=lead8 ctr=brass pad=dark arp=pluck ap=machine bp=drive dp=machine rev=.15
A 1 3 1 5 1 1 4 1
  1q. 3e 4q 5q | 7q. 5e 4h | 3e 4e 3e 1e 7,q 1q | 2h. rq | 1q. 3e 4q 5q | 1^q. 7e 5h | 6q 5e 4e 3q 4q | 1h. rq
B 1 4 3 7 4 1 4 5
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4h 2h | 1^q 7e 5e 6q 4q | 5q 3e 1e 4h | 3q 4q 6q 5q | 2w
form A B:clar A:brass B:strings:d A
@midair k=57 mode=maj bpm=126 lead=strings ctr=flute pad=pad arp=harp ap=up8 bp=pulse dp=glide rev=.35 o=1
A 1 4 3 6 4 5 5+4 5
  5,q 2q. 1e 3q | 6h. 5q | 3^h 2^q 7q | 1^h 5h | 4q 6q 1^q 3^q | 2^h. 7q | 7q 5q 6q 4q | 5w
B 6 3 4 5 6 1 4+5 1
  3^q. 2^e 1^h | 7q. 6e 5h | 6q 1^q 4^q 3^q | 2^h. rq | 3^q. 2^e 1^h | 5^q. 3^e 2^h | 1^q 6q 7q 2^q | 1^h. rq
form A:flute B:strings A:strings B:flute A:vibes:d
@factory k=64 mode=min bpm=132 lead=pluck ctr=clar pad=dark arp=marimba ap=off bp=oom dp=machine rev=.12 o=1
A 1 4 3 5 1 4 5M 1
  1e re 5e re 4e 3e 4e re | 2e re 6e re 5e 4e 5e re | 3e 4e 5e 6e 7q 5q | 6e 5e 4e 3e 2q rq | 1e re 5e re 4e 3e 4e re | 1^e re 7e re 6e 5e 4e re | 3e 1e 2e 3e 2q #7,q | 1q rq 1^q rq
B 1 4 1 6 1 4 1 5M
  5,q 2q. 1e 3q | 6q. 5e 2h | 3q 7,q 1q 5,q | 6,h. rq | 5,q 2q. 1e 3q | 4q. 5e 6h | 5e 4e 3e 2e 4q 3q | 2w
form A A:clar B:lead8 A:marimba B:clar
@space_lab k=65 mode=lyd bpm=104 lead=vibes ctr=glass pad=pad arp=glass ap=machine bp=pulse dp=pulse rev=.4
A 1 2 6 2 1 2 3 5
  3q 5e 7e 6h | 2q 4e 6e 7h | 3q 5e 7e 1^q 7q | 6h. rq | 5,q 2q. 1e 3q | 6q. 5e 2h | 3e 5e 6e 7e 5q 3q | 2w
B 3 2 6 3 3 5 2 5
  7h 5h | 6q. 7e 2^h | 1^q 7q 6q 3q | 5h. rq | 7h 3^h | 2^q. 1^e 7h | 6q 4q 2q 3q | 2w
form A:vibes B:flute A:musicbox:d B:strings
@space k=62 mode=maj bpm=60 lead=vibes ctr=strings pad=pad arp=glass ap=sparse bp=long dp=void rev=.65
A 1 6 4 5 1 3 4 1
  5,h 2h | 1h 3h | 6h. 5q | 2w | 5,h 2h | 3h 5h | 1^h 7h | 5w
B 6 3 4 5 1 5 4 5s
  3^h. 2^q | 7h. 5q | 6h 1^h | 2^w | 3^h. 5^q | 2^h. 7q | 1^q 7q 6q 5q | 2w
form A:vibes:c B:flute A:strings
@mars k=57 mode=min bpm=84 lead=pluck ctr=clar pad=pad arp=harp ap=leaf bp=long dp=dust rev=.4 o=1
A 1 4 6 4 1 6 4+7 1
  5,q 2q. 1e 3q | 4h. 3q | 1q 3q. 4e 5q | 4w | 5,q 2q. 1e 3q | 6q. 5e 3h | 4q 3q 1q 7,q | 1w
B 3 4 5 3 3 7 3+5 1
  3e 5e 7q 5q 3q | 4e 6e 1^q 6q 4q | 5e 7e 2^q 1^q 7q | 5h. rq | 3e 5e 7q 5q 1^q | 7q. 6e 4h | 3q 5q 4q 2q | 1w
form A:pluck A:flute B:marimba B:strings
@second_earth k=64 mode=maj bpm=92 lead=flute ctr=strings pad=pad arp=harp ap=up8 bp=walk dp=soft rev=.35
A 1 3 4 1 2 1 2+6 5
  3q. 4e 5q 1^q | 7h 5h | 6q. 7e 1^q 6q | 5w | 4q. 5e 6q 1^q | 5h 3h | 2q 4q 3q 1q | 2w
B 1 5 6 4 6 3+4 2 5
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 6q 5h | 1^q 3^q. 2^e 1^q | 7q 5q 6h | 4q 6q 5q 4q | 2w
form A:flute B:strings A:vibes B:flute
@ending_true k=62 mode=maj bpm=80 lead=flute ctr=strings pad=pad arp=harp ap=up8 bp=walk dp=soft rev=.4
A 1 5 6 4+5 4 1 2+5 1
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 3q 2h | 6,q 3q. 2e 4q | 1^q. 7e 5h | 6q 5q 3q 2q | 1w
B 6 4 5 1 4 6 4+5 5
  3^q. 2^e 1^q 5q | 6h 1^h | 7q. 1^e 2^q 5q | 3^w | 4^q. 3^e 2^q 1^q | 3^q. 2^e 1^h | 6q 1^q 7q 2^q | 2^h 5h
C 1 4 6 4 2 1 4+1 1
  5,q 2q. 1e 3q | 1^w | 5,q 2q. 3e 5q | 1^h. 7q | 6q 1^q 3^q 2^q | 1^h 5h | 3q 2q 1h | 1w
form A:radio:cbad A:flute:d B:flute A:strings C:musicbox:d
@ending_normal k=62 mode=maj bpm=72 lead=piano ctr=strings pad=pad arp=harp ap=sparse bp=long dp=soft rev=.45
A 1 5 6 4+5 6 2 4+5s 6
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 3q 2h | 3q. 2e 1q 6,q | 2h. 1q | 4q 3q 1q 2q | 6,w
B 6 1 4 3 6 2 1+5 6
  1^h 7q 6q | 5h. 3q | 4q. 5e 6q 1^q | 7w | 6h 5q 3q | 4h 2h | 3q 1q 2q 7,q | 1w
form A:piano:cd B:flute:d A:strings B:piano
@prison k=59 mode=min bpm=56 lead=clar ctr=glass pad=dark arp=glass ap=drip bp=pulse dp=cell rev=.6
A 1 1 5M 5M 1 6 5M 1
  1h 2h | 3h. 2q | 5,w | rw | 5,h 2h | 1h 3h | 2h. #7,q | 1w
B 6 4 5M 1 4 6 5M 1
  6h 5h | 4h. 3q | 2h 4h | 3w | 6h 5h | 1^h. 5q | 4q 2q #7,h | 1w
form A:clar:c B:strings A:musicbox:a
@junkyard k=55 mode=min bpm=92 lead=accord ctr=clar pad=dark arp=pluck ap=off bp=oom dp=junk rev=.25 o=1
A 1 4 1 5 1 4 1+5 1
  1q re 3e 2q 1q | 4q re 5e 4q 3q | 5,q 2q. 1e 3q | 2h. rq | 1q re 3e 2q 1q | 6q re 5e 4q 6q | 5q 3q 4q 2q | 1h. rq
B 3 4 7 3 4 1 5M 1
  5h. 4e 3e | 4h 1h | 7,q 1q 2q 4q | 3w | 6h. 5e 4e | 5h 3h | 2q 3e 4e 2q #7,q | 1h. rq
form A B:clar A:marimba B:strings:d
@glitch k=60 mode=min bpm=110 lead=radio ctr=glass pad=dark arp=lead8 ap=machine bp=gallop dp=glitch rev=.3
A 1 4 6 1p 1 4 5 1p
  5,e 5,e 5,e 2e re 2e 1e 3e | 3s 3s 3s 3s re 6e 5q 2q | 5,q 2q. b2e 1q | re 3e re 3e #4q rq | 5,e 5,e 2q 1e 1e 3q | 6e 6e 6e 5e 2h | #4q 3q b2q 7,q | 1h. rq
B 1p 4 1 5 1p 1 5 5
  1^q #7q 7q #6q | 6q 5q #4q 4q | 3e re 3e re 2e re 2e re | 5,w | 1^q #7q 7q #6q | 5,q 2q. 1e 3q | 2s 2s 2s 2s 1q 2s 2s 2s 2s 1q | rw
form A:radio:b B:lead8 A:musicbox:d B:radio
@boss_genre k=65 mode=min bpm=138 lead=brass ctr=strings pad=dark arp=lead8 ap=drive bp=march dp=march rev=.2
A 1 3 4 5 1 3 4+5M 1
  5q 5e 5e 1^q 7e 6e | 5q. 4e 3q 5q | 4q 4e 4e 6q 5e 4e | 2h. rq | 5q 5e 5e 1^q 2^e 3^e | 2^q. 1^e 7q 5q | 6q 4q 5q #7,q | 1h. rq
B 1 4 6 5 3 6 4+5 5M
  5,q 2q. 1e 3q | 6q. 5e 4h | 3q 5q. 4e 3q | 2h. rq | 1^h 7q 5q | 6h 5q 3q | 4e 5e 6e 4e 5q 2q | 5w
form A B:strings A:lead8 B:brass A
@boss_power_log k=67 mode=min bpm=146 lead=lead8 ctr=strings pad=dark arp=glass ap=machine bp=tres dp=tres rev=.2
A 1 1 6 4 1 7 5M 1
  1q. 5q. 4q | 3q. 2q. 1q | 6q. 5q. 3q | 4h. rq | 1q. 5q. 4q | 7q. 6q. 5q | 4q. 2q. #7,q | 1h. rq
B 1 4 1 4 1 4 5 5M
  5,q 2q. 1e 3q | 6q. 5e 2h | 1^e 7e 5e 7e 1^q 5q | 4h 6h | 5q. 3q. 1q | 4q. 6q. 1^q | 2^q. 1^q. 7q | 5w
form A B:brass A:strings B A
@boss_track k=57 mode=dor bpm=134 lead=strings ctr=clar pad=pad arp=pluck ap=up8 bp=drive dp=rock rev=.25 o=1
A 1 3 1 4 1 4 3 5
  3e 4e 5q 3e 4e 5q | 7q 6e 5e 4h | 3e 4e 5q 1^q 7q | 6h. rq | 5,q 2q. 1e 3q | 6q. 5e 4h | 3e 2e 1e 2e 3q 5q | 2h. rq
B 1 5 4 3 1 5 4 5
  1^h 2^q 3^q | 2^h 7h | 1^q 6q 4q 6q | 5w | 3^h 2^q 1^q | 7h 2^h | 1^e 7e 6e 5e 4q 6q | 5w
form A:flute B:strings A:lead8 B:brass A:musicbox:d
@boss_skilder k=60 mode=min bpm=118 lead=organ ctr=brass pad=dark arp=organ ap=drive bp=pulse dp=heavy rev=.35
A 1 1 3 6 1 6 4 5M
  1h 3q 4q | 5h. #4q | 5q 1^q 7q 5q | 6w | 1h 3q 4q | 5h 1^h | 6q 5q 4q 2q | #7,w
B 1 4 3 4 6 1 4 5M
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4h. rq | 6q. 7e 1^q 6q | 5q. 4e 3q 1q | 2q 4q 6q 5q | 2w
form A B:brass A:strings B:organ
@boss_naro k=54 mode=min bpm=140 lead=vibes ctr=strings pad=pad arp=glass ap=machine bp=pulse dp=pulse rev=.4 o=1
A 1 4 3 3 1 7 4 5M
  1e 5e 1^e 5e 3^q 2^q | 1^e 6e 4e 6e 1^h | 7e 5e 3e 5e 7q 2^q | 5h. rq | 1e 5e 1^e 5e 4^q 3^q | 2^e 7e 4e 7e 2^h | 1^q 7e 6e 5q 4q | 5w
B 1 4 4 1 6 4 5 5M
  5,q 2q. 1e 3q | 6q. 5e 2h | 1q 5q. 4e 6q | 5h. rq | 3^q. 2^e 1^q 7q | 6q. 7e 1^h | 2^q 7q 5q 4q | 2w
form A B:strings A:lead8 B:flute A
@game_over k=62 mode=min bpm=72 lead=musicbox ctr=strings pad=pad arp=harp ap=sparse bp=long dp=none rev=.5 once=1
A 1 6 4 5 4 6 1 1t
  5,h 2h | 1h 3h | 6h. 5q | 2w | 4h 3h | 1h 2h | 5,w | 5,w
form A
# 같은 장소의 다른 얼굴: 바탕 곡의 선율을 조, 빠르기, 편성을 바꿔 쓴다
@forest_deep from=forest k=61 bpm=78 dp=cave bp=long rev=.5
form C:clar:d A:vibes:b C:strings B:flute:d
@greenhouse from=village k=65 bpm=90 ap=up8 bp=long dp=bubble4 rev=.3
form B:marimba:d C:flute A:musicbox:d B:vibes
@tunnel_rest from=cabin k=62 bpm=74 dp=bubble rev=.5
form A:piano:cb B:clar A:vibes B:musicbox:b
@greedy_final from=boss_greedy k=64 bpm=166
form C:brass B:lead8 A:brass B:strings C:lead8
@sea from=undersea k=65 bpm=86 dp=waves
form B:strings A:flute B:flute A:strings
@ending from=title k=67 bpm=84 dp=soft
form A:strings B:flute A:musicbox:d B:strings
`;
const THEME_ALIAS = { greedy_earth: "boss_greedy" };
/* 테마별 음량 맞춤: 브라우저로 렌더링해 잰 값. 곡을 고치면 다시 잰다 */
const GAIN = { title: 0.54, cabin: 0.61, forest: 0.62, village: 0.72, tunnel: 0.76, boss_greedy: 0.84, alone: 0.57, battle: 0.90, forest_deep: 0.51, greenhouse: 0.68, tunnel_rest: 0.65, greedy_final: 0.83, sea: 0.59, ending: 0.68, undersea: 0.65, johnny_ho: 0.65, island: 0.65, base: 0.80, industrial: 0.76, midair: 0.62, factory: 0.76, space_lab: 0.73, space: 0.46, mars: 0.63, second_earth: 0.64, ending_true: 0.69, ending_normal: 0.56, prison: 0.75, junkyard: 0.87, glitch: 0.75, boss_genre: 1.08, boss_power_log: 0.90, boss_track: 0.75, boss_skilder: 0.97, boss_naro: 0.78, game_over: 0.58 };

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
  tres: [[0, 1.4, 0, .9], [1.5, 1.4, 0, .8], [3, .9, 3, .75]]
};
/* 펼침화음: [한 음 길이, 화음음 번호들(-1 쉼)] */
const ARP = {
  up8: [.5, [0, 1, 2, 3, 4, 3, 2, 1]], waltz: [1, [-1, 1, 2, -1, 2, 1]], leaf: [.5, [0, 2, 1, -1, 3, 2, -1, 1]], off: [.5, [-1, 1, -1, 2, -1, 1, -1, 3]],
  drip: [1, [-1, -1, 3, -1, -1, 4, -1, -1]], drive: [.5, [0, 0, 2, 0, 1, 0, 2, 1]], sparse: [1, [0, 2, 3, 1]], wave3: [.5, [0, 1, 2, 3, 2, 1]],
  sync: [.5, [0, -1, 2, 1, -1, 3, 2, -1]], sonar: [.5, [3, -1, -1, -1, -1, -1, 2, -1]], machine: [.25, [0, -1, 2, 1, 3, -1, 2, 1, 0, 2, -1, 1, 3, 2, 1, -1]]
};
/* 타악: 16분음표 한 칸, 숫자는 세기(1~9), 마디보다 짧으면 되풀이.
 * k 큰북 s 작은북 h 심벌 t 봉고 T 톰 c 쇳소리 w 나무 x 셰이커 g 낮은 울림 v 림 r 라디오 잡음 */
const DRUM = {};
`none
radio r=5......3.....4.. x=........2.......
clock w=4...2...2...
forest w=3.....2...3..... x=2.1.2.1.2.1.2.12
village k=6.......5....... w=....4..2....4.3. x=2.3.2.3.2.3.2.3.
cave g=5............... w=..........2.....
boss k=9..5..7.9..5.... s=....8.......8..3 h=4.3.4.3.4.3.4.3. T=..............6.
rock k=8.....6.8....... s=....7.......7... h=4.2.4.2.4.2.4.2.
heart g=4..3............
bubble w=..2.......2. x=1...1...1...
bubble4 w=3.....2.....2... x=1...2...1...2...
rain x=212121312121 g=3...........
waves x=1.2.3.4.3.2.
island t=6..4..5...4.5... x=3.2.3.2.3.2.3.2. w=....4..3....4...
march s=6..34.4.6..34.44 k=7.......7.......
machine k=8...6...8...6... c=....4.......4..2 h=3.33..3.3.33..3.
glide k=6.......6....... h=..3...3...3...3. x=2...2...2...2...
pulse k=6...4...6...4... h=..2...2...2..22.
void g=3...............
dust x=3..2....3..2.... w=........3.......
soft k=5.......4....... x=2.1.2.1.2.1.2.1. v=........3.......
cell w=3.......2....... g=3...............
junk c=6.....3...4..... k=7.......6....... T=......4.......5.
glitch k=8..8..5....8.8.. c=....5..2.....4.3 r=..6.......5..... h=4444..4.4.444...
tres k=9.....8.....7... s=......5.....8... h=4.3.3.4.3.3.4.3.
heavy g=7............... k=8.......8..6.... s=........8....... c=..............4.`.split("\n").forEach(l => {
  const [name, ...xs] = l.trim().split(/\s+/); DRUM[name] = xs.map(x => [x[0], x.slice(2)]);
});

/* ================= 2. 악보 → 음표 ================= */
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

const cache = {};
/* 테마 하나를 {parts, chords, events, seconds …}로 푼다. t와 d는 박, events의 at과 len은 초 */
function score(id) {
  id = THEME_ALIAS[id] || id;
  if (cache[id]) return cache[id];
  const th = T[id]; if (!th) return null;
  const parts = { lead: [], counter: [], pad: [], arp: [], bass: [], drums: [] }, chords = []; let t0 = 0;
  for (const f of th.form) {
    const [name, inst, omit = "", oct = 0] = f.split(":"), has = p => !omit.includes(p);
    const ch = parseChords(th[name].chords, th), lead = parseLead(th[name].lead, th, id), len = ch[ch.length - 1].t + ch[ch.length - 1].d, up = th.o + +oct;
    for (const n of lead) { n.m += up * 12; n.s += up * 7; }
    const shape = t => .62 + .16 * Math.sin(Math.PI * t / len) + (t % th.m === 0 ? .1 : t % 1 === 0 ? .04 : 0);
    if (has("l")) for (const n of lead) parts.lead.push({ t: t0 + n.t, d: n.d, m: n.m, s: n.s, v: shape(n.t), i: inst || th.lead });
    if (th.ctr && has("c")) for (const n of counterLine(ch, lead)) parts.counter.push({ t: t0 + n.t, d: n.d, m: n.m, v: .5 * shape(n.t) + .12, i: th.ctr });
    const vo = voicings(ch);
    ch.forEach((c, ci) => {
      const v = vo[ci], at = t0 + c.t;
      chords.push({ t: at, d: c.d, pcs: c.pcs });
      if (has("p")) for (const m of v) parts.pad.push({ t: at, d: c.d, m, v: .4, i: th.pad });
      if (has("b")) {
        const root = 31 + mod(c.pcs[0] - 31, 12), tones = [0, mod(c.pcs[1] - c.pcs[0], 12), mod(c.pcs[2] - c.pcs[0], 12), 12];
        for (const [b, d, k, w] of BASS[th.bp]) if (b < c.d) parts.bass.push({ t: at + b, d: Math.min(d, c.d - b), m: root + tones[k], v: w, i: th.pad === "dark" ? "bsaw" : "bass" });
      }
      if (has("a")) {
        const [st, ix] = ARP[th.ap], n = Math.round(c.d / st), off = ix.length % n ? Math.round(c.t / st) : ix.length > n ? Math.round(c.t / st) : 0;
        for (let k = 0; k < n; k++) {
          const j = ix[(k + off) % ix.length]; if (j < 0) continue;
          parts.arp.push({ t: at + k * st, d: st, m: v[j % 3] + 12 * Math.floor(j / 3) + 12, v: k % 4 ? .34 : .44, i: th.arp });
        }
      }
    });
    if (has("d")) for (const [kind, pat] of DRUM[th.dp]) for (let k = 0; k < len * 4; k++) {
      // 구간 끝 한 박은 채워 넣기로 다음 구간을 예고한다
      const fill = k >= len * 4 - 4 && (kind === "s" || kind === "T" || kind === "w"), c = pat[k % pat.length], v = fill ? 3 + k % 4 : c === "." ? 0 : +c;
      if (v) parts.drums.push({ t: t0 + k / 4, k: kind, v: v / 9 * (k % 32 > 15 && k % 4 ? .85 : 1) });
    }
    t0 += len;
  }
  const spb = 60 / th.bpm, events = [];
  for (const p in parts) for (const n of parts[p]) events.push({ at: n.t * spb, len: (n.d || 0) * spb, p, m: n.m, v: n.v, i: n.i, k: n.k });
  events.sort((a, b) => a.at - b.at);
  return (cache[id] = { id, bpm: th.bpm, meter: th.m, bars: t0 / th.m, beats: t0, seconds: t0 * spb, key: th.k, loop: !th.once, rev: th.rev, gain: GAIN[id] || 1, chords, parts, events });
}

/* ================= 음색 =================
 * o: [파형, 배음비, 세기, (따로 줄어드는 시간)] · a 시작 d 감쇠 s 유지(0이면 뜯는 소리) r 여운 · lp [시작 배수, 끝 배수] · vib 떨림(센트) */
const SI = "sine", TR = "triangle", SQ = "square", SW = "sawtooth", LP = "lowpass", HP = "highpass", BP = "bandpass";
const INST = {
  flute:    { o: [[SI, 1, .8], [TR, 2, .14]], a: .05, d: .2, s: .8, r: .18, vib: 14, g: .42 },
  clar:     { o: [[SQ, 1, .4], [SI, 1, .35]], a: .03, d: .15, s: .75, r: .12, lp: [5, 3.5], vib: 8, g: .42 },
  strings:  { o: [[SW, 1, .3], [SW, 1.006, .3]], a: .12, d: .3, s: .85, r: .3, lp: [3, 5], vib: 10, g: .42 },
  brass:    { o: [[SW, 1, .35], [SW, .995, .3]], a: .025, d: .25, s: .7, r: .1, lp: [7, 3.5], g: .42 },
  lead8:    { o: [[SQ, 1, .3], [SQ, 1.004, .2]], a: .008, d: .2, s: .6, r: .08, lp: [8, 5], vib: 9, g: .34 },
  accord:   { o: [[SW, 1, .22], [SQ, 1.007, .18], [SI, .5, .12]], a: .06, d: .2, s: .85, r: .12, lp: [5, 5], g: .4 },
  organ:    { o: [[SI, 1, .4], [SI, 2, .25], [SI, 3, .14], [SI, .5, .2]], a: .02, d: .1, s: .9, r: .1, g: .42 },
  musicbox: { o: [[SI, 1, .6], [SI, 4.02, .16, .25], [SI, 7.1, .05, .1]], a: .003, d: 1.4, s: 0, r: .1, g: .66 },
  vibes:    { o: [[SI, 1, .7], [SI, 3.98, .12, .35]], a: .005, d: 1.9, s: 0, r: .2, g: .55 },
  glass:    { o: [[SI, 1, .5], [SI, 2.76, .12, .4]], a: .01, d: 1.6, s: 0, r: .2, g: .45 },
  piano:    { o: [[TR, 1, .6], [SI, 2, .18, .6], [SI, 3, .07, .3]], a: .005, d: 1.7, s: 0, r: .15, g: .6 },
  marimba:  { o: [[SI, 1, .8], [SI, 3.9, .2, .07]], a: .002, d: .5, s: 0, r: .05, g: .62 },
  pluck:    { o: [[TR, 1, .6], [SW, 1, .15]], a: .003, d: .5, s: 0, r: .05, lp: [9, 1.5], g: .6 },
  harp:     { o: [[TR, 1, .7]], a: .004, d: .9, s: 0, r: .1, g: .66 },
  radio:    { o: [[TR, 1, .6], [SQ, 2, .1]], a: .01, d: 1.6, s: 0, r: .1, bp: 1100, g: 3 },
  pad:      { o: [[TR, 1, .35], [TR, 1.005, .3]], a: .35, d: .5, s: .8, r: .6, g: .34 },
  dark:     { o: [[SW, 1, .2], [TR, .996, .35]], a: .2, d: .5, s: .8, r: .4, lp: [2, 1.6], g: .36 },
  bass:     { o: [[TR, 1, .8], [SI, 2, .15]], a: .01, d: .35, s: .55, r: .08, g: .75 },
  bsaw:     { o: [[SW, 1, .4], [SI, 1, .5]], a: .006, d: .25, s: .5, r: .05, lp: [8, 3], g: .62 }
};
const PART_GAIN = { lead: .62, counter: .42, pad: .5, arp: .42, bass: .62, drums: .5 };

/* ================= 효과음 =================
 * O(파형, 시작Hz, 끝Hz, 길이, 세기, {t 지연, a 시작시간, vib:[Hz,깊이]})
 * N(필터, 시작Hz, 끝Hz, Q, 길이, 세기, {…}) 잡음 */
const O = (w, f0, f1, d, v, x) => Object.assign({ w, f0, f1, d, v }, x), N = (ft, f0, f1, q, d, v, x) => Object.assign({ w: "noise", ft, f0, f1, q, d, v }, x);
const seq = (w, fs, gap, d, v, t0) => fs.map((f, i) => O(w, f, f, d, v, { t: (t0 || 0) + i * gap }));
const rep = (n, gap, fn) => { const out = []; for (let i = 0; i < n; i++) for (const l of fn(i)) { l.t = (l.t || 0) + i * gap; out.push(l); } return out; };
const FX = {
  step_grass: [N(BP, 2600, 1500, .8, .07, .22), N(HP, 5000, 4000, .5, .04, .08, { t: .03 })],
  step_dirt: [N(LP, 700, 300, .8, .08, .4), O(SI, 110, 70, .05, .15)],
  step_wood: [O(TR, 210, 130, .06, .3), N(BP, 900, 600, 2, .04, .2)],
  step_metal: [O(SQ, 520, 480, .05, .07), O(SI, 1370, 1340, .12, .1), N(HP, 3000, 3000, .7, .03, .12)],
  step_stone: [N(BP, 1500, 900, 1.5, .045, .28), O(SI, 160, 110, .04, .14)],
  swing: [N(BP, 700, 2600, 1.4, .14, .45, { a: .03 })],
  swing2: [N(BP, 1000, 3600, 1.4, .17, .5, { a: .03 }), O(TR, 330, 660, .12, .16, { a: .02 })],
  hit: [O(SQ, 340, 90, .1, .3), N(HP, 1800, 900, .7, .07, .4), O(SI, 1180, 1120, .2, .12)],
  hit_soft: [N(LP, 900, 200, .8, .13, .6), O(SI, 130, 55, .12, .45)],
  clang: [O(SQ, 890, 870, .16, .12), O(SI, 2310, 2280, .35, .16), O(SI, 3470, 3450, .22, .09), N(HP, 4000, 4000, .7, .03, .3)],
  clunk: [O(SQ, 190, 70, .13, .35), O(TR, 620, 410, .1, .25), N(LP, 1600, 500, 1, .08, .4)],
  guard: [O(TR, 260, 170, .1, .4), N(BP, 1300, 700, 1.5, .08, .3)],
  parry: [O(SI, 1568, 1568, .4, .22), O(SI, 2349, 2349, .5, .16, { t: .04 }), N(HP, 5000, 7000, .7, .06, .25)],
  jump: [O(TR, 240, 520, .16, .32)],
  land: [N(LP, 600, 200, .8, .09, .45), O(SI, 120, 60, .08, .3)],
  dust: [N(LP, 1400, 400, .7, .22, .25, { a: .03 })],
  fall: [O(TR, 700, 110, .55, .32), N(BP, 900, 200, 1, .5, .12)],
  hurt: [O(SW, 420, 130, .2, .25), N(LP, 1500, 400, .7, .1, .35)],
  heal: seq(SI, [523, 659, 880], .08, .25, .24),
  repair_tick: [O(TR, 740, 700, .045, .2), N(BP, 3200, 2800, 3, .03, .2)],
  repair_loop: [N(BP, 2300, 2700, 5, .05, .35), O(SQ, 330, 300, .04, .1), O(TR, 740, 700, .04, .14, { t: .07 })],
  repair_done: [...seq(TR, [392, 587, 523, 659, 1047], .085, .28, .24), O(SI, 1568, 1568, .5, .1, { t: .36 })],
  repair_break: [O(SQ, 440, 160, .16, .2), N(BP, 1800, 500, 2, .12, .3)],
  jolt_warn: rep(3, .07, () => [O(SQ, 1400, 1500, .03, .1), N(HP, 5000, 5000, 1, .02, .15)]),
  jolt: [N(BP, 3500, 1200, 3, .22, .5), O(SW, 160, 90, .22, .28, { vib: [60, 60] })],
  expose: [O(SI, 988, 988, .12, .26), O(SI, 1480, 1480, .3, .24, { t: .09 })],
  robot_break: [N(LP, 3500, 250, .8, .5, .6), O(SQ, 240, 40, .4, .28), O(SI, 1900, 700, .35, .1), ...rep(4, .09, i => [N(BP, 2600 - i * 350, 1500, 4, .05, .3, { t: .12 })])],
  pickup: seq(TR, [784, 1175], .06, .12, .24),
  bit: seq(SQ, [1319, 1760], .045, .08, .09),
  item_get: [...seq(TR, [392, 587, 523, 659], .12, .3, .24), ...[784, 988, 1175].map(f => O(SI, f, f, .8, .12, { t: .48 }))],
  ui_move: [O(TR, 660, 660, .035, .18)], ui_ok: seq(TR, [660, 990], .05, .09, .2), ui_cancel: seq(TR, [520, 390], .05, .09, .2),
  ui_open: [N(BP, 1200, 2600, 2, .07, .2), O(TR, 330, 495, .1, .2)],
  save: seq(SI, [587, 740, 880, 1175], .09, .35, .2),
  door: [N(BP, 400, 700, 3, .28, .4, { a: .05 }), O(TR, 130, 80, .1, .4, { t: .26 })],
  lever: [O(SQ, 180, 120, .05, .25), N(BP, 1500, 900, 3, .1, .3, { t: .05 }), O(TR, 95, 70, .12, .5, { t: .15 })],
  valve: rep(3, .11, i => [N(BP, 1100 + i * 200, 1500, 6, .08, .5), O(SW, 300 + i * 40, 340, .06, .08)]),
  water_flow: [N(LP, 900, 1500, .8, 1.3, .35, { a: .3 }), N(BP, 2200, 2600, 1, 1.1, .12, { a: .4 })],
  gate_open: [N(LP, 400, 250, 1, .9, .55, { a: .1 }), O(SW, 62, 48, .9, .22, { a: .1 }), O(TR, 90, 45, .25, .6, { t: .85 })],
  rubble: rep(5, .08, i => [N(LP, 1100 - i * 130, 300, 1, .12, .4)]),
  explode: [N(LP, 2600, 90, .7, .8, .85), O(SI, 120, 32, .6, .6), N(HP, 3000, 1000, .7, .08, .35)],
  slow_on: [O(SI, 880, 220, .55, .3), O(TR, 440, 110, .6, .18), N(LP, 3000, 300, 1, .5, .15)],
  slow_off: [O(SI, 220, 880, .32, .28), O(TR, 110, 440, .32, .16)],
  acid_beep: seq(SQ, [784, 1047], .07, .06, .1),
  acid_repair: [N(BP, 3000, 1800, 4, .12, .3), ...seq(SI, [294, 440, 392, 494], .14, .35, .24, .12)],
  radio: rep(4, .075, i => [N(BP, 2400 + (i % 2) * 900, 1800, 3, .05, .35)]),
  rev: [O(SW, 80, 340, .5, .22, { a: .05 }), N(BP, 500, 1800, 2, .5, .18, { a: .1 })],
  bonk: [O(TR, 320, 95, .14, .5), O(SQ, 160, 80, .07, .2)],
  creak: [O(SW, 330, 410, .2, .12, { a: .04, vib: [27, 60] }), N(BP, 1700, 2100, 8, .18, .3, { a: .04 })],
  slam: [O(SI, 130, 38, .3, .7), N(LP, 1200, 150, .8, .22, .6)],
  toy_wind: rep(4, .06, i => [O(SQ, 900 + i * 60, 880, .02, .12), N(HP, 3500, 3500, 1, .015, .2)]),
  toy_unwind: rep(6, .06, i => [O(SQ, 1100 - i * 110, 700, .03, .1)]),
  root: [N(LP, 500, 1400, 1.5, .3, .5, { a: .05 }), O(TR, 70, 160, .28, .4, { a: .03 })],
  grind: [N(BP, 1500, 2100, 4, .3, .5, { a: .03 }), O(SW, 110, 130, .3, .2, { vib: [35, 25] })],
  drill: [O(SW, 150, 210, .3, .26, { a: .02, vib: [48, 50] }), N(BP, 2400, 2900, 3, .28, .28)],
  erupt: [N(LP, 500, 2600, 1, .35, .7, { a: .04 }), O(SI, 60, 150, .25, .5)],
  stone_kick: [O(TR, 420, 190, .07, .4), N(BP, 1900, 1100, 2, .06, .35)],
  skitter: rep(6, .035, i => [N(BP, 3000 + (i % 3) * 500, 2600, 5, .018, .4)]),
  drop: [O(TR, 900, 180, .22, .2), O(SI, 1250, 1200, .25, .18, { t: .2 }), N(HP, 2500, 2500, 1, .05, .3, { t: .2 })],
  growl: [O(SW, 75, 58, .55, .35, { a: .08, vib: [23, 18] }), N(LP, 500, 300, 2, .5, .3, { a: .08 })],
  roar: [O(SW, 170, 62, .9, .38, { a: .06, vib: [31, 30] }), N(LP, 1800, 400, 1.5, .9, .5, { a: .06 }), O(SQ, 85, 45, .8, .18)],
  tail: [N(BP, 400, 1500, 1, .25, .55, { a: .07 }), O(SI, 100, 45, .2, .5, { t: .2 })],
  clod_hop: [O(SI, 120, 230, .1, .35), N(LP, 800, 500, 1, .08, .25)],
  clod_break: [N(LP, 1500, 300, .8, .18, .6), O(SI, 150, 60, .1, .3)],
  falling_rock: [O(SI, 700, 260, .35, .14), N(LP, 1000, 180, .8, .22, .65, { t: .33 }), O(SI, 110, 45, .2, .5, { t: .33 })],
  gapped_warn: seq(SQ, [880, 880], .08, .045, .12),
  boss_rumble: [N(LP, 160, 110, 1, 1.1, .9, { a: .25 }), O(SI, 44, 38, 1.1, .45, { a: .2 })],
  boss_slam: [O(SI, 110, 27, .6, .85), N(LP, 2200, 80, .8, .55, .75), O(SQ, 70, 35, .2, .25)],
  boss_throw: [N(BP, 250, 1400, .9, .4, .6, { a: .08 }), O(SW, 90, 200, .35, .2, { a: .05 })],
  boss_pull: [N(BP, 1600, 260, 1, .9, .5, { a: .5 }), O(TR, 50, 110, .9, .35, { a: .5 })],
  boss_hurt: [O(SW, 260, 70, .4, .32, { vib: [18, 30] }), N(LP, 2400, 300, 1, .3, .5), O(SQ, 520, 140, .2, .15)],
  shield: [O(SI, 440, 660, .35, .26), O(TR, 880, 1320, .3, .12), N(HP, 3500, 5000, 1, .12, .2)],
  craft: rep(3, .13, i => [O(TR, 520 + i * 90, 480, .06, .3), N(HP, 2800, 2800, 1, .04, .3), O(SI, 1650 + i * 200, 1650, .12, .1)]),
  crossbow_shot: [O(TR, 190, 90, .09, .45), N(BP, 1400, 4200, 1.2, .16, .45), O(SW, 620, 240, .06, .16)],
  crossbow_hit: [O(SI, 1760, 1740, .55, .3), O(SI, 2637, 2620, .4, .16), N(HP, 2500, 1500, .7, .06, .5), O(SQ, 210, 90, .08, .3)],
  capsule: [O(SW, 370, 410, .45, .14, { a: .04, vib: [38, 70] }), O(SQ, 742, 800, .45, .05, { a: .04, vib: [31, 90] })],
  secret: [...seq(SI, [330, 494, 440, 554], .1, .3, .22), O(TR, 1109, 1109, .5, .1, { t: .4 })],
  death: [...seq(TR, [440, 392, 294, 220], .19, .4, .26), O(SI, 110, 55, .9, .35, { t: .6 })],
  throw: [N(BP, 600, 2000, 1.2, .2, .45, { a: .03 }), O(TR, 220, 380, .12, .2)],
  water: [N(BP, 900, 500, 1.2, .3, .5, { a: .01 }), O(SI, 380, 900, .09, .2, { t: .06 }), O(SI, 520, 1200, .07, .14, { t: .16 })],
  wind: [N(BP, 420, 900, 1.6, 1.4, .5, { a: .6 })],
  electric: rep(5, .045, i => [N(BP, 4200 - i * 300, 2500, 4, .035, .5), O(SW, 120, 110, .035, .15)]),
  laser: [O(SW, 1900, 260, .24, .24), O(SI, 2600, 400, .2, .18)],
  // 뒤 섹션에서 쓸 여분
  teleport: [O(SI, 300, 2400, .22, .2), O(SI, 2400, 300, .25, .16, { t: .2 })],
  alarm: rep(2, .32, () => [O(SQ, 740, 740, .14, .13), O(SQ, 554, 554, .14, .13, { t: .16 })]),
  stomp: [O(SI, 95, 40, .16, .6), O(SI, 1150, 1120, .1, .08), N(LP, 900, 200, 1, .1, .4)],
  charge: [O(SW, 110, 880, .8, .18, { a: .3 }), O(SI, 220, 1760, .8, .14, { a: .3 })],
  power_down: [O(SW, 440, 38, 1.1, .24), O(SQ, 220, 30, 1.1, .1)],
  fire: [N(LP, 1300, 700, 1, .5, .5, { a: .08 }), N(HP, 3200, 2600, 1, .3, .1, { a: .05 })]
};
const FX_ALIAS = { block: "guard", break: "robot_break", slow_start: "slow_on", slow_end: "slow_off", item: "pickup", menu_move: "ui_move", menu_ok: "ui_ok", menu_cancel: "ui_cancel", crossbow: "crossbow_shot", explosion: "explode" };
/* 같은 소리를 다시 낼 수 있는 최소 간격(초). 기본 .045 */
const COOL = { repair_loop: .17, repair_tick: .04, talk: .035, wind: 1.1, water_flow: 1.1, boss_rumble: .8, creak: .12, capsule: .35, radio: .25, drill: .2, grind: .2, bit: .03 };
/* 효과음별 음량 맞춤: 브라우저로 잰 값 */
const FXGAIN = { step_grass: 2.66, step_dirt: 1.86, step_wood: 1.16, step_metal: 1.68, step_stone: 2.26, swing: 2.43, swing2: 1.55, hit: 2.19, hit_soft: 1.43, clang: 2.57, clunk: 1.78, guard: 2.26, parry: 1.32, jump: 1.41, land: 1.78, dust: 2.45, fall: 1.14, hurt: 3.35, heal: 0.89, repair_tick: 2.26, repair_loop: 2.02, repair_done: 1.08, repair_break: 2.37, jolt_warn: 2.37, jolt: 2.24, expose: 1.05, robot_break: 1.05, pickup: 1.70, bit: 1.30, item_get: 0.86, ui_move: 2.88, ui_ok: 1.07, ui_cancel: 1.07, ui_open: 2.02, save: 0.88, door: 0.88, lever: 0.65, valve: 2.63, water_flow: 0.52, gate_open: 0.56, rubble: 2.69, explode: 0.85, slow_on: 0.88, slow_off: 1.45, acid_beep: 2.40, acid_repair: 0.93, radio: 2.37, rev: 0.79, bonk: 1.48, creak: 1.32, slam: 0.87, toy_wind: 1.60, toy_unwind: 1.82, root: 0.85, grind: 1.48, drill: 1.16, erupt: 0.82, stone_kick: 1.76, skitter: 1.93, drop: 1.05, growl: 0.42, roar: 0.88, tail: 0.57, clod_hop: 1.35, clod_break: 1.82, falling_rock: 0.65, gapped_warn: 2.92, boss_rumble: 0.36, boss_slam: 0.74, boss_throw: 1.12, boss_pull: 0.53, boss_hurt: 1.58, shield: 1.51, craft: 1.23, crossbow_shot: 1.95, crossbow_hit: 1.16, capsule: 0.83, secret: 1.11, death: 0.71, throw: 1.95, water: 1.06, wind: 0.72, electric: 2.57, laser: 2.14, teleport: 1.29, alarm: 1.07, stomp: 0.98, charge: 0.56, power_down: 1.07, fire: 1.10, talk: 1.91 };

/* 대사 글자 소리: [파형, 기준Hz, 흔들림(반음), 길이] */
const VOICE = {
  aaron: [TR, 420, 2, .045], acid: [SQ, 700, 1, .035], bioment: [SI, 190, 3, .07], medica: [SI, 560, 4, .05], toyrup: [SQ, 880, 7, .03],
  firut: [TR, 300, 3, .045], secon: [TR, 500, 5, .025], terby: [SW, 340, 6, .05], prat: [TR, 160, 2, .06], construp: [SQ, 120, 1, .06],
  dicker: [SW, 210, 3, .04], spanner: [SQ, 610, 3, .03], dinosor: [SW, 80, 2, .08], greedy: [SW, 260, 6, .05], greedy_earth: [SW, 95, 5, .08],
  father: [SI, 150, 1, .08], radio: [SQ, 1150, 9, .02], track: [TR, 640, 4, .04], log: [SI, 280, 3, .06], power_log: [SW, 230, 1, .06], genre: [SQ, 105, 0, .06],
  flain: [SI, 470, 6, .045], skilder: [TR, 135, 2, .05], mischet: [SQ, 760, 8, .028], naro: [SI, 830, 5, .05], narrator: [SI, 330, 0, .03]
};
function voiceOf(who) {
  if (VOICE[who]) return VOICE[who];
  if (!who) return VOICE.narrator;
  let h = 7; for (const c of String(who)) h = (h * 31 + c.charCodeAt(0)) >>> 0; // 등록되지 않은 이름도 늘 같은 목소리
  return [[TR, SQ, SI][h % 3], 140 + h % 700, 1 + (h >> 4) % 6, .03 + (h >> 7) % 4 / 100];
}

/* ================= 3. 재생기 ================= */
const LOOK = .25, MAXV = 64, hz = m => 440 * Math.pow(2, (m - 69) / 12), clamp = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const KIT = {
  k: [O(SI, 135, 42, .2, .9)], s: [N(HP, 1300, 1300, .7, .13, .5), O(TR, 210, 140, .08, .35)], h: [N(HP, 7500, 7500, .7, .035, .3)],
  t: [O(SI, 210, 120, .16, .7)], T: [O(SI, 125, 60, .24, .85)], c: [O(SQ, 610, 600, .1, .1), O(SI, 1730, 1710, .2, .2), N(BP, 3200, 3000, 3, .05, .4)],
  w: [O(TR, 830, 780, .05, .5)], x: [N(BP, 6000, 6000, .9, .05, .35, { a: .012 })], g: [O(SI, 70, 38, .8, .6)], v: [N(BP, 1700, 1500, 1.5, .06, .5)],
  r: [N(BP, 2300, 1900, 3, .07, .5), N(BP, 3100, 2600, 4, .03, .4, { t: .09 })]
};

/* 소리 그래프. 실시간 재생과 시험용 렌더링이 같은 코드를 쓴다 */
function engine(ctx) {
  const E = { ctx, voices: 0 }, rate = ctx.sampleRate;
  const G = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
  const chain = (...ns) => { for (let i = 1; i < ns.length; i++) ns[i - 1].connect(ns[i]); };
  // 마지막 단: 압축기 다음에 부드러운 한계기. 어떤 경우에도 ±0.95를 넘지 않는다
  const comp = ctx.createDynamicsCompressor(), clip = ctx.createWaveShaper(), curve = new Float32Array(2049);
  for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .7 ? a : .7 + .25 * Math.tanh((a - .7) / .25)); }
  clip.curve = curve; comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
  E.master = G(.9); E.musicVol = G(.8); E.duck = G(1); E.sfx = G(.9); E.tone = ctx.createBiquadFilter(); E.tone.type = LP; E.tone.frequency.value = 18000;
  chain(E.master, comp, clip, ctx.destination); chain(E.tone, E.duck, E.musicVol, E.master); E.sfx.connect(E.master);
  let seed = 1234567; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  const noise = ctx.createBuffer(1, rate * 2, rate), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd();
  const ir = ctx.createBuffer(2, Math.floor(rate * 1.8), rate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { const x = i / d.length; y += (rnd() - y) * (.6 - .5 * x); d[i] = y * Math.pow(1 - x, 3); } }
  const rev = ctx.createConvolver(); rev.buffer = ir; rev.connect(E.tone);

  /* 한 소리 묶음: 음원이 모두 끝나면 노드를 전부 끊는다 */
  function group() {
    const nodes = []; let left = 0; E.voices++;
    return {
      add(n) { nodes.push(n); return n; },
      src(n, t, end) {
        nodes.push(n); left++;
        n.onended = () => { if (--left === 0) { for (const x of nodes) x.disconnect(); E.voices--; } };
        n.start(t); n.stop(end); return n;
      }
    };
  }
  const osc = (w, f) => { const o = ctx.createOscillator(); o.type = w; o.frequency.value = f; return o; };

  function note(inst, t, len, m, v, dest) {
    const I = INST[inst], f = hz(m), q = group(), env = q.add(G(0)), pk = v * I.g, hold = I.s ? Math.max(len, I.a + .02) : Math.min(I.d, Math.max(len * 2.2, .35)), end = t + hold + I.r;
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(pk, t + I.a);
    env.gain.setTargetAtTime(pk * I.s, t + I.a, I.s ? I.d / 3 : I.d / 4); env.gain.setTargetAtTime(0, t + hold, I.r / 5);
    let head = env, vib = null;
    if (I.lp || I.bp) {
      head = q.add(ctx.createBiquadFilter()); head.connect(env); head.type = I.bp ? BP : LP; head.Q.value = I.bp ? 1.1 : .8;
      if (I.bp) head.frequency.value = I.bp;
      else { head.frequency.setValueAtTime(Math.min(9000, f * I.lp[0]), t); head.frequency.setTargetAtTime(Math.min(9000, f * I.lp[1]), t + I.a, .12); }
    }
    if (I.vib && len > .7) { vib = q.add(G(0)); vib.gain.setValueAtTime(0, t + .25); vib.gain.linearRampToValueAtTime(I.vib, t + .6); q.src(osc(SI, 5.2), t, end).connect(vib); }
    for (const [w, r, a, dk] of I.o) {
      const o = osc(w, f * r), og = q.add(G(a)); if (vib) vib.connect(o.detune);
      if (dk) { og.gain.setValueAtTime(a, t); og.gain.setTargetAtTime(0, t, dk / 4); }
      o.connect(og); og.connect(head); q.src(o, t, end);
    }
    env.connect(dest);
  }
  function layer(l, t0, vol, pit, dest, pan) {
    const q = group(), t = t0 + (l.t || 0), a = l.a || .002, end = t + a + l.d, env = q.add(G(0)), f0 = clamp(l.f0 * pit, 20, 16000), f1 = clamp(l.f1 * pit, 20, 16000), pk = Math.max(1e-4, l.v * vol);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(pk, t + a); env.gain.exponentialRampToValueAtTime(pk * .002, end);
    let s, fr;
    if (l.w === "noise") {
      s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
      const fl = q.add(ctx.createBiquadFilter()); fl.type = l.ft; fl.Q.value = l.q; fr = fl.frequency; s.connect(fl); fl.connect(env);
    } else { s = osc(l.w, f0); fr = s.frequency; s.connect(env); }
    fr.setValueAtTime(f0, t); fr.exponentialRampToValueAtTime(f1, end);
    if (l.vib) { const vg = q.add(G(l.vib[1])); vg.connect(fr); q.src(osc(SI, l.vib[0]), t, end + .02).connect(vg); }
    if (pan && ctx.createStereoPanner) { const p = q.add(ctx.createStereoPanner()); p.pan.value = pan; env.connect(p); p.connect(dest); } else env.connect(dest);
    q.src(s, t, end + .02);
  }
  const LB = g.RW && g.RW.AudioLib, play = LB && LB.sampler ? LB.sampler(E, group) : null; E.sampled = (e, t, dest) => { if (E.voices < MAXV * 1.4) play(e, t, dest); };
  E.event = (e, t, dest) => {
    if (E.voices >= MAXV || (E.voices >= MAXV - 14 && (e.p === "arp" || e.p === "pad"))) return; // 넘치면 배경부터 양보
    if (e.p !== "drums") return note(e.i, t, e.len, e.m, e.v * PART_GAIN[e.p], dest);
    for (const l of KIT[e.k]) if (E.voices < MAXV) layer(l, t, e.v * PART_GAIN.drums, 1, dest);
  };
  E.bus = s => { const out = G(0), send = G(s.rev); out.connect(E.tone); out.connect(send); send.connect(rev); return { out, drop() { out.disconnect(); send.disconnect(); } }; };
  E.fx = (name, t, vol, pit, pan, who) => {
    let layers = FX[name]; vol *= FXGAIN[name] || 1;
    if (name === "talk") { const v = voiceOf(who); layers = [O(v[0], v[1], v[1] * .94, v[3], v[0] === SI ? .3 : v[0] === TR ? .24 : .1)]; pit *= Math.pow(2, rnd() * v[2] / 24); }
    else if (name.startsWith("step")) pit *= 1 + rnd() * .08;
    for (const l of layers) if (E.voices < MAXV + 24) layer(l, t, vol, pit, E.sfx, pan); // 효과음은 음악보다 먼저다
  };
  return E;
}

function create(env) {
  env = env || {};
  const doc = env.document, vol = { music: .8, sfx: .9 }, last = {};
  let E = null, wanted = null, players = [], timer = null, ended = null, muted = false, ducked = false, slowed = false;
  const safe = f => (...a) => { try { return f(...a); } catch (e) { return false; } }; // 소리 때문에 게임이 멈추면 안 된다
  const hush = p => { if (p && p.catch) p.catch(() => {}); }, hidden = () => !!(doc && doc.hidden), now = () => E.ctx.currentTime;
  const glide = (p, v, tc) => { p.cancelScheduledValues(now()); p.setTargetAtTime(v, now(), tc); };
  function apply() {
    if (!E) return;
    glide(E.master.gain, muted ? 0 : .9, .02); glide(E.duck.gain, ducked ? .38 : 1, .12); glide(E.tone.frequency, slowed ? 700 : 18000, .1);
    glide(E.musicVol.gain, vol.music, .05); glide(E.sfx.gain, vol.sfx, .05);
  }
  function fade(pl, to, sec) {
    const t = now(), p = pl.bus.out.gain, v = pl.a + (pl.b - pl.a) * clamp((t - pl.f0) / pl.fd, 0, 1, 1);
    p.cancelScheduledValues(t); p.setValueAtTime(v, t); p.linearRampToValueAtTime(to, t + sec); Object.assign(pl, { a: v, b: to, f0: t, fd: sec });
  }
  /* 미리보기 스케줄러: LOOK초 앞까지만 AudioContext 시계로 예약하므로 프레임이 끊겨도 박자는 흔들리지 않는다 */
  function tick() {
    if (!E || hidden()) return;
    const t = now();
    for (const p of players) {
      const s = p.s; if (s.sampled && !p.on) { if (!g.RW.AudioLib.bake(s, 10)) continue; p.on = true; p.t0 = t + .06; } // 악기를 조금씩 구운 뒤 시작한다
      while (!p.done) {
        if (p.i >= s.events.length) {
          if (!s.loop) { p.done = true; p.end = Math.min(p.end, p.t0 + s.seconds + 2.5); break; }
          p.i = 0; p.t0 += s.seconds * Math.max(1, Math.floor((t - p.t0) / s.seconds));
        }
        const e = s.events[p.i], at = p.t0 + e.at;
        if (at > t + LOOK) break;
        p.i++; if (at >= t - .05) (s.sampled ? E.sampled : E.event)(e, Math.max(at, t), p.bus.out); // 많이 밀린 음은 버린다
      }
    }
    players = players.filter(p => { if (t < p.end) return true; if (!p.out && !p.s.loop) ended = p.s.id; p.bus.drop(); return false; });
    if (!players.length && timer !== null) { env.clearInterval(timer); timer = null; }
  }
  const LB = () => g.RW && g.RW.AudioLib, songOf = id => LB() && LB().song && LB().hasSong(id) ? LB().song(id) : score(id);
  const current = () => players.find(p => !p.out);
  function retire(sec) { for (const p of players) if (!p.out) { p.out = true; fade(p, 0, sec); p.end = now() + sec + .05; } }
  function begin(id) {
    const c = current(), s = songOf(id); if (c && c.s === s || !c && ended === s.id) return; ended = null; // 한 번만 울리는 곡은 되풀이하지 않는다
    retire(1.4);
    const p = { s, bus: E.bus(s), i: 0, t0: now() + .06, a: 0, b: 0, f0: 0, fd: 1, end: Infinity };
    players.push(p); fade(p, s.gain, c ? 1.2 : .25);
    if (timer === null) timer = env.setInterval(safe(tick), 50);
    tick();
  }
  return {
    /* 첫 키 입력이나 클릭에서 부른다. 여러 번 불러도 된다 */
    unlock: safe(() => {
      const first = !E;
      if (first) {
        if (!env.AudioContext) return false;
        E = engine(new env.AudioContext()); apply();
        if (doc) doc.addEventListener("visibilitychange", safe(() => hush(hidden() ? E.ctx.suspend() : E.ctx.resume())));
      }
      if (E.ctx.state !== "running" && !hidden()) hush(E.ctx.resume());
      if (first && wanted) begin(wanted);
      return true;
    }),
    /* 효과음. opts {vol 0~2, pitch 배수, pan -1~1, who 말하는 인물}. 소리를 냈으면 true */
    sfx: safe((name, o) => {
      name = FX_ALIAS[name] || name; if (!E || muted || hidden() || !(FX[name] || name === "talk")) return false;
      const t = now(); if (last[name] !== undefined && t - last[name] < (COOL[name] || .045)) return false;
      last[name] = t; o = o || {};
      E.fx(name, t + .003, clamp(o.vol, 0, 2, 1), clamp(o.pitch, .25, 4, 1), clamp(o.pan, -1, 1, 0), o.who); return true;
    }),
    /* 곡 바꾸기. 같은 곡이면 이어서, 모르는 이름이면 무시, null이면 정지 */
    music: safe(id => {
      if (!id) { wanted = null; if (E) retire(.8); return; }
      id = THEME_ALIAS[id] || id; if (!T[id] && !(LB() && LB().hasSong && LB().hasSong(id))) return; wanted = id; if (E) begin(id);
    }),
    stopMusic: safe(() => { wanted = null; if (E) retire(.8); }),
    setMuted: safe(b => { muted = !!b; apply(); }),
    duck: safe(b => { ducked = !!b; apply(); }),  // 대화 중 음악을 낮춘다
    slow: safe(b => { slowed = !!b; apply(); }),  // 어시드 감속 중 음악을 물속처럼 먹먹하게
    setVolume: safe(v => { for (const k in vol) if (v && k in v) vol[k] = clamp(v[k], 0, 1, vol[k]); apply(); }),
    state: () => ({ ready: !!E, music: E ? (current() ? current().s.id : null) : wanted, players: players.length, voices: E ? E.voices : 0, muted, ducked, slowed })
  };
}

const W = typeof window !== "undefined" ? window : null;
const api = Object.assign(create(W ? { AudioContext: W.AudioContext || W.webkitAudioContext, document: W.document, setInterval: W.setInterval.bind(W), clearInterval: W.clearInterval.bind(W) } : {}), {
  create, score, voiceOf, themes: Object.keys(T).concat(Object.keys(THEME_ALIAS)), sfxNames: Object.keys(FX).concat("talk", Object.keys(FX_ALIAS)),
  /* 시험용: OfflineAudioContext에 같은 그래프로 그린다. mix는 [[종류, 이름, 초], …] */
  _render(ctx, mix) {
    const E = engine(ctx), room = ctx.length / ctx.sampleRate, todo = [], STEP = .25;
    for (const [kind, name, at = 0] of mix) {
      if (kind === "sfx") { todo.push([at + .01, () => E.fx(FX_ALIAS[name] || name, at + .01, 1, 1, 0, "aaron")]); continue; }
      const LB = g.RW.AudioLib, s = LB && LB.hasSong && LB.hasSong(name) ? LB.song(name) : score(name), b = E.bus(s); b.out.gain.value = s.gain;
      for (const e of s.events) todo.push([at + e.at + .01, () => { E.voices = 0; (s.sampled ? E.sampled : E.event)(e, at + e.at + .01, b.out); }]);
    }
    todo.sort((a, b) => a[0] - b[0]); let i = 0;
    const upto = t => { while (i < todo.length && todo[i][0] < t) todo[i++][1](); };
    upto(STEP * 2); // 실제 재생처럼 조금씩 앞서 예약한다
    for (let t = STEP; t < room - STEP; t += STEP) ctx.suspend(t).then(() => { upto(t + STEP * 2); ctx.resume(); });
  }
});
g.RW = g.RW || {}; g.RW.Audio = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
