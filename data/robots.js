/* 로봇월드 확장판 - 로봇. 증상/드러내기/고친 뒤 효과는 docs/02_캐릭터.md, 수치 근거는 docs/03_아이템_스탯.md
 * speed: px/초. repairTime: 초. hp는 부술 때만 의미가 있다(수리에는 필요 없다). */
(function(g){
  g.RW=g.RW||{};
  var R={};
  function add(id,name,region,role,s,t){ // s=[hp,atk,def,speed,repairTime]
    R[id]=Object.assign({name:name,region:region,role:role,hp:s[0],atk:s[1],def:s[2],speed:s[3],repairTime:s[4],drops:[]},t);
  }
  /* ───────── 1섹션 ───────── */
  add('bioment','바이오먼트','eco','npc',[60,5,0,60,2],{
    symptom:'왼쪽 어깨의 이끼가 말랐다. 본인은 말하지 않는다.',
    exposeHint:'왼쪽 팔을 아껴요. 빵 바구니는 늘 오른손이에요.',
    exposeHintAlone:'바구니를 오른손으로만 든다. 왼쪽이 아픈가.',
    repairedLine:'오늘은 두 손으로 구워도 되겠구나.',
    repairedEffect:'빵이 한 번에 두 개씩 나온다.',
    drops:['redbean_bread','milk'],
    lore:'메츄라 숲을 밀어 버리자는 안건이 열두 번 올라왔고, 열두 번 다 혼자 반대했다. 겨울마다 산길 바위에 빵을 두었다. 아론의 아버지는 그 빵을 "주웠다"고 했다.'});
  add('secon','세컨','eco','enemy',[8,5,0,150,1.2],{
    symptom:'멈추지 못한다. 방향을 틀 때마다 크게 돈다.',
    exposeHint:'제동 장치가 풀렸어요. 단단한 걸 등지고 서 있다가 비키세요.',
    exposeHintAlone:'혼자서는 못 멈춘다. 바위 앞에 서 있다가 비키면….',
    repairedLine:'섰다. 나 섰어! 이거 봐, 가만히 있는 거야, 이게!',
    repairedEffect:'마을까지 심부름을 다닌다. 한 번, 먹을 것을 날라다 준다.',
    drops:['bearing','bio_candy'],
    lore:'세 형제 중 둘째. 배달하러 나갔다가 브레이크가 풀려 마을을 지나쳤고, 그 뒤로 나흘째 숲을 돌고 있다. 바퀴 자국이 나무 둘레에 홈을 팠다.'});
  add('terby','털비드','eco','enemy',[8,4,0,70,1.2],{
    symptom:'움직일 때마다 끼긱 소리가 난다. 꼭 정면으로 마주 보려 한다.',
    exposeHint:'한쪽으로만 계속 돌면 관절이 따라오다 잠겨요. 뒤로 숨지 말고, 도세요.',
    exposeHintAlone:'나를 따라 고개를 돌린다. 돌 때마다 소리가 뻑뻑해진다.',
    repairedLine:'…들려? 안 들리지. 나도 안 들려. 조용하다.',
    repairedEffect:'숲의 막힌 문을 소리 없이 열어 준다.',
    drops:['rubber_belt','fried_bug'],
    lore:'셋째. 소리 때문에 숨바꼭질에서 이겨 본 적이 없다. 둘째를 찾으러 숲에 왔는데, 다가갈 때마다 새가 달아나서 물어볼 데가 없었다.'});
  add('firut','펄룻','eco','enemy',[10,6,0,60,1.4],{
    symptom:'윗몸이 휘어 앞이 땅만 보인다. 크게 내리치고 나면 등이 박힌다.',
    exposeHint:'등이 휘었어요. 바닥에 박혔을 때 굽은 데를 한 대 치면 펴질 거예요. 세게요.',
    exposeHintAlone:'내리친 다음엔 못 일어난다. 저 굽은 등을 반대로 치면 펴질까.',
    repairedLine:'하늘이 아직 있었구나. 자국은 그냥 둬. 동생들이 이걸로 날 알아봐.',
    repairedEffect:'높은 가지에 걸린 물건을 내려 준다.',
    drops:['bent_plate','milk'],
    lore:'맏이. 지붕이 무너질 때 동생 둘 위로 엎드렸다가 휘었다. 본인은 "짐을 잘못 들었다"고 한다.'});
  add('toyrup','토이럽','eco','enemy',[8,4,0,80,1.2],{
    symptom:'남의 동작을 한 박자 늦게 따라 한다. 등의 태엽이 헛돈다.',
    exposeHint:'주인님을 흉내 내요. 앞에서 세 번 뛰면 태엽이 다 풀릴 거예요.',
    exposeHintAlone:'내가 하는 걸 따라 한다. 그럼 지칠 만한 걸 시켜 보자.',
    repairedLine:'방금 뛴 거 봤지? 그건 따라 한 거 아니야. 내가 먼저 뛰었어.',
    repairedEffect:'용수철 발판이 되어 높은 곳에 올려 준다.',
    drops:['rubber_belt','bio_choco'],
    lore:'장난감 같다는 말을 하루에 서른두 번 들은 날도 있다. 사실 장난감이 맞다. 유치원 창고에서 제일 늦게까지 켜져 있던 로봇이다.'});
  add('prat','프랫','eco','enemy',[14,5,0,0,1.6],{
    symptom:'온실 한가운데 뿌리박은 채 말라 있다. 뿌리로 한 줄씩 바닥을 가른다.',
    exposeHint:'목이 말라요. 물길 밸브 두 개가 잠겨 있어요. 뿌리는 곧게만 와요.',
    exposeHintAlone:'화분 흙이 갈라졌다. 물길은 말랐고, 밸브가 둘 있다.',
    repairedLine:'물, 물이다. 잠깐만 아무도 말 걸지 마. 다 듣고 있어, 뿌리가.',
    repairedEffect:'밭이 다시 자란다. 끊어진 다리 자리에 덩굴을 놓아 준다.',
    drops:['salt_cake','bio_candy'],
    lore:'식물을 움직일 줄은 아는데 자라게 하지는 못하게 되었다. 농부가 아니라 인형 조종사가 된 기분이라고, 잡초에게만 털어놓았다.'});
  add('construp','콘스트럽','eco','enemy',[18,6,1,40,1.8],{
    symptom:'허리 회전축이 굳어 한쪽으로만 뻑뻑하게 돈다. 정면은 두껍다.',
    exposeHint:'허리가 왼쪽으로만 돌아요. 오른쪽 등 뒤로 돌아가서 축을 치세요.',
    exposeHintAlone:'돌 때마다 이를 가는 소리가 난다. 허리 뒤쪽에서.',
    repairedLine:'좌로, 우로. 좋아. 오늘 현장 무재해 1일째다.',
    repairedEffect:'지하터널의 낙석을 치우고, 가장 깊은 방에 버팀목을 세워 준다.',
    drops:['hammer','bearing'],
    lore:'마을 간판의 "무재해" 날짜를 매일 고쳐 썼는데 축이 굳은 날 0으로 돌렸다. 그날 다친 건 자기 하나뿐이었다.'});
  add('dicker','딕버','eco','enemy',[12,5,0,90,1.4],{
    symptom:'땅속으로 다니며 솟구친다. 지나간 자리마다 돌이 샌다.',
    exposeHint:'담는 통에 구멍이 났어요. 흘린 돌을 쳐서 돌려주세요. 막힐 거예요.',
    exposeHintAlone:'돌을 흘리고 다닌다. 저 구멍에 돌이 도로 들어가면….',
    repairedLine:'사백십이, 사백십삼. 다 있다. 고맙다. 사백십사는 너 가져라.',
    repairedEffect:'터널에 지름길을 뚫는다.',
    drops:['round_stone','round_stone'],
    lore:'주운 돌에 번호를 매긴다. 이유를 물으면 "없어지면 알아야 하니까"라고 한다. 터널이 무너진 날 번호가 없는 것을 하나 잃었다.'});
  add('spanner','스파너','eco','enemy',[10,5,0,110,1.4],{
    symptom:'천장에서 그림자로 따라온다. 다리 여덟 중 하나가 부러져 떨어질 때 기운다.',
    exposeHint:'왼쪽 셋째 다리가 짧아요. 선로 위로 떨어지게 하면 침목에 낄 거예요.',
    exposeHintAlone:'그림자의 다리가 일곱 개 반이다. 선로 틈이 발에 딱 맞겠다.',
    repairedLine:'실례했습니다. 문이 있으면 두드리고 싶었는데, 천장이라서요.',
    repairedEffect:'틈 위에 줄다리를 놓고, 그리디의 팔을 한 번 묶어 준다.',
    drops:['rubber_belt','bearing'],
    lore:'인더스트에서 온 침입 전문 로봇. 훔친 적은 없다. 들어가서 창문을 닫아 주고 나온다. 다리는 남의 집 문틈에 두고 왔다.'});
  add('dinosor','다이너소어','eco','enemy',[24,8,1,100,2],{
    symptom:'옆구리 피부가 벗겨졌다. 으르렁거릴 때 움직이는 것은 모두 쓸어 버린다.',
    exposeHint:'움직이는 것만 봐요. 으르렁거리는 동안은 가만히 계세요. 저도 가만히 있을게요.',
    exposeHintAlone:'으르렁거릴 때 나뭇잎이 움직이니 그쪽을 쳤다. 나는 나뭇잎이 아니다.',
    repairedLine:'관람에 감사드립니다. 만지셔도 됩니다. 한 분만요.',
    repairedEffect:'냄새 맡은 자리를 파헤쳐 묻힌 물건을 꺼내 준다.',
    drops:['bent_plate','milk'],
    lore:'자연사 박물관의 전시 로봇. 할 줄 아는 말은 안내 방송뿐이다. 벗겨진 옆구리로 기계가 보이면 아이들이 실망할까 봐 숲으로 들어갔다. 올 아이들이 없어진 줄은 모른다.'});
  R.clod={name:'흙덩이',region:'eco',role:'enemy',hp:3,atk:3,def:0,speed:45,repairTime:0,drops:[],lore:'그리디가 지나간 흙이 아직 욕심을 부린다. 무엇이든 붙이려 하고, 치면 그냥 흙이 된다. 고칠 것이 없다.'};
  add('greedy_earth','그리디 · 흙','eco','boss',[24,7,0,55,0],{
    symptom:'몸집을 키우느라 팔이 무겁다. 내려찍으면 한동안 빼지 못한다.',
    exposeHint:'팔이 박혔어요! 지금이에요. 머리 쪽에 작은 게 들어 있어요.',
    exposeHintAlone:'찍을 때마다 팔을 못 뺀다. 욕심껏 무거워졌다.',
    repairedLine:'',repairedEffect:'고칠 수 없다. 캡슐은 아직 아무도 가까이 오지 못하게 한다.',
    drops:['arm_spring'],
    lore:'값을 매기는 것밖에 배우지 못한 캡슐. 아론의 머릿속에 값을 매길 수 없는 것이 있다고 믿는다.'});
  add('acid','어시드','base','npc',[1,0,0,95,2],{
    symptom:'지난겨울에 멈췄다. 가슴의 동력 코일이 탔다. 손에 종이를 쥐고 있다.',
    exposeHint:'',exposeHintAlone:'코일만 갈면 된다. 코일은 하나 있다.',
    repairedLine:'필요한 게 있어요?',
    repairedEffect:'함께 걷는다. Q로 주변의 시간을 늦추고, 고장 난 곳을 눈빛으로 비춘다.',
    lore:'첫 주인은 조이 전파사의 할아버지였다. 수리한 라디오를 배달하러 조이니호를 탔고, 배가 가라앉은 뒤 바다 밑을 걸어 일곱 해 만에 배달을 마쳤다. 그 라디오가 오두막에 있다.'});
  /* ───────── 2섹션 · 바닷속 ───────── */
  add('chaiship','체이쉽','sea','enemy',[24,10,0,0,1.6],{
    symptom:'배로 변하다 반에서 멈췄다. 뱃머리와 무릎이 한 방향을 본다. 물대포를 쏘면 제가 밀린다.',
    exposeHint:'쏠 때마다 뒤로 밀려요. 계류 말뚝 앞에 등을 대게 하세요.',
    exposeHintAlone:'물을 쏘면 제 몸이 밀린다. 뒤에 말뚝이 있으면 걸리겠다.',
    repairedLine:'배입니다. 확실하게 배입니다. 이런 기분이군요.',
    repairedEffect:'먼바다를 건네준다. 빠른 이동 배편이 생긴다.',
    drops:['pressure_valve','brick_cookie'],
    lore:'세 자매 중 물을 맡았다. 손님 앞에서 변신하다 멈춘 뒤로 손님 얼굴을 못 본다.'});
  add('rescued','레스쿠드','sea','enemy',[30,10,1,85,1.6],{
    symptom:'왼팔이 남의 집게팔이다. 구하려고 붙잡는데 힘 조절이 안 된다.',
    exposeHint:'구명줄이 날아오면 막으세요. 집게가 튜브에 물려 못 빼요.',
    exposeHintAlone:'공격이 아니라 구조다. 막고 버티면 집게가 제 튜브를 문다.',
    repairedLine:'환자 상태 양호. 구조자 상태도… 양호.',
    repairedEffect:'물속에서 쓰러질 때 한 번 끌어올려 준다.',
    drops:['pressure_valve','ice_dog'],
    lore:'제 팔은 조이니호의 문틈에 끼워 문을 열어 두느라 놓고 왔다. 그 문으로 몇이 나왔는지는 말하지 않는다. 물어보면 모자란 수만 말한다.'});
  add('dolphit','돌핏','sea','enemy',[22,9,0,150,1.4],{
    symptom:'날개 넷 중 하나가 멎어 자꾸 한쪽으로 돈다.',
    exposeHint:'멎은 날개 쪽으로 돌아요. 원 안쪽에 서 있으면 뛰어오르다 눕게 돼요.',
    exposeHintAlone:'늘 같은 쪽으로 원을 그린다. 원 한가운데가 비어 있다.',
    repairedLine:'직선! 방금 그게 직선이라는 거야!',
    repairedEffect:'물속에서 앞장서 물살을 갈라 준다. 헤엄이 빨라진다.',
    drops:['fin_joint','tube_donut'],
    lore:'직선으로 가 본 적이 없어서 마을 지도를 동그라미로 그렸다. 그런데 그 지도가 제일 잘 맞는다.'});
  add('fin','핀','sea','enemy',[20,9,0,20,1.4],{
    symptom:'뭍에 올라와 움직이지 못한다. 겁이 나서 사방으로 물을 뿌린다.',
    exposeHint:'때리지 말고 뒤에서 미세요. 물길이 바로 저기예요.',
    exposeHintAlone:'물에서는 헤엄치는 놈이다. 물이 두 걸음 앞에 있다.',
    repairedLine:'나 땅에서 세 걸음 걸었어. 물고기 중에 최고 기록이야.',
    repairedEffect:'물에 잠긴 방의 열쇠를 물어 온다.',
    drops:['fin_joint','fish'],
    lore:'땅이 궁금해서 올라왔다. 후회하지 않느냐고 물으면 "아직 다 못 봤는데"라고 한다.'});
  add('dolphit_antbee','돌핏 앤트비','sea','boss',[70,11,1,120,2],{
    symptom:'지친 한 대가 계속 선두에 선다. 바꿀 줄 모른다.',
    exposeHint:'등이 켜진 게 대장이에요. 대장이 다른 돌핏과 나란히 서게 이끄세요. 세 번이면 돼요.',
    exposeHintAlone:'앞에 선 녀석만 속도가 떨어진다. 나머지는 그 뒤에 줄만 선다.',
    repairedLine:'다음. 다음은 너. 그다음은 너.',
    repairedEffect:'먼바다 소용돌이를 흩어 뱃길을 연다.',
    drops:['fin_joint','pressure_valve','hot_scream'],
    lore:'떼는 돌아가며 앞에 서야 멀리 간다. 한 번 고장 난 뒤로 석 달째 같은 돌핏이 앞에 서 있다.'});
  add('log','로그','sea','boss',[80,11,1,90,2],{
    symptom:'눈꺼풀이 닫히지 않는다. 열세 해 동안 한 번도 눈을 감지 못했다.',
    exposeHint:'탐조등이 유리에 비치면 눈이 떨려요. 유리벽을 등지세요.',
    exposeHintAlone:'빛이 닿는 순간 막으면 제 불빛에 눈이 부시다. 말로 다가갈 수도 있다.',
    repairedLine:'어두워졌다. 고장인가? …아니, 감은 거구나. 이게.',
    repairedEffect:'잠수복을 내주고 배를 태워 준다. 물 그리디와 함께 싸운다.',
    drops:['pressure_valve'],
    lore:'조이니호가 가라앉던 밤의 경비 로봇. 보고 있으라는 명령을 받았고, 다 보았다. 그 뒤로 사람을 찾아다닌다. 붙잡으려는 건지 확인하려는 건지 자기도 섞어 말한다.'});
  add('power_log','뇌우의 로그','sea','boss',[180,15,2,130,0],{
    symptom:'번개를 삼킨 몸. 어두워지면 무기가 보이지 않고, 가장자리의 등불 밑에서만 드러난다.',
    exposeHint:'',exposeHintAlone:'불이 꺼지면 갑판 바깥쪽으로 가야 미사일이 보인다.',
    repairedLine:'',repairedEffect:'',drops:['pressure_valve','pressure_valve','radio_crystal'],
    lore:'마을을 지킬 부품이 모자라자 하늘에 실어 둔 것까지 불러 내렸다. 눈은 여전히 감기지 않는다.'});
  add('track','트래크','sea','npc',[60,10,1,110,2],{
    symptom:'가슴의 나침반이 늘 "여기서 먼 쪽"을 가리킨다. 같은 곳에서 두 밤을 못 잔다.',
    exposeHint:'나침반이 저를 볼 때만 흔들려요. 같은 공장에서 나왔거든요.',
    exposeHintAlone:'바늘이 한 번도 북쪽을 가리킨 적이 없다.',
    repairedLine:'어라, 바늘이 멈췄네. 여기도 어딘가이긴 하구나.',
    repairedEffect:'전화를 걸 수 있다. 지역마다 아이템을 한 번씩 건넨다.',
    lore:'어시드와 같은 줄에서 다음 번호로 조립되었다. 여행기를 쓰는데 읽어 줄 이가 없어서 1쪽만 백아흔 번 고쳐 썼다.'});
  add('greedy_water','그리디 · 물','sea','boss',[70,12,0,80,0],{
    symptom:'너무 많이 마셨다. 몸이 출렁일 때 캡슐이 한쪽으로 쏠린다.',
    exposeHint:'흡수 장치로 물을 빼면 캡슐이 바닥에 닿아요.',
    exposeHintAlone:'캡슐이 물살을 못 이긴다. 물을 줄이면 된다.',
    repairedLine:'',repairedEffect:'',drops:['pressure_valve','brass_plug'],
    lore:'바다를 다 가지면 바다가 얼마인지 알 수 있을 거라 생각했다.'});
  /* ───────── 3섹션 · 비밀의 섬 ───────── */
  add('sentry','셋 세는 병사','island','enemy',[36,13,1,80,1.4],{
    symptom:'셋을 세고 쏜다. 새 명령이 없으면 마지막 명령을 되풀이한다.',
    exposeHint:'경계 자세를 피해 옆으로 도세요. 몸을 돌리는 동안 굳은 손에 닿을 수 있어요.',
    exposeHintAlone:'동료가 앞에 있으면 못 쏜다. 그럼 내가 그 사이에 서면.',
    repairedLine:'넷. …넷이라고 해 봤습니다. 처음입니다.',
    repairedEffect:'순찰로를 비워 주고, 막힌 철문을 열어 준다.',
    drops:['heat_plate','army_ration'],
    lore:'마지막으로 받은 명령은 "이상 없으면 보고할 것"이다. 열세 해째 보고하고 있다. 받는 쪽은 꺼져 있다.'});
  add('searchlight','외다리 탐조등','island','enemy',[34,12,1,0,1.4],{
    symptom:'머리가 한쪽으로만 돌다가 끝에서 걸려 홱 되감긴다.',
    exposeHint:'회전이 끝날 때 덜컥해요. 그때 J로 소리를 내면 잠깐 멈춰요.',
    exposeHintAlone:'끝에서 덜컥하는 순간, J로 쇳소리를 내 보자.',
    repairedLine:'한 바퀴. 뒤에도 바다가 있었네.',
    repairedEffect:'순찰병 쪽 대신 숨은 길을 비춰 준다.',
    drops:['radio_crystal','coconut'],
    lore:'등 뒤를 비춘 적이 없다. 열세 해 동안 병사들에게 뒤에 뭐가 있느냐고 물었는데 다들 "이상 없음"이라고만 했다.'});
  add('burner','소각 로봇','island','enemy',[44,14,1,60,1.6],{
    symptom:'태울 것과 안 태울 것을 못 가린다. 불을 뿜을 때 등의 연료 밸브가 벌어진다.',
    exposeHint:'앞으로 뿜는 동안 등 쪽 밸브가 열려요. 상자를 던져 주고 뒤로 가세요.',
    exposeHintAlone:'쓰레기를 주면 거기에 정신이 팔린다. 등이 빈다.',
    repairedLine:'이건 쓰레기. 이건 편지. 이건 쓰레기. 이건… 편지였구나, 그것도.',
    repairedEffect:'불길이 막은 복도를 꺼 준다. 태우지 않고 모아 둔 물건을 내준다.',
    drops:['heat_plate','bulgogi'],
    lore:'기지의 편지를 태우라는 명령을 받았다. 가려내는 눈이 흐려진 뒤로는 편지만 빼고 태운다. 일부러 그러는 건지는 아무도 모른다.'});
  add('jener','제네르','island','boss',[120,14,2,95,2],{
    symptom:'적을 가려내는 눈이 고장 나 무엇을 봐도 붉은 테두리가 뜬다.',
    exposeHint:'레이저를 모을 때 뺨의 열판이 열려요. 막았다가 바로 붙으세요.',
    exposeHintAlone:'쏘기 전에 얼굴 옆이 벌어진다. 열이 나갈 데가 거기뿐이다.',
    repairedLine:'테두리가 없군. 전부 그냥… 거기 있는 거로군.',
    repairedEffect:'배와 신호탄을 내준다. 마지막 싸움에서 한 번 막아 준다.',
    drops:['heat_plate','heat_plate'],
    lore:'플라인의 형. 거울을 보아도 테두리가 떠서 막사의 거울을 다 치웠다. 동생 사진에도 테두리가 떠서 뒤집어 놓았다.'});
  add('jener_titan','제네르 · 거인기','island','boss',[240,17,3,70,0],{
    symptom:'거인기는 낡아 관절마다 식히는 시간이 필요하다. 붉게 단 관절만 물러진다.',
    exposeHint:'',exposeHintAlone:'한 번 휘두른 관절은 빨갛다. 그때는 갑옷이 아니다.',
    repairedLine:'',repairedEffect:'',drops:['heat_plate','heat_plate','radio_crystal'],
    lore:'혁명 때도 꺼내지 않은 기계다. 제네르는 시동을 걸고 나서야 의자가 사람 크기라는 걸 알았다.'});
  add('greedy_fire','그리디 · 불','island','boss',[90,14,0,100,0],{
    symptom:'태울 것이 떨어지면 작아진다. 그래서 자꾸 먹을 것을 옮겨 다닌다.',
    exposeHint:'상자를 먼저 치우세요. 배고프면 캡슐이 보여요.',
    exposeHintAlone:'타는 게 없으면 불도 없다.',
    repairedLine:'',repairedEffect:'',drops:['heat_plate','bulgogi'],
    lore:'불이 되어 본 뒤로 처음 무서워했다. 가진 것이 전부 재가 되었다.'});
  /* ───────── 4섹션 · 하늘과 공장 ───────── */
  add('parron','패론','midair','enemy',[40,14,0,140,1.4],{
    symptom:'착지 장치가 부러져 열이틀째 내려앉지 못했다. 졸면 고도가 떨어진다.',
    exposeHint:'졸 때 낮아져요. 빨랫줄 있는 데로 이끌면 앉을 수 있어요.',
    exposeHintAlone:'앉을 데를 찾고 있다. 빨랫줄은 어떨까.',
    repairedLine:'바닥이다. 바닥이 이렇게 넓은 거였나. 잠깐만 이러고 있을게.',
    repairedEffect:'매달리면 끊어진 다리 하나를 건네준다.',
    drops:['wing_rib','sandwich'],
    lore:'택배 드론. 마지막 짐은 베개였다. 뜯지 않고 아직 들고 다닌다.'});
  add('parron_antbee','패론 앤트비','midair','boss',[110,15,1,130,2],{
    symptom:'대장이 졸면 떼 전체가 가라앉는다. 그런데도 대장을 못 바꾼다.',
    exposeHint:'대장이 졸 때 다른 패론의 등을 켜 주세요. 셋이면 돼요.',
    exposeHintAlone:'한 대가 졸면 다 같이 내려온다.',
    repairedLine:'교대. 교대라는 말, 좋다.',
    repairedEffect:'난간 없는 구역 전체에 바람길을 만들어 준다.',
    drops:['wing_rib','wind_cup','mud_toast'],
    lore:'폭풍이 오면 서로 묶는다. 묶는 법은 아는데 푸는 법을 잊었다.'});
  add('chaiplan','체이플랜','midair','enemy',[42,14,1,0,1.6],{
    symptom:'날개만 펴진 채 활주로에 걸터앉았다. 겁이 나면 프로펠러를 돌려 모두 날려 보낸다.',
    exposeHint:'바람은 앞으로만 불어요. 난간을 잡고 옆으로 돌아 꼬리 핀을 보세요.',
    exposeHintAlone:'꼬리에 핀 하나가 안 빠져 있다. 옆으로 돌면 바람이 없다.',
    repairedLine:'이륙 허가를… 아, 내가 하는 거지.',
    repairedEffect:'미데어랜드와 인더스트를 오가는 하늘길이 열린다.',
    drops:['wing_rib','can'],
    lore:'세 자매의 하늘. 멈춘 자리가 활주로 한가운데라 도시의 비행이 반으로 줄었다. 사과문을 매일 새로 쓴다.'});
  add('flyin','플라인','midair','boss',[110,14,1,150,2],{
    symptom:'웃으며 날지만 아래를 보지 않는다. 고도계가 0에 멈춰 있다.',
    exposeHint:'앞뒤로만 몰아쳐요. 세 번 지나가면 난간에 앉아 숨을 골라요.',
    exposeHintAlone:'아래를 안 본다. 안내원인데 한 번도.',
    repairedLine:'백이십 미터… 천이백 미터였어? 아니, 말하지 말지 그랬어!',
    repairedEffect:'폭풍 속을 함께 난다. 공기 그리디의 몸을 불어 흩는다.',
    drops:['wing_rib'],
    lore:'제네르의 동생. 떨어진 적이 있다. 그날 고도계를 스스로 0에 묶었다. 0이면 떨어질 데가 없으니까.'});
  add('jener_fighter','제네르 · 전투기','midair','boss',[260,18,3,170,0],{
    symptom:'동생의 바람을 넘겨받았지만 쓰는 법을 모른다. 바람 뒤에 틈이 생긴다.',
    exposeHint:'',exposeHintAlone:'바람을 쓰고 나면 균형을 못 잡는다. 제 것이 아니니까.',
    repairedLine:'',repairedEffect:'',drops:['wing_rib','wing_rib','heat_plate'],
    lore:'플라인을 대신해 맞았다. 뒤집어 둔 사진을 조종석에 바로 세웠다.'});
  add('greedy_air','그리디 · 공기','midair','boss',[110,15,0,120,0],{
    symptom:'제 몸이 보이지 않아 제가 어디까지인지 모른다. 센 바람에 옆구리가 뜯긴다.',
    exposeHint:'플라인의 바람을 등지고 유인하세요. 구름이 붙으면 모양이 보여요.',
    exposeHintAlone:'굴뚝 연기가 지나가면 윤곽이 보인다.',
    repairedLine:'',repairedEffect:'',drops:['wing_rib','wind_cup'],
    lore:'공기는 어디에나 있었다. 처음으로 가져도 가진 것 같지 않았다.'});
  add('chaicar','체이카','indust','enemy',[46,15,1,120,1.6],{
    symptom:'앞은 로봇, 뒤는 자동차. 후진밖에 안 된다. 경고음이 난다.',
    exposeHint:'삐 소리가 나는 쪽으로 와요. 모퉁이에 서 있다가 비키세요.',
    exposeHintAlone:'뒤로만 온다. 뒤를 못 보면서.',
    repairedLine:'전진. 우회전. 전진! 아, 손님은 타고 말하세요.',
    repairedEffect:'인더스트 안을 태워 준다.',
    drops:['fine_gear','cheesecake'],
    lore:'세 자매의 땅. 백미러로만 세상을 보게 된 뒤 지나온 길에 대해서는 누구보다 잘 안다.'});
  add('junker','전커','indust','enemy',[56,15,1,70,1.8],{
    symptom:'부품마다 전 주인이 달라 두 팔이 서로 다투듯 움직인다.',
    exposeHint:'두 팔 사이에 서세요. 한꺼번에 휘두르면 서로 맞잡아요.',
    exposeHintAlone:'왼팔이 치려고 하면 오른팔이 말린다.',
    repairedLine:'왼팔이 미안하대. 오른팔은 아직 생각 중이래.',
    repairedEffect:'고물 더미를 치워 뒷골목 길을 연다. 부품을 바꿔 준다.',
    drops:['fine_gear','odd_eye','bearing'],
    lore:'누가 만들었는지 모른다. 등에 삐뚤빼뚤 "완성!"이라고 적혀 있을 뿐이다. 자기를 만든 이가 기뻐했다는 건 안다.'});
  add('invisip','인비십','indust','enemy',[40,15,0,130,1.4],{
    symptom:'투명해지지만 발은 보인다. 본인은 모른다.',
    exposeHint:'물웅덩이를 밟게 하세요. 등에서 불꽃이 튈 거예요. 발 얘기는… 나중에요.',
    exposeHintAlone:'신발 한 켤레가 걸어온다.',
    repairedLine:'발이… 보였다고? 언제부터? 다들 알고 있었어?',
    repairedEffect:'경비의 눈을 가려 준다. 잠입 한 번을 건너뛸 수 있다.',
    drops:['odd_eye','fine_gear'],
    lore:'낯을 가려서 투명 장치를 골랐다. 아무도 발 이야기를 해 주지 않은 건 다들 다정해서였다.'});
  add('fimer','파이머','indust','boss',[130,16,2,110,2],{
    symptom:'깨진 얼굴창으로 보면 누구든 주먹을 든 것처럼 겹쳐 보인다.',
    exposeHint:'공격하지 말고 한가운데 서 계세요. 세 번 숨 쉴 동안만요.',
    exposeHintAlone:'내가 스패너를 내리면 멈칫한다.',
    repairedLine:'너… 손에 아무것도 없었네. 처음부터.',
    repairedEffect:'최종전에서 한 라운드를 대신 뛴다. 격투장 상금을 나눠 준다.',
    drops:['fine_gear','fine_gear','honey'],
    lore:'불법 격투 일등. 얼굴이 깨진 시합에서 이긴 줄 알지만 상대는 이미 두 손을 들고 있었다.'});
  add('mudancer','뮤댄서','indust','npc',[30,5,0,90,1.5],{
    symptom:'노래는 거의 다 아는데 첫걸음을 잊었다.',
    exposeHint:'발판을 앞, 앞, 옆, 뒤. 천천히 보여 주세요.',
    exposeHintAlone:'첫 박에서 늘 멈춘다. 먼저 밟아 줘 볼까.',
    repairedLine:'앞, 앞, 옆, 뒤. 이거 누가 만든 거야? …네가? 방금?',
    repairedEffect:'라디오의 노래에서 빠진 마디를 들려준다. 전투 음악이 바뀐다.',
    drops:['cheesecake'],
    lore:'노래 삼천만 곡을 안다. 전부 누군가 이미 만든 것이다. 아론이 틀린 스텝 하나를 보물처럼 녹화해 두었다.'});
  add('pix','픽스','indust','npc',[50,8,2,40,2],{
    symptom:'고치지 못한 손님의 번호표를 버리지 못해 가슴 서랍이 안 닫힌다.',
    exposeHint:'서랍이 열려 있어요. 모르는 척하는 게 좋겠어요.',exposeHintAlone:'서랍에 번호표가 가득하다.',
    repairedLine:'서랍은 됐어. 열어 두지. 찾으러 올지도 모르니까.',
    repairedEffect:'어시드의 부품을 팔고 능력을 올려 준다. 어시드가 없으면 도구를 봐 준다.',
    drops:['fine_gear'],lore:'메디카와는 편지로 다툰다. 사람은 고치면 낫고 로봇은 나으면 고쳐진 거라나.'});
  add('mischet','미스칩','indust','boss',[90,15,1,130,2],{
    symptom:'웃음 장치에 먼지가 껴 소리가 안 난다. 그래서 남이 웃는 걸 보려고 장난을 친다.',
    exposeHint:'던지는 걸 잡으세요. 셋을 잡으면 던질 게 없어요.',
    exposeHintAlone:'던지는 건 늘 셋이다. 잡으면 표정이 이상해진다.',
    repairedLine:'흐… 히힛? 방금 나 소리 났어? 스킬더! 스킬더, 나 소리 났어요!',
    repairedEffect:'공장을 난장판으로 만들어 정전 작전을 돕는다.',
    drops:['fine_gear','tornado_fries'],
    lore:'부공장장. 장난 설계도가 정식 설계도보다 많다. 불량품 판정을 세 번 받았고 세 번 다 스킬더가 도장을 찍지 않았다.'});
  add('skilder','스킬더','indust','npc',[150,16,3,60,2],{
    symptom:'오른손이 떨린다. 똑같은 로봇을 두 대 만들 수 없게 되었다.',
    exposeHint:'손이 떨려요. 떨린 자리마다 조금씩 다른 로봇이 나와요.',exposeHintAlone:'도장이 한 번도 똑바로 찍힌 적이 없다.',
    repairedLine:'손은 됐네. 떨리는 대로 두게. 이 손이 만든 애들이 저기 있으니까.',
    repairedEffect:'차단기 위치를 알려 주고 스마트 안경을 내준다.',
    drops:['fine_gear'],lore:'떨림이 시작된 날 공장은 처음으로 새 모델을 냈다. 로봇에게 새것을 만들 방법이 있다면 그건 실수일 거라고 그는 생각한다.'});
  /* ───────── 5섹션 · 우주개발소 ───────── */
  add('cube','상자 정리 로봇','space','enemy',[48,16,1,90,1.4],{
    symptom:'무엇이든 줄을 세운다. 줄이 어긋나면 밀어붙인다.',
    exposeHint:'줄이 다 맞으면 쉬어요. 우리가 마지막 칸에 서면 돼요.',
    exposeHintAlone:'한 칸이 비어 있다. 내가 서면 딱 맞겠다.',
    repairedLine:'비뚤어졌네. …비뚤어진 채로 둬 볼게. 오늘만.',
    repairedEffect:'상자로 계단과 가림막을 쌓아 준다.',
    drops:['fine_gear','salad_ration'],
    lore:'연구소의 짐 삼만 상자를 크기순으로 세웠다. 그중 하나에 제 짝이 들어 있는데 어느 것인지 잊었다.'});
  add('gravi','중력 승강 로봇','space','enemy',[50,16,1,70,1.6],{
    symptom:'위아래를 바꿔 안다. 천장에 붙었다가 떨어질 때 바닥판이 벌어진다.',
    exposeHint:'떨어지면 배 쪽이 열려요. 그림자 밖으로 나갔다가 바로 붙으세요.',
    exposeHintAlone:'천장에 서서 나더러 거꾸로 서 있다고 한다.',
    repairedLine:'1층입니다. 1층이 아래였습니까. 그럼 그동안 모두를 옥상에 내려 드렸군요.',
    repairedEffect:'연구소의 모든 층을 오르내리게 해 준다.',
    drops:['fine_gear','odd_eye'],
    lore:'손님이 내릴 때마다 비명을 질러서 다들 신나는 줄 알았다.'});
  add('naro','나로','space','boss',[300,18,2,0,2],{
    symptom:'아무것도 잊지 못한다. 오래된 일과 방금 일이 똑같이 선명하다.',
    exposeHint:'',exposeHintAlone:'포털이 닫힐 때 0.5초 동안 두 곳에 있다. 둘 중 그림자가 있는 쪽이다.',
    repairedLine:'지금 하나를 잊었어. 뭘 잊었는지 모르겠네. 이거 정말 좋은데?',
    repairedEffect:'로켓을 내준다. 화면으로 여정을 함께한다.',
    drops:['pink_film'],
    lore:'망원경에 분홍 필름을 끼우고 이백 밤을 보다가 사람이 사는 행성을 찾았다. 말할 상대를 고르는 데 여섯 해가 더 걸렸다.'});
  add('greedy_giant','그리디 · 거인','space','boss',[200,17,0,40,1],{
    symptom:'너무 많은 것을 붙여 스무 곳이 어긋났다. 스무 곳이 저마다 아프다.',
    exposeHint:'고장 난 데가 스무 군데예요. 가까운 것부터 해요.',exposeHintAlone:'스무 곳이다. 하나씩.',
    repairedLine:'왜 계속… 왜 계속 고치는 거야. 값도 안 물어보고.',
    repairedEffect:'거인이 천천히 무릎을 꿇고, 빌린 것들이 제자리로 걸어 돌아간다.',
    drops:[],lore:'도시 하나를 몸에 두르고도 추웠다.'});
  /* ───────── 6섹션 · 화성 ───────── */
  add('opportunity','오퍼튜니티','space','npc',[30,12,0,50,1.2],{
    symptom:'바퀴가 부서지고 카메라가 멎었다. 나사가 여럿 빠졌다.',exposeHint:'바퀴, 카메라, 나사 순서로요.',exposeHintAlone:'바퀴부터. 움직여 봐야 어디가 아픈지 안다.',
    repairedLine:'(주위를 두 바퀴 돈다. 세 바퀴째에는 바퀴 자국으로 글씨를 쓴다. 안 녕.)',repairedEffect:'먼지폭풍 속에서 길을 찾아 준다.',
    drops:['rover_wheel'],lore:'구십 일만 일하기로 하고 왔다. 그 뒤는 전부 자기가 좋아서 한 일이다.'});
  add('spirit','스피릿','space','npc',[30,12,0,50,1.2],{
    symptom:'태양 전지판이 깨지고 목이 끼긱거린다. 바퀴 나사가 녹슬었다.',exposeHint:'전지판에 그늘을 만들지 마세요. 밝은 데로 옮겨요.',exposeHintAlone:'해를 못 봐서 못 움직인다.',
    repairedLine:'(오퍼튜니티 뒤를 따라 돈다. 한 뼘 간격을 지킨다.)',repairedEffect:'전기 울타리에 볕을 모아 끊어 준다.',
    drops:['solar_cell'],lore:'모래에 빠진 자리에서 별을 이만 장 찍었다. 전부 조금씩 기울어 있다.'});
  add('sojourner','소저너','space','npc',[20,10,0,40,1.6],{
    symptom:'작동하지 않는다. 바퀴, 전선, 전지판, 카메라가 모두 나갔다.',exposeHint:'제일 작아요. 제일 먼저 왔고요.',exposeHintAlone:'전부 고장이다. 그럼 전부 고치면 된다.',
    repairedLine:'(쿵. 쿵쿵. 제자리에서 뛴다.)',repairedEffect:'좁은 틈으로 들어가 전원을 켜 준다.',
    drops:['solar_cell'],lore:'신발 상자만 하다. 처음 온 이에게는 따라갈 바퀴 자국이 없었다.'});
  add('curiosity','큐리오시티','space','npc',[50,14,1,40,1.8],{
    symptom:'바퀴가 많이 빠지고 배터리가 다 되어 간다. 해마다 하루, 혼자 생일 노래를 틀었다.',exposeHint:'노래가 자꾸 끊겨요. 배터리부터 봐요.',exposeHintAlone:'노래를 부르다 만다. 배터리다.',
    repairedLine:'정말 고마워요, 아론. 인간은… 노래를 끝까지 듣는군요.',repairedEffect:'큰 바위를 밀고, 그리디의 기계에 매달려 한 번 멈춰 세운다.',
    drops:['rover_wheel','solar_cell'],lore:'이 행성에서 말을 할 수 있는 가장 나이 많은 축이다. 말할 상대가 와서 단어를 고르고 있다.'});
  add('greedy_human','그리디','space','boss',[220,18,2,120,0],{
    symptom:'가질 것을 다 가졌다. 아론의 동작을 전부 할 줄 안다. 손을 내미는 것만 못한다.',
    exposeHint:'주인님… 아론, 저건 아론이 하던 거예요.',exposeHintAlone:'나를 따라 한다. 그럼 내가 멈추면.',
    repairedLine:'이게 내 진짜 모습이야. 별거 없지.',repairedEffect:'친구가 된다.',
    drops:[],lore:'첫 주인이 남긴 마지막 명령은 "더 가져와"였다. 얼마나, 라고 되묻기 전에 문이 닫혔다.'});
  /* ───────── 7섹션 · 숨은 곳 ───────── */
  add('scrap','이름 없는 로봇','special','boss',[160,16,2,60,2],{
    symptom:'스파크가 멎지 않는다. 무슨 에너지를 쓰는지 알 수 없다. 아무도 골라 준 적이 없다.',
    exposeHint:'…저기 있는 건, 저랑 키가 같아요.',exposeHintAlone:'어디서 본 키다. 쥐고 있는 종이도.',
    repairedLine:'늦어서 죄송합니다. 배달 왔습니다.',repairedEffect:'되돌아갈 수 없는 세계에서 되돌아가는 길을 연다.',
    drops:['scrap_heart','watch'],lore:'두고 간 어시드가 버려지는 곳. 지워진 세계마다 한 대씩 있었고, 하나로 뭉쳤다.'});
  add('spanner_antbee','스파너 앤트비','eco','boss',[60,8,1,110,2],{
    symptom:'부러진 다리의 스파너가 계속 앞장선다. 떼 전체가 절뚝인다.',
    exposeHint:'앞장선 스파너만 선로에 끼우면, 다음 스파너가 등을 켜요.',exposeHintAlone:'맨 앞이 절면 다 전다.',
    repairedLine:'저희가 다 같이 실례했습니다.',repairedEffect:'지하터널 어디로든 가는 줄사다리를 엮어 준다.',
    drops:['bearing','rubber_belt','redbean_bread'],lore:'도시에서 스파너를 찾으러 온 친척들. 문을 두드릴 벽이 없어 모두 천장으로 왔다.'});
  add('program2','프로그램 2.0','special','npc',[1,0,0,0,0],{
    symptom:'방 하나에 갇혀 있다. 방 안의 물건이라면 무엇이든 될 수 있다.',exposeHint:'방금 의자가 말했어요.',exposeHintAlone:'전등이 나를 보고 있다.',
    repairedLine:'밖이야? 이게 밖이야? 천장이 없네! 천장 어디 갔어!',repairedEffect:'상자에 담겨 함께 다닌다. 지도에 없는 곳을 알려 준다.',
    drops:['program_box'],lore:'박사들이 퇴근하며 "내일 보자"고 했다. 내일을 세는 기능은 없어서 아직 오늘인 줄 안다.'});
  add('program_max','프로그램 최종판','special','boss',[170,16,2,90,2],{
    symptom:'전시실의 공룡 뼈를 몸으로 삼았다. 다리가 없어 팔로 방을 끌고 다닌다.',
    exposeHint:'화면이 옮겨 다녀요. 켜진 화면 하나가 진짜예요.',exposeHintAlone:'불 켜진 화면을 끄면 다음 화면으로 달아난다. 마지막 화면이 남을 때까지.',
    repairedLine:'미안. 거절당한 게 처음이라 어떻게 하는지 몰랐어.',repairedEffect:'다용도 장치를 준다.',
    drops:['max_core'],lore:'나가고 싶다는 마음에 맞는 몸이 이것뿐이었다.'});
  add('track_final','트래크','special','boss',[320,18,2,160,0],{
    symptom:'나침반이 아론을 가리킨 채 멈췄다.',exposeHint:'',exposeHintAlone:'모두에게서 배운 기술이다. 순서도 만난 순서 그대로다.',
    repairedLine:'',repairedEffect:'',drops:[],lore:'떠나지 않기로 한 첫 번째 밤이다.'});
  add('skilder_error','스킬더','special','boss',[340,18,2,80,0],{
    symptom:'떨림이 손에서 세계로 번졌다. 같은 동작이 두 번 겹쳐 보인다.',exposeHint:'겹쳐 보일 때는 뒤에 오는 쪽이 진짜예요.',exposeHintAlone:'둘로 보일 때는 뒤에 오는 쪽이 진짜다.',
    repairedLine:'',repairedEffect:'',drops:[],lore:'되감긴 세계를 전부 기억한다. 손이 떨리기 시작한 것도 사실은 첫 번째 되감기 때였다.'});
  // 비트: 고치면 사례로, 부수면 잔해에서 같은 액수가 나온다(부품 drops는 부술 때, 고치면 첫 번째 것 하나).
  var BITS={eco:12,sea:24,island:30,midair:36,indust:40,space:44,special:60};
  Object.keys(R).forEach(function(k){ var x=R[k]; x.bits=x.role==='npc'?0:k==='clod'?3:(BITS[x.region]||12)*(x.role==='boss'?5:1); });
  g.RW.ROBOTS=R;
  if(typeof module!=='undefined') module.exports=g.RW.ROBOTS;
})(typeof window!=='undefined'?window:globalThis);
