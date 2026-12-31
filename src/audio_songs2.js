/* 악보 2: 2~7섹션과 결말. 표기법은 audio_songs.js 머리말과 같다 */
(function (g) {
"use strict";
const SONGS = `
@undersea k=63 mode=lyd bpm=100 m=3 lead=vibes ctr=flute pad=pad arp=harp ap=wave3 bp=long dp=bubble rev=.5
A 1 2 1 3 1 2 3 1
  5,q 2e 1e 3q | 6q 5e 2q. | 3e 5e 7q 6q | 5h. | 5,q 2e 1e 3q | 4q 3e 2e 6q | 7q 5e 3e 2q | 3h.
B 6 3 2 6 6 5 2 5
  1^h 7q | 5h 6q | 4h 3q | 3h. | 1^q 2^q 3^q | 2^h 7q | 6q 7e 6e 4q | 5h.
form A:vibes B:flute A:musicbox B:strings A:vibes
@johnny_ho k=67 mode=min bpm=80 m=3 lead=accord ctr=strings pad=strings arp=harp ap=waltz bp=waltz dp=rain rev=.4
A 1 4 6 5 1 4 5 1
  1q 3q 5q | 4h 3q | 2q 3q 1q | 5,h. | 5,q 2e 1e 3q | 6q 5e 4q. | 4q 2q 7,q | 1h.
B 3 6 4 1 4 1 5 5M
  5q 1^q 7q | 6h 5q | 4q 6q 5q | 3h. | 4q 5q 6q | 5h 1q | 2q 4q 3e 2e | 2h.
form A:accord B:flute A:musicbox:b B:accord A:strings
@island k=62 mode=mix bpm=104 lead=marimba ctr=flute pad=accord arp=pluck ap=sync bp=sync dp=island rev=.2 o=1
A 1 4 7 1 1 4 7 1
  1e 3e 5e 3e 6q 5q | 4e 5e 3e 1e 2h | 7,e 2e 4e 2e 5q 4q | 3h. rq | 5,q 2q. 1e 3q | 6q. 5e 2h | 4e 3e 2e 1e 7,q 2q | 1h. rq
B 1 4 4 5 7 1 4 5
  5h 6q 7q | 1^h 5h | 4q. 5e 6q 4q | 5w | 7q. 6e 5q 4q | 3q 5q 1^h | 6q 4q 2q 4q | 2w
form A B:flute A:pluck:d B:clar
@base k=61 mode=min bpm=92 lead=clar ctr=brass pad=dark arp=steel ap=sonar bp=march op=creep oi=cello dp=march rev=.3
A 1 1 4 5M 1 4 4+5M 1
  1e re 1e 3e 2q 1q | 5,h. rq | 1e re 1e 3e 4q 3q | 2h. rq | 5,q 2q. 1e 3q | 6q. 5e 4h | 3q 1q 2q #7,q | 1h. rq
B 1 7 6 3 4 4 5M 1
  5e 5e 5e 6e 5q 3q | 4e 4e 4e 5e 4q 2q | 3q. 4e 5q 1^q | 7h. 5q | 6q. 5e 4q 3q | 2q. 3e 4q 6q | 5q 4q 2q #7,q | 1h. rq
form A:clar:c B:brass A:strings B:clar
@industrial k=66 mode=dor bpm=120 lead=lead8 ctr=brass pad=dark arp=steel ap=machine bp=drive op=gear oi=cello dp=machine rev=.15
A 1 3 1 5 1 1 4 1
  1q. 3e 4q 5q | 7q. 5e 4h | 3e 4e 3e 1e 7,q 1q | 2h. rq | 1q. 3e 4q 5q | 1^q. 7e 5h | 6q 5e 4e 3q 4q | 1h. rq
B 1 4 3 7 4 1 4 5
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4h 2h | 1^q 7e 5e 6q 4q | 5q 3e 1e 4h | 3q 4q 6q 5q | 2w
form A B:clar A:brass B:strings:d A
@midair k=57 mode=maj bpm=126 lead=strings ctr=flute pad=strings arp=harp ap=up8 bp=pulse dp=glide rev=.35 o=1
A 1 4 3 6 4 5 5+4 5
  5,q 2q. 1e 3q | 6h. 5q | 3^h 2^q 7q | 1^h 5h | 4q 6q 1^q 3^q | 2^h. 7q | 7q 5q 6q 4q | 5w
B 6 3 4 5 6 1 4+5 1
  3^q. 2^e 1^h | 7q. 6e 5h | 6q 1^q 4^q 3^q | 2^h. rq | 3^q. 2^e 1^h | 5^q. 3^e 2^h | 1^q 6q 7q 2^q | 1^h. rq
form A:flute B:strings A:strings B:flute A:vibes:d
@factory k=64 mode=min bpm=132 lead=pluck ctr=clar pad=dark arp=marimba ap=off bp=oom op=gear oi=cello dp=machine rev=.12 o=1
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
@second_earth k=64 mode=maj bpm=92 lead=flute ctr=strings pad=strings arp=harp ap=up8 bp=walk dp=soft rev=.35
A 1 3 4 1 2 1 2+6 5
  3q. 4e 5q 1^q | 7h 5h | 6q. 7e 1^q 6q | 5w | 4q. 5e 6q 1^q | 5h 3h | 2q 4q 3q 1q | 2w
B 1 5 6 4 6 3+4 2 5
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 6q 5h | 1^q 3^q. 2^e 1^q | 7q 5q 6h | 4q 6q 5q 4q | 2w
form A:flute B:strings A:vibes B:flute
@ending_true k=62 mode=maj bpm=80 lead=flute ctr=strings pad=strings arp=harp ap=up8 bp=walk dp=soft rev=.4
A 1 5 6 4+5 4 1 2+5 1
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 3q 2h | 6,q 3q. 2e 4q | 1^q. 7e 5h | 6q 5q 3q 2q | 1w
B 6 4 5 1 4 6 4+5 5
  3^q. 2^e 1^q 5q | 6h 1^h | 7q. 1^e 2^q 5q | 3^w | 4^q. 3^e 2^q 1^q | 3^q. 2^e 1^h | 6q 1^q 7q 2^q | 2^h 5h
C 1 4 6 4 2 1 4+1 1
  5,q 2q. 1e 3q | 1^w | 5,q 2q. 3e 5q | 1^h. 7q | 6q 1^q 3^q 2^q | 1^h 5h | 3q 2q 1h | 1w
form A:radio:cbad A:flute:d B:flute A:strings C:musicbox:d
@ending_normal k=62 mode=maj bpm=72 lead=piano ctr=strings pad=strings arp=harp ap=sparse bp=long dp=soft rev=.45
A 1 5 6 4+5 6 2 4+5s 6
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4q 3q 2h | 3q. 2e 1q 6,q | 2h. 1q | 4q 3q 1q 2q | 6,w
B 6 1 4 3 6 2 1+5 6
  1^h 7q 6q | 5h. 3q | 4q. 5e 6q 1^q | 7w | 6h 5q 3q | 4h 2h | 3q 1q 2q 7,q | 1w
form A:piano:cd B:flute:d A:strings B:piano
@prison k=59 mode=min bpm=56 lead=cello ctr=glass pad=dark arp=glass ap=drip bp=pulse dp=cell rev=.6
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
@glitch k=60 mode=min bpm=110 lead=radio ctr=glass pad=dark arp=steel ap=machine bp=gallop dp=glitch rev=.3
A 1 4 6 1p 1 4 5 1p
  5,e 5,e 5,e 2e re 2e 1e 3e | 3s 3s 3s 3s re 6e 5q 2q | 5,q 2q. b2e 1q | re 3e re 3e #4q rq | 5,e 5,e 2q 1e 1e 3q | 6e 6e 6e 5e 2h | #4q 3q b2q 7,q | 1h. rq
B 1p 4 1 5 1p 1 5 5
  1^q #7q 7q #6q | 6q 5q #4q 4q | 3e re 3e re 2e re 2e re | 5,w | 1^q #7q 7q #6q | 5,q 2q. 1e 3q | 2s 2s 2s 2s 1q 2s 2s 2s 2s 1q | rw
form A:radio:b B:lead8 A:musicbox:d B:radio
@boss_genre k=65 mode=min bpm=138 lead=brass ctr=strings pad=dark arp=piano ap=stab bp=march op=drive16 oi=cello dp=warmarch rev=.2
A 1 3 4 5 1 3 4+5M 1
  5q 5e 5e 1^q 7e 6e | 5q. 4e 3q 5q | 4q 4e 4e 6q 5e 4e | 2h. rq | 5q 5e 5e 1^q 2^e 3^e | 2^q. 1^e 7q 5q | 6q 4q 5q #7,q | 1h. rq
B 1 4 6 5 3 6 4+5 5M
  5,q 2q. 1e 3q | 6q. 5e 4h | 3q 5q. 4e 3q | 2h. rq | 1^h 7q 5q | 6h 5q 3q | 4e 5e 6e 4e 5q 2q | 5w
form A B:strings A:lead8 B:brass A
@boss_power_log k=67 mode=min bpm=146 lead=lead8 ctr=strings pad=dark arp=steel ap=machine bp=tres op=tres16 oi=cello dp=tres rev=.2
A 1 1 6 4 1 7 5M 1
  1q. 5q. 4q | 3q. 2q. 1q | 6q. 5q. 3q | 4h. rq | 1q. 5q. 4q | 7q. 6q. 5q | 4q. 2q. #7,q | 1h. rq
B 1 4 1 4 1 4 5 5M
  5,q 2q. 1e 3q | 6q. 5e 2h | 1^e 7e 5e 7e 1^q 5q | 4h 6h | 5q. 3q. 1q | 4q. 6q. 1^q | 2^q. 1^q. 7q | 5w
form A B:brass A:strings B A
@boss_track k=57 mode=dor bpm=134 lead=strings ctr=clar pad=strings arp=pluck ap=up8 bp=drive op=drive332 oi=cello dp=fight rev=.25 o=1
A 1 3 1 4 1 4 3 5
  3e 4e 5q 3e 4e 5q | 7q 6e 5e 4h | 3e 4e 5q 1^q 7q | 6h. rq | 5,q 2q. 1e 3q | 6q. 5e 4h | 3e 2e 1e 2e 3q 5q | 2h. rq
B 1 5 4 3 1 5 4 5
  1^h 2^q 3^q | 2^h 7h | 1^q 6q 4q 6q | 5w | 3^h 2^q 1^q | 7h 2^h | 1^e 7e 6e 5e 4q 6q | 5w
form A:flute B:strings A:lead8 B:brass A:musicbox:d
@boss_skilder k=60 mode=min bpm=118 lead=organ ctr=brass pad=dark arp=organ ap=drive bp=pulse op=drive16 oi=cello dp=heavy rev=.35
A 1 1 3 6 1 6 4 5M
  1h 3q 4q | 5h. #4q | 5q 1^q 7q 5q | 6w | 1h 3q 4q | 5h 1^h | 6q 5q 4q 2q | #7,w
B 1 4 3 4 6 1 4 5M
  5,q 2q. 1e 3q | 6q. 5e 2h | 5,q 2q. 3e 5q | 4h. rq | 6q. 7e 1^q 6q | 5q. 4e 3q 1q | 2q 4q 6q 5q | 2w
form A B:brass A:strings B:organ
@boss_naro k=54 mode=min bpm=140 lead=vibes ctr=strings pad=strings arp=glass ap=machine bp=pulse op=drive16 oi=cello dp=chase rev=.4 o=1
A 1 4 3 3 1 7 4 5M
  1e 5e 1^e 5e 3^q 2^q | 1^e 6e 4e 6e 1^h | 7e 5e 3e 5e 7q 2^q | 5h. rq | 1e 5e 1^e 5e 4^q 3^q | 2^e 7e 4e 7e 2^h | 1^q 7e 6e 5q 4q | 5w
B 1 4 4 1 6 4 5 5M
  5,q 2q. 1e 3q | 6q. 5e 2h | 1q 5q. 4e 6q | 5h. rq | 3^q. 2^e 1^q 7q | 6q. 7e 1^h | 2^q 7q 5q 4q | 2w
form A B:strings A:lead8 B:flute A
@game_over k=62 mode=min bpm=72 lead=musicbox ctr=strings pad=pad arp=harp ap=sparse bp=long dp=none rev=.5 once=1
A 1 6 4 5 4 6 1 1t
  5,h 2h | 1h 3h | 6h. 5q | 2w | 4h 3h | 1h 2h | 5,w | 5,w
form A
# 바다 출구(1섹션). 바탕 곡이 여기 있어 이 파일에 둔다
@sea from=undersea k=65 bpm=86 pad=strings dp=waves
form B:strings A:flute B:flute A:strings
`;
const L = g.RW = g.RW || {}; L.AudioLib = L.AudioLib || {}; (L.AudioLib.songs = L.AudioLib.songs || []).push(SONGS); if (typeof module !== "undefined" && module.exports) module.exports = SONGS;
})(typeof window !== "undefined" ? window : globalThis);
