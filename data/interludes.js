// 막간. 새 지역에 처음 들어설 때 삽화와 함께 지금까지의 일과 앞으로 갈 길을 말해 준다. 그림은 assets/inter_*.png
(function (g) {
  'use strict'; const RW = g.RW = g.RW || {};
  RW.INTERLUDES = [
    { id: 'village', map: 'village', title: '1막 · 산 아래 마을', img: 'inter_village', aloneImg: 'inter_village_alone', lines: ['십삼 년 만에 산을 내려왔다.', '엄마와 누나는 다른 별에 있다. 라디오가 끊겨 어디인지는 듣지 못했다. 아론은 어디서 보낸 방송인지 물으러 바닷가로 간다.', '로켓이 있는 우주개발소는 산과 바다와 하늘을 지나야 나온다. 첫 번째 관문은 이 마을 끝의 터널이다.', '그런데 마을의 로봇들이 어딘가 이상하다. 다들 아프고, 고쳐 줄 이가 없다.'] },
    { id: 'tunnel', map: 'tunnel_in', title: '2막 · 산 밑의 길', img: 'inter_tunnel', lines: ['바이오먼트는 끝내 길을 비켜 주었다. 뒤를 돌아보면 아직 서 있을 것 같아서, 아론은 돌아보지 않았다.', '터널은 옛날에 사람들이 타던 지하철이다. 이 길 끝에 바다가 있다.', '그리고 바다 앞에는, 무엇이든 제 것이라고 우기는 로봇이 기다리고 있다. 그리디.'] },
    { id: 's2', map: 's2_plaza', title: '3막 · 바닷속 도시', img: 'inter_s2', section: 2, lines: ['흙으로 몸을 불린 그리디를 물리치고, 아론은 마침내 바다에 닿았다.', '바다 밑에는 사람들이 버리고 간 도시가 있다. 그곳을 지키는 것도 이제는 로봇들이다.', '우주개발소로 가려면 이 도시를 가로질러 잠수함을 타야 한다. 하지만 도시에 들어서자마자, 아론은 무언가를 잃어버린다.'], alone: '도시에 들어서자마자, 아론은 저를 부르는 목소리 하나 없다는 것을 새삼 깨닫는다.' },
    { id: 's3', map: 's3_beach', title: '4막 · 비밀의 섬', img: 'inter_s3', section: 3, lines: ['잠수함은 끝까지 가지 못했다. 부서진 배에서 눈을 뜨니 지도에 없는 섬이었다.', '해안 너머로 탐조등 불빛이 숲을 훑었다. 아론은 불빛을 피해 먼저 모래밭을 벗어나야 했다.', '파도는 잠수함을 놓아주지 않았다. 아론은 물이 밀려오는 쪽에서 천천히 고개를 들었다.'] },
    { id: 's4', map: 's4_port', title: '5막 · 하늘과 공장', img: 'inter_s4', section: 4, lines: ['섬을 떠난 배가 큰 항구에 닿았다. 여기서부터는 하늘길이다.', '구름 위의 길을 지나면 로봇을 만드는 도시 인더스트가 나온다. 모든 로봇이 태어난 곳이다.', '우주개발소는 그 도시 너머에 있다. 이제 로켓의 불빛이 밤마다 보인다.'] },
    { id: 's5', map: 's5_gate', title: '6막 · 우주개발소', img: 'inter_s5', section: 5, lines: ['바다를 건너고 하늘길을 지나 우주개발소에 도착했다. 이제 어머니와 누나가 있는 별까지 갈 길을 찾을 차례다.', '우주개발소를 지키는 것은 나로라는 로봇이다. 한 번 본 것은 아무것도 잊지 못한다.', '아론이 여기까지 오며 누구를 고치고 누구를 부쉈는지도, 이미 알고 있다.'] },
    { id: 's6', map: 's6_station', title: '7막 · 별과 별 사이', img: 'inter_s6', section: 6, lines: ['지구가 창밖에서 작아졌다. 걸어온 길이 손바닥 하나에 다 들어왔다.', '먼 별까지 가려면 도중에 한 번 쉬어야 한다. 우주 정비소, 그리고 붉은 행성.', '그런데 로켓의 짐칸에는 아론이 모르는 손님이 하나 타고 있었다.'] },
    { id: 's6b', map: 's6_second', title: '8막 · 제2의 지구', img: 'inter_s6b', section: 6, lines: ['나로가 필름으로 보여 준 별에 도착했다. 어머니와 누나도 이곳에 있을까? 분홍빛 하늘 아래, 산 너머로 고리가 걸려 있다.', '여기에는 정말로 사람들이 산다. 그리고 그들은 모두 로봇을 무서워한다.'] },
  ];
  RW.interludeFor = (map, flags) => RW.INTERLUDES.find(q => q.map === map && !flags['ev_inter_' + q.id]) || null;
  RW.interludeText = (q, f) => {
    const lines = [...q.lines], last = lines.length - 1;
    if (q.id === 'village') {
      const lost = ['secon', 'terby', 'firut', 'dinosor'].filter(id => f['broke_' + id]).length;
      if (lost) {
        const count = ['한 대', '두 대', '세 대', '네 대'][lost - 1];
        lines[last] = '산길에 멈춰 선 로봇이 ' + count + ' 있다. 마을은 아직 모른다.';
      }
    } else if (q.alone && !f.acid_repaired) {
      lines[last] = lines[last].split('. ').slice(0, 1).join('. ') + '. ' + q.alone;
    }
    return lines;
  };
  // 지금 무엇을 하러 가는 길인가(메뉴와 공구상자에 나온다)
  const GOAL = { 2: '바닷속 도시를 지나 잠수함을 타러 간다.', 3: '섬의 기지를 지나 군항에서 배를 구한다.', 4: '하늘길과 인더스트를 지나 우주개발소로 간다.', 5: '우주개발소의 나로를 만나 로켓에 오른다.', 6: '먼 별을 향해 간다. 붉은 행성에서 로켓을 고친다.', 7: '버려진 세계의 끝을 찾는다.' };
  RW.goalOf = G => GOAL[G.section] || '';
})(globalThis);
